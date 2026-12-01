import {
  BUILDING_CATALOG,
  getBuildingLevelStats,
  getHeroKingStats,
  getHeroQueenStats,
  getMaxBuildingCount,
  getSpellLevelStats,
  getSpellUpgradeRequirement,
  getTroopLevelStats,
  getTroopUpgradeRequirement,
  GRID_SIZE,
  type HeroKingStats,
  type HeroQueenStats,
  MAX_SPELL_LEVEL,
  MAX_TROOP_LEVEL,
  SPELL_CATALOG,
  SPELL_ORDER,
  TROOP_CATALOG,
  TROOP_ORDER,
} from './catalog';
import { canPlaceBuilding, gridToWorld } from './isoMath';
import { tickClanWarState } from './clanWarLogic';
import type {
  BuildingType,
  FavoriteArmyComposition,
  HeroState,
  PlacedBuilding,
  SpellType,
  TrainingQueueSnapshot,
  TroopType,
  VillageState,
} from './types';

export function getResourceCaps(village: VillageState): {
  maxGold: number;
  maxElixir: number;
  maxDarkElixir: number;
  maxTroopSpace: number;
  maxSpellSpace: number;
  maxClanSpace: number;
  maxBarracksLevel: number;
  maxDarkBarracksLevel: number;
  maxSpellFactoryLevel: number;
  hasSpellFactory: boolean;
  hasDarkBarracks: boolean;
  hasLaboratory: boolean;
  laboratoryLevel: number;
  hasClanCastle: boolean;
  hasKingAltar: boolean;
  kingLevel: number;
  hasQueenAltar: boolean;
  queenLevel: number;
} {
  let maxGold = 0;
  let maxElixir = 0;
  let maxDarkElixir = 0;
  let maxTroopSpace = 0;
  let maxSpellSpace = 0;
  let maxClanSpace = 0;
  let maxBarracksLevel = 0;
  let maxDarkBarracksLevel = 0;
  let maxSpellFactoryLevel = 0;
  let hasSpellFactory = false;
  let hasDarkBarracks = false;
  let hasLaboratory = false;
  let laboratoryLevel = 0;
  let hasClanCastle = false;
  let hasKingAltar = false;
  let kingLevel = 0;
  let hasQueenAltar = false;
  let queenLevel = 0;

  for (const b of village.buildings) {
    // Only finished level 1+ buildings contribute (level > 0)
    const activeLevel = b.upgradingToLevel === 1 ? 0 : b.level;
    if (activeLevel <= 0) continue;
    const stats = getBuildingLevelStats(b.type, activeLevel);
    if (!stats) continue;

    if (b.type === 'town_hall') {
      maxGold += stats.storageCapacity ?? 0;
      maxElixir += stats.storageCapacity ?? 0;
      if (activeLevel >= 5) {
        maxDarkElixir += 500 + (activeLevel - 5) * 350;
      }
    } else if (b.type === 'gold_storage') {
      maxGold += stats.storageCapacity ?? 0;
    } else if (b.type === 'elixir_storage') {
      maxElixir += stats.storageCapacity ?? 0;
    } else if (b.type === 'dark_elixir_storage') {
      maxDarkElixir += stats.storageCapacity ?? 0;
    } else if (b.type === 'army_camp') {
      maxTroopSpace += stats.troopCapacity ?? 0;
    } else if (b.type === 'spell_factory') {
      hasSpellFactory = true;
      maxSpellFactoryLevel = Math.max(maxSpellFactoryLevel, activeLevel);
      maxSpellSpace += stats.spellCapacity ?? 0;
    } else if (b.type === 'clan_castle') {
      hasClanCastle = true;
      maxClanSpace += stats.clanCapacity ?? 0;
    } else if (b.type === 'barracks') {
      maxBarracksLevel = Math.max(maxBarracksLevel, activeLevel);
    } else if (b.type === 'dark_barracks') {
      hasDarkBarracks = true;
      maxDarkBarracksLevel = Math.max(maxDarkBarracksLevel, activeLevel);
    } else if (b.type === 'laboratory') {
      hasLaboratory = true;
      laboratoryLevel = Math.max(laboratoryLevel, activeLevel);
    } else if (b.type === 'barbarian_king_altar') {
      hasKingAltar = true;
      kingLevel = Math.max(kingLevel, activeLevel);
    } else if (b.type === 'archer_queen_altar') {
      hasQueenAltar = true;
      queenLevel = Math.max(queenLevel, activeLevel);
    }
  }

  return {
    maxGold: Math.max(1000, maxGold),
    maxElixir: Math.max(1000, maxElixir),
    maxDarkElixir,
    maxTroopSpace,
    maxSpellSpace,
    maxClanSpace,
    maxBarracksLevel,
    maxDarkBarracksLevel,
    maxSpellFactoryLevel,
    hasSpellFactory,
    hasDarkBarracks,
    hasLaboratory,
    laboratoryLevel,
    hasClanCastle,
    hasKingAltar,
    kingLevel,
    hasQueenAltar,
    queenLevel,
  };
}

export const RESOURCE_STORAGE_WARNING_THRESHOLD = 0.8;

/**
 * Checks whether current resource level is at or above warning capacity (default: 80%).
 */
export function isResourceNearCapacity(
  amount: number,
  maxCap: number,
  threshold = RESOURCE_STORAGE_WARNING_THRESHOLD
): boolean {
  if (maxCap <= 0) return false;
  return amount / maxCap >= threshold;
}

export function getUsedTroopSpace(army: Partial<Record<TroopType, number>>): number {
  let total = 0;
  for (const [k, count] of Object.entries(army)) {
    const def = TROOP_CATALOG[k as TroopType];
    if (def && count) total += def.housingSpace * count;
  }
  return total;
}

export function getUsedClanSpace(
  reinforcements?: Partial<Record<TroopType, number>>
): number {
  if (!reinforcements) return 0;
  return getUsedTroopSpace(reinforcements);
}

export function getUsedSpellSpace(spells: Record<SpellType, number>): number {
  let total = 0;
  for (const [k, count] of Object.entries(spells)) {
    const def = SPELL_CATALOG[k as SpellType];
    if (def) total += def.housingSpace * count;
  }
  return total;
}

export function getBusyBuilderCount(village: VillageState): number {
  return village.buildings.filter((b) => b.upgradingToLevel !== undefined).length;
}

export function getBuildingCountByType(village: VillageState, type: BuildingType): number {
  return village.buildings.filter((b) => b.type === type).length;
}

/**
 * Advances village resource production & finishes completed building upgrades.
 */
export function tickVillage(
  village: VillageState,
  nowMs: number
): { next: VillageState; completedUpgrades: PlacedBuilding[] } {
  const dtSec = Math.max(0, Math.min(3600, (nowMs - village.lastTickAt) / 1000));
  const completedUpgrades: PlacedBuilding[] = [];
  let newTHLevel = village.townHallLevel;
  let newBuilders = village.buildersTotal;
  let xpGain = 0;

  const nextBuildings = village.buildings.map((b) => {
    let updated = b;

    // Check upgrade/build completion
    if (b.upgradingToLevel !== undefined && b.upgradeEndsAt !== undefined && nowMs >= b.upgradeEndsAt) {
      const finishedLevel = b.upgradingToLevel;
      updated = {
        ...b,
        level: finishedLevel,
        upgradingToLevel: undefined,
        upgradeEndsAt: undefined,
        upgradeTotalSec: undefined,
        lastCollectedAt: nowMs,
      };
      completedUpgrades.push(updated);
      xpGain += finishedLevel * 12;
      if (b.type === 'town_hall') {
        newTHLevel = Math.max(newTHLevel, finishedLevel);
      }
    }

    // Produce resources for active mines/collectors/drills
    if (
      (updated.type === 'gold_mine' ||
        updated.type === 'elixir_collector' ||
        updated.type === 'dark_elixir_drill') &&
      updated.upgradingToLevel === undefined &&
      updated.level > 0
    ) {
      const stats = getBuildingLevelStats(updated.type, updated.level);
      if (stats?.productionPerHour && stats.storageCapacity) {
        const gained = (stats.productionPerHour / 3600) * dtSec;
        const currentStored = updated.storedResource ?? 0;
        const nextStored = Math.min(stats.storageCapacity, currentStored + gained);
        if (nextStored !== currentStored) {
          updated = { ...updated, storedResource: nextStored };
        }
      }
    }

    return updated;
  });

  newBuilders = Math.max(
    1,
    nextBuildings.filter((b) => b.type === 'builders_hut').length
  );

  const baseNext: VillageState = {
    ...village,
    townHallLevel: newTHLevel,
    buildersTotal: newBuilders,
    xp: village.xp + xpGain,
    buildings: nextBuildings,
    lastTickAt: nowMs,
  };

  return {
    next: tickClanWarState(baseNext, nowMs),
    completedUpgrades,
  };
}

export function collectBuildingResource(
  village: VillageState,
  buildingId: string
): { next: VillageState; collectedAmount: number; resourceType: 'gold' | 'elixir' | 'dark_elixir' | null } {
  const target = village.buildings.find((b) => b.id === buildingId);
  if (!target) return { next: village, collectedAmount: 0, resourceType: null };

  const stored = Math.floor(target.storedResource ?? 0);
  if (stored <= 0) return { next: village, collectedAmount: 0, resourceType: null };

  const caps = getResourceCaps(village);
  const isGold = target.type === 'gold_mine';
  const isElixir = target.type === 'elixir_collector';
  const isDarkElixir = target.type === 'dark_elixir_drill';
  if (!isGold && !isElixir && !isDarkElixir) {
    return { next: village, collectedAmount: 0, resourceType: null };
  }

  let actualCollected = 0;
  let nextGold = village.gold;
  let nextElixir = village.elixir;
  let nextDarkElixir = village.darkElixir ?? 0;
  let remaining = stored;

  if (isGold) {
    const room = Math.max(0, caps.maxGold - village.gold);
    actualCollected = Math.min(stored, room);
    nextGold += actualCollected;
    remaining = stored - actualCollected;
  } else if (isElixir) {
    const room = Math.max(0, caps.maxElixir - village.elixir);
    actualCollected = Math.min(stored, room);
    nextElixir += actualCollected;
    remaining = stored - actualCollected;
  } else {
    const room = Math.max(0, caps.maxDarkElixir - nextDarkElixir);
    actualCollected = Math.min(stored, room);
    nextDarkElixir += actualCollected;
    remaining = stored - actualCollected;
  }

  const resType = isGold ? 'gold' : isElixir ? 'elixir' : 'dark_elixir';
  if (actualCollected <= 0) {
    return { next: village, collectedAmount: 0, resourceType: resType };
  }

  return {
    next: {
      ...village,
      gold: nextGold,
      elixir: nextElixir,
      darkElixir: nextDarkElixir,
      buildings: village.buildings.map((b) =>
        b.id === buildingId ? { ...b, storedResource: remaining, lastCollectedAt: Date.now() } : b
      ),
    },
    collectedAmount: actualCollected,
    resourceType: resType,
  };
}

export function startPlaceNewBuilding(
  village: VillageState,
  type: BuildingType,
  gx: number,
  gy: number,
  nowMs: number
): { ok: true; next: VillageState; buildingId: string } | { ok: false; reason: string } {
  const def = BUILDING_CATALOG[type];
  const maxAllowed = getMaxBuildingCount(type, village.townHallLevel);
  const currentCount = getBuildingCountByType(village, type);
  if (currentCount >= maxAllowed) {
    return { ok: false, reason: `当前大本营等级最多建造 ${maxAllowed} 座${def.name}` };
  }

  const lv1 = def.levels[0];
  if (lv1.thRequired > village.townHallLevel) {
    return { ok: false, reason: `需要 ${lv1.thRequired} 级大本营` };
  }

  const mapSize = getVillageMapSize(village);
  if (!canPlaceBuilding(gx, gy, def.size, village.buildings, undefined, mapSize)) {
    return { ok: false, reason: '该区域存在阻挡或超出领地范围' };
  }

  const requiresBuilder = lv1.buildTimeSec > 0;
  if (requiresBuilder && getBusyBuilderCount(village) >= village.buildersTotal) {
    return { ok: false, reason: '没有空闲的建筑工人' };
  }

  if (lv1.costType === 'gold' && village.gold < lv1.cost) {
    return { ok: false, reason: '金币不足' };
  }
  if (lv1.costType === 'elixir' && village.elixir < lv1.cost) {
    return { ok: false, reason: '圣水不足' };
  }
  if (lv1.costType === 'dark_elixir' && (village.darkElixir ?? 0) < lv1.cost) {
    return { ok: false, reason: '暗黑重油不足' };
  }
  if (lv1.costType === 'gems' && village.gems < lv1.cost) {
    return { ok: false, reason: '宝石不足' };
  }

  const buildingId = `b_${type}_${nowMs}_${Math.floor(Math.random() * 1000)}`;
  const isInstant = lv1.buildTimeSec <= 0;
  const newBuilding: PlacedBuilding = {
    id: buildingId,
    type,
    level: isInstant ? 1 : 0,
    gx,
    gy,
    upgradingToLevel: isInstant ? undefined : 1,
    upgradeEndsAt: isInstant ? undefined : nowMs + lv1.buildTimeSec * 1000,
    upgradeTotalSec: isInstant ? undefined : lv1.buildTimeSec,
    storedResource: 0,
    lastCollectedAt: nowMs,
  };

  return {
    ok: true,
    buildingId,
    next: {
      ...village,
      gold: lv1.costType === 'gold' ? village.gold - lv1.cost : village.gold,
      elixir: lv1.costType === 'elixir' ? village.elixir - lv1.cost : village.elixir,
      darkElixir:
        lv1.costType === 'dark_elixir'
          ? Math.max(0, (village.darkElixir ?? 0) - lv1.cost)
          : village.darkElixir,
      gems: lv1.costType === 'gems' ? village.gems - lv1.cost : village.gems,
      buildersTotal: type === 'builders_hut' ? village.buildersTotal + 1 : village.buildersTotal,
      buildings: [...village.buildings, newBuilding],
    },
  };
}

export function startUpgradeBuilding(
  village: VillageState,
  buildingId: string,
  nowMs: number
): { ok: true; next: VillageState } | { ok: false; reason: string } {
  const target = village.buildings.find((b) => b.id === buildingId);
  if (!target) return { ok: false, reason: '建筑不存在' };
  if (target.upgradingToLevel !== undefined) return { ok: false, reason: '该建筑正在升级中' };

  const targetNextLevel = target.level + 1;
  const nextLvStats = getBuildingLevelStats(target.type, targetNextLevel);
  if (!nextLvStats) return { ok: false, reason: '已达到当前最高等级' };
  if (nextLvStats.thRequired > village.townHallLevel) {
    return { ok: false, reason: `需要 ${nextLvStats.thRequired} 级大本营` };
  }

  const requiresBuilder = nextLvStats.buildTimeSec > 0;
  if (requiresBuilder && getBusyBuilderCount(village) >= village.buildersTotal) {
    return { ok: false, reason: '没有空闲的建筑工人' };
  }

  if (nextLvStats.costType === 'gold' && village.gold < nextLvStats.cost) {
    return { ok: false, reason: '金币不足' };
  }
  if (nextLvStats.costType === 'elixir' && village.elixir < nextLvStats.cost) {
    return { ok: false, reason: '圣水不足' };
  }
  if (nextLvStats.costType === 'dark_elixir' && (village.darkElixir ?? 0) < nextLvStats.cost) {
    return { ok: false, reason: '暗黑重油不足' };
  }
  if (nextLvStats.costType === 'gems' && village.gems < nextLvStats.cost) {
    return { ok: false, reason: '宝石不足' };
  }

  const isInstant = nextLvStats.buildTimeSec <= 0;
  return {
    ok: true,
    next: {
      ...village,
      gold: nextLvStats.costType === 'gold' ? village.gold - nextLvStats.cost : village.gold,
      elixir: nextLvStats.costType === 'elixir' ? village.elixir - nextLvStats.cost : village.elixir,
      darkElixir:
        nextLvStats.costType === 'dark_elixir'
          ? Math.max(0, (village.darkElixir ?? 0) - nextLvStats.cost)
          : village.darkElixir,
      gems: nextLvStats.costType === 'gems' ? village.gems - nextLvStats.cost : village.gems,
      buildings: village.buildings.map((b) =>
        b.id === buildingId
          ? {
              ...b,
              level: isInstant ? nextLvStats.level : b.level,
              upgradingToLevel: isInstant ? undefined : nextLvStats.level,
              upgradeEndsAt: isInstant ? undefined : nowMs + nextLvStats.buildTimeSec * 1000,
              upgradeTotalSec: isInstant ? undefined : nextLvStats.buildTimeSec,
            }
          : b
      ),
    },
  };
}

export interface BatchUpgradePreview {
  type: BuildingType;
  totalOwned: number;
  idleOwned: number;
  upgradingCount: number;
  upgradeableCount: number;
  totalGoldCost: number;
  totalElixirCost: number;
  totalDarkElixirCost: number;
  totalGemsCost: number;
  blockedReason: string | null;
}

export interface BatchUpgradeResult {
  ok: boolean;
  next: VillageState;
  upgradedCount: number;
  upgradedIds: string[];
  totalGoldSpent: number;
  totalElixirSpent: number;
  totalDarkElixirSpent: number;
  totalGemsSpent: number;
  reason?: string;
}

export function getBatchUpgradePreviewByType(
  village: VillageState,
  type: BuildingType
): BatchUpgradePreview {
  const sameType = village.buildings.filter((b) => b.type === type);
  const totalOwned = sameType.length;
  if (totalOwned === 0) {
    return {
      type,
      totalOwned: 0,
      idleOwned: 0,
      upgradingCount: 0,
      upgradeableCount: 0,
      totalGoldCost: 0,
      totalElixirCost: 0,
      totalDarkElixirCost: 0,
      totalGemsCost: 0,
      blockedReason: '尚未建造',
    };
  }

  const def = BUILDING_CATALOG[type];
  if (def.category === 'decoration' || type === 'builders_hut') {
    return {
      type,
      totalOwned,
      idleOwned: totalOwned,
      upgradingCount: 0,
      upgradeableCount: 0,
      totalGoldCost: 0,
      totalElixirCost: 0,
      totalDarkElixirCost: 0,
      totalGemsCost: 0,
      blockedReason: '不可升级',
    };
  }

  const upgradingCount = sameType.filter((b) => b.upgradingToLevel !== undefined).length;
  const idleBuildings = sameType
    .filter((b) => b.upgradingToLevel === undefined)
    .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));

  let simGold = village.gold;
  let simElixir = village.elixir;
  let simDarkElixir = village.darkElixir ?? 0;
  let simGems = village.gems;
  let simFreeBuilders = Math.max(0, village.buildersTotal - getBusyBuilderCount(village));

  let upgradeableCount = 0;
  let totalGoldCost = 0;
  let totalElixirCost = 0;
  let totalDarkElixirCost = 0;
  let totalGemsCost = 0;
  let firstBlockReason: string | null = null;

  for (const b of idleBuildings) {
    const nextLv = getBuildingLevelStats(b.type, b.level + 1);
    if (!nextLv) {
      firstBlockReason ??= '已达最高级';
      continue;
    }
    if (nextLv.thRequired > village.townHallLevel) {
      firstBlockReason ??= `需 ${nextLv.thRequired} 本`;
      continue;
    }
    const requiresBuilder = nextLv.buildTimeSec > 0;
    if (requiresBuilder && simFreeBuilders <= 0) {
      firstBlockReason ??= '无空闲工人';
      continue;
    }

    if (nextLv.costType === 'gold' && simGold < nextLv.cost) {
      firstBlockReason ??= '金币不足';
      continue;
    }
    if (nextLv.costType === 'elixir' && simElixir < nextLv.cost) {
      firstBlockReason ??= '圣水不足';
      continue;
    }
    if (nextLv.costType === 'dark_elixir' && simDarkElixir < nextLv.cost) {
      firstBlockReason ??= '黑油不足';
      continue;
    }
    if (nextLv.costType === 'gems' && simGems < nextLv.cost) {
      firstBlockReason ??= '宝石不足';
      continue;
    }

    if (nextLv.costType === 'gold') {
      simGold -= nextLv.cost;
      totalGoldCost += nextLv.cost;
    } else if (nextLv.costType === 'elixir') {
      simElixir -= nextLv.cost;
      totalElixirCost += nextLv.cost;
    } else if (nextLv.costType === 'dark_elixir') {
      simDarkElixir -= nextLv.cost;
      totalDarkElixirCost += nextLv.cost;
    } else {
      simGems -= nextLv.cost;
      totalGemsCost += nextLv.cost;
    }

    if (requiresBuilder) {
      simFreeBuilders -= 1;
    }
    upgradeableCount += 1;
  }

  let blockedReason: string | null = null;
  if (upgradeableCount === 0) {
    if (idleBuildings.length === 0) {
      blockedReason = '全部升级中';
    } else {
      blockedReason = firstBlockReason ?? '暂不可升级';
    }
  }

  return {
    type,
    totalOwned,
    idleOwned: idleBuildings.length,
    upgradingCount,
    upgradeableCount,
    totalGoldCost,
    totalElixirCost,
    totalDarkElixirCost,
    totalGemsCost,
    blockedReason,
  };
}

export function batchUpgradeBuildingsByType(
  village: VillageState,
  type: BuildingType,
  nowMs: number
): BatchUpgradeResult {
  const preview = getBatchUpgradePreviewByType(village, type);
  if (preview.upgradeableCount === 0) {
    return {
      ok: false,
      next: village,
      upgradedCount: 0,
      upgradedIds: [],
      totalGoldSpent: 0,
      totalElixirSpent: 0,
      totalDarkElixirSpent: 0,
      totalGemsSpent: 0,
      reason: preview.blockedReason ?? '当前无可升级建筑',
    };
  }

  const idleSorted = village.buildings
    .filter((b) => b.type === type && b.upgradingToLevel === undefined)
    .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));

  let current = village;
  const upgradedIds: string[] = [];
  let totalGoldSpent = 0;
  let totalElixirSpent = 0;
  let totalDarkElixirSpent = 0;
  let totalGemsSpent = 0;

  for (const b of idleSorted) {
    const nextLv = getBuildingLevelStats(b.type, b.level + 1);
    if (!nextLv) continue;
    const res = startUpgradeBuilding(current, b.id, nowMs);
    if (res.ok) {
      current = res.next;
      upgradedIds.push(b.id);
      if (nextLv.costType === 'gold') totalGoldSpent += nextLv.cost;
      else if (nextLv.costType === 'elixir') totalElixirSpent += nextLv.cost;
      else if (nextLv.costType === 'dark_elixir') totalDarkElixirSpent += nextLv.cost;
      else totalGemsSpent += nextLv.cost;
    }
  }

  if (upgradedIds.length === 0) {
    return {
      ok: false,
      next: village,
      upgradedCount: 0,
      upgradedIds: [],
      totalGoldSpent: 0,
      totalElixirSpent: 0,
      totalDarkElixirSpent: 0,
      totalGemsSpent: 0,
      reason: preview.blockedReason ?? '当前无可升级建筑',
    };
  }

  return {
    ok: true,
    next: current,
    upgradedCount: upgradedIds.length,
    upgradedIds,
    totalGoldSpent,
    totalElixirSpent,
    totalDarkElixirSpent,
    totalGemsSpent,
  };
}

export function finishUpgradeWithGems(
  village: VillageState,
  buildingId: string,
  nowMs: number
): { ok: true; next: VillageState } | { ok: false; reason: string } {
  const target = village.buildings.find((b) => b.id === buildingId);
  if (!target || target.upgradingToLevel === undefined || target.upgradeEndsAt === undefined) {
    return { ok: false, reason: '当前没有进行中的建造' };
  }
  const remSec = Math.max(1, Math.ceil((target.upgradeEndsAt - nowMs) / 1000));
  const gemCost = Math.max(1, Math.ceil(remSec / 4));
  if (village.gems < gemCost) {
    return { ok: false, reason: `需要 ${gemCost} 宝石` };
  }

  const finishedLevel = target.upgradingToLevel;
  const newTHLevel =
    target.type === 'town_hall'
      ? Math.max(village.townHallLevel, finishedLevel)
      : village.townHallLevel;

  return {
    ok: true,
    next: {
      ...village,
      gems: village.gems - gemCost,
      townHallLevel: newTHLevel,
      xp: village.xp + finishedLevel * 12,
      buildings: village.buildings.map((b) =>
        b.id === buildingId
          ? {
              ...b,
              level: finishedLevel,
              upgradingToLevel: undefined,
              upgradeEndsAt: undefined,
              upgradeTotalSec: undefined,
              lastCollectedAt: nowMs,
            }
          : b
      ),
    },
  };
}

export function moveBuilding(
  village: VillageState,
  buildingId: string,
  gx: number,
  gy: number
): { ok: true; next: VillageState } | { ok: false; reason: string } {
  const target = village.buildings.find((b) => b.id === buildingId);
  if (!target) return { ok: false, reason: '建筑不存在' };
  const size = BUILDING_CATALOG[target.type].size;
  const mapSize = getVillageMapSize(village);
  if (!canPlaceBuilding(gx, gy, size, village.buildings, buildingId, mapSize)) {
    return { ok: false, reason: '目标位置无法放置' };
  }
  return {
    ok: true,
    next: {
      ...village,
      buildings: village.buildings.map((b) =>
        b.id === buildingId ? { ...b, gx, gy } : b
      ),
    },
  };
}

export function trainTroop(
  village: VillageState,
  troopType: TroopType
): { ok: true; next: VillageState } | { ok: false; reason: string } {
  const def = TROOP_CATALOG[troopType];
  const caps = getResourceCaps(village);
  const isDark = def.trainResource === 'dark_elixir';

  if (isDark) {
    const dbReq = def.darkBarracksLevelRequired ?? 1;
    if (!caps.hasDarkBarracks) {
      return { ok: false, reason: '需要先建造暗黑训练营' };
    }
    if (caps.maxDarkBarracksLevel < dbReq) {
      return { ok: false, reason: `需要 ${dbReq} 级暗黑训练营解锁` };
    }
  } else if (caps.maxBarracksLevel < def.barracksLevelRequired) {
    return { ok: false, reason: `需要 ${def.barracksLevelRequired} 级兵营解锁` };
  }

  const used = getUsedTroopSpace(village.army);
  if (used + def.housingSpace > caps.maxTroopSpace) {
    return { ok: false, reason: '军营人口已满' };
  }

  if (isDark) {
    const de = village.darkElixir ?? 0;
    if (de < def.trainCostElixir) {
      return { ok: false, reason: '暗黑重油不足' };
    }
    return {
      ok: true,
      next: {
        ...village,
        darkElixir: de - def.trainCostElixir,
        army: {
          ...village.army,
          [troopType]: (village.army[troopType] ?? 0) + 1,
        },
      },
    };
  }

  if (village.elixir < def.trainCostElixir) {
    return { ok: false, reason: '圣水不足' };
  }
  return {
    ok: true,
    next: {
      ...village,
      elixir: village.elixir - def.trainCostElixir,
      army: {
        ...village.army,
        [troopType]: (village.army[troopType] ?? 0) + 1,
      },
    },
  };
}

export function dismissTroop(
  village: VillageState,
  troopType: TroopType
): VillageState {
  const current = village.army[troopType] ?? 0;
  if (current <= 0) return village;
  const def = TROOP_CATALOG[troopType];
  const caps = getResourceCaps(village);
  if (def.trainResource === 'dark_elixir') {
    return {
      ...village,
      darkElixir: Math.min(caps.maxDarkElixir, (village.darkElixir ?? 0) + def.trainCostElixir),
      army: {
        ...village.army,
        [troopType]: current - 1,
      },
    };
  }
  return {
    ...village,
    elixir: Math.min(caps.maxElixir, village.elixir + def.trainCostElixir),
    army: {
      ...village.army,
      [troopType]: current - 1,
    },
  };
}

export interface TroopUpgradeInfo {
  currentLevel: number;
  nextLevel: number | null;
  isMaxLevel: boolean;
  unlocked: boolean;
  meetsTownHall: boolean;
  meetsBarracks: boolean;
  meetsElixir: boolean;
  canUpgrade: boolean;
  elixirCost: number;
  costType: 'elixir' | 'dark_elixir';
  requiredTownHall: number;
  requiredBarracks: number;
  requiredDarkBarracks?: number;
  currentStats: ReturnType<typeof getTroopLevelStats>;
  nextStats: ReturnType<typeof getTroopLevelStats> | null;
  blockReason: string | null;
}

export function getRecommendedTroopUpgrade(village: VillageState): TroopType | null {
  const townHall = village.townHallLevel;
  let bestTroop: TroopType | null = null;
  let bestScore = -1;

  for (const tType of TROOP_ORDER) {
    const info = getTroopUpgradeInfo(village, tType);
    if (info.isMaxLevel || !info.unlocked) continue;

    const hpGain = info.nextStats ? info.nextStats.hp - info.currentStats.hp : 0;
    const dpsGain = info.nextStats ? info.nextStats.dps - info.currentStats.dps : 0;
    let score = hpGain * 0.4 + dpsGain * 1.2;

    const armyCount = village.army?.[tType] ?? 0;
    score += armyCount * 25;

    if (townHall >= info.requiredTownHall) {
      score += 150;
    }
    if (info.canUpgrade) {
      score += 300;
    }

    if (score > bestScore) {
      bestScore = score;
      bestTroop = tType;
    }
  }

  return bestTroop;
}

export function getTroopLevel(village: VillageState, troopType: TroopType): number {
  const raw = village.troopLevels?.[troopType] ?? 1;
  return Math.max(1, Math.floor(raw));
}

export function getTroopUpgradeInfo(
  village: VillageState,
  troopType: TroopType
): TroopUpgradeInfo {
  const def = TROOP_CATALOG[troopType];
  const caps = getResourceCaps(village);
  const currentLevel = getTroopLevel(village, troopType);
  const currentStats = getTroopLevelStats(troopType, currentLevel);
  const isDark = def.trainResource === 'dark_elixir';
  const dbReq = def.darkBarracksLevelRequired ?? 1;
  const unlocked = isDark
    ? caps.hasDarkBarracks && caps.maxDarkBarracksLevel >= dbReq
    : caps.maxBarracksLevel >= def.barracksLevelRequired;
  const req = getTroopUpgradeRequirement(troopType, currentLevel);

  if (!req) {
    return {
      currentLevel,
      nextLevel: null,
      isMaxLevel: true,
      unlocked,
      meetsTownHall: true,
      meetsBarracks: true,
      meetsElixir: true,
      canUpgrade: false,
      elixirCost: 0,
      costType: isDark ? 'dark_elixir' : 'elixir',
      requiredTownHall: village.townHallLevel,
      requiredBarracks: def.barracksLevelRequired,
      requiredDarkBarracks: isDark ? dbReq : undefined,
      currentStats,
      nextStats: null,
      blockReason: '已达最高等级',
    };
  }

  const meetsTownHall = village.townHallLevel >= req.requiredTownHall;
  const meetsBarracks = isDark
    ? caps.maxDarkBarracksLevel >= (req.requiredDarkBarracks ?? dbReq)
    : caps.maxBarracksLevel >= req.requiredBarracks;
  const meetsElixir = isDark
    ? (village.darkElixir ?? 0) >= req.elixirCost
    : village.elixir >= req.elixirCost;
  const canUpgrade = unlocked && meetsTownHall && meetsBarracks && meetsElixir;

  let blockReason: string | null = null;
  if (!unlocked) {
    blockReason = isDark
      ? `需 ${dbReq} 级暗黑训练营解锁`
      : `需 ${def.barracksLevelRequired} 级兵营解锁`;
  } else if (!meetsTownHall) {
    blockReason = `需 ${req.requiredTownHall} 级大本营`;
  } else if (!meetsBarracks) {
    blockReason = isDark
      ? `需 ${req.requiredDarkBarracks ?? dbReq} 级暗黑训练营`
      : `需 ${req.requiredBarracks} 级兵营`;
  } else if (!meetsElixir) {
    blockReason = isDark ? `暗黑重油需 ${req.elixirCost}` : `圣水需 ${req.elixirCost}`;
  }

  return {
    currentLevel,
    nextLevel: req.nextLevel,
    isMaxLevel: false,
    unlocked,
    meetsTownHall,
    meetsBarracks,
    meetsElixir,
    canUpgrade,
    elixirCost: req.elixirCost,
    costType: req.costType,
    requiredTownHall: req.requiredTownHall,
    requiredBarracks: req.requiredBarracks,
    requiredDarkBarracks: req.requiredDarkBarracks,
    currentStats,
    nextStats: getTroopLevelStats(troopType, req.nextLevel),
    blockReason,
  };
}

export function upgradeTroop(
  village: VillageState,
  troopType: TroopType
):
  | {
      ok: true;
      next: VillageState;
      previousLevel: number;
      newLevel: number;
      elixirSpent: number;
      costType: 'elixir' | 'dark_elixir';
      hpGain: number;
      dpsGain: number;
    }
  | { ok: false; reason: string } {
  const info = getTroopUpgradeInfo(village, troopType);
  if (!info.canUpgrade || !info.nextLevel || !info.nextStats) {
    return { ok: false, reason: info.blockReason ?? '暂不满足升级条件' };
  }

  const nextLevels: Partial<Record<TroopType, number>> = {
    ...(village.troopLevels ?? {}),
    [troopType]: info.nextLevel,
  };

  return {
    ok: true,
    next: {
      ...village,
      elixir: info.costType === 'elixir' ? village.elixir - info.elixirCost : village.elixir,
      darkElixir:
        info.costType === 'dark_elixir'
          ? Math.max(0, (village.darkElixir ?? 0) - info.elixirCost)
          : village.darkElixir,
      xp: (village.xp ?? 0) + 15 * info.currentLevel,
      troopLevels: nextLevels,
    },
    previousLevel: info.currentLevel,
    newLevel: info.nextLevel,
    elixirSpent: info.elixirCost,
    costType: info.costType,
    hpGain: info.nextStats.hp - info.currentStats.hp,
    dpsGain: info.nextStats.dps - info.currentStats.dps,
  };
}

export interface SpellUpgradeInfo {
  currentLevel: number;
  nextLevel: number | null;
  isMaxLevel: boolean;
  unlocked: boolean;
  meetsLaboratory: boolean;
  meetsTownHall: boolean;
  meetsSpellFactory: boolean;
  meetsElixir: boolean;
  canUpgrade: boolean;
  elixirCost: number;
  requiredTownHall: number;
  requiredSpellFactory: number;
  currentStats: ReturnType<typeof getSpellLevelStats>;
  nextStats: ReturnType<typeof getSpellLevelStats> | null;
  blockReason: string | null;
}

export function getSpellLevel(village: VillageState, spellType: SpellType): number {
  const raw = village.spellLevels?.[spellType] ?? 1;
  return Math.max(1, Math.min(MAX_SPELL_LEVEL, Math.floor(raw)));
}

export function getSpellUpgradeInfo(
  village: VillageState,
  spellType: SpellType
): SpellUpgradeInfo {
  const def = SPELL_CATALOG[spellType];
  const caps = getResourceCaps(village);
  const currentLevel = getSpellLevel(village, spellType);
  const currentStats = getSpellLevelStats(spellType, currentLevel);
  const sfReq = def.spellFactoryLevelRequired ?? 1;
  const unlocked = caps.hasSpellFactory && caps.maxSpellFactoryLevel >= sfReq;
  const meetsLaboratory = caps.hasLaboratory;
  const req = getSpellUpgradeRequirement(spellType, currentLevel);

  if (!req) {
    return {
      currentLevel,
      nextLevel: null,
      isMaxLevel: true,
      unlocked,
      meetsLaboratory,
      meetsTownHall: true,
      meetsSpellFactory: true,
      meetsElixir: true,
      canUpgrade: false,
      elixirCost: 0,
      requiredTownHall: village.townHallLevel,
      requiredSpellFactory: sfReq,
      currentStats,
      nextStats: null,
      blockReason: '已达最高等级',
    };
  }

  const meetsTownHall = village.townHallLevel >= req.requiredTownHall;
  const meetsSpellFactory = caps.maxSpellFactoryLevel >= req.requiredSpellFactory;
  const meetsElixir = village.elixir >= req.elixirCost;
  const canUpgrade =
    meetsLaboratory && unlocked && meetsTownHall && meetsSpellFactory && meetsElixir;

  let blockReason: string | null = null;
  if (!meetsLaboratory) {
    blockReason = '需先建造科研实验室';
  } else if (!unlocked) {
    blockReason = `需 ${sfReq} 级法术工厂解锁`;
  } else if (!meetsTownHall) {
    blockReason = `需 ${req.requiredTownHall} 级大本营`;
  } else if (!meetsSpellFactory) {
    blockReason = `需 ${req.requiredSpellFactory} 级法术工厂`;
  } else if (!meetsElixir) {
    blockReason = `圣水需 ${req.elixirCost}`;
  }

  return {
    currentLevel,
    nextLevel: req.nextLevel,
    isMaxLevel: false,
    unlocked,
    meetsLaboratory,
    meetsTownHall,
    meetsSpellFactory,
    meetsElixir,
    canUpgrade,
    elixirCost: req.elixirCost,
    requiredTownHall: req.requiredTownHall,
    requiredSpellFactory: req.requiredSpellFactory,
    currentStats,
    nextStats: getSpellLevelStats(spellType, req.nextLevel),
    blockReason,
  };
}

export function upgradeSpell(
  village: VillageState,
  spellType: SpellType
):
  | {
      ok: true;
      next: VillageState;
      previousLevel: number;
      newLevel: number;
      elixirSpent: number;
    }
  | { ok: false; reason: string } {
  const info = getSpellUpgradeInfo(village, spellType);
  if (!info.canUpgrade || !info.nextLevel) {
    return { ok: false, reason: info.blockReason ?? '暂不满足升级条件' };
  }

  const nextLevels: Partial<Record<SpellType, number>> = {
    ...(village.spellLevels ?? {}),
    [spellType]: info.nextLevel,
  };

  return {
    ok: true,
    next: {
      ...village,
      elixir: village.elixir - info.elixirCost,
      xp: (village.xp ?? 0) + 18 * info.currentLevel,
      spellLevels: nextLevels,
    },
    previousLevel: info.currentLevel,
    newLevel: info.nextLevel,
    elixirSpent: info.elixirCost,
  };
}

export function brewSpell(
  village: VillageState,
  spellType: SpellType
): { ok: true; next: VillageState } | { ok: false; reason: string } {
  const def = SPELL_CATALOG[spellType];
  const caps = getResourceCaps(village);
  if (!caps.hasSpellFactory) {
    return { ok: false, reason: '需要先建造法术工厂' };
  }
  const reqSfLv = def.spellFactoryLevelRequired ?? 1;
  if (caps.maxSpellFactoryLevel < reqSfLv) {
    return { ok: false, reason: `需要 ${reqSfLv} 级法术工厂解锁` };
  }
  const used = getUsedSpellSpace(village.spells);
  if (used + def.housingSpace > caps.maxSpellSpace) {
    return { ok: false, reason: '法术容量已满' };
  }
  if (village.elixir < def.brewCostElixir) {
    return { ok: false, reason: '圣水不足' };
  }
  return {
    ok: true,
    next: {
      ...village,
      elixir: village.elixir - def.brewCostElixir,
      spells: {
        ...village.spells,
        [spellType]: (village.spells[spellType] ?? 0) + 1,
      },
    },
  };
}

export function dismissSpell(
  village: VillageState,
  spellType: SpellType
): VillageState {
  const current = village.spells[spellType] ?? 0;
  if (current <= 0) return village;
  const def = SPELL_CATALOG[spellType];
  const caps = getResourceCaps(village);
  return {
    ...village,
    elixir: Math.min(caps.maxElixir, village.elixir + def.brewCostElixir),
    spells: {
      ...village.spells,
      [spellType]: current - 1,
    },
  };
}

export function hasTrainingQueueEntries(queue?: TrainingQueueSnapshot): boolean {
  if (!queue) return false;
  for (const count of Object.values(queue.army ?? {})) {
    if ((count ?? 0) > 0) return true;
  }
  for (const count of Object.values(queue.spells ?? {})) {
    if ((count ?? 0) > 0) return true;
  }
  return false;
}

export function cloneTrainingQueue(queue?: TrainingQueueSnapshot): TrainingQueueSnapshot {
  const army: Partial<Record<TroopType, number>> = {};
  const spells: Partial<Record<SpellType, number>> = {};
  if (queue?.army) {
    for (const t of TROOP_ORDER) {
      const c = Math.floor(queue.army[t] ?? 0);
      if (c > 0) army[t] = c;
    }
  }
  if (queue?.spells) {
    for (const s of SPELL_ORDER) {
      const c = Math.floor(queue.spells[s] ?? 0);
      if (c > 0) spells[s] = c;
    }
  }
  return { army, spells };
}

export function repeatTrainingQueue(
  village: VillageState,
  queue: TrainingQueueSnapshot | undefined = village.lastTrainingQueue
):
  | {
      ok: true;
      next: VillageState;
      trainedTroopsCount: number;
      brewedSpellsCount: number;
    }
  | { ok: false; reason: string } {
  if (!hasTrainingQueueEntries(queue) || !queue) {
    return { ok: false, reason: '暂无上次训练记录' };
  }

  let cur = village;
  let trainedTroopsCount = 0;
  let brewedSpellsCount = 0;
  let lastFailureReason: string | null = null;

  for (const tType of TROOP_ORDER) {
    const targetCount = Math.max(0, Math.floor(queue.army?.[tType] ?? 0));
    for (let i = 0; i < targetCount; i++) {
      const res = trainTroop(cur, tType);
      if (!res.ok) {
        lastFailureReason = res.reason;
        break;
      }
      cur = res.next;
      trainedTroopsCount += 1;
    }
  }

  for (const sType of SPELL_ORDER) {
    const targetCount = Math.max(0, Math.floor(queue.spells?.[sType] ?? 0));
    for (let i = 0; i < targetCount; i++) {
      const res = brewSpell(cur, sType);
      if (!res.ok) {
        lastFailureReason = res.reason;
        break;
      }
      cur = res.next;
      brewedSpellsCount += 1;
    }
  }

  if (trainedTroopsCount + brewedSpellsCount === 0) {
    return {
      ok: false,
      reason: lastFailureReason ?? '当前空间或圣水不足，无法重复训练',
    };
  }

  return {
    ok: true,
    next: cur,
    trainedTroopsCount,
    brewedSpellsCount,
  };
}

export const MAX_FAVORITE_ARMIES = 8;

export function suggestFavoriteArmyName(
  army: Partial<Record<TroopType, number>>,
  spells: Partial<Record<SpellType, number>>
): string {
  const giants = army.giant ?? 0;
  const balloons = army.balloon ?? 0;
  const archers = army.archer ?? 0;
  const barbarians = army.barbarian ?? 0;
  const goblins = army.goblin ?? 0;
  const heals = spells.heal ?? 0;

  if (giants > 0 && heals > 0) return 'Giant-Healer';
  if (balloons > 0) return '气球空袭流';
  if (giants > 0 && archers > 0) return '胖弓推进流';
  if (goblins >= 6) return '哥布林掠夺流';
  if (barbarians > 0 && archers > 0) return '野蛮弓箭流';
  return '自定义配兵';
}

export function saveFavoriteArmyComposition(
  village: VillageState,
  rawName: string,
  source: TrainingQueueSnapshot = { army: village.army, spells: village.spells },
  nowMs = Date.now()
):
  | { ok: true; next: VillageState; favorite: FavoriteArmyComposition }
  | { ok: false; reason: string } {
  const trimmedName = rawName.trim().slice(0, 24);
  if (!trimmedName) {
    return { ok: false, reason: '请输入配兵方案名称' };
  }
  const cloned = cloneTrainingQueue(source);
  if (!hasTrainingQueueEntries(cloned)) {
    return { ok: false, reason: '当前军队与法术为空，无法保存配兵方案' };
  }

  const existing = village.favoriteArmies ?? [];
  const favorite: FavoriteArmyComposition = {
    id: `fav_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName,
    army: cloned.army,
    spells: cloned.spells,
    createdAtMs: nowMs,
  };

  // Replace if a scheme with the exact same name exists, otherwise prepend cleanly within limit
  const filtered = existing.filter((item) => item.name !== trimmedName);
  const nextFavorites = [favorite, ...filtered].slice(0, MAX_FAVORITE_ARMIES);

  return {
    ok: true,
    favorite,
    next: {
      ...village,
      favoriteArmies: nextFavorites,
    },
  };
}

export function deleteFavoriteArmyComposition(
  village: VillageState,
  favoriteId: string
): VillageState {
  const nextFavorites = (village.favoriteArmies ?? []).filter(
    (item) => item.id !== favoriteId
  );
  return {
    ...village,
    favoriteArmies: nextFavorites,
  };
}

export function queueFavoriteArmyComposition(
  village: VillageState,
  favoriteId: string,
  mode: 'top_up' | 'append' = 'top_up'
):
  | {
      ok: true;
      next: VillageState;
      favorite: FavoriteArmyComposition;
      trainedTroopsCount: number;
      brewedSpellsCount: number;
    }
  | { ok: false; reason: string } {
  const fav = (village.favoriteArmies ?? []).find((item) => item.id === favoriteId);
  if (!fav) {
    return { ok: false, reason: '未找到该预设配兵方案' };
  }

  let queueToTrain: TrainingQueueSnapshot;

  if (mode === 'top_up') {
    // Smart top-up: calculate the difference between preset target and current army
    const neededArmy: Partial<Record<TroopType, number>> = {};
    const neededSpells: Partial<Record<SpellType, number>> = {};
    let hasAnyDeficit = false;

    for (const tType of TROOP_ORDER) {
      const targetCount = fav.army?.[tType] ?? 0;
      const currentCount = village.army?.[tType] ?? 0;
      if (targetCount > currentCount) {
        neededArmy[tType] = targetCount - currentCount;
        hasAnyDeficit = true;
      }
    }

    for (const sType of SPELL_ORDER) {
      const targetCount = fav.spells?.[sType] ?? 0;
      const currentCount = village.spells?.[sType] ?? 0;
      if (targetCount > currentCount) {
        neededSpells[sType] = targetCount - currentCount;
        hasAnyDeficit = true;
      }
    }

    if (!hasAnyDeficit) {
      const usedTroops = getUsedTroopSpace(village.army);
      const usedSpells = getUsedSpellSpace(village.spells);
      if (usedTroops > 0 || usedSpells > 0) {
        return { ok: false, reason: '当前部队已完全达到该预设配比，无需补充填充' };
      }
      queueToTrain = { army: fav.army, spells: fav.spells };
    } else {
      queueToTrain = { army: neededArmy, spells: neededSpells };
    }
  } else {
    // Append mode: train full preset composition directly
    queueToTrain = { army: fav.army, spells: fav.spells };
  }

  const res = repeatTrainingQueue(village, queueToTrain);
  if (!res.ok) {
    return res;
  }
  return {
    ok: true,
    favorite: fav,
    trainedTroopsCount: res.trainedTroopsCount,
    brewedSpellsCount: res.brewedSpellsCount,
    next: {
      ...res.next,
      lastTrainingQueue: cloneTrainingQueue({ army: fav.army, spells: fav.spells }),
    },
  };
}

export interface ResourceProductionInfo {
  resourceType: 'gold' | 'elixir' | 'dark_elixir';
  resourceLabel: '金币' | '圣水' | '暗黑重油';
  perHour: number;
  basePerHour: number;
  nextLevelPerHour: number | null;
  stored: number;
  capacity: number;
  isPausedByUpgrade: boolean;
}

export function getBuildingProductionInfo(
  building: PlacedBuilding
): ResourceProductionInfo | null {
  if (
    building.type !== 'gold_mine' &&
    building.type !== 'elixir_collector' &&
    building.type !== 'dark_elixir_drill'
  ) {
    return null;
  }

  const resourceType =
    building.type === 'gold_mine'
      ? 'gold'
      : building.type === 'elixir_collector'
        ? 'elixir'
        : 'dark_elixir';
  const resourceLabel =
    resourceType === 'gold' ? '金币' : resourceType === 'elixir' ? '圣水' : '暗黑重油';
  const isPausedByUpgrade = building.upgradingToLevel !== undefined;

  const activeStats = building.level > 0 ? getBuildingLevelStats(building.type, building.level) : null;
  const basePerHour = activeStats?.productionPerHour ?? 0;
  const perHour = isPausedByUpgrade ? 0 : basePerHour;
  const capacity = activeStats?.storageCapacity ?? 0;
  const stored = Math.floor(building.storedResource ?? 0);

  const nextLevel = isPausedByUpgrade
    ? (building.upgradingToLevel ?? 1)
    : building.level + 1;
  const nextStats = getBuildingLevelStats(building.type, nextLevel);
  const nextLevelPerHour = nextStats?.productionPerHour ?? null;

  return {
    resourceType,
    resourceLabel,
    perHour,
    basePerHour,
    nextLevelPerHour,
    stored,
    capacity,
    isPausedByUpgrade,
  };
}

export function getVillageProductionRates(village: VillageState): {
  goldPerHour: number;
  elixirPerHour: number;
  darkElixirPerHour: number;
} {
  let goldPerHour = 0;
  let elixirPerHour = 0;
  let darkElixirPerHour = 0;

  for (const b of village.buildings) {
    const info = getBuildingProductionInfo(b);
    if (!info) continue;
    if (info.resourceType === 'gold') goldPerHour += info.perHour;
    else if (info.resourceType === 'elixir') elixirPerHour += info.perHour;
    else darkElixirPerHour += info.perHour;
  }

  return { goldPerHour, elixirPerHour, darkElixirPerHour };
}

export interface EditModeBuildingEntry {
  id: string;
  type: BuildingType;
  level: number;
  gx: number;
  gy: number;
  placed: boolean;
}

export interface EditModeState {
  entries: EditModeBuildingEntry[];
  selectedId: string | null;
  activeTrayType: BuildingType | null;
  mapSize?: number;
}

export interface StashedBuildingGroup {
  type: BuildingType;
  count: number;
  highestLevel: number;
  nextId: string;
}

export function getVillageMapSize(
  village: Pick<VillageState, 'mapSize' | 'buildings'>
): number {
  let maxBound = Math.max(GRID_SIZE, village.mapSize ?? GRID_SIZE);
  for (const b of village.buildings) {
    const s = BUILDING_CATALOG[b.type]?.size ?? 3;
    maxBound = Math.max(maxBound, b.gx + s, b.gy + s);
  }
  return maxBound;
}

export function getRequiredMapSizeForBuildings(
  entries: Array<{ type: BuildingType }>,
  currentMapSize = GRID_SIZE
): number {
  let nonWallAreaWithMargin = 0;
  let nonWallCount = 0;
  let wallCount = 0;

  for (const entry of entries) {
    const size = BUILDING_CATALOG[entry.type]?.size ?? 3;
    if (entry.type === 'wall') {
      wallCount += 1;
    } else {
      nonWallCount += 1;
      // Reserve 1 tile corridor around non-wall buildings so every building is easy to tap
      nonWallAreaWithMargin += (size + 1.4) * (size + 1.4);
    }
  }

  const totalArea = nonWallAreaWithMargin * 1.38 + wallCount * 1.45;
  const rawSide = Math.ceil(Math.sqrt(totalArea)) + 4;
  // Expand beyond 28 once building density grows so spacing never feels cramped
  const densitySide =
    nonWallCount >= 22 || entries.length >= 42
      ? Math.max(rawSide, GRID_SIZE + 4)
      : rawSide;
  const snapped = Math.ceil(Math.max(GRID_SIZE, currentMapSize, densitySide) / 4) * 4;
  return Math.min(80, snapped);
}

export function createEditModeState(village: VillageState): EditModeState {
  return {
    entries: village.buildings.map((b) => ({
      id: b.id,
      type: b.type,
      level: b.level,
      gx: b.gx,
      gy: b.gy,
      placed: true,
    })),
    selectedId: null,
    activeTrayType: null,
    mapSize: getVillageMapSize(village),
  };
}

export function getEditPlacedBuildings(state: EditModeState): PlacedBuilding[] {
  return state.entries
    .filter((e) => e.placed)
    .map((e) => ({
      id: e.id,
      type: e.type,
      level: e.level,
      gx: e.gx,
      gy: e.gy,
    }));
}

export function getStashedBuildingGroups(state: EditModeState): StashedBuildingGroup[] {
  const byType = new Map<BuildingType, StashedBuildingGroup>();
  for (const entry of state.entries) {
    if (entry.placed) continue;
    const existing = byType.get(entry.type);
    if (existing) {
      existing.count += 1;
      existing.highestLevel = Math.max(existing.highestLevel, entry.level);
    } else {
      byType.set(entry.type, {
        type: entry.type,
        count: 1,
        highestLevel: entry.level,
        nextId: entry.id,
      });
    }
  }
  const catalogOrder = Object.keys(BUILDING_CATALOG) as BuildingType[];
  return Array.from(byType.values()).sort(
    (a, b) => catalogOrder.indexOf(a.type) - catalogOrder.indexOf(b.type)
  );
}

export function hideAllBuildingsInEdit(state: EditModeState): EditModeState {
  const nextEntries = state.entries.map((e) => ({
    ...e,
    placed: false,
  }));
  const nextState: EditModeState = {
    entries: nextEntries,
    selectedId: null,
    activeTrayType: null,
    mapSize: state.mapSize,
  };
  const groups = getStashedBuildingGroups(nextState);
  return {
    ...nextState,
    activeTrayType: groups[0]?.type ?? null,
  };
}

export function hideBuildingInEdit(
  state: EditModeState,
  buildingId: string
): EditModeState {
  const target = state.entries.find((e) => e.id === buildingId);
  if (!target) return state;
  return {
    ...state,
    entries: state.entries.map((e) =>
      e.id === buildingId ? { ...e, placed: false } : e
    ),
    selectedId: state.selectedId === buildingId ? null : state.selectedId,
    activeTrayType: target.type,
  };
}

export function restoreAllBuildingsInEdit(village: VillageState): EditModeState {
  return createEditModeState(village);
}

export function placeOrMoveBuildingInEdit(
  state: EditModeState,
  buildingId: string,
  gx: number,
  gy: number
): { ok: true; next: EditModeState } | { ok: false; reason: string } {
  const target = state.entries.find((e) => e.id === buildingId);
  if (!target) {
    return { ok: false, reason: '建筑不存在' };
  }
  const size = BUILDING_CATALOG[target.type].size;
  const gridSize = state.mapSize ?? GRID_SIZE;
  const placedBuildings = getEditPlacedBuildings(state);
  if (!canPlaceBuilding(gx, gy, size, placedBuildings, buildingId, gridSize)) {
    return { ok: false, reason: '目标位置存在阻挡或超出领地范围' };
  }

  const nextEntries = state.entries.map((e) =>
    e.id === buildingId ? { ...e, gx, gy, placed: true } : e
  );
  const remainingSameType = nextEntries.some(
    (e) => !e.placed && e.type === target.type
  );

  let nextActiveTray = state.activeTrayType;
  if (!remainingSameType && nextActiveTray === target.type) {
    const nextGroup = nextEntries.find((e) => !e.placed);
    nextActiveTray = nextGroup ? nextGroup.type : null;
  }

  return {
    ok: true,
    next: {
      entries: nextEntries,
      selectedId: target.placed ? buildingId : null,
      activeTrayType: nextActiveTray,
      mapSize: gridSize,
    },
  };
}

export function applyEditLayoutToVillage(
  village: VillageState,
  state: EditModeState
): { ok: true; next: VillageState } | { ok: false; reason: string } {
  const unplacedCount = state.entries.filter((e) => !e.placed).length;
  if (unplacedCount > 0) {
    return {
      ok: false,
      reason: `还有 ${unplacedCount} 座建筑未放置，请先全部放回村庄再保存`,
    };
  }

  const targetMapSize = Math.max(getVillageMapSize(village), state.mapSize ?? GRID_SIZE);
  const entryById = new Map(state.entries.map((e) => [e.id, e]));
  const verifiedPlaced: PlacedBuilding[] = [];

  for (const b of village.buildings) {
    const draft = entryById.get(b.id);
    if (!draft || !draft.placed) {
      return { ok: false, reason: '阵型数据不完整，请重新检查建筑放置' };
    }
    const size = BUILDING_CATALOG[b.type].size;
    if (!canPlaceBuilding(draft.gx, draft.gy, size, verifiedPlaced, undefined, targetMapSize)) {
      return { ok: false, reason: '存在重叠或越界建筑，无法保存阵型' };
    }
    verifiedPlaced.push({
      ...b,
      gx: draft.gx,
      gy: draft.gy,
    });
  }

  // Only update (gx, gy) and mapSize; preserve storedResource, lastCollectedAt, lastTickAt, upgrades, etc.
  return {
    ok: true,
    next: {
      ...village,
      ...(targetMapSize > GRID_SIZE || village.mapSize !== undefined
        ? { mapSize: targetMapSize }
        : {}),
      buildings: verifiedPlaced,
    },
  };
}

export interface AutoTileBounds {
  minGx: number;
  maxGx: number;
  minGy: number;
  maxGy: number;
  spanX: number;
  spanY: number;
  centerGx: number;
  centerGy: number;
}

export interface AutoTileResult {
  ok: boolean;
  next: EditModeState;
  placedCount: number;
  totalCount: number;
  mapSize: number;
  expanded: boolean;
  bounds: AutoTileBounds;
  centerWorld: { x: number; y: number };
  recommendedZoom: number;
  message: string;
}

/**
 * Automatically untangles, spreads out, and tiles all buildings in EditModeState
 * using `placeOrMoveBuildingInEdit` to guarantee zero overlapping, comfortable margins
 * for effortless tapping/clicking, and automatic map grid expansion based on building count.
 */
export function autoTileBuildingsInEdit(
  state: EditModeState,
  preferredCenterGx?: number,
  preferredCenterGy?: number
): AutoTileResult {
  const previousMapSize = state.mapSize ?? GRID_SIZE;
  const totalCount = state.entries.length;
  if (totalCount === 0) {
    const fallbackCenter = Math.floor(previousMapSize / 2);
    return {
      ok: true,
      next: { ...state, mapSize: previousMapSize },
      placedCount: 0,
      totalCount: 0,
      mapSize: previousMapSize,
      expanded: false,
      bounds: {
        minGx: fallbackCenter,
        maxGx: fallbackCenter,
        minGy: fallbackCenter,
        maxGy: fallbackCenter,
        spanX: 0,
        spanY: 0,
        centerGx: fallbackCenter,
        centerGy: fallbackCenter,
      },
      centerWorld: gridToWorld(fallbackCenter, fallbackCenter),
      recommendedZoom: 1.05,
      message: '当前无建筑需要微调',
    };
  }

  // Prioritize Town Hall first, then large 4x4/3x3 buildings, then 2x2, then walls (1x1)
  const sortedEntries = [...state.entries].sort((a, b) => {
    const sizeA = BUILDING_CATALOG[a.type]?.size ?? 3;
    const sizeB = BUILDING_CATALOG[b.type]?.size ?? 3;
    if (a.type === 'town_hall') return -1;
    if (b.type === 'town_hall') return 1;
    const isWallA = a.type === 'wall';
    const isWallB = b.type === 'wall';
    if (isWallA !== isWallB) return isWallA ? 1 : -1;
    if (sizeA !== sizeB) return sizeB - sizeA;
    if (a.type !== b.type) return a.type.localeCompare(b.type);
    return a.id.localeCompare(b.id);
  });

  const conflictsWithPlaced = (
    gx: number,
    gy: number,
    size: number,
    entryType: BuildingType,
    nonWallMargin: number,
    placed: PlacedBuilding[]
  ): boolean => {
    for (const b of placed) {
      const bSize = BUILDING_CATALOG[b.type]?.size ?? 3;
      const effectiveMargin =
        entryType === 'wall' && b.type === 'wall' ? 0 : nonWallMargin;
      const overlapX = gx - effectiveMargin < b.gx + bSize && gx + size + effectiveMargin > b.gx;
      const overlapY = gy - effectiveMargin < b.gy + bSize && gy + size + effectiveMargin > b.gy;
      if (overlapX && overlapY) return true;
    }
    return false;
  };

  const tryLayoutAtSize = (targetMapSize: number, requireNonWallMargin: boolean) => {
    let currentState: EditModeState = {
      entries: state.entries.map((e) => ({ ...e, placed: false })),
      selectedId: null,
      activeTrayType: null,
      mapSize: targetMapSize,
    };

    const defaultCenter = Math.floor(targetMapSize / 2);
    const centerTarget = {
      gx: Math.min(targetMapSize - 4, Math.max(2, preferredCenterGx ?? defaultCenter)),
      gy: Math.min(targetMapSize - 4, Math.max(2, preferredCenterGy ?? defaultCenter)),
    };

    let allSpacedCleanly = true;

    for (const entry of sortedEntries) {
      const size = BUILDING_CATALOG[entry.type]?.size ?? 3;
      let placedSuccess = false;

      if (entry.type === 'town_hall') {
        const thGx = Math.max(0, Math.floor(centerTarget.gx - size / 2));
        const thGy = Math.max(0, Math.floor(centerTarget.gy - size / 2));
        const res = placeOrMoveBuildingInEdit(currentState, entry.id, thGx, thGy);
        if (res.ok) {
          currentState = res.next;
          placedSuccess = true;
          continue;
        }
      }

      const marginsToTry = requireNonWallMargin ? [1] : entry.type === 'wall' ? [1, 0] : [1, 0];

      for (const margin of marginsToTry) {
        if (placedSuccess) break;
        const placedList = getEditPlacedBuildings(currentState);
        let foundSpot: { gx: number; gy: number } | null = null;

        for (let radius = 0; radius <= targetMapSize; radius++) {
          if (foundSpot) break;
          for (let dx = -radius; dx <= radius; dx++) {
            if (foundSpot) break;
            for (let dy = -radius; dy <= radius; dy++) {
              if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
              const testGx = centerTarget.gx + dx;
              const testGy = centerTarget.gy + dy;
              if (
                testGx < 0 ||
                testGy < 0 ||
                testGx + size > targetMapSize ||
                testGy + size > targetMapSize
              ) {
                continue;
              }
              if (conflictsWithPlaced(testGx, testGy, size, entry.type, margin, placedList)) {
                continue;
              }
              if (canPlaceBuilding(testGx, testGy, size, placedList, undefined, targetMapSize)) {
                foundSpot = { gx: testGx, gy: testGy };
                break;
              }
            }
          }
        }

        if (foundSpot) {
          const res = placeOrMoveBuildingInEdit(
            currentState,
            entry.id,
            foundSpot.gx,
            foundSpot.gy
          );
          if (res.ok) {
            currentState = res.next;
            placedSuccess = true;
            break;
          }
        }
      }

      if (!placedSuccess && !requireNonWallMargin) {
        const placedList = getEditPlacedBuildings(currentState);
        for (let gx = 0; gx <= targetMapSize - size; gx++) {
          if (placedSuccess) break;
          for (let gy = 0; gy <= targetMapSize - size; gy++) {
            if (canPlaceBuilding(gx, gy, size, placedList, undefined, targetMapSize)) {
              const res = placeOrMoveBuildingInEdit(currentState, entry.id, gx, gy);
              if (res.ok) {
                currentState = res.next;
                placedSuccess = true;
                break;
              }
            }
          }
        }
      }

      if (!placedSuccess) {
        allSpacedCleanly = false;
        if (requireNonWallMargin) {
          return { state: currentState, allPlaced: false, allSpacedCleanly: false };
        }
      }
    }

    const placedCount = currentState.entries.filter((e) => e.placed).length;
    return {
      state: currentState,
      allPlaced: placedCount === totalCount,
      allSpacedCleanly,
    };
  };

  let targetMapSize = getRequiredMapSizeForBuildings(state.entries, previousMapSize);
  let attempt = tryLayoutAtSize(targetMapSize, true);

  // Automatically expand the map grid by +4 until every building fits cleanly with margin >= 1
  while (!attempt.allPlaced && targetMapSize < 80) {
    targetMapSize = Math.min(80, targetMapSize + 4);
    attempt = tryLayoutAtSize(targetMapSize, true);
  }

  // Final safety fallback if an extreme village exceeds 80x80 with margin=1
  if (!attempt.allPlaced) {
    attempt = tryLayoutAtSize(targetMapSize, false);
  }

  const currentState = attempt.state;

  // Calculate bounding box and center
  let minGx = targetMapSize;
  let maxGx = 0;
  let minGy = targetMapSize;
  let maxGy = 0;
  let placedCount = 0;

  for (const b of currentState.entries) {
    if (!b.placed) continue;
    placedCount += 1;
    const bSize = BUILDING_CATALOG[b.type]?.size ?? 3;
    minGx = Math.min(minGx, b.gx);
    maxGx = Math.max(maxGx, b.gx + bSize);
    minGy = Math.min(minGy, b.gy);
    maxGy = Math.max(maxGy, b.gy + bSize);
  }

  if (placedCount === 0) {
    const mid = Math.floor(targetMapSize / 2);
    minGx = mid;
    maxGx = mid;
    minGy = mid;
    maxGy = mid;
  }

  const spanX = Math.max(1, maxGx - minGx);
  const spanY = Math.max(1, maxGy - minGy);
  const maxSpan = Math.max(spanX, spanY);
  const centerGx = (minGx + maxGx) / 2;
  const centerGy = (minGy + maxGy) / 2;
  const centerWorld = gridToWorld(centerGx, centerGy);

  // Dynamic zoom: scale viewport to smoothly fit the layout and any expanded map
  const spanRatio = maxSpan / GRID_SIZE;
  const recommendedZoom = Number(
    Math.min(1.22, Math.max(0.38, 1.32 - spanRatio * 0.54)).toFixed(2)
  );
  const expanded = targetMapSize > previousMapSize;

  return {
    ok: placedCount === totalCount,
    next: currentState,
    placedCount,
    totalCount,
    mapSize: targetMapSize,
    expanded,
    bounds: {
      minGx,
      maxGx,
      minGy,
      maxGy,
      spanX,
      spanY,
      centerGx,
      centerGy,
    },
    centerWorld,
    recommendedZoom,
    message:
      placedCount === totalCount
        ? expanded
          ? `已一键微调并平铺全部 ${placedCount} 座建筑，地图已自动扩展至 ${targetMapSize}×${targetMapSize}，间距均匀易点选`
          : `已自动平铺所有 ${placedCount} 座建筑，间距均匀无重叠，并自适应扩展视口`
        : `已平铺 ${placedCount}/${totalCount} 座建筑，部分建筑请手动放置`,
  };
}

export function autoTileVillageLayout(village: VillageState): {
  nextVillage: VillageState;
  result: AutoTileResult;
} {
  const editState = createEditModeState(village);
  const tiled = autoTileBuildingsInEdit(editState);
  const applied = applyEditLayoutToVillage(village, tiled.next);
  return {
    nextVillage: applied.ok ? applied.next : village,
    result: tiled,
  };
}

export interface HeroKingVillageStatus {
  hasAltar: boolean;
  altarBuilding: PlacedBuilding | null;
  level: number;
  stats: HeroKingStats;
  isUpgrading: boolean;
  isRecovering: boolean;
  remainingRecoverySec: number;
  hpPercent: number;
  isSleeping: boolean;
  canDeploy: boolean;
}

export function getHeroKingVillageStatus(
  village: VillageState,
  nowMs = Date.now()
): HeroKingVillageStatus {
  const altar = village.buildings.find((b) => b.type === 'barbarian_king_altar') ?? null;
  if (!altar) {
    const defaultStats = getHeroKingStats(1);
    return {
      hasAltar: false,
      altarBuilding: null,
      level: 1,
      stats: defaultStats,
      isUpgrading: false,
      isRecovering: false,
      remainingRecoverySec: 0,
      hpPercent: 100,
      isSleeping: false,
      canDeploy: false,
    };
  }

  const level = altar.level;
  const stats = getHeroKingStats(level);
  const isUpgrading = altar.upgradingToLevel !== undefined;
  const king = village.barbarianKing;
  const isSleeping = Boolean(king?.isSleeping);

  let isRecovering = false;
  let remainingRecoverySec = 0;
  let hpPercent = king?.hpPercent ?? 100;

  if (king?.recoveringUntilMs && king.recoveringUntilMs > nowMs) {
    isRecovering = true;
    remainingRecoverySec = Math.ceil((king.recoveringUntilMs - nowMs) / 1000);
    const totalSec = king.recoveryTotalSec ?? stats.recoveryTimeSec;
    if (totalSec > 0) {
      const recoveredFrac = Math.max(0, Math.min(1, 1 - remainingRecoverySec / totalSec));
      hpPercent = Math.min(100, Math.floor(recoveredFrac * 100));
    }
  } else if (king?.recoveringUntilMs && king.recoveringUntilMs <= nowMs) {
    hpPercent = 100;
  }

  const canDeploy = !isUpgrading && !isRecovering;

  return {
    hasAltar: true,
    altarBuilding: altar,
    level,
    stats,
    isUpgrading,
    isRecovering,
    remainingRecoverySec,
    hpPercent,
    isSleeping,
    canDeploy,
  };
}

export function healHeroKingWithGems(
  village: VillageState,
  nowMs = Date.now()
): { ok: true; next: VillageState; gemsSpent: number } | { ok: false; reason: string } {
  const status = getHeroKingVillageStatus(village, nowMs);
  if (!status.hasAltar) {
    return { ok: false, reason: '村庄尚未建造野蛮人之王祭坛' };
  }
  if (!status.isRecovering && status.hpPercent >= 100) {
    return { ok: false, reason: '野蛮人之王精力充沛，处于完全就绪状态' };
  }
  const gemsCost = Math.max(1, Math.min(15, Math.ceil(status.remainingRecoverySec / 30)));
  if (village.gems < gemsCost) {
    return { ok: false, reason: `宝石不足，立即唤醒需要 ${gemsCost} 宝石` };
  }

  const nextKing: HeroState = {
    level: status.level,
    hpPercent: 100,
    recoveringUntilMs: undefined,
    recoveryTotalSec: undefined,
    isSleeping: status.isSleeping,
  };

  return {
    ok: true,
    gemsSpent: gemsCost,
    next: {
      ...village,
      gems: village.gems - gemsCost,
      barbarianKing: nextKing,
    },
  };
}

export function toggleHeroKingSleep(village: VillageState): VillageState {
  const king = village.barbarianKing;
  const nextSleeping = !king?.isSleeping;
  const altar = village.buildings.find((b) => b.type === 'barbarian_king_altar');
  const level = altar?.level ?? 1;

  return {
    ...village,
    barbarianKing: {
      level,
      hpPercent: king?.hpPercent ?? 100,
      recoveringUntilMs: king?.recoveringUntilMs,
      recoveryTotalSec: king?.recoveryTotalSec,
      isSleeping: nextSleeping,
    },
  };
}

export interface HeroQueenVillageStatus {
  hasAltar: boolean;
  altarBuilding: PlacedBuilding | null;
  level: number;
  stats: HeroQueenStats;
  isUpgrading: boolean;
  isRecovering: boolean;
  remainingRecoverySec: number;
  hpPercent: number;
  isSleeping: boolean;
  canDeploy: boolean;
}

export function getHeroQueenVillageStatus(
  village: VillageState,
  nowMs = Date.now()
): HeroQueenVillageStatus {
  const altar = village.buildings.find((b) => b.type === 'archer_queen_altar') ?? null;
  if (!altar) {
    const defaultStats = getHeroQueenStats(1);
    return {
      hasAltar: false,
      altarBuilding: null,
      level: 1,
      stats: defaultStats,
      isUpgrading: false,
      isRecovering: false,
      remainingRecoverySec: 0,
      hpPercent: 100,
      isSleeping: false,
      canDeploy: false,
    };
  }

  const level = altar.level;
  const stats = getHeroQueenStats(level);
  const isUpgrading = altar.upgradingToLevel !== undefined;
  const queen = village.archerQueen;
  const isSleeping = Boolean(queen?.isSleeping);

  let isRecovering = false;
  let remainingRecoverySec = 0;
  let hpPercent = queen?.hpPercent ?? 100;

  if (queen?.recoveringUntilMs && queen.recoveringUntilMs > nowMs) {
    isRecovering = true;
    remainingRecoverySec = Math.ceil((queen.recoveringUntilMs - nowMs) / 1000);
    const totalSec = queen.recoveryTotalSec ?? stats.recoveryTimeSec;
    if (totalSec > 0) {
      const recoveredFrac = Math.max(0, Math.min(1, 1 - remainingRecoverySec / totalSec));
      hpPercent = Math.min(100, Math.floor(recoveredFrac * 100));
    }
  } else if (queen?.recoveringUntilMs && queen.recoveringUntilMs <= nowMs) {
    hpPercent = 100;
  }

  const canDeploy = !isUpgrading && !isRecovering;

  return {
    hasAltar: true,
    altarBuilding: altar,
    level,
    stats,
    isUpgrading,
    isRecovering,
    remainingRecoverySec,
    hpPercent,
    isSleeping,
    canDeploy,
  };
}

export function healHeroQueenWithGems(
  village: VillageState,
  nowMs = Date.now()
): { ok: true; next: VillageState; gemsSpent: number } | { ok: false; reason: string } {
  const status = getHeroQueenVillageStatus(village, nowMs);
  if (!status.hasAltar) {
    return { ok: false, reason: '村庄尚未建造弓箭女皇祭坛' };
  }
  if (!status.isRecovering && status.hpPercent >= 100) {
    return { ok: false, reason: '弓箭女皇精力充沛，处于完全就绪状态' };
  }
  const gemsCost = Math.max(1, Math.min(15, Math.ceil(status.remainingRecoverySec / 30)));
  if (village.gems < gemsCost) {
    return { ok: false, reason: `宝石不足，立即唤醒需要 ${gemsCost} 宝石` };
  }

  const nextQueen: HeroState = {
    level: status.level,
    hpPercent: 100,
    recoveringUntilMs: undefined,
    recoveryTotalSec: undefined,
    isSleeping: status.isSleeping,
  };

  return {
    ok: true,
    gemsSpent: gemsCost,
    next: {
      ...village,
      gems: village.gems - gemsCost,
      archerQueen: nextQueen,
    },
  };
}

export function toggleHeroQueenSleep(village: VillageState): VillageState {
  const queen = village.archerQueen;
  const nextSleeping = !queen?.isSleeping;
  const altar = village.buildings.find((b) => b.type === 'archer_queen_altar');
  const level = altar?.level ?? 1;

  return {
    ...village,
    archerQueen: {
      level,
      hpPercent: queen?.hpPercent ?? 100,
      recoveringUntilMs: queen?.recoveringUntilMs,
      recoveryTotalSec: queen?.recoveryTotalSec,
      isSleeping: nextSleeping,
    },
  };
}


