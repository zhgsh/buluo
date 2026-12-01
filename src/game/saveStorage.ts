import {
  createInitialVillage,
  getHeroKingStats,
  getHeroQueenStats,
  SPELL_ORDER,
  TROOP_ORDER,
} from './catalog';
import {
  ensureDailyMissions,
  getLocalDateKey,
  recordBattleMissions,
  recordMissionProgress,
} from './dailyMissions';
import { normalizeTutorialProgress } from './guideCatalog';
import { recordClanWarPlayerAttack } from './clanWarLogic';
import { appendBattleReplay } from './replayLogic';
import type {
  BattleReplay,
  BattleResult,
  HeroState,
  SpellType,
  TroopType,
  VillageState,
} from './types';
import {
  cloneTrainingQueue,
  getResourceCaps,
  hasTrainingQueueEntries,
  tickVillage,
} from './villageLogic';
import { calculateBattleRelicShardReward } from './warRelicsAndTrials';

export const SAVE_STORAGE_KEY = 'clash_of_realms_save_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface WxStorageApi {
  getStorageSync?: (key: string) => unknown;
  setStorageSync?: (key: string, data: string) => void;
  removeStorageSync?: (key: string) => void;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    return window.localStorage;
  }
  const wxObj = (globalThis as unknown as { wx?: WxStorageApi }).wx;
  if (wxObj?.getStorageSync && wxObj?.setStorageSync && wxObj?.removeStorageSync) {
    return {
      getItem: (key) => {
        try {
          const val = wxObj.getStorageSync!(key);
          return typeof val === 'string' && val.length > 0 ? val : null;
        } catch {
          return null;
        }
      },
      setItem: (key, value) => {
        wxObj.setStorageSync!(key, value);
      },
      removeItem: (key) => {
        wxObj.removeStorageSync!(key);
      },
    };
  }
  return null;
}

export function serializeVillageSave(village: VillageState): string {
  return JSON.stringify(village);
}

export function saveVillageToStorage(
  village: VillageState,
  storage: StorageLike | null = getDefaultStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_STORAGE_KEY, serializeVillageSave(village));
    return true;
  } catch {
    return false;
  }
}

export function clearVillageSave(
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage removal failure
  }
}

export function loadSavedVillage(
  nowMs: number = Date.now(),
  storage: StorageLike | null = getDefaultStorage()
): { village: VillageState; hasSave: boolean } {
  const dateKey = getLocalDateKey(nowMs);
  if (storage) {
    try {
      const raw = storage.getItem(SAVE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as VillageState;
        if (parsed && Array.isArray(parsed.buildings) && parsed.buildings.length > 0) {
          const { next: caughtUp } = tickVillage(parsed, nowMs);
          const defaultLevels: Record<TroopType, number> = {
            barbarian: 1,
            archer: 1,
            giant: 1,
            goblin: 1,
            wall_breaker: 1,
            balloon: 1,
            minion: 1,
            hog_rider: 1,
            valkyrie: 1,
          };
          const normalizedLevels: Partial<Record<TroopType, number>> = {
            ...defaultLevels,
            ...(caughtUp.troopLevels ?? {}),
          };
          const defaultSpellLevels: Record<SpellType, number> = {
            heal: 1,
            rage: 1,
            lightning: 1,
            jump: 1,
            freeze: 1,
          };
          const normalizedSpellLevels: Partial<Record<SpellType, number>> = {
            ...defaultSpellLevels,
            ...(caughtUp.spellLevels ?? {}),
          };
          const defaultArmy: Record<TroopType, number> = {
            barbarian: 0,
            archer: 0,
            giant: 0,
            goblin: 0,
            wall_breaker: 0,
            balloon: 0,
            minion: 0,
            hog_rider: 0,
            valkyrie: 0,
          };
          const defaultSpells: Record<SpellType, number> = {
            heal: 0,
            rage: 0,
            lightning: 0,
            jump: 0,
            freeze: 0,
          };
          return {
            village: ensureDailyMissions(
              {
                ...caughtUp,
                darkElixir: caughtUp.darkElixir ?? 0,
                army: { ...defaultArmy, ...(caughtUp.army ?? {}) },
                spells: { ...defaultSpells, ...(caughtUp.spells ?? {}) },
                troopLevels: normalizedLevels,
                spellLevels: normalizedSpellLevels,
                clearedNightRaidStages: caughtUp.clearedNightRaidStages ?? [],
                nightRaidStars: caughtUp.nightRaidStars ?? {},
                nightRaidHighWave: caughtUp.nightRaidHighWave ?? 0,
                clanWarStats: caughtUp.clanWarStats ?? {
                  wins: 0,
                  losses: 0,
                  draws: 0,
                  totalStars: 0,
                },
                tutorialProgress: normalizeTutorialProgress(caughtUp.tutorialProgress),
                relicShards: caughtUp.relicShards ?? 15,
                unlockedRelics:
                  caughtUp.unlockedRelics && Object.keys(caughtUp.unlockedRelics).length > 0
                    ? caughtUp.unlockedRelics
                    : { vanguard_horn: 1 },
                equippedRelic: caughtUp.equippedRelic ?? 'vanguard_horn',
                clearedTrialStages: caughtUp.clearedTrialStages ?? [],
                trialStars: caughtUp.trialStars ?? {},
              },
              dateKey
            ),
            hasSave: true,
          };
        }
      }
    } catch {
      // Ignore corrupt save data
    }
  }
  return {
    village: ensureDailyMissions(createInitialVillage(), dateKey),
    hasSave: false,
  };
}

export function applyBattleResultToVillage(
  cur: VillageState,
  r: BattleResult,
  dateKey = getLocalDateKey(),
  replay?: BattleReplay
): VillageState {
  // Friendly challenge: zero troop/spell/hero-recovery/loot/trophy cost!
  if (r.isFriendlyChallenge) {
    return ensureDailyMissions(
      {
        ...cur,
        battleReplays: replay
          ? appendBattleReplay(cur.battleReplays, replay)
          : cur.battleReplays,
      },
      dateKey
    );
  }

  // Trial challenge: zero troop/spell/reinforcement/hero-recovery/trophy cost, but pays loot + trial stars + relic shards!
  if (r.isTrial) {
    const caps = getResourceCaps(cur);
    const prevCleared = cur.clearedTrialStages ?? [];
    const stageId = r.trialStageId ?? 0;
    const previouslyClearedTrial = stageId > 0 && prevCleared.includes(stageId);
    const nextCleared =
      stageId > 0 && r.victory && r.stars > 0 && !previouslyClearedTrial
        ? [...prevCleared, stageId]
        : prevCleared;
    const nextTrialStars = { ...(cur.trialStars ?? {}) };
    if (stageId > 0) {
      nextTrialStars[stageId] = Math.max(nextTrialStars[stageId] ?? 0, r.stars);
    }
    const shardsEarned = calculateBattleRelicShardReward({
      victory: r.victory,
      stars: r.stars,
      isTrial: true,
      trialStageId: r.trialStageId,
      previouslyClearedTrial,
    });
    let nextVillage = ensureDailyMissions(
      {
        ...cur,
        gold: Math.min(caps.maxGold, cur.gold + r.lootGold),
        elixir: Math.min(caps.maxElixir, cur.elixir + r.lootElixir),
        darkElixir: Math.min(
          caps.maxDarkElixir,
          (cur.darkElixir ?? 0) + (r.lootDarkElixir ?? 0)
        ),
        relicShards: (cur.relicShards ?? 15) + shardsEarned,
        clearedTrialStages: nextCleared,
        trialStars: nextTrialStars,
        battleReplays: replay
          ? appendBattleReplay(cur.battleReplays, replay)
          : cur.battleReplays,
      },
      dateKey
    );
    nextVillage = recordBattleMissions(nextVillage, r, undefined, dateKey);
    return nextVillage;
  }

  // Troop battle mode: zero troop/spell/reinforcement/hero-recovery/trophy loss, but pays loot + troop battle stars + relic shards!
  if (r.isTroopBattleMode) {
    const caps = getResourceCaps(cur);
    const prevCleared = cur.clearedTroopBattleStages ?? [];
    const stageId = r.troopBattleStageId ?? 0;
    const previouslyCleared = stageId > 0 && prevCleared.includes(stageId);
    const nextCleared =
      stageId > 0 && r.victory && r.stars > 0 && !previouslyCleared
        ? [...prevCleared, stageId]
        : prevCleared;
    const nextTroopBattleStars = { ...(cur.troopBattleStars ?? {}) };
    if (stageId > 0) {
      nextTroopBattleStars[stageId] = Math.max(nextTroopBattleStars[stageId] ?? 0, r.stars);
    }
    const shardsEarned = r.rewardRelicShards ?? (r.victory ? 5 + r.stars * 3 : 0);
    let nextVillage = ensureDailyMissions(
      {
        ...cur,
        gold: Math.min(caps.maxGold, cur.gold + r.lootGold),
        elixir: Math.min(caps.maxElixir, cur.elixir + r.lootElixir),
        darkElixir: Math.min(
          caps.maxDarkElixir,
          (cur.darkElixir ?? 0) + (r.lootDarkElixir ?? 0)
        ),
        relicShards: (cur.relicShards ?? 15) + shardsEarned,
        clearedTroopBattleStages: nextCleared,
        troopBattleStars: nextTroopBattleStars,
        battleReplays: replay
          ? appendBattleReplay(cur.battleReplays, replay)
          : cur.battleReplays,
      },
      dateKey
    );
    nextVillage = recordBattleMissions(nextVillage, r, undefined, dateKey);
    return nextVillage;
  }

  const caps = getResourceCaps(cur);

  const nextArmy = { ...cur.army };
  for (const t of TROOP_ORDER) {
    const used = r.troopsDeployed[t] ?? 0;
    nextArmy[t] = Math.max(0, (nextArmy[t] ?? 0) - used);
  }

  const nextSpells = { ...cur.spells };
  for (const s of SPELL_ORDER) {
    const used = r.spellsUsed[s] ?? 0;
    nextSpells[s] = Math.max(0, (nextSpells[s] ?? 0) - used);
  }

  const nextReinforcements: Partial<Record<TroopType, number>> = {
    ...(cur.clanReinforcements ?? {}),
  };
  if (r.reinforcementsDeployed) {
    for (const t of TROOP_ORDER) {
      const used = r.reinforcementsDeployed[t] ?? 0;
      if (used > 0) {
        const rem = Math.max(0, (nextReinforcements[t] ?? 0) - used);
        if (rem > 0) nextReinforcements[t] = rem;
        else delete nextReinforcements[t];
      }
    }
  }

  const nextCampaignStars = { ...cur.campaignStars };
  if (r.campaignStageId !== undefined) {
    nextCampaignStars[r.campaignStageId] = Math.max(
      nextCampaignStars[r.campaignStageId] ?? 0,
      r.stars
    );
  }

  const battleQueue = cloneTrainingQueue({
    army: r.troopsDeployed,
    spells: r.spellsUsed,
  });

  // Barbarian King Health & Recovery update
  let nextKing: HeroState | undefined = cur.barbarianKing ? { ...cur.barbarianKing } : undefined;
  if (r.heroKingDeployed) {
    const kingAltar = cur.buildings.find((b) => b.type === 'barbarian_king_altar' && b.level > 0);
    const kingLevel = nextKing?.level ?? kingAltar?.level ?? 1;
    const kingStats = getHeroKingStats(kingLevel);
    const remainingHpPercent = r.heroKingRemainingHpPercent ?? 0;
    if (remainingHpPercent < 100) {
      const lostFrac = Math.max(0.1, (100 - remainingHpPercent) / 100);
      const recoverySec = Math.max(15, Math.round(kingStats.recoveryTimeSec * lostFrac));
      nextKing = {
        level: kingLevel,
        hpPercent: remainingHpPercent,
        recoveringUntilMs: Date.now() + recoverySec * 1000,
        recoveryTotalSec: recoverySec,
        isSleeping: nextKing?.isSleeping ?? false,
      };
    } else {
      nextKing = {
        level: kingLevel,
        hpPercent: 100,
        recoveringUntilMs: undefined,
        recoveryTotalSec: undefined,
        isSleeping: nextKing?.isSleeping ?? false,
      };
    }
  }

  // Archer Queen Health & Recovery update
  let nextQueen: HeroState | undefined = cur.archerQueen ? { ...cur.archerQueen } : undefined;
  if (r.heroQueenDeployed) {
    const queenAltar = cur.buildings.find((b) => b.type === 'archer_queen_altar' && b.level > 0);
    const queenLevel = nextQueen?.level ?? queenAltar?.level ?? 1;
    const queenStats = getHeroQueenStats(queenLevel);
    const remainingHpPercent = r.heroQueenRemainingHpPercent ?? 0;
    if (remainingHpPercent < 100) {
      const lostFrac = Math.max(0.1, (100 - remainingHpPercent) / 100);
      const recoverySec = Math.max(15, Math.round(queenStats.recoveryTimeSec * lostFrac));
      nextQueen = {
        level: queenLevel,
        hpPercent: remainingHpPercent,
        recoveringUntilMs: Date.now() + recoverySec * 1000,
        recoveryTotalSec: recoverySec,
        isSleeping: nextQueen?.isSleeping ?? false,
      };
    } else {
      nextQueen = {
        level: queenLevel,
        hpPercent: 100,
        recoveringUntilMs: undefined,
        recoveryTotalSec: undefined,
        isSleeping: nextQueen?.isSleeping ?? false,
      };
    }
  }

  const shardsEarned = calculateBattleRelicShardReward({
    victory: r.victory,
    stars: r.stars,
    isFriendlyChallenge: r.isFriendlyChallenge,
  });

  let updatedVillage: VillageState = ensureDailyMissions(
    {
      ...cur,
      gold: Math.min(caps.maxGold, cur.gold + r.lootGold),
      elixir: Math.min(caps.maxElixir, cur.elixir + r.lootElixir),
      darkElixir: Math.min(
        caps.maxDarkElixir,
        (cur.darkElixir ?? 0) + (r.lootDarkElixir ?? 0)
      ),
      relicShards: (cur.relicShards ?? 15) + shardsEarned,
      trophies: Math.max(0, cur.trophies + r.trophyDelta),
      army: nextArmy,
      spells: nextSpells,
      clanReinforcements: nextReinforcements,
      campaignStars: nextCampaignStars,
      barbarianKing: nextKing,
      archerQueen: nextQueen,
      lastTrainingQueue: hasTrainingQueueEntries(battleQueue)
        ? battleQueue
        : cur.lastTrainingQueue,
      battleReplays: replay
        ? appendBattleReplay(cur.battleReplays, replay)
        : cur.battleReplays,
    },
    dateKey
  );

  if (r.isClanWar && r.clanWarTargetId) {
    updatedVillage = recordClanWarPlayerAttack(
      updatedVillage,
      r.clanWarTargetId,
      r.stars,
      r.destructionPercent,
      Date.now(),
      replay?.id
    );
  }

  updatedVillage = recordBattleMissions(updatedVillage, r, undefined, dateKey);
  return updatedVillage;
}
