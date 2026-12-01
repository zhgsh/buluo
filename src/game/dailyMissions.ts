import type {
  BattleResult,
  DailyMission,
  DailyMissionCategory,
  DailyMissionKind,
  DailyMissionsState,
  DailyMissionTier,
  ResourceType,
  VillageState,
} from './types';
import { getResourceCaps } from './villageLogic';

export interface MissionTemplateDef {
  kind: DailyMissionKind;
  category: DailyMissionCategory;
  minTH: number;
  title: string;
  computeTarget: (th: number) => number;
  renderDescription: (target: number, th: number) => string;
  rewardType: ResourceType;
  computeReward: (target: number, th: number) => number;
  computeRelicShards?: (th: number) => number;
}

export function getTierForTH(th: number): DailyMissionTier {
  if (th <= 2) return 'novice';
  if (th <= 5) return 'advanced';
  if (th <= 8) return 'elite';
  return 'master';
}

export function getExpectedMissionCount(townHallLevel: number): number {
  const th = Math.max(1, Math.floor(townHallLevel));
  return th >= 4 ? 4 : 3;
}

export function getDefaultRerollsForTH(townHallLevel: number): number {
  const th = Math.max(1, Math.floor(townHallLevel));
  return th >= 6 ? 2 : 1;
}

// Category 1: Village Economy, Construction & Tech Research
export const CATEGORY_1_TEMPLATES: MissionTemplateDef[] = [
  {
    kind: 'collect_elixir',
    category: 'village',
    minTH: 1,
    title: '采集圣水',
    computeTarget: (th) => {
      if (th <= 1) return 200;
      if (th === 2) return 500;
      if (th === 3) return 1500;
      if (th === 4) return 3500;
      if (th === 5) return 8000;
      if (th === 6) return 18000;
      if (th === 7) return 35000;
      return 60000 + (th - 8) * 20000;
    },
    renderDescription: (target) => `从圣水收集器累计收取 ${target.toLocaleString()} 圣水`,
    rewardType: 'gold',
    computeReward: (target, th) => (th <= 1 ? 450 : Math.round(target * 1.4)),
    computeRelicShards: (th) => (th >= 5 ? Math.min(6, th - 2) : 0),
  },
  {
    kind: 'collect_gold',
    category: 'village',
    minTH: 1,
    title: '开采金币',
    computeTarget: (th) => {
      if (th <= 1) return 200;
      if (th === 2) return 500;
      if (th === 3) return 1500;
      if (th === 4) return 3500;
      if (th === 5) return 8000;
      if (th === 6) return 18000;
      if (th === 7) return 35000;
      return 60000 + (th - 8) * 20000;
    },
    renderDescription: (target) => `从金矿累计收取 ${target.toLocaleString()} 金币`,
    rewardType: 'elixir',
    computeReward: (target, th) => (th <= 1 ? 450 : Math.round(target * 1.4)),
    computeRelicShards: (th) => (th >= 5 ? Math.min(6, th - 2) : 0),
  },
  {
    kind: 'upgrade_or_build',
    category: 'village',
    minTH: 1,
    title: '大兴土木',
    computeTarget: (th) => (th >= 7 ? 2 : 1),
    renderDescription: (target) => `建造或升级 ${target} 座村庄建筑或防御工事`,
    rewardType: 'gold',
    computeReward: (_, th) => {
      if (th <= 1) return 550;
      if (th === 2) return 1500;
      if (th === 3) return 4000;
      if (th === 4) return 12000;
      if (th === 5) return 25000;
      if (th === 6) return 50000;
      return 85000 + (th - 7) * 25000;
    },
    computeRelicShards: (th) => (th >= 4 ? Math.min(6, th - 2) : 0),
  },
  {
    kind: 'upgrade_tech',
    category: 'village',
    minTH: 3,
    title: '科技研习',
    computeTarget: () => 1,
    renderDescription: () => '在实验室或兵营中完成 1 次兵种/法术升级研究',
    rewardType: 'elixir',
    computeReward: (_, th) => (th <= 4 ? 6000 : th <= 6 ? 28000 : 75000 + (th - 7) * 20000),
    computeRelicShards: (th) => (th >= 4 ? Math.min(7, th - 1) : 2),
  },
  {
    kind: 'collect_dark_elixir',
    category: 'village',
    minTH: 7,
    title: '提炼黑油',
    computeTarget: (th) => (th <= 7 ? 150 : th === 8 ? 350 : 600 + (th - 9) * 250),
    renderDescription: (target) => `累计提炼或掠夺 ${target.toLocaleString()} 暗黑重油`,
    rewardType: 'gems',
    computeReward: (_, th) => 35 + Math.min(25, (th - 7) * 8),
    computeRelicShards: (th) => 4 + Math.min(6, th - 6),
  },
];

// Category 2: Military Logistics, Spells & Alliance Cooperation
export const CATEGORY_2_TEMPLATES: MissionTemplateDef[] = [
  {
    kind: 'train_troops',
    category: 'military',
    minTH: 1,
    title: '整军备战',
    computeTarget: (th) => {
      if (th <= 1) return 5;
      if (th === 2) return 12;
      if (th === 3) return 20;
      if (th === 4) return 32;
      if (th === 5) return 48;
      if (th === 6) return 70;
      return 90 + (th - 7) * 20;
    },
    renderDescription: (target) => `在兵营中累计训练 ${target} 名士兵`,
    rewardType: 'gems',
    computeReward: (_, th) => (th <= 2 ? 25 : th <= 4 ? 35 : th <= 6 ? 45 : 55),
    computeRelicShards: (th) => (th >= 5 ? Math.min(6, th - 3) : 0),
  },
  {
    kind: 'clan_cooperation',
    category: 'military',
    minTH: 3,
    title: '部落共建',
    computeTarget: () => 1,
    renderDescription: () => '在部落频道发言互动或请求联盟援军',
    rewardType: 'gems',
    computeReward: (_, th) => (th <= 4 ? 25 : th <= 7 ? 35 : 45),
    computeRelicShards: (th) => (th >= 4 ? 4 : 2),
  },
  {
    kind: 'brew_spells',
    category: 'military',
    minTH: 5,
    title: '法术炼金',
    computeTarget: (th) => (th <= 6 ? 1 : 2),
    renderDescription: (target) => `在法术工坊累计配制 ${target} 瓶战斗法术`,
    rewardType: 'gold',
    computeReward: (_, th) => (th <= 6 ? 24000 : 60000 + (th - 7) * 18000),
    computeRelicShards: (th) => (th <= 6 ? 4 : 6),
  },
  {
    kind: 'cast_spells',
    category: 'military',
    minTH: 5,
    title: '法术狂潮',
    computeTarget: (th) => (th <= 6 ? 1 : 2),
    renderDescription: (target) => `在进攻战斗中累计释放 ${target} 次法术支援`,
    rewardType: 'elixir',
    computeReward: (_, th) => (th <= 6 ? 25000 : 65000 + (th - 7) * 20000),
    computeRelicShards: (th) => (th <= 6 ? 4 : 6),
  },
];

// Category 3: Combat Glory, PvP, Campaign & Conquest
export const CATEGORY_3_TEMPLATES: MissionTemplateDef[] = [
  {
    kind: 'battle_stars',
    category: 'combat',
    minTH: 1,
    title: '战旗飘扬',
    computeTarget: (th) => (th <= 2 ? 1 : th <= 5 ? 2 : 3),
    renderDescription: (target) => `在任意进攻战斗中累计赢得 ${target} 颗战星`,
    rewardType: 'gems',
    computeReward: (_, th) => (th <= 2 ? 35 : th <= 5 ? 45 : 55),
    computeRelicShards: (th) => (th >= 4 ? Math.min(6, th - 2) : 0),
  },
  {
    kind: 'loot_resources',
    category: 'combat',
    minTH: 1,
    title: '凯旋掠夺',
    computeTarget: (th) => {
      if (th <= 1) return 600;
      if (th === 2) return 1500;
      if (th === 3) return 4000;
      if (th === 4) return 10000;
      if (th === 5) return 25000;
      if (th === 6) return 60000;
      if (th === 7) return 120000;
      return 200000 + (th - 8) * 60000;
    },
    renderDescription: (target) => `在进攻战斗中累计掠夺 ${target.toLocaleString()} 资源`,
    rewardType: 'elixir',
    computeReward: (target, th) => (th <= 1 ? 600 : Math.round(target * 1.15)),
    computeRelicShards: (th) => (th >= 5 ? Math.min(7, Math.floor(th * 0.8)) : 0),
  },
  {
    kind: 'multiplayer_pvp',
    category: 'combat',
    minTH: 2,
    title: '联机征伐',
    computeTarget: () => 1,
    renderDescription: () => '在联机匹配中向其他首领发起 1 次进攻',
    rewardType: 'gold',
    computeReward: (_, th) => (th <= 3 ? 4000 : th <= 6 ? 25000 : 70000),
    computeRelicShards: (th) => (th >= 3 ? 3 : 0),
  },
  {
    kind: 'destroy_defenses',
    category: 'combat',
    minTH: 2,
    title: '攻坚破阵',
    computeTarget: (th) => (th <= 4 ? 2 : th <= 7 ? 3 : 5),
    renderDescription: (target) => `在进攻中累计摧毁 ${target} 座敌方防御建筑`,
    rewardType: 'gold',
    computeReward: (_, th) => (th <= 3 ? 3000 : th <= 6 ? 20000 : 55000),
    computeRelicShards: (th) => (th >= 4 ? 3 : 0),
  },
  {
    kind: 'three_star_win',
    category: 'combat',
    minTH: 3,
    title: '完美摧毁',
    computeTarget: () => 1,
    renderDescription: () => '在进攻中达成 1 次 100% 摧毁率的三星完胜',
    rewardType: 'gems',
    computeReward: (_, th) => (th <= 4 ? 40 : th <= 7 ? 50 : 60),
    computeRelicShards: (th) => (th >= 4 ? 5 : 2),
  },
  {
    kind: 'hero_strike',
    category: 'combat',
    minTH: 7,
    title: '英雄出击',
    computeTarget: () => 1,
    renderDescription: () => '派遣野蛮人之王或弓箭女皇出战 1 次',
    rewardType: 'gems',
    computeReward: () => 50,
    computeRelicShards: () => 8,
  },
];

// Category 4: Special Modes & Arenas (Rotated into Slot 1 at TH1-3, dedicated Slot 3 at TH4+)
export const CATEGORY_4_TEMPLATES: MissionTemplateDef[] = [
  {
    kind: 'troop_battle',
    category: 'special',
    minTH: 1,
    title: '皇室对决',
    computeTarget: () => 1,
    renderDescription: () => '参与 1 次皇室双桥对战（兵塔对推 · 零损免造兵）',
    rewardType: 'gems',
    computeReward: (_, th) => (th <= 3 ? 30 : th <= 6 ? 40 : 50),
    computeRelicShards: (th) => (th <= 3 ? 3 : th <= 6 ? 5 : 8),
  },
  {
    kind: 'trial_challenge',
    category: 'special',
    minTH: 1,
    title: '天启试炼',
    computeTarget: () => 1,
    renderDescription: () => '完成 1 次天启秘境试炼挑战（3选1免费赐福）',
    rewardType: 'gems',
    computeReward: (_, th) => (th <= 3 ? 30 : th <= 6 ? 40 : 50),
    computeRelicShards: (th) => (th <= 3 ? 4 : th <= 6 ? 6 : 9),
  },
  {
    kind: 'friendly_challenge',
    category: 'special',
    minTH: 2,
    title: '阵型演练',
    computeTarget: () => 1,
    renderDescription: () => '发起 1 次村庄阵型自测演练（零消耗零掉杯）',
    rewardType: 'gold',
    computeReward: (_, th) => (th <= 3 ? 3000 : th <= 6 ? 20000 : 50000),
    computeRelicShards: (th) => (th >= 4 ? 3 : 0),
  },
  {
    kind: 'night_raid',
    category: 'special',
    minTH: 3,
    title: '暗夜突袭',
    computeTarget: () => 1,
    renderDescription: () => '参与 1 次夜世界暗夜魔域突袭作战',
    rewardType: 'gems',
    computeReward: (_, th) => (th <= 5 ? 35 : 48),
    computeRelicShards: (th) => (th >= 4 ? 5 : 3),
  },
  {
    kind: 'expedition_conquest',
    category: 'special',
    minTH: 4,
    title: '远征探险',
    computeTarget: () => 1,
    renderDescription: () => '通关 1 层地下城远征挑战节点',
    rewardType: 'gems',
    computeReward: (_, th) => 35 + Math.min(25, (th - 4) * 6),
    computeRelicShards: () => 6,
  },
];

export const ALL_TEMPLATES: MissionTemplateDef[] = [
  ...CATEGORY_1_TEMPLATES,
  ...CATEGORY_2_TEMPLATES,
  ...CATEGORY_3_TEMPLATES,
  ...CATEGORY_4_TEMPLATES,
];

export function getLocalDateKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildMissionFromTemplate(
  tpl: MissionTemplateDef,
  dateKey: string,
  slotIdx: number,
  th: number
): DailyMission {
  const target = tpl.computeTarget(th);
  const rewardAmount = tpl.computeReward(target, th);
  const relicShards = tpl.computeRelicShards ? tpl.computeRelicShards(th) : 0;
  const tier = getTierForTH(th);

  return {
    id: `dm_${dateKey}_${slotIdx}_${tpl.kind}`,
    kind: tpl.kind,
    title: tpl.title,
    description: tpl.renderDescription(target, th),
    target,
    progress: 0,
    rewardType: tpl.rewardType,
    rewardAmount,
    rewardRelicShards: relicShards > 0 ? relicShards : undefined,
    claimed: false,
    minTownHall: tpl.minTH,
    category: tpl.category,
    tier,
  };
}

function pickUniqueTemplate(
  pool: MissionTemplateDef[],
  seed: number,
  usedKinds: Set<DailyMissionKind>
): MissionTemplateDef {
  const available = pool.filter((t) => !usedKinds.has(t.kind));
  const list = available.length > 0 ? available : pool;
  const chosen = list[Math.abs(seed) % list.length];
  usedKinds.add(chosen.kind);
  return chosen;
}

/**
 * Deterministically generates daily missions for a given calendar date and Town Hall level.
 * - TH 1~3: 3 distinct missions (Village, Military/Special, Combat)
 * - TH 4+:  4 distinct missions (unlocking a dedicated 4th Special Arena/Expedition slot!)
 * - Targets, tier badges, relic shards, reroll charges, and completion chest all scale with TH level.
 */
export function generateDailyMissions(
  dateKey: string,
  townHallLevel: number = 1
): DailyMissionsState {
  const th = Math.max(1, Math.floor(townHallLevel));
  const h = hashDateKey(dateKey);
  const usedKinds = new Set<DailyMissionKind>();

  const cat1 = CATEGORY_1_TEMPLATES.filter((t) => t.minTH <= th);
  const cat2 =
    th >= 4
      ? CATEGORY_2_TEMPLATES.filter((t) => t.minTH <= th)
      : [...CATEGORY_2_TEMPLATES, ...CATEGORY_4_TEMPLATES].filter((t) => t.minTH <= th);
  const cat3 = CATEGORY_3_TEMPLATES.filter((t) => t.minTH <= th);
  const cat4 = CATEGORY_4_TEMPLATES.filter((t) => t.minTH <= th);

  const pick1 = pickUniqueTemplate(cat1, h + (th - 1) * 7, usedKinds);
  const pick2 = pickUniqueTemplate(cat2, (h >>> 3) + (th - 1) * 11, usedKinds);
  const pick3 = pickUniqueTemplate(cat3, (h >>> 6) + (th - 1) * 17, usedKinds);

  const missions: DailyMission[] = [
    buildMissionFromTemplate(pick1, dateKey, 0, th),
    buildMissionFromTemplate(pick2, dateKey, 1, th),
    buildMissionFromTemplate(pick3, dateKey, 2, th),
  ];

  if (th >= 4 && cat4.length > 0) {
    const pick4 = pickUniqueTemplate(cat4, (h >>> 9) + (th - 1) * 23, usedKinds);
    missions.push(buildMissionFromTemplate(pick4, dateKey, 3, th));
  }

  return {
    dateKey,
    missions,
    townHallLevel: th,
    allClaimedBonusClaimed: false,
    rerollsLeft: getDefaultRerollsForTH(th),
  };
}

/**
 * Ensures daily missions exist for `dateKey` and dynamically adapt if the player
 * leveled up their Town Hall today:
 * - Already claimed or in-progress missions are always preserved cleanly.
 * - Untouched (0 progress & unclaimed) slots automatically upgrade to the new TH tier.
 * - Unlocking TH4+ immediately unlocks the 4th daily mission slot.
 */
export function ensureDailyMissions(
  village: VillageState,
  dateKey = getLocalDateKey()
): VillageState {
  const th = Math.max(1, Math.floor(village.townHallLevel));
  const current = village.dailyMissions;
  const expectedCount = getExpectedMissionCount(th);

  if (current && current.dateKey === dateKey && current.missions && current.missions.length >= 3) {
    const prevTH = current.townHallLevel ?? 1;

    // If Town Hall level increased today or slot count expanded, smoothly adapt untouched missions
    if (th > prevTH || current.missions.length < expectedCount) {
      const targetTH = Math.max(prevTH, th);
      const fresh = generateDailyMissions(dateKey, targetTH);

      // Keep track of preserved mission kinds so newly upgraded slots never collide
      const preservedKinds = new Set<DailyMissionKind>();
      for (const m of current.missions) {
        if (m.progress > 0 || m.claimed) {
          preservedKinds.add(m.kind);
        }
      }

      const upgradedMissions: DailyMission[] = current.missions.map((existing, idx) => {
        if (existing.progress > 0 || existing.claimed) {
          return existing;
        }
        // Try matching the fresh slot template first if its kind isn't already taken
        const freshSlot = fresh.missions[idx];
        if (freshSlot && !preservedKinds.has(freshSlot.kind)) {
          preservedKinds.add(freshSlot.kind);
          return freshSlot;
        }
        // Fallback: pick any available template at the new TH level from the same category or all templates
        const fallbackPool = ALL_TEMPLATES.filter(
          (t) => t.minTH <= targetTH && !preservedKinds.has(t.kind)
        );
        const sameCatPool = fallbackPool.filter((t) => t.category === existing.category);
        const pickPool = sameCatPool.length > 0 ? sameCatPool : fallbackPool;
        if (pickPool.length > 0) {
          const tpl = pickPool[0];
          preservedKinds.add(tpl.kind);
          return buildMissionFromTemplate(tpl, dateKey, idx, targetTH);
        }
        return existing;
      });

      // Append any newly unlocked slot (e.g. 4th slot at TH4+)
      for (let idx = upgradedMissions.length; idx < fresh.missions.length; idx++) {
        const candidate = fresh.missions[idx];
        if (!preservedKinds.has(candidate.kind)) {
          preservedKinds.add(candidate.kind);
          upgradedMissions.push(candidate);
        } else {
          const alt = ALL_TEMPLATES.find(
            (t) => t.minTH <= targetTH && !preservedKinds.has(t.kind)
          );
          if (alt) {
            preservedKinds.add(alt.kind);
            upgradedMissions.push(buildMissionFromTemplate(alt, dateKey, idx, targetTH));
          }
        }
      }

      return {
        ...village,
        dailyMissions: {
          ...current,
          missions: upgradedMissions,
          townHallLevel: targetTH,
          rerollsLeft: Math.max(current.rerollsLeft ?? 0, getDefaultRerollsForTH(targetTH)),
        },
      };
    }

    if (!current.townHallLevel) {
      return {
        ...village,
        dailyMissions: {
          ...current,
          townHallLevel: th,
        },
      };
    }
    return village;
  }

  return {
    ...village,
    dailyMissions: generateDailyMissions(dateKey, th),
  };
}

export function recordMissionProgress(
  village: VillageState,
  kind: DailyMissionKind,
  delta: number,
  dateKey = getLocalDateKey()
): VillageState {
  if (delta <= 0) return village;
  const synced = ensureDailyMissions(village, dateKey);
  const current = synced.dailyMissions!;
  let changed = false;

  const nextMissions = current.missions.map((m) => {
    if (m.kind !== kind || m.progress >= m.target) return m;
    changed = true;
    return {
      ...m,
      progress: Math.min(m.target, m.progress + Math.floor(delta)),
    };
  });

  if (!changed) return synced;
  return {
    ...synced,
    dailyMissions: {
      ...current,
      missions: nextMissions,
    },
  };
}

export function claimDailyMissionReward(
  village: VillageState,
  missionId: string,
  dateKey = getLocalDateKey()
):
  | {
      ok: true;
      next: VillageState;
      rewardType: ResourceType;
      rewardAmount: number;
      rewardRelicShards?: number;
    }
  | { ok: false; reason: string } {
  const synced = ensureDailyMissions(village, dateKey);
  const current = synced.dailyMissions!;
  const targetMission = current.missions.find((m) => m.id === missionId);

  if (!targetMission) {
    return { ok: false, reason: '任务不存在或已过期' };
  }
  if (targetMission.claimed) {
    return { ok: false, reason: '奖励已领取' };
  }
  if (targetMission.progress < targetMission.target) {
    return { ok: false, reason: '任务尚未完成' };
  }

  const caps = getResourceCaps(synced);
  let nextGold = synced.gold;
  let nextElixir = synced.elixir;
  let nextDarkElixir = synced.darkElixir ?? 0;
  let nextGems = synced.gems;
  let nextRelicShards = synced.relicShards ?? 15;

  if (targetMission.rewardType === 'gold') {
    nextGold = Math.min(caps.maxGold, synced.gold + targetMission.rewardAmount);
  } else if (targetMission.rewardType === 'elixir') {
    nextElixir = Math.min(caps.maxElixir, synced.elixir + targetMission.rewardAmount);
  } else if (targetMission.rewardType === 'dark_elixir') {
    nextDarkElixir = Math.min(
      caps.maxDarkElixir,
      (synced.darkElixir ?? 0) + targetMission.rewardAmount
    );
  } else {
    nextGems = synced.gems + targetMission.rewardAmount;
  }

  if (targetMission.rewardRelicShards) {
    nextRelicShards += targetMission.rewardRelicShards;
  }

  return {
    ok: true,
    rewardType: targetMission.rewardType,
    rewardAmount: targetMission.rewardAmount,
    rewardRelicShards: targetMission.rewardRelicShards,
    next: {
      ...synced,
      gold: nextGold,
      elixir: nextElixir,
      darkElixir: nextDarkElixir,
      gems: nextGems,
      relicShards: nextRelicShards,
      dailyMissions: {
        ...current,
        missions: current.missions.map((m) =>
          m.id === missionId ? { ...m, claimed: true } : m
        ),
      },
    },
  };
}

export function rerollDailyMission(
  village: VillageState,
  missionId: string,
  dateKey = getLocalDateKey()
): { ok: true; next: VillageState; newMission: DailyMission } | { ok: false; reason: string } {
  const synced = ensureDailyMissions(village, dateKey);
  const current = synced.dailyMissions!;

  if ((current.rerollsLeft ?? 1) <= 0) {
    return { ok: false, reason: '今日免费换一换次数已用尽' };
  }

  const targetIdx = current.missions.findIndex((m) => m.id === missionId);
  if (targetIdx < 0) {
    return { ok: false, reason: '任务不存在' };
  }

  const targetMission = current.missions[targetIdx];
  if (targetMission.claimed) {
    return { ok: false, reason: '已领取的任务无法更换' };
  }

  const th = current.townHallLevel ?? village.townHallLevel ?? 1;
  const currentKinds = new Set(current.missions.map((m) => m.kind));

  // Prefer same category first, then fall back to any other unlocked template
  const categoryPool = ALL_TEMPLATES.filter(
    (t) => t.minTH <= th && !currentKinds.has(t.kind) && t.category === targetMission.category
  );
  const fallbackPool = ALL_TEMPLATES.filter(
    (t) => t.minTH <= th && !currentKinds.has(t.kind)
  );

  const usablePool = categoryPool.length > 0 ? categoryPool : fallbackPool;
  if (usablePool.length === 0) {
    return { ok: false, reason: '暂无可替换的其他任务' };
  }

  const pick = usablePool[Math.floor(Math.random() * usablePool.length)];
  const newMission = buildMissionFromTemplate(pick, dateKey, targetIdx, th);

  const nextMissions = [...current.missions];
  nextMissions[targetIdx] = newMission;

  return {
    ok: true,
    newMission,
    next: {
      ...synced,
      dailyMissions: {
        ...current,
        missions: nextMissions,
        rerollsLeft: Math.max(0, (current.rerollsLeft ?? 1) - 1),
      },
    },
  };
}

export function getDailyCompletionChestReward(townHallLevel: number): {
  bonusGold: number;
  bonusElixir: number;
  bonusGems: number;
  bonusShards: number;
} {
  const th = Math.max(1, townHallLevel);
  return {
    bonusGold: th * 4000 + 1000,
    bonusElixir: th * 4000 + 1000,
    bonusGems: 30 + th * 5,
    bonusShards: th >= 3 ? 3 + th : 0,
  };
}

export function claimDailyCompletionChest(
  village: VillageState,
  dateKey = getLocalDateKey()
):
  | {
      ok: true;
      next: VillageState;
      bonusGold: number;
      bonusElixir: number;
      bonusGems: number;
      bonusShards: number;
    }
  | { ok: false; reason: string } {
  const synced = ensureDailyMissions(village, dateKey);
  const current = synced.dailyMissions!;

  if (current.allClaimedBonusClaimed) {
    return { ok: false, reason: '今日全勤大奖已领取' };
  }

  const allClaimed = current.missions.length > 0 && current.missions.every((m) => m.claimed);
  if (!allClaimed) {
    return { ok: false, reason: '需先完成并领取所有今日任务' };
  }

  const caps = getResourceCaps(synced);
  const rewards = getDailyCompletionChestReward(synced.townHallLevel ?? village.townHallLevel ?? 1);

  const nextGold = Math.min(caps.maxGold, synced.gold + rewards.bonusGold);
  const nextElixir = Math.min(caps.maxElixir, synced.elixir + rewards.bonusElixir);
  const nextGems = synced.gems + rewards.bonusGems;
  const nextShards = (synced.relicShards ?? 15) + rewards.bonusShards;

  return {
    ok: true,
    bonusGold: rewards.bonusGold,
    bonusElixir: rewards.bonusElixir,
    bonusGems: rewards.bonusGems,
    bonusShards: rewards.bonusShards,
    next: {
      ...synced,
      gold: nextGold,
      elixir: nextElixir,
      gems: nextGems,
      relicShards: nextShards,
      dailyMissions: {
        ...current,
        allClaimedBonusClaimed: true,
      },
    },
  };
}

export function getClaimableMissionCount(village: VillageState): number {
  if (!village.dailyMissions) return 0;
  const missionClaims = village.dailyMissions.missions.filter(
    (m) => m.progress >= m.target && !m.claimed
  ).length;
  const chestClaim =
    village.dailyMissions.missions.length > 0 &&
    village.dailyMissions.missions.every((m) => m.claimed) &&
    !village.dailyMissions.allClaimedBonusClaimed
      ? 1
      : 0;
  return missionClaims + chestClaim;
}

/**
 * Convenience helper to automatically record mission progress for all battle outcomes.
 */
export function recordBattleMissions(
  village: VillageState,
  r: BattleResult,
  options?: { isNightRaid?: boolean },
  dateKey = getLocalDateKey()
): VillageState {
  let v = village;
  if (r.stars > 0) {
    v = recordMissionProgress(v, 'battle_stars', r.stars, dateKey);
  }
  const totalLoot = r.lootGold + r.lootElixir;
  if (totalLoot > 0) {
    v = recordMissionProgress(v, 'loot_resources', totalLoot, dateKey);
  }
  if ((r.lootDarkElixir ?? 0) > 0) {
    v = recordMissionProgress(v, 'collect_dark_elixir', r.lootDarkElixir!, dateKey);
  }
  if (r.isTroopBattleMode) {
    v = recordMissionProgress(v, 'troop_battle', 1, dateKey);
  }
  if (r.isTrial) {
    v = recordMissionProgress(v, 'trial_challenge', 1, dateKey);
  }
  if (options?.isNightRaid) {
    v = recordMissionProgress(v, 'night_raid', 1, dateKey);
  }
  if (r.isOnlinePvp) {
    v = recordMissionProgress(v, 'multiplayer_pvp', 1, dateKey);
  }
  if (r.isFriendlyChallenge) {
    v = recordMissionProgress(v, 'friendly_challenge', 1, dateKey);
  }
  if (r.isExpedition && r.victory) {
    v = recordMissionProgress(v, 'expedition_conquest', 1, dateKey);
  }
  if (r.stars >= 3) {
    v = recordMissionProgress(v, 'three_star_win', 1, dateKey);
  }
  const totalSpells = Object.values(r.spellsUsed ?? {}).reduce((sum, n) => sum + (n ?? 0), 0);
  if (totalSpells > 0) {
    v = recordMissionProgress(v, 'cast_spells', totalSpells, dateKey);
  }
  if (r.heroKingDeployed || r.heroQueenDeployed) {
    v = recordMissionProgress(v, 'hero_strike', 1, dateKey);
  }
  if (r.destructionPercent > 0) {
    const defsDestroyed = Math.max(1, Math.floor(r.destructionPercent / 25));
    v = recordMissionProgress(v, 'destroy_defenses', defsDestroyed, dateKey);
  }
  return v;
}
