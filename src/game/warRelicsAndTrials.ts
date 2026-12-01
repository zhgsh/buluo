import type {
  BuildingType,
  TrialBlessingId,
  TrialStage,
  VillageState,
  WarRelicId,
} from './types';

export interface WarRelicDefinition {
  id: WarRelicId;
  name: string;
  tagline: string;
  maxLevel: number;
  unlockCostShards: number;
  upgradeCosts: [number, number, number]; // Lv.1 unlock, Lv.2 upgrade, Lv.3 upgrade
  accentColor: string;
  badgeText: string;
  levelDescriptions: [string, string, string];
}

export const WAR_RELIC_ORDER: WarRelicId[] = [
  'vanguard_horn',
  'titan_aegis',
  'storm_core',
  'healing_totem',
  'plunder_compass',
];

export const WAR_RELIC_CATALOG: Record<WarRelicId, WarRelicDefinition> = {
  vanguard_horn: {
    id: 'vanguard_horn',
    name: '先锋号角',
    tagline: '开局速攻 · 先手破防',
    maxLevel: 3,
    unlockCostShards: 10,
    upgradeCosts: [10, 18, 30],
    accentColor: '#f59e0b',
    badgeText: '号角',
    levelDescriptions: [
      '前 3 名登场的常规/援军士兵获得 6 秒狂暴加速增伤效果',
      '前 4 名登场的常规/援军士兵获得 6 秒狂暴加速增伤效果',
      '前 5 名登场的常规/援军士兵获得 6 秒狂暴加速增伤效果',
    ],
  },
  titan_aegis: {
    id: 'titan_aegis',
    name: '泰坦神盾',
    tagline: '前排护盾 · 抗伤破阵',
    maxLevel: 3,
    unlockCostShards: 12,
    upgradeCosts: [12, 20, 32],
    accentColor: '#38bdf8',
    badgeText: '神盾',
    levelDescriptions: [
      '巨人、野猪骑士、瓦基丽武神与野蛮人之王登场自带 220 点能量护盾',
      '巨人、野猪骑士、瓦基丽武神与野蛮人之王登场自带 360 点能量护盾',
      '巨人、野猪骑士、瓦基丽武神与野蛮人之王登场自带 520 点能量护盾',
    ],
  },
  storm_core: {
    id: 'storm_core',
    name: '风暴核心',
    tagline: '天雷追击 · 精准麻痹',
    maxLevel: 3,
    unlockCostShards: 14,
    upgradeCosts: [14, 24, 36],
    accentColor: '#a855f7',
    badgeText: '雷核',
    levelDescriptions: [
      '摧毁度达到 25% / 50% / 75% 时劈下雷击：对最高血量防御建筑造成 160 伤害并眩晕 1.2 秒',
      '摧毁度达到 25% / 50% / 75% 时劈下雷击：对最高血量防御建筑造成 230 伤害并眩晕 1.2 秒',
      '摧毁度达到 25% / 50% / 75% 时劈下雷击：对最高血量防御建筑造成 320 伤害并眩晕 1.2 秒',
    ],
  },
  healing_totem: {
    id: 'healing_totem',
    name: '生命图腾',
    tagline: '号令回血 · 战术续航',
    maxLevel: 3,
    unlockCostShards: 12,
    upgradeCosts: [12, 22, 34],
    accentColor: '#4ade80',
    badgeText: '图腾',
    levelDescriptions: [
      '释放「集火信号弹」时在 7 格内爆发治疗波，为友军立即恢复 120 点生命值',
      '释放「集火信号弹」时在 7 格内爆发治疗波，为友军立即恢复 180 点生命值',
      '释放「集火信号弹」时在 7 格内爆发治疗波，为友军立即恢复 260 点生命值',
    ],
  },
  plunder_compass: {
    id: 'plunder_compass',
    name: '掠夺罗盘',
    tagline: '重创金库 · 战利翻倍',
    maxLevel: 3,
    unlockCostShards: 15,
    upgradeCosts: [15, 24, 38],
    accentColor: '#eab308',
    badgeText: '罗盘',
    levelDescriptions: [
      '对大本营及资源建筑伤害 +18%，战后掠夺金币/圣水/黑油收益 +20%',
      '对大本营及资源建筑伤害 +26%，战后掠夺金币/圣水/黑油收益 +30%',
      '对大本营及资源建筑伤害 +35%，战后掠夺金币/圣水/黑油收益 +40%',
    ],
  },
};

export function getRelicLevel(village: VillageState, relicId: WarRelicId): number {
  return village.unlockedRelics?.[relicId] ?? 0;
}

export function getEquippedRelic(village: VillageState): {
  id: WarRelicId;
  level: number;
  def: WarRelicDefinition;
} {
  const candidate = village.equippedRelic ?? 'vanguard_horn';
  const lv = getRelicLevel(village, candidate);
  if (lv > 0) {
    return { id: candidate, level: lv, def: WAR_RELIC_CATALOG[candidate] };
  }
  const firstUnlocked = WAR_RELIC_ORDER.find((id) => getRelicLevel(village, id) > 0) ?? 'vanguard_horn';
  return {
    id: firstUnlocked,
    level: Math.max(1, getRelicLevel(village, firstUnlocked)),
    def: WAR_RELIC_CATALOG[firstUnlocked],
  };
}

export function getRelicNextCost(village: VillageState, relicId: WarRelicId): number | null {
  const def = WAR_RELIC_CATALOG[relicId];
  const curLv = getRelicLevel(village, relicId);
  if (curLv >= def.maxLevel) return null;
  return def.upgradeCosts[curLv] ?? null;
}

export function getUpgradeableRelicCount(village: VillageState): number {
  const shards = village.relicShards ?? 0;
  let count = 0;
  for (const id of WAR_RELIC_ORDER) {
    const cost = getRelicNextCost(village, id);
    if (cost !== null && shards >= cost) {
      count += 1;
    }
  }
  return count;
}

export function unlockOrUpgradeRelic(
  village: VillageState,
  relicId: WarRelicId
):
  | { ok: true; next: VillageState; newLevel: number; spentShards: number; wasUnlock: boolean }
  | { ok: false; reason: string } {
  const def = WAR_RELIC_CATALOG[relicId];
  const curLv = getRelicLevel(village, relicId);
  if (curLv >= def.maxLevel) {
    return { ok: false, reason: `${def.name} 已强化至最高 Lv.${def.maxLevel}` };
  }
  const cost = def.upgradeCosts[curLv];
  const shards = village.relicShards ?? 0;
  if (shards < cost) {
    return {
      ok: false,
      reason: `荣耀圣徽不足（需要 ${cost}，当前 ${shards}）`,
    };
  }
  const newLevel = curLv + 1;
  const wasUnlock = curLv === 0;
  const nextRelics = {
    ...(village.unlockedRelics ?? { vanguard_horn: 1 }),
    [relicId]: newLevel,
  };
  return {
    ok: true,
    newLevel,
    spentShards: cost,
    wasUnlock,
    next: {
      ...village,
      relicShards: shards - cost,
      unlockedRelics: nextRelics,
      equippedRelic: wasUnlock ? relicId : (village.equippedRelic ?? relicId),
    },
  };
}

export function equipWarRelic(
  village: VillageState,
  relicId: WarRelicId
): { ok: true; next: VillageState } | { ok: false; reason: string } {
  const lv = getRelicLevel(village, relicId);
  if (lv <= 0) {
    return { ok: false, reason: `请先解锁圣物「${WAR_RELIC_CATALOG[relicId].name}」` };
  }
  return {
    ok: true,
    next: {
      ...village,
      equippedRelic: relicId,
    },
  };
}

export function getWarRelicVanguardCharges(level: number): number {
  return level >= 3 ? 5 : level === 2 ? 4 : 3;
}

export function getWarRelicTitanShieldHp(level: number): number {
  return level >= 3 ? 520 : level === 2 ? 360 : 220;
}

export function getWarRelicStormDamage(level: number): number {
  return level >= 3 ? 320 : level === 2 ? 230 : 160;
}

export function getWarRelicTotemHeal(level: number): number {
  return level >= 3 ? 260 : level === 2 ? 180 : 120;
}

export function getWarRelicPlunderDamageMult(level: number): number {
  return level >= 3 ? 1.35 : level === 2 ? 1.26 : 1.18;
}

export function getWarRelicPlunderLootMult(level: number): number {
  return level >= 3 ? 1.4 : level === 2 ? 1.3 : 1.2;
}

export interface TrialBlessingDefinition {
  id: TrialBlessingId;
  name: string;
  tagline: string;
  summary: string;
  accentColor: string;
}

export const TRIAL_BLESSINGS: TrialBlessingDefinition[] = [
  {
    id: 'swift_deploy',
    name: '疾速强攻',
    tagline: '攻速 +20%',
    summary: '全军士兵与英雄攻击间隔缩短，出手频率提升 20%',
    accentColor: '#f59e0b',
  },
  {
    id: 'arcane_surge',
    name: '奥术充能',
    tagline: '+1狂暴 +1冰冻',
    summary: '进入试炼时额外获赠 1 瓶狂暴法术与 1 瓶冰冻法术',
    accentColor: '#c084fc',
  },
  {
    id: 'steel_bulwark',
    name: '钢铁壁垒',
    tagline: '生命 +25%',
    summary: '全军出战兵种与英雄最大生命值提升 25%',
    accentColor: '#38bdf8',
  },
];

export function getTrialBlessingById(id?: TrialBlessingId): TrialBlessingDefinition | undefined {
  return TRIAL_BLESSINGS.find((b) => b.id === id);
}

function trialWallLine(gx1: number, gy1: number, gx2: number, gy2: number, level = 1) {
  const res: Array<{ type: BuildingType; level: number; gx: number; gy: number }> = [];
  const dx = Math.sign(gx2 - gx1);
  const dy = Math.sign(gy2 - gy1);
  let x = gx1;
  let y = gy1;
  while (true) {
    res.push({ type: 'wall', level, gx: x, gy: y });
    if (x === gx2 && y === gy2) break;
    x += dx;
    y += dy;
  }
  return res;
}

function trialWallBox(gx: number, gy: number, w: number, h: number, level = 1) {
  const res: Array<{ type: BuildingType; level: number; gx: number; gy: number }> = [];
  for (let x = gx; x < gx + w; x++) {
    res.push({ type: 'wall', level, gx: x, gy });
    res.push({ type: 'wall', level, gx: x, gy: gy + h - 1 });
  }
  for (let y = gy + 1; y < gy + h - 1; y++) {
    res.push({ type: 'wall', level, gx, gy: y });
    res.push({ type: 'wall', level, gx: gx + w - 1, gy: y });
  }
  return res;
}

export const TRIAL_STAGES: TrialStage[] = [
  {
    id: 1,
    name: '试炼 I · 疾风谷地',
    subtitle: '高速交火哨站 · 适合体验信号弹集火转火',
    recommendedTH: 2,
    modifierId: 'wind_rush',
    modifierTitle: '风行疾走',
    modifierSummary: '我方移速 +35% 并附赠 +1 疗伤法术；敌方迫击炮/箭塔攻速提升 20%',
    rewardGold: 2400,
    rewardElixir: 2400,
    rewardRelicShards: 12,
    buildings: [
      { type: 'town_hall', level: 2, gx: 11, gy: 11 },
      { type: 'cannon', level: 2, gx: 8, gy: 11 },
      { type: 'archer_tower', level: 2, gx: 15, gy: 11 },
      { type: 'mortar', level: 1, gx: 11, gy: 15 },
      { type: 'gold_storage', level: 2, gx: 11, gy: 7 },
      { type: 'elixir_storage', level: 2, gx: 15, gy: 15 },
      { type: 'gold_mine', level: 2, gx: 6, gy: 16 },
      { type: 'elixir_collector', level: 2, gx: 18, gy: 8 },
      ...trialWallLine(7, 10, 17, 10, 1),
      ...trialWallLine(7, 14, 10, 14, 1),
    ],
  },
  {
    id: 2,
    name: '试炼 II · 哥布林宝库',
    subtitle: '重兵护金库 · 陷阱与电磁塔埋伏在藏金环带',
    recommendedTH: 2,
    modifierId: 'gold_vault',
    modifierTitle: '秘宝重守',
    modifierSummary: '敌方金水储罐生命 +40% 且周边密布陷阱；推荐搭配「掠夺罗盘」',
    rewardGold: 4200,
    rewardElixir: 4200,
    rewardRelicShards: 14,
    buildings: [
      { type: 'town_hall', level: 2, gx: 11, gy: 11 },
      { type: 'gold_storage', level: 3, gx: 8, gy: 8 },
      { type: 'elixir_storage', level: 3, gx: 15, gy: 8 },
      { type: 'gold_storage', level: 3, gx: 8, gy: 15 },
      { type: 'elixir_storage', level: 3, gx: 15, gy: 15 },
      { type: 'cannon', level: 2, gx: 11, gy: 7 },
      { type: 'archer_tower', level: 2, gx: 11, gy: 16 },
      { type: 'hidden_tesla', level: 1, gx: 16, gy: 12 },
      { type: 'bomb', level: 2, gx: 10, gy: 10 },
      { type: 'bomb', level: 2, gx: 15, gy: 11 },
      { type: 'spring_trap', level: 1, gx: 7, gy: 12 },
      { type: 'giant_bomb', level: 1, gx: 14, gy: 14 },
      ...trialWallBox(7, 7, 12, 12, 2),
    ],
  },
  {
    id: 3,
    name: '试炼 III · 黑曜石壁垒',
    subtitle: '双层城墙封锁阵 · 考验炸弹人与巨人破墙突破',
    recommendedTH: 3,
    modifierId: 'iron_fortress',
    modifierTitle: '重甲铁壁',
    modifierSummary: '敌方城墙生命 +80%；我方巨人、炸弹人与野蛮人之王伤害 +45%',
    rewardGold: 5600,
    rewardElixir: 5600,
    rewardRelicShards: 16,
    buildings: [
      { type: 'town_hall', level: 3, gx: 11, gy: 11 },
      { type: 'cannon', level: 3, gx: 8, gy: 11 },
      { type: 'cannon', level: 3, gx: 15, gy: 11 },
      { type: 'archer_tower', level: 3, gx: 11, gy: 7 },
      { type: 'mortar', level: 2, gx: 11, gy: 15 },
      { type: 'air_defense', level: 1, gx: 15, gy: 15 },
      { type: 'gold_storage', level: 3, gx: 7, gy: 15 },
      { type: 'elixir_storage', level: 3, gx: 5, gy: 8 },
      { type: 'gold_mine', level: 3, gx: 18, gy: 8 },
      ...trialWallBox(7, 6, 11, 13, 3),
    ],
  },
  {
    id: 4,
    name: '试炼 IV · 雷暴炼狱塔',
    subtitle: '高压电弧防线 · 半程摧毁触发全军狂暴反扑',
    recommendedTH: 4,
    modifierId: 'thunder_storm',
    modifierTitle: '超载雷暴',
    modifierSummary: '摧毁度达 50% 时我方全军狂暴 6 秒并回血 150；敌方法师塔与电磁塔射程 +1',
    rewardGold: 7800,
    rewardElixir: 7800,
    rewardRelicShards: 20,
    buildings: [
      { type: 'town_hall', level: 4, gx: 11, gy: 11 },
      { type: 'wizard_tower', level: 2, gx: 8, gy: 11 },
      { type: 'hidden_tesla', level: 2, gx: 15, gy: 11 },
      { type: 'mortar', level: 3, gx: 11, gy: 7 },
      { type: 'air_defense', level: 2, gx: 11, gy: 15 },
      { type: 'archer_tower', level: 3, gx: 7, gy: 15 },
      { type: 'cannon', level: 4, gx: 15, gy: 15 },
      { type: 'gold_storage', level: 3, gx: 15, gy: 7 },
      { type: 'elixir_storage', level: 3, gx: 7, gy: 7 },
      { type: 'hidden_tesla', level: 1, gx: 19, gy: 11 },
      ...trialWallBox(6, 6, 13, 13, 3),
    ],
  },
  {
    id: 5,
    name: '试炼 V · 终焉双王座',
    subtitle: '双王守备核心阵 · 集火与冰冻决定胜负',
    recommendedTH: 5,
    modifierId: 'boss_citadel',
    modifierTitle: '双王镇守',
    modifierSummary: '敌阵中央驻守蛮王与女皇防卫英雄，搭配电磁塔与重型火力网',
    rewardGold: 11000,
    rewardElixir: 11000,
    rewardRelicShards: 26,
    buildings: [
      { type: 'town_hall', level: 5, gx: 11, gy: 11 },
      { type: 'barbarian_king_altar', level: 3, gx: 8, gy: 14 },
      { type: 'archer_queen_altar', level: 2, gx: 15, gy: 14 },
      { type: 'wizard_tower', level: 2, gx: 11, gy: 7 },
      { type: 'mortar', level: 3, gx: 11, gy: 15 },
      { type: 'air_defense', level: 2, gx: 8, gy: 8 },
      { type: 'archer_tower', level: 4, gx: 15, gy: 8 },
      { type: 'cannon', level: 4, gx: 7, gy: 11 },
      { type: 'hidden_tesla', level: 2, gx: 15, gy: 11 },
      { type: 'gold_storage', level: 4, gx: 4, gy: 11 },
      { type: 'elixir_storage', level: 4, gx: 19, gy: 11 },
      { type: 'giant_bomb', level: 2, gx: 11, gy: 18 },
      ...trialWallBox(6, 6, 13, 13, 4),
    ],
  },
];

export function getTrialStageById(id?: number): TrialStage | undefined {
  return TRIAL_STAGES.find((s) => s.id === id);
}

export function calculateBattleRelicShardReward(params: {
  victory: boolean;
  stars: number;
  isFriendlyChallenge?: boolean;
  isTrial?: boolean;
  trialStageId?: number;
  previouslyClearedTrial?: boolean;
}): number {
  if (params.isFriendlyChallenge) return 0;
  if (params.isTrial) {
    if (!params.victory || params.stars <= 0) return 0;
    const stage = getTrialStageById(params.trialStageId);
    if (!params.previouslyClearedTrial) {
      return stage?.rewardRelicShards ?? 12;
    }
    return 3 + params.stars;
  }
  if (!params.victory || params.stars <= 0) return 0;
  return 2 + params.stars * 3;
}
