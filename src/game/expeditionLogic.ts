import { BUILDING_CATALOG, GRID_SIZE, TROOP_ORDER, SPELL_ORDER, CAMPAIGN_STAGES } from './catalog';
import type {
  BattleResult,
  BuildingType,
  ExpeditionBlessing,
  ExpeditionBlessingId,
  ExpeditionBossId,
  ExpeditionBossSpec,
  ExpeditionEliteTowerBuff,
  ExpeditionFloorNode,
  ExpeditionNodeType,
  ExpeditionState,
  SpellType,
  TroopType,
  VillageState,
} from './types';

export const EXPEDITION_BLESSING_CATALOG: Record<ExpeditionBlessingId, ExpeditionBlessing> = {
  blood_rush: {
    id: 'blood_rush',
    name: '嗜血冲锋',
    rarity: 'rare',
    icon: '🩸',
    description: '野蛮人击破建筑后移速提升 40% 且恢复自身 15% 最大生命。',
  },
  piercing_arrow: {
    id: 'piercing_arrow',
    name: '穿云秘箭',
    rarity: 'epic',
    icon: '🏹',
    description: '弓箭手与女皇攻击附带穿透电弧，弹射至周围目标造成 50% 额外溅射伤害。',
  },
  titan_split: {
    id: 'titan_split',
    name: '巨人重铠',
    rarity: 'epic',
    icon: '🛡️',
    description: '巨人生命提升 30%，阵亡时分裂为 2 名强力重装近卫并嘲讽周围火力。',
  },
  regal_resonance: {
    id: 'regal_resonance',
    name: '王者共鸣',
    rarity: 'legendary',
    icon: '👑',
    description: '蛮王与女皇同时出战存活时，防御力提升 35% 并每秒自动恢复 2% 生命。',
  },
  balloon_blast: {
    id: 'balloon_blast',
    name: '爆裂气球',
    rarity: 'rare',
    icon: '💣',
    description: '气球兵爆炸伤害提升 45%，并在坠毁区域留下持续 4 秒的灼烧火环。',
  },
  sorcery_surge: {
    id: 'sorcery_surge',
    name: '秘术洪流',
    rarity: 'rare',
    icon: '✨',
    description: '所有法术作用范围扩大 25%，持续时间延长 3 秒。',
  },
  field_surgeon: {
    id: 'field_surgeon',
    name: '战地军医',
    rarity: 'epic',
    icon: '💉',
    description: '每通关一个据点，所有残存部队与出战英雄立刻恢复 30% 已损生命。',
  },
  dust_scavenger: {
    id: 'dust_scavenger',
    name: '星尘探求',
    rarity: 'rare',
    icon: '🔮',
    description: '远征据点与宝藏结算时，额外获取 +50% 的遗迹星尘奖励。',
  },
};

export const ALL_EXPEDITION_BLESSINGS: ExpeditionBlessingId[] = [
  'blood_rush',
  'piercing_arrow',
  'titan_split',
  'regal_resonance',
  'balloon_blast',
  'sorcery_surge',
  'field_surgeon',
  'dust_scavenger',
];

export interface ExpeditionNodeDifficultyStats {
  totalBuildings: number;
  defenseCount: number;
  wallCount: number;
  trapCount: number;
  avgDefenseLevel: number;
  maxDefenseLevel: number;
  powerScore: number;
  tierLabel: string;
  difficultyMultiplier: number;
}

export interface ExpeditionDifficultyScaling {
  difficultyMultiplier: number;
  towerDamageMultiplier: number;
  buildingHpMultiplier: number;
  rewardMultiplier: number;
  bonusPercent: number;
}

export const EXPEDITION_BOSS_ORDER: ExpeditionBossId[] = [
  'abyssal_overlord',
  'crimson_archmage',
  'iron_colossus',
];

export const EXPEDITION_BOSS_CATALOG: Record<ExpeditionBossId, ExpeditionBossSpec> = {
  abyssal_overlord: {
    id: 'abyssal_overlord',
    name: '深渊战皇 · 格罗姆',
    title: '深渊重甲统帅',
    troopType: 'barbarian',
    skillName: '深渊震荡波',
    skillDescription: '每6.5秒对周围4.2格进攻部队造成震荡伤害，并为自身附加18%最大生命护盾。',
    cooldownSec: 6.5,
    baseHp: 2200,
    baseDps: 145,
    speed: 1.9,
    range: 0.9,
  },
  crimson_archmage: {
    id: 'crimson_archmage',
    name: '绯红魔导 · 维拉',
    title: '古墟秘术领主',
    troopType: 'archer',
    skillName: '猩红陨星',
    skillDescription: '每6.0秒向敌军密集处降下3.2格范围陨星伤害，并使命中目标冰缓1.5秒。',
    cooldownSec: 6.0,
    baseHp: 1750,
    baseDps: 165,
    speed: 2.1,
    range: 4.6,
  },
  iron_colossus: {
    id: 'iron_colossus',
    name: '幽冥魔像王 · 泰坦',
    title: '不朽要塞守护者',
    troopType: 'valkyrie',
    skillName: '冥卫召唤',
    skillDescription: '每7.5秒召唤2名幽冥近卫助战、横扫周围敌军并回复自身10%生命。',
    cooldownSec: 7.5,
    baseHp: 2600,
    baseDps: 135,
    speed: 1.7,
    range: 1.15,
  },
};

export function getExpeditionEliteTowerBuff(floor: number): ExpeditionEliteTowerBuff {
  if (floor <= 3) {
    return {
      damageBonusPercent: 25,
      hpBonusPercent: 30,
      attackSpeedBonusPercent: 15,
      label: '铁壁守卫光环',
    };
  }
  return {
    damageBonusPercent: 35,
    hpBonusPercent: 40,
    attackSpeedBonusPercent: 20,
    label: '双核狂暴光环',
  };
}

export function getExpeditionBossForSeed(
  seed: number,
  targetTH: number
): ExpeditionBossSpec {
  const idx = Math.abs(seed) % EXPEDITION_BOSS_ORDER.length;
  const template = EXPEDITION_BOSS_CATALOG[EXPEDITION_BOSS_ORDER[idx]];
  const thScale = 1 + Math.max(0, targetTH - 5) * 0.14;
  return {
    ...template,
    baseHp: Math.round(template.baseHp * thScale),
    baseDps: Math.round(template.baseDps * thScale),
  };
}

export function getExpeditionDifficultyMultiplier(clearedCount: number): number {
  const safeCleared = Math.max(0, Math.floor(clearedCount));
  return Number(
    (1 + safeCleared * 0.22 + (safeCleared >= 3 ? (safeCleared - 2) * 0.08 : 0)).toFixed(2)
  );
}

export function getExpeditionDifficultyScaling(
  difficultyMultiplier = 1
): ExpeditionDifficultyScaling {
  const mult = Math.max(1, Number(difficultyMultiplier.toFixed(2)));
  return {
    difficultyMultiplier: mult,
    towerDamageMultiplier: mult,
    buildingHpMultiplier: mult,
    rewardMultiplier: mult,
    bonusPercent: Math.round((mult - 1) * 100),
  };
}

export function applyDifficultyMultiplierToNode(
  node: ExpeditionFloorNode,
  difficultyMultiplier: number
): ExpeditionFloorNode {
  const mult = Math.max(1, Number(difficultyMultiplier.toFixed(2)));
  const baseGold = node.baseRewardGold ?? node.rewardGold;
  const baseElixir = node.baseRewardElixir ?? node.rewardElixir;
  const baseDark = node.baseRewardDarkElixir ?? node.rewardDarkElixir;
  const baseDust = node.baseRewardDust ?? node.rewardDust;
  const baseShards =
    node.baseRewardEquipmentShards ??
    node.rewardEquipmentShards ??
    (node.type === 'boss' ? 3 : 0);

  return {
    ...node,
    baseRewardGold: baseGold,
    baseRewardElixir: baseElixir,
    baseRewardDarkElixir: baseDark,
    baseRewardDust: baseDust,
    ...(baseShards > 0
      ? {
          baseRewardEquipmentShards: baseShards,
          rewardEquipmentShards: Math.max(baseShards, Math.round(baseShards * mult)),
        }
      : {}),
    difficultyMultiplier: mult,
    rewardGold: Math.round(baseGold * mult),
    rewardElixir: Math.round(baseElixir * mult),
    rewardDarkElixir: Math.round(baseDark * mult),
    rewardDust: Math.round(baseDust * mult),
  };
}

export function getExpeditionFloorTargetTH(floor: number, baseTH: number): number {
  const safeBase = Math.max(3, baseTH);
  const offset = floor === 0 ? -1 : floor - 1;
  return Math.min(14, Math.max(2, safeBase + offset));
}

function transformLayoutItem(
  item: { type: BuildingType; level: number; gx: number; gy: number },
  orientIdx: number
): { type: BuildingType; level: number; gx: number; gy: number } {
  const size = BUILDING_CATALOG[item.type].size;
  const maxOrigin = GRID_SIZE - size;
  const { gx, gy } = item;

  let nx = gx;
  let ny = gy;
  switch (orientIdx & 7) {
    case 0:
      nx = gx;
      ny = gy;
      break;
    case 1:
      nx = maxOrigin - gy;
      ny = gx;
      break;
    case 2:
      nx = maxOrigin - gx;
      ny = maxOrigin - gy;
      break;
    case 3:
      nx = gy;
      ny = maxOrigin - gx;
      break;
    case 4:
      nx = maxOrigin - gx;
      ny = gy;
      break;
    case 5:
      nx = gx;
      ny = maxOrigin - gy;
      break;
    case 6:
      nx = gy;
      ny = gx;
      break;
    case 7:
      nx = maxOrigin - gy;
      ny = maxOrigin - gx;
      break;
  }

  return { type: item.type, level: item.level, gx: nx, gy: ny };
}

// Generate 6 architecturally distinct, non-overlapping floor layouts with strictly escalating building difficulty and seeded orientation diversity
function createExpeditionFloorLayout(
  floor: number,
  type: ExpeditionNodeType,
  baseTH: number,
  orientIdx: number
): Array<{ type: BuildingType; level: number; gx: number; gy: number }> {
  if (type === 'camp' || type === 'altar') {
    return [];
  }

  const targetTH = getExpeditionFloorTargetTH(floor, baseTH);
  const eliteBoost = type === 'elite' ? 1 : type === 'boss' ? 2 : 0;
  const defLvl = Math.max(1, Math.min(12, Math.max(1, targetTH - 1) + eliteBoost));
  const heavyLvl = Math.max(1, defLvl - 1);
  const wallLvl = Math.max(1, Math.min(10, floor + 1 + eliteBoost));
  const trapLvl = Math.max(1, Math.min(5, Math.floor(floor / 2) + 1 + (type === 'boss' ? 1 : 0)));

  const raw: Array<{ type: BuildingType; level: number; gx: number; gy: number }> = [];

  if (floor === 0) {
    // Floor 1: Open Asymmetric Camp (5 buildings, 2 defenses, 0 walls, 0 traps)
    raw.push(
      { type: 'town_hall', level: targetTH, gx: 7, gy: 14 },
      { type: 'gold_storage', level: heavyLvl, gx: 12, gy: 8 },
      { type: 'elixir_storage', level: heavyLvl, gx: 15, gy: 15 },
      { type: 'cannon', level: defLvl, gx: 12, gy: 13 },
      { type: 'archer_tower', level: defLvl, gx: 7, gy: 9 }
    );
  } else if (floor === 1) {
    // Floor 2: Diagonal Twin-Wing Outpost (7 buildings, 4 defenses, 6 walls, 1 trap)
    raw.push(
      { type: 'town_hall', level: targetTH, gx: 15, gy: 11 },
      { type: 'gold_storage', level: heavyLvl, gx: 7, gy: 7 },
      { type: 'elixir_storage', level: heavyLvl, gx: 16, gy: 17 },
      { type: 'cannon', level: defLvl, gx: 11, gy: 10 },
      { type: 'cannon', level: defLvl, gx: 11, gy: 15 },
      { type: 'archer_tower', level: defLvl, gx: 19, gy: 12 },
      { type: 'mortar', level: heavyLvl, gx: 7, gy: 13 },
      { type: 'bomb', level: trapLvl, gx: 10, gy: 13 }
    );
    for (const [wx, wy] of [
      [14, 10],
      [15, 10],
      [16, 10],
      [14, 11],
      [14, 12],
      [14, 13],
    ]) {
      raw.push({ type: 'wall', level: wallLvl, gx: wx, gy: wy });
    }
  } else if (floor === 2) {
    // Floor 3: Cross-Corridor Bastion (10 buildings, 6 defenses, 12 walls, 2 traps)
    raw.push(
      { type: 'town_hall', level: targetTH, gx: 12, gy: 12 },
      { type: 'gold_storage', level: heavyLvl, gx: 5, gy: 12 },
      { type: 'elixir_storage', level: heavyLvl, gx: 20, gy: 12 },
      { type: 'gold_storage', level: heavyLvl, gx: 12, gy: 5 },
      { type: 'cannon', level: defLvl, gx: 8, gy: 9 },
      { type: 'cannon', level: defLvl, gx: 17, gy: 16 },
      { type: 'archer_tower', level: defLvl, gx: 17, gy: 9 },
      { type: 'archer_tower', level: defLvl, gx: 8, gy: 16 },
      { type: 'mortar', level: heavyLvl, gx: 12, gy: 19 },
      { type: 'air_defense', level: heavyLvl, gx: 12, gy: 8 },
      { type: 'bomb', level: trapLvl, gx: 11, gy: 13 },
      { type: 'spring_trap', level: trapLvl, gx: 16, gy: 14 }
    );
    for (let x = 11; x <= 16; x++) {
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 11 });
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 16 });
    }
  } else if (floor === 3) {
    // Floor 4: Ringed Citadel with Western Flanking Battery (12 buildings, 8 defenses, 18 walls, 3 traps)
    raw.push(
      { type: 'town_hall', level: targetTH, gx: 9, gy: 11 },
      { type: 'gold_storage', level: heavyLvl, gx: 18, gy: 7 },
      { type: 'elixir_storage', level: heavyLvl, gx: 18, gy: 16 },
      { type: 'dark_elixir_storage', level: Math.min(6, Math.max(1, floor - 1)), gx: 14, gy: 11 },
      { type: 'cannon', level: defLvl, gx: 4, gy: 11 },
      { type: 'cannon', level: defLvl, gx: 14, gy: 15 },
      { type: 'archer_tower', level: defLvl, gx: 9, gy: 6 },
      { type: 'archer_tower', level: defLvl, gx: 9, gy: 17 },
      { type: 'mortar', level: heavyLvl, gx: 14, gy: 7 },
      { type: 'air_defense', level: heavyLvl, gx: 19, gy: 11 },
      { type: 'wizard_tower', level: heavyLvl, gx: 5, gy: 7 },
      { type: 'hidden_tesla', level: Math.min(6, Math.max(1, floor - 1)), gx: 12, gy: 16 },
      { type: 'bomb', level: trapLvl, gx: 13, gy: 13 },
      { type: 'bomb', level: trapLvl, gx: 7, gy: 15 },
      { type: 'spring_trap', level: trapLvl, gx: 17, gy: 13 }
    );
    for (let x = 8; x <= 13; x++) {
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 10 });
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 15 });
    }
    for (let y = 11; y <= 14; y++) {
      raw.push({ type: 'wall', level: wallLvl, gx: 8, gy: y });
    }
    raw.push({ type: 'wall', level: wallLvl, gx: 13, gy: 11 });
    raw.push({ type: 'wall', level: wallLvl, gx: 13, gy: 12 });
  } else if (floor === 4) {
    // Floor 5: Twin-Chamber Fortified Labyrinth (15 buildings, 10 defenses, 24 walls, 4 traps)
    raw.push(
      { type: 'town_hall', level: targetTH, gx: 15, gy: 11 },
      { type: 'gold_storage', level: heavyLvl, gx: 6, gy: 7 },
      { type: 'elixir_storage', level: heavyLvl, gx: 6, gy: 16 },
      { type: 'dark_elixir_storage', level: Math.min(6, Math.max(1, floor - 1)), gx: 9, gy: 11 },
      { type: 'gold_storage', level: heavyLvl, gx: 20, gy: 17 },
      { type: 'cannon', level: defLvl, gx: 5, gy: 11 },
      { type: 'cannon', level: defLvl, gx: 15, gy: 6 },
      { type: 'cannon', level: defLvl, gx: 15, gy: 17 },
      { type: 'archer_tower', level: defLvl, gx: 10, gy: 4 },
      { type: 'archer_tower', level: defLvl, gx: 10, gy: 17 },
      { type: 'mortar', level: heavyLvl, gx: 11, gy: 14 },
      { type: 'mortar', level: heavyLvl, gx: 20, gy: 7 },
      { type: 'air_defense', level: heavyLvl, gx: 20, gy: 12 },
      { type: 'wizard_tower', level: heavyLvl, gx: 11, gy: 7 },
      { type: 'hidden_tesla', level: Math.min(6, Math.max(1, floor - 1)), gx: 17, gy: 15 },
      { type: 'bomb', level: trapLvl, gx: 13, gy: 12 },
      { type: 'spring_trap', level: trapLvl, gx: 14, gy: 16 },
      { type: 'air_bomb', level: trapLvl, gx: 18, gy: 9 },
      { type: 'giant_bomb', level: Math.min(4, trapLvl), gx: 18, gy: 20 }
    );
    // Core compartment walls around TH [15..18, 11..14]
    for (let x = 15; x <= 19; x++) {
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 10 });
    }
    for (let x = 14; x <= 16; x++) {
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 15 });
    }
    for (let y = 11; y <= 14; y++) {
      raw.push({ type: 'wall', level: wallLvl, gx: 14, gy: y });
      raw.push({ type: 'wall', level: wallLvl, gx: 19, gy: y });
    }
    // West decoy/storage chamber walls around Dark Elixir Storage [9..11, 11..13]
    for (let x = 8; x <= 11; x++) {
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 10 });
    }
    for (let y = 11; y <= 14; y++) {
      raw.push({ type: 'wall', level: wallLvl, gx: 8, gy: y });
    }
  } else {
    // Floor 6 Boss Citadel: Grand Concentric Bastion (18 buildings, 13 defenses, 30 walls, 6 traps)
    raw.push(
      { type: 'town_hall', level: targetTH, gx: 12, gy: 12 },
      { type: 'gold_storage', level: heavyLvl, gx: 4, gy: 4 },
      { type: 'elixir_storage', level: heavyLvl, gx: 21, gy: 4 },
      { type: 'dark_elixir_storage', level: Math.min(6, Math.max(2, floor - 1)), gx: 4, gy: 21 },
      { type: 'gold_storage', level: heavyLvl, gx: 21, gy: 21 },
      { type: 'wizard_tower', level: heavyLvl, gx: 8, gy: 9 },
      { type: 'wizard_tower', level: heavyLvl, gx: 17, gy: 16 },
      { type: 'air_defense', level: heavyLvl, gx: 17, gy: 9 },
      { type: 'air_defense', level: heavyLvl, gx: 8, gy: 16 },
      { type: 'mortar', level: heavyLvl, gx: 12, gy: 7 },
      { type: 'mortar', level: heavyLvl, gx: 12, gy: 18 },
      { type: 'hidden_tesla', level: Math.min(6, Math.max(2, floor)), gx: 9, gy: 12 },
      { type: 'hidden_tesla', level: Math.min(6, Math.max(2, floor)), gx: 17, gy: 13 },
      { type: 'cannon', level: defLvl, gx: 4, gy: 12 },
      { type: 'cannon', level: defLvl, gx: 21, gy: 12 },
      { type: 'cannon', level: defLvl, gx: 12, gy: 3 },
      { type: 'archer_tower', level: defLvl, gx: 8, gy: 4 },
      { type: 'archer_tower', level: defLvl, gx: 17, gy: 21 },
      { type: 'bomb', level: trapLvl, gx: 11, gy: 10 },
      { type: 'bomb', level: trapLvl, gx: 16, gy: 17 },
      { type: 'spring_trap', level: trapLvl, gx: 7, gy: 16 },
      { type: 'spring_trap', level: trapLvl, gx: 20, gy: 10 },
      { type: 'air_bomb', level: trapLvl, gx: 15, gy: 10 },
      { type: 'giant_bomb', level: Math.min(4, trapLvl), gx: 12, gy: 22 }
    );
    // Inner core walls around TH [12..15, 12..15]
    for (let x = 12; x <= 15; x++) {
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 11 });
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 16 });
    }
    raw.push({ type: 'wall', level: wallLvl, gx: 11, gy: 14 });
    raw.push({ type: 'wall', level: wallLvl, gx: 11, gy: 15 });
    // Outer bastion perimeter gates
    for (let x = 11; x <= 15; x++) {
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 6 });
      raw.push({ type: 'wall', level: wallLvl, gx: x, gy: 21 });
    }
    for (let y = 11; y <= 15; y++) {
      raw.push({ type: 'wall', level: wallLvl, gx: 7, gy: y });
      raw.push({ type: 'wall', level: wallLvl, gx: 20, gy: y });
    }
  }

  return raw.map((item) => transformLayoutItem(item, orientIdx));
}

export function getExpeditionNodeDifficultyStats(
  node: Pick<
    ExpeditionFloorNode,
    'floor' | 'type' | 'targetTH' | 'layout' | 'difficultyMultiplier' | 'eliteTowerBuff' | 'bossSpec'
  >
): ExpeditionNodeDifficultyStats {
  const mult = Math.max(1, node.difficultyMultiplier ?? 1);
  if (node.type === 'camp' || node.type === 'altar') {
    return {
      totalBuildings: 0,
      defenseCount: 0,
      wallCount: 0,
      trapCount: 0,
      avgDefenseLevel: 0,
      maxDefenseLevel: 0,
      powerScore: 0,
      tierLabel: node.type === 'camp' ? '补给休整' : '祝福感应',
      difficultyMultiplier: mult,
    };
  }

  let totalBuildings = 0;
  let defenseCount = 0;
  let wallCount = 0;
  let trapCount = 0;
  let defLevelSum = 0;
  let maxDefenseLevel = node.targetTH;
  let defensePowerSum = 0;

  for (const item of node.layout) {
    if (item.type === 'wall') {
      wallCount += 1;
      continue;
    }
    if (
      item.type === 'bomb' ||
      item.type === 'spring_trap' ||
      item.type === 'air_bomb' ||
      item.type === 'giant_bomb'
    ) {
      trapCount += 1;
      continue;
    }

    totalBuildings += 1;
    if (item.level > maxDefenseLevel) maxDefenseLevel = item.level;

    if (
      item.type === 'cannon' ||
      item.type === 'archer_tower' ||
      item.type === 'mortar' ||
      item.type === 'air_defense' ||
      item.type === 'wizard_tower' ||
      item.type === 'hidden_tesla'
    ) {
      defenseCount += 1;
      defLevelSum += item.level;
      const weight =
        item.type === 'wizard_tower' || item.type === 'hidden_tesla'
          ? 75
          : item.type === 'mortar' || item.type === 'air_defense'
            ? 60
            : 45;
      defensePowerSum += item.level * weight;
    }
  }

  const avgDefenseLevel =
    defenseCount > 0 ? Number((defLevelSum / defenseCount).toFixed(1)) : node.targetTH;
  const eliteTowerMult =
    node.type === 'elite' && node.eliteTowerBuff
      ? 1 + node.eliteTowerBuff.damageBonusPercent / 100
      : 1;
  const bossBonusScore = node.type === 'boss' ? 850 : 0;
  const powerScore = Math.round(
    (node.targetTH * 85 +
      defensePowerSum * eliteTowerMult +
      wallCount * 8 +
      trapCount * 24 +
      bossBonusScore) *
      mult
  );

  const tierLabels = ['轻哨', '前哨', '坚阵', '精英守卫', '高阶精英', '地牢首领'];
  const tierLabel = tierLabels[Math.min(tierLabels.length - 1, Math.max(0, node.floor))];

  return {
    totalBuildings,
    defenseCount,
    wallCount,
    trapCount,
    avgDefenseLevel,
    maxDefenseLevel,
    powerScore,
    tierLabel,
    difficultyMultiplier: mult,
  };
}

export function generateExpeditionMap(
  village: VillageState,
  seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0
): {
  nodes: Record<string, ExpeditionFloorNode>;
  floorOrder: string[][];
} {
  const baseTH = Math.max(3, village.townHallLevel);
  const totalFloors = 6;
  const nodes: Record<string, ExpeditionFloorNode> = {};
  const floorOrder: string[][] = [];

  // Direct 6-floor linear combat gauntlet (no blessing or path choices)
  const floorArchetypes: ExpeditionNodeType[][] = [
    ['battle'],
    ['battle'],
    ['battle'],
    ['elite'],
    ['elite'],
    ['boss'],
  ];

  const floorTitles = [
    '第1层 · 边境轻哨',
    '第2层 · 双翼前哨',
    '第3层 · 十字防线',
    '第4层 · 铁壁环城',
    '第5层 · 双核迷阵',
    '第6层 · 魔王要塞',
  ];

  const floorDescs = [
    '非对称轻装哨所，适合试探兵力并快速破防。',
    '双翼交叉火力与前排护盾城墙，新增迫击炮压制。',
    '十字交错通道阵型，防空火箭与陷阱全面布设。',
    '精英守卫节点：铁壁守卫光环强化守卫塔伤害、血量与攻速。',
    '精英守卫节点：双核狂暴光环全面增幅防御塔并布设重陷阱。',
    '地牢首领节点：远征首领亲自镇守并施放唯一技能，通关掉落特殊神装碎片！',
  ];

  for (let f = 0; f < totalFloors; f++) {
    const types = floorArchetypes[f];
    const nodeIdsThisFloor: string[] = [];
    const orientIdx = (Math.abs(seed) + f * 3 + Math.floor(seed / 7)) & 7;

    for (let b = 0; b < types.length; b++) {
      const type = types[b];
      const id = `node_${f}_${b}`;
      nodeIdsThisFloor.push(id);

      const isEntrance = f === 0;
      const targetTH = getExpeditionFloorTargetTH(f, baseTH);
      const baseReward = 8000 + f * 6000 + targetTH * 2800;
      const dustReward =
        type === 'boss' ? 45 : type === 'elite' ? 25 : 12 + f * 3;
      const baseEquipmentShards = type === 'boss' ? 3 : 0;
      const eliteTowerBuff =
        type === 'elite' ? getExpeditionEliteTowerBuff(f) : undefined;
      const bossSpec =
        type === 'boss' ? getExpeditionBossForSeed(seed, targetTH) : undefined;

      const baseDark = f < 2 ? 0 : Math.round(baseReward * 0.08);
      nodes[id] = {
        id,
        floor: f,
        branchIndex: b,
        type,
        name: floorTitles[f] ?? `第${f + 1}层 · 敌阵据点`,
        description: floorDescs[f] ?? '逐层加固的敌方据点。',
        cleared: false,
        available: isEntrance,
        connectedNextNodeIds: [],
        rewardGold: baseReward,
        rewardElixir: baseReward,
        rewardDarkElixir: baseDark,
        rewardDust: dustReward,
        ...(baseEquipmentShards > 0
          ? {
              rewardEquipmentShards: baseEquipmentShards,
              baseRewardEquipmentShards: baseEquipmentShards,
            }
          : {}),
        baseRewardGold: baseReward,
        baseRewardElixir: baseReward,
        baseRewardDarkElixir: baseDark,
        baseRewardDust: dustReward,
        difficultyMultiplier: 1.0,
        ...(eliteTowerBuff ? { eliteTowerBuff } : {}),
        ...(bossSpec ? { bossSpec } : {}),
        targetTH,
        layout: createExpeditionFloorLayout(f, type, baseTH, orientIdx),
      };
    }
    floorOrder.push(nodeIdsThisFloor);
  }

  // Linearly connect floor f -> floor f+1
  for (let f = 0; f < totalFloors - 1; f++) {
    const curFloor = floorOrder[f];
    const nextFloor = floorOrder[f + 1];
    for (const curId of curFloor) {
      nodes[curId].connectedNextNodeIds = [...nextFloor];
    }
  }

  return { nodes, floorOrder };
}

export function getNextExpeditionChallengeNode(
  expedition?: ExpeditionState | null
): ExpeditionFloorNode | null {
  if (!expedition || expedition.completed || expedition.failed) return null;
  for (const floorIds of expedition.floorOrder ?? []) {
    for (const nid of floorIds) {
      const node = expedition.nodes?.[nid];
      if (node && node.available && !node.cleared) {
        return node;
      }
    }
  }
  return null;
}

export function startExpeditionRun(
  village: VillageState,
  seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0
): VillageState {
  const { nodes, floorOrder } = generateExpeditionMap(village, seed);

  // Copy current village troops and spells to expedition roster
  const expeditionArmy: Record<TroopType, number> = {
    barbarian: village.army?.barbarian ?? 0,
    archer: village.army?.archer ?? 0,
    giant: village.army?.giant ?? 0,
    goblin: village.army?.goblin ?? 0,
    wall_breaker: village.army?.wall_breaker ?? 0,
    balloon: village.army?.balloon ?? 0,
    minion: village.army?.minion ?? 0,
    hog_rider: village.army?.hog_rider ?? 0,
    valkyrie: village.army?.valkyrie ?? 0,
  };

  // If player army is completely empty, give starter exploration troop package
  const totalTroops = Object.values(expeditionArmy).reduce((a, b) => a + b, 0);
  if (totalTroops < 15) {
    expeditionArmy.barbarian = Math.max(expeditionArmy.barbarian, 20);
    expeditionArmy.archer = Math.max(expeditionArmy.archer, 15);
    expeditionArmy.giant = Math.max(expeditionArmy.giant, 4);
  }

  const expeditionSpells: Record<SpellType, number> = {
    heal: village.spells?.heal ?? 1,
    rage: village.spells?.rage ?? 1,
    lightning: village.spells?.lightning ?? 1,
    jump: village.spells?.jump ?? 0,
    freeze: village.spells?.freeze ?? 0,
  };

  const expeditionState: ExpeditionState = {
    runId: `run_${Date.now()}_${seed}`,
    currentFloor: 0,
    currentNodeId: null,
    nodes,
    floorOrder,
    activeBlessings: [],
    expeditionArmy,
    expeditionSpells,
    heroKingHpPercent: 100,
    heroQueenHpPercent: 100,
    totalDustEarned: 0,
    totalEquipmentShardsEarned: 0,
    rations: 3,
    completed: false,
    failed: false,
    totalFloorsCleared: 0,
    difficultyMultiplier: 1.0,
  };

  return {
    ...village,
    expeditionState,
  };
}

export function rollExpeditionBlessings(
  expedition: ExpeditionState,
  count = 3
): ExpeditionBlessing[] {
  const currentSet = new Set(expedition.activeBlessings);
  const candidateIds = ALL_EXPEDITION_BLESSINGS.filter((id) => !currentSet.has(id));

  // Shuffle candidates deterministically or pseudo-randomly
  const shuffled = [...candidateIds].sort(() => Math.random() - 0.5);
  const pickedIds = shuffled.slice(0, Math.min(count, shuffled.length));

  return pickedIds.map((id) => EXPEDITION_BLESSING_CATALOG[id]);
}

export function chooseExpeditionBlessing(
  village: VillageState,
  blessingId: ExpeditionBlessingId
): VillageState {
  const exp = village.expeditionState;
  if (!exp) return village;

  const updatedBlessings = [...exp.activeBlessings, blessingId];

  return {
    ...village,
    expeditionState: {
      ...exp,
      activeBlessings: updatedBlessings,
      pendingBlessingChoices: undefined,
    },
  };
}

export function skipExpeditionBlessing(village: VillageState): VillageState {
  const exp = village.expeditionState;
  if (!exp) return village;

  return {
    ...village,
    expeditionState: {
      ...exp,
      pendingBlessingChoices: undefined,
    },
  };
}

export function applyExpeditionBattleResult(
  village: VillageState,
  battleResult: BattleResult
): VillageState {
  const exp = village.expeditionState;
  if (!exp || !battleResult.isExpedition || !battleResult.expeditionNodeId) {
    return village;
  }

  const nodeId = battleResult.expeditionNodeId;
  const node = exp.nodes[nodeId];
  if (!node) return village;

  // 1. Calculate surviving expedition troops (reserve + alive on battlefield)
  const survivingArmy: Record<TroopType, number> = { ...exp.expeditionArmy };
  if (battleResult.expeditionSurvivingTroops) {
    for (const t of TROOP_ORDER) {
      survivingArmy[t] = Math.max(0, battleResult.expeditionSurvivingTroops[t] ?? 0);
    }
  } else {
    for (const t of TROOP_ORDER) {
      const deployed = battleResult.troopsDeployed[t] ?? 0;
      survivingArmy[t] = Math.max(0, (survivingArmy[t] ?? 0) - deployed);
    }
  }

  // 1b. Calculate surviving expedition spells
  const survivingSpells: Record<SpellType, number> = { ...exp.expeditionSpells };
  if (battleResult.expeditionSurvivingSpells) {
    for (const s of SPELL_ORDER) {
      survivingSpells[s] = Math.max(0, battleResult.expeditionSurvivingSpells[s] ?? 0);
    }
  } else {
    for (const s of SPELL_ORDER) {
      const used = battleResult.spellsUsed[s] ?? 0;
      survivingSpells[s] = Math.max(0, (survivingSpells[s] ?? 0) - used);
    }
  }

  // 2. Calculate hero HP preservation
  let survivingKingHp = exp.heroKingHpPercent;
  let survivingQueenHp = exp.heroQueenHpPercent;

  if (battleResult.heroKingDeployed) {
    survivingKingHp = Math.max(0, Math.min(100, battleResult.heroKingRemainingHpPercent ?? 0));
  }
  if (battleResult.heroQueenDeployed) {
    survivingQueenHp = Math.max(0, Math.min(100, battleResult.heroQueenRemainingHpPercent ?? 0));
  }

  // Check field surgeon blessing (heals 30% hero HP & revives 20% casualties on node clear)
  const hasFieldSurgeon = exp.activeBlessings.includes('field_surgeon');
  if (hasFieldSurgeon && battleResult.victory) {
    survivingKingHp = Math.min(100, survivingKingHp + 30);
    survivingQueenHp = Math.min(100, survivingQueenHp + 30);
    for (const t of TROOP_ORDER) {
      const prevCount = exp.expeditionArmy[t] ?? 0;
      const curCount = survivingArmy[t] ?? 0;
      const lost = Math.max(0, prevCount - curCount);
      if (lost > 0) {
        survivingArmy[t] = Math.min(prevCount, curCount + Math.ceil(lost * 0.2));
      }
    }
  }

  // Replenish 1 heal spell if low after clearing a combat node
  if (battleResult.victory) {
    const totalSpellsLeft = Object.values(survivingSpells).reduce((a, b) => a + b, 0);
    if (totalSpellsLeft <= 1) {
      survivingSpells.heal = (survivingSpells.heal ?? 0) + 1;
    }
  }

  // Dust bonus from dust scavenger blessing (prefer pre-computed battleResult.rewardDust if present)
  let earnedDust = 0;
  if (battleResult.victory) {
    if (typeof battleResult.rewardDust === 'number') {
      earnedDust = battleResult.rewardDust;
    } else {
      earnedDust = node.rewardDust ?? 10;
      if (exp.activeBlessings.includes('dust_scavenger')) {
        earnedDust = Math.round(earnedDust * 1.5);
      }
    }
  }

  const earnedEquipmentShards = battleResult.victory
    ? battleResult.rewardEquipmentShards ??
      node.rewardEquipmentShards ??
      (node.type === 'boss' ? 3 : 0)
    : 0;

  const updatedDust = (village.expeditionDust ?? 0) + (battleResult.victory ? earnedDust : 0);
  const updatedEquipmentShards =
    (village.heroEquipmentShards ?? 0) + (battleResult.victory ? earnedEquipmentShards : 0);
  const updatedGold = village.gold + (battleResult.victory ? node.rewardGold : 0);
  const updatedElixir = village.elixir + (battleResult.victory ? node.rewardElixir : 0);
  const updatedDark = (village.darkElixir ?? 0) + (battleResult.victory ? node.rewardDarkElixir : 0);

  // Update nodes: lock floor siblings, increase difficulty multiplier & scale subsequent nodes on victory
  const updatedNodes = { ...exp.nodes };
  let isRunCompleted = exp.completed;
  let isRunFailed = exp.failed;
  const nextFloorsCleared = exp.totalFloorsCleared + (battleResult.victory ? 1 : 0);
  const nextDifficultyMultiplier = battleResult.victory
    ? getExpeditionDifficultyMultiplier(nextFloorsCleared)
    : exp.difficultyMultiplier ?? getExpeditionDifficultyMultiplier(exp.totalFloorsCleared);

  if (battleResult.victory) {
    const sameFloorIds = exp.floorOrder[node.floor] ?? [];
    for (const sid of sameFloorIds) {
      if (updatedNodes[sid]) {
        updatedNodes[sid] = {
          ...updatedNodes[sid],
          cleared: sid === nodeId ? true : updatedNodes[sid].cleared,
          available: false,
        };
      }
    }

    if (node.type === 'boss') {
      isRunCompleted = true;
    } else {
      // Unlock connected next nodes
      for (const nextId of node.connectedNextNodeIds) {
        if (updatedNodes[nextId] && !updatedNodes[nextId].cleared) {
          updatedNodes[nextId] = {
            ...updatedNodes[nextId],
            available: true,
          };
        }
      }
    }

    // Automatically apply the escalated Difficulty Multiplier to all subsequent uncleared nodes
    for (const key of Object.keys(updatedNodes)) {
      const targetNode = updatedNodes[key];
      if (targetNode && !targetNode.cleared) {
        updatedNodes[key] = applyDifficultyMultiplierToNode(
          targetNode,
          nextDifficultyMultiplier
        );
      }
    }
  } else {
    // Check if player still has any usable troops or unlocked alive heroes
    const remainingCount = Object.values(survivingArmy).reduce((a, b) => a + b, 0);
    const hasKingAltar = village.buildings.some(
      (b) => b.type === 'barbarian_king_altar' && b.level > 0 && b.upgradingToLevel === undefined
    );
    const hasQueenAltar = village.buildings.some(
      (b) => b.type === 'archer_queen_altar' && b.level > 0 && b.upgradingToLevel === undefined
    );
    const kingUsable = hasKingAltar && survivingKingHp > 0;
    const queenUsable = hasQueenAltar && survivingQueenHp > 0;

    if (remainingCount === 0 && !kingUsable && !queenUsable) {
      isRunFailed = true;
      updatedNodes[nodeId] = {
        ...node,
        cleared: false,
        available: false,
      };
    } else {
      // Keep current node available so the player can retry with remaining force
      updatedNodes[nodeId] = {
        ...node,
        cleared: false,
        available: true,
      };
    }
  }

  // Direct progression without blessing choices
  const pendingBlessings: ExpeditionBlessingId[] | undefined = undefined;

  return {
    ...village,
    gold: updatedGold,
    elixir: updatedElixir,
    darkElixir: updatedDark,
    expeditionDust: updatedDust,
    heroEquipmentShards: updatedEquipmentShards,
    expeditionState: {
      ...exp,
      nodes: updatedNodes,
      currentNodeId: nodeId,
      currentFloor: Math.min(exp.floorOrder.length - 1, node.floor + (battleResult.victory ? 1 : 0)),
      expeditionArmy: survivingArmy,
      expeditionSpells: survivingSpells,
      heroKingHpPercent: survivingKingHp,
      heroQueenHpPercent: survivingQueenHp,
      totalDustEarned: exp.totalDustEarned + (battleResult.victory ? earnedDust : 0),
      totalEquipmentShardsEarned:
        (exp.totalEquipmentShardsEarned ?? 0) +
        (battleResult.victory ? earnedEquipmentShards : 0),
      totalFloorsCleared: nextFloorsCleared,
      difficultyMultiplier: nextDifficultyMultiplier,
      completed: isRunCompleted,
      failed: isRunFailed,
      pendingBlessingChoices: pendingBlessings,
      lastBattleResult: battleResult,
    },
  };
}

export function restAtExpeditionCamp(
  village: VillageState,
  nodeId: string,
  action: 'heal' | 'recruit' | 'pass'
): VillageState {
  const exp = village.expeditionState;
  if (!exp) return village;
  if (action !== 'pass' && exp.rations <= 0) return village;

  const node = exp.nodes[nodeId];
  if (!node || node.type !== 'camp' || node.cleared || !node.available) return village;

  let newKingHp = exp.heroKingHpPercent;
  let newQueenHp = exp.heroQueenHpPercent;
  const newArmy = { ...exp.expeditionArmy };
  const newSpells = { ...exp.expeditionSpells };
  let rationsUsed = 0;

  if (action === 'heal') {
    rationsUsed = 1;
    newKingHp = Math.min(100, newKingHp + 45);
    newQueenHp = Math.min(100, newQueenHp + 45);
    newSpells.heal = (newSpells.heal ?? 0) + 1;
  } else if (action === 'recruit') {
    rationsUsed = 1;
    newArmy.barbarian = (newArmy.barbarian ?? 0) + 8;
    newArmy.archer = (newArmy.archer ?? 0) + 6;
    newArmy.giant = (newArmy.giant ?? 0) + 2;
    newSpells.rage = (newSpells.rage ?? 0) + 1;
  } else {
    // Free pass-through rest fallback when rations are 0 or saving rations
    newKingHp = Math.min(100, newKingHp + 15);
    newQueenHp = Math.min(100, newQueenHp + 15);
    newArmy.barbarian = (newArmy.barbarian ?? 0) + 2;
    newArmy.archer = (newArmy.archer ?? 0) + 2;
  }

  const updatedNodes = { ...exp.nodes };
  const sameFloorIds = exp.floorOrder[node.floor] ?? [];
  for (const sid of sameFloorIds) {
    if (updatedNodes[sid]) {
      updatedNodes[sid] = {
        ...updatedNodes[sid],
        cleared: sid === nodeId ? true : updatedNodes[sid].cleared,
        available: false,
      };
    }
  }

  // Unlock connected next nodes
  for (const nextId of node.connectedNextNodeIds) {
    if (updatedNodes[nextId] && !updatedNodes[nextId].cleared) {
      updatedNodes[nextId] = {
        ...updatedNodes[nextId],
        available: true,
      };
    }
  }

  return {
    ...village,
    expeditionState: {
      ...exp,
      rations: Math.max(0, exp.rations - rationsUsed),
      currentNodeId: nodeId,
      nodes: updatedNodes,
      expeditionArmy: newArmy,
      expeditionSpells: newSpells,
      heroKingHpPercent: newKingHp,
      heroQueenHpPercent: newQueenHp,
      totalFloorsCleared: exp.totalFloorsCleared + 1,
      currentFloor: Math.min(exp.floorOrder.length - 1, node.floor + 1),
    },
  };
}

export function communeWithExpeditionAltar(
  village: VillageState,
  nodeId: string
): VillageState {
  const exp = village.expeditionState;
  if (!exp) return village;

  const node = exp.nodes[nodeId];
  if (!node || node.type !== 'altar' || node.cleared || !node.available) return village;

  // Altar grants +20 Dust (+30 with dust_scavenger), +20% hero HP, and 3-choose-1 blessings
  const bonusDust = exp.activeBlessings.includes('dust_scavenger') ? 30 : 20;
  const rolled = rollExpeditionBlessings(exp, 3);
  const pendingBlessings = rolled.length > 0 ? rolled.map((b) => b.id) : undefined;

  const updatedNodes = { ...exp.nodes };
  const sameFloorIds = exp.floorOrder[node.floor] ?? [];
  for (const sid of sameFloorIds) {
    if (updatedNodes[sid]) {
      updatedNodes[sid] = {
        ...updatedNodes[sid],
        cleared: sid === nodeId ? true : updatedNodes[sid].cleared,
        available: false,
      };
    }
  }

  for (const nextId of node.connectedNextNodeIds) {
    if (updatedNodes[nextId] && !updatedNodes[nextId].cleared) {
      updatedNodes[nextId] = {
        ...updatedNodes[nextId],
        available: true,
      };
    }
  }

  return {
    ...village,
    expeditionDust: (village.expeditionDust ?? 0) + bonusDust,
    expeditionState: {
      ...exp,
      currentNodeId: nodeId,
      nodes: updatedNodes,
      heroKingHpPercent: Math.min(100, exp.heroKingHpPercent + 20),
      heroQueenHpPercent: Math.min(100, exp.heroQueenHpPercent + 20),
      totalDustEarned: exp.totalDustEarned + bonusDust,
      totalFloorsCleared: exp.totalFloorsCleared + 1,
      currentFloor: Math.min(exp.floorOrder.length - 1, node.floor + 1),
      pendingBlessingChoices: pendingBlessings,
    },
  };
}

export function abandonExpeditionRun(village: VillageState): VillageState {
  return {
    ...village,
    expeditionState: undefined,
  };
}
