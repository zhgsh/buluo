import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  buildBattleChallengePayload,
  buildVillagePublishPayload,
  isValidFirebaseId,
  parseBattleChallengeDoc,
  parseRemoteVillageDoc,
} from './onlineMatchmakingLogic';
import type {
  OnlineBattleChallengeRecord,
  OnlineVillageProfile,
  VillageState,
} from './types';

export async function signInWithGoogleMatchmaking() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithEmailMatchmaking(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmailMatchmaking(
  email: string,
  password: string,
  commanderName?: string
) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (commanderName && commanderName.trim()) {
    await updateProfile(cred.user, { displayName: commanderName.trim().slice(0, 36) }).catch(
      () => {}
    );
  }
  await sendEmailVerification(cred.user).catch(() => {});
  return cred;
}

export async function resendEmailVerificationMatchmaking() {
  if (!auth.currentUser) {
    throw new Error('请先登录邮箱账号');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function reloadFirebaseUserMatchmaking() {
  if (!auth.currentUser) return false;
  await auth.currentUser.reload();
  return Boolean(auth.currentUser.emailVerified);
}

export async function signOutMatchmaking(uid?: string | null) {
  if (uid && isValidFirebaseId(uid)) {
    try {
      const ref = doc(db, 'villages', uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          isOnline: false,
          lastActiveAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Best-effort offline flag update prior to sign-out
    }
  }
  await signOut(auth);
}

export async function publishOrSyncPlayerVillage(params: {
  uid: string;
  commanderName: string;
  village: VillageState;
  isMatchmakingOpen: boolean;
  isOnline?: boolean;
  winsCount?: number;
  defensesCount?: number;
}): Promise<void> {
  const path = `villages/${params.uid}`;
  const ref = doc(db, 'villages', params.uid);
  const payload = buildVillagePublishPayload(params);

  let existsAlready = false;
  try {
    const snap = await getDoc(ref);
    existsAlready = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existsAlready) {
    try {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(ref, {
        commanderName: payload.commanderName,
        clanName: payload.clanName,
        townHallLevel: payload.townHallLevel,
        trophies: payload.trophies,
        defensePower: payload.defensePower,
        buildingCount: payload.buildingCount,
        lootGoldPool: payload.lootGoldPool,
        lootElixirPool: payload.lootElixirPool,
        lootDarkElixirPool: payload.lootDarkElixirPool,
        buildings: payload.buildings,
        isMatchmakingOpen: payload.isMatchmakingOpen,
        isOnline: payload.isOnline,
        winsCount: payload.winsCount,
        defensesCount: payload.defensesCount,
        updatedAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function sendOnlineHeartbeat(uid: string, isOnline: boolean): Promise<void> {
  if (!isValidFirebaseId(uid)) return;
  const path = `villages/${uid}`;
  try {
    const ref = doc(db, 'villages', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      isOnline,
      lastActiveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchSingleVillageByUid(uid: string): Promise<OnlineVillageProfile | null> {
  if (!isValidFirebaseId(uid)) return null;
  const path = `villages/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'villages', uid));
    if (!snap.exists()) return null;
    return parseRemoteVillageDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeOnlineVillages(
  onData: (villages: OnlineVillageProfile[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'villages';
  const q = query(
    collection(db, 'villages'),
    where('isMatchmakingOpen', '==', true),
    limit(80)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const parsed: OnlineVillageProfile[] = [];
      for (const docSnap of snapshot.docs) {
        const item = parseRemoteVillageDoc(
          docSnap.id,
          docSnap.data() as Record<string, unknown>,
          now
        );
        if (item) parsed.push(item);
      }
      onData(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
        else throw wrapped;
      }
    }
  );
}

export function subscribeOwnVillageDoc(
  uid: string,
  onData: (profile: OnlineVillageProfile | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `villages/${uid}`;
  return onSnapshot(
    doc(db, 'villages', uid),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(null);
        return;
      }
      onData(
        parseRemoteVillageDoc(docSnap.id, docSnap.data() as Record<string, unknown>, Date.now())
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
        else throw wrapped;
      }
    }
  );
}

export function subscribePlayerBattleChallenges(
  uid: string,
  onUpdate: (records: {
    defenses: OnlineBattleChallengeRecord[];
    attacks: OnlineBattleChallengeRecord[];
  }) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  let latestDefenses: OnlineBattleChallengeRecord[] = [];
  let latestAttacks: OnlineBattleChallengeRecord[] = [];

  const emit = () => {
    const sortDesc = (arr: OnlineBattleChallengeRecord[]) =>
      [...arr].sort((a, b) => b.createdAtMs - a.createdAtMs);
    onUpdate({
      defenses: sortDesc(latestDefenses),
      attacks: sortDesc(latestAttacks),
    });
  };

  const defQuery = query(
    collection(db, 'battleChallenges'),
    where('defenderUid', '==', uid),
    limit(30)
  );
  const atkQuery = query(
    collection(db, 'battleChallenges'),
    where('attackerUid', '==', uid),
    limit(30)
  );

  const unsubDef = onSnapshot(
    defQuery,
    (snapshot) => {
      const next: OnlineBattleChallengeRecord[] = [];
      for (const d of snapshot.docs) {
        const parsed = parseBattleChallengeDoc(d.id, d.data() as Record<string, unknown>);
        if (parsed) next.push(parsed);
      }
      latestDefenses = next;
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'battleChallenges');
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
        else throw wrapped;
      }
    }
  );

  const unsubAtk = onSnapshot(
    atkQuery,
    (snapshot) => {
      const next: OnlineBattleChallengeRecord[] = [];
      for (const d of snapshot.docs) {
        const parsed = parseBattleChallengeDoc(d.id, d.data() as Record<string, unknown>);
        if (parsed) next.push(parsed);
      }
      latestAttacks = next;
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'battleChallenges');
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
        else throw wrapped;
      }
    }
  );

  return () => {
    unsubDef();
    unsubAtk();
  };
}

export async function recordOnlineBattleChallenge(params: {
  attackerUid: string;
  attackerName: string;
  attackerTH: number;
  defenderUid: string;
  defenderName: string;
  defenderTH: number;
  stars: number;
  destructionPercent: number;
  trophyDelta: number;
  lootGold: number;
  lootElixir: number;
  lootDarkElixir?: number;
  durationSec: number;
}): Promise<void> {
  const challengeId = `pvp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `battleChallenges/${challengeId}`;
  const payload = buildBattleChallengePayload(params);

  try {
    await setDoc(doc(db, 'battleChallenges', challengeId), {
      ...payload,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
