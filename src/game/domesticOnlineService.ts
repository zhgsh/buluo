import type {
  OnlineBattleChallengeRecord,
  OnlineVillageProfile,
  VillageState,
} from './types';

export type DomesticAuthProvider = 'domestic_password' | 'domestic_guest' | 'wechat';

export interface DomesticAuthUser {
  uid: string;
  username?: string;
  commanderName: string;
  provider: DomesticAuthProvider;
  wechatMode?: 'official' | 'sandbox';
}

export interface DomesticAuthSessionResponse {
  user: DomesticAuthUser;
  token: string;
}

async function parseJsonResponse<T>(resp: Response): Promise<T> {
  const data = (await resp.json().catch(() => ({}))) as {
    ok?: boolean;
    message?: string;
  } & T;
  if (!resp.ok || data.ok === false) {
    throw new Error(data.message || `请求失败 (${resp.status})`);
  }
  return data;
}

export async function registerDomesticAccount(params: {
  username: string;
  password: string;
  commanderName?: string;
}): Promise<DomesticAuthSessionResponse> {
  const resp = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await parseJsonResponse<DomesticAuthSessionResponse>(resp);
  return { user: data.user, token: data.token };
}

export async function loginDomesticAccount(params: {
  username: string;
  password: string;
}): Promise<DomesticAuthSessionResponse> {
  const resp = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await parseJsonResponse<DomesticAuthSessionResponse>(resp);
  return { user: data.user, token: data.token };
}

export async function loginDomesticGuest(
  commanderName?: string
): Promise<DomesticAuthSessionResponse> {
  const resp = await fetch('/api/auth/guest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ commanderName }),
  });
  const data = await parseJsonResponse<DomesticAuthSessionResponse>(resp);
  return { user: data.user, token: data.token };
}

export async function loginWechatWeb(
  commanderName?: string,
  code?: string
): Promise<DomesticAuthSessionResponse> {
  const resp = await fetch('/api/auth/wechat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code: code || `wx_web_login_${Math.random().toString(36).slice(2, 10)}`,
      commanderName,
      sandboxDeviceId: `web_device_${Math.random().toString(36).slice(2, 8)}`,
    }),
  });
  const data = await parseJsonResponse<DomesticAuthSessionResponse>(resp);
  return { user: data.user, token: data.token };
}

export async function logoutDomesticSession(token: string): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }).catch(() => {});
}

export async function syncDomesticVillage(
  token: string,
  params: {
    commanderName: string;
    village: VillageState;
    isMatchmakingOpen: boolean;
    isOnline?: boolean;
    winsCount?: number;
    defensesCount?: number;
  }
): Promise<OnlineVillageProfile> {
  const resp = await fetch('/api/online/villages/sync', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const data = await parseJsonResponse<{ profile: OnlineVillageProfile }>(resp);
  return data.profile;
}

export async function sendDomesticHeartbeat(token: string, isOnline: boolean): Promise<void> {
  await fetch('/api/online/heartbeat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ isOnline }),
  });
}

export async function fetchDomesticVillages(token: string): Promise<{
  villages: OnlineVillageProfile[];
  ownProfile: OnlineVillageProfile | null;
}> {
  const resp = await fetch('/api/online/villages', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await parseJsonResponse<{
    villages: OnlineVillageProfile[];
    ownProfile: OnlineVillageProfile | null;
  }>(resp);
  return {
    villages: Array.isArray(data.villages) ? data.villages : [],
    ownProfile: data.ownProfile ?? null,
  };
}

export async function fetchDomesticSingleVillage(
  token: string,
  targetUid: string
): Promise<OnlineVillageProfile | null> {
  const resp = await fetch(`/api/online/villages/${encodeURIComponent(targetUid)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (resp.status === 404) return null;
  const data = await parseJsonResponse<{ village: OnlineVillageProfile }>(resp);
  return data.village ?? null;
}

export async function fetchDomesticChallenges(token: string): Promise<{
  defenses: OnlineBattleChallengeRecord[];
  attacks: OnlineBattleChallengeRecord[];
}> {
  const resp = await fetch('/api/online/challenges/me', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await parseJsonResponse<{
    defenses: OnlineBattleChallengeRecord[];
    attacks: OnlineBattleChallengeRecord[];
  }>(resp);
  return {
    defenses: Array.isArray(data.defenses) ? data.defenses : [],
    attacks: Array.isArray(data.attacks) ? data.attacks : [],
  };
}

export async function recordDomesticBattleChallenge(
  token: string,
  params: {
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
  }
): Promise<OnlineBattleChallengeRecord> {
  const resp = await fetch('/api/online/challenges', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const data = await parseJsonResponse<{ challenge: OnlineBattleChallengeRecord }>(resp);
  return data.challenge;
}
