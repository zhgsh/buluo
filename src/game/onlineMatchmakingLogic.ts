import { BUILDING_CATALOG } from './catalog';
import type {
  BattleLayoutItem,
  BuildingType,
  MatchmakingSearchCriteria,
  OnlineBattleChallengeRecord,
  OnlineVillageProfile,
  PlacedBuilding,
  VillageState,
} from './types';

// Boundary constants synchronized directly with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const VILLAGE_PROFILE_LIMITS = {
  uidMaxLen: 128,
  commanderNameMinLen: 1,
  commanderNameMaxLen: 36,
  clanNameMaxLen: 36,
  minTH: 1,
  maxTH: 15,
  maxTrophies: 100000,
  maxDefensePower: 500000,
  minBuildings: 1,
  maxBuildings: 260,
  maxBuildingLevel: 20,
  maxGridCoord: 27,
  maxGoldPool: 5000000,
  maxElixirPool: 5000000,
  maxDarkElixirPool: 500000,
  maxCountStat: 1000000,
} as const;

export const BATTLE_CHALLENGE_LIMITS = {
  maxStars: 3,
  maxDestruction: 100,
  minTrophyDelta: -50,
  maxTrophyDelta: 50,
  maxDurationSec: 600,
} as const;

export const ONLINE_ACTIVE_WINDOW_MS = 180_000; // 3 minutes live heartbeat threshold

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function sanitizeTextBounded(raw: string, maxLen: number, fallback = ''): string {
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

export function isValidFirebaseId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= VILLAGE_PROFILE_LIMITS.uidMaxLen &&
    BLUEPRINT_ID_PATTERN.test(id)
  );
}

export function sanitizeBuildingsForFirestore(buildings: PlacedBuilding[]): BattleLayoutItem[] {
  const sanitized: BattleLayoutItem[] = [];
  for (const b of buildings) {
    if (sanitized.length >= VILLAGE_PROFILE_LIMITS.maxBuildings) break;
    if (!(b.type in BUILDING_CATALOG)) continue;
    sanitized.push({
      type: b.type,
      level: clampInt(Math.max(1, b.level), 1, VILLAGE_PROFILE_LIMITS.maxBuildingLevel),
      gx: clampInt(b.gx, 0, VILLAGE_PROFILE_LIMITS.maxGridCoord),
      gy: clampInt(b.gy, 0, VILLAGE_PROFILE_LIMITS.maxGridCoord),
    });
  }
  if (sanitized.length === 0) {
    sanitized.push({ type: 'town_hall', level: 1, gx: 12, gy: 12 });
  }
  return sanitized;
}

export function calculateVillageDefensePower(village: VillageState): number {
  let score = village.townHallLevel * 320;
  for (const b of village.buildings) {
    const def = BUILDING_CATALOG[b.type];
    if (!def) continue;
    const lv = Math.max(1, b.level);
    if (def.category === 'defense') {
      const weight =
        b.type === 'wizard_tower' || b.type === 'mortar'
          ? 240
          : b.type === 'hidden_tesla' || b.type === 'air_defense'
            ? 210
            : b.type === 'wall'
              ? 22
              : 165;
      score += weight + lv * (b.type === 'wall' ? 14 : 95);
    } else if (def.category === 'trap') {
      score += 75 + lv * 35;
    } else if (b.type === 'town_hall') {
      score += lv * 140;
    }
  }
  if (village.barbarianKing && !village.barbarianKing.isSleeping) {
    score += 220 + village.barbarianKing.level * 55;
  }
  if (village.archerQueen && !village.archerQueen.isSleeping) {
    score += 240 + village.archerQueen.level * 60;
  }
  return clampInt(score, 0, VILLAGE_PROFILE_LIMITS.maxDefensePower);
}

export function calculateVillageLootPools(village: VillageState): {
  lootGoldPool: number;
  lootElixirPool: number;
  lootDarkElixirPool: number;
} {
  const th = clampInt(village.townHallLevel, VILLAGE_PROFILE_LIMITS.minTH, VILLAGE_PROFILE_LIMITS.maxTH);
  const goldFromStorage = Math.round(village.gold * 0.22);
  const elixirFromStorage = Math.round(village.elixir * 0.22);
  const darkFromStorage = Math.round((village.darkElixir ?? 0) * 0.14);

  const baseGold = 1800 + th * 1350;
  const baseElixir = 1700 + th * 1300;
  const baseDark = th >= 5 ? 260 + (th - 5) * 140 : 0;

  return {
    lootGoldPool: clampInt(Math.max(baseGold, goldFromStorage), 500, VILLAGE_PROFILE_LIMITS.maxGoldPool),
    lootElixirPool: clampInt(Math.max(baseElixir, elixirFromStorage), 500, VILLAGE_PROFILE_LIMITS.maxElixirPool),
    lootDarkElixirPool: clampInt(
      th >= 5 ? Math.max(baseDark, darkFromStorage) : 0,
      0,
      VILLAGE_PROFILE_LIMITS.maxDarkElixirPool
    ),
  };
}

export interface VillagePublishData {
  uid: string;
  commanderName: string;
  clanName: string;
  townHallLevel: number;
  trophies: number;
  defensePower: number;
  buildingCount: number;
  lootGoldPool: number;
  lootElixirPool: number;
  lootDarkElixirPool: number;
  buildings: BattleLayoutItem[];
  isMatchmakingOpen: boolean;
  isOnline: boolean;
  winsCount: number;
  defensesCount: number;
}

export function buildVillagePublishPayload(params: {
  uid: string;
  commanderName: string;
  village: VillageState;
  isMatchmakingOpen: boolean;
  isOnline?: boolean;
  winsCount?: number;
  defensesCount?: number;
}): VillagePublishData {
  if (!isValidFirebaseId(params.uid)) {
    throw new Error('Invalid Firebase UID for village publish');
  }
  const buildings = sanitizeBuildingsForFirestore(params.village.buildings);
  const loot = calculateVillageLootPools(params.village);
  return {
    uid: params.uid,
    commanderName: sanitizeTextBounded(
      params.commanderName,
      VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
      '无名领主'
    ),
    clanName: sanitizeTextBounded(
      params.village.clanName ?? '',
      VILLAGE_PROFILE_LIMITS.clanNameMaxLen,
      '自由骑士'
    ),
    townHallLevel: clampInt(
      params.village.townHallLevel,
      VILLAGE_PROFILE_LIMITS.minTH,
      VILLAGE_PROFILE_LIMITS.maxTH
    ),
    trophies: clampInt(params.village.trophies, 0, VILLAGE_PROFILE_LIMITS.maxTrophies),
    defensePower: calculateVillageDefensePower(params.village),
    buildingCount: buildings.length,
    lootGoldPool: loot.lootGoldPool,
    lootElixirPool: loot.lootElixirPool,
    lootDarkElixirPool: loot.lootDarkElixirPool,
    buildings,
    isMatchmakingOpen: Boolean(params.isMatchmakingOpen),
    isOnline: params.isOnline ?? true,
    winsCount: clampInt(params.winsCount ?? 0, 0, VILLAGE_PROFILE_LIMITS.maxCountStat),
    defensesCount: clampInt(params.defensesCount ?? 0, 0, VILLAGE_PROFILE_LIMITS.maxCountStat),
  };
}

export interface BattleChallengePublishData {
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
  lootDarkElixir: number;
  durationSec: number;
  status: 'recorded';
}

export function buildBattleChallengePayload(params: {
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
}): BattleChallengePublishData {
  if (!isValidFirebaseId(params.attackerUid) || !isValidFirebaseId(params.defenderUid)) {
    throw new Error('Invalid participant UID for battle challenge');
  }
  if (params.attackerUid === params.defenderUid) {
    throw new Error('Cannot record PvP battle challenge against self');
  }
  return {
    attackerUid: params.attackerUid,
    attackerName: sanitizeTextBounded(
      params.attackerName,
      VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
      '无名领主'
    ),
    attackerTH: clampInt(params.attackerTH, VILLAGE_PROFILE_LIMITS.minTH, VILLAGE_PROFILE_LIMITS.maxTH),
    defenderUid: params.defenderUid,
    defenderName: sanitizeTextBounded(
      params.defenderName,
      VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
      '在线对手'
    ),
    defenderTH: clampInt(params.defenderTH, VILLAGE_PROFILE_LIMITS.minTH, VILLAGE_PROFILE_LIMITS.maxTH),
    stars: clampInt(params.stars, 0, BATTLE_CHALLENGE_LIMITS.maxStars),
    destructionPercent: clampInt(
      params.destructionPercent,
      0,
      BATTLE_CHALLENGE_LIMITS.maxDestruction
    ),
    trophyDelta: clampInt(
      params.trophyDelta,
      BATTLE_CHALLENGE_LIMITS.minTrophyDelta,
      BATTLE_CHALLENGE_LIMITS.maxTrophyDelta
    ),
    lootGold: clampInt(params.lootGold, 0, VILLAGE_PROFILE_LIMITS.maxGoldPool),
    lootElixir: clampInt(params.lootElixir, 0, VILLAGE_PROFILE_LIMITS.maxElixirPool),
    lootDarkElixir: clampInt(
      params.lootDarkElixir ?? 0,
      0,
      VILLAGE_PROFILE_LIMITS.maxDarkElixirPool
    ),
    durationSec: clampInt(params.durationSec, 0, BATTLE_CHALLENGE_LIMITS.maxDurationSec),
    status: 'recorded',
  };
}

function toEpochMs(ts: unknown): number {
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  if (ts && typeof ts === 'object') {
    const maybe = ts as { toMillis?: () => number; seconds?: number };
    if (typeof maybe.toMillis === 'function') return maybe.toMillis();
    if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  }
  return 0;
}

export function parseRemoteVillageDoc(
  docId: string,
  raw: Record<string, unknown>,
  nowMs: number = Date.now()
): OnlineVillageProfile | null {
  const uid = typeof raw.uid === 'string' ? raw.uid : docId;
  if (!isValidFirebaseId(uid)) return null;
  if (!Array.isArray(raw.buildings) || raw.buildings.length === 0) return null;

  const buildings: BattleLayoutItem[] = [];
  for (const item of raw.buildings) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Record<string, unknown>;
    const type = entry.type;
    if (typeof type !== 'string' || !(type in BUILDING_CATALOG)) continue;
    buildings.push({
      type: type as BuildingType,
      level: clampInt(Number(entry.level ?? 1), 1, VILLAGE_PROFILE_LIMITS.maxBuildingLevel),
      gx: clampInt(Number(entry.gx ?? 0), 0, VILLAGE_PROFILE_LIMITS.maxGridCoord),
      gy: clampInt(Number(entry.gy ?? 0), 0, VILLAGE_PROFILE_LIMITS.maxGridCoord),
    });
    if (buildings.length >= VILLAGE_PROFILE_LIMITS.maxBuildings) break;
  }
  if (buildings.length === 0) return null;

  const lastActiveAtMs = toEpochMs(raw.lastActiveAt);
  const updatedAtMs = toEpochMs(raw.updatedAt) || lastActiveAtMs;
  const isOnline = Boolean(raw.isOnline);
  const isOnlineNow =
    isOnline && lastActiveAtMs > 0 && nowMs - lastActiveAtMs <= ONLINE_ACTIVE_WINDOW_MS;

  return {
    uid,
    commanderName: sanitizeTextBounded(
      String(raw.commanderName ?? ''),
      VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
      '未知领主'
    ),
    clanName: sanitizeTextBounded(
      String(raw.clanName ?? ''),
      VILLAGE_PROFILE_LIMITS.clanNameMaxLen,
      '自由部落'
    ),
    townHallLevel: clampInt(
      Number(raw.townHallLevel ?? 1),
      VILLAGE_PROFILE_LIMITS.minTH,
      VILLAGE_PROFILE_LIMITS.maxTH
    ),
    trophies: clampInt(Number(raw.trophies ?? 0), 0, VILLAGE_PROFILE_LIMITS.maxTrophies),
    defensePower: clampInt(
      Number(raw.defensePower ?? 0),
      0,
      VILLAGE_PROFILE_LIMITS.maxDefensePower
    ),
    buildingCount: buildings.length,
    lootGoldPool: clampInt(Number(raw.lootGoldPool ?? 2000), 0, VILLAGE_PROFILE_LIMITS.maxGoldPool),
    lootElixirPool: clampInt(
      Number(raw.lootElixirPool ?? 2000),
      0,
      VILLAGE_PROFILE_LIMITS.maxElixirPool
    ),
    lootDarkElixirPool: clampInt(
      Number(raw.lootDarkElixirPool ?? 0),
      0,
      VILLAGE_PROFILE_LIMITS.maxDarkElixirPool
    ),
    buildings,
    isMatchmakingOpen: raw.isMatchmakingOpen !== false,
    isOnline,
    isOnlineNow,
    winsCount: clampInt(Number(raw.winsCount ?? 0), 0, VILLAGE_PROFILE_LIMITS.maxCountStat),
    defensesCount: clampInt(Number(raw.defensesCount ?? 0), 0, VILLAGE_PROFILE_LIMITS.maxCountStat),
    lastActiveAtMs,
    updatedAtMs,
  };
}

export function parseBattleChallengeDoc(
  docId: string,
  raw: Record<string, unknown>
): OnlineBattleChallengeRecord | null {
  if (!isValidFirebaseId(docId)) return null;
  const attackerUid = typeof raw.attackerUid === 'string' ? raw.attackerUid : '';
  const defenderUid = typeof raw.defenderUid === 'string' ? raw.defenderUid : '';
  if (!isValidFirebaseId(attackerUid) || !isValidFirebaseId(defenderUid)) return null;

  return {
    id: docId,
    attackerUid,
    attackerName: sanitizeTextBounded(
      String(raw.attackerName ?? ''),
      VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
      '未知进攻方'
    ),
    attackerTH: clampInt(
      Number(raw.attackerTH ?? 1),
      VILLAGE_PROFILE_LIMITS.minTH,
      VILLAGE_PROFILE_LIMITS.maxTH
    ),
    defenderUid,
    defenderName: sanitizeTextBounded(
      String(raw.defenderName ?? ''),
      VILLAGE_PROFILE_LIMITS.commanderNameMaxLen,
      '未知防守方'
    ),
    defenderTH: clampInt(
      Number(raw.defenderTH ?? 1),
      VILLAGE_PROFILE_LIMITS.minTH,
      VILLAGE_PROFILE_LIMITS.maxTH
    ),
    stars: clampInt(Number(raw.stars ?? 0), 0, BATTLE_CHALLENGE_LIMITS.maxStars),
    destructionPercent: clampInt(
      Number(raw.destructionPercent ?? 0),
      0,
      BATTLE_CHALLENGE_LIMITS.maxDestruction
    ),
    trophyDelta: clampInt(
      Number(raw.trophyDelta ?? 0),
      BATTLE_CHALLENGE_LIMITS.minTrophyDelta,
      BATTLE_CHALLENGE_LIMITS.maxTrophyDelta
    ),
    lootGold: clampInt(Number(raw.lootGold ?? 0), 0, VILLAGE_PROFILE_LIMITS.maxGoldPool),
    lootElixir: clampInt(Number(raw.lootElixir ?? 0), 0, VILLAGE_PROFILE_LIMITS.maxElixirPool),
    lootDarkElixir: clampInt(
      Number(raw.lootDarkElixir ?? 0),
      0,
      VILLAGE_PROFILE_LIMITS.maxDarkElixirPool
    ),
    durationSec: clampInt(Number(raw.durationSec ?? 0), 0, BATTLE_CHALLENGE_LIMITS.maxDurationSec),
    status: 'recorded',
    createdAtMs: toEpochMs(raw.createdAt),
  };
}

export function filterAndSortOnlineVillages(
  villages: OnlineVillageProfile[],
  criteria: MatchmakingSearchCriteria,
  selfUid?: string | null
): OnlineVillageProfile[] {
  const q = criteria.queryText.trim().toLowerCase();
  const filtered = villages.filter((v) => {
    if (selfUid && v.uid === selfUid) return false;
    if (!v.isMatchmakingOpen) return false;
    if (criteria.onlineOnly && !v.isOnlineNow) return false;
    if (criteria.thFilter === 'similar') {
      if (Math.abs(v.townHallLevel - criteria.playerTH) > 1) return false;
    } else if (typeof criteria.thFilter === 'number') {
      if (v.townHallLevel !== criteria.thFilter) return false;
    }
    if (q.length > 0) {
      const hay = `${v.commanderName} ${v.clanName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (criteria.sortBy === 'trophies_desc') {
      return b.trophies - a.trophies || b.lastActiveAtMs - a.lastActiveAtMs;
    }
    if (criteria.sortBy === 'loot_desc') {
      const lootA = a.lootGoldPool + a.lootElixirPool + a.lootDarkElixirPool * 12;
      const lootB = b.lootGoldPool + b.lootElixirPool + b.lootDarkElixirPool * 12;
      return lootB - lootA || b.lastActiveAtMs - a.lastActiveAtMs;
    }
    if (criteria.sortBy === 'power_asc') {
      return a.defensePower - b.defensePower || b.trophies - a.trophies;
    }
    // online_first
    if (a.isOnlineNow !== b.isOnlineNow) return a.isOnlineNow ? -1 : 1;
    return b.lastActiveAtMs - a.lastActiveAtMs || b.trophies - a.trophies;
  });
  return sorted;
}

export function formatLastActiveLabel(lastActiveAtMs: number, isOnlineNow: boolean, nowMs = Date.now()): string {
  if (isOnlineNow) return '实时在线';
  if (!lastActiveAtMs || lastActiveAtMs <= 0) return '离线';
  const diffSec = Math.max(0, Math.floor((nowMs - lastActiveAtMs) / 1000));
  if (diffSec < 60) return '刚刚离线';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} 分钟前在线`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} 小时前在线`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} 天前在线`;
}
