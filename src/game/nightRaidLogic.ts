import {
  BUILDING_CATALOG,
  GRID_SIZE,
  TROOP_CATALOG,
  getTroopLevelStats,
  isHiddenDefenseType,
  isTrapBuildingType,
} from './catalog';
import {
  dist2D,
  distanceToBuildingEdge,
} from './isoMath';
import {
  findBlockingWallAlongRay,
  isDecorationBuilding,
  isDefenseBuilding,
  isResourceBuilding,
  spawnDamageNumber,
  spawnFloatingText,
  spawnParticles,
  type VFXPools,
} from './battleLogic';
import { sound } from './sound';
import type {
  BattleBuilding,
  BattleResult,
  BattleState,
  BattleTroop,
  EliteGoblinKind,
  NightRaidConfig,
  NightRaidPendingSpawn,
  NightRaidSpawnEdge,
  NightRaidStage,
  NightRaidWaveDef,
  NightRaidWaveGroup,
  TroopType,
  VillageState,
} from './types';

export const NIGHT_RAID_STAGES: NightRaidStage[] = [
  {
    id: 1,
    name: '迷雾斥候',
    subtitle: '初探村庄外围的哥布林小分队',
    recommendedTH: 1,
    rewardGems: 40,
    rewardGold: 6000,
    rewardElixir: 6000,
    waves: [
      {
        waveNumber: 1,
        title: '第 1 波：先头斥候',
        description: '少量哥布林试探性冲锋',
        groups: [
          { type: 'goblin', count: 6, level: 1, spawnEdge: 'west', delaySec: 0.5 },
        ],
      },
      {
        waveNumber: 2,
        title: '第 2 波：野蛮突击',
        description: '野蛮人与远程弓手协同进犯',
        groups: [
          { type: 'barbarian', count: 6, level: 1, spawnEdge: 'east', delaySec: 0.5 },
          { type: 'archer', count: 4, level: 1, spawnEdge: 'east', delaySec: 2.0 },
        ],
      },
      {
        waveNumber: 3,
        title: '第 3 波：重装试探',
        description: '重装巨人掩护哥布林突袭',
        groups: [
          { type: 'giant', count: 2, level: 1, spawnEdge: 'north', delaySec: 0.5 },
          { type: 'goblin', count: 8, level: 1, spawnEdge: 'south', delaySec: 2.5 },
        ],
      },
    ],
  },
  {
    id: 2,
    name: '毒沼突袭',
    subtitle: '沼泽深处集结的夜袭先锋军',
    recommendedTH: 2,
    rewardGems: 70,
    rewardGold: 16000,
    rewardElixir: 16000,
    waves: [
      {
        waveNumber: 1,
        title: '第 1 波：双向夹击',
        description: '南北两侧同时突袭',
        groups: [
          { type: 'goblin', count: 8, level: 1, spawnEdge: 'north', delaySec: 0.5 },
          { type: 'barbarian', count: 6, level: 1, spawnEdge: 'south', delaySec: 1.0 },
        ],
      },
      {
        waveNumber: 2,
        title: '第 2 波：爆破先锋',
        description: '炸弹人企图破开城墙阻碍',
        groups: [
          { type: 'wall_breaker', count: 3, level: 1, spawnEdge: 'west', delaySec: 0.5 },
          { type: 'giant', count: 3, level: 1, spawnEdge: 'west', delaySec: 1.8 },
        ],
      },
      {
        waveNumber: 3,
        title: '第 3 波：暗夜箭雨',
        description: '弓箭手群在远处射击防御设施',
        groups: [
          { type: 'archer', count: 10, level: 1, spawnEdge: 'east', delaySec: 0.5 },
          { type: 'goblin', count: 8, level: 2, spawnEdge: 'north', delaySec: 2.0 },
        ],
      },
      {
        waveNumber: 4,
        title: '第 4 波：四方总攻',
        description: '全方位协同冲击大本营',
        groups: [
          { type: 'giant', count: 4, level: 1, spawnEdge: 'all', delaySec: 0.5 },
          { type: 'barbarian', count: 10, level: 2, spawnEdge: 'all', delaySec: 2.0 },
          { type: 'goblin', count: 12, level: 2, spawnEdge: 'all', delaySec: 3.5 },
        ],
      },
    ],
  },
  {
    id: 3,
    name: '爆破夜火',
    subtitle: '精通爆破与攻坚的暗夜部队',
    recommendedTH: 3,
    rewardGems: 100,
    rewardGold: 38000,
    rewardElixir: 38000,
    waves: [
      {
        waveNumber: 1,
        title: '第 1 波：疾风掠夺',
        description: '大量高速哥布林直奔资源库',
        groups: [
          { type: 'goblin', count: 14, level: 2, spawnEdge: 'west', delaySec: 0.5 },
          { type: 'archer', count: 6, level: 2, spawnEdge: 'west', delaySec: 2.0 },
        ],
      },
      {
        waveNumber: 2,
        title: '第 2 波：重锤破阵',
        description: '炸弹人撕裂防线，巨人压上',
        groups: [
          { type: 'wall_breaker', count: 5, level: 2, spawnEdge: 'south', delaySec: 0.5 },
          { type: 'giant', count: 4, level: 2, spawnEdge: 'south', delaySec: 1.5 },
        ],
      },
      {
        waveNumber: 3,
        title: '第 3 波：空袭试探',
        description: '气球兵从北方升空投弹',
        groups: [
          { type: 'balloon', count: 2, level: 1, spawnEdge: 'north', delaySec: 0.5 },
          { type: 'barbarian', count: 10, level: 2, spawnEdge: 'north', delaySec: 2.0 },
        ],
      },
      {
        waveNumber: 4,
        title: '第 4 波：钢铁盾墙',
        description: '多名巨人配合精英弓箭手',
        groups: [
          { type: 'giant', count: 5, level: 2, spawnEdge: 'east', delaySec: 0.5 },
          { type: 'archer', count: 12, level: 2, spawnEdge: 'east', delaySec: 2.0 },
        ],
      },
      {
        waveNumber: 5,
        title: '第 5 波：烈火攻坚【精英掷弹手 & 狂暴突击】',
        description: '高波次精英哥布林现身！狂暴哥布林极速突防，掷弹手投掷爆破弹！',
        groups: [
          { type: 'wall_breaker', count: 6, level: 2, spawnEdge: 'all', delaySec: 0.5 },
          { type: 'giant', count: 4, level: 2, spawnEdge: 'all', delaySec: 1.2 },
          { type: 'goblin', count: 12, level: 2, spawnEdge: 'all', delaySec: 1.6, eliteKind: 'berserker' },
          { type: 'goblin', count: 5, level: 2, spawnEdge: 'south', delaySec: 2.6, eliteKind: 'grenadier' },
        ],
      },
    ],
  },
  {
    id: 4,
    name: '飞艇围城',
    subtitle: '海陆空全方位协同的哥布林精锐营',
    recommendedTH: 4,
    rewardGems: 150,
    rewardGold: 75000,
    rewardElixir: 75000,
    waves: [
      {
        waveNumber: 1,
        title: '第 1 波：空中侦察',
        description: '飞艇编队试探防空火力',
        groups: [
          { type: 'balloon', count: 3, level: 2, spawnEdge: 'north', delaySec: 0.5 },
          { type: 'archer', count: 8, level: 2, spawnEdge: 'south', delaySec: 1.5 },
        ],
      },
      {
        waveNumber: 2,
        title: '第 2 波：铁甲奔涌',
        description: '高等级巨人带领破墙队',
        groups: [
          { type: 'wall_breaker', count: 6, level: 2, spawnEdge: 'west', delaySec: 0.5 },
          { type: 'giant', count: 5, level: 2, spawnEdge: 'west', delaySec: 1.5 },
        ],
      },
      {
        waveNumber: 3,
        title: '第 3 波：四散奇袭',
        description: '哥布林盗贼团全境穿插',
        groups: [
          { type: 'goblin', count: 20, level: 3, spawnEdge: 'all', delaySec: 0.5 },
        ],
      },
      {
        waveNumber: 4,
        title: '第 4 波：空地重击',
        description: '气球兵与巨人同时突击核心',
        groups: [
          { type: 'balloon', count: 4, level: 2, spawnEdge: 'east', delaySec: 0.5 },
          { type: 'giant', count: 4, level: 2, spawnEdge: 'west', delaySec: 1.5 },
        ],
      },
      {
        waveNumber: 5,
        title: '第 5 波：暗夜精英风暴【掷弹手集群 & 狂暴奔涌】',
        description: '高波次精英掷弹手远程轰击防线，狂暴哥布林疾速冲阵！',
        groups: [
          { type: 'archer', count: 14, level: 3, spawnEdge: 'south', delaySec: 0.5 },
          { type: 'goblin', count: 14, level: 3, spawnEdge: 'all', delaySec: 1.2, eliteKind: 'berserker' },
          { type: 'giant', count: 4, level: 3, spawnEdge: 'south', delaySec: 2.0 },
          { type: 'goblin', count: 6, level: 3, spawnEdge: 'north', delaySec: 2.8, eliteKind: 'grenadier' },
        ],
      },
      {
        waveNumber: 6,
        title: '第 6 波：决战围城',
        description: '精锐气球与全军压境',
        groups: [
          { type: 'balloon', count: 5, level: 2, spawnEdge: 'all', delaySec: 0.5 },
          { type: 'giant', count: 6, level: 3, spawnEdge: 'all', delaySec: 1.5 },
          { type: 'goblin', count: 20, level: 3, spawnEdge: 'all', delaySec: 3.0 },
        ],
      },
    ],
  },
  {
    id: 5,
    name: '哥布林军团之怒',
    subtitle: '哥布林最高领主的终极夜袭总攻',
    recommendedTH: 5,
    rewardGems: 250,
    rewardGold: 150000,
    rewardElixir: 150000,
    waves: [
      {
        waveNumber: 1,
        title: '第 1 波：狂暴前哨',
        description: '强化野蛮人海狂奔冲阵',
        groups: [
          { type: 'barbarian', count: 18, level: 3, spawnEdge: 'all', delaySec: 0.5 },
        ],
      },
      {
        waveNumber: 2,
        title: '第 2 波：暗影爆破',
        description: '高频炸弹人撕碎城墙防线',
        groups: [
          { type: 'wall_breaker', count: 8, level: 3, spawnEdge: 'west', delaySec: 0.5 },
          { type: 'wall_breaker', count: 8, level: 3, spawnEdge: 'east', delaySec: 1.5 },
          { type: 'giant', count: 6, level: 3, spawnEdge: 'north', delaySec: 2.5 },
        ],
      },
      {
        waveNumber: 3,
        title: '第 3 波：毒箭齐发',
        description: '重装弓箭手方阵覆盖射击',
        groups: [
          { type: 'archer', count: 24, level: 3, spawnEdge: 'south', delaySec: 0.5 },
          { type: 'giant', count: 4, level: 3, spawnEdge: 'south', delaySec: 1.5 },
        ],
      },
      {
        waveNumber: 4,
        title: '第 4 波：空天轰炸',
        description: '大群气球兵从多方向低空轰炸',
        groups: [
          { type: 'balloon', count: 6, level: 3, spawnEdge: 'north', delaySec: 0.5 },
          { type: 'balloon', count: 4, level: 3, spawnEdge: 'south', delaySec: 2.0 },
        ],
      },
      {
        waveNumber: 5,
        title: '第 5 波：金币狂潮【狂暴哥布林军团】',
        description: '极速狂暴哥布林倾巢而出洗劫，精英掷弹手远程破防！',
        groups: [
          { type: 'goblin', count: 20, level: 3, spawnEdge: 'all', delaySec: 0.5, eliteKind: 'berserker' },
          { type: 'goblin', count: 8, level: 3, spawnEdge: 'all', delaySec: 1.8, eliteKind: 'grenadier' },
          { type: 'giant', count: 4, level: 3, spawnEdge: 'all', delaySec: 2.6 },
        ],
      },
      {
        waveNumber: 6,
        title: '第 6 波：泰坦推进',
        description: '巨人群结队攻打核心防御塔',
        groups: [
          { type: 'giant', count: 8, level: 3, spawnEdge: 'all', delaySec: 0.5 },
          { type: 'archer', count: 16, level: 3, spawnEdge: 'all', delaySec: 2.0 },
        ],
      },
      {
        waveNumber: 7,
        title: '第 7 波：空中终结者',
        description: '黑压压的气球兵压制地面防空',
        groups: [
          { type: 'balloon', count: 8, level: 3, spawnEdge: 'all', delaySec: 0.5 },
          { type: 'wall_breaker', count: 6, level: 3, spawnEdge: 'all', delaySec: 2.0 },
        ],
      },
      {
        waveNumber: 8,
        title: '第 8 波：军团王座总攻【双精英统帅合围】',
        description: '全军倾巢出动！高波次精英掷弹手与狂暴哥布林联袂决战！',
        groups: [
          { type: 'giant', count: 8, level: 4, spawnEdge: 'all', delaySec: 0.5 },
          { type: 'balloon', count: 6, level: 3, spawnEdge: 'all', delaySec: 1.8 },
          { type: 'goblin', count: 16, level: 3, spawnEdge: 'all', delaySec: 2.4, eliteKind: 'berserker' },
          { type: 'goblin', count: 8, level: 3, spawnEdge: 'all', delaySec: 3.2, eliteKind: 'grenadier' },
          { type: 'wall_breaker', count: 8, level: 3, spawnEdge: 'all', delaySec: 4.0 },
        ],
      },
    ],
  },
];

/**
 * Calculates the village's defense rating/power based on defense buildings and town hall level.
 */
export function calculateVillageDefensePower(village: VillageState): number {
  let power = village.townHallLevel * 120;
  for (const b of village.buildings) {
    if (isDefenseBuilding(b.type)) {
      const def = BUILDING_CATALOG[b.type];
      const lvStats = def.levels[Math.min(b.level, def.levels.length) - 1] ?? def.levels[0];
      power += Math.floor((lvStats.hp ?? 400) * 0.15 + (lvStats.dps ?? 20) * 8);
    } else if (isTrapBuildingType(b.type)) {
      power += 25 + b.level * 12;
    } else if (b.type === 'wall') {
      power += 6 * b.level;
    }
  }
  return power;
}

/**
 * Picks a random spawn coordinate along the selected border edge.
 */
function getEdgeCoordinate(edge: NightRaidSpawnEdge): { gx: number; gy: number } {
  const chosenEdge =
    edge === 'all'
      ? (['north', 'south', 'east', 'west'] as const)[Math.floor(Math.random() * 4)]
      : edge;

  const margin = 1.8;
  switch (chosenEdge) {
    case 'north':
      return { gx: 2 + Math.random() * (GRID_SIZE - 4), gy: -margin };
    case 'south':
      return { gx: 2 + Math.random() * (GRID_SIZE - 4), gy: GRID_SIZE + margin };
    case 'west':
      return { gx: -margin, gy: 2 + Math.random() * (GRID_SIZE - 4) };
    case 'east':
      return { gx: GRID_SIZE + margin, gy: 2 + Math.random() * (GRID_SIZE - 4) };
  }
}

/**
 * Determines whether a wave is an elite invasion wave (every 5 waves, e.g. 5, 10, 15, or wave 8).
 */
export function isEliteWave(waveNumber: number): boolean {
  return waveNumber > 0 && (waveNumber % 5 === 0 || waveNumber === 8);
}

export interface WaveCadenceInfo {
  staggerSec: number;
  wavePreparationSec: number;
  rushFactor: number;
  berserkerStaggerSec: number;
  grenadierStaggerSec: number;
}

/**
 * Dynamically computes wave attack & spawn cadence.
 * - Early waves give comfortable pacing (stagger ~0.22s, prep ~3.4s).
 * - High waves ramp up invasion pressure (stagger ~0.10s, prep ~2.2s).
 * - Elite waves deploy berserker blitz charges and deliberate grenadier volleys.
 */
export function calculateWaveCadence(waveNumber: number, isElite: boolean): WaveCadenceInfo {
  const baseStagger = Math.max(0.08, 0.22 - Math.min(waveNumber, 10) * 0.014);
  const staggerSec = isElite ? Math.max(0.07, baseStagger * 0.75) : baseStagger;

  const wavePreparationSec = isElite
    ? Math.max(2.4, 3.5 - waveNumber * 0.14)
    : Math.max(2.0, 3.4 - waveNumber * 0.18);

  const rushFactor = isElite ? 1.45 : 1.0 + Math.min(waveNumber, 10) * 0.04;
  const berserkerStaggerSec = Math.max(0.06, staggerSec * 0.65);
  const grenadierStaggerSec = Math.max(0.12, staggerSec * 1.25);

  return {
    staggerSec,
    wavePreparationSec,
    rushFactor,
    berserkerStaggerSec,
    grenadierStaggerSec,
  };
}

/**
 * Procedural/dynamic wave generator for Night Raid.
 * Used for building dynamic waves, endless survival, or enriching high waves.
 * For high waves (e.g. every 5 waves: waveNumber % 5 === 0), it generates Elite Goblin units:
 * - 掷弹手 (Grenadiers) for ranged explosive splash bombardment.
 * - 狂暴哥布林 (Berserkers) for blistering frenzy rush attacks.
 */
export function generateNightRaidWave(
  stageId: number,
  waveNumber: number,
  recommendedTH: number = 3
): NightRaidWaveDef {
  const isElite = isEliteWave(waveNumber);
  const waveLevel = Math.min(5, Math.max(1, Math.floor(recommendedTH + (waveNumber - 1) * 0.4)));
  const groups: NightRaidWaveGroup[] = [];

  if (isElite) {
    const berserkerCount = Math.max(6, Math.min(24, 6 + waveNumber * 2));
    const grenadierCount = Math.max(3, Math.min(12, 2 + Math.floor(waveNumber * 0.8)));
    const tankCount = Math.max(3, Math.min(8, 2 + Math.floor(waveNumber * 0.5)));
    const breakerCount = Math.max(4, Math.min(10, 2 + Math.floor(waveNumber * 0.6)));

    // 1. Vanguard wall breakers
    groups.push({
      type: 'wall_breaker',
      count: breakerCount,
      level: waveLevel,
      spawnEdge: 'all',
      delaySec: 0.4,
    });

    // 2. Heavy Giant meat-shields
    groups.push({
      type: 'giant',
      count: tankCount,
      level: waveLevel,
      spawnEdge: 'all',
      delaySec: 1.0,
    });

    // 3. Elite Berserker Goblins rushing in
    groups.push({
      type: 'goblin',
      count: berserkerCount,
      level: waveLevel,
      spawnEdge: 'all',
      delaySec: 1.6,
      eliteKind: 'berserker',
    });

    // 4. Elite Grenadier Goblins lobbing bombs
    groups.push({
      type: 'goblin',
      count: grenadierCount,
      level: waveLevel,
      spawnEdge: 'all',
      delaySec: 2.8,
      eliteKind: 'grenadier',
    });

    return {
      waveNumber,
      title: `第 ${waveNumber} 波：精英哥布林狂潮【掷弹手 & 狂暴哥布林】`,
      description: '警报！高波次精英哥布林军团现身！狂暴哥布林极速撕裂防线，掷弹手远程爆破核心！',
      groups,
    };
  } else {
    const goblinCount = Math.max(8, 8 + waveNumber * 3);
    const archerCount = Math.max(4, 4 + waveNumber * 2);
    const giantCount = Math.max(1, Math.floor(waveNumber * 0.7));

    groups.push({
      type: 'goblin',
      count: goblinCount,
      level: waveLevel,
      spawnEdge: (['north', 'south', 'east', 'west', 'all'] as const)[waveNumber % 5],
      delaySec: 0.5,
    });

    if (giantCount > 0) {
      groups.push({
        type: 'giant',
        count: giantCount,
        level: waveLevel,
        spawnEdge: (['west', 'east', 'north', 'south'] as const)[(waveNumber + 1) % 4],
        delaySec: 1.2,
      });
    }

    groups.push({
      type: 'archer',
      count: archerCount,
      level: waveLevel,
      spawnEdge: (['south', 'north', 'all'] as const)[waveNumber % 3],
      delaySec: 2.0,
    });

    if (waveNumber >= 3) {
      groups.push({
        type: 'balloon',
        count: Math.min(5, Math.floor(waveNumber * 0.6)),
        level: Math.max(1, waveLevel - 1),
        spawnEdge: 'north',
        delaySec: 2.5,
      });
    }

    return {
      waveNumber,
      title: `第 ${waveNumber} 波：夜幕突袭`,
      description: '哥布林联合部队协同进犯，攻势不断加剧！',
      groups,
    };
  }
}

export interface DynamicPathfindingWeights {
  distanceWeight: number;
  defenseWeight: number;
  resourceWeight: number;
  townHallWeight: number;
  wallPenalty: number;
  trapAvoidanceWeight: number;
}

/**
 * Returns dynamic pathfinding weights adapted per wave.
 * - Wave 1: Scouts prioritize accessible outer perimeter resources (Gold Mines, Elixir Collectors).
 *   Defenses have lower priority; Town Hall has heavy penalty to prevent suicidal charges.
 *   Trap avoidance is minimal as scouts are undisciplined.
 * - Wave 2-4: Tactical assault waves increasingly prioritize dismantling village defenses,
 *   with rising trap/hazard avoidance around mortar/wizard towers.
 * - Wave 5+ (and Elite waves): Vicious elite units actively hunt down defenses to collapse
 *   village firepower, with high trap avoidance to bypass defensive crossfire and choke points.
 */
export function getWavePathfindingWeights(
  waveNumber: number,
  troopType: TroopType,
  eliteKind?: EliteGoblinKind
): DynamicPathfindingWeights {
  if (waveNumber <= 1) {
    // Wave 1: First scout wave
    return {
      distanceWeight: 1.0,
      defenseWeight: 1.4, // Higher cost = lower preference for defenses in wave 1
      resourceWeight: 0.6, // Low cost = strong preference for outer resources/mines
      townHallWeight: 2.8, // Heavy penalty against deep Town Hall rush
      wallPenalty: 14.0, // Routes around walls rather than punching high-HP walls
      trapAvoidanceWeight: 0.05, // Inexperienced scouts
    };
  }

  // Scaling factor for subsequent waves
  const waveTier = Math.min(10, waveNumber);

  // High waves prioritize defenses to dismantle village fire support
  let defenseWeight = Math.max(0.25, 1.2 - (waveTier - 1) * 0.23);
  let resourceWeight = Math.min(1.5, 0.75 + (waveTier - 1) * 0.16);
  let townHallWeight = Math.max(1.0, 2.4 - (waveTier - 1) * 0.28);
  let trapAvoidanceWeight = Math.min(1.2, 0.15 + (waveTier - 1) * 0.24);
  let wallPenalty = Math.max(4.0, 12.0 - (waveTier - 1) * 1.5);

  // Unit-specific specialization:
  if (troopType === 'wall_breaker') {
    wallPenalty = 0.2;
    defenseWeight = 0.4;
  } else if (troopType === 'giant') {
    defenseWeight = 0.2;
    wallPenalty = 5.0;
  } else if (troopType === 'balloon') {
    wallPenalty = 0;
    defenseWeight = 0.25;
  } else if (eliteKind === 'berserker') {
    // Blistering fast berserkers aggressively rush closest defenses
    defenseWeight = 0.2;
    trapAvoidanceWeight = 0.6;
  } else if (eliteKind === 'grenadier') {
    // Long-range bombardier prefers defenses while staying safe from traps
    defenseWeight = 0.28;
    trapAvoidanceWeight = 1.35;
  }

  return {
    distanceWeight: 1.0,
    defenseWeight,
    resourceWeight,
    townHallWeight,
    wallPenalty,
    trapAvoidanceWeight,
  };
}

/**
 * Calculates the defensive hazard/trap coverage score at position (gx, gy).
 * Active mortars, wizard towers, cannons, archer towers, and narrow wall funnels
 * increase the hazard score. Higher-wave goblins actively avoid routes passing through them.
 */
export function calculateTrapHazardScore(
  gx: number,
  gy: number,
  buildings: BattleBuilding[]
): number {
  let hazard = 0;
  for (const b of buildings) {
    if (b.destroyed || b.hp <= 0) continue;
    const cx = b.gx + b.size / 2;
    const cy = b.gy + b.size / 2;
    const d = dist2D(gx, gy, cx, cy);

    if (b.type === 'mortar') {
      // Mortar has deadzone (0-4) and heavy splash damage (4-11)
      if (d >= 4.0 && d <= 11.0) {
        hazard += 11.0;
      }
    } else if (b.type === 'wizard_tower') {
      // Wizard Tower 360-degree splash zone (0-7)
      if (d <= 7.0) {
        hazard += Math.max(0, (7.0 - d) * 2.0);
      }
    } else if (b.type === 'cannon') {
      if (d <= 9.0) {
        hazard += 4.5;
      }
    } else if (b.type === 'archer_tower') {
      if (d <= 10.0) {
        hazard += 5.0;
      }
    } else if (b.type === 'hidden_tesla' && b.revealed) {
      if (d <= 7.0) {
        hazard += 6.5;
      }
    } else if (b.isHiddenTrap && b.revealed) {
      if (d <= 2.5) {
        hazard += 4.5;
      }
    }
  }
  return hazard;
}

/**
 * Evaluates dynamic grid-weighted targeting for an invader in Night Raid mode.
 * Combines distance, wave-specific defense/resource preference, wall obstruction,
 * and trap hazard avoidance. Excludes hidden traps and unrevealed Hidden Teslas.
 */
export function selectNightRaidInvaderTarget(
  troop: BattleTroop,
  battle: BattleState
): BattleBuilding | null {
  const cfg = battle.nightRaidConfig;
  const waveNumber = troop.waveNumber ?? cfg?.currentWave ?? 1;

  const aliveNonWalls = battle.buildings.filter(
    (b) =>
      !b.destroyed &&
      b.hp > 0 &&
      b.type !== 'wall' &&
      !isDecorationBuilding(b.type) &&
      !b.isHiddenTrap &&
      !isTrapBuildingType(b.type) &&
      !(b.isHiddenDefense && !b.revealed)
  );
  const aliveWalls = battle.buildings.filter((b) => !b.destroyed && b.hp > 0 && b.type === 'wall');

  if (aliveNonWalls.length === 0) {
    // If all functional structures fallen, target remaining walls
    if (aliveWalls.length === 0) return null;
    let closestWall: BattleBuilding = aliveWalls[0];
    let minDist = Infinity;
    for (const w of aliveWalls) {
      const d = distanceToBuildingEdge(troop.x, troop.y, w.gx, w.gy, w.size);
      if (d < minDist) {
        minDist = d;
        closestWall = w;
      }
    }
    return closestWall;
  }

  // Wall breaker targeting: seeks walls protecting defenses or core
  if (troop.type === 'wall_breaker') {
    if (aliveWalls.length > 0) {
      let bestWall: BattleBuilding = aliveWalls[0];
      let bestScore = Infinity;
      for (const w of aliveWalls) {
        const dTroop = distanceToBuildingEdge(troop.x, troop.y, w.gx, w.gy, w.size);
        let nearDefDist = Infinity;
        for (const def of aliveNonWalls) {
          if (isDefenseBuilding(def.type) || def.type === 'town_hall') {
            const dw = dist2D(w.gx, w.gy, def.gx, def.gy);
            if (dw < nearDefDist) nearDefDist = dw;
          }
        }
        const score = dTroop + nearDefDist * 0.4;
        if (score < bestScore) {
          bestScore = score;
          bestWall = w;
        }
      }
      return bestWall;
    }
  }

  const weights = getWavePathfindingWeights(waveNumber, troop.type, troop.eliteKind);

  let bestBuilding: BattleBuilding = aliveNonWalls[0];
  let bestScore = Infinity;

  for (const b of aliveNonWalls) {
    const d = distanceToBuildingEdge(troop.x, troop.y, b.gx, b.gy, b.size);
    const baseCost = d * weights.distanceWeight;

    let categoryMultiplier = 1.0;
    if (isDefenseBuilding(b.type)) {
      categoryMultiplier = weights.defenseWeight;
    } else if (isResourceBuilding(b.type)) {
      if (b.type === 'town_hall') {
        categoryMultiplier = weights.townHallWeight;
      } else {
        categoryMultiplier = weights.resourceWeight;
      }
    }

    // Midpoint path hazard
    const targetCenterX = b.gx + b.size / 2;
    const targetCenterY = b.gy + b.size / 2;
    const midX = (troop.x + targetCenterX) / 2;
    const midY = (troop.y + targetCenterY) / 2;
    const trapScore = calculateTrapHazardScore(midX, midY, battle.buildings);

    // Wall obstruction penalty for ground troops
    let wallObstructionCost = 0;
    if (!troop.isAir) {
      const blocking = findBlockingWallAlongRay(
        troop.x,
        troop.y,
        targetCenterX,
        targetCenterY,
        battle.buildings
      );
      if (blocking) {
        wallObstructionCost = weights.wallPenalty;
      }
    }

    const totalScore =
      baseCost * categoryMultiplier +
      trapScore * weights.trapAvoidanceWeight +
      wallObstructionCost;

    if (totalScore < bestScore) {
      bestScore = totalScore;
      bestBuilding = b;
    }
  }

  // If the selected target is blocked by a wall and troop is ground melee,
  // target the blocking wall first to carve a breach!
  const defInfo = TROOP_CATALOG[troop.type];
  if (!defInfo.isAir && defInfo.range < 2.0 && bestBuilding.type !== 'wall') {
    const cx = bestBuilding.gx + bestBuilding.size / 2;
    const cy = bestBuilding.gy + bestBuilding.size / 2;
    const blockingWall = findBlockingWallAlongRay(
      troop.x,
      troop.y,
      cx,
      cy,
      battle.buildings
    );
    if (blockingWall) {
      return blockingWall;
    }
  }

  return bestBuilding;
}

/**
 * Builds the list of pending spawns for a specific wave with dynamic cadence.
 */
export function buildPendingSpawnsForWave(wave: NightRaidWaveDef): NightRaidPendingSpawn[] {
  const isElite = isEliteWave(wave.waveNumber);
  const cadence = calculateWaveCadence(wave.waveNumber, isElite);
  const pending: NightRaidPendingSpawn[] = [];

  for (const group of wave.groups) {
    let step = cadence.staggerSec;
    if (group.eliteKind === 'berserker') {
      step = cadence.berserkerStaggerSec;
    } else if (group.eliteKind === 'grenadier') {
      step = cadence.grenadierStaggerSec;
    }

    for (let i = 0; i < group.count; i++) {
      const coord = getEdgeCoordinate(group.spawnEdge);
      const staggeredDelay = group.delaySec + i * step;
      pending.push({
        type: group.type,
        level: group.level,
        gx: coord.gx,
        gy: coord.gy,
        spawnDelaySec: staggeredDelay,
        eliteKind: group.eliteKind,
        waveNumber: wave.waveNumber,
      });
    }
  }
  return pending;
}

/**
 * Creates the initial BattleState for a Night Raid battle.
 * Replicates player's village buildings so the village is the defense map.
 */
export function createNightRaidBattle(village: VillageState, stageId: number): BattleState {
  const stage = NIGHT_RAID_STAGES.find((s) => s.id === stageId) ?? NIGHT_RAID_STAGES[0];
  const firstWave = stage.waves[0];
  const initialPending = buildPendingSpawnsForWave(firstWave);

  // Clone player village buildings (activating traps & hidden teslas in defense)
  const buildings: BattleBuilding[] = village.buildings.map((pb) => {
    const def = BUILDING_CATALOG[pb.type];
    const lvStats = def.levels[Math.min(pb.level, def.levels.length) - 1] ?? def.levels[0];
    return {
      id: pb.id,
      type: pb.type,
      level: pb.level,
      gx: pb.gx,
      gy: pb.gy,
      size: def.size,
      hp: lvStats.hp,
      maxHp: lvStats.hp,
      destroyed: false,
      lootGold: 0,
      lootElixir: 0,
      attackCooldown: Math.random() * 0.5,
      turretAngle: 0,
      hitFlashTimer: 0,
      fireRecoilTimer: 0,
      windupTimer: 0,
      isHiddenTrap: isTrapBuildingType(pb.type),
      isHiddenDefense: isHiddenDefenseType(pb.type),
      revealed: false,
      triggered: false,
      triggerAnimTimer: 0,
      frozenTimer: 0,
      stunTimer: 0,
    };
  });

  const config: NightRaidConfig = {
    stageId: stage.id,
    stageName: stage.name,
    recommendedTH: stage.recommendedTH,
    rewardGems: stage.rewardGems,
    rewardGold: stage.rewardGold,
    rewardElixir: stage.rewardElixir,
    totalWaves: stage.waves.length,
    currentWave: 1,
    waveState: 'countdown',
    waveCountdownSec: 3.0,
    bannerText: `${stage.name} · 第 1 波 即将来袭！`,
    bannerTimer: 3.0,
    pendingSpawns: initialPending,
    totalInvadersThisWave: initialPending.length,
    invadersKilledThisWave: 0,
    totalInvadersKilled: 0,
    skillLightningCooldown: 0,
    skillOverdriveCooldown: 0,
    skillRepairCooldown: 0,
    skillMilitiaCooldown: 0,
    overdriveActiveTimer: 0,
    selectedTacticalSkill: null,
  };

  return {
    targetName: `哥布林夜袭 · ${stage.name}`,
    targetTH: stage.recommendedTH,
    isCampaign: false,
    phase: 'fighting',
    timeRemainingSec: 180,
    scoutTimeSec: 0,
    elapsedSec: 0,
    buildings,
    troops: [],
    projectiles: [],
    spells: [],
    availableTroops: {
      barbarian: 0,
      archer: 0,
      giant: 0,
      goblin: 0,
      wall_breaker: 0,
      balloon: 0,
      minion: 0,
      hog_rider: 0,
      valkyrie: 0,
    },
    availableReinforcements: {},
    availableSpells: { heal: 0, rage: 0, lightning: 0, jump: 0, freeze: 0 },
    troopLevels: {
      barbarian: 1,
      archer: 1,
      giant: 1,
      goblin: 1,
      wall_breaker: 1,
      balloon: 1,
      minion: 1,
      hog_rider: 1,
      valkyrie: 1,
    },
    spellLevels: { heal: 1, rage: 1, lightning: 1, jump: 1, freeze: 1 },
    troopsDeployed: {},
    reinforcementsDeployed: {},
    spellsUsed: {},
    selectedCard: null,
    lootGold: 0,
    lootElixir: 0,
    totalLootGold: stage.rewardGold,
    totalLootElixir: stage.rewardElixir,
    destructionPercent: 0,
    townHallDestroyed: false,
    stars: 0,
    hitstopTimer: 0,
    cameraTrauma: 0,
    endBeatTimer: 0,
    initialLayout: village.buildings.map((b) => ({
      type: b.type,
      level: b.level,
      gx: b.gx,
      gy: b.gy,
    })),
    initialTroops: {
      barbarian: 0,
      archer: 0,
      giant: 0,
      goblin: 0,
      wall_breaker: 0,
      balloon: 0,
      minion: 0,
      hog_rider: 0,
      valkyrie: 0,
    },
    initialReinforcements: {},
    initialSpells: { heal: 0, rage: 0, lightning: 0, jump: 0, freeze: 0 },
    replayEvents: [],
    nextEntitySeq: 1,
    isNightRaid: true,
    nightRaidConfig: config,
  };
}

/**
 * Spawns an incoming enemy invader into battle.troops.
 */
function spawnInvaderTroop(
  battle: BattleState,
  pending: NightRaidPendingSpawn,
  pools?: VFXPools
): BattleTroop {
  const def = TROOP_CATALOG[pending.type];
  const lvStats = getTroopLevelStats(pending.type, pending.level);
  const id = `inv_${battle.nextEntitySeq++}`;

  // Elite Goblins adjustments:
  let hp = lvStats.hp;
  let rageTimer = 0;
  let attackCooldown = Math.random() * 0.4;

  if (pending.eliteKind === 'grenadier') {
    // Sturdier siege bombardier (2.8x HP, quick initial bomb toss)
    hp = Math.round(lvStats.hp * 2.8);
    attackCooldown = 0.5;
  } else if (pending.eliteKind === 'berserker') {
    // Hyper-frenzied goblin rusher (2.2x HP, infinite dark elixir rage)
    hp = Math.round(lvStats.hp * 2.2);
    rageTimer = 9999;
    attackCooldown = 0.15;
  }

  const troop: BattleTroop = {
    id,
    type: pending.type,
    x: pending.gx,
    y: pending.gy,
    hp,
    maxHp: hp,
    isAir: def.isAir,
    targetId: null,
    attackCooldown,
    walkPhase: Math.random() * Math.PI * 2,
    facingX: 0,
    facingY: 0,
    hitFlashTimer: 0,
    attackAnimTimer: 0,
    koTimer: 0,
    dead: false,
    rageTimer,
    healTimer: 0,
    level: pending.level,
    eliteKind: pending.eliteKind,
    waveNumber: pending.waveNumber ?? battle.nightRaidConfig?.currentWave ?? 1,
  };

  troop.targetId = selectNightRaidInvaderTarget(troop, battle)?.id ?? null;
  battle.troops.push(troop);

  if (pools) {
    if (pending.eliteKind === 'grenadier') {
      spawnParticles(pools, pending.gx, pending.gy, 14, '#f97316', 3.2, 4.5, 0.5);
      spawnFloatingText(pools, pending.gx, pending.gy, '💥 精英掷弹手！', '#f97316', {
        anchorPx: 55,
        scale: 1.25,
        kind: 'loot',
        maxLife: 1.2,
      });
      sound.playHorn();
    } else if (pending.eliteKind === 'berserker') {
      spawnParticles(pools, pending.gx, pending.gy, 16, '#c026d3', 3.5, 5.0, 0.5);
      spawnFloatingText(pools, pending.gx, pending.gy, '⚡ 狂暴哥布林！', '#e879f9', {
        anchorPx: 55,
        scale: 1.25,
        kind: 'loot',
        maxLife: 1.2,
      });
      sound.playHorn();
    } else {
      spawnParticles(pools, pending.gx, pending.gy, 8, '#a855f7', 2.2, 3.5, 0.4);
      spawnFloatingText(pools, pending.gx, pending.gy, '入侵！', '#ef4444', {
        anchorPx: 45,
        scale: 1.05,
        kind: 'loot',
        maxLife: 0.8,
      });
    }
  }

  return troop;
}

/**
 * Core update loop for Night Raid state machine.
 */
export function stepNightRaid(
  battle: BattleState,
  dt: number,
  pools?: VFXPools
): void {
  const cfg = battle.nightRaidConfig;
  if (!cfg || battle.phase === 'ended') return;

  // 1. Tick cooldowns & banner
  if (cfg.bannerTimer > 0) {
    cfg.bannerTimer = Math.max(0, cfg.bannerTimer - dt);
  }
  if (cfg.overdriveActiveTimer > 0) {
    cfg.overdriveActiveTimer = Math.max(0, cfg.overdriveActiveTimer - dt);
  }
  if (cfg.skillLightningCooldown > 0) {
    cfg.skillLightningCooldown = Math.max(0, cfg.skillLightningCooldown - dt);
  }
  if (cfg.skillOverdriveCooldown > 0) {
    cfg.skillOverdriveCooldown = Math.max(0, cfg.skillOverdriveCooldown - dt);
  }
  if (cfg.skillRepairCooldown > 0) {
    cfg.skillRepairCooldown = Math.max(0, cfg.skillRepairCooldown - dt);
  }
  if (cfg.skillMilitiaCooldown > 0) {
    cfg.skillMilitiaCooldown = Math.max(0, cfg.skillMilitiaCooldown - dt);
  }

  // 2. Check Defeat or Time Expiry
  const townHall = battle.buildings.find((b) => b.type === 'town_hall');
  const isTownHallFallen = !townHall || townHall.destroyed || townHall.hp <= 0;
  const nonWallBuildings = battle.buildings.filter(
    (b) => b.type !== 'wall' && !isDecorationBuilding(b.type) && !b.isHiddenTrap
  );
  const allBuildingsFallen =
    nonWallBuildings.length > 0 &&
    nonWallBuildings.every((b) => b.destroyed || b.hp <= 0);

  if (isTownHallFallen || allBuildingsFallen) {
    if (townHall && townHall.hp <= 0) townHall.destroyed = true;
    battle.townHallDestroyed = isTownHallFallen;
    battle.phase = 'ended';
    finalizeNightRaidBattle(battle, false);
    return;
  }

  // Time expired: If Town Hall survived all 180 seconds, defense is victorious!
  if (battle.timeRemainingSec <= 0) {
    battle.phase = 'ended';
    const thStanding = Boolean(townHall && !townHall.destroyed && townHall.hp > 0);
    finalizeNightRaidBattle(battle, thStanding);
    return;
  }

  // 3. Wave state machine
  const stage = NIGHT_RAID_STAGES.find((s) => s.id === cfg.stageId) ?? NIGHT_RAID_STAGES[0];

  if (cfg.waveState === 'countdown') {
    cfg.waveCountdownSec -= dt;
    if (cfg.waveCountdownSec <= 0) {
      cfg.waveState = 'spawning';
      sound.playHorn();
      const currentWaveDef =
        stage.waves[cfg.currentWave - 1] ??
        generateNightRaidWave(stage.id, cfg.currentWave, stage.recommendedTH);
      const isElite = isEliteWave(cfg.currentWave);
      if (isElite) {
        cfg.bannerText = `⚠️ 第 ${cfg.currentWave} 波：${currentWaveDef?.title ?? '精英哥布林狂潮'}！`;
      } else {
        cfg.bannerText = `第 ${cfg.currentWave} 波：${currentWaveDef?.title ?? '敌军来袭'}！`;
      }
      cfg.bannerTimer = 2.6;
    }
    return;
  }

  if (cfg.waveState === 'spawning') {
    // Decrement pending delays and spawn ready troops
    for (let i = cfg.pendingSpawns.length - 1; i >= 0; i--) {
      const p = cfg.pendingSpawns[i];
      p.spawnDelaySec -= dt;
      if (p.spawnDelaySec <= 0) {
        spawnInvaderTroop(battle, p, pools);
        cfg.pendingSpawns.splice(i, 1);
      }
    }

    if (cfg.pendingSpawns.length === 0) {
      cfg.waveState = 'fighting';
    }
  }

  // Accurately count current wave's spawned, living, and dead invaders
  const currentWaveTroops = battle.troops.filter(
    (t) => (t.waveNumber ?? 1) === cfg.currentWave && !t.id.startsWith('militia_')
  );
  const livingInvaders = currentWaveTroops.filter((t) => !t.dead);
  cfg.invadersKilledThisWave = currentWaveTroops.filter((t) => t.dead).length;

  // Berserkers continuously refresh rage frenzy
  for (const t of livingInvaders) {
    if (t.eliteKind === 'berserker' && t.rageTimer < 5) {
      t.rageTimer = 9999;
    }
  }

  // Dynamic pathfinding: re-evaluate target if current target is destroyed, missing, or zero HP
  for (const t of livingInvaders) {
    const curTarget = t.targetId
      ? battle.buildings.find((b) => b.id === t.targetId && !b.destroyed && b.hp > 0)
      : null;
    if (!curTarget) {
      t.targetId = selectNightRaidInvaderTarget(t, battle)?.id ?? null;
    }
  }

  if (cfg.waveState === 'fighting') {
    // Wave is cleared ONLY when all pending spawns are out, all expected invaders of this wave have spawned,
    // and all spawned invaders of this wave are defeated!
    const allExpectedSpawned = currentWaveTroops.length >= cfg.totalInvadersThisWave;
    const allDefeated = livingInvaders.length === 0;

    if (cfg.pendingSpawns.length === 0 && allExpectedSpawned && allDefeated) {
      // Wave cleared!
      cfg.totalInvadersKilled += cfg.totalInvadersThisWave;

      if (cfg.currentWave < cfg.totalWaves) {
        // Prepare next wave
        cfg.currentWave += 1;
        const nextWaveDef =
          stage.waves[cfg.currentWave - 1] ??
          generateNightRaidWave(stage.id, cfg.currentWave, stage.recommendedTH);
        cfg.pendingSpawns = buildPendingSpawnsForWave(nextWaveDef);
        cfg.totalInvadersThisWave = cfg.pendingSpawns.length;
        cfg.invadersKilledThisWave = 0;
        cfg.waveState = 'countdown';

        const isNextElite = isEliteWave(cfg.currentWave);
        const cadence = calculateWaveCadence(cfg.currentWave, isNextElite);
        cfg.waveCountdownSec = cadence.wavePreparationSec;

        if (isNextElite) {
          cfg.bannerText = `⚠️ 警报：第 ${cfg.currentWave} 波 精英总攻！掷弹手与狂暴哥布林进犯！`;
        } else {
          cfg.bannerText = `第 ${cfg.currentWave - 1} 波防守成功！下波准备！`;
        }
        cfg.bannerTimer = 3.0;

        if (pools) {
          spawnFloatingText(
            pools,
            14,
            14,
            isNextElite ? '⚠️ 精英波次来袭！' : '波次防御成功！',
            isNextElite ? '#ef4444' : '#eab308',
            {
              anchorPx: 90,
              scale: 1.4,
              kind: 'loot',
              maxLife: 2.0,
            }
          );
        }
        sound.playFanfare();
      } else {
        // ALL WAVES CLEARED! VICTORY!
        cfg.waveState = 'cleared';
        battle.phase = 'ended';
        finalizeNightRaidBattle(battle, true);
        sound.playFanfare();
      }
    }
  }
}

/**
 * Tactical Skill: Lightning Strike.
 * Casts lightning at (gx, gy), dealing 360 splash damage to invaders in a 3.4 radius.
 */
export function castTacticalLightning(
  battle: BattleState,
  gx: number,
  gy: number,
  pools?: VFXPools
): boolean {
  const cfg = battle.nightRaidConfig;
  if (!cfg || cfg.skillLightningCooldown > 0 || battle.phase === 'ended') return false;

  cfg.skillLightningCooldown = 10.0;
  cfg.selectedTacticalSkill = null;
  const radius = 3.4;
  const damage = 360;

  let hits = 0;
  for (const tr of battle.troops) {
    if (tr.dead) continue;
    const d = dist2D(gx, gy, tr.x, tr.y);
    if (d <= radius) {
      hits++;
      tr.hp -= damage;
      tr.hitFlashTimer = 0.16;
      if (tr.hp <= 0) {
        tr.hp = 0;
        tr.dead = true;
        tr.koTimer = 0.35;
      }
      if (pools) {
        spawnDamageNumber(pools, tr.x, tr.y, damage, {
          kind: 'troop',
          isAir: tr.isAir,
          isHeavy: true,
        });
      }
    }
  }

  if (pools) {
    spawnParticles(pools, gx, gy, 30, '#38bdf8', 4.5, 5.0, 0.6);
    spawnParticles(pools, gx, gy, 15, '#fde047', 3.5, 4.0, 0.4);
    spawnFloatingText(pools, gx, gy, `落雷轰击! ${hits}目标`, '#38bdf8', {
      anchorPx: 75,
      scale: 1.25,
      kind: 'loot',
      maxLife: 1.2,
    });
  }

  battle.cameraTrauma = Math.min(1, battle.cameraTrauma + 0.45);
  sound.playExplosion();
  return true;
}

/**
 * Tactical Skill: Tower Overdrive.
 * Doubles all defensive tower firing rate for 6 seconds.
 */
export function activateTowerOverdrive(
  battle: BattleState,
  pools?: VFXPools
): boolean {
  const cfg = battle.nightRaidConfig;
  if (!cfg || cfg.skillOverdriveCooldown > 0 || battle.phase === 'ended') return false;

  cfg.skillOverdriveCooldown = 22.0;
  cfg.overdriveActiveTimer = 6.0;

  for (const b of battle.buildings) {
    if (isDefenseBuilding(b.type) && !b.destroyed) {
      b.attackCooldown = 0.05; // Ready to fire immediately
      if (pools) {
        const cx = b.gx + b.size / 2;
        const cy = b.gy + b.size / 2;
        spawnParticles(pools, cx, cy, 10, '#f59e0b', 3.0, 4.0, 0.5);
      }
    }
  }

  if (pools) {
    spawnFloatingText(pools, 14, 14, '⚡ 全塔过载！极速射击！', '#f59e0b', {
      anchorPx: 95,
      scale: 1.35,
      kind: 'loot',
      maxLife: 1.8,
    });
  }

  sound.playHorn();
  return true;
}

/**
 * Tactical Skill: Emergency Repair.
 * Restores 380 HP to Town Hall and all living defenses.
 */
export function activateEmergencyRepair(
  battle: BattleState,
  pools?: VFXPools
): boolean {
  const cfg = battle.nightRaidConfig;
  if (!cfg || cfg.skillRepairCooldown > 0 || battle.phase === 'ended') return false;

  cfg.skillRepairCooldown = 25.0;
  const healAmount = 380;

  for (const b of battle.buildings) {
    if (!b.destroyed && (isDefenseBuilding(b.type) || b.type === 'town_hall')) {
      const prev = b.hp;
      b.hp = Math.min(b.maxHp, b.hp + healAmount);
      const healed = b.hp - prev;
      if (pools && healed > 0) {
        const cx = b.gx + b.size / 2;
        const cy = b.gy + b.size / 2;
        spawnParticles(pools, cx, cy, 12, '#34d399', 2.5, 4.0, 0.4);
        spawnFloatingText(pools, cx, cy, `+${healed} 修缮`, '#34d399', {
          anchorPx: 70,
          scale: 1.1,
          kind: 'loot',
          maxLife: 1.1,
        });
      }
    }
  }

  sound.playHealChime();
  return true;
}

/**
 * Tactical Skill: Summon Militia Guards.
 * Deploys 4 friendly Town Guard Barbarians + 2 Archers near Town Hall to intercept breaches.
 */
export function summonMilitiaGuards(
  battle: BattleState,
  pools?: VFXPools
): boolean {
  const cfg = battle.nightRaidConfig;
  if (!cfg || cfg.skillMilitiaCooldown > 0 || battle.phase === 'ended') return false;

  cfg.skillMilitiaCooldown = 18.0;
  const th = battle.buildings.find((b) => b.type === 'town_hall' && !b.destroyed);
  const baseX = th ? th.gx + th.size / 2 : 14;
  const baseY = th ? th.gy + th.size / 2 : 14;

  const spawns: Array<{ type: TroopType; offset: [number, number] }> = [
    { type: 'barbarian', offset: [-1.5, 1.5] },
    { type: 'barbarian', offset: [1.5, 1.5] },
    { type: 'barbarian', offset: [-1.5, -1.5] },
    { type: 'barbarian', offset: [1.5, -1.5] },
    { type: 'archer', offset: [0, 2.2] },
    { type: 'archer', offset: [0, -2.2] },
  ];

  for (const s of spawns) {
    const lvStats = getTroopLevelStats(s.type, 2);
    const tr: BattleTroop = {
      id: `militia_${battle.nextEntitySeq++}`,
      type: s.type,
      x: baseX + s.offset[0],
      y: baseY + s.offset[1],
      hp: lvStats.hp * 1.3,
      maxHp: lvStats.hp * 1.3,
      isAir: false,
      targetId: null,
      attackCooldown: 0.1,
      walkPhase: 0,
      facingX: 0,
      facingY: 0,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 3.0,
      healTimer: 0,
      isReinforcement: true,
      level: 2,
    };
    // In our simplified mechanic, militia troops are added to battle.troops with negative ID or as defenders
    // Since invaders attack buildings, militia guards fight back or draw aggro
    battle.troops.push(tr);
    if (pools) {
      spawnParticles(pools, tr.x, tr.y, 6, '#38bdf8', 2.0, 3.0, 0.4);
    }
  }

  if (pools) {
    spawnFloatingText(pools, baseX, baseY, '🛡️ 城防守卫出击！', '#38bdf8', {
      anchorPx: 80,
      scale: 1.3,
      kind: 'loot',
      maxLife: 1.5,
    });
  }

  sound.playHorn();
  return true;
}

/**
 * Finalizes Night Raid battle, computing stars and victory status.
 */
export function finalizeNightRaidBattle(battle: BattleState, victory: boolean): BattleResult {
  const cfg = battle.nightRaidConfig;
  const th = battle.buildings.find((b) => b.type === 'town_hall');
  const thHpPercent = th && !th.destroyed ? (th.hp / th.maxHp) * 100 : 0;

  let stars = 0;
  if (victory) {
    stars = 1;
    if (thHpPercent >= 50) stars += 1;
    if (thHpPercent >= 80) stars += 1;
  } else {
    // If lost but cleared some waves, award 1 survival star if survived half the waves
    if (cfg && cfg.currentWave > Math.ceil(cfg.totalWaves / 2)) {
      stars = 1;
    }
  }

  battle.stars = stars;
  const rewardGold = victory && cfg ? cfg.rewardGold : Math.floor((cfg?.rewardGold ?? 0) * 0.3);
  const rewardElixir = victory && cfg ? cfg.rewardElixir : Math.floor((cfg?.rewardElixir ?? 0) * 0.3);

  battle.lootGold = rewardGold;
  battle.lootElixir = rewardElixir;

  const shardsEarned = stars > 0 ? 5 : 0;

  const result: BattleResult = {
    victory,
    stars,
    destructionPercent: battle.destructionPercent,
    townHallDestroyed: battle.townHallDestroyed,
    lootGold: rewardGold,
    lootElixir: rewardElixir,
    trophyDelta: victory ? 15 : 0,
    rewardRelicShards: shardsEarned,
    troopsDeployed: {},
    spellsUsed: {},
    durationSec: battle.elapsedSec,
    targetName: battle.targetName,
    campaignStageId: undefined,
  };

  battle.result = result;
  return result;
}

/**
 * Applies the Night Raid completion results to the village state and persists rewards.
 */
export function applyNightRaidResultToVillage(
  village: VillageState,
  stageId: number,
  stars: number,
  rewardGems: number,
  rewardGold: number,
  rewardElixir: number
): VillageState {
  const clearedStages = new Set(village.clearedNightRaidStages ?? []);
  const nightRaidStars = { ...(village.nightRaidStars ?? {}) };
  const prevStars = nightRaidStars[stageId] ?? 0;

  // First time clearing stage awards full gems!
  const isFirstClear = !clearedStages.has(stageId) && stars > 0;
  if (stars > 0) {
    clearedStages.add(stageId);
  }
  nightRaidStars[stageId] = Math.max(prevStars, stars);

  const gemsToAdd = isFirstClear ? rewardGems : Math.floor(rewardGems * 0.15);
  const shardsEarned = stars > 0 ? 5 : 0;

  return {
    ...village,
    gems: village.gems + gemsToAdd,
    gold: village.gold + rewardGold,
    elixir: village.elixir + rewardElixir,
    relicShards: (village.relicShards ?? 15) + shardsEarned,
    clearedNightRaidStages: Array.from(clearedStages),
    nightRaidStars,
    nightRaidHighWave: Math.max(village.nightRaidHighWave ?? 0, stageId),
  };
}
