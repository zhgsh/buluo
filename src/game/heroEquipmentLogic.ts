import { GRID_SIZE } from './catalog';
import { sound } from './sound';
import type {
  BattleProjectile,
  BattleState,
  BattleTroop,
  HeroEquipmentDef,
  HeroEquipmentId,
  HeroType,
  VillageHeroEquipment,
  VillageState,
} from './types';
import type { VFXPools } from './battleLogic';

export const DUAL_HERO_SYNERGY_DURATION_SEC = 6.0;
export const DUAL_HERO_SYNERGY_CHARGE_MAX = 100;
export const DUAL_HERO_SYNERGY_TAUNT_RADIUS = 8.5;

export const HERO_EQUIPMENT_CATALOG: Record<HeroEquipmentId, HeroEquipmentDef> = {
  rage_cleaver: {
    id: 'rage_cleaver',
    name: '破阵战斧',
    heroType: 'barbarian_king',
    slot: 'weapon',
    rarity: 'legendary',
    description: '浸染上古龙血的战斧，挥舞时伴随狂暴旋风撕裂敌阵。',
    perkTitle: '狂怒横扫',
    perkDescription: '普通攻击附带 1.5 格扇形顺劈，造成 65% 范围伤害并按伤害的 18% 汲取生命。',
    mechanicTags: ['扇形顺劈', '吸血续航'],
    baseHpBonusPercent: 20,
    baseDpsBonusPercent: 25,
    maxLevel: 5,
    craftCostDust: 60,
    upgradeCostDust: 40,
  },
  earthshaker_hammer: {
    id: 'earthshaker_hammer',
    name: '震地破城锤',
    heroType: 'barbarian_king',
    slot: 'weapon',
    rarity: 'legendary',
    description: '锻造自地脉泰坦石心的重锤，不堆砌蛮力，专精跨墙突袭与瘫痪敌方防线。',
    perkTitle: '震地跃击 · 破城震荡',
    perkDescription: '普攻对城墙造成高额破城伤害，每数次攻击引爆范围震地波并眩晕防御；释放【铁拳出击】时跨墙跃击目标防御塔并震碎沿途城墙。',
    isMechanicFocused: true,
    mechanicStyleLabel: '纯机制传奇',
    mechanicTags: ['跨墙跃击', '破城锤击', '群体眩晕'],
    baseHpBonusPercent: 0,
    baseDpsBonusPercent: 0,
    maxLevel: 5,
    craftCostDust: 65,
    upgradeCostDust: 45,
  },
  titan_bulwark: {
    id: 'titan_bulwark',
    name: '泰坦反伤盾',
    heroType: 'barbarian_king',
    slot: 'armor',
    rarity: 'legendary',
    description: '远古泰坦遗落的精金巨盾，将敌方炮火尽数反震回敬。',
    perkTitle: '荆棘震波',
    perkDescription: '生命提升 45% 且受伤害降低 20%；受击时向攻击源反弹 35% 震波伤害并击退贴身近卫。',
    mechanicTags: ['减伤反伤', '近卫击退'],
    baseHpBonusPercent: 45,
    baseDpsBonusPercent: 10,
    maxLevel: 5,
    craftCostDust: 60,
    upgradeCostDust: 40,
  },
  phoenix_heart_plate: {
    id: 'phoenix_heart_plate',
    name: '不朽战魂甲',
    heroType: 'barbarian_king',
    slot: 'armor',
    rarity: 'legendary',
    description: '封存炽焰战魂的秘银胸甲，舍弃数值护甲，在绝境之中触发涅槃重燃战局。',
    perkTitle: '涅槃战魂 · 嘲讽脉动',
    perkDescription: '每场战斗首次濒死时免死并进入无敌金身，回血爆发烈焰波且强制吸引大范围防御转火；受击积攒战意释放嘲讽脉动。',
    isMechanicFocused: true,
    mechanicStyleLabel: '纯机制传奇',
    mechanicTags: ['濒死涅槃', '无敌金身', '强制嘲讽'],
    baseHpBonusPercent: 0,
    baseDpsBonusPercent: 0,
    maxLevel: 5,
    craftCostDust: 65,
    upgradeCostDust: 45,
  },
  shadow_crossbow: {
    id: 'shadow_crossbow',
    name: '暗影风行弩',
    heroType: 'archer_queen',
    slot: 'weapon',
    rarity: 'legendary',
    description: '采用夜幕玄铁制成的连射劲弩，暗夜潜行中给予致命一击。',
    perkTitle: '幻影破晓',
    perkDescription: '攻速提升 25%；【皇家披风】隐身时间额外延长 2.5 秒，隐身期间全部攻击必定暴击 (2.2倍伤害)！',
    mechanicTags: ['隐身暴击', '攻速迅捷'],
    baseHpBonusPercent: 15,
    baseDpsBonusPercent: 35,
    maxLevel: 5,
    craftCostDust: 60,
    upgradeCostDust: 40,
  },
  ricochet_prism_bow: {
    id: 'ricochet_prism_bow',
    name: '折光棱镜弓',
    heroType: 'archer_queen',
    slot: 'weapon',
    rarity: 'legendary',
    description: '镶嵌星界棱镜的传奇神弓，放弃纯粹面板加成，专注弹射连锁与穿云光束清场。',
    perkTitle: '折光弹射 · 穿云破甲',
    perkDescription: '箭矢命中后向周边目标连续弹射；每数箭射出贯通 11 格的穿云光束，穿透沿途建筑、引爆排雷并短暂瘫痪防御。',
    isMechanicFocused: true,
    mechanicStyleLabel: '纯机制传奇',
    mechanicTags: ['多重弹射', '穿云光束', '排雷瘫痪'],
    baseHpBonusPercent: 0,
    baseDpsBonusPercent: 0,
    maxLevel: 5,
    craftCostDust: 65,
    upgradeCostDust: 45,
  },
  frostbloom_bow: {
    id: 'frostbloom_bow',
    name: '极寒霜华矢',
    heroType: 'archer_queen',
    slot: 'armor',
    rarity: 'epic',
    description: '凝结极地永冻冰霜的寒冰箭袋，让被击中的防御陷入僵滞。',
    perkTitle: '绝对零度',
    perkDescription: '普攻命中附带极寒效果，使目标冰霜停滞 2.0 秒，瓦解高威胁炮台火力。',
    mechanicTags: ['普攻冰冻', '控场减速'],
    baseHpBonusPercent: 25,
    baseDpsBonusPercent: 20,
    maxLevel: 5,
    craftCostDust: 45,
    upgradeCostDust: 30,
  },
  mirror_veil_cloak: {
    id: 'mirror_veil_cloak',
    name: '幻镜分身斗篷',
    heroType: 'archer_queen',
    slot: 'armor',
    rarity: 'legendary',
    description: '由幽影丝绸织就的幻象披风，以高频相位闪避和可继承箭矢特效的幻镜分身主导战局。',
    perkTitle: '幻镜迷踪 · 相位步法',
    perkDescription: '受击时触发相位闪避，减伤隐身并侧移留下诱饵分身；【皇家披风】召唤多名继承武器弹射/极寒特效的幻镜分身协同齐射。',
    isMechanicFocused: true,
    mechanicStyleLabel: '纯机制传奇',
    mechanicTags: ['相位闪避', '幻镜分身', '特效继承'],
    baseHpBonusPercent: 0,
    baseDpsBonusPercent: 0,
    maxLevel: 5,
    craftCostDust: 65,
    upgradeCostDust: 45,
  },
};

export function getHeroEquipmentListByHero(heroType: HeroType): HeroEquipmentDef[] {
  return Object.values(HERO_EQUIPMENT_CATALOG).filter((def) => def.heroType === heroType);
}

export interface EarthshakerMechanicParams {
  slamInterval: number;
  slamRadius: number;
  slamStunSec: number;
  leapStunSec: number;
  leapRadius: number;
  wallMult: number;
}

export interface PhoenixHeartMechanicParams {
  invulnSec: number;
  reviveHealPercent: number;
  tauntRadius: number;
  tauntHitsCadence: number;
}

export interface RicochetPrismMechanicParams {
  ricochetCount: number;
  ricochetRadius: number;
  ricochetDamageRatio: number;
  beamCadence: number;
  beamStunSec: number;
}

export interface MirrorVeilMechanicParams {
  abilityCloneCount: number;
  cloneDurationSec: number;
  cloneDpsRatio: number;
  phaseCooldownSec: number;
  phaseCloakSec: number;
}

export type EquipmentMechanicParams =
  | EarthshakerMechanicParams
  | PhoenixHeartMechanicParams
  | RicochetPrismMechanicParams
  | MirrorVeilMechanicParams;

export function getEquipmentMechanicParams(
  eqId: 'earthshaker_hammer',
  level: number
): EarthshakerMechanicParams;
export function getEquipmentMechanicParams(
  eqId: 'phoenix_heart_plate',
  level: number
): PhoenixHeartMechanicParams;
export function getEquipmentMechanicParams(
  eqId: 'ricochet_prism_bow',
  level: number
): RicochetPrismMechanicParams;
export function getEquipmentMechanicParams(
  eqId: 'mirror_veil_cloak',
  level: number
): MirrorVeilMechanicParams;
export function getEquipmentMechanicParams(
  eqId: HeroEquipmentId,
  level: number
): EquipmentMechanicParams | null;
export function getEquipmentMechanicParams(
  eqId: HeroEquipmentId,
  level: number
): EquipmentMechanicParams | null {
  const lv = Math.max(1, Math.min(5, Math.floor(level || 1)));
  switch (eqId) {
    case 'earthshaker_hammer':
      return {
        slamInterval: lv >= 5 ? 2 : 3,
        slamRadius: Number((2.4 + (lv - 1) * 0.25).toFixed(2)),
        slamStunSec: Number((0.7 + (lv - 1) * 0.2).toFixed(2)),
        leapStunSec: Number((1.8 + (lv - 1) * 0.35).toFixed(2)),
        leapRadius: Number((3.0 + (lv - 1) * 0.25).toFixed(2)),
        wallMult: Number((3.5 + (lv - 1) * 0.5).toFixed(1)),
      };
    case 'phoenix_heart_plate':
      return {
        invulnSec: Number((2.4 + (lv - 1) * 0.45).toFixed(2)),
        reviveHealPercent: 30 + (lv - 1) * 5,
        tauntRadius: Number((6.5 + (lv - 1) * 0.5).toFixed(1)),
        tauntHitsCadence: Math.max(2, 5 - Math.floor(lv / 2)),
      };
    case 'ricochet_prism_bow':
      return {
        ricochetCount: 1 + Math.floor((lv + 1) / 2),
        ricochetRadius: Number((4.2 + (lv - 1) * 0.35).toFixed(2)),
        ricochetDamageRatio: Number((0.55 + (lv - 1) * 0.05).toFixed(2)),
        beamCadence: lv >= 5 ? 3 : 4,
        beamStunSec: Number((0.7 + (lv - 1) * 0.2).toFixed(2)),
      };
    case 'mirror_veil_cloak':
      return {
        abilityCloneCount: 2 + Math.floor(lv / 2),
        cloneDurationSec: Number((10 + (lv - 1) * 1.5).toFixed(1)),
        cloneDpsRatio: Number((0.34 + (lv - 1) * 0.04).toFixed(2)),
        phaseCooldownSec: Number(Math.max(4.0, 7.5 - (lv - 1) * 0.7).toFixed(1)),
        phaseCloakSec: Number((0.8 + (lv - 1) * 0.15).toFixed(2)),
      };
    default:
      return null;
  }
}

export function getEquipmentMechanicSummary(
  eqId: HeroEquipmentId,
  level: number
): { current: string; next?: string } {
  const def = HERO_EQUIPMENT_CATALOG[eqId];
  const lv = Math.max(1, Math.min(def.maxLevel, Math.floor(level || 1)));

  const formatFor = (targetLv: number): string => {
    if (eqId === 'earthshaker_hammer') {
      const p = getEquipmentMechanicParams('earthshaker_hammer', targetLv);
      return `每${p.slamInterval}击震地(${p.slamRadius}格/晕${p.slamStunSec}s) · 跃击晕${p.leapStunSec}s · 破墙${p.wallMult}×`;
    }
    if (eqId === 'phoenix_heart_plate') {
      const p = getEquipmentMechanicParams('phoenix_heart_plate', targetLv);
      return `濒死无敌${p.invulnSec}s · 回血${p.reviveHealPercent}% · 嘲讽${p.tauntRadius}格 · 每${p.tauntHitsCadence}击嘲讽`;
    }
    if (eqId === 'ricochet_prism_bow') {
      const p = getEquipmentMechanicParams('ricochet_prism_bow', targetLv);
      return `弹射${p.ricochetCount}次(${Math.round(p.ricochetDamageRatio * 100)}%) · 每${p.beamCadence}箭穿云光束(晕${p.beamStunSec}s)`;
    }
    if (eqId === 'mirror_veil_cloak') {
      const p = getEquipmentMechanicParams('mirror_veil_cloak', targetLv);
      return `大招唤${p.abilityCloneCount}幻镜(${p.cloneDurationSec}s) · 相位闪避CD ${p.phaseCooldownSec}s / 隐身${p.phaseCloakSec}s`;
    }
    const scale = 1 + (targetLv - 1) * 0.15;
    return `HP +${Math.round(def.baseHpBonusPercent * scale)}% · 伤害 +${Math.round(def.baseDpsBonusPercent * scale)}%`;
  };

  return {
    current: formatFor(lv),
    next: lv < def.maxLevel ? formatFor(lv + 1) : undefined,
  };
}

export function getEquipmentDef(id: HeroEquipmentId): HeroEquipmentDef {
  return HERO_EQUIPMENT_CATALOG[id];
}

export function getHeroEquipmentState(village: VillageState): VillageHeroEquipment {
  return (
    village.heroEquipment ?? {
      unlockedEquipment: {},
      equippedKing: {},
      equippedQueen: {},
    }
  );
}

export const EQUIPMENT_SHARD_DUST_VALUE = 20;

export function canUnlockOrUpgradeWithShards(
  village: VillageState,
  eqId: HeroEquipmentId
): { can: boolean; reason?: string; shardsCost: number; dustCost: number; totalDustValue: number } {
  const def = HERO_EQUIPMENT_CATALOG[eqId];
  if (!def) {
    return { can: false, reason: '未知的神装', shardsCost: 0, dustCost: 0, totalDustValue: 0 };
  }

  const currentLevel = village.heroEquipment?.unlockedEquipment?.[eqId]?.level ?? 0;
  if (currentLevel >= def.maxLevel) {
    return {
      can: false,
      reason: '神装已达最高强化等级',
      shardsCost: 0,
      dustCost: 0,
      totalDustValue: 0,
    };
  }

  const totalCost = currentLevel === 0 ? def.craftCostDust : def.upgradeCostDust * currentLevel;
  const currentShards = village.heroEquipmentShards ?? 0;
  const currentDust = village.expeditionDust ?? 0;

  if (currentShards <= 0) {
    return {
      can: false,
      reason: '暂无特殊神装碎片，通关第 6 层地牢首领即可掉落',
      shardsCost: Math.ceil(totalCost / EQUIPMENT_SHARD_DUST_VALUE),
      dustCost: 0,
      totalDustValue: totalCost,
    };
  }

  const maxShardsForCost = Math.ceil(totalCost / EQUIPMENT_SHARD_DUST_VALUE);
  const shardsCost = Math.min(currentShards, maxShardsForCost);
  const dustCost = Math.max(0, totalCost - shardsCost * EQUIPMENT_SHARD_DUST_VALUE);

  if (currentDust < dustCost) {
    return {
      can: false,
      reason: `碎片抵扣后仍需 ${dustCost} 星尘（当前 ${currentDust}）`,
      shardsCost,
      dustCost,
      totalDustValue: totalCost,
    };
  }

  return { can: true, shardsCost, dustCost, totalDustValue: totalCost };
}

export function unlockOrUpgradeWithShards(
  village: VillageState,
  eqId: HeroEquipmentId
): VillageState {
  const check = canUnlockOrUpgradeWithShards(village, eqId);
  if (!check.can) return village;

  const currentLevel = village.heroEquipment?.unlockedEquipment?.[eqId]?.level ?? 0;
  const newLevel = currentLevel + 1;
  const newShards = Math.max(0, (village.heroEquipmentShards ?? 0) - check.shardsCost);
  const newDust = Math.max(0, (village.expeditionDust ?? 0) - check.dustCost);

  const prevEq = getHeroEquipmentState(village);
  const updatedUnlocked = {
    ...prevEq.unlockedEquipment,
    [eqId]: { level: newLevel },
  };

  const def = HERO_EQUIPMENT_CATALOG[eqId];
  const equippedKing = { ...(prevEq.equippedKing ?? {}) };
  const equippedQueen = { ...(prevEq.equippedQueen ?? {}) };

  if (currentLevel === 0) {
    if (def.heroType === 'barbarian_king') {
      if (def.slot === 'weapon' && !equippedKing.weapon) equippedKing.weapon = eqId;
      if (def.slot === 'armor' && !equippedKing.armor) equippedKing.armor = eqId;
    } else {
      if (def.slot === 'weapon' && !equippedQueen.weapon) equippedQueen.weapon = eqId;
      if (def.slot === 'armor' && !equippedQueen.armor) equippedQueen.armor = eqId;
    }
  }

  return {
    ...village,
    heroEquipmentShards: newShards,
    expeditionDust: newDust,
    heroEquipment: {
      ...prevEq,
      unlockedEquipment: updatedUnlocked,
      equippedKing,
      equippedQueen,
    },
  };
}

export function canUnlockOrUpgradeEquipment(
  village: VillageState,
  eqId: HeroEquipmentId
): { can: boolean; reason?: string; cost: number } {
  const def = HERO_EQUIPMENT_CATALOG[eqId];
  if (!def) return { can: false, reason: '未知的神装', cost: 0 };

  const currentLevel = village.heroEquipment?.unlockedEquipment?.[eqId]?.level ?? 0;
  if (currentLevel >= def.maxLevel) {
    return { can: false, reason: '神装已达最高强化等级', cost: 0 };
  }

  const cost = currentLevel === 0 ? def.craftCostDust : def.upgradeCostDust * currentLevel;
  const currentDust = village.expeditionDust ?? 0;

  if (currentDust < cost) {
    return {
      can: false,
      reason: `遗迹星尘不足（需要 ${cost}，当前拥有 ${currentDust}）`,
      cost,
    };
  }

  return { can: true, cost };
}

export function unlockOrUpgradeEquipment(
  village: VillageState,
  eqId: HeroEquipmentId
): VillageState {
  const check = canUnlockOrUpgradeEquipment(village, eqId);
  if (!check.can) return village;

  const currentLevel = village.heroEquipment?.unlockedEquipment?.[eqId]?.level ?? 0;
  const newLevel = currentLevel + 1;
  const newDust = (village.expeditionDust ?? 0) - check.cost;

  const prevEq = getHeroEquipmentState(village);
  const updatedUnlocked = {
    ...prevEq.unlockedEquipment,
    [eqId]: { level: newLevel },
  };

  const def = HERO_EQUIPMENT_CATALOG[eqId];
  let equippedKing = { ...(prevEq.equippedKing ?? {}) };
  let equippedQueen = { ...(prevEq.equippedQueen ?? {}) };

  // Auto-equip if slot is empty
  if (currentLevel === 0) {
    if (def.heroType === 'barbarian_king') {
      if (def.slot === 'weapon' && !equippedKing.weapon) equippedKing.weapon = eqId;
      if (def.slot === 'armor' && !equippedKing.armor) equippedKing.armor = eqId;
    } else {
      if (def.slot === 'weapon' && !equippedQueen.weapon) equippedQueen.weapon = eqId;
      if (def.slot === 'armor' && !equippedQueen.armor) equippedQueen.armor = eqId;
    }
  }

  return {
    ...village,
    expeditionDust: newDust,
    heroEquipment: {
      ...prevEq,
      unlockedEquipment: updatedUnlocked,
      equippedKing,
      equippedQueen,
    },
  };
}

export function equipHeroItem(
  village: VillageState,
  heroType: HeroType,
  eqId: HeroEquipmentId
): VillageState {
  const def = HERO_EQUIPMENT_CATALOG[eqId];
  if (!def || def.heroType !== heroType) return village;

  const unlocked = village.heroEquipment?.unlockedEquipment?.[eqId];
  if (!unlocked || unlocked.level <= 0) return village;

  const prevEq = getHeroEquipmentState(village);

  if (heroType === 'barbarian_king') {
    const updatedKing = { ...prevEq.equippedKing };
    if (def.slot === 'weapon') updatedKing.weapon = eqId;
    else updatedKing.armor = eqId;
    return {
      ...village,
      heroEquipment: {
        ...prevEq,
        equippedKing: updatedKing,
      },
    };
  } else {
    const updatedQueen = { ...prevEq.equippedQueen };
    if (def.slot === 'weapon') updatedQueen.weapon = eqId;
    else updatedQueen.armor = eqId;
    return {
      ...village,
      heroEquipment: {
        ...prevEq,
        equippedQueen: updatedQueen,
      },
    };
  }
}

export function unequipHeroItem(
  village: VillageState,
  heroType: HeroType,
  slot: 'weapon' | 'armor'
): VillageState {
  const prevEq = getHeroEquipmentState(village);
  if (heroType === 'barbarian_king') {
    const updatedKing = { ...prevEq.equippedKing };
    delete updatedKing[slot];
    return {
      ...village,
      heroEquipment: {
        ...prevEq,
        equippedKing: updatedKing,
      },
    };
  } else {
    const updatedQueen = { ...prevEq.equippedQueen };
    delete updatedQueen[slot];
    return {
      ...village,
      heroEquipment: {
        ...prevEq,
        equippedQueen: updatedQueen,
      },
    };
  }
}

export function getHeroEquipmentPassives(
  equipmentState?: VillageHeroEquipment,
  heroType?: HeroType
) {
  if (!equipmentState || !heroType) {
    return {
      hpMult: 1.0,
      dpsMult: 1.0,
      damageReduction: 0,
      hasRageCleaver: false,
      hasTitanBulwark: false,
      hasEarthshakerHammer: false,
      hasPhoenixHeart: false,
      hasShadowCrossbow: false,
      hasFrostbloom: false,
      hasRicochetPrism: false,
      hasMirrorVeil: false,
      cleaverLevel: 1,
      bulwarkLevel: 1,
      earthshakerLevel: 1,
      phoenixHeartLevel: 1,
      crossbowLevel: 1,
      frostbloomLevel: 1,
      ricochetPrismLevel: 1,
      mirrorVeilLevel: 1,
    };
  }

  const equipped =
    heroType === 'barbarian_king' ? equipmentState.equippedKing : equipmentState.equippedQueen;
  let hpBonus = 0;
  let dpsBonus = 0;
  let damageReduction = 0;
  let hasRageCleaver = false;
  let hasTitanBulwark = false;
  let hasEarthshakerHammer = false;
  let hasPhoenixHeart = false;
  let hasShadowCrossbow = false;
  let hasFrostbloom = false;
  let hasRicochetPrism = false;
  let hasMirrorVeil = false;
  let cleaverLevel = 1;
  let bulwarkLevel = 1;
  let earthshakerLevel = 1;
  let phoenixHeartLevel = 1;
  let crossbowLevel = 1;
  let frostbloomLevel = 1;
  let ricochetPrismLevel = 1;
  let mirrorVeilLevel = 1;

  const weaponId = equipped?.weapon;
  const armorId = equipped?.armor;

  if (weaponId) {
    const def = HERO_EQUIPMENT_CATALOG[weaponId];
    const lv = equipmentState.unlockedEquipment[weaponId]?.level ?? 1;
    if (def) {
      hpBonus += def.baseHpBonusPercent * (1 + (lv - 1) * 0.15);
      dpsBonus += def.baseDpsBonusPercent * (1 + (lv - 1) * 0.15);
      if (weaponId === 'rage_cleaver') {
        hasRageCleaver = true;
        cleaverLevel = lv;
      } else if (weaponId === 'earthshaker_hammer') {
        hasEarthshakerHammer = true;
        earthshakerLevel = lv;
      } else if (weaponId === 'shadow_crossbow') {
        hasShadowCrossbow = true;
        crossbowLevel = lv;
      } else if (weaponId === 'ricochet_prism_bow') {
        hasRicochetPrism = true;
        ricochetPrismLevel = lv;
      }
    }
  }

  if (armorId) {
    const def = HERO_EQUIPMENT_CATALOG[armorId];
    const lv = equipmentState.unlockedEquipment[armorId]?.level ?? 1;
    if (def) {
      hpBonus += def.baseHpBonusPercent * (1 + (lv - 1) * 0.15);
      dpsBonus += def.baseDpsBonusPercent * (1 + (lv - 1) * 0.15);
      if (armorId === 'titan_bulwark') {
        hasTitanBulwark = true;
        bulwarkLevel = lv;
        damageReduction += 0.2;
      } else if (armorId === 'phoenix_heart_plate') {
        hasPhoenixHeart = true;
        phoenixHeartLevel = lv;
      } else if (armorId === 'frostbloom_bow') {
        hasFrostbloom = true;
        frostbloomLevel = lv;
      } else if (armorId === 'mirror_veil_cloak') {
        hasMirrorVeil = true;
        mirrorVeilLevel = lv;
      }
    }
  }

  return {
    hpMult: 1.0 + hpBonus / 100,
    dpsMult: 1.0 + dpsBonus / 100,
    damageReduction: Math.min(0.5, damageReduction),
    hasRageCleaver,
    hasTitanBulwark,
    hasEarthshakerHammer,
    hasPhoenixHeart,
    hasShadowCrossbow,
    hasFrostbloom,
    hasRicochetPrism,
    hasMirrorVeil,
    cleaverLevel,
    bulwarkLevel,
    earthshakerLevel,
    phoenixHeartLevel,
    crossbowLevel,
    frostbloomLevel,
    ricochetPrismLevel,
    mirrorVeilLevel,
  };
}

// ---------------------------------------------------------------------------
// Dual Hero Synergy Combo Logic
// ---------------------------------------------------------------------------

export function canActivateDualHeroSynergy(
  battle: BattleState,
  fromReplay = false
): {
  canActivate: boolean;
  reason?: string;
  king?: BattleTroop;
  queen?: BattleTroop;
} {
  if (battle.phase !== 'fighting') {
    return { canActivate: false, reason: '仅在交战阶段可激活合体大招' };
  }

  const charge = battle.dualHeroSynergyCharge ?? 0;
  if (!fromReplay && charge < DUAL_HERO_SYNERGY_CHARGE_MAX) {
    return {
      canActivate: false,
      reason: `合体能量蓄力中 (${Math.floor(charge)}/${DUAL_HERO_SYNERGY_CHARGE_MAX}%)`,
    };
  }

  const king = battle.troops.find(
    (t) => t.isHero && t.heroKind === 'barbarian_king' && !t.defendingTeam && !t.dead
  );
  const queen = battle.troops.find(
    (t) => t.isHero && t.heroKind === 'archer_queen' && !t.defendingTeam && !t.dead
  );

  if (!king || !queen) {
    return {
      canActivate: false,
      reason: '需要野蛮人之王与弓箭女皇同时存活在场！',
      king,
      queen,
    };
  }

  return { canActivate: true, king, queen };
}

export const DUAL_HERO_SYNERGY_VFX_DURATION_SEC = 2.4;
export const DUAL_HERO_TIME_DILATION_SEC = 1.05;
export const DUAL_HERO_TIME_DILATION_MIN_SCALE = 0.22;

export function spawnDualSynergyScreenWave(
  pools: VFXPools,
  stage: 1 | 2 | 3 | 4
): void {
  if (!pools.screenParticles || pools.screenParticles.length === 0) return;
  const list = pools.screenParticles;
  const pushScreenParticle = (
    kind: 'streak' | 'shard' | 'ember' | 'spark',
    nx: number,
    ny: number,
    vx: number,
    vy: number,
    size: number,
    length: number,
    angle: number,
    spin: number,
    color: string,
    maxLife: number,
    alpha = 0.95
  ) => {
    const sp = list[pools.screenParticleCursor % list.length];
    pools.screenParticleCursor = (pools.screenParticleCursor + 1) % list.length;
    sp.active = true;
    sp.kind = kind;
    sp.nx = nx;
    sp.ny = ny;
    sp.vx = vx;
    sp.vy = vy;
    sp.size = size;
    sp.length = length;
    sp.angle = angle;
    sp.spin = spin;
    sp.color = color;
    sp.life = 0;
    sp.maxLife = maxLife;
    sp.alpha = alpha;
  };

  if (stage === 1) {
    // Stage 1: Full-screen radial golden/violet speed streaks & prism shards from screen center
    const streakColors = ['#fef08a', '#fbbf24', '#c084fc', '#e879f9', '#ffffff'];
    for (let i = 0; i < 44; i++) {
      const angle = (i / 44) * Math.PI * 2 + (i % 3) * 0.04;
      const spd = 0.85 + (i % 5) * 0.22;
      const r0 = 0.04 + (i % 4) * 0.025;
      pushScreenParticle(
        'streak',
        0.5 + Math.cos(angle) * r0,
        0.5 + Math.sin(angle) * r0,
        Math.cos(angle) * spd,
        Math.sin(angle) * spd,
        2.4 + (i % 3) * 0.8,
        42 + (i % 4) * 22,
        angle,
        0,
        streakColors[i % streakColors.length],
        0.52 + (i % 4) * 0.08,
        0.95
      );
    }
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2 + 0.12;
      const spd = 0.35 + (i % 4) * 0.14;
      pushScreenParticle(
        'shard',
        0.5 + Math.cos(angle) * 0.08,
        0.5 + Math.sin(angle) * 0.08,
        Math.cos(angle) * spd,
        Math.sin(angle) * spd,
        7 + (i % 4) * 2.5,
        0,
        angle,
        (i % 2 === 0 ? 1 : -1) * (3.5 + (i % 3)),
        i % 2 === 0 ? '#fde047' : '#d8b4fe',
        0.85 + (i % 3) * 0.15,
        0.92
      );
    }
  } else if (stage === 2) {
    // Stage 2: Rising golden embers & crisscrossing sparks across the full viewport
    for (let i = 0; i < 28; i++) {
      const nx = ((i * 0.6180339) % 1);
      const ny = 0.65 + (i % 5) * 0.08;
      pushScreenParticle(
        'ember',
        nx,
        ny,
        ((i % 2 === 0 ? 1 : -1) * (0.04 + (i % 3) * 0.03)),
        -(0.32 + (i % 4) * 0.11),
        3.5 + (i % 4) * 1.4,
        0,
        0,
        0,
        i % 3 === 0 ? '#c084fc' : i % 3 === 1 ? '#fbbf24' : '#fef08a',
        0.95 + (i % 4) * 0.18,
        0.88
      );
    }
    for (let i = 0; i < 16; i++) {
      const fromLeft = i % 2 === 0;
      const nx = fromLeft ? 0.02 + (i % 3) * 0.05 : 0.98 - (i % 3) * 0.05;
      const ny = 0.15 + ((i * 0.37) % 0.7);
      const angle = fromLeft ? -0.18 : Math.PI + 0.18;
      pushScreenParticle(
        'spark',
        nx,
        ny,
        Math.cos(angle) * 0.72,
        Math.sin(angle) * 0.72,
        5.5 + (i % 3) * 1.8,
        0,
        angle,
        4.2,
        i % 2 === 0 ? '#fde047' : '#e879f9',
        0.58 + (i % 3) * 0.12,
        0.95
      );
    }
  } else if (stage === 3) {
    // Stage 3: Celestial Arrow Tempest diagonal sky-lances across whole screen
    for (let i = 0; i < 30; i++) {
      const nx = ((i * 0.381966) % 1.1) - 0.05;
      const ny = -0.04 - (i % 4) * 0.04;
      const angle = Math.PI * 0.38 + (i % 3) * 0.04;
      const spd = 1.05 + (i % 4) * 0.18;
      pushScreenParticle(
        'streak',
        nx,
        ny,
        Math.cos(angle) * spd,
        Math.sin(angle) * spd,
        2.5 + (i % 2),
        52 + (i % 3) * 20,
        angle,
        0,
        i % 2 === 0 ? '#e879f9' : '#fef08a',
        0.62 + (i % 3) * 0.1,
        0.92
      );
    }
    for (let i = 0; i < 14; i++) {
      const nx = (i + 0.5) / 14;
      const ny = 0.25 + ((i * 0.29) % 0.55);
      pushScreenParticle(
        'shard',
        nx,
        ny,
        ((i % 2 === 0 ? 0.08 : -0.08)),
        -0.18 - (i % 3) * 0.06,
        6.5 + (i % 3) * 2,
        0,
        i * 0.7,
        3.2,
        i % 2 === 0 ? '#f472b6' : '#fbbf24',
        0.85,
        0.85
      );
    }
  } else {
    // Stage 4: Lingering royal stardust embers as time smoothly returns to 1.0x
    for (let i = 0; i < 24; i++) {
      const nx = ((i * 0.754877) % 1);
      const ny = 0.3 + ((i * 0.43) % 0.65);
      pushScreenParticle(
        'ember',
        nx,
        ny,
        Math.cos(i) * 0.08,
        -(0.2 + (i % 4) * 0.07),
        3 + (i % 3) * 1.4,
        0,
        0,
        2.5,
        i % 2 === 0 ? '#fde047' : '#d8b4fe',
        0.95 + (i % 3) * 0.2,
        0.78
      );
    }
  }
}

export function activateDualHeroSynergy(
  battle: BattleState,
  pools?: VFXPools,
  fromReplay = false
): { activated: boolean; reason?: string } {
  const check = canActivateDualHeroSynergy(battle, fromReplay);
  if (!check.canActivate || !check.king || !check.queen) {
    return { activated: false, reason: check.reason };
  }

  const king = check.king;
  const queen = check.queen;

  const midX = (king.x + queen.x) / 2;
  const midY = (king.y + queen.y) / 2;

  // Reset charge and activate timer + brief time-dilation + full-screen VFX sequence
  battle.dualHeroSynergyCharge = 0;
  battle.dualHeroSynergyActiveTimer = DUAL_HERO_SYNERGY_DURATION_SEC;
  battle.dualHeroSynergyUsedCount = (battle.dualHeroSynergyUsedCount ?? 0) + 1;
  battle.hitstopTimer = Math.max(battle.hitstopTimer, 0.085);
  battle.timeDilationTimer = DUAL_HERO_TIME_DILATION_SEC;
  battle.timeDilationTotalSec = DUAL_HERO_TIME_DILATION_SEC;
  battle.synergyVfxTimer = DUAL_HERO_SYNERGY_VFX_DURATION_SEC;
  battle.synergyVfxTotalSec = DUAL_HERO_SYNERGY_VFX_DURATION_SEC;
  battle.synergyVfxStageTriggered = 1;
  battle.synergyVfxAnchor = {
    x: midX,
    y: midY,
    kingX: king.x,
    kingY: king.y,
    queenX: queen.x,
    queenY: queen.y,
  };
  battle.cameraTrauma = Math.min(1.0, battle.cameraTrauma + 0.72);

  // 1. King taunt + shield buff
  const kingShieldAmount = Math.round(king.maxHp * 0.65);
  king.shieldHp = (king.shieldHp ?? 0) + kingShieldAmount;
  king.rageTimer = Math.max(king.rageTimer, DUAL_HERO_SYNERGY_DURATION_SEC);
  king.healTimer = 1.5;

  // Taunt nearby enemy defenses onto King
  for (const b of battle.buildings) {
    if (!b.destroyed) {
      const dx = b.gx + b.size / 2 - king.x;
      const dy = b.gy + b.size / 2 - king.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= DUAL_HERO_SYNERGY_TAUNT_RADIUS) {
        b.windupTargetId = king.id;
        b.tauntedTargetId = king.id;
        b.tauntedTimer = DUAL_HERO_SYNERGY_DURATION_SEC;
        b.hitFlashTimer = 0.4;
      }
    }
  }

  // 2. Queen Celestial Arrow Tempest: launch 6 seeking radiant arrows
  const activeBuildings = battle.buildings.filter((b) => !b.destroyed);
  const targetCount = Math.min(6, activeBuildings.length);

  // Sort targets by defensive threat (highest maxHp or defense first)
  const prioritizedBuildings = [...activeBuildings].sort((a, b) => b.maxHp - a.maxHp);

  for (let i = 0; i < targetCount; i++) {
    const targetB = prioritizedBuildings[i % prioritizedBuildings.length];
    const seq = battle.nextEntitySeq++;
    const proj: BattleProjectile = {
      id: `synergy_arrow_${seq}`,
      kind: 'queen_arrow',
      startX: queen.x,
      startY: queen.y,
      x: queen.x,
      y: queen.y,
      targetX: targetB.gx + targetB.size / 2,
      targetY: targetB.gy + targetB.size / 2,
      targetEntityId: targetB.id,
      targetIsTroop: false,
      progress: 0,
      duration: 0.5 + i * 0.12,
      arcHeight: 2.2 + (i % 3) * 0.4,
      damage: Math.round(180 + (battle.heroQueenLevel ?? 1) * 35),
      splashRadius: 1.8,
      hitsAir: false,
      hitsGround: true,
    };
    battle.projectiles.push(proj);
  }

  // Spawn world-space & full-screen visual effects
  if (pools) {
    // Golden & Royal purple world particles at midpoint + around both heroes
    for (let i = 0; i < 48; i++) {
      const p = pools.particles[pools.particleCursor];
      pools.particleCursor = (pools.particleCursor + 1) % pools.particles.length;
      const origin = i % 3 === 0 ? king : i % 3 === 1 ? queen : { x: midX, y: midY };
      p.active = true;
      p.x = origin.x + Math.cos(i) * 0.4;
      p.y = origin.y + Math.sin(i) * 0.4;
      p.z = 0.6 + (i % 4) * 0.25;
      const angle = (i / 48) * Math.PI * 2;
      const spd = 4.2 + (i % 5) * 0.9;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd;
      p.vz = 2.4 + (i % 4) * 0.8;
      p.color = i % 2 === 0 ? '#fbbf24' : '#c084fc';
      p.size = 5.5;
      p.life = 0;
      p.maxLife = 1.15;
      p.gravity = 7.5;
    }

    spawnDualSynergyScreenWave(pools, 1);

    const t = pools.texts[pools.textCursor];
    pools.textCursor = (pools.textCursor + 1) % pools.texts.length;
    t.active = true;
    t.x = midX;
    t.y = midY;
    t.vy = -18;
    t.anchorPx = 64;
    t.risePx = 0;
    t.riseSpeedPx = 42;
    t.jitterX = 0;
    t.scale = 1.5;
    t.kind = 'damage_troop';
    t.text = '⚔️ 王权风暴 · 审判誓约！ ⚔️';
    t.color = '#fef08a';
    t.life = 0;
    t.maxLife = 1.4;
  }

  // Record deterministic replay event
  battle.replayEvents.push({
    seq: battle.replayEvents.length + 1,
    timeSec: Number(battle.elapsedSec.toFixed(4)),
    kind: 'dual_synergy',
    type: 'dual_synergy',
    gx: Number(king.x.toFixed(4)),
    gy: Number(king.y.toFixed(4)),
  });

  sound.playSynergyStorm();
  return { activated: true };
}
