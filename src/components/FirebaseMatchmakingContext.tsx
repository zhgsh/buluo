import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../firebase';
import {
  fetchDomesticChallenges,
  fetchDomesticSingleVillage,
  fetchDomesticVillages,
  loginDomesticAccount,
  loginDomesticGuest,
  loginWechatWeb,
  logoutDomesticSession,
  recordDomesticBattleChallenge,
  registerDomesticAccount,
  sendDomesticHeartbeat,
  syncDomesticVillage,
  type DomesticAuthUser,
} from '../game/domesticOnlineService';
import {
  ONLINE_ACTIVE_WINDOW_MS,
  sanitizeTextBounded,
  VILLAGE_PROFILE_LIMITS,
} from '../game/onlineMatchmakingLogic';
import {
  fetchSingleVillageByUid,
  publishOrSyncPlayerVillage,
  recordOnlineBattleChallenge,
  registerWithEmailMatchmaking,
  reloadFirebaseUserMatchmaking,
  resendEmailVerificationMatchmaking,
  sendOnlineHeartbeat,
  signInWithEmailMatchmaking,
  signInWithGoogleMatchmaking,
  signOutMatchmaking,
  subscribeOnlineVillages,
  subscribeOwnVillageDoc,
  subscribePlayerBattleChallenges,
} from '../game/onlineMatchmakingService';
import type {
  BattleResult,
  OnlineBattleChallengeRecord,
  OnlineVillageProfile,
  VillageState,
} from '../game/types';

const COMMANDER_NAME_KEY = 'clash_of_realms_commander_name_v1';
const SEEN_DEFENSES_AT_KEY = 'clash_of_realms_seen_defenses_at_v1';

export type ActiveAuthChannel = 'none' | 'domestic' | 'firebase';

export interface FirebaseMatchmakingContextValue {
  hasProvider: boolean;
  authReady: boolean;
  authChannel: ActiveAuthChannel;
  authProviderLabel: string | null;
  needsEmailVerification: boolean;
  isSignedIn: boolean;
  uid: string | null;
  commanderName: string;
  setCommanderName: (name: string) => void;
  isMatchmakingOpen: boolean;
  setIsMatchmakingOpen: (open: boolean) => void;
  ownProfile: OnlineVillageProfile | null;
  onlineVillages: OnlineVillageProfile[];
  defenses: OnlineBattleChallengeRecord[];
  attacks: OnlineBattleChallengeRecord[];
  unreadDefenseCount: number;
  markDefensesRead: () => void;
  isSyncing: boolean;
  isSigningIn: boolean;
  lastError: string | null;
  clearError: () => void;
  signIn: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (email: string, password: string, name?: string) => Promise<boolean>;
  resendEmailVerification: () => Promise<boolean>;
  refreshEmailVerification: () => Promise<boolean>;
  signInDomestic: (username: string, password: string) => Promise<boolean>;
  registerDomestic: (username: string, password: string, name?: string) => Promise<boolean>;
  signInDomesticAsGuest: (name?: string) => Promise<boolean>;
  signInWechatWeb: (name?: string) => Promise<boolean>;
  refreshDomesticDirectory: () => Promise<void>;
  signOut: () => Promise<void>;
  syncVillage: (
    village: VillageState,
    overrideMatchmakingOpen?: boolean,
    extraWins?: number
  ) => Promise<boolean>;
  recordPvpResult: (params: {
    village: VillageState;
    result: BattleResult;
    targetTH: number;
  }) => Promise<void>;
  fetchRivalByUid: (uid: string) => Promise<OnlineVillageProfile | null>;
}

const DEFAULT_CONTEXT: FirebaseMatchmakingContextValue = {
  hasProvider: false,
  authReady: true,
  authChannel: 'none',
  authProviderLabel: null,
  needsEmailVerification: false,
  isSignedIn: false,
  uid: null,
  commanderName: '部落领主',
  setCommanderName: () => {},
  isMatchmakingOpen: true,
  setIsMatchmakingOpen: () => {},
  ownProfile: null,
  onlineVillages: [],
  defenses: [],
  attacks: [],
  unreadDefenseCount: 0,
  markDefensesRead: () => {},
  isSyncing: false,
  isSigningIn: false,
  lastError: null,
  clearError: () => {},
  signIn: async () => false,
  signInWithEmail: async () => false,
  registerWithEmail: async () => false,
  resendEmailVerification: async () => false,
  refreshEmailVerification: async () => false,
  signInDomestic: async () => false,
  registerDomestic: async () => false,
  signInDomesticAsGuest: async () => false,
  signInWechatWeb: async () => false,
  refreshDomesticDirectory: async () => {},
  signOut: async () => {},
  syncVillage: async () => false,
  recordPvpResult: async () => {},
  fetchRivalByUid: async () => null,
};

const FirebaseMatchmakingContext =
  createContext<FirebaseMatchmakingContextValue>(DEFAULT_CONTEXT);

function loadStoredCommanderName(): string {
  if (typeof window === 'undefined') return '部落领主';
  try {
    const raw = window.localStorage.getItem(COMMANDER_NAME_KEY);
    if (raw) {
      return sanitizeTextBounded(raw, VILLAGE_PROFILE_LIMITS.commanderNameMaxLen, '部落领主');
    }
  } catch {
    // Ignore storage access failure
  }
  return '部落领主';
}

function loadSeenDefensesAt(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(SEEN_DEFENSES_AT_KEY);
    const num = Number(raw ?? 0);
    return Number.isFinite(num) ? num : 0;
  } catch {
    return 0;
  }
}

function formatReadableError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('auth/popup-closed-by-user')) {
    return '已取消 Google 登录弹窗';
  }
  if (msg.includes('auth/popup-blocked')) {
    return '浏览器拦截了登录弹窗，请允许弹窗后重试';
  }
  if (msg.includes('auth/operation-not-allowed')) {
    return 'Firebase 控制台尚未开启邮箱密码登录方式，请先在控制台 Authentication -> Sign-in method 启用，或直接使用左侧「国内直连账号」登录';
  }
  if (msg.includes('auth/invalid-email')) {
    return '邮箱格式不正确';
  }
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
    return '邮箱或密码错误';
  }
  if (msg.includes('auth/user-not-found')) {
    return '未找到该邮箱账号，请先注册';
  }
  if (msg.includes('auth/email-already-in-use')) {
    return '该邮箱已注册，请直接登录';
  }
  if (msg.includes('auth/weak-password')) {
    return '密码强度不足，请至少输入 6 位字符';
  }
  if (msg.includes('Quota exceeded')) {
    return '云端数据库今日免费读写配额已达上限，将于明日重置';
  }
  try {
    const parsed = JSON.parse(msg) as { error?: string };
    if (parsed?.error) return parsed.error;
  } catch {
    // Not JSON
  }
  return msg;
}

export const FirebaseMatchmakingProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [domesticSession, setDomesticSession] = useState<{
    user: DomesticAuthUser;
    token: string;
  } | null>(null);

  const [commanderName, setCommanderNameState] = useState<string>(() =>
    loadStoredCommanderName()
  );
  const [isMatchmakingOpen, setIsMatchmakingOpen] = useState<boolean>(true);
  const [ownProfile, setOwnProfile] = useState<OnlineVillageProfile | null>(null);
  const [onlineVillages, setOnlineVillages] = useState<OnlineVillageProfile[]>([]);
  const [defenses, setDefenses] = useState<OnlineBattleChallengeRecord[]>([]);
  const [attacks, setAttacks] = useState<OnlineBattleChallengeRecord[]>([]);
  const [seenDefensesAtMs, setSeenDefensesAtMs] = useState<number>(() => loadSeenDefensesAt());
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [fatalPermissionError, setFatalPermissionError] = useState<Error | null>(null);
  const [verificationBump, setVerificationBump] = useState(0);

  const ownProfileRef = useRef<OnlineVillageProfile | null>(null);
  ownProfileRef.current = ownProfile;

  const authChannel: ActiveAuthChannel = domesticSession
    ? 'domestic'
    : firebaseUser
      ? 'firebase'
      : 'none';

  const needsEmailVerification =
    authChannel === 'firebase' && Boolean(firebaseUser && !firebaseUser.emailVerified);

  const activeUid =
    domesticSession?.user.uid ?? (firebaseUser ? firebaseUser.uid : null);

  const authProviderLabel = domesticSession
    ? domesticSession.user.provider === 'domestic_guest'
      ? '国内游客直连 · 与微信同服'
      : '国内账号直连 · 与微信同服'
    : firebaseUser
      ? firebaseUser.providerData.some((p) => p.providerId === 'google.com')
        ? 'Firebase Google 云端'
        : 'Firebase 邮箱云端'
      : null;

  const setCommanderName = useCallback((name: string) => {
    const bounded = sanitizeTextBounded(
      name,
      VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
      '部落领主'
    );
    setCommanderNameState(bounded);
    try {
      window.localStorage.setItem(COMMANDER_NAME_KEY, bounded);
    } catch {
      // Ignore storage failure
    }
  }, []);

  const markDefensesRead = useCallback(() => {
    const now = Date.now();
    setSeenDefensesAtMs(now);
    try {
      window.localStorage.setItem(SEEN_DEFENSES_AT_KEY, String(now));
    } catch {
      // Ignore storage failure
    }
  }, []);

  const handleServiceError = useCallback((err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions')) {
      setFatalPermissionError(err instanceof Error ? err : new Error(msg));
      return;
    }
    setLastError(formatReadableError(err));
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setFirebaseUser(nextUser);
      setAuthReady(true);
      if (nextUser?.displayName) {
        try {
          const existingStored = window.localStorage.getItem(COMMANDER_NAME_KEY);
          if (!existingStored) {
            const bounded = sanitizeTextBounded(
              nextUser.displayName,
              VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
              '部落领主'
            );
            setCommanderNameState(bounded);
            window.localStorage.setItem(COMMANDER_NAME_KEY, bounded);
          }
        } catch {
          // Ignore storage error
        }
      }
    });
    return () => unsub();
  }, []);

  // Reset matchmaking lists when fully signed out
  useEffect(() => {
    if (authChannel === 'none') {
      setOwnProfile(null);
      setOnlineVillages([]);
      setDefenses([]);
      setAttacks([]);
    }
  }, [authChannel]);

  // Real-time Firestore listeners (strictly gated behind verified Firebase user)
  useEffect(() => {
    if (
      authChannel !== 'firebase' ||
      !authReady ||
      !firebaseUser ||
      !firebaseUser.emailVerified
    ) {
      return;
    }

    const unsubVillages = subscribeOnlineVillages(
      (list) => {
        setOnlineVillages(list);
      },
      (err) => handleServiceError(err)
    );

    const unsubOwn = subscribeOwnVillageDoc(
      firebaseUser.uid,
      (profile) => {
        setOwnProfile(profile);
        if (profile) {
          setIsMatchmakingOpen(profile.isMatchmakingOpen);
        }
      },
      (err) => handleServiceError(err)
    );

    const unsubChallenges = subscribePlayerBattleChallenges(
      firebaseUser.uid,
      ({ defenses: nextDef, attacks: nextAtk }) => {
        setDefenses(nextDef);
        setAttacks(nextAtk);
      },
      (err) => handleServiceError(err)
    );

    return () => {
      unsubVillages();
      unsubOwn();
      unsubChallenges();
    };
  }, [authChannel, authReady, firebaseUser, verificationBump, handleServiceError]);

  const refreshDomesticDirectory = useCallback(async () => {
    if (!domesticSession) return;
    try {
      const [villageData, challengeData] = await Promise.all([
        fetchDomesticVillages(domesticSession.token),
        fetchDomesticChallenges(domesticSession.token),
      ]);
      setOnlineVillages(villageData.villages);
      setOwnProfile(villageData.ownProfile);
      if (villageData.ownProfile) {
        setIsMatchmakingOpen(villageData.ownProfile.isMatchmakingOpen);
      }
      setDefenses(challengeData.defenses);
      setAttacks(challengeData.attacks);
    } catch (err) {
      setLastError(formatReadableError(err));
    }
  }, [domesticSession]);

  // Domestic polling + heartbeat when signed into domestic China / WeChat-compatible channel
  useEffect(() => {
    if (authChannel !== 'domestic' || !domesticSession) return;
    void refreshDomesticDirectory();

    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshDomesticDirectory();
      }
    }, 15_000);

    const heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && ownProfileRef.current) {
        void sendDomesticHeartbeat(domesticSession.token, true).catch(() => {});
      }
    }, 45_000);

    const onVisibility = () => {
      if (!ownProfileRef.current) return;
      void sendDomesticHeartbeat(
        domesticSession.token,
        document.visibilityState === 'visible'
      ).catch(() => {});
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(pollTimer);
      window.clearInterval(heartbeatTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [authChannel, domesticSession, refreshDomesticDirectory]);

  // Firebase heartbeat & presence window refresh
  useEffect(() => {
    if (
      authChannel !== 'firebase' ||
      !authReady ||
      !firebaseUser ||
      !firebaseUser.emailVerified
    ) {
      return;
    }

    const heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && ownProfileRef.current) {
        void sendOnlineHeartbeat(firebaseUser.uid, true).catch(() => {});
      }
      const now = Date.now();
      setOnlineVillages((prev) =>
        prev.map((v) => ({
          ...v,
          isOnlineNow:
            v.isOnline && v.lastActiveAtMs > 0 && now - v.lastActiveAtMs <= ONLINE_ACTIVE_WINDOW_MS,
        }))
      );
    }, 45_000);

    const onVisibility = () => {
      if (!ownProfileRef.current) return;
      void sendOnlineHeartbeat(
        firebaseUser.uid,
        document.visibilityState === 'visible'
      ).catch(() => {});
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(heartbeatTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [authChannel, authReady, firebaseUser]);

  const signIn = useCallback(async () => {
    setLastError(null);
    setIsSigningIn(true);
    try {
      setDomesticSession(null);
      await signInWithGoogleMatchmaking();
      return true;
    } catch (err) {
      setLastError(formatReadableError(err));
      return false;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setLastError(null);
    setIsSigningIn(true);
    try {
      setDomesticSession(null);
      await signInWithEmailMatchmaking(email, password);
      return true;
    } catch (err) {
      setLastError(formatReadableError(err));
      return false;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const registerWithEmail = useCallback(
    async (email: string, password: string, name?: string) => {
      setLastError(null);
      setIsSigningIn(true);
      try {
        setDomesticSession(null);
        await registerWithEmailMatchmaking(email, password, name || commanderName);
        if (name && name.trim()) {
          setCommanderName(name);
        }
        return true;
      } catch (err) {
        setLastError(formatReadableError(err));
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [commanderName, setCommanderName]
  );

  const resendEmailVerification = useCallback(async () => {
    setLastError(null);
    try {
      await resendEmailVerificationMatchmaking();
      return true;
    } catch (err) {
      setLastError(formatReadableError(err));
      return false;
    }
  }, []);

  const refreshEmailVerification = useCallback(async () => {
    setLastError(null);
    try {
      const verified = await reloadFirebaseUserMatchmaking();
      setVerificationBump((n) => n + 1);
      return verified;
    } catch (err) {
      setLastError(formatReadableError(err));
      return false;
    }
  }, []);

  const applyDomesticSession = useCallback(
    (session: { user: DomesticAuthUser; token: string }) => {
      setDomesticSession(session);
      if (session.user.commanderName) {
        try {
          const existingStored = window.localStorage.getItem(COMMANDER_NAME_KEY);
          if (!existingStored || existingStored === '部落领主') {
            setCommanderName(session.user.commanderName);
          }
        } catch {
          setCommanderName(session.user.commanderName);
        }
      }
    },
    [setCommanderName]
  );

  const signInDomestic = useCallback(
    async (username: string, password: string) => {
      setLastError(null);
      setIsSigningIn(true);
      try {
        const res = await loginDomesticAccount({ username, password });
        applyDomesticSession(res);
        return true;
      } catch (err) {
        setLastError(formatReadableError(err));
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [applyDomesticSession]
  );

  const registerDomestic = useCallback(
    async (username: string, password: string, name?: string) => {
      setLastError(null);
      setIsSigningIn(true);
      try {
        const res = await registerDomesticAccount({
          username,
          password,
          commanderName: name?.trim() || commanderName,
        });
        applyDomesticSession(res);
        return true;
      } catch (err) {
        setLastError(formatReadableError(err));
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [commanderName, applyDomesticSession]
  );

  const signInDomesticAsGuest = useCallback(
    async (name?: string) => {
      setLastError(null);
      setIsSigningIn(true);
      try {
        const res = await loginDomesticGuest(name?.trim() || commanderName);
        applyDomesticSession(res);
        return true;
      } catch (err) {
        setLastError(formatReadableError(err));
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [commanderName, applyDomesticSession]
  );

  const signInWechatWeb = useCallback(
    async (name?: string) => {
      setLastError(null);
      setIsSigningIn(true);
      try {
        const res = await loginWechatWeb(name?.trim() || commanderName);
        applyDomesticSession(res);
        return true;
      } catch (err) {
        setLastError(formatReadableError(err));
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [commanderName, applyDomesticSession]
  );

  const signOut = useCallback(async () => {
    setLastError(null);
    try {
      if (domesticSession) {
        await logoutDomesticSession(domesticSession.token);
        setDomesticSession(null);
      }
      if (firebaseUser) {
        await signOutMatchmaking(firebaseUser.uid);
      }
    } catch (err) {
      setLastError(formatReadableError(err));
    }
  }, [domesticSession, firebaseUser]);

  const syncVillage = useCallback(
    async (village: VillageState, overrideMatchmakingOpen?: boolean, extraWins = 0) => {
      const openFlag = overrideMatchmakingOpen ?? isMatchmakingOpen;

      if (authChannel === 'domestic' && domesticSession) {
        setIsSyncing(true);
        setLastError(null);
        try {
          const profile = await syncDomesticVillage(domesticSession.token, {
            commanderName,
            village,
            isMatchmakingOpen: openFlag,
            isOnline: true,
            winsCount: (ownProfileRef.current?.winsCount ?? 0) + extraWins,
            defensesCount: defenses.length,
          });
          setOwnProfile(profile);
          if (overrideMatchmakingOpen !== undefined) {
            setIsMatchmakingOpen(overrideMatchmakingOpen);
          }
          await refreshDomesticDirectory();
          return true;
        } catch (err) {
          setLastError(formatReadableError(err));
          return false;
        } finally {
          setIsSyncing(false);
        }
      }

      if (authChannel === 'firebase' && firebaseUser && firebaseUser.emailVerified) {
        setIsSyncing(true);
        setLastError(null);
        try {
          await publishOrSyncPlayerVillage({
            uid: firebaseUser.uid,
            commanderName,
            village,
            isMatchmakingOpen: openFlag,
            isOnline: true,
            winsCount: (ownProfileRef.current?.winsCount ?? 0) + extraWins,
            defensesCount: defenses.length,
          });
          if (overrideMatchmakingOpen !== undefined) {
            setIsMatchmakingOpen(overrideMatchmakingOpen);
          }
          return true;
        } catch (err) {
          handleServiceError(err);
          return false;
        } finally {
          setIsSyncing(false);
        }
      }

      return false;
    },
    [
      authChannel,
      domesticSession,
      firebaseUser,
      commanderName,
      isMatchmakingOpen,
      defenses.length,
      handleServiceError,
      refreshDomesticDirectory,
    ]
  );

  const recordPvpResult = useCallback(
    async (params: { village: VillageState; result: BattleResult; targetTH: number }) => {
      if (!params.result.isOnlinePvp || !params.result.onlineTargetUid) return;

      if (authChannel === 'domestic' && domesticSession) {
        try {
          await recordDomesticBattleChallenge(domesticSession.token, {
            attackerName: commanderName,
            attackerTH: params.village.townHallLevel,
            defenderUid: params.result.onlineTargetUid,
            defenderName: params.result.targetName,
            defenderTH: params.targetTH,
            stars: params.result.stars,
            destructionPercent: params.result.destructionPercent,
            trophyDelta: params.result.trophyDelta,
            lootGold: params.result.lootGold,
            lootElixir: params.result.lootElixir,
            lootDarkElixir: params.result.lootDarkElixir ?? 0,
            durationSec: params.result.durationSec,
          });
          await syncVillage(
            params.village,
            undefined,
            params.result.victory ? 1 : 0
          );
        } catch (err) {
          setLastError(formatReadableError(err));
        }
        return;
      }

      if (authChannel === 'firebase' && firebaseUser && firebaseUser.emailVerified) {
        try {
          await recordOnlineBattleChallenge({
            attackerUid: firebaseUser.uid,
            attackerName: commanderName,
            attackerTH: params.village.townHallLevel,
            defenderUid: params.result.onlineTargetUid,
            defenderName: params.result.targetName,
            defenderTH: params.targetTH,
            stars: params.result.stars,
            destructionPercent: params.result.destructionPercent,
            trophyDelta: params.result.trophyDelta,
            lootGold: params.result.lootGold,
            lootElixir: params.result.lootElixir,
            lootDarkElixir: params.result.lootDarkElixir ?? 0,
            durationSec: params.result.durationSec,
          });
          await syncVillage(
            params.village,
            undefined,
            params.result.victory ? 1 : 0
          );
        } catch (err) {
          handleServiceError(err);
        }
      }
    },
    [
      authChannel,
      domesticSession,
      firebaseUser,
      commanderName,
      syncVillage,
      handleServiceError,
    ]
  );

  const fetchRivalByUid = useCallback(
    async (targetUid: string) => {
      if (authChannel === 'domestic' && domesticSession) {
        try {
          return await fetchDomesticSingleVillage(domesticSession.token, targetUid);
        } catch (err) {
          setLastError(formatReadableError(err));
          return null;
        }
      }
      if (authChannel === 'firebase' && firebaseUser && firebaseUser.emailVerified) {
        try {
          return await fetchSingleVillageByUid(targetUid);
        } catch (err) {
          handleServiceError(err);
          return null;
        }
      }
      return null;
    },
    [authChannel, domesticSession, firebaseUser, handleServiceError]
  );

  if (fatalPermissionError) {
    throw fatalPermissionError;
  }

  const unreadDefenseCount = defenses.filter(
    (d) => d.createdAtMs > seenDefensesAtMs && d.createdAtMs > 0
  ).length;

  const isFullySignedIn =
    authChannel === 'domestic' ||
    (authChannel === 'firebase' && Boolean(firebaseUser?.emailVerified));

  return (
    <FirebaseMatchmakingContext.Provider
      value={{
        hasProvider: true,
        authReady,
        authChannel,
        authProviderLabel,
        needsEmailVerification,
        isSignedIn: isFullySignedIn,
        uid: activeUid,
        commanderName,
        setCommanderName,
        isMatchmakingOpen,
        setIsMatchmakingOpen,
        ownProfile,
        onlineVillages,
        defenses,
        attacks,
        unreadDefenseCount,
        markDefensesRead,
        isSyncing,
        isSigningIn,
        lastError,
        clearError: () => setLastError(null),
        signIn,
        signInWithEmail,
        registerWithEmail,
        resendEmailVerification,
        refreshEmailVerification,
        signInDomestic,
        registerDomestic,
        signInDomesticAsGuest,
        signInWechatWeb,
        refreshDomesticDirectory,
        signOut,
        syncVillage,
        recordPvpResult,
        fetchRivalByUid,
      }}
    >
      {children}
    </FirebaseMatchmakingContext.Provider>
  );
};

export function useFirebaseMatchmaking(): FirebaseMatchmakingContextValue {
  return useContext(FirebaseMatchmakingContext);
}
