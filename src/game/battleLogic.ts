import {
  BUILDING_CATALOG,
  getHeroKingStats,
  getHeroQueenStats,
  getSpellLevelStats,
  getTroopLevelStats,
  GRID_SIZE,
  isHiddenDefenseType,
  isTrapBuildingType,
  MAX_SPELL_LEVEL,
  MAX_TROOP_LEVEL,
  SPELL_CATALOG,
  SPELL_ORDER,
  TROOP_CATALOG,
  TROOP_ORDER,
  TROOP_BATTLE_STAGES,
} from './catalog';
import {
  dist2D,
  distanceToBuildingEdge,
  gridToWorld,
  worldToScreen,
  type CameraState,
} from './isoMath';
import { sound } from './sound';
import { selectNightRaidInvaderTarget } from './nightRaidLogic';
import {
  calculateBattleRelicShardReward,
  getEquippedRelic,
  getWarRelicPlunderDamageMult,
  getWarRelicPlunderLootMult,
  getWarRelicStormDamage,
  getWarRelicTitanShieldHp,
  getWarRelicTotemHeal,
  getWarRelicVanguardCharges,
} from './warRelicsAndTrials';
import {
  getEquipmentMechanicParams,
  getHeroEquipmentPassives,
  canActivateDualHeroSynergy,
  activateDualHeroSynergy,
  DUAL_HERO_TIME_DILATION_MIN_SCALE,
  DUAL_HERO_TIME_DILATION_SEC,
  spawnDualSynergyScreenWave,
} from './heroEquipmentLogic';
import {
  EXPEDITION_BOSS_CATALOG,
  getExpeditionBossForSeed,
  getExpeditionEliteTowerBuff,
} from './expeditionLogic';
import type {
  BattleBuilding,
  BattleResult,
  BattleState,
  BattleTroop,
  BuildingType,
  ClashRoyaleCard,
  ExpeditionBlessingId,
  ExpeditionBossSpec,
  ExpeditionEliteTowerBuff,
  ExpeditionNodeType,
  FloatingText,
  HeroType,
  Particle,
  ScreenParticle,
  SpellType,
  TrialBlessingId,
  TrialModifierId,
  TroopType,
  VillageHeroEquipment,
  VillageState,
  WarRelicId,
} from './types';

export const BATTLE_FLARE_COOLDOWN_SEC = 14;
export const BATTLE_FLARE_DURATION_SEC = 6.5;
export const BATTLE_FLARE_RADIUS = 11;
export const WAR_CRY_DURATION_SEC = 4.5;
export const WAR_CRY_SHIELD_HP = 90;
export const TH_OVERLOAD_DURATION_SEC = 5.5;
export const TH_OVERLOAD_RADIUS = 8.5;
export const GARRISON_TRIGGER_RADIUS = 6.5;
export const COMBO_WINDOW_SEC = 4.2;

export const CR_RIVER_TOP = 13.0;
export const CR_RIVER_BOTTOM = 15.0;
export const CR_RIVER_CENTER = 14.0;
export const CR_LEFT_BRIDGE_X = 7.5;
export const CR_RIGHT_BRIDGE_X = 20.5;
export const CR_BRIDGE_HALF_WIDTH = 1.45;
export const CR_MAX_ELIXIR = 10;
export const CR_START_ELIXIR = 5;
export const CR_ELIXIR_REGEN_PER_SEC = 0.72;
export const CR_OVERTIME_SEC = 60;

export const CLASH_ROYALE_TROOP_CARD_META: Record<
  TroopType,
  { cost: number; spawnCount: number }
> = {
  barbarian: { cost: 3, spawnCount: 4 },
  archer: { cost: 3, spawnCount: 3 },
  giant: { cost: 5, spawnCount: 1 },
  goblin: { cost: 2, spawnCount: 4 },
  wall_breaker: { cost: 2, spawnCount: 2 },
  balloon: { cost: 5, spawnCount: 1 },
  minion: { cost: 3, spawnCount: 3 },
  hog_rider: { cost: 4, spawnCount: 1 },
  valkyrie: { cost: 4, spawnCount: 1 },
};

export const CLASH_ROYALE_SPELL_COST: Record<SpellType, number> = {
  heal: 3,
  rage: 2,
  lightning: 4,
  jump: 2,
  freeze: 4,
};

/**
 * Defense Building vs Troop Type damage counter matrix.
 * Enhances strategic composition & lane counterplay (especially in two-sided battles):
 * - Cannon: Heavy armor-piercing shells punish high-HP tanks & bridge jumpers (Giant, Hog Rider, Valkyrie)
 * - Archer Tower / Princess Tower: Rapid precision arrows counter flyers & fragile ranged/swarms
 * - Mortar: Heavy splash crushes ground swarms & squishies, while heavy Giant armor shrugs off part of shockwave
 * - Wizard Tower: Arcane burst punishes grouped air & ground swarms
 * - Air Defense: Anti-air rockets shred heavy aerial siege (Balloon) & Minions
 * - Hidden Tesla: High-voltage arcs pierce armored fighters & balloons
 * - Town Hall / King Tower: Guards against rushers (Hog Rider, Goblin, Wall Breaker)
 */
export const DEFENSE_TROOP_DAMAGE_MULTIPLIERS: Partial<
  Record<BuildingType, Partial<Record<TroopType, number>>>
> = {
  cannon: {
    giant: 1.35,
    hog_rider: 1.3,
    valkyrie: 1.2,
    goblin: 0.9,
  },
  archer_tower: {
    minion: 1.35,
    balloon: 1.25,
    goblin: 1.25,
    archer: 1.2,
    wall_breaker: 1.2,
  },
  mortar: {
    goblin: 1.45,
    barbarian: 1.4,
    archer: 1.35,
    wall_breaker: 1.3,
    giant: 0.85,
  },
  wizard_tower: {
    minion: 1.4,
    goblin: 1.35,
    barbarian: 1.25,
    archer: 1.25,
    balloon: 1.2,
  },
  air_defense: {
    balloon: 1.45,
    minion: 1.25,
  },
  hidden_tesla: {
    valkyrie: 1.3,
    giant: 1.25,
    balloon: 1.25,
    barbarian: 1.2,
  },
  town_hall: {
    hog_rider: 1.25,
    goblin: 1.25,
    wall_breaker: 1.2,
  },
};

export function getDefenseDamageMultiplier(
  buildingType: BuildingType | undefined,
  target: Pick<BattleTroop, 'type' | 'isHero'>
): { multiplier: number; relation: 'advantage' | 'resistance' | 'neutral' } {
  if (!buildingType || target.isHero) {
    return { multiplier: 1.0, relation: 'neutral' };
  }
  const mult = DEFENSE_TROOP_DAMAGE_MULTIPLIERS[buildingType]?.[target.type] ?? 1.0;
  const relation = mult > 1.05 ? 'advantage' : mult < 0.95 ? 'resistance' : 'neutral';
  return { multiplier: mult, relation };
}

export function calculateDefenseShotDamage(
  baseDamage: number,
  buildingType: BuildingType | undefined,
  target: Pick<BattleTroop, 'type' | 'isHero'>
): number {
  if (baseDamage <= 0) return 0;
  const { multiplier } = getDefenseDamageMultiplier(buildingType, target);
  return Math.max(1, Math.round(baseDamage * multiplier));
}

export function getClashRoyaleCardCost(card: ClashRoyaleCard): number {
  return card.cost;
}

export function buildClashRoyaleDeck(village: VillageState): ClashRoyaleCard[] {
  const th = Math.max(1, village.townHallLevel || 1);
  const barracksLv = village.buildings
    .filter((b) => b.type === 'barracks')
    .reduce((m, b) => Math.max(m, b.level), 1);
  const darkBarracksLv = village.buildings
    .filter((b) => b.type === 'dark_barracks')
    .reduce((m, b) => Math.max(m, b.level), 0);
  const spellFactoryLv = village.buildings
    .filter((b) => b.type === 'spell_factory')
    .reduce((m, b) => Math.max(m, b.level), 0);

  const deck: ClashRoyaleCard[] = [];
  const addedKeys = new Set<string>();
  const tryAddTroop = (t: TroopType) => {
    const key = `troop:${t}`;
    if (addedKeys.has(key) || deck.length >= 8) return;
    addedKeys.add(key);
    const meta = CLASH_ROYALE_TROOP_CARD_META[t];
    deck.push({ id: `cr_${t}`, kind: 'troop', type: t, cost: meta.cost, spawnCount: meta.spawnCount });
  };
  const tryAddSpell = (s: SpellType) => {
    const key = `spell:${s}`;
    if (addedKeys.has(key) || deck.length >= 8) return;
    addedKeys.add(key);
    deck.push({ id: `cr_${s}`, kind: 'spell', type: s, cost: CLASH_ROYALE_SPELL_COST[s] });
  };

  // Heroes if altars built
  const hasKingAltar = village.buildings.some(
    (b) => b.type === 'barbarian_king_altar' && b.level > 0 && b.upgradingToLevel === undefined
  );
  const hasQueenAltar = village.buildings.some(
    (b) => b.type === 'archer_queen_altar' && b.level > 0 && b.upgradingToLevel === undefined
  );
  if (hasKingAltar) {
    deck.push({ id: 'cr_king', kind: 'hero', heroType: 'barbarian_king', cost: 5 });
    addedKeys.add('hero:barbarian_king');
  }
  if (hasQueenAltar) {
    deck.push({ id: 'cr_queen', kind: 'hero', heroType: 'archer_queen', cost: 5 });
    addedKeys.add('hero:archer_queen');
  }

  // Player-unlocked dark/elixir troops & spells first
  if (darkBarracksLv >= 3 || th >= 6) tryAddTroop('valkyrie');
  if (darkBarracksLv >= 2 || th >= 5) tryAddTroop('hog_rider');
  if (darkBarracksLv >= 1 || th >= 5) tryAddTroop('minion');
  if (barracksLv >= 5 || th >= 4) tryAddTroop('balloon');
  if (spellFactoryLv >= 3 || th >= 4) tryAddSpell('lightning');
  if (spellFactoryLv >= 4 || th >= 5) tryAddSpell('freeze');
  if (spellFactoryLv >= 2 || th >= 3) tryAddSpell('rage');
  if (spellFactoryLv >= 1 || th >= 2) tryAddSpell('heal');

  // Core balanced staples to ensure exactly 8 cards
  const staples: Array<() => void> = [
    () => tryAddTroop('giant'),
    () => tryAddTroop('barbarian'),
    () => tryAddTroop('archer'),
    () => tryAddTroop('goblin'),
    () => tryAddTroop('valkyrie'),
    () => tryAddTroop('hog_rider'),
    () => tryAddTroop('minion'),
    () => tryAddSpell('heal'),
    () => tryAddSpell('rage'),
    () => tryAddSpell('lightning'),
    () => tryAddTroop('balloon'),
    () => tryAddTroop('wall_breaker'),
  ];
  for (const fn of staples) {
    if (deck.length >= 8) break;
    fn();
  }
  return deck.slice(0, 8);
}

function crCardToSelectedCard(card: ClashRoyaleCard | null | undefined): BattleState['selectedCard'] {
  if (!card) return null;
  if (card.kind === 'troop') return { kind: 'troop', type: card.type };
  if (card.kind === 'spell') return { kind: 'spell', type: card.type };
  return { kind: 'hero', heroType: card.heroType };
}

export function selectClashRoyaleHandCard(battle: BattleState, handIndex: number): boolean {
  if (!battle.isTroopBattleMode || !battle.crHand || handIndex < 0 || handIndex >= battle.crHand.length) {
    return false;
  }
  battle.crSelectedHandIndex = handIndex;
  battle.selectedCard = crCardToSelectedCard(battle.crHand[handIndex]);
  return true;
}

export function isValidClashRoyaleDeployPoint(
  battle: BattleState,
  card: ClashRoyaleCard | null,
  gx: number,
  gy: number
): boolean {
  if (gx < 0.5 || gy < 0.5 || gx > GRID_SIZE - 0.5 || gy > GRID_SIZE - 0.5) {
    return false;
  }
  if (!card || card.kind === 'spell') {
    return true;
  }
  // Cannot deploy directly into river channel
  if (gy > CR_RIVER_TOP - 0.15 && gy < CR_RIVER_BOTTOM + 0.15) {
    return false;
  }
  // Cannot drop directly on top of intact buildings
  for (const b of battle.buildings) {
    if (b.destroyed || isDecorationBuilding(b.type) || b.isHiddenTrap) continue;
    if (
      gx >= b.gx - 0.25 &&
      gx <= b.gx + b.size + 0.25 &&
      gy >= b.gy - 0.25 &&
      gy <= b.gy + b.size + 0.25
    ) {
      return false;
    }
  }
  // Default Blue territory: South half (gy >= 15.15)
  if (gy >= CR_RIVER_BOTTOM + 0.15) {
    return true;
  }
  // Unlocked North Pockets when corresponding Red Princess Tower falls
  const leftPrincessDown = battle.buildings.some(
    (b) => !b.friendlyTeam && b.isPrincessTower && b.crLane === 'left' && b.destroyed
  );
  const rightPrincessDown = battle.buildings.some(
    (b) => !b.friendlyTeam && b.isPrincessTower && b.crLane === 'right' && b.destroyed
  );
  if (leftPrincessDown && gx <= GRID_SIZE / 2 && gy >= 8.5) {
    return true;
  }
  if (rightPrincessDown && gx >= GRID_SIZE / 2 && gy >= 8.5) {
    return true;
  }
  return false;
}

export interface VFXPools {
  particles: Particle[];
  texts: FloatingText[];
  screenParticles: ScreenParticle[];
  particleCursor: number;
  textCursor: number;
  screenParticleCursor: number;
}

export function createVFXPools(
  maxParticles = 320,
  maxTexts = 96,
  maxScreenParticles = 160
): VFXPools {
  const particles: Particle[] = [];
  for (let i = 0; i < maxParticles; i++) {
    particles.push({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 3,
      color: '#ffffff',
      life: 0,
      maxLife: 1,
      gravity: 12,
    });
  }
  const texts: FloatingText[] = [];
  for (let i = 0; i < maxTexts; i++) {
    texts.push({
      active: false,
      x: 0,
      y: 0,
      vy: 0,
      anchorPx: 42,
      risePx: 0,
      riseSpeedPx: 32,
      jitterX: 0,
      scale: 1,
      kind: 'loot',
      text: '',
      color: '#ffffff',
      life: 0,
      maxLife: 1,
    });
  }
  const screenParticles: ScreenParticle[] = [];
  for (let i = 0; i < maxScreenParticles; i++) {
    screenParticles.push({
      active: false,
      kind: 'spark',
      nx: 0.5,
      ny: 0.5,
      vx: 0,
      vy: 0,
      size: 4,
      length: 0,
      angle: 0,
      spin: 0,
      color: '#fef08a',
      life: 0,
      maxLife: 1,
      alpha: 1,
    });
  }
  return {
    particles,
    texts,
    screenParticles,
    particleCursor: 0,
    textCursor: 0,
    screenParticleCursor: 0,
  };
}

export function spawnParticles(
  pools: VFXPools,
  gx: number,
  gy: number,
  count: number,
  color: string,
  speed = 2.6,
  size = 4,
  z = 0.4
) {
  for (let i = 0; i < count; i++) {
    const p = pools.particles[pools.particleCursor];
    pools.particleCursor = (pools.particleCursor + 1) % pools.particles.length;
    const angle = Math.random() * Math.PI * 2;
    const mag = (0.3 + Math.random() * 0.7) * speed;
    p.active = true;
    p.x = gx + (Math.random() - 0.5) * 0.4;
    p.y = gy + (Math.random() - 0.5) * 0.4;
    p.z = z;
    p.vx = Math.cos(angle) * mag;
    p.vy = Math.sin(angle) * mag;
    p.vz = 1.6 + Math.random() * 3.0;
    p.size = size * (0.7 + Math.random() * 0.6);
    p.color = color;
    p.life = 0;
    p.maxLife = 0.35 + Math.random() * 0.35;
    p.gravity = 9.5;
  }
}

export function spawnFloatingText(
  pools: VFXPools,
  gx: number,
  gy: number,
  text: string,
  color: string,
  options?: {
    anchorPx?: number;
    riseSpeedPx?: number;
    jitterX?: number;
    scale?: number;
    kind?: FloatingText['kind'];
    maxLife?: number;
  }
) {
  const t = pools.texts[pools.textCursor];
  pools.textCursor = (pools.textCursor + 1) % pools.texts.length;
  t.active = true;
  t.x = gx;
  t.y = gy;
  t.vy = 0;
  t.anchorPx = options?.anchorPx ?? 48;
  t.risePx = 0;
  t.riseSpeedPx = options?.riseSpeedPx ?? 34;
  t.jitterX = options?.jitterX ?? 0;
  t.scale = options?.scale ?? 1;
  t.kind = options?.kind ?? 'loot';
  t.text = text;
  t.color = color;
  t.life = 0;
  t.maxLife = options?.maxLife ?? 0.85;
}

const BUILDING_DAMAGE_ANCHOR_PX: Partial<Record<BuildingType, number>> = {
  town_hall: 112,
  archer_tower: 112,
  wizard_tower: 116,
  clan_castle: 102,
  army_camp: 92,
  barracks: 92,
  dark_barracks: 94,
  laboratory: 96,
  spell_factory: 92,
  gold_mine: 88,
  elixir_collector: 90,
  dark_elixir_drill: 92,
  gold_storage: 84,
  elixir_storage: 86,
  dark_elixir_storage: 88,
  air_defense: 86,
  cannon: 78,
  mortar: 82,
  hidden_tesla: 86,
  builders_hut: 72,
  barbarian_king_altar: 84,
  archer_queen_altar: 84,
  wall: 48,
  flag: 78,
  flower_bed: 44,
  statue: 96,
};

export function spawnDamageNumber(
  pools: VFXPools,
  gx: number,
  gy: number,
  amount: number,
  target:
    | { kind: 'building'; buildingType: BuildingType; isHeavy?: boolean }
    | { kind: 'troop'; isAir: boolean; isHeavy?: boolean }
): void {
  const dmg = Math.max(1, Math.round(amount));
  const jitterX = (Math.random() - 0.5) * (target.kind === 'building' ? 24 : 16);
  if (target.kind === 'building') {
    const anchorPx = BUILDING_DAMAGE_ANCHOR_PX[target.buildingType] ?? 82;
    const heavy = Boolean(target.isHeavy) || dmg >= 80;
    spawnFloatingText(pools, gx, gy, `-${dmg}`, heavy ? '#facc15' : '#fde047', {
      anchorPx,
      riseSpeedPx: 42,
      jitterX,
      scale: heavy ? 1.24 : 1.06,
      kind: 'damage_building',
      maxLife: 0.78,
    });
  } else {
    const anchorPx = target.isAir ? 68 : 36;
    const heavy = Boolean(target.isHeavy) || dmg >= 60;
    spawnFloatingText(pools, gx, gy, `-${dmg}`, '#fde047', {
      anchorPx,
      riseSpeedPx: 36,
      jitterX,
      scale: heavy ? 1.06 : 0.92,
      kind: 'damage_troop',
      maxLife: 0.7,
    });
  }
}

export interface FloatingDamageOverlayItem {
  id: string;
  text: string;
  color: string;
  kind: 'damage_building' | 'damage_troop';
  screenX: number;
  screenY: number;
  alpha: number;
  scale: number;
}

export function projectFloatingDamageTexts(
  pools: VFXPools,
  viewportWidth: number,
  viewportHeight: number,
  camera: CameraState
): FloatingDamageOverlayItem[] {
  const items: FloatingDamageOverlayItem[] = [];
  for (let i = 0; i < pools.texts.length; i++) {
    const t = pools.texts[i];
    if (!t.active) continue;
    if (t.kind !== 'damage_building' && t.kind !== 'damage_troop') continue;

    const wp = gridToWorld(t.x, t.y);
    const sp = worldToScreen(
      wp.x + t.jitterX,
      wp.y - t.anchorPx - t.risePx,
      viewportWidth,
      viewportHeight,
      camera
    );

    if (
      sp.x < -80 ||
      sp.x > viewportWidth + 80 ||
      sp.y < -80 ||
      sp.y > viewportHeight + 80
    ) {
      continue;
    }

    const progress = t.maxLife > 0 ? t.life / t.maxLife : 1;
    const alpha = progress < 0.65 ? 1 : Math.max(0, (1 - progress) / 0.35);
    const popScale =
      progress < 0.16 ? 1 + (1 - progress / 0.16) * 0.28 : 1;
    const zoomScale = Math.max(0.85, Math.min(1.2, camera.zoom));

    items.push({
      id: `fd_${i}_${Math.round(t.x * 10)}_${Math.round(t.y * 10)}`,
      text: t.text,
      color: t.color,
      kind: t.kind,
      screenX: sp.x,
      screenY: sp.y,
      alpha,
      scale: t.scale * popScale * zoomScale,
    });
  }
  return items;
}

export function spawnTroopBattleFormation(
  army: Array<{ type: TroopType; level: number; count: number }>,
  startSeq: number,
  enemyKingLv?: number,
  enemyQueenLv?: number
): { troops: BattleTroop[]; nextSeq: number } {
  let seq = startSeq;
  const troops: BattleTroop[] = [];
  const heavyTypes = new Set<TroopType>(['giant', 'valkyrie', 'barbarian', 'hog_rider', 'wall_breaker']);
  const heavyList: Array<{ type: TroopType; level: number }> = [];
  const lightList: Array<{ type: TroopType; level: number }> = [];

  for (const group of army) {
    for (let c = 0; c < group.count; c++) {
      if (heavyTypes.has(group.type)) {
        heavyList.push({ type: group.type, level: group.level });
      } else {
        lightList.push({ type: group.type, level: group.level });
      }
    }
  }

  // Frontline heavy melee (y: 10.6 to 12.8, facing player downwards, well in front of y=1..8 artillery line)
  heavyList.forEach((unit, idx) => {
    const def = TROOP_CATALOG[unit.type];
    const lvStats = getTroopLevelStats(unit.type, unit.level);
    const row = Math.floor(idx / 11);
    const col = idx % 11;
    const x = 6.0 + col * 1.5 + (row % 2) * 0.75;
    const y = 10.6 + row * 1.05;
    troops.push({
      id: `def_troop_${seq++}`,
      type: unit.type,
      x: Math.max(2, Math.min(GRID_SIZE - 2, x)),
      y: Math.max(2, Math.min(GRID_SIZE - 2, y)),
      hp: lvStats.hp,
      maxHp: lvStats.hp,
      isAir: def.isAir,
      targetId: null,
      attackCooldown: 0.15 + (idx % 5) * 0.1,
      walkPhase: (seq * 0.7) % (Math.PI * 2),
      facingX: 0,
      facingY: 1,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      level: unit.level,
      defendingTeam: true,
    });
  });

  // Backline light/ranged/air units (y: 8.9 to 10.2, clear of y=1..8 defense towers)
  lightList.forEach((unit, idx) => {
    const def = TROOP_CATALOG[unit.type];
    const lvStats = getTroopLevelStats(unit.type, unit.level);
    const row = Math.floor(idx / 11);
    const col = idx % 11;
    const x = 6.5 + col * 1.45 + (row % 2) * 0.7;
    const y = 8.9 + row * 0.85;
    troops.push({
      id: `def_troop_${seq++}`,
      type: unit.type,
      x: Math.max(2, Math.min(GRID_SIZE - 2, x)),
      y: Math.max(2, Math.min(GRID_SIZE - 2, y)),
      hp: lvStats.hp,
      maxHp: lvStats.hp,
      isAir: def.isAir,
      targetId: null,
      attackCooldown: 0.2 + (idx % 4) * 0.12,
      walkPhase: (seq * 0.8) % (Math.PI * 2),
      facingX: 0,
      facingY: 1,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      level: unit.level,
      defendingTeam: true,
    });
  });

  if (enemyKingLv) {
    const kStats = getHeroKingStats(enemyKingLv);
    troops.push({
      id: `def_hero_king_${seq++}`,
      type: 'barbarian',
      x: 12.5,
      y: 9.8,
      hp: kStats.hp,
      maxHp: kStats.hp,
      isAir: false,
      targetId: null,
      attackCooldown: 0.2,
      walkPhase: 0,
      facingX: 0,
      facingY: 1,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      level: enemyKingLv,
      isHero: true,
      heroKind: 'barbarian_king',
      defendingTeam: true,
    });
  }

  if (enemyQueenLv) {
    const qStats = getHeroQueenStats(enemyQueenLv);
    troops.push({
      id: `def_hero_queen_${seq++}`,
      type: 'archer',
      x: 15.5,
      y: 8.9,
      hp: qStats.hp,
      maxHp: qStats.hp,
      isAir: false,
      targetId: null,
      attackCooldown: 0.2,
      walkPhase: 0,
      facingX: 0,
      facingY: 1,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      level: enemyQueenLv,
      isHero: true,
      heroKind: 'archer_queen',
      defendingTeam: true,
    });
  }

  return { troops, nextSeq: seq };
}

export function createBattleState(params: {
  targetName: string;
  targetTH: number;
  isCampaign: boolean;
  campaignStageId?: number;
  rewardGold: number;
  rewardElixir: number;
  rewardDarkElixir?: number;
  isFriendlyChallenge?: boolean;
  isClanWar?: boolean;
  clanWarTargetId?: string;
  clanWarTargetRank?: number;
  isOnlinePvp?: boolean;
  onlineTargetUid?: string;
  isTrial?: boolean;
  trialStageId?: number;
  trialModifier?: TrialModifierId;
  trialBlessing?: TrialBlessingId;
  equippedRelicId?: WarRelicId;
  equippedRelicLevel?: number;
  layout: Array<{ type: BuildingType; level: number; gx: number; gy: number }>;
  playerVillage: VillageState;
  isExpedition?: boolean;
  expeditionNodeId?: string;
  expeditionNodeType?: ExpeditionNodeType;
  expeditionRewardDust?: number;
  expeditionRewardEquipmentShards?: number;
  expeditionDifficultyMultiplier?: number;
  expeditionEliteTowerBuff?: ExpeditionEliteTowerBuff;
  expeditionBossSpec?: ExpeditionBossSpec;
  expeditionBlessings?: ExpeditionBlessingId[];
  isSymmetricClashArena?: boolean;
  isTroopBattleMode?: boolean;
  troopBattleStageId?: number;
  troopBattleArmy?: Array<{ type: TroopType; level: number; count: number }>;
  troopBattleHeroKingLevel?: number;
  troopBattleHeroQueenLevel?: number;
  crDeck?: ClashRoyaleCard[];
}): BattleState {
  const troopBattlePreset = params.isTroopBattleMode
    ? TROOP_BATTLE_STAGES.find((s) => s.id === params.troopBattleStageId)
    : undefined;

  let effectiveLayout: Array<{
    type: BuildingType;
    level: number;
    gx: number;
    gy: number;
    friendlyTeam?: boolean;
    isKingTower?: boolean;
    isPrincessTower?: boolean;
    crLane?: 'left' | 'right' | 'center';
  }>;

  if (params.isTroopBattleMode) {
    const rawNorth = (params.layout.length > 0 ? params.layout : (troopBattlePreset?.defenses ?? [])).filter(
      (b) => b.type !== 'wall' && !isTrapBuildingType(b.type)
    );
    const northList: typeof effectiveLayout = rawNorth.map((b) => {
      const isLeftPrincess = b.gx <= 10 && b.gy >= 5 && b.gy <= 8 && b.type === 'archer_tower';
      const isRightPrincess = b.gx >= 17 && b.gy >= 5 && b.gy <= 8 && b.type === 'archer_tower';
      return {
        ...b,
        friendlyTeam: false,
        isPrincessTower: isLeftPrincess || isRightPrincess,
        crLane: isLeftPrincess ? 'left' : isRightPrincess ? 'right' : 'center',
      };
    });
    if (!northList.some((b) => b.isPrincessTower && b.crLane === 'left')) {
      northList.push({
        type: 'archer_tower',
        level: Math.max(1, Math.min(6, params.targetTH)),
        gx: 6,
        gy: 6,
        friendlyTeam: false,
        isPrincessTower: true,
        crLane: 'left',
      });
    }
    if (!northList.some((b) => b.isPrincessTower && b.crLane === 'right')) {
      northList.push({
        type: 'archer_tower',
        level: Math.max(1, Math.min(6, params.targetTH)),
        gx: 19,
        gy: 6,
        friendlyTeam: false,
        isPrincessTower: true,
        crLane: 'right',
      });
    }
    if (!northList.some((b) => b.type === 'town_hall')) {
      northList.push({
        type: 'town_hall',
        level: Math.max(1, params.targetTH),
        gx: 12,
        gy: 1,
        friendlyTeam: false,
        isKingTower: true,
        crLane: 'center',
      });
    } else {
      for (const b of northList) {
        if (b.type === 'town_hall') {
          b.isKingTower = true;
          b.crLane = 'center';
        }
      }
    }
    // Mirror North Red Towers onto South Blue side symmetrically across y = 14
    const southList: typeof effectiveLayout = northList.map((b) => {
      const size = BUILDING_CATALOG[b.type].size;
      const mirrorGy = GRID_SIZE - b.gy - size;
      return {
        ...b,
        gy: mirrorGy,
        friendlyTeam: true,
      };
    });
    effectiveLayout = [...northList, ...southList];
  } else {
    effectiveLayout = params.layout;
  }

  const expNode =
    params.isExpedition && params.expeditionNodeId
      ? params.playerVillage.expeditionState?.nodes?.[params.expeditionNodeId]
      : undefined;
  const expNodeType = params.expeditionNodeType ?? expNode?.type;
  const expDiffMult = params.isExpedition
    ? Math.max(
        1,
        params.expeditionDifficultyMultiplier ??
          expNode?.difficultyMultiplier ??
          params.playerVillage.expeditionState?.difficultyMultiplier ??
          1
      )
    : 1;
  const expEliteBuff =
    params.isExpedition &&
    (expNodeType === 'elite' || Boolean(params.expeditionEliteTowerBuff))
      ? params.expeditionEliteTowerBuff ??
        expNode?.eliteTowerBuff ??
        getExpeditionEliteTowerBuff(expNode?.floor ?? 3)
      : undefined;
  const expBossSpec =
    params.isExpedition &&
    (expNodeType === 'boss' || Boolean(params.expeditionBossSpec))
      ? params.expeditionBossSpec ??
        expNode?.bossSpec ??
        getExpeditionBossForSeed(1, params.targetTH)
      : undefined;
  const expShards = params.isExpedition
    ? params.expeditionRewardEquipmentShards ??
      expNode?.rewardEquipmentShards ??
      (expNodeType === 'boss' ? Math.max(3, Math.round(3 * expDiffMult)) : 0)
    : 0;
  const rewardDarkElixir = Math.max(0, Math.round(params.rewardDarkElixir ?? 0));
  const resolvedRelic = params.equippedRelicId
    ? { id: params.equippedRelicId, level: Math.max(1, params.equippedRelicLevel ?? 1) }
    : getEquippedRelic(params.playerVillage);

  // Distribute loot across TH + resource buildings (Troop Battle Mode awards loot proportionally across towers/crowns)
  const lootGoldHolders = params.isTroopBattleMode
    ? []
    : effectiveLayout.filter(
        (b) => b.type === 'town_hall' || b.type === 'gold_mine' || b.type === 'gold_storage'
      );
  const lootElixirHolders = params.isTroopBattleMode
    ? []
    : effectiveLayout.filter(
        (b) => b.type === 'town_hall' || b.type === 'elixir_collector' || b.type === 'elixir_storage'
      );
  const lootDarkHolders = params.isTroopBattleMode
    ? []
    : effectiveLayout.filter(
        (b) =>
          b.type === 'town_hall' ||
          b.type === 'dark_elixir_drill' ||
          b.type === 'dark_elixir_storage'
      );

  const goldPerHolder =
    lootGoldHolders.length > 0 ? Math.floor(params.rewardGold / lootGoldHolders.length) : 0;
  const elixirPerHolder =
    lootElixirHolders.length > 0 ? Math.floor(params.rewardElixir / lootElixirHolders.length) : 0;
  const darkPerHolder =
    lootDarkHolders.length > 0 ? Math.floor(rewardDarkElixir / lootDarkHolders.length) : 0;

  let goldRemainder = params.rewardGold - goldPerHolder * lootGoldHolders.length;
  let elixirRemainder = params.rewardElixir - elixirPerHolder * lootElixirHolders.length;
  let darkRemainder = rewardDarkElixir - darkPerHolder * lootDarkHolders.length;

  const buildings: BattleBuilding[] = effectiveLayout.map((item, idx) => {
    const def = BUILDING_CATALOG[item.type];
    const lvStats = def.levels[Math.min(item.level, def.levels.length) - 1] ?? def.levels[0];
    let lootGold = 0;
    let lootElixir = 0;
    let lootDark = 0;
    if (!params.isTroopBattleMode) {
      if (item.type === 'town_hall' || item.type === 'gold_mine' || item.type === 'gold_storage') {
        lootGold = goldPerHolder + (goldRemainder > 0 ? goldRemainder-- : 0);
        if (goldRemainder < 0) goldRemainder = 0;
      }
      if (
        item.type === 'town_hall' ||
        item.type === 'elixir_collector' ||
        item.type === 'elixir_storage'
      ) {
        lootElixir = elixirPerHolder + (elixirRemainder > 0 ? elixirRemainder-- : 0);
        if (elixirRemainder < 0) elixirRemainder = 0;
      }
      if (
        item.type === 'town_hall' ||
        item.type === 'dark_elixir_drill' ||
        item.type === 'dark_elixir_storage'
      ) {
        lootDark = darkPerHolder + (darkRemainder > 0 ? darkRemainder-- : 0);
        if (darkRemainder < 0) darkRemainder = 0;
      }
      if (idx === 0 && lootGoldHolders.length === 0) {
        lootGold = params.rewardGold;
      }
    }

    const hpMult =
      params.trialModifier === 'gold_vault' &&
      (item.type === 'gold_storage' ||
        item.type === 'elixir_storage' ||
        item.type === 'dark_elixir_storage')
        ? 1.4
        : params.trialModifier === 'iron_fortress' && item.type === 'wall'
          ? 1.8
          : 1;
    const eliteTowerHpMult =
      expEliteBuff && isDefenseBuilding(item.type)
        ? 1 + expEliteBuff.hpBonusPercent / 100
        : 1;
    const finalHp = Math.round(lvStats.hp * hpMult * expDiffMult * eliteTowerHpMult);

    return {
      id: `${item.friendlyTeam ? 'pb' : 'eb'}_${idx}_${item.type}`,
      type: item.type,
      level: item.level,
      gx: item.gx,
      gy: item.gy,
      size: def.size,
      hp: finalHp,
      maxHp: finalHp,
      destroyed: false,
      lootGold,
      lootElixir,
      lootDarkElixir: lootDark,
      attackCooldown: 0.4 + (idx % 3) * 0.15,
      turretAngle: item.friendlyTeam ? -Math.PI / 2 : Math.PI / 2,
      hitFlashTimer: 0,
      fireRecoilTimer: 0,
      windupTimer: 0,
      isHiddenTrap: isTrapBuildingType(item.type),
      isHiddenDefense: isHiddenDefenseType(item.type),
      revealed: false,
      triggered: false,
      triggerAnimTimer: 0,
      frozenTimer: 0,
      stunTimer: 0,
      friendlyTeam: item.friendlyTeam,
      isKingTower: item.isKingTower,
      isPrincessTower: item.isPrincessTower,
      crLane: item.crLane,
    };
  });

  // Ensure exact loot totals for standard building-based modes
  if (!params.isTroopBattleMode) {
    const sumGold = buildings.reduce((s, b) => s + b.lootGold, 0);
    const sumElixir = buildings.reduce((s, b) => s + b.lootElixir, 0);
    const sumDark = buildings.reduce((s, b) => s + (b.lootDarkElixir ?? 0), 0);
    if (buildings.length > 0 && sumGold !== params.rewardGold) {
      buildings[0].lootGold += params.rewardGold - sumGold;
    }
    if (buildings.length > 0 && sumElixir !== params.rewardElixir) {
      buildings[0].lootElixir += params.rewardElixir - sumElixir;
    }
    if (buildings.length > 0 && sumDark !== rewardDarkElixir) {
      buildings[0].lootDarkElixir = (buildings[0].lootDarkElixir ?? 0) + (rewardDarkElixir - sumDark);
    }
  }

  // Check Barbarian King & Archer Queen availability
  const nowMs = Date.now();
  const kingAltar = params.playerVillage.buildings.find(
    (b) => b.type === 'barbarian_king_altar' && b.level > 0 && b.upgradingToLevel === undefined
  );
  const kingRecovering = Boolean(
    params.playerVillage.barbarianKing?.recoveringUntilMs &&
      params.playerVillage.barbarianKing.recoveringUntilMs > nowMs
  );
  let hasHeroKing = Boolean(kingAltar && (!kingRecovering || params.isExpedition));
  const heroKingLevel = kingAltar
    ? (params.playerVillage.barbarianKing?.level ?? kingAltar.level)
    : 1;

  const queenAltar = params.playerVillage.buildings.find(
    (b) => b.type === 'archer_queen_altar' && b.level > 0 && b.upgradingToLevel === undefined
  );
  const queenRecovering = Boolean(
    params.playerVillage.archerQueen?.recoveringUntilMs &&
      params.playerVillage.archerQueen.recoveringUntilMs > nowMs
  );
  let hasHeroQueen = Boolean(queenAltar && (!queenRecovering || params.isExpedition));
  const heroQueenLevel = queenAltar
    ? (params.playerVillage.archerQueen?.level ?? queenAltar.level)
    : 1;

  let heroKingStartingHpPercent = 100;
  let heroQueenStartingHpPercent = 100;

  if (params.isExpedition && params.playerVillage.expeditionState) {
    heroKingStartingHpPercent = params.playerVillage.expeditionState.heroKingHpPercent ?? 100;
    heroQueenStartingHpPercent = params.playerVillage.expeditionState.heroQueenHpPercent ?? 100;
    if (heroKingStartingHpPercent <= 0) hasHeroKing = false;
    if (heroQueenStartingHpPercent <= 0) hasHeroQueen = false;
  }

  const initialLayout = effectiveLayout.map((item) => ({
    type: item.type,
    level: item.level,
    gx: item.gx,
    gy: item.gy,
  }));

  const availReinforcements: Partial<Record<TroopType, number>> = {
    ...(params.playerVillage.clanReinforcements ?? {}),
  };
  const expArmy = params.isExpedition ? params.playerVillage.expeditionState?.expeditionArmy : undefined;
  const initialTroops: Record<TroopType, number> = {
    barbarian: expArmy ? (expArmy.barbarian ?? 0) : (params.playerVillage.army?.barbarian ?? 0),
    archer: expArmy ? (expArmy.archer ?? 0) : (params.playerVillage.army?.archer ?? 0),
    giant: expArmy ? (expArmy.giant ?? 0) : (params.playerVillage.army?.giant ?? 0),
    goblin: expArmy ? (expArmy.goblin ?? 0) : (params.playerVillage.army?.goblin ?? 0),
    wall_breaker: expArmy ? (expArmy.wall_breaker ?? 0) : (params.playerVillage.army?.wall_breaker ?? 0),
    balloon: expArmy ? (expArmy.balloon ?? 0) : (params.playerVillage.army?.balloon ?? 0),
    minion: expArmy ? (expArmy.minion ?? 0) : (params.playerVillage.army?.minion ?? 0),
    hog_rider: expArmy ? (expArmy.hog_rider ?? 0) : (params.playerVillage.army?.hog_rider ?? 0),
    valkyrie: expArmy ? (expArmy.valkyrie ?? 0) : (params.playerVillage.army?.valkyrie ?? 0),
  };
  const initialReinforcements: Partial<Record<TroopType, number>> = { ...availReinforcements };
  const expSpells = params.isExpedition ? params.playerVillage.expeditionState?.expeditionSpells : undefined;
  const initialSpells: Record<SpellType, number> = {
    heal: expSpells ? (expSpells.heal ?? 0) : (params.playerVillage.spells?.heal ?? 0),
    rage: expSpells ? (expSpells.rage ?? 0) : (params.playerVillage.spells?.rage ?? 0),
    lightning: expSpells ? (expSpells.lightning ?? 0) : (params.playerVillage.spells?.lightning ?? 0),
    jump: expSpells ? (expSpells.jump ?? 0) : (params.playerVillage.spells?.jump ?? 0),
    freeze: expSpells ? (expSpells.freeze ?? 0) : (params.playerVillage.spells?.freeze ?? 0),
  };
  if (params.trialModifier === 'wind_rush') {
    initialSpells.heal += 1;
  }
  if (params.trialBlessing === 'arcane_surge') {
    initialSpells.rage += 1;
    initialSpells.freeze += 1;
  }

  // Pick initial selected card after resolving expedition / trial rosters
  let selectedCard: BattleState['selectedCard'] = null;
  for (const t of TROOP_ORDER) {
    if ((initialTroops[t] ?? 0) > 0) {
      selectedCard = { kind: 'troop', type: t };
      break;
    }
  }
  if (!selectedCard) {
    for (const t of TROOP_ORDER) {
      if ((availReinforcements[t] ?? 0) > 0) {
        selectedCard = { kind: 'reinforcement', type: t };
        break;
      }
    }
  }
  if (!selectedCard && hasHeroKing) {
    selectedCard = { kind: 'hero', heroType: 'barbarian_king' };
  } else if (!selectedCard && hasHeroQueen) {
    selectedCard = { kind: 'hero', heroType: 'archer_queen' };
  }
  if (!selectedCard) {
    for (const s of SPELL_ORDER) {
      if ((initialSpells[s] ?? 0) > 0) {
        selectedCard = { kind: 'spell', type: s };
        break;
      }
    }
  }
  const troopLevels: Record<TroopType, number> = {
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
  for (const t of TROOP_ORDER) {
    const lv = params.playerVillage.troopLevels?.[t] ?? 1;
    troopLevels[t] = Math.max(1, Math.floor(lv));
  }
  const spellLevels: Record<SpellType, number> = {
    heal: 1,
    rage: 1,
    lightning: 1,
    jump: 1,
    freeze: 1,
  };
  for (const s of SPELL_ORDER) {
    const lv = params.playerVillage.spellLevels?.[s] ?? 1;
    spellLevels[s] = Math.max(1, Math.min(MAX_SPELL_LEVEL, Math.floor(lv)));
  }

  let nextEntitySeq = 1;
  const initialFieldTroops: BattleTroop[] = [];
  if (params.isFriendlyChallenge || params.trialModifier === 'boss_citadel') {
    const bossKingAltar = buildings.find((b) => b.type === 'barbarian_king_altar' && b.level > 0);
    const bossQueenAltar = buildings.find((b) => b.type === 'archer_queen_altar' && b.level > 0);
    if (
      (params.trialModifier === 'boss_citadel' && bossKingAltar) ||
      (params.isFriendlyChallenge && kingAltar && !params.playerVillage.barbarianKing?.isSleeping)
    ) {
      const kAnchor = params.trialModifier === 'boss_citadel' ? bossKingAltar! : kingAltar!;
      const kLv = params.trialModifier === 'boss_citadel' ? kAnchor.level : heroKingLevel;
      const kStats = getHeroKingStats(kLv);
      initialFieldTroops.push({
        id: `def_hero_king_${nextEntitySeq++}`,
        type: 'barbarian',
        x: kAnchor.gx + 1.5,
        y: kAnchor.gy + 1.5,
        hp: kStats.hp,
        maxHp: kStats.hp,
        isAir: false,
        targetId: null,
        attackCooldown: 0.25,
        walkPhase: 0,
        facingX: 1,
        facingY: 0,
        hitFlashTimer: 0,
        attackAnimTimer: 0,
        koTimer: 0,
        dead: false,
        rageTimer: 0,
        healTimer: 0,
        level: kLv,
        isHero: true,
        heroKind: 'barbarian_king',
        defendingTeam: true,
      });
    }
    if (
      (params.trialModifier === 'boss_citadel' && bossQueenAltar) ||
      (params.isFriendlyChallenge && queenAltar && !params.playerVillage.archerQueen?.isSleeping)
    ) {
      const qAnchor = params.trialModifier === 'boss_citadel' ? bossQueenAltar! : queenAltar!;
      const qLv = params.trialModifier === 'boss_citadel' ? qAnchor.level : heroQueenLevel;
      const qStats = getHeroQueenStats(qLv);
      initialFieldTroops.push({
        id: `def_hero_queen_${nextEntitySeq++}`,
        type: 'archer',
        x: qAnchor.gx + 1.5,
        y: qAnchor.gy + 1.5,
        hp: qStats.hp,
        maxHp: qStats.hp,
        isAir: false,
        targetId: null,
        attackCooldown: 0.25,
        walkPhase: 0,
        facingX: -1,
        facingY: 0,
        hitFlashTimer: 0,
        attackAnimTimer: 0,
        koTimer: 0,
        dead: false,
        rageTimer: 0,
        healTimer: 0,
        level: qLv,
        isHero: true,
        heroKind: 'archer_queen',
        defendingTeam: true,
      });
    }
  }

  // Spawn Expedition Boss with unique active skill for Dungeon Boss nodes
  if (expBossSpec) {
    const thBld = buildings.find((b) => b.type === 'town_hall') ?? buildings[0];
    const bossX = thBld
      ? Math.min(GRID_SIZE - 1.5, Math.max(1.5, thBld.gx + thBld.size + 0.5))
      : GRID_SIZE / 2;
    const bossY = thBld
      ? Math.min(GRID_SIZE - 1.5, Math.max(1.5, thBld.gy + thBld.size / 2))
      : GRID_SIZE / 2;
    const bossHp = Math.round(expBossSpec.baseHp * expDiffMult);
    const bossDps = Math.round(expBossSpec.baseDps * expDiffMult);
    initialFieldTroops.push({
      id: `exp_boss_${nextEntitySeq++}`,
      type: expBossSpec.troopType,
      x: bossX,
      y: bossY,
      hp: bossHp,
      maxHp: bossHp,
      isAir: false,
      targetId: null,
      attackCooldown: 0.25,
      walkPhase: 0,
      facingX: -1,
      facingY: 0,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      level: Math.max(1, params.targetTH),
      defendingTeam: true,
      isExpeditionBoss: true,
      bossId: expBossSpec.id,
      bossName: expBossSpec.name,
      bossSkillName: expBossSpec.skillName,
      bossSkillCooldown: Number((expBossSpec.cooldownSec * 0.45).toFixed(2)),
      bossSkillInterval: expBossSpec.cooldownSec,
      bossSkillDps: bossDps,
    });
  }

  // Clash Royale Troop Battle Mode starts clean on the 2-sided arena (no pre-dropped waves; both sides spend Elixir in real time!)
  const crDeck: ClashRoyaleCard[] | undefined = params.isTroopBattleMode
    ? (params.crDeck && params.crDeck.length >= 5
        ? params.crDeck.map((c) => ({ ...c }))
        : buildClashRoyaleDeck(params.playerVillage))
    : undefined;
  const crHand = crDeck ? crDeck.slice(0, 4) : undefined;
  const crNextCard = crDeck ? (crDeck[4] ?? null) : undefined;
  const crDeckQueue = crDeck ? crDeck.slice(5) : undefined;
  const effectiveSelectedCard = params.isTroopBattleMode && crHand?.[0]
    ? crCardToSelectedCard(crHand[0])
    : selectedCard;

  const enemyGarrison: Array<{ type: TroopType; level: number }> = [];
  let enemyGarrisonAnchor: { gx: number; gy: number } | undefined;
  const nonWallCount = buildings.filter(
    (b) => b.type !== 'wall' && !isDecorationBuilding(b.type) && !b.isHiddenTrap
  ).length;
  const hasClanCastle = buildings.some((b) => b.type === 'clan_castle' && !b.destroyed);
  const allowGarrison =
    !params.isTroopBattleMode &&
    !params.isFriendlyChallenge &&
    params.targetTH >= 2 &&
    !(params.isCampaign && (params.campaignStageId ?? 0) <= 1) &&
    (hasClanCastle || nonWallCount >= 6);
  if (allowGarrison) {
    const anchorBld =
      buildings.find((b) => b.type === 'clan_castle' && !b.destroyed) ??
      buildings.find((b) => b.type === 'town_hall' && !b.destroyed);
    if (anchorBld) {
      enemyGarrisonAnchor = {
        gx: anchorBld.gx + anchorBld.size / 2,
        gy: anchorBld.gy + anchorBld.size / 2,
      };
      if (params.targetTH <= 2) {
        enemyGarrison.push(
          { type: 'archer', level: 1 },
          { type: 'archer', level: 1 },
          { type: 'barbarian', level: 1 }
        );
      } else if (params.targetTH === 3) {
        enemyGarrison.push(
          { type: 'archer', level: 1 },
          { type: 'archer', level: 1 },
          { type: 'barbarian', level: 1 },
          { type: 'barbarian', level: 1 }
        );
      } else if (params.targetTH === 4) {
        enemyGarrison.push(
          { type: 'archer', level: 2 },
          { type: 'archer', level: 2 },
          { type: 'valkyrie', level: 1 },
          { type: 'barbarian', level: 2 }
        );
      } else {
        enemyGarrison.push(
          { type: 'archer', level: 2 },
          { type: 'archer', level: 2 },
          { type: 'archer', level: 2 },
          { type: 'valkyrie', level: 2 },
          { type: 'minion', level: 2 },
          { type: 'minion', level: 2 }
        );
      }
      if (params.isClanWar || params.isTrial) {
        enemyGarrison.push({
          type: params.targetTH >= 4 ? 'valkyrie' : 'archer',
          level: Math.min(3, Math.max(1, params.targetTH - 1)),
        });
      }
    }
  }

  return {
    targetName: params.targetName,
    targetTH: params.targetTH,
    isCampaign: params.isCampaign,
    campaignStageId: params.campaignStageId,
    isFriendlyChallenge: Boolean(params.isFriendlyChallenge),
    isClanWar: Boolean(params.isClanWar),
    clanWarTargetId: params.clanWarTargetId,
    clanWarTargetRank: params.clanWarTargetRank,
    isOnlinePvp: Boolean(params.isOnlinePvp),
    onlineTargetUid: params.onlineTargetUid,
    isTrial: Boolean(params.isTrial),
    trialStageId: params.trialStageId,
    trialPreviouslyCleared: Boolean(
      params.isTrial &&
        params.trialStageId !== undefined &&
        (params.playerVillage.clearedTrialStages ?? []).includes(params.trialStageId)
    ),
    trialModifier: params.trialModifier,
    trialBlessing: params.trialBlessing,
    trialStormTriggered: false,
    equippedRelicId: resolvedRelic.id,
    equippedRelicLevel: resolvedRelic.level,
    relicHornChargesLeft:
      resolvedRelic.id === 'vanguard_horn'
        ? getWarRelicVanguardCharges(resolvedRelic.level)
        : 0,
    relicStormMilestonesTriggered: [],
    activeFlare: null,
    flareCooldownSec: 0,
    enemyGarrison,
    enemyGarrisonReleased: false,
    enemyGarrisonAnchor,
    momentum: 0,
    comboCount: 0,
    comboTimer: 0,
    maxCombo: 0,
    thOverloadTriggered: false,
    defenseOverdriveTimer: 0,
    combatBanner: params.isTroopBattleMode
      ? { text: '⚔️ 皇室双桥对决开始！积攒圣水派出卡牌夺取三冠！', tone: 'gold', timer: 3.5 }
      : null,
    phase: params.isTroopBattleMode ? 'fighting' : 'scouting',
    timeRemainingSec: 180,
    scoutTimeSec: params.isTroopBattleMode ? 0 : 30,
    elapsedSec: 0,
    buildings,
    troops: initialFieldTroops,
    projectiles: [],
    spells: [],
    availableTroops: { ...initialTroops },
    availableReinforcements: availReinforcements,
    availableSpells: { ...initialSpells },
    troopLevels,
    spellLevels,
    troopsDeployed: {},
    reinforcementsDeployed: {},
    spellsUsed: {},
    selectedCard: effectiveSelectedCard,
    lootGold: 0,
    lootElixir: 0,
    lootDarkElixir: 0,
    totalLootGold: params.rewardGold,
    totalLootElixir: params.rewardElixir,
    totalLootDarkElixir: rewardDarkElixir,
    destructionPercent: 0,
    townHallDestroyed: false,
    stars: 0,
    hitstopTimer: 0,
    cameraTrauma: 0,
    endBeatTimer: 0,
    initialLayout: effectiveLayout
      .filter((b) => !b.friendlyTeam)
      .map((item) => ({ type: item.type, level: item.level, gx: item.gx, gy: item.gy })),
    initialTroops,
    initialReinforcements,
    initialSpells,
    replayEvents: [],
    nextEntitySeq,
    hasHeroKing,
    heroKingLevel,
    heroKingDeployed: false,
    heroKingAbilityAvailable: false,
    heroKingAbilityUsed: false,
    hasHeroQueen,
    heroQueenLevel,
    heroQueenDeployed: false,
    heroQueenAbilityAvailable: false,
    heroQueenAbilityUsed: false,
    isExpedition: Boolean(params.isExpedition),
    expeditionNodeId: params.expeditionNodeId,
    expeditionNodeType: expNodeType,
    expeditionRewardDust: params.expeditionRewardDust,
    expeditionRewardEquipmentShards: expShards > 0 ? expShards : undefined,
    expeditionDifficultyMultiplier: params.isExpedition ? expDiffMult : undefined,
    expeditionEliteTowerBuff: expEliteBuff,
    expeditionBossSpec: expBossSpec,
    expeditionBlessings:
      params.expeditionBlessings ?? params.playerVillage.expeditionState?.activeBlessings,
    heroEquipment: params.playerVillage.heroEquipment,
    dualHeroSynergyCharge: 0,
    dualHeroSynergyActiveTimer: 0,
    dualHeroSynergyUsedCount: 0,
    heroKingStartingHpPercent,
    heroQueenStartingHpPercent,
    isSymmetricClashArena: Boolean(params.isSymmetricClashArena),
    isTroopBattleMode: Boolean(params.isTroopBattleMode),
    troopBattleStageId: params.troopBattleStageId,
    totalEnemyTroops: params.isTroopBattleMode
      ? buildings.filter((b) => !b.friendlyTeam).length
      : undefined,
    troopBattleArmy: params.troopBattleArmy ?? troopBattlePreset?.enemyArmy,
    crPlayerElixir: params.isTroopBattleMode ? CR_START_ELIXIR : undefined,
    crEnemyElixir: params.isTroopBattleMode ? CR_START_ELIXIR : undefined,
    crMaxElixir: params.isTroopBattleMode ? CR_MAX_ELIXIR : undefined,
    crDoubleElixir: false,
    crOvertime: false,
    crPlayerCrowns: 0,
    crEnemyCrowns: 0,
    crHand,
    crNextCard,
    crDeckQueue,
    crInitialDeck: crDeck ? crDeck.map((c) => ({ ...c })) : undefined,
    crSelectedHandIndex: params.isTroopBattleMode ? 0 : undefined,
    crEnemyAiCooldown: params.isTroopBattleMode ? 1.8 : undefined,
    crEnemySpawnIndex: 0,
  };
}

/**
 * Checks whether (gx, gy) is inside the outer grass field and outside every intact visible building's 1-tile red buffer.
 * Hidden traps and unrevealed Hidden Teslas do NOT reveal red deploy buffer zones.
 */
export function isValidDeployPoint(
  gx: number,
  gy: number,
  buildings: BattleBuilding[]
): boolean {
  if (gx < -1.5 || gy < -1.5 || gx > GRID_SIZE + 1.5 || gy > GRID_SIZE + 1.5) {
    return false;
  }
  for (const b of buildings) {
    if (b.destroyed || isDecorationBuilding(b.type)) continue;
    if (b.isHiddenTrap && !b.triggered) continue;
    if (b.isHiddenDefense && !b.revealed) continue;
    const pad = 0.85;
    if (
      gx >= b.gx - pad &&
      gx <= b.gx + b.size + pad &&
      gy >= b.gy - pad &&
      gy <= b.gy + b.size + pad
    ) {
      return false;
    }
  }
  return true;
}

export function calculateBattleStars(
  destructionPercent: number,
  townHallDestroyed: boolean
): number {
  let stars = 0;
  if (destructionPercent >= 50) stars += 1;
  if (townHallDestroyed) stars += 1;
  if (destructionPercent >= 100) stars += 1;
  return stars;
}

export function isDefenseBuilding(type: BuildingType): boolean {
  return (
    type === 'cannon' ||
    type === 'archer_tower' ||
    type === 'mortar' ||
    type === 'air_defense' ||
    type === 'wizard_tower' ||
    type === 'hidden_tesla'
  );
}

export function isDecorationBuilding(type: BuildingType): boolean {
  return type === 'flag' || type === 'statue' || type === 'flower_bed';
}

export function isResourceBuilding(type: BuildingType): boolean {
  return (
    type === 'gold_mine' ||
    type === 'elixir_collector' ||
    type === 'dark_elixir_drill' ||
    type === 'gold_storage' ||
    type === 'elixir_storage' ||
    type === 'dark_elixir_storage' ||
    type === 'town_hall'
  );
}

/**
 * Checks if a line segment from (x1, y1) to (x2, y2) intersects an intact wall.
 * Returns the nearest intersecting wall if found.
 */
export function findBlockingWallAlongRay(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  buildings: BattleBuilding[]
): BattleBuilding | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 0.4) return null;

  const steps = Math.ceil(len * 2.5);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = x1 + dx * t;
    const py = y1 + dy * t;
    for (const b of buildings) {
      if (b.destroyed || b.type !== 'wall') continue;
      if (px >= b.gx - 0.15 && px <= b.gx + b.size + 0.15 && py >= b.gy - 0.15 && py <= b.gy + b.size + 0.15) {
        return b;
      }
    }
  }
  return null;
}

/**
 * Selects the optimal target building for a troop based on Clash of Clans targeting rules.
 */
export function selectTargetForTroop(
  troop: BattleTroop,
  buildings: BattleBuilding[],
  targetFriendlyTeam?: boolean
): BattleBuilding | null {
  const def = TROOP_CATALOG[troop.type];
  const aliveNonWalls = buildings.filter(
    (b) =>
      !b.destroyed &&
      b.type !== 'wall' &&
      !isDecorationBuilding(b.type) &&
      !b.isHiddenTrap &&
      !isTrapBuildingType(b.type) &&
      !(b.isHiddenDefense && !b.revealed) &&
      (targetFriendlyTeam === undefined || Boolean(b.friendlyTeam) === targetFriendlyTeam)
  );
  const aliveWalls = buildings.filter(
    (b) =>
      !b.destroyed &&
      b.type === 'wall' &&
      (targetFriendlyTeam === undefined || Boolean(b.friendlyTeam) === targetFriendlyTeam)
  );

  if (def.favoriteTarget === 'wall') {
    if (aliveWalls.length > 0) {
      let bestWall: BattleBuilding | null = null;
      let bestDist = Infinity;
      for (const w of aliveWalls) {
        const d = distanceToBuildingEdge(troop.x, troop.y, w.gx, w.gy, w.size);
        if (d < bestDist) {
          bestDist = d;
          bestWall = w;
        }
      }
      if (bestWall) return bestWall;
    }
  }

  let candidates: BattleBuilding[] = [];
  if (def.favoriteTarget === 'defense') {
    candidates = aliveNonWalls.filter((b) => isDefenseBuilding(b.type));
  } else if (def.favoriteTarget === 'resource') {
    candidates = aliveNonWalls.filter((b) => isResourceBuilding(b.type));
  }

  if (candidates.length === 0) {
    candidates = aliveNonWalls;
  }
  if (candidates.length === 0) {
    candidates = aliveWalls;
  }
  if (candidates.length === 0) return null;

  let best: BattleBuilding = candidates[0];
  let bestDist = Infinity;
  for (const b of candidates) {
    const d = distanceToBuildingEdge(troop.x, troop.y, b.gx, b.gy, b.size);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }

  // If ground melee troop's path to its target is blocked by a wall (and it cannot jump walls), target the wall!
  const canJumpWalls = Boolean(def.canJumpWalls || (troop.jumpTimer ?? 0) > 0);
  if (!def.isAir && def.range < 2.0 && !canJumpWalls && best.type !== 'wall') {
    const cx = best.gx + best.size / 2;
    const cy = best.gy + best.size / 2;
    const blockingWall = findBlockingWallAlongRay(troop.x, troop.y, cx, cy, buildings);
    if (blockingWall) {
      return blockingWall;
    }
  }

  return best;
}

function pickNextSelectedCard(battle: BattleState): BattleState['selectedCard'] {
  for (const t of TROOP_ORDER) {
    if ((battle.availableTroops[t] ?? 0) > 0) {
      return { kind: 'troop', type: t };
    }
  }
  for (const t of TROOP_ORDER) {
    if ((battle.availableReinforcements[t] ?? 0) > 0) {
      return { kind: 'reinforcement', type: t };
    }
  }
  for (const s of SPELL_ORDER) {
    if ((battle.availableSpells[s] ?? 0) > 0) {
      return { kind: 'spell', type: s };
    }
  }
  if (battle.hasHeroKing && !battle.heroKingDeployed) {
    return { kind: 'hero', heroType: 'barbarian_king' };
  }
  if (battle.hasHeroQueen && !battle.heroQueenDeployed) {
    return { kind: 'hero', heroType: 'archer_queen' };
  }
  return null;
}

function applySpawnModifiers(battle: BattleState, tr: BattleTroop, isRegularOrReinf: boolean): void {
  if (battle.trialBlessing === 'steel_bulwark') {
    tr.maxHp = Math.round(tr.maxHp * 1.25);
    tr.hp = tr.maxHp;
  }
  if (battle.equippedRelicId === 'titan_aegis') {
    const isShieldRecipient =
      tr.type === 'giant' ||
      tr.type === 'hog_rider' ||
      tr.type === 'valkyrie' ||
      (tr.isHero && tr.heroKind === 'barbarian_king');
    if (isShieldRecipient) {
      tr.shieldHp = getWarRelicTitanShieldHp(battle.equippedRelicLevel ?? 1);
    }
  }
  if (
    isRegularOrReinf &&
    battle.equippedRelicId === 'vanguard_horn' &&
    (battle.relicHornChargesLeft ?? 0) > 0
  ) {
    battle.relicHornChargesLeft = (battle.relicHornChargesLeft ?? 0) - 1;
    tr.rageTimer = Math.max(tr.rageTimer, 6.0);
  }

  // Hero Equipment & Expedition Hero HP scaling
  if (tr.isHero && tr.heroKind === 'barbarian_king') {
    const passives = getHeroEquipmentPassives(battle.heroEquipment, 'barbarian_king');
    tr.maxHp = Math.round(tr.maxHp * passives.hpMult);
    if (battle.isExpedition && (battle.heroKingStartingHpPercent ?? 100) < 100) {
      tr.hp = Math.max(1, Math.round(tr.maxHp * (battle.heroKingStartingHpPercent! / 100)));
    } else {
      tr.hp = tr.maxHp;
    }
  } else if (tr.isHero && tr.heroKind === 'archer_queen') {
    const passives = getHeroEquipmentPassives(battle.heroEquipment, 'archer_queen');
    tr.maxHp = Math.round(tr.maxHp * passives.hpMult);
    if (battle.isExpedition && (battle.heroQueenStartingHpPercent ?? 100) < 100) {
      tr.hp = Math.max(1, Math.round(tr.maxHp * (battle.heroQueenStartingHpPercent! / 100)));
    } else {
      tr.hp = tr.maxHp;
    }
  }

  // Expedition blessings
  if (battle.expeditionBlessings?.includes('titan_split') && tr.type === 'giant') {
    tr.maxHp = Math.round(tr.maxHp * 1.3);
    tr.hp = tr.maxHp;
  }
  if (battle.expeditionBlessings?.includes('blood_rush') && tr.type === 'barbarian') {
    tr.rageTimer = Math.max(tr.rageTimer, 2.0);
  }
}

export function launchBattleFlare(
  battle: BattleState,
  gx: number,
  gy: number,
  pools?: VFXPools
): { deployed: boolean; reason?: string } {
  if (battle.phase === 'ended') return { deployed: false };
  if (battle.isNightRaid) {
    return { deployed: false, reason: '暗夜防守模式不支持集火信号弹' };
  }
  if ((battle.flareCooldownSec ?? 0) > 0) {
    return {
      deployed: false,
      reason: `集火信号弹冷却中（${Math.ceil(battle.flareCooldownSec ?? 0)} 秒）`,
    };
  }
  if (gx < -2 || gy < -2 || gx > GRID_SIZE + 2 || gy > GRID_SIZE + 2) {
    return { deployed: false, reason: '超出战场范围' };
  }
  if (battle.phase === 'scouting') {
    battle.phase = 'fighting';
  }

  const visibleBuildings = battle.buildings.filter(
    (b) =>
      !b.destroyed &&
      !isDecorationBuilding(b.type) &&
      !b.isHiddenTrap &&
      !isTrapBuildingType(b.type) &&
      !(b.isHiddenDefense && !b.revealed)
  );
  const nonWallVisible = visibleBuildings.filter((b) => b.type !== 'wall');

  let snappedTarget: BattleBuilding | null = null;
  let bestSnapDist = 2.2;
  for (const b of nonWallVisible) {
    const d = distanceToBuildingEdge(gx, gy, b.gx, b.gy, b.size);
    if (d <= bestSnapDist) {
      bestSnapDist = d;
      snappedTarget = b;
    }
  }
  if (!snappedTarget) {
    let bestWallDist = 1.6;
    for (const b of visibleBuildings) {
      if (b.type !== 'wall') continue;
      const d = distanceToBuildingEdge(gx, gy, b.gx, b.gy, b.size);
      if (d <= bestWallDist) {
        bestWallDist = d;
        snappedTarget = b;
      }
    }
  }
  if (!snappedTarget && nonWallVisible.length > 0) {
    let closestDist = Infinity;
    for (const b of nonWallVisible) {
      const d = distanceToBuildingEdge(gx, gy, b.gx, b.gy, b.size);
      if (d < closestDist) {
        closestDist = d;
        snappedTarget = b;
      }
    }
  }

  const flareX = snappedTarget ? snappedTarget.gx + snappedTarget.size / 2 : gx;
  const flareY = snappedTarget ? snappedTarget.gy + snappedTarget.size / 2 : gy;

  battle.activeFlare = {
    x: flareX,
    y: flareY,
    targetBuildingId: snappedTarget?.id,
    remainingSec: BATTLE_FLARE_DURATION_SEC,
    totalSec: BATTLE_FLARE_DURATION_SEC,
  };
  battle.flareCooldownSec = BATTLE_FLARE_COOLDOWN_SEC;

  // Redirect living allied attackers within radius
  let redirectedCount = 0;
  for (const tr of battle.troops) {
    if (tr.dead || tr.defendingTeam || tr.id.startsWith('militia_')) continue;
    if (dist2D(tr.x, tr.y, flareX, flareY) <= BATTLE_FLARE_RADIUS) {
      tr.targetId = snappedTarget?.id ?? null;
      redirectedCount += 1;
    }
  }

  // Healing Totem War Relic bonus pulse around flare
  let healedTotal = 0;
  if (battle.equippedRelicId === 'healing_totem') {
    const healAmt = getWarRelicTotemHeal(battle.equippedRelicLevel ?? 1);
    for (const tr of battle.troops) {
      if (tr.dead || tr.defendingTeam || tr.id.startsWith('militia_')) continue;
      if (dist2D(tr.x, tr.y, flareX, flareY) <= 7.0) {
        tr.hp = Math.min(tr.maxHp, tr.hp + healAmt);
        tr.healTimer = Math.max(tr.healTimer, 0.8);
        healedTotal += 1;
      }
    }
    if (pools && healedTotal > 0) {
      spawnParticles(pools, flareX, flareY, 20, '#4ade80', 3.4, 4.4, 0.35);
      spawnFloatingText(pools, flareX, flareY, `+${healAmt} 图腾回血`, '#4ade80', {
        anchorPx: 74,
        riseSpeedPx: 38,
        scale: 1.15,
        kind: 'loot',
        maxLife: 1.0,
      });
    }
  }

  battle.replayEvents.push({
    seq: battle.replayEvents.length + 1,
    timeSec: Number(battle.elapsedSec.toFixed(4)),
    kind: 'flare',
    type: 'flare',
    gx: Number(gx.toFixed(4)),
    gy: Number(gy.toFixed(4)),
  });

  if (pools) {
    spawnParticles(pools, flareX, flareY, 22, '#f97316', 3.8, 4.8, 0.45);
    spawnParticles(pools, flareX, flareY, 12, '#fde047', 2.8, 3.6, 0.35);
    spawnFloatingText(
      pools,
      flareX,
      flareY,
      redirectedCount > 0 ? `🎯 集火号令 (${redirectedCount}队)` : '🎯 集火信号弹',
      '#fbbf24',
      {
        anchorPx: 58,
        riseSpeedPx: 40,
        scale: 1.2,
        kind: 'damage_building',
        maxLife: 1.0,
      }
    );
  }

  sound.playHorn();
  if (battle.selectedCard?.kind === 'flare') {
    battle.selectedCard = pickNextSelectedCard(battle);
  }
  return { deployed: true };
}

export function activateBattleWarCry(
  battle: BattleState,
  pools?: VFXPools,
  fromReplay = false
): { deployed: boolean; reason?: string } {
  if (battle.phase === 'ended' || battle.isNightRaid) {
    return { deployed: false, reason: '当前阶段无法发动全军战吼' };
  }
  const curMomentum = battle.momentum ?? 0;
  if (!fromReplay && curMomentum < 100) {
    return {
      deployed: false,
      reason: `战意蓄力中 (${Math.floor(curMomentum)}/100)，摧毁建筑或守军可积攒`,
    };
  }

  battle.momentum = 0;
  if (battle.phase === 'scouting') {
    battle.phase = 'fighting';
  }

  let affected = 0;
  for (const tr of battle.troops) {
    if (tr.dead || tr.defendingTeam || tr.id.startsWith('militia_')) continue;
    tr.warCryTimer = Math.max(tr.warCryTimer ?? 0, WAR_CRY_DURATION_SEC);
    tr.shieldHp = Math.min(360, (tr.shieldHp ?? 0) + WAR_CRY_SHIELD_HP);
    tr.hp = Math.min(tr.maxHp, tr.hp + 35);
    tr.healTimer = Math.max(tr.healTimer, 0.8);
    affected += 1;
    if (pools) {
      spawnParticles(pools, tr.x, tr.y, 7, '#facc15', 2.4, 3.6, 0.35);
    }
  }

  battle.cameraTrauma = Math.min(1, battle.cameraTrauma + 0.3);
  battle.combatBanner = {
    text:
      affected > 0
        ? `📣 全军战吼！${affected} 支部队攻速+30% · 伤害+25% · +${WAR_CRY_SHIELD_HP} 护盾`
        : '📣 全军战吼！战意迸发震慑敌阵！',
    tone: 'surge',
    timer: 3.6,
  };

  if (pools) {
    spawnParticles(pools, 12, 12, 22, '#fbbf24', 4.2, 5.2, 0.45);
    spawnFloatingText(pools, 12, 12, '📣 全军战吼！', '#fde047', {
      anchorPx: 72,
      riseSpeedPx: 42,
      scale: 1.35,
      kind: 'damage_troop',
      maxLife: 1.15,
    });
  }

  battle.replayEvents.push({
    seq: battle.replayEvents.length + 1,
    timeSec: Number(battle.elapsedSec.toFixed(4)),
    kind: 'warcry',
    type: 'warcry',
    gx: 12,
    gy: 12,
  });

  sound.playHeroAbility();
  return { deployed: true };
}

function recordBattleMomentum(
  battle: BattleState,
  gain: number
): void {
  if (battle.isNightRaid || battle.phase === 'ended') return;
  const prevMom = battle.momentum ?? 0;
  const nextMom = Math.min(100, prevMom + gain);
  battle.momentum = nextMom;
  battle.comboCount = (battle.comboCount ?? 0) + 1;
  battle.comboTimer = COMBO_WINDOW_SEC;
  battle.maxCombo = Math.max(battle.maxCombo ?? 0, battle.comboCount);

  if (prevMom < 100 && nextMom >= 100) {
    battle.combatBanner = {
      text: '📣 战意已满！点击「全军战吼 [G]」爆发狂暴与护盾！',
      tone: 'gold',
      timer: 3.6,
    };
  } else if (
    battle.comboCount >= 3 &&
    (!battle.combatBanner || battle.combatBanner.tone !== 'warning')
  ) {
    battle.combatBanner = {
      text: `🔥 连破 ×${battle.comboCount} · 势如破竹！`,
      tone: 'combo',
      timer: 2.3,
    };
  }
}

export function steerPositionWithBridges(
  x: number,
  y: number,
  destX: number,
  destY: number,
  stepDist: number,
  canBypassRiver: boolean
): { nx: number; ny: number; dirX: number; dirY: number } {
  let targetX = destX;
  let targetY = destY;

  if (!canBypassRiver) {
    const needNorthToSouth = y < CR_RIVER_TOP - 0.05 && destY > CR_RIVER_BOTTOM + 0.05;
    const needSouthToNorth = y > CR_RIVER_BOTTOM + 0.05 && destY < CR_RIVER_TOP - 0.05;
    const onLeftBridgeSpan = Math.abs(x - CR_LEFT_BRIDGE_X) <= CR_BRIDGE_HALF_WIDTH * 0.85;
    const onRightBridgeSpan = Math.abs(x - CR_RIGHT_BRIDGE_X) <= CR_BRIDGE_HALF_WIDTH * 0.85;
    const inRiverZone = y >= CR_RIVER_TOP - 0.1 && y <= CR_RIVER_BOTTOM + 0.1;

    if (needNorthToSouth || needSouthToNorth || (inRiverZone && !onLeftBridgeSpan && !onRightBridgeSpan)) {
      const bridgeX =
        Math.abs(x - CR_LEFT_BRIDGE_X) <= Math.abs(x - CR_RIGHT_BRIDGE_X)
          ? CR_LEFT_BRIDGE_X
          : CR_RIGHT_BRIDGE_X;
      const aligned = Math.abs(x - bridgeX) <= CR_BRIDGE_HALF_WIDTH * 0.72;
      targetX = bridgeX;
      if (aligned) {
        targetY = destY >= y ? CR_RIVER_BOTTOM + 0.35 : CR_RIVER_TOP - 0.35;
      } else {
        targetY = y <= CR_RIVER_CENTER ? CR_RIVER_TOP - 0.35 : CR_RIVER_BOTTOM + 0.35;
      }
    }
  }

  const dx = targetX - x;
  const dy = targetY - y;
  const dist = Math.hypot(dx, dy) || 1;
  const move = Math.min(stepDist, dist);
  const dirX = dx / dist;
  const dirY = dy / dist;
  let nx = Math.max(0.5, Math.min(GRID_SIZE - 0.5, x + dirX * move));
  let ny = Math.max(0.5, Math.min(GRID_SIZE - 0.5, y + dirY * move));

  if (!canBypassRiver) {
    const nextOnLeft = Math.abs(nx - CR_LEFT_BRIDGE_X) <= CR_BRIDGE_HALF_WIDTH;
    const nextOnRight = Math.abs(nx - CR_RIGHT_BRIDGE_X) <= CR_BRIDGE_HALF_WIDTH;
    if (ny > CR_RIVER_TOP - 0.05 && ny < CR_RIVER_BOTTOM + 0.05 && !nextOnLeft && !nextOnRight) {
      ny = y <= CR_RIVER_CENTER ? CR_RIVER_TOP - 0.08 : CR_RIVER_BOTTOM + 0.08;
    }
  }

  return { nx, ny, dirX, dirY };
}

function spawnClashRoyaleCardOnField(
  battle: BattleState,
  card: ClashRoyaleCard,
  isFriendlyPlayer: boolean,
  gx: number,
  gy: number,
  troopLevelOverride?: number,
  pools?: VFXPools
): void {
  const isRed = !isFriendlyPlayer;
  const facingY = isFriendlyPlayer ? -1 : 1;

  if (card.kind === 'spell') {
    const sDef = SPELL_CATALOG[card.type];
    const spellLv = battle.spellLevels?.[card.type] ?? 1;
    const sStats = getSpellLevelStats(card.type, spellLv);
    if (isFriendlyPlayer) {
      battle.spellsUsed[card.type] = (battle.spellsUsed[card.type] ?? 0) + 1;
    }
    battle.spells.push({
      id: `sp_${battle.nextEntitySeq++}`,
      type: card.type,
      x: gx,
      y: gy,
      radius: sDef.radius,
      remainingSec: sStats.durationSec,
      totalSec: sStats.durationSec,
      pulsePhase: 0,
      level: spellLv,
    });
    if (card.type === 'lightning') {
      const dmg = sStats.instantDamage ?? sDef.instantDamage ?? 240;
      const stunSec = sDef.stunDurationSec ?? 1.2;
      for (const b of battle.buildings) {
        if (b.destroyed || Boolean(b.friendlyTeam) === isFriendlyPlayer) continue;
        if (distanceToBuildingEdge(gx, gy, b.gx, b.gy, b.size) <= sDef.radius) {
          damageBuilding(battle, b, dmg, pools, true);
          if (!b.destroyed && (isDefenseBuilding(b.type) || b.isKingTower)) {
            b.stunTimer = Math.max(b.stunTimer ?? 0, stunSec);
          }
        }
      }
      for (const tr of battle.troops) {
        if (tr.dead || Boolean(tr.defendingTeam) !== isFriendlyPlayer) continue;
        if (dist2D(gx, gy, tr.x, tr.y) <= sDef.radius) {
          damageTroop(tr, dmg * 0.65, pools, true, battle);
        }
      }
      battle.cameraTrauma = Math.min(1, battle.cameraTrauma + 0.28);
      if (pools) {
        spawnParticles(pools, gx, gy, 24, '#38bdf8', 3.8, 5.2, 0.5);
        spawnFloatingText(pools, gx, gy, '⚡ 天雷轰击！', '#38bdf8', {
          anchorPx: 64,
          riseSpeedPx: 42,
          scale: 1.25,
          kind: 'damage_building',
          maxLife: 0.9,
        });
      }
      sound.playExplosion();
    } else if (card.type === 'freeze') {
      const freezeDur = sStats.freezeDurationSec ?? sDef.freezeDurationSec ?? 5.5;
      for (const b of battle.buildings) {
        if (b.destroyed || Boolean(b.friendlyTeam) === isFriendlyPlayer) continue;
        if (!isDefenseBuilding(b.type) && !b.isKingTower) continue;
        if (distanceToBuildingEdge(gx, gy, b.gx, b.gy, b.size) <= sDef.radius) {
          b.frozenTimer = Math.max(b.frozenTimer ?? 0, freezeDur);
        }
      }
      for (const tr of battle.troops) {
        if (tr.dead || Boolean(tr.defendingTeam) !== isFriendlyPlayer) continue;
        if (dist2D(gx, gy, tr.x, tr.y) <= sDef.radius) {
          tr.frozenTimer = Math.max(tr.frozenTimer ?? 0, freezeDur);
        }
      }
      if (pools) {
        spawnParticles(pools, gx, gy, 20, '#67e8f9', 3.2, 4.6, 0.35);
        spawnFloatingText(pools, gx, gy, '❄️ 寒霜冻结！', '#67e8f9', {
          anchorPx: 60,
          riseSpeedPx: 38,
          scale: 1.2,
          kind: 'damage_troop',
          maxLife: 0.9,
        });
      }
      sound.playSpellCast(false);
    } else {
      if (pools) {
        spawnParticles(pools, gx, gy, 14, sDef.color, 3.0, 4.5, 0.3);
      }
      sound.playSpellCast(card.type === 'heal');
    }
    return;
  }

  if (card.kind === 'hero') {
    const isQueen = card.heroType === 'archer_queen';
    const level =
      troopLevelOverride ??
      (isQueen ? (battle.heroQueenLevel ?? 1) : (battle.heroKingLevel ?? 1));
    const stats = isQueen ? getHeroQueenStats(level) : getHeroKingStats(level);
    const seq = battle.nextEntitySeq++;
    const heroTroop: BattleTroop = {
      id: `${isRed ? 'def_hero' : 'hero'}_${isQueen ? 'queen' : 'king'}_${seq}`,
      type: isQueen ? 'archer' : 'barbarian',
      x: gx,
      y: gy,
      hp: stats.hp,
      maxHp: stats.hp,
      isAir: false,
      targetId: null,
      attackCooldown: 0.15,
      walkPhase: 0,
      facingX: 0,
      facingY,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      level,
      isHero: true,
      heroKind: card.heroType,
      defendingTeam: isRed ? true : undefined,
    };
    if (!isRed) {
      applySpawnModifiers(battle, heroTroop, false);
      if (isQueen) {
        battle.heroQueenDeployed = true;
        battle.heroQueenAbilityAvailable = true;
        battle.heroQueenAbilityUsed = false;
      } else {
        battle.heroKingDeployed = true;
        battle.heroKingAbilityAvailable = true;
        battle.heroKingAbilityUsed = false;
      }
    }
    battle.troops.push(heroTroop);
    if (pools) {
      spawnParticles(pools, gx, gy, 18, isRed ? '#fb7185' : isQueen ? '#c084fc' : '#fbbf24', 3.0, 4.8, 0.35);
      spawnFloatingText(
        pools,
        gx,
        gy,
        isRed ? `敌方${isQueen ? '女皇' : '蛮王'}出阵！` : `${isQueen ? '弓箭女皇' : '野蛮人之王'}参战！`,
        isRed ? '#fb7185' : isQueen ? '#f472b6' : '#fde047',
        { anchorPx: 54, riseSpeedPx: 42, scale: 1.22, kind: 'damage_troop', maxLife: 0.95 }
      );
    }
    sound.playHeroDeploy();
    return;
  }

  // Troop squad card
  const def = TROOP_CATALOG[card.type];
  const level = troopLevelOverride ?? (battle.troopLevels?.[card.type] ?? 1);
  const lvStats = getTroopLevelStats(card.type, level);
  const count = Math.max(1, card.spawnCount ?? CLASH_ROYALE_TROOP_CARD_META[card.type].spawnCount);
  if (isFriendlyPlayer) {
    battle.troopsDeployed[card.type] = (battle.troopsDeployed[card.type] ?? 0) + count;
  }

  for (let i = 0; i < count; i++) {
    const seq = battle.nextEntitySeq++;
    const angle = count === 1 ? 0 : (i / count) * Math.PI * 2;
    const spread = count === 1 ? 0 : 0.65;
    let sx = Math.max(0.6, Math.min(GRID_SIZE - 0.6, gx + Math.cos(angle) * spread));
    let sy = Math.max(0.6, Math.min(GRID_SIZE - 0.6, gy + Math.sin(angle) * spread));
    if (!def.isAir && sy > CR_RIVER_TOP - 0.12 && sy < CR_RIVER_BOTTOM + 0.12) {
      sy = gy <= CR_RIVER_CENTER ? CR_RIVER_TOP - 0.18 : CR_RIVER_BOTTOM + 0.18;
    }
    const tr: BattleTroop = {
      id: `${isRed ? 'def_cr' : 'tr'}_${seq}`,
      type: card.type,
      x: sx,
      y: sy,
      hp: lvStats.hp,
      maxHp: lvStats.hp,
      isAir: def.isAir,
      targetId: null,
      attackCooldown: 0.15 + i * 0.04,
      walkPhase: (seq * 0.85) % (Math.PI * 2),
      facingX: 0,
      facingY,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      level,
      defendingTeam: isRed ? true : undefined,
    };
    if (!isRed) {
      applySpawnModifiers(battle, tr, true);
    }
    battle.troops.push(tr);
  }
  if (pools) {
    spawnParticles(pools, gx, gy, 8, isRed ? '#fb7185' : '#60a5fa', 2.0, 3.6, 0.25);
  }
  sound.playDeployTroop();
}

export function playClashRoyaleCardAt(
  battle: BattleState,
  handIndex: number,
  gx: number,
  gy: number,
  pools?: VFXPools
): { deployed: boolean; reason?: string } {
  if (battle.phase === 'ended' || !battle.isTroopBattleMode) {
    return { deployed: false };
  }
  const hand = battle.crHand;
  if (!hand || handIndex < 0 || handIndex >= hand.length) {
    return { deployed: false, reason: '请先选择底部卡牌' };
  }
  const card = hand[handIndex];
  const curElixir = battle.crPlayerElixir ?? 0;
  if (curElixir + 0.0001 < card.cost) {
    return { deployed: false, reason: `圣水不足（需要 ${card.cost} 点）` };
  }
  if (!isValidClashRoyaleDeployPoint(battle, card, gx, gy)) {
    return { deployed: false, reason: '只能部署在蓝方半场或已破塔推进区（不可下在河道或建筑上）' };
  }

  battle.crPlayerElixir = Math.max(0, curElixir - card.cost);
  if (battle.phase === 'scouting') {
    battle.phase = 'fighting';
  }

  spawnClashRoyaleCardOnField(battle, card, true, gx, gy, undefined, pools);

  if (battle.crNextCard && battle.crDeckQueue) {
    const incoming = battle.crNextCard;
    hand[handIndex] = incoming;
    battle.crDeckQueue.push(card);
    battle.crNextCard = battle.crDeckQueue.shift() ?? card;
  }
  battle.crSelectedHandIndex = handIndex;
  battle.selectedCard = crCardToSelectedCard(hand[handIndex]);

  battle.replayEvents.push({
    seq: battle.replayEvents.length + 1,
    timeSec: Number(battle.elapsedSec.toFixed(4)),
    kind: card.kind,
    type: card.kind === 'hero' ? card.heroType : card.type,
    handIndex,
    gx: Number(gx.toFixed(4)),
    gy: Number(gy.toFixed(4)),
  });

  return { deployed: true };
}

function stepClashRoyaleEnemyAI(
  battle: BattleState,
  dt: number,
  pools?: VFXPools
): void {
  if (!battle.isTroopBattleMode || battle.phase === 'ended') return;
  battle.crEnemyAiCooldown = Math.max(0, (battle.crEnemyAiCooldown ?? 0) - dt);
  if ((battle.crEnemyAiCooldown ?? 0) > 0) return;

  const preset = TROOP_BATTLE_STAGES.find((s) => s.id === battle.troopBattleStageId);
  const roster = battle.troopBattleArmy ?? preset?.enemyArmy ?? [];
  if (roster.length === 0) return;

  // Build deterministic wave queue from roster + optional stage heroes
  const waveCards: Array<{ card: ClashRoyaleCard; level: number }> = [];
  for (const group of roster) {
    const perWave = Math.min(group.count, CLASH_ROYALE_TROOP_CARD_META[group.type].spawnCount);
    const waveCount = Math.max(1, Math.ceil(group.count / Math.max(1, perWave)));
    for (let w = 0; w < waveCount; w++) {
      const rem = group.count - w * perWave;
      const cnt = Math.min(perWave, rem);
      waveCards.push({
        card: {
          id: `ai_${group.type}_${w}`,
          kind: 'troop',
          type: group.type,
          cost: Math.min(7, CLASH_ROYALE_TROOP_CARD_META[group.type].cost),
          spawnCount: cnt,
        },
        level: group.level,
      });
    }
  }
  if (preset?.enemyHeroKingLevel) {
    waveCards.splice(Math.min(2, waveCards.length), 0, {
      card: { id: 'ai_king', kind: 'hero', heroType: 'barbarian_king', cost: 5 },
      level: preset.enemyHeroKingLevel,
    });
  }
  if (preset?.enemyHeroQueenLevel) {
    waveCards.push({
      card: { id: 'ai_queen', kind: 'hero', heroType: 'archer_queen', cost: 5 },
      level: preset.enemyHeroQueenLevel,
    });
  }
  if (waveCards.length === 0) return;

  const idx = (battle.crEnemySpawnIndex ?? 0) % waveCards.length;
  const pick = waveCards[idx];
  const curElixir = battle.crEnemyElixir ?? 0;
  if (curElixir < pick.card.cost) {
    return;
  }

  // Decide lane: defend side under pressure or alternate left/right bridge push
  let blueLeftThreat = 0;
  let blueRightThreat = 0;
  for (const tr of battle.troops) {
    if (tr.dead || tr.defendingTeam) continue;
    if (tr.y < 18) {
      if (tr.x < GRID_SIZE / 2) blueLeftThreat += 1;
      else blueRightThreat += 1;
    }
  }
  const useLeftLane =
    blueLeftThreat > blueRightThreat
      ? true
      : blueRightThreat > blueLeftThreat
        ? false
        : (battle.crEnemySpawnIndex ?? 0) % 2 === 0;

  const isRangedOrBackline =
    pick.card.kind === 'hero'
      ? pick.card.heroType === 'archer_queen'
      : pick.card.kind === 'troop' &&
        (pick.card.type === 'archer' || pick.card.type === 'minion');
  const laneX = useLeftLane ? CR_LEFT_BRIDGE_X : CR_RIGHT_BRIDGE_X;
  const sx = Math.max(2.2, Math.min(GRID_SIZE - 2.2, laneX + ((idx % 3) - 1) * 0.7));
  const sy = isRangedOrBackline ? 8.6 : 11.4;

  battle.crEnemyElixir = Math.max(0, curElixir - pick.card.cost);
  battle.crEnemySpawnIndex = (battle.crEnemySpawnIndex ?? 0) + 1;
  battle.crEnemyAiCooldown = battle.crDoubleElixir ? 0.95 : 1.75;

  spawnClashRoyaleCardOnField(battle, pick.card, false, sx, sy, pick.level, pools);
}

export function deployCardAt(
  battle: BattleState,
  gx: number,
  gy: number,
  pools?: VFXPools
): { deployed: boolean; reason?: string } {
  if (battle.phase === 'ended') return { deployed: false };
  const card = battle.selectedCard;
  if (!card) return { deployed: false, reason: '请先在底部选择兵种或法术' };

  if (card.kind === 'flare') {
    return launchBattleFlare(battle, gx, gy, pools);
  }

  if (battle.isTroopBattleMode) {
    return playClashRoyaleCardAt(battle, battle.crSelectedHandIndex ?? 0, gx, gy, pools);
  }

  if (card.kind === 'hero') {
    if (card.heroType === 'archer_queen') {
      if (battle.heroQueenDeployed) {
        return activateHeroQueenAbility(battle, pools);
      }
      if (!battle.hasHeroQueen) {
        return { deployed: false, reason: '弓箭女皇尚未就绪' };
      }
      if (!isValidDeployPoint(gx, gy, battle.buildings)) {
        return { deployed: false, reason: '无法部署在红色禁区内' };
      }
      if (battle.phase === 'scouting') {
        battle.phase = 'fighting';
      }

      const queenLevel = battle.heroQueenLevel ?? 1;
      const stats = getHeroQueenStats(queenLevel);
      const seq = battle.nextEntitySeq++;

      const queenTroop: BattleTroop = {
        id: `hero_queen_${seq}`,
        type: 'archer',
        x: gx,
        y: gy,
        hp: stats.hp,
        maxHp: stats.hp,
        isAir: false,
        targetId: null,
        attackCooldown: 0.15,
        walkPhase: 0,
        facingX: 1,
        facingY: 0,
        hitFlashTimer: 0,
        attackAnimTimer: 0,
        koTimer: 0,
        dead: false,
        rageTimer: 0,
        healTimer: 0,
        level: queenLevel,
        isHero: true,
        heroKind: 'archer_queen',
      };
      applySpawnModifiers(battle, queenTroop, false);
      battle.troops.push(queenTroop);
      battle.heroQueenDeployed = true;
      battle.heroQueenAbilityAvailable = true;
      battle.heroQueenAbilityUsed = false;

      battle.replayEvents.push({
        seq: battle.replayEvents.length + 1,
        timeSec: Number(battle.elapsedSec.toFixed(4)),
        kind: 'hero',
        type: 'archer_queen',
        gx: Number(gx.toFixed(4)),
        gy: Number(gy.toFixed(4)),
      });

      if (pools) {
        spawnParticles(pools, gx, gy, 20, '#c084fc', 3.0, 5.0, 0.4);
        spawnParticles(pools, gx, gy, 12, '#ec4899', 2.2, 4.0, 0.3);
        spawnFloatingText(pools, gx, gy, '弓箭女皇参战！', '#f472b6', {
          anchorPx: 56,
          riseSpeedPx: 45,
          jitterX: 0,
          scale: 1.3,
          kind: 'damage_troop',
          maxLife: 1.0,
        });
      }

      sound.playHeroDeploy();
      battle.selectedCard = pickNextSelectedCard(battle);
      return { deployed: true };
    }

    if (battle.heroKingDeployed) {
      return activateHeroKingAbility(battle, pools);
    }
    if (!battle.hasHeroKing) {
      return { deployed: false, reason: '野蛮人之王尚未就绪' };
    }
    if (!isValidDeployPoint(gx, gy, battle.buildings)) {
      return { deployed: false, reason: '无法部署在红色禁区内' };
    }
    if (battle.phase === 'scouting') {
      battle.phase = 'fighting';
    }

    const kingLevel = battle.heroKingLevel ?? 1;
    const stats = getHeroKingStats(kingLevel);
    const seq = battle.nextEntitySeq++;

    const kingTroop: BattleTroop = {
      id: `hero_king_${seq}`,
      type: 'barbarian',
      x: gx,
      y: gy,
      hp: stats.hp,
      maxHp: stats.hp,
      isAir: false,
      targetId: null,
      attackCooldown: 0.15,
      walkPhase: 0,
      facingX: 1,
      facingY: 0,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      level: kingLevel,
      isHero: true,
      heroKind: 'barbarian_king',
    };
    applySpawnModifiers(battle, kingTroop, false);
    battle.troops.push(kingTroop);
    battle.heroKingDeployed = true;
    battle.heroKingAbilityAvailable = true;
    battle.heroKingAbilityUsed = false;

    battle.replayEvents.push({
      seq: battle.replayEvents.length + 1,
      timeSec: Number(battle.elapsedSec.toFixed(4)),
      kind: 'hero',
      type: 'barbarian_king',
      gx: Number(gx.toFixed(4)),
      gy: Number(gy.toFixed(4)),
    });

    if (pools) {
      spawnParticles(pools, gx, gy, 20, '#fbbf24', 3.0, 5.0, 0.4);
      spawnParticles(pools, gx, gy, 12, '#ea580c', 2.2, 4.0, 0.3);
      spawnFloatingText(pools, gx, gy, '野蛮人之王参战！', '#fde047', {
        anchorPx: 56,
        riseSpeedPx: 45,
        jitterX: 0,
        scale: 1.3,
        kind: 'damage_troop',
        maxLife: 1.0,
      });
    }

    sound.playHeroDeploy();
    battle.selectedCard = pickNextSelectedCard(battle);
    return { deployed: true };
  }

  if (card.kind === 'troop' || card.kind === 'reinforcement') {
    const isReinforcement = card.kind === 'reinforcement';
    const avail = isReinforcement
      ? battle.availableReinforcements[card.type] ?? 0
      : battle.availableTroops[card.type] ?? 0;
    if (avail <= 0) {
      return {
        deployed: false,
        reason: isReinforcement ? '该援军兵种已全部派出' : '该兵种已全部派出',
      };
    }
    if (!isValidDeployPoint(gx, gy, battle.buildings)) {
      return { deployed: false, reason: '无法部署在红色禁区内' };
    }

    const def = TROOP_CATALOG[card.type];
    const troopLevel = battle.troopLevels?.[card.type] ?? 1;
    const lvStats = getTroopLevelStats(card.type, troopLevel);
    if (isReinforcement) {
      battle.availableReinforcements[card.type] = avail - 1;
      battle.reinforcementsDeployed[card.type] =
        (battle.reinforcementsDeployed[card.type] ?? 0) + 1;
    } else {
      battle.availableTroops[card.type] = avail - 1;
      battle.troopsDeployed[card.type] = (battle.troopsDeployed[card.type] ?? 0) + 1;
    }
    if (battle.phase === 'scouting') {
      battle.phase = 'fighting';
    }

    const seq = battle.nextEntitySeq++;
    const baseHp = isReinforcement ? Math.round(lvStats.hp * 1.15) : lvStats.hp;
    const troop: BattleTroop = {
      id: `tr_${seq}`,
      type: card.type,
      x: gx,
      y: gy,
      hp: baseHp,
      maxHp: baseHp,
      isAir: def.isAir,
      targetId: null,
      attackCooldown: 0.15,
      walkPhase: (seq * 0.85) % (Math.PI * 2),
      facingX: 1,
      facingY: 0,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      isReinforcement,
      level: troopLevel,
    };
    applySpawnModifiers(battle, troop, true);
    battle.troops.push(troop);

    battle.replayEvents.push({
      seq: battle.replayEvents.length + 1,
      timeSec: Number(battle.elapsedSec.toFixed(4)),
      kind: card.kind,
      type: card.type,
      gx: Number(gx.toFixed(4)),
      gy: Number(gy.toFixed(4)),
    });

    // Auto-switch card if depleted
    const remaining = isReinforcement
      ? battle.availableReinforcements[card.type] ?? 0
      : battle.availableTroops[card.type] ?? 0;
    if (remaining <= 0) {
      let nextCard: BattleState['selectedCard'] = null;
      for (const t of TROOP_ORDER) {
        if ((battle.availableTroops[t] ?? 0) > 0) {
          nextCard = { kind: 'troop', type: t };
          break;
        }
      }
      if (!nextCard) {
        for (const t of TROOP_ORDER) {
          if ((battle.availableReinforcements[t] ?? 0) > 0) {
            nextCard = { kind: 'reinforcement', type: t };
            break;
          }
        }
      }
      if (!nextCard) {
        for (const s of SPELL_ORDER) {
          if ((battle.availableSpells[s] ?? 0) > 0) {
            nextCard = { kind: 'spell', type: s };
            break;
          }
        }
      }
      battle.selectedCard = nextCard;
    }

    if (pools) {
      spawnParticles(
        pools,
        gx,
        gy,
        isReinforcement ? 10 : 7,
        isReinforcement ? '#38bdf8' : '#f8fafc',
        1.8,
        3.5,
        0.2
      );
    }
    sound.playDeployTroop();
    return { deployed: true };
  } else {
    const avail = battle.availableSpells[card.type] ?? 0;
    if (avail <= 0) return { deployed: false, reason: '该法术已用完' };
    if (gx < -1.5 || gy < -1.5 || gx > GRID_SIZE + 1.5 || gy > GRID_SIZE + 1.5) {
      return { deployed: false, reason: '超出战场范围' };
    }

    const sDef = SPELL_CATALOG[card.type];
    const spellLv = battle.spellLevels?.[card.type] ?? 1;
    const sStats = getSpellLevelStats(card.type, spellLv);
    battle.availableSpells[card.type] = avail - 1;
    battle.spellsUsed[card.type] = (battle.spellsUsed[card.type] ?? 0) + 1;
    if (battle.phase === 'scouting') {
      battle.phase = 'fighting';
    }

    const seq = battle.nextEntitySeq++;
    const durationSec = sStats.durationSec;
    battle.spells.push({
      id: `sp_${seq}`,
      type: card.type,
      x: gx,
      y: gy,
      radius: sDef.radius,
      remainingSec: durationSec,
      totalSec: durationSec,
      pulsePhase: 0,
      level: spellLv,
    });

    if (card.type === 'lightning') {
      const dmg = sStats.instantDamage ?? sDef.instantDamage ?? 240;
      const stunSec = sDef.stunDurationSec ?? 1.2;
      for (const b of battle.buildings) {
        if (b.destroyed || isDecorationBuilding(b.type)) continue;
        if (b.isHiddenTrap && !b.triggered) continue;
        if (b.isHiddenDefense && !b.revealed) continue;
        const d = distanceToBuildingEdge(gx, gy, b.gx, b.gy, b.size);
        if (d <= sDef.radius) {
          damageBuilding(battle, b, dmg, pools, true);
          if (!b.destroyed && isDefenseBuilding(b.type)) {
            b.stunTimer = Math.max(b.stunTimer ?? 0, stunSec);
          }
        }
      }
      for (const tr of battle.troops) {
        if (tr.dead || (!tr.defendingTeam && !tr.id.startsWith('militia_'))) continue;
        if (dist2D(gx, gy, tr.x, tr.y) <= sDef.radius) {
          damageTroop(tr, dmg * 0.65, pools, true, battle);
        }
      }
      battle.cameraTrauma = Math.min(1, battle.cameraTrauma + 0.32);
      if (pools) {
        spawnParticles(pools, gx, gy, 24, '#38bdf8', 3.8, 5.2, 0.5);
        spawnParticles(pools, gx, gy, 12, '#fde047', 2.8, 4.0, 0.4);
        spawnFloatingText(pools, gx, gy, '⚡ 天雷轰击！', '#38bdf8', {
          anchorPx: 64,
          riseSpeedPx: 42,
          scale: 1.25,
          kind: 'damage_building',
          maxLife: 0.9,
        });
      }
      sound.playExplosion();
    } else if (card.type === 'freeze') {
      const freezeDur = sStats.freezeDurationSec ?? sDef.freezeDurationSec ?? 5.5;
      for (const b of battle.buildings) {
        if (b.destroyed || !isDefenseBuilding(b.type)) continue;
        if (b.isHiddenDefense && !b.revealed) continue;
        if (distanceToBuildingEdge(gx, gy, b.gx, b.gy, b.size) <= sDef.radius) {
          b.frozenTimer = Math.max(b.frozenTimer ?? 0, freezeDur);
        }
      }
      for (const tr of battle.troops) {
        if (tr.dead || (!tr.defendingTeam && !tr.id.startsWith('militia_'))) continue;
        if (dist2D(gx, gy, tr.x, tr.y) <= sDef.radius) {
          tr.frozenTimer = Math.max(tr.frozenTimer ?? 0, freezeDur);
        }
      }
      if (pools) {
        spawnParticles(pools, gx, gy, 20, '#67e8f9', 3.2, 4.6, 0.35);
        spawnFloatingText(pools, gx, gy, '❄️ 寒霜冻结！', '#67e8f9', {
          anchorPx: 60,
          riseSpeedPx: 38,
          scale: 1.2,
          kind: 'damage_troop',
          maxLife: 0.9,
        });
      }
      sound.playSpellCast(false);
    } else if (card.type === 'jump') {
      if (pools) {
        spawnParticles(pools, gx, gy, 18, '#4ade80', 3.0, 4.5, 0.3);
        spawnFloatingText(pools, gx, gy, '⬆️ 弹跳法阵！', '#4ade80', {
          anchorPx: 54,
          riseSpeedPx: 36,
          scale: 1.15,
          kind: 'loot',
          maxLife: 0.9,
        });
      }
      sound.playSpellCast(true);
    } else {
      if (pools) {
        spawnParticles(pools, gx, gy, 14, sDef.color, 3.0, 4.5, 0.3);
      }
      sound.playSpellCast(card.type === 'heal');
    }

    battle.replayEvents.push({
      seq: battle.replayEvents.length + 1,
      timeSec: Number(battle.elapsedSec.toFixed(4)),
      kind: 'spell',
      type: card.type,
      gx: Number(gx.toFixed(4)),
      gy: Number(gy.toFixed(4)),
    });

    if (battle.availableSpells[card.type] <= 0) {
      battle.selectedCard = pickNextSelectedCard(battle);
    }
    return { deployed: true };
  }
}

export function activateHeroKingAbility(
  battle: BattleState,
  pools?: VFXPools
): { deployed: boolean; reason?: string } {
  if (!battle.heroKingDeployed) {
    return { deployed: false, reason: '野蛮人之王尚未出战' };
  }
  if (battle.heroKingAbilityUsed) {
    return { deployed: false, reason: '【铁拳出击】技能已在本场战斗中使用' };
  }

  const king = battle.troops.find(
    (t) => t.isHero && t.heroKind === 'barbarian_king' && !t.defendingTeam && !t.dead
  );
  if (!king) {
    return { deployed: false, reason: '野蛮人之王已阵亡，无法释放技能' };
  }

  battle.heroKingAbilityUsed = true;
  battle.heroKingAbilityAvailable = false;
  battle.cameraTrauma = Math.min(1.0, battle.cameraTrauma + 0.35);

  const stats = getHeroKingStats(battle.heroKingLevel ?? king.level ?? 1);
  const kingPassives = getHeroEquipmentPassives(battle.heroEquipment, 'barbarian_king');

  const healAmount = stats.abilityHealHp;
  king.hp = Math.min(king.maxHp, king.hp + healAmount);
  king.healTimer = 1.0;
  king.rageTimer = stats.abilityDurationSec;

  // Earthshaker Hammer: Leap across walls to nearest defense, crush blocking walls & stun surrounding defenses
  let leapedBanner = false;
  if (kingPassives.hasEarthshakerHammer) {
    const hParams = getEquipmentMechanicParams('earthshaker_hammer', kingPassives.earthshakerLevel)!;
    king.jumpTimer = Math.max(king.jumpTimer ?? 0, 4.0);
    const leapCandidates = battle.buildings
      .filter(
        (b) =>
          !b.destroyed &&
          !isDecorationBuilding(b.type) &&
          !b.isHiddenTrap &&
          !(b.isHiddenDefense && !b.revealed) &&
          b.type !== 'wall'
      )
      .sort((a, b) => {
        const aDef = isDefenseBuilding(a.type) ? 0 : 1;
        const bDef = isDefenseBuilding(b.type) ? 0 : 1;
        if (aDef !== bDef) return aDef - bDef;
        const da = distanceToBuildingEdge(king.x, king.y, a.gx, a.gy, a.size);
        const db = distanceToBuildingEdge(king.x, king.y, b.gx, b.gy, b.size);
        return da - db;
      });
    const leapTarget = leapCandidates[0];
    if (leapTarget) {
      const tx = leapTarget.gx + leapTarget.size / 2;
      const ty = leapTarget.gy + leapTarget.size / 2;
      const dx = tx - king.x;
      const dy = ty - king.y;
      const dist = Math.hypot(dx, dy) || 1;
      const landDist = Math.max(0, dist - (leapTarget.size * 0.5 + 0.45));
      const landX = Math.max(0.6, Math.min(GRID_SIZE - 0.6, king.x + (dx / dist) * landDist));
      const landY = Math.max(0.6, Math.min(GRID_SIZE - 0.6, king.y + (dy / dist) * landDist));

      // Crush walls along leap trajectory
      const steps = Math.max(4, Math.ceil(dist * 2.5));
      const crushedWalls = new Set<string>();
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const px = king.x + (landX - king.x) * t;
        const py = king.y + (landY - king.y) * t;
        for (const w of battle.buildings) {
          if (w.destroyed || w.type !== 'wall' || crushedWalls.has(w.id)) continue;
          if (distanceToBuildingEdge(px, py, w.gx, w.gy, w.size) <= 0.75) {
            crushedWalls.add(w.id);
            const wallCrushDmg = Math.round(stats.dps * stats.attackSpeed * hParams.wallMult * 2.5);
            damageBuilding(battle, w, wallCrushDmg, pools, true);
          }
        }
      }

      king.x = landX;
      king.y = landY;
      king.targetId = leapTarget.id;
      king.facingX = dx / dist;
      king.facingY = dy / dist;

      // Radial Seismic Leap Shockwave
      const leapDmg = Math.round(stats.dps * stats.attackSpeed * 1.6);
      for (const b of battle.buildings) {
        if (b.destroyed || isDecorationBuilding(b.type) || b.isHiddenTrap) continue;
        if (b.isHiddenDefense && !b.revealed) continue;
        if (distanceToBuildingEdge(landX, landY, b.gx, b.gy, b.size) <= hParams.leapRadius) {
          const bDmg = b.type === 'wall' ? Math.round(leapDmg * hParams.wallMult) : leapDmg;
          damageBuilding(battle, b, bDmg, pools, true);
          if (!b.destroyed && isDefenseBuilding(b.type)) {
            b.stunTimer = Math.max(b.stunTimer ?? 0, hParams.leapStunSec);
          }
        }
      }
      for (const dtUnit of battle.troops) {
        if (dtUnit.dead || !dtUnit.defendingTeam || dtUnit.isAir) continue;
        if (dist2D(landX, landY, dtUnit.x, dtUnit.y) <= hParams.leapRadius) {
          damageTroop(dtUnit, leapDmg, pools, true, battle);
          if (!dtUnit.dead) {
            dtUnit.frozenTimer = Math.max(dtUnit.frozenTimer ?? 0, 1.2);
          }
        }
      }
      leapedBanner = true;
      if (pools) {
        spawnParticles(pools, landX, landY, 28, '#f59e0b', 4.2, 5.8, 0.45);
        spawnFloatingText(pools, landX, landY, '🔨 震地跃击！', '#fde047', {
          anchorPx: 72,
          riseSpeedPx: 46,
          scale: 1.3,
          kind: 'damage_building',
          maxLife: 1.15,
        });
      }
    }
  }

  const summonCount = stats.abilitySummonCount;
  const radius = 1.4;
  for (let i = 0; i < summonCount; i++) {
    const angle = (i / summonCount) * Math.PI * 2 + (i % 2) * 0.25;
    const sx = Math.max(0.5, Math.min(GRID_SIZE - 0.5, king.x + Math.cos(angle) * radius));
    const sy = Math.max(0.5, Math.min(GRID_SIZE - 0.5, king.y + Math.sin(angle) * radius));
    const bStats = getTroopLevelStats('barbarian', king.level ?? 1);
    const seq = battle.nextEntitySeq++;

    battle.troops.push({
      id: `king_minion_${seq}`,
      type: 'barbarian',
      x: sx,
      y: sy,
      hp: bStats.hp,
      maxHp: bStats.hp,
      isAir: false,
      targetId: null,
      attackCooldown: 0.1,
      walkPhase: (seq * 0.9) % (Math.PI * 2),
      facingX: king.facingX,
      facingY: king.facingY,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: stats.abilityDurationSec,
      healTimer: 0,
      level: king.level ?? 1,
    });

    if (pools) {
      spawnParticles(pools, sx, sy, 8, '#f59e0b', 2.0, 3.5, 0.2);
    }
  }

  if (pools) {
    spawnParticles(pools, king.x, king.y, 24, '#fbbf24', 3.4, 5.0, 0.4);
    spawnParticles(pools, king.x, king.y, 16, '#f43f5e', 2.8, 4.0, 0.3);
    if (!leapedBanner) {
      spawnFloatingText(pools, king.x, king.y, '★ 铁拳出击！ ★', '#facc15', {
        anchorPx: 56,
        riseSpeedPx: 48,
        jitterX: 0,
        scale: 1.35,
        kind: 'damage_troop',
        maxLife: 1.2,
      });
    }
    spawnFloatingText(pools, king.x, king.y, `+${healAmount} HP`, '#4ade80', {
      anchorPx: 72,
      riseSpeedPx: 38,
      jitterX: 12,
      scale: 1.1,
      kind: 'damage_troop',
      maxLife: 0.9,
    });
  }

  battle.replayEvents.push({
    seq: battle.replayEvents.length + 1,
    timeSec: Number(battle.elapsedSec.toFixed(4)),
    kind: 'hero_ability',
    type: 'barbarian_king',
    gx: Number(king.x.toFixed(4)),
    gy: Number(king.y.toFixed(4)),
  });

  sound.playHeroAbility();
  return { deployed: true };
}

export function activateHeroQueenAbility(
  battle: BattleState,
  pools?: VFXPools
): { deployed: boolean; reason?: string } {
  if (!battle.heroQueenDeployed) {
    return { deployed: false, reason: '弓箭女皇尚未出战' };
  }
  if (battle.heroQueenAbilityUsed) {
    return { deployed: false, reason: '【皇家披风】技能已在本场战斗中使用' };
  }

  const queen = battle.troops.find(
    (t) => t.isHero && t.heroKind === 'archer_queen' && !t.defendingTeam && !t.dead
  );
  if (!queen) {
    return { deployed: false, reason: '弓箭女皇已阵亡，无法释放技能' };
  }

  battle.heroQueenAbilityUsed = true;
  battle.heroQueenAbilityAvailable = false;
  battle.cameraTrauma = Math.min(1.0, battle.cameraTrauma + 0.28);

  const stats = getHeroQueenStats(battle.heroQueenLevel ?? queen.level ?? 1);
  const queenPassives = getHeroEquipmentPassives(battle.heroEquipment, 'archer_queen');

  const healAmount = stats.abilityHealHp;
  queen.hp = Math.min(queen.maxHp, queen.hp + healAmount);
  queen.healTimer = 1.0;
  queen.cloakTimer = stats.abilityCloakDurationSec + (queenPassives.hasShadowCrossbow ? 2.5 : 0);
  queen.rageTimer = stats.abilityDurationSec;

  if (queenPassives.hasMirrorVeil) {
    const mParams = getEquipmentMechanicParams('mirror_veil_cloak', queenPassives.mirrorVeilLevel)!;
    const cloneCount = mParams.abilityCloneCount;
    const radius = 1.6;
    for (let i = 0; i < cloneCount; i++) {
      const angle = (i / cloneCount) * Math.PI * 2;
      const sx = Math.max(0.5, Math.min(GRID_SIZE - 0.5, queen.x + Math.cos(angle) * radius));
      const sy = Math.max(0.5, Math.min(GRID_SIZE - 0.5, queen.y + Math.sin(angle) * radius));
      const cloneHp = Math.max(120, Math.round(stats.hp * 0.28));
      const seq = battle.nextEntitySeq++;

      battle.troops.push({
        id: `queen_mirror_${seq}`,
        type: 'archer',
        x: sx,
        y: sy,
        hp: cloneHp,
        maxHp: cloneHp,
        isAir: false,
        targetId: null,
        attackCooldown: 0.1,
        walkPhase: (seq * 0.9) % (Math.PI * 2),
        facingX: queen.facingX,
        facingY: queen.facingY,
        hitFlashTimer: 0,
        attackAnimTimer: 0,
        koTimer: 0,
        dead: false,
        rageTimer: stats.abilityDurationSec * 0.6,
        healTimer: 0,
        cloakTimer: 0.4,
        level: queen.level ?? 1,
        isMirrorClone: true,
        lifetimeTimer: mParams.cloneDurationSec,
      });

      if (pools) {
        spawnParticles(pools, sx, sy, 12, '#a855f7', 2.4, 4.0, 0.25);
      }
    }
  } else {
    const summonCount = stats.abilitySummonCount;
    const radius = 1.4;
    for (let i = 0; i < summonCount; i++) {
      const angle = (i / summonCount) * Math.PI * 2 + (i % 2) * 0.25;
      const sx = Math.max(0.5, Math.min(GRID_SIZE - 0.5, queen.x + Math.cos(angle) * radius));
      const sy = Math.max(0.5, Math.min(GRID_SIZE - 0.5, queen.y + Math.sin(angle) * radius));
      const aStats = getTroopLevelStats('archer', queen.level ?? 1);
      const seq = battle.nextEntitySeq++;

      battle.troops.push({
        id: `queen_minion_${seq}`,
        type: 'archer',
        x: sx,
        y: sy,
        hp: aStats.hp,
        maxHp: aStats.hp,
        isAir: false,
        targetId: null,
        attackCooldown: 0.1,
        walkPhase: (seq * 0.9) % (Math.PI * 2),
        facingX: queen.facingX,
        facingY: queen.facingY,
        hitFlashTimer: 0,
        attackAnimTimer: 0,
        koTimer: 0,
        dead: false,
        rageTimer: stats.abilityDurationSec,
        healTimer: 0,
        cloakTimer: Math.min(2.5, stats.abilityCloakDurationSec * 0.6),
        level: queen.level ?? 1,
      });

      if (pools) {
        spawnParticles(pools, sx, sy, 8, '#c084fc', 2.0, 3.5, 0.2);
      }
    }
  }

  if (pools) {
    spawnParticles(pools, queen.x, queen.y, 24, '#c084fc', 3.4, 5.0, 0.4);
    spawnParticles(pools, queen.x, queen.y, 14, '#ec4899', 2.8, 4.0, 0.3);
    spawnFloatingText(
      pools,
      queen.x,
      queen.y,
      queenPassives.hasMirrorVeil ? '🪞 幻镜迷踪 · 分身齐射！' : '★ 皇家披风！ ★',
      '#e879f9',
      {
        anchorPx: 56,
        riseSpeedPx: 48,
        jitterX: 0,
        scale: 1.35,
        kind: 'damage_troop',
        maxLife: 1.2,
      }
    );
    spawnFloatingText(pools, queen.x, queen.y, `+${healAmount} HP · 隐身`, '#4ade80', {
      anchorPx: 72,
      riseSpeedPx: 38,
      jitterX: 12,
      scale: 1.1,
      kind: 'damage_troop',
      maxLife: 0.9,
    });
  }

  battle.replayEvents.push({
    seq: battle.replayEvents.length + 1,
    timeSec: Number(battle.elapsedSec.toFixed(4)),
    kind: 'hero_ability',
    type: 'archer_queen',
    gx: Number(queen.x.toFixed(4)),
    gy: Number(queen.y.toFixed(4)),
  });

  sound.playHeroAbility();
  return { deployed: true };
}

function damageBuilding(
  battle: BattleState,
  b: BattleBuilding,
  amount: number,
  pools?: VFXPools,
  isHeavy = false
) {
  if (b.destroyed) return;
  b.hp = Math.max(0, b.hp - amount);
  b.hitFlashTimer = 0.06;

  const cx = b.gx + b.size / 2;
  const cy = b.gy + b.size / 2;

  if (pools && amount > 0) {
    spawnDamageNumber(pools, cx, cy, amount, {
      kind: 'building',
      buildingType: b.type,
      isHeavy,
    });
  }

  // Town Hall Core Overload trigger at <= 50% HP (TH3+, Clan War, or Trial)
  if (
    !b.destroyed &&
    b.hp > 0 &&
    b.type === 'town_hall' &&
    !battle.isNightRaid &&
    !battle.isTroopBattleMode &&
    !battle.thOverloadTriggered &&
    (battle.targetTH >= 3 || battle.isClanWar || battle.isTrial) &&
    b.hp / b.maxHp <= 0.5
  ) {
    battle.thOverloadTriggered = true;
    battle.defenseOverdriveTimer = TH_OVERLOAD_DURATION_SEC;
    battle.cameraTrauma = Math.min(1, battle.cameraTrauma + 0.25);
    battle.combatBanner = {
      text: '🔥 大本营应急超载 · 核心防塔射速 +35%！',
      tone: 'warning',
      timer: 3.5,
    };
    sound.playHorn();
    if (pools) {
      spawnParticles(pools, cx, cy, 22, '#f97316', 3.6, 4.8, 0.5);
      spawnFloatingText(pools, cx, cy, '🔥 核心超载！', '#fb923c', {
        anchorPx: 118,
        riseSpeedPx: 42,
        scale: 1.25,
        kind: 'damage_building',
        maxLife: 1.05,
      });
    }
  }

  if (b.hp <= 0) {
    b.destroyed = true;
    if (battle.isTroopBattleMode) {
      if (!b.friendlyTeam) {
        const enemyBuildingsCount = Math.max(
          1,
          battle.buildings.filter((bld) => !bld.friendlyTeam && bld.type !== 'wall').length
        );
        const incGold = Math.ceil(battle.totalLootGold / enemyBuildingsCount);
        const incElixir = Math.ceil(battle.totalLootElixir / enemyBuildingsCount);
        battle.lootGold = Math.min(battle.totalLootGold, battle.lootGold + incGold);
        battle.lootElixir = Math.min(battle.totalLootElixir, battle.lootElixir + incElixir);

        if (b.isKingTower) {
          battle.crPlayerCrowns = 3;
          battle.townHallDestroyed = true;
          battle.combatBanner = {
            text: '👑 摧毁敌方国王塔！直接赢得 3 冠胜利！',
            tone: 'gold',
            timer: 3.8,
          };
          sound.playStarEarned();
        } else if (b.isPrincessTower) {
          battle.crPlayerCrowns = Math.min(3, (battle.crPlayerCrowns ?? 0) + 1);
          const laneText = b.crLane === 'left' ? '左路' : '右路';
          battle.combatBanner = {
            text: `👑 攻破敌方${laneText}公主塔！+1 皇冠 · 解锁该路北岸前线部署！`,
            tone: 'gold',
            timer: 3.6,
          };
          sound.playStarEarned();
        }
        recordBattleMomentum(battle, b.isKingTower ? 40 : b.isPrincessTower ? 28 : 16);
      } else {
        if (b.isKingTower) {
          battle.crEnemyCrowns = 3;
          battle.combatBanner = {
            text: '💥 我方国王塔被摧毁！敌方夺得 3 冠！',
            tone: 'warning',
            timer: 3.8,
          };
        } else if (b.isPrincessTower) {
          battle.crEnemyCrowns = Math.min(3, (battle.crEnemyCrowns ?? 0) + 1);
          const laneText = b.crLane === 'left' ? '左路' : '右路';
          battle.combatBanner = {
            text: `⚠️ 我方${laneText}公主塔失守！敌方获得 +1 皇冠！`,
            tone: 'warning',
            timer: 3.6,
          };
        }
      }
    } else {
      battle.lootGold += b.lootGold;
      battle.lootElixir += b.lootElixir;
      battle.lootDarkElixir = (battle.lootDarkElixir ?? 0) + (b.lootDarkElixir ?? 0);
      if (b.type === 'town_hall') {
        battle.townHallDestroyed = true;
      }

      if (b.type !== 'wall' && !isDecorationBuilding(b.type) && !b.isHiddenTrap) {
        const momGain = b.type === 'town_hall' ? 35 : isDefenseBuilding(b.type) ? 18 : 12;
        recordBattleMomentum(battle, momGain);

        // Dual Hero Synergy charge on building takedown
        const kingAlive = battle.troops.some(
          (t) => t.isHero && t.heroKind === 'barbarian_king' && !t.defendingTeam && !t.dead
        );
        const queenAlive = battle.troops.some(
          (t) => t.isHero && t.heroKind === 'archer_queen' && !t.defendingTeam && !t.dead
        );
        if (kingAlive && queenAlive) {
          battle.dualHeroSynergyCharge = Math.min(
            100,
            (battle.dualHeroSynergyCharge ?? 0) + (b.type === 'town_hall' ? 22 : 8)
          );
        }

        // Blood rush blessing: all active player barbarians rage and heal
        if (battle.expeditionBlessings?.includes('blood_rush')) {
          for (const t of battle.troops) {
            if (t.type === 'barbarian' && !t.defendingTeam && !t.dead) {
              t.rageTimer = Math.max(t.rageTimer, 3.5);
              t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * 0.15));
              t.healTimer = 0.8;
            }
          }
        }
      }
    }

    if (pools) {
      spawnParticles(pools, cx, cy, b.type === 'wall' ? 8 : 20, '#d97706', 3.4, 4.8, 0.5);
      spawnParticles(pools, cx, cy, 8, '#475569', 2.4, 5.5, 0.6);
      const lootAnchor = (BUILDING_DAMAGE_ANCHOR_PX[b.type] ?? 78) + 18;
      if (b.lootGold > 0) {
        spawnFloatingText(pools, cx, cy, `+${b.lootGold} 金`, '#fbbf24', {
          anchorPx: lootAnchor,
          riseSpeedPx: 28,
          jitterX: -14,
          scale: 1.05,
          kind: 'loot',
          maxLife: 1.0,
        });
      }
      if (b.lootElixir > 0) {
        spawnFloatingText(pools, cx, cy, `+${b.lootElixir} 水`, '#e879f9', {
          anchorPx: lootAnchor + 14,
          riseSpeedPx: 28,
          jitterX: 16,
          scale: 1.05,
          kind: 'loot',
          maxLife: 1.0,
        });
      }
      if ((b.lootDarkElixir ?? 0) > 0) {
        spawnFloatingText(pools, cx, cy, `+${b.lootDarkElixir} 黑油`, '#a855f7', {
          anchorPx: lootAnchor + 28,
          riseSpeedPx: 28,
          jitterX: 0,
          scale: 1.05,
          kind: 'loot',
          maxLife: 1.0,
        });
      }
    }

    if (b.type !== 'wall') {
      battle.hitstopTimer = Math.max(battle.hitstopTimer, 0.038);
      battle.cameraTrauma = Math.min(1, battle.cameraTrauma + (b.type === 'town_hall' ? 0.65 : 0.32));
      sound.playExplosion();
    } else {
      battle.cameraTrauma = Math.min(1, battle.cameraTrauma + 0.14);
    }
  }
}

function damageTroop(
  tr: BattleTroop,
  amount: number,
  pools?: VFXPools,
  isHeavy = false,
  battle?: BattleState
) {
  if (tr.dead || amount <= 0) return;

  // Invulnerable state (e.g. Phoenix Heart Plate Unyielding) blocks all incoming damage
  if ((tr.invulnTimer ?? 0) > 0) {
    if (pools && isHeavy) {
      spawnFloatingText(pools, tr.x, tr.y, '🛡️ 无敌免疫', '#fde047', {
        anchorPx: 50,
        riseSpeedPx: 28,
        scale: 0.95,
        kind: 'damage_troop',
        maxLife: 0.6,
      });
    }
    return;
  }

  let remDamage = amount;

  // Barbarian King armor passives (Titan Bulwark & Phoenix Heart Plate)
  if (!tr.defendingTeam && tr.isHero && tr.heroKind === 'barbarian_king' && battle?.heroEquipment) {
    const passives = getHeroEquipmentPassives(battle.heroEquipment, 'barbarian_king');
    if (passives.hasTitanBulwark) {
      remDamage = Math.max(1, Math.round(remDamage * 0.8));
      const reflectAmount = Math.round(amount * 0.35);
      if (reflectAmount > 0 && battle.troops) {
        let reflectedUnit = false;
        for (const enemy of battle.troops) {
          if (!enemy.dead && enemy.defendingTeam !== tr.defendingTeam && dist2D(tr.x, tr.y, enemy.x, enemy.y) <= 3.2) {
            enemy.hp = Math.max(0, enemy.hp - reflectAmount);
            enemy.hitFlashTimer = 0.08;
            // Knockback melee defenders away from King
            const kdx = enemy.x - tr.x;
            const kdy = enemy.y - tr.y;
            const kd = Math.hypot(kdx, kdy) || 1;
            enemy.x = Math.max(0.5, Math.min(GRID_SIZE - 0.5, enemy.x + (kdx / kd) * 0.7));
            enemy.y = Math.max(0.5, Math.min(GRID_SIZE - 0.5, enemy.y + (kdy / kd) * 0.7));
            reflectedUnit = true;
            break;
          }
        }
        if (!reflectedUnit) {
          let nearestAttackingDef: BattleBuilding | null = null;
          let nearestDefDist = Infinity;
          for (const b of battle.buildings) {
            if (b.destroyed || !isDefenseBuilding(b.type)) continue;
            const d = dist2D(tr.x, tr.y, b.gx + b.size / 2, b.gy + b.size / 2);
            if (d <= 9.5 && d < nearestDefDist) {
              nearestDefDist = d;
              nearestAttackingDef = b;
            }
          }
          if (nearestAttackingDef) {
            damageBuilding(battle, nearestAttackingDef, reflectAmount, pools, false);
          }
        }
      }
    }
    if (passives.hasPhoenixHeart) {
      const pParams = getEquipmentMechanicParams('phoenix_heart_plate', passives.phoenixHeartLevel)!;
      tr.heroHitsTakenCount = (tr.heroHitsTakenCount ?? 0) + 1;
      if (tr.heroHitsTakenCount % pParams.tauntHitsCadence === 0) {
        const pulseRadius = pParams.tauntRadius * 0.65;
        for (const b of battle.buildings) {
          if (b.destroyed || !isDefenseBuilding(b.type)) continue;
          if (dist2D(tr.x, tr.y, b.gx + b.size / 2, b.gy + b.size / 2) <= pulseRadius) {
            b.windupTargetId = tr.id;
            b.tauntedTargetId = tr.id;
            b.tauntedTimer = 2.6;
            b.hitFlashTimer = 0.2;
          }
        }
        if (pools) {
          spawnParticles(pools, tr.x, tr.y, 10, '#fb923c', 2.8, 3.6, 0.3);
        }
      }
    }
  }

  // Archer Queen Mirror Veil Cloak: Phase Evade & Decoy Drop
  if (
    !tr.defendingTeam &&
    tr.isHero &&
    tr.heroKind === 'archer_queen' &&
    !tr.isMirrorClone &&
    battle?.heroEquipment
  ) {
    const qPassives = getHeroEquipmentPassives(battle.heroEquipment, 'archer_queen');
    if (qPassives.hasMirrorVeil && (tr.phaseEvadeCooldown ?? 0) <= 0) {
      const mParams = getEquipmentMechanicParams('mirror_veil_cloak', qPassives.mirrorVeilLevel)!;
      tr.phaseEvadeCooldown = mParams.phaseCooldownSec;
      tr.cloakTimer = Math.max(tr.cloakTimer ?? 0, mParams.phaseCloakSec);
      remDamage = Math.max(1, Math.round(remDamage * 0.5));

      // Leave shadow decoy clone at original spot
      const decoyHp = Math.max(100, Math.round(tr.maxHp * 0.22));
      const seq = battle.nextEntitySeq++;
      battle.troops.push({
        id: `queen_decoy_${seq}`,
        type: 'archer',
        x: tr.x,
        y: tr.y,
        hp: decoyHp,
        maxHp: decoyHp,
        isAir: false,
        targetId: null,
        attackCooldown: 0.15,
        walkPhase: 0,
        facingX: tr.facingX,
        facingY: tr.facingY,
        hitFlashTimer: 0,
        attackAnimTimer: 0,
        koTimer: 0,
        dead: false,
        rageTimer: 0,
        healTimer: 0,
        level: tr.level ?? 1,
        isMirrorClone: true,
        lifetimeTimer: 5.5,
      });

      // Sidestep perpendicular away from current facing
      const perpX = -tr.facingY || 0;
      const perpY = tr.facingX || 1;
      const nextX = Math.max(0.6, Math.min(GRID_SIZE - 0.6, tr.x + perpX * 1.15));
      const nextY = Math.max(0.6, Math.min(GRID_SIZE - 0.6, tr.y + perpY * 1.15));
      const blockedByWall = battle.buildings.some(
        (b) =>
          !b.destroyed &&
          b.type === 'wall' &&
          nextX >= b.gx - 0.1 &&
          nextX <= b.gx + b.size + 0.1 &&
          nextY >= b.gy - 0.1 &&
          nextY <= b.gy + b.size + 0.1
      );
      if (!blockedByWall) {
        tr.x = nextX;
        tr.y = nextY;
      }

      if (pools) {
        spawnParticles(pools, tr.x, tr.y, 14, '#c084fc', 2.8, 4.2, 0.3);
        spawnFloatingText(pools, tr.x, tr.y, '💨 相位闪避！', '#e879f9', {
          anchorPx: 54,
          riseSpeedPx: 38,
          scale: 1.05,
          kind: 'damage_troop',
          maxLife: 0.85,
        });
      }
    }
  }

  if ((tr.shieldHp ?? 0) > 0) {
    const absorbed = Math.min(tr.shieldHp!, remDamage);
    tr.shieldHp = tr.shieldHp! - absorbed;
    remDamage -= absorbed;
  }

  // Phoenix Heart Plate: Death Defiance / Second Wind once per battle
  if (
    tr.hp - remDamage <= 0 &&
    !tr.defendingTeam &&
    tr.isHero &&
    tr.heroKind === 'barbarian_king' &&
    !tr.phoenixReviveUsed &&
    battle?.heroEquipment
  ) {
    const passives = getHeroEquipmentPassives(battle.heroEquipment, 'barbarian_king');
    if (passives.hasPhoenixHeart) {
      const pParams = getEquipmentMechanicParams('phoenix_heart_plate', passives.phoenixHeartLevel)!;
      tr.phoenixReviveUsed = true;
      tr.invulnTimer = pParams.invulnSec;
      tr.hp = Math.max(1, Math.round(tr.maxHp * (pParams.reviveHealPercent / 100)));
      tr.healTimer = 1.5;
      tr.hitFlashTimer = 0.12;

      const blastDmg = Math.round(getHeroKingStats(tr.level ?? 1).dps * 1.4);
      for (const b of battle.buildings) {
        if (b.destroyed || isDecorationBuilding(b.type) || b.isHiddenTrap) continue;
        if (b.isHiddenDefense && !b.revealed) continue;
        const dist = dist2D(tr.x, tr.y, b.gx + b.size / 2, b.gy + b.size / 2);
        if (dist <= pParams.tauntRadius) {
          if (isDefenseBuilding(b.type)) {
            b.windupTargetId = tr.id;
            b.tauntedTargetId = tr.id;
            b.tauntedTimer = pParams.invulnSec + 2.5;
            if (dist <= 3.5) {
              b.stunTimer = Math.max(b.stunTimer ?? 0, 0.9);
            }
          }
          if (dist <= 3.5) {
            damageBuilding(battle, b, blastDmg, pools, true);
          }
        }
      }
      for (const enemy of battle.troops) {
        if (!enemy.dead && enemy.defendingTeam && dist2D(tr.x, tr.y, enemy.x, enemy.y) <= 3.5) {
          damageTroop(enemy, blastDmg, pools, true, battle);
        }
      }

      if (pools) {
        spawnParticles(pools, tr.x, tr.y, 32, '#f97316', 4.0, 5.8, 0.5);
        spawnParticles(pools, tr.x, tr.y, 18, '#fde047', 3.0, 4.4, 0.4);
        spawnFloatingText(pools, tr.x, tr.y, '🔥 不朽战魂 · 涅槃重生！', '#fb923c', {
          anchorPx: 72,
          riseSpeedPx: 46,
          scale: 1.3,
          kind: 'damage_troop',
          maxLife: 1.3,
        });
      }
      sound.playHeroAbility();
      return;
    }
  }

  tr.hp -= remDamage;
  tr.hitFlashTimer = 0.08;
  if (tr.hp <= 0) {
    tr.hp = 0;
    tr.dead = true;
    tr.koTimer = 0.35;

    if (battle?.isTroopBattleMode && tr.defendingTeam) {
      battle.momentum = Math.min(100, (battle.momentum ?? 0) + 10);
      battle.comboCount = (battle.comboCount ?? 0) + 1;
      battle.comboTimer = COMBO_WINDOW_SEC;
    }

    // Titan Split blessing: when Giant dies, split into 2 Barbarian guards
    if (battle && tr.type === 'giant' && !tr.defendingTeam && battle.expeditionBlessings?.includes('titan_split')) {
      for (let i = 0; i < 2; i++) {
        const seq = battle.nextEntitySeq++;
        battle.troops.push({
          id: `split_guard_${seq}`,
          type: 'barbarian',
          x: tr.x + (i === 0 ? -0.4 : 0.4),
          y: tr.y + (i === 0 ? -0.4 : 0.4),
          hp: 175,
          maxHp: 175,
          isAir: false,
          targetId: null,
          attackCooldown: 0.15,
          walkPhase: 0,
          facingX: tr.facingX,
          facingY: tr.facingY,
          hitFlashTimer: 0,
          attackAnimTimer: 0,
          koTimer: 0,
          dead: false,
          rageTimer: 3.5,
          healTimer: 0,
          level: tr.level ?? 1,
        });
      }
    }

    if (battle && tr.defendingTeam) {
      recordBattleMomentum(battle, tr.isHero ? 25 : 14);
      if (pools) {
        spawnParticles(pools, tr.x, tr.y, tr.isHero ? 18 : 10, '#fb923c', 2.8, 4.0, 0.35);
      }
    }
  }
  if (pools) {
    spawnDamageNumber(pools, tr.x, tr.y, amount, {
      kind: 'troop',
      isAir: tr.isAir,
      isHeavy,
    });
  }
}

export function getBattleTimeScale(battle: BattleState): number {
  if (battle.hitstopTimer > 0) return 0;
  const rem = battle.timeDilationTimer ?? 0;
  if (rem <= 0) return 1.0;
  const total = battle.timeDilationTotalSec ?? DUAL_HERO_TIME_DILATION_SEC;
  const progress = Math.max(0, Math.min(1, 1 - rem / Math.max(0.01, total)));
  if (progress <= 0.55) {
    return DUAL_HERO_TIME_DILATION_MIN_SCALE;
  }
  const t = (progress - 0.55) / 0.45;
  return Number(
    (DUAL_HERO_TIME_DILATION_MIN_SCALE + (1 - DUAL_HERO_TIME_DILATION_MIN_SCALE) * t * t).toFixed(4)
  );
}

export function stepBattle(
  battle: BattleState,
  rawDt: number,
  pools?: VFXPools
): void {
  const realDt = Math.min(Math.max(rawDt, 0), 0.05);
  if (battle.phase === 'ended') return;

  // Decay camera trauma & VFX pools at real-time cadence even during hitstop / time dilation
  battle.cameraTrauma = Math.max(0, battle.cameraTrauma - realDt * 2.2);

  if (pools) {
    for (const p of pools.particles) {
      if (!p.active) continue;
      p.life += realDt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * realDt;
      p.y += p.vy * realDt;
      p.vz -= p.gravity * realDt;
      p.z = Math.max(0, p.z + p.vz * realDt);
      if (p.z === 0 && p.vz < 0) {
        p.vz *= -0.3;
      }
    }
    for (const t of pools.texts) {
      if (!t.active) continue;
      t.life += realDt;
      if (t.life >= t.maxLife) {
        t.active = false;
        continue;
      }
      t.y += t.vy * realDt;
      t.risePx += t.riseSpeedPx * realDt;
    }
    if (pools.screenParticles) {
      for (const sp of pools.screenParticles) {
        if (!sp.active) continue;
        sp.life += realDt;
        if (sp.life >= sp.maxLife) {
          sp.active = false;
          continue;
        }
        sp.nx += sp.vx * realDt;
        sp.ny += sp.vy * realDt;
        if (sp.spin) {
          sp.angle += sp.spin * realDt;
        }
      }
    }
  }

  // Advance full-screen Dual Hero Synergy VFX sequence stages in real-time
  if ((battle.synergyVfxTimer ?? 0) > 0) {
    battle.synergyVfxTimer = Math.max(0, (battle.synergyVfxTimer ?? 0) - realDt);
    const total = battle.synergyVfxTotalSec ?? 2.4;
    const elapsedVfx = total - battle.synergyVfxTimer;
    const prevStage = battle.synergyVfxStageTriggered ?? 1;
    const anchor = battle.synergyVfxAnchor;

    if (prevStage < 2 && elapsedVfx >= 0.25) {
      battle.synergyVfxStageTriggered = 2;
      if (pools) {
        spawnDualSynergyScreenWave(pools, 2);
        if (anchor) {
          spawnParticles(pools, anchor.x, anchor.y, 18, '#fde047', 4.8, 4.5, 0.5);
        }
      }
    } else if (prevStage < 3 && elapsedVfx >= 0.65) {
      battle.synergyVfxStageTriggered = 3;
      if (pools) {
        spawnDualSynergyScreenWave(pools, 3);
        if (anchor) {
          spawnParticles(pools, anchor.queenX, anchor.queenY, 16, '#e879f9', 4.6, 4.2, 0.7);
        }
      }
    } else if (prevStage < 4 && elapsedVfx >= 1.15) {
      battle.synergyVfxStageTriggered = 4;
      if (pools) {
        spawnDualSynergyScreenWave(pools, 4);
        if (anchor) {
          spawnParticles(pools, anchor.kingX, anchor.kingY, 16, '#fbbf24', 4.2, 4.2, 0.5);
        }
      }
    }
  }

  if (battle.phase === 'scouting') {
    battle.scoutTimeSec -= realDt;
    if (battle.scoutTimeSec <= 0) {
      battle.phase = 'fighting';
    }
    return;
  }

  // Hitstop pause for heavy destruction impact
  if (battle.hitstopTimer > 0) {
    battle.hitstopTimer = Math.max(0, battle.hitstopTimer - realDt);
    return;
  }

  // Time dilation slows combat simulation while keeping VFX responsive
  const timeScale = getBattleTimeScale(battle);
  if ((battle.timeDilationTimer ?? 0) > 0) {
    battle.timeDilationTimer = Math.max(0, (battle.timeDilationTimer ?? 0) - realDt);
  }
  const dt = realDt * timeScale;

  battle.elapsedSec += dt;
  battle.timeRemainingSec = Math.max(0, battle.timeRemainingSec - dt);
  if ((battle.flareCooldownSec ?? 0) > 0) {
    battle.flareCooldownSec = Math.max(0, (battle.flareCooldownSec ?? 0) - dt);
  }
  if ((battle.defenseOverdriveTimer ?? 0) > 0) {
    battle.defenseOverdriveTimer = Math.max(0, (battle.defenseOverdriveTimer ?? 0) - dt);
  }
  if ((battle.comboTimer ?? 0) > 0) {
    battle.comboTimer = Math.max(0, (battle.comboTimer ?? 0) - dt);
    if (battle.comboTimer <= 0) {
      battle.comboCount = 0;
    }
  }
  if (battle.combatBanner) {
    battle.combatBanner.timer -= dt;
    if (battle.combatBanner.timer <= 0) {
      battle.combatBanner = null;
    }
  }
  if (battle.activeFlare) {
    battle.activeFlare.remainingSec -= dt;
    if (battle.activeFlare.remainingSec <= 0) {
      battle.activeFlare = null;
    }
  }

  if ((battle.dualHeroSynergyActiveTimer ?? 0) > 0) {
    battle.dualHeroSynergyActiveTimer = Math.max(0, (battle.dualHeroSynergyActiveTimer ?? 0) - dt);
  }

  // Clash Royale Elixir generation, Double Elixir & Enemy AI card play
  if (battle.isTroopBattleMode) {
    const shouldDouble = Boolean(battle.crOvertime || battle.timeRemainingSec <= 60);
    if (shouldDouble && !battle.crDoubleElixir) {
      battle.crDoubleElixir = true;
      battle.combatBanner = {
        text: '💧 进入双倍圣水时刻！圣水回复速度翻倍！',
        tone: 'gold',
        timer: 3.4,
      };
      sound.playHorn();
    }
    const regenRate = CR_ELIXIR_REGEN_PER_SEC * (battle.crDoubleElixir ? 2 : 1);
    const maxElixir = battle.crMaxElixir ?? CR_MAX_ELIXIR;
    battle.crPlayerElixir = Math.min(maxElixir, (battle.crPlayerElixir ?? 0) + regenRate * dt);
    battle.crEnemyElixir = Math.min(maxElixir, (battle.crEnemyElixir ?? 0) + regenRate * dt);
    stepClashRoyaleEnemyAI(battle, dt, pools);
  }

  // Dual Hero synergy charge accumulation & Regal Resonance blessing
  const kingHero = battle.troops.find(
    (t) => t.isHero && t.heroKind === 'barbarian_king' && !t.defendingTeam && !t.dead
  );
  const queenHero = battle.troops.find(
    (t) => t.isHero && t.heroKind === 'archer_queen' && !t.defendingTeam && !t.dead
  );
  if (kingHero && queenHero) {
    battle.dualHeroSynergyCharge = Math.min(100, (battle.dualHeroSynergyCharge ?? 0) + dt * 2.2);
    if (battle.expeditionBlessings?.includes('regal_resonance')) {
      kingHero.hp = Math.min(kingHero.maxHp, kingHero.hp + kingHero.maxHp * 0.02 * dt);
      queenHero.hp = Math.min(queenHero.maxHp, queenHero.hp + queenHero.maxHp * 0.02 * dt);
    }
  }

  // 0. Release enemy Clan Castle / Town Hall garrison when attackers breach perimeter
  if (
    !battle.isNightRaid &&
    !battle.enemyGarrisonReleased &&
    battle.enemyGarrison &&
    battle.enemyGarrison.length > 0 &&
    battle.enemyGarrisonAnchor
  ) {
    const anchor = battle.enemyGarrisonAnchor;
    const breached =
      battle.destructionPercent >= 32 ||
      battle.troops.some(
        (tr) =>
          !tr.dead &&
          !tr.defendingTeam &&
          !tr.id.startsWith('militia_') &&
          (tr.cloakTimer ?? 0) <= 0 &&
          dist2D(tr.x, tr.y, anchor.gx, anchor.gy) <= GARRISON_TRIGGER_RADIUS
      );
    if (breached) {
      battle.enemyGarrisonReleased = true;
      const squad = battle.enemyGarrison;
      squad.forEach((entry, idx) => {
        const def = TROOP_CATALOG[entry.type];
        const lvStats = getTroopLevelStats(entry.type, entry.level);
        const angle = (idx / Math.max(1, squad.length)) * Math.PI * 2 + 0.35;
        const sx = Math.max(0.8, Math.min(GRID_SIZE - 0.8, anchor.gx + Math.cos(angle) * 1.15));
        const sy = Math.max(0.8, Math.min(GRID_SIZE - 0.8, anchor.gy + Math.sin(angle) * 1.15));
        const seq = battle.nextEntitySeq++;
        battle.troops.push({
          id: `def_cc_${seq}`,
          type: entry.type,
          x: sx,
          y: sy,
          hp: lvStats.hp,
          maxHp: lvStats.hp,
          isAir: def.isAir,
          targetId: null,
          attackCooldown: 0.25,
          walkPhase: (seq * 0.8) % (Math.PI * 2),
          facingX: Math.cos(angle),
          facingY: Math.sin(angle),
          hitFlashTimer: 0,
          attackAnimTimer: 0,
          koTimer: 0,
          dead: false,
          rageTimer: 0,
          healTimer: 0,
          level: entry.level,
          defendingTeam: true,
        });
        if (pools) {
          spawnParticles(pools, sx, sy, 8, '#f97316', 2.4, 3.6, 0.3);
        }
      });
      battle.combatBanner = {
        text: `⚠ 敌方守军出击！${squad.length} 支拦截部队涌出防线！`,
        tone: 'warning',
        timer: 3.4,
      };
      if (pools) {
        spawnFloatingText(pools, anchor.gx, anchor.gy, '⚠ 守军出击！', '#fb923c', {
          anchorPx: 98,
          riseSpeedPx: 38,
          scale: 1.2,
          kind: 'damage_building',
          maxLife: 1.05,
        });
      }
      sound.playHorn();
    }
  }

  // 1. Update spells
  for (let i = battle.spells.length - 1; i >= 0; i--) {
    const sp = battle.spells[i];
    sp.remainingSec -= dt;
    sp.pulsePhase += dt * 4;
    if (sp.remainingSec <= 0) {
      battle.spells.splice(i, 1);
      continue;
    }
    const sDef = SPELL_CATALOG[sp.type];
    const sStats = getSpellLevelStats(sp.type, sp.level ?? 1);
    for (const tr of battle.troops) {
      if (tr.dead || tr.defendingTeam || tr.id.startsWith('militia_')) continue;
      if (dist2D(tr.x, tr.y, sp.x, sp.y) <= sp.radius) {
        if (sp.type === 'heal' && (sStats.healPerSec ?? sDef.healPerSec)) {
          const healRate = sStats.healPerSec ?? sDef.healPerSec ?? 42;
          tr.hp = Math.min(tr.maxHp, tr.hp + healRate * dt);
          tr.healTimer = 0.25;
        } else if (sp.type === 'rage') {
          tr.rageTimer = 0.25;
        } else if (sp.type === 'jump' && !tr.isAir) {
          tr.jumpTimer = 0.35;
        }
      }
    }
    if (sp.type === 'freeze') {
      for (const b of battle.buildings) {
        if (b.destroyed || b.friendlyTeam) continue;
        if (!isDefenseBuilding(b.type) && !b.isKingTower) continue;
        if (b.isHiddenDefense && !b.revealed) continue;
        if (distanceToBuildingEdge(sp.x, sp.y, b.gx, b.gy, b.size) <= sp.radius) {
          b.frozenTimer = Math.max(b.frozenTimer ?? 0, 0.25);
        }
      }
      for (const tr of battle.troops) {
        if (tr.dead || (!tr.defendingTeam && !tr.id.startsWith('militia_'))) continue;
        if (dist2D(sp.x, sp.y, tr.x, tr.y) <= sp.radius) {
          tr.frozenTimer = Math.max(tr.frozenTimer ?? 0, 0.25);
        }
      }
    }
  }

  // 1b. Reveal Hidden Teslas & Trigger Hidden Traps
  const visibleNonHiddenAlive = battle.buildings.some(
    (b) =>
      !b.destroyed &&
      b.type !== 'wall' &&
      !isDecorationBuilding(b.type) &&
      !b.isHiddenTrap &&
      !(b.isHiddenDefense && !b.revealed)
  );
  for (const b of battle.buildings) {
    if (b.triggerAnimTimer && b.triggerAnimTimer > 0) {
      b.triggerAnimTimer = Math.max(0, b.triggerAnimTimer - dt);
    }
    if (b.destroyed) continue;
    const bx = b.gx + b.size / 2;
    const by = b.gy + b.size / 2;
    const def = BUILDING_CATALOG[b.type];

    if (b.isHiddenDefense && !b.revealed) {
      const trigRange = def.triggerRange ?? 5.5;
      const nearbyAttacker = battle.troops.some(
        (tr) =>
          !tr.dead &&
          !tr.defendingTeam &&
          !tr.id.startsWith('militia_') &&
          dist2D(bx, by, tr.x, tr.y) <= trigRange
      );
      if (nearbyAttacker || battle.destructionPercent >= 51 || !visibleNonHiddenAlive) {
        b.revealed = true;
        b.triggerAnimTimer = 0.5;
        if (pools) {
          spawnParticles(pools, bx, by, 14, '#38bdf8', 3.0, 4.2, 0.4);
          spawnFloatingText(pools, bx, by, '⚡ 电磁塔现身！', '#38bdf8', {
            anchorPx: 72,
            riseSpeedPx: 32,
            scale: 1.08,
            kind: 'damage_building',
            maxLife: 0.9,
          });
        }
        sound.playHeroDeploy();
      }
      continue;
    }

    if (b.isHiddenTrap && !b.triggered) {
      const trigRange = def.triggerRange ?? 1.6;
      const domain = def.trapTargetDomain ?? 'ground';
      const triggerer = battle.troops.find((tr) => {
        if (tr.dead || tr.defendingTeam || tr.id.startsWith('militia_')) return false;
        if (domain === 'air' && !tr.isAir) return false;
        if (domain === 'ground' && tr.isAir) return false;
        if (b.type === 'spring_trap' && tr.isHero) return false;
        return dist2D(bx, by, tr.x, tr.y) <= trigRange;
      });

      if (triggerer) {
        b.triggered = true;
        b.revealed = true;
        b.destroyed = true;
        b.triggerAnimTimer = 0.6;
        const lvStats = def.levels[Math.min(b.level, def.levels.length) - 1] ?? def.levels[0];

        if (b.type === 'spring_trap') {
          let cap = lvStats.trapSpringCapacity ?? 15;
          const splashR = lvStats.trapSplashRadius ?? 1.6;
          const candidates = battle.troops
            .filter(
              (tr) =>
                !tr.dead &&
                !tr.defendingTeam &&
                !tr.id.startsWith('militia_') &&
                !tr.isAir &&
                !tr.isHero &&
                dist2D(bx, by, tr.x, tr.y) <= splashR
            )
            .sort((a, c) => dist2D(bx, by, a.x, a.y) - dist2D(bx, by, c.x, c.y));
          for (const targetTr of candidates) {
            const space = TROOP_CATALOG[targetTr.type].housingSpace;
            if (space <= cap) {
              cap -= space;
              targetTr.hp = 0;
              targetTr.dead = true;
              targetTr.koTimer = 0.55;
              targetTr.ejectedTimer = 0.55;
              if (pools) {
                spawnFloatingText(pools, targetTr.x, targetTr.y, '弹飞！', '#fde047', {
                  anchorPx: 44,
                  riseSpeedPx: 54,
                  scale: 1.05,
                  kind: 'damage_troop',
                  maxLife: 0.75,
                });
              }
            }
          }
          if (pools) {
            spawnParticles(pools, bx, by, 14, '#fbbf24', 2.6, 3.8, 0.4);
          }
          sound.playCannonFire();
        } else {
          const expTrapMult = battle.isExpedition
            ? Math.max(1, battle.expeditionDifficultyMultiplier ?? 1)
            : 1;
          const blastDamage = Math.round((lvStats.trapDamage ?? 180) * expTrapMult);
          const blastRadius = lvStats.trapSplashRadius ?? 2.4;
          for (const tr of battle.troops) {
            if (tr.dead || tr.defendingTeam || tr.id.startsWith('militia_')) continue;
            if (domain === 'air' && !tr.isAir) continue;
            if (domain === 'ground' && tr.isAir) continue;
            if (dist2D(bx, by, tr.x, tr.y) <= blastRadius) {
              damageTroop(tr, blastDamage, pools, b.type === 'giant_bomb', battle);
            }
          }
          if (pools) {
            spawnParticles(
              pools,
              bx,
              by,
              b.type === 'giant_bomb' ? 28 : 16,
              domain === 'air' ? '#38bdf8' : '#f97316',
              3.8,
              b.type === 'giant_bomb' ? 5.6 : 4.2,
              0.4
            );
            spawnFloatingText(
              pools,
              bx,
              by,
              b.type === 'giant_bomb' ? '💥 巨型爆破！' : b.type === 'air_bomb' ? '💥 空中炸弹！' : '💥 隐形炸弹！',
              '#f97316',
              {
                anchorPx: 56,
                riseSpeedPx: 38,
                scale: b.type === 'giant_bomb' ? 1.25 : 1.05,
                kind: 'damage_troop',
                maxLife: 0.9,
              }
            );
          }
          battle.cameraTrauma = Math.min(1, battle.cameraTrauma + (b.type === 'giant_bomb' ? 0.38 : 0.16));
          sound.playExplosion();
        }
      }
    }
  }

  // 2. Update troops
  for (const tr of battle.troops) {
    if (tr.hitFlashTimer > 0) tr.hitFlashTimer = Math.max(0, tr.hitFlashTimer - dt);
    if (tr.attackAnimTimer > 0) tr.attackAnimTimer = Math.max(0, tr.attackAnimTimer - dt);
    if (tr.rageTimer > 0) tr.rageTimer = Math.max(0, tr.rageTimer - dt);
    if (tr.healTimer > 0) tr.healTimer = Math.max(0, tr.healTimer - dt);
    if (tr.jumpTimer && tr.jumpTimer > 0) tr.jumpTimer = Math.max(0, tr.jumpTimer - dt);
    if (tr.cloakTimer && tr.cloakTimer > 0) tr.cloakTimer = Math.max(0, tr.cloakTimer - dt);
    if (tr.frozenTimer && tr.frozenTimer > 0) tr.frozenTimer = Math.max(0, tr.frozenTimer - dt);
    if (tr.warCryTimer && tr.warCryTimer > 0) tr.warCryTimer = Math.max(0, tr.warCryTimer - dt);
    if (tr.invulnTimer && tr.invulnTimer > 0) tr.invulnTimer = Math.max(0, tr.invulnTimer - dt);
    if (tr.phaseEvadeCooldown && tr.phaseEvadeCooldown > 0) {
      tr.phaseEvadeCooldown = Math.max(0, tr.phaseEvadeCooldown - dt);
    }
    if (tr.isMirrorClone && tr.lifetimeTimer !== undefined && !tr.dead) {
      tr.lifetimeTimer -= dt;
      if (tr.lifetimeTimer <= 0) {
        tr.hp = 0;
        tr.dead = true;
        tr.koTimer = 0.25;
        continue;
      }
    }

    if (tr.dead) {
      tr.koTimer = Math.max(0, tr.koTimer - dt);
      if (tr.ejectedTimer && tr.ejectedTimer > 0) {
        tr.ejectedTimer = Math.max(0, tr.ejectedTimer - dt);
      }
      continue;
    }

    if (tr.frozenTimer && tr.frozenTimer > 0) {
      continue;
    }

    const def = TROOP_CATALOG[tr.type];
    const isHeroKing = Boolean(tr.isHero && tr.heroKind === 'barbarian_king');
    const isHeroQueen = Boolean(tr.isHero && tr.heroKind === 'archer_queen');
    const kingStats = isHeroKing ? getHeroKingStats(tr.level ?? 1) : null;
    const queenStats = isHeroQueen || tr.isMirrorClone ? getHeroQueenStats(tr.level ?? 1) : null;
    const heroStats = isHeroKing ? kingStats : isHeroQueen ? queenStats : null;

    const isDefender = tr.id.startsWith('militia_') || Boolean(tr.defendingTeam);
    const kingPassives =
      !isDefender && isHeroKing && battle.heroEquipment
        ? getHeroEquipmentPassives(battle.heroEquipment, 'barbarian_king')
        : null;
    const queenPassives =
      !isDefender && (isHeroQueen || tr.isMirrorClone) && battle.heroEquipment
        ? getHeroEquipmentPassives(battle.heroEquipment, 'archer_queen')
        : null;
    const bossTemplate =
      tr.isExpeditionBoss && tr.bossId ? EXPEDITION_BOSS_CATALOG[tr.bossId] : null;
    const baseMoveSpeed = bossTemplate
      ? bossTemplate.speed
      : heroStats
        ? heroStats.moveSpeed
        : def.moveSpeed;
    const baseAttackSpeed = heroStats ? heroStats.attackSpeed : def.attackSpeed;
    const eliteSpeedMult = tr.eliteKind === 'berserker' ? 1.45 : 1.0;
    const trialSpeedMult = !isDefender && battle.trialModifier === 'wind_rush' ? 1.35 : 1.0;
    const flareSpeedMult =
      !isDefender &&
      battle.activeFlare &&
      dist2D(tr.x, tr.y, battle.activeFlare.x, battle.activeFlare.y) <= BATTLE_FLARE_RADIUS
        ? 1.25
        : 1.0;
    const warCrySpeedMult = !isDefender && (tr.warCryTimer ?? 0) > 0 ? 1.3 : 1.0;
    const speedMult =
      (tr.rageTimer > 0 ? (heroStats ? heroStats.abilitySpeedBoost : (SPELL_CATALOG.rage.speedBoost ?? 1.6)) : 1) *
      eliteSpeedMult *
      trialSpeedMult *
      flareSpeedMult *
      warCrySpeedMult;
    const crossbowAsBuff = queenPassives?.hasShadowCrossbow && isHeroQueen ? 1.25 : 1.0;
    const attackSpeedBuff =
      (!isDefender && battle.trialBlessing === 'swift_deploy' ? 1.2 : 1.0) *
      (!isDefender && (tr.warCryTimer ?? 0) > 0 ? 1.3 : 1.0) *
      crossbowAsBuff;
    const eliteDmgMult = tr.eliteKind === 'berserker' ? 1.35 : 1.0;
    const warCryDmgMult = !isDefender && (tr.warCryTimer ?? 0) > 0 ? 1.25 : 1.0;
    const fortressBreakerMult =
      !isDefender &&
      battle.trialModifier === 'iron_fortress' &&
      (tr.type === 'giant' ||
        tr.type === 'wall_breaker' ||
        (tr.isHero && tr.heroKind === 'barbarian_king'))
        ? 1.45
        : 1.0;
    const eqDpsMult = kingPassives
      ? kingPassives.dpsMult
      : isHeroQueen && queenPassives
        ? queenPassives.dpsMult
        : 1.0;
    const dmgMult =
      (tr.rageTimer > 0 ? (heroStats ? heroStats.abilityDamageBoost : (SPELL_CATALOG.rage.damageBoost ?? 1.7)) : 1) *
      (tr.isReinforcement ? 1.15 : 1) *
      eliteDmgMult *
      fortressBreakerMult *
      warCryDmgMult *
      eqDpsMult;

    // Clash Royale Symmetrical Two-Sided Troop/Tower AI
    if (battle.isTroopBattleMode) {
      const isRed = Boolean(tr.defendingTeam);
      const enemyIsRed = !isRed;
      const canHitAir = Boolean(isHeroQueen || tr.isMirrorClone || tr.type === 'archer' || tr.type === 'minion');
      const preferBuildingOnly = def.favoriteTarget === 'defense' || def.favoriteTarget === 'resource';

      // Target nearest visible enemy building on the opposing half
      let bldTarget = tr.targetId
        ? battle.buildings.find(
            (b) =>
              b.id === tr.targetId &&
              !b.destroyed &&
              Boolean(b.friendlyTeam) === isRed &&
              !b.isHiddenTrap &&
              !(b.isHiddenDefense && !b.revealed)
          ) ?? null
        : null;
      if (!bldTarget) {
        bldTarget = selectTargetForTroop(tr, battle.buildings, isRed);
        tr.targetId = bldTarget ? bldTarget.id : null;
      }

      // Target nearest opposing troop within aggro radius (unless troop ignores troops to rush buildings)
      let troopTarget: BattleTroop | null = null;
      let troopTargetDist = Infinity;
      if (!preferBuildingOnly) {
        const bldDist = bldTarget
          ? distanceToBuildingEdge(tr.x, tr.y, bldTarget.gx, bldTarget.gy, bldTarget.size)
          : Infinity;
        const aggroRadius = bldTarget ? 6.2 : 999;
        for (const other of battle.troops) {
          if (other.dead || Boolean(other.defendingTeam) !== enemyIsRed) continue;
          if ((other.cloakTimer ?? 0) > 0) continue;
          if (other.isAir && !canHitAir) continue;
          const d = dist2D(tr.x, tr.y, other.x, other.y);
          if (d <= aggroRadius && (d <= bldDist + 0.9 || !bldTarget) && d < troopTargetDist) {
            troopTargetDist = d;
            troopTarget = other;
          }
        }
      }

      const canBypassRiver = Boolean(tr.isAir || def.canJumpWalls || (tr.jumpTimer ?? 0) > 0);
      if (troopTarget) {
        const dx = troopTarget.x - tr.x;
        const dy = troopTarget.y - tr.y;
        const d = Math.hypot(dx, dy) || 1;
        tr.facingX = dx / d;
        tr.facingY = dy / d;
        const duelRange = heroStats ? heroStats.range : def.range;
        if (troopTargetDist > duelRange) {
          const stepDist = baseMoveSpeed * speedMult * dt;
          const steered = steerPositionWithBridges(tr.x, tr.y, troopTarget.x, troopTarget.y, stepDist, canBypassRiver);
          tr.x = steered.nx;
          tr.y = steered.ny;
          tr.facingX = steered.dirX;
          tr.facingY = steered.dirY;
          tr.walkPhase = (tr.walkPhase + stepDist * 4.5) % (Math.PI * 2);
        } else {
          tr.attackCooldown -= dt * speedMult * attackSpeedBuff;
          if (tr.attackCooldown <= 0) {
            tr.attackCooldown = baseAttackSpeed;
            tr.attackAnimTimer = 0.22;
            const lvStats = getTroopLevelStats(tr.type, tr.level ?? 1);
            const hitDmg = heroStats
              ? heroStats.dps * heroStats.attackSpeed * dmgMult
              : lvStats.dps * def.attackSpeed * dmgMult;
            if (canHitAir && (isHeroQueen || tr.type === 'archer' || tr.type === 'minion')) {
              battle.projectiles.push({
                id: `pr_${battle.nextEntitySeq++}`,
                kind: isHeroQueen ? 'queen_arrow' : tr.type === 'minion' ? 'minion_bolt' : 'troop_arrow',
                startX: tr.x,
                startY: tr.y,
                x: tr.x,
                y: tr.y,
                targetX: troopTarget.x,
                targetY: troopTarget.y,
                targetEntityId: troopTarget.id,
                targetIsTroop: true,
                progress: 0,
                duration: isHeroQueen ? 0.16 : 0.2,
                arcHeight: tr.type === 'minion' ? 0.35 : 0.65,
                damage: hitDmg,
                splashRadius: 0,
                hitsAir: true,
                hitsGround: true,
                sourceFriendlyTeam: !isRed,
              });
              sound.playArrowShot();
            } else if (def.whirlwindSplash) {
              const cleaveRadius = def.splashRadius ?? 1.75;
              for (const u of battle.troops) {
                if (u.dead || Boolean(u.defendingTeam) !== enemyIsRed || u.isAir) continue;
                if (dist2D(tr.x, tr.y, u.x, u.y) <= cleaveRadius) {
                  damageTroop(u, hitDmg, pools, true, battle);
                }
              }
              for (const b of battle.buildings) {
                if (b.destroyed || Boolean(b.friendlyTeam) !== isRed) continue;
                if (distanceToBuildingEdge(tr.x, tr.y, b.gx, b.gy, b.size) <= cleaveRadius) {
                  damageBuilding(battle, b, hitDmg, pools, true);
                }
              }
              if (pools) spawnParticles(pools, tr.x, tr.y, 12, '#f43f5e', 3.0, 3.8, 0.3);
              sound.playDeployTroop();
            } else if (tr.type === 'wall_breaker') {
              const bombRadius = 2.4;
              for (const u of battle.troops) {
                if (u.dead || Boolean(u.defendingTeam) !== enemyIsRed || u.isAir) continue;
                if (dist2D(tr.x, tr.y, u.x, u.y) <= bombRadius) {
                  damageTroop(u, hitDmg * 2.5, pools, true, battle);
                }
              }
              tr.hp = 0;
              tr.dead = true;
              tr.koTimer = 0.4;
              sound.playExplosion();
              if (pools) spawnParticles(pools, tr.x, tr.y, 18, '#f97316', 3.4, 4.6, 0.4);
            } else {
              damageTroop(troopTarget, hitDmg, pools, Boolean(heroStats), battle);
              if (pools) spawnParticles(pools, troopTarget.x, troopTarget.y, 6, '#fde047', 1.8, 2.5, 0.3);
              sound.playDeployTroop();
            }
          }
        }
        continue;
      }

      if (bldTarget) {
        const tx = bldTarget.gx + bldTarget.size / 2;
        const ty = bldTarget.gy + bldTarget.size / 2;
        const edgeDist = distanceToBuildingEdge(tr.x, tr.y, bldTarget.gx, bldTarget.gy, bldTarget.size);
        const effectiveRange = heroStats ? heroStats.range : def.range;
        if (edgeDist > effectiveRange) {
          const stepDist = baseMoveSpeed * speedMult * dt;
          const steered = steerPositionWithBridges(tr.x, tr.y, tx, ty, stepDist, canBypassRiver);
          tr.x = steered.nx;
          tr.y = steered.ny;
          tr.facingX = steered.dirX;
          tr.facingY = steered.dirY;
          tr.walkPhase = (tr.walkPhase + stepDist * 4.2) % (Math.PI * 2);
        } else {
          const dx = tx - tr.x;
          const dy = ty - tr.y;
          const d = Math.hypot(dx, dy) || 1;
          tr.facingX = dx / d;
          tr.facingY = dy / d;
          tr.attackCooldown -= dt * speedMult * attackSpeedBuff;
          if (tr.attackCooldown <= 0) {
            tr.attackCooldown = baseAttackSpeed;
            tr.attackAnimTimer = 0.22;
            const lvStats = getTroopLevelStats(tr.type, tr.level ?? 1);
            const hitDmg = heroStats
              ? heroStats.dps * heroStats.attackSpeed * dmgMult
              : lvStats.dps * def.attackSpeed * dmgMult;
            if (isHeroQueen || tr.type === 'archer' || tr.type === 'minion') {
              battle.projectiles.push({
                id: `pr_${battle.nextEntitySeq++}`,
                kind: isHeroQueen ? 'queen_arrow' : tr.type === 'minion' ? 'minion_bolt' : 'troop_arrow',
                startX: tr.x,
                startY: tr.y,
                x: tr.x,
                y: tr.y,
                targetX: tx,
                targetY: ty,
                targetEntityId: bldTarget.id,
                targetIsTroop: false,
                progress: 0,
                duration: isHeroQueen ? 0.16 : 0.22,
                arcHeight: tr.type === 'minion' ? 0.35 : 0.75,
                damage: hitDmg,
                splashRadius: 0,
                hitsAir: false,
                hitsGround: true,
                sourceFriendlyTeam: !isRed,
              });
              sound.playArrowShot();
            } else if (tr.type === 'wall_breaker') {
              for (const b of battle.buildings) {
                if (b.destroyed || Boolean(b.friendlyTeam) !== isRed) continue;
                if (distanceToBuildingEdge(tr.x, tr.y, b.gx, b.gy, b.size) <= (def.splashRadius ?? 1.8)) {
                  damageBuilding(battle, b, hitDmg * 2.2, pools, true);
                }
              }
              tr.hp = 0;
              tr.dead = true;
              tr.koTimer = 0.35;
              if (pools) spawnParticles(pools, tr.x, tr.y, 18, '#fb923c', 3.8, 5, 0.4);
              sound.playExplosion();
            } else if (tr.type === 'balloon') {
              for (const b of battle.buildings) {
                if (b.destroyed || Boolean(b.friendlyTeam) !== isRed) continue;
                if (distanceToBuildingEdge(tr.x, tr.y, b.gx, b.gy, b.size) <= (def.splashRadius ?? 1.4)) {
                  damageBuilding(battle, b, hitDmg, pools, true);
                }
              }
              if (pools) spawnParticles(pools, tx, ty, 12, '#f97316', 2.8, 4.2, 0.3);
              sound.playCannonFire();
            } else if (def.whirlwindSplash) {
              const cleaveRadius = def.splashRadius ?? 1.75;
              for (const b of battle.buildings) {
                if (b.destroyed || Boolean(b.friendlyTeam) !== isRed) continue;
                if (distanceToBuildingEdge(tr.x, tr.y, b.gx, b.gy, b.size) <= cleaveRadius) {
                  damageBuilding(battle, b, hitDmg, pools, true);
                }
              }
              for (const u of battle.troops) {
                if (u.dead || Boolean(u.defendingTeam) !== enemyIsRed || u.isAir) continue;
                if (dist2D(tr.x, tr.y, u.x, u.y) <= cleaveRadius) {
                  damageTroop(u, hitDmg, pools, true, battle);
                }
              }
              if (pools) spawnParticles(pools, tr.x, tr.y, 12, '#f43f5e', 3.0, 3.8, 0.3);
              sound.playDeployTroop();
            } else {
              damageBuilding(battle, bldTarget, hitDmg, pools, Boolean(heroStats) || tr.rageTimer > 0);
              if (pools) spawnParticles(pools, tx, ty, 4, '#fde047', 1.6, 2.5, 0.3);
              sound.playDeployTroop();
            }
          }
        }
      }
      continue;
    }

    if (isDefender) {
      // Friendly town guard militia or defending Clan Castle / hero / Expedition Boss units: hunt closest visible enemy attacker!
      const attackers = battle.troops.filter(
        (t) => !t.dead && !t.id.startsWith('militia_') && !t.defendingTeam && (t.cloakTimer ?? 0) <= 0
      );

      // Unique Expedition Boss active skill execution
      if (tr.isExpeditionBoss && tr.bossId && attackers.length > 0) {
        tr.bossSkillCooldown = Math.max(0, (tr.bossSkillCooldown ?? 0) - dt);
        if (tr.bossSkillCooldown <= 0) {
          tr.bossSkillCooldown = tr.bossSkillInterval ?? 6.5;
          const bossDps = tr.bossSkillDps ?? bossTemplate?.baseDps ?? 145;
          if (tr.bossId === 'abyssal_overlord') {
            const shockDmg = Math.round(bossDps * 1.45);
            for (const atk of attackers) {
              if (dist2D(tr.x, tr.y, atk.x, atk.y) <= 4.2) {
                damageTroop(atk, shockDmg, pools, true, battle);
              }
            }
            tr.shieldHp = (tr.shieldHp ?? 0) + Math.round(tr.maxHp * 0.18);
            if (pools) {
              spawnParticles(pools, tr.x, tr.y, 24, '#f59e0b', 3.6, 5.2, 0.45);
              spawnFloatingText(pools, tr.x, tr.y, '⚡ 深渊震荡波！', '#fbbf24', {
                anchorPx: 74,
                riseSpeedPx: 42,
                scale: 1.25,
                kind: 'damage_building',
                maxLife: 1.1,
              });
            }
          } else if (tr.bossId === 'crimson_archmage') {
            const impactTarget = attackers[0];
            const meteorDmg = Math.round(bossDps * 1.6);
            for (const atk of attackers) {
              if (dist2D(impactTarget.x, impactTarget.y, atk.x, atk.y) <= 3.2) {
                damageTroop(atk, meteorDmg, pools, true, battle);
                atk.frozenTimer = Math.max(atk.frozenTimer ?? 0, 1.5);
              }
            }
            if (pools) {
              spawnParticles(pools, impactTarget.x, impactTarget.y, 26, '#f43f5e', 3.8, 5.4, 0.45);
              spawnFloatingText(pools, impactTarget.x, impactTarget.y, '☄️ 猩红陨星！', '#fb7185', {
                anchorPx: 74,
                riseSpeedPx: 42,
                scale: 1.25,
                kind: 'damage_building',
                maxLife: 1.1,
              });
            }
          } else if (tr.bossId === 'iron_colossus') {
            const cleaveDmg = Math.round(bossDps * 1.1);
            for (const atk of attackers) {
              if (!atk.isAir && dist2D(tr.x, tr.y, atk.x, atk.y) <= 2.4) {
                damageTroop(atk, cleaveDmg, pools, true, battle);
              }
            }
            tr.hp = Math.min(tr.maxHp, tr.hp + Math.round(tr.maxHp * 0.1));
            const guardLevel = Math.max(1, Math.min(5, Math.floor(battle.targetTH / 2)));
            const guardStats = getTroopLevelStats('barbarian', guardLevel);
            for (let g = 0; g < 2; g++) {
              const angle = (g === 0 ? 0.6 : -0.6) + tr.walkPhase;
              const gx = Math.max(0.8, Math.min(GRID_SIZE - 0.8, tr.x + Math.cos(angle) * 1.2));
              const gy = Math.max(0.8, Math.min(GRID_SIZE - 0.8, tr.y + Math.sin(angle) * 1.2));
              battle.troops.push({
                id: `def_boss_guard_${battle.nextEntitySeq++}`,
                type: 'barbarian',
                x: gx,
                y: gy,
                hp: guardStats.hp,
                maxHp: guardStats.hp,
                isAir: false,
                targetId: null,
                attackCooldown: 0.2,
                walkPhase: 0,
                facingX: -1,
                facingY: 0,
                hitFlashTimer: 0,
                attackAnimTimer: 0,
                koTimer: 0,
                dead: false,
                rageTimer: 0,
                healTimer: 0,
                level: guardLevel,
                defendingTeam: true,
              });
            }
            if (pools) {
              spawnParticles(pools, tr.x, tr.y, 24, '#a855f7', 3.4, 4.8, 0.45);
              spawnFloatingText(pools, tr.x, tr.y, '💀 冥卫召唤！', '#d8b4fe', {
                anchorPx: 74,
                riseSpeedPx: 42,
                scale: 1.25,
                kind: 'damage_building',
                maxLife: 1.1,
              });
            }
          }
          battle.combatBanner = {
            text: `👹 ${tr.bossName ?? '远征首领'} 施放唯一技能【${tr.bossSkillName ?? '首领秘技'}】！`,
            tone: 'warning',
            timer: 3.0,
          };
          sound.playHeroAbility();
        }
      }

      let closestAttacker: BattleTroop | null = null;
      let closestDist = Infinity;
      for (const atk of attackers) {
        if (!isHeroQueen && atk.isAir && tr.type !== 'archer' && tr.type !== 'minion') continue;
        const d = dist2D(tr.x, tr.y, atk.x, atk.y);
        if (d < closestDist) {
          closestDist = d;
          closestAttacker = atk;
        }
      }

      if (closestAttacker) {
        const d = closestDist;
        const attackRange = bossTemplate
          ? bossTemplate.range
          : heroStats
            ? heroStats.range
            : def.range;
        if (d > attackRange) {
          const dx = closestAttacker.x - tr.x;
          const dy = closestAttacker.y - tr.y;
          const dist = Math.hypot(dx, dy) || 1;
          const step = baseMoveSpeed * speedMult * dt;
          tr.x += (dx / dist) * Math.min(step, dist);
          tr.y += (dy / dist) * Math.min(step, dist);
          tr.walkPhase = (tr.walkPhase + dt * 8) % (Math.PI * 2);
          tr.facingX = dx / dist;
          tr.facingY = dy / dist;
        } else {
          tr.attackCooldown -= dt;
          if (tr.attackCooldown <= 0) {
            tr.attackCooldown = baseAttackSpeed;
            tr.attackAnimTimer = 0.22;
            const hitDmg = bossTemplate
              ? (tr.bossSkillDps ?? bossTemplate.baseDps) * baseAttackSpeed * dmgMult
              : heroStats
                ? heroStats.dps * heroStats.attackSpeed * dmgMult
                : getTroopLevelStats(tr.type, tr.level).dps * def.attackSpeed * dmgMult;

            if (isHeroQueen || tr.type === 'archer' || tr.type === 'minion') {
              battle.projectiles.push({
                id: `pr_${battle.nextEntitySeq++}`,
                kind: isHeroQueen || tr.isExpeditionBoss ? 'queen_arrow' : tr.type === 'minion' ? 'minion_bolt' : 'troop_arrow',
                startX: tr.x,
                startY: tr.y,
                x: tr.x,
                y: tr.y,
                targetX: closestAttacker.x,
                targetY: closestAttacker.y,
                targetEntityId: closestAttacker.id,
                targetIsTroop: true,
                progress: 0,
                duration: isHeroQueen ? 0.16 : 0.2,
                arcHeight: 0.6,
                damage: hitDmg,
                splashRadius: 0,
                hitsAir: true,
                hitsGround: true,
              });
              sound.playArrowShot();
            } else if (def.whirlwindSplash) {
              const cleaveRadius = def.splashRadius ?? 1.75;
              for (const atk of attackers) {
                if (!atk.isAir && dist2D(tr.x, tr.y, atk.x, atk.y) <= cleaveRadius) {
                  damageTroop(atk, hitDmg, pools, true, battle);
                }
              }
              if (pools) {
                spawnParticles(pools, tr.x, tr.y, 12, '#f97316', 3.0, 3.8, 0.3);
              }
              sound.playDeployTroop();
            } else {
              damageTroop(closestAttacker, hitDmg, pools, Boolean(heroStats || tr.isExpeditionBoss), battle);
              if (pools) {
                spawnParticles(pools, closestAttacker.x, closestAttacker.y, 6, '#38bdf8', 1.8, 2.5, 0.3);
              }
              sound.playDeployTroop();
            }
          }
        }
      }
      continue;
    }

    // Attacker bidirectional duel against nearby enemy defending troops/heroes
    const canEngageDefenders =
      !battle.isNightRaid &&
      (battle.isTroopBattleMode ||
        tr.isHero ||
        tr.type === 'barbarian' ||
        tr.type === 'archer' ||
        tr.type === 'minion' ||
        tr.type === 'valkyrie' ||
        tr.type === 'giant' ||
        tr.type === 'hog_rider' ||
        tr.type === 'goblin' ||
        tr.type === 'balloon' ||
        tr.type === 'wall_breaker');
    if (canEngageDefenders) {
      const aggroRadius = battle.isTroopBattleMode
        ? 999
        : tr.isHero || tr.type === 'archer' || tr.type === 'minion'
          ? 5.2
          : 4.2;
      let nearestDef: BattleTroop | null = null;
      let nearestDefDist = Infinity;
      for (const dtUnit of battle.troops) {
        if (dtUnit.dead || !dtUnit.defendingTeam || (dtUnit.cloakTimer ?? 0) > 0) continue;
        if (dtUnit.isAir && !isHeroQueen && tr.type !== 'archer' && tr.type !== 'minion') continue;
        const d = dist2D(tr.x, tr.y, dtUnit.x, dtUnit.y);
        if (d <= aggroRadius && d < nearestDefDist) {
          nearestDefDist = d;
          nearestDef = dtUnit;
        }
      }
      let preferBuildingOverDefender = false;
      if (battle.isTroopBattleMode && nearestDef) {
        const nearestBld = selectTargetForTroop(tr, battle.buildings);
        if (nearestBld) {
          const bldDist = distanceToBuildingEdge(
            tr.x,
            tr.y,
            nearestBld.gx,
            nearestBld.gy,
            nearestBld.size
          );
          if (
            (def.favoriteTarget === 'defense' && bldDist <= nearestDefDist + 2.0) ||
            bldDist + 1.2 < nearestDefDist
          ) {
            preferBuildingOverDefender = true;
          }
        }
      }
      if (nearestDef && !preferBuildingOverDefender) {
        const dx = nearestDef.x - tr.x;
        const dy = nearestDef.y - tr.y;
        const dist = Math.hypot(dx, dy) || 1;
        tr.facingX = dx / dist;
        tr.facingY = dy / dist;
        const duelRange = heroStats
          ? heroStats.range
          : tr.type === 'balloon'
            ? 1.4
            : tr.type === 'wall_breaker'
              ? 1.1
              : tr.type === 'giant'
                ? 1.0
                : tr.type === 'hog_rider'
                  ? 0.95
                  : def.range;
        if (nearestDefDist > duelRange) {
          const stepDist = baseMoveSpeed * speedMult * dt;
          const nx = tr.x + (dx / dist) * Math.min(stepDist, dist);
          const ny = tr.y + (dy / dist) * Math.min(stepDist, dist);
          const canJump = Boolean(def.canJumpWalls || (tr.jumpTimer ?? 0) > 0);
          if (!def.isAir && !canJump) {
            const hitWall = battle.buildings.find(
              (b) =>
                !b.destroyed &&
                b.type === 'wall' &&
                nx >= b.gx - 0.1 &&
                nx <= b.gx + b.size + 0.1 &&
                ny >= b.gy - 0.1 &&
                ny <= b.gy + b.size + 0.1
            );
            if (!hitWall) {
              tr.x = nx;
              tr.y = ny;
              tr.walkPhase += stepDist * 4.5;
            }
          } else {
            tr.x = nx;
            tr.y = ny;
            tr.walkPhase += stepDist * 3.8;
          }
        } else {
          tr.attackCooldown -= dt * speedMult * attackSpeedBuff;
          if (tr.attackCooldown <= 0) {
            tr.attackCooldown = baseAttackSpeed;
            tr.attackAnimTimer = 0.22;
            const lvStats = getTroopLevelStats(tr.type, tr.level ?? 1);
            let hitDmg = heroStats
              ? heroStats.dps * heroStats.attackSpeed * dmgMult
              : tr.isMirrorClone && queenStats && queenPassives
                ? queenStats.dps *
                  def.attackSpeed *
                  (getEquipmentMechanicParams('mirror_veil_cloak', queenPassives.mirrorVeilLevel)?.cloneDpsRatio ?? 0.35) *
                  dmgMult
                : lvStats.dps * def.attackSpeed * dmgMult;
            if (isHeroQueen || tr.isMirrorClone || tr.type === 'archer' || tr.type === 'minion') {
              let isCritShot = false;
              let ricochetCount = 0;
              if ((isHeroQueen || tr.isMirrorClone) && queenPassives) {
                if (queenPassives.hasFrostbloom) {
                  nearestDef.frozenTimer = Math.max(nearestDef.frozenTimer ?? 0, 2.0);
                }
                if (isHeroQueen && queenPassives.hasShadowCrossbow && (tr.cloakTimer ?? 0) > 0) {
                  hitDmg = Math.round(hitDmg * 2.2);
                  isCritShot = true;
                }
                if (queenPassives.hasRicochetPrism) {
                  const rParams = getEquipmentMechanicParams(
                    'ricochet_prism_bow',
                    queenPassives.ricochetPrismLevel
                  )!;
                  ricochetCount = tr.isMirrorClone
                    ? Math.max(1, rParams.ricochetCount - 1)
                    : rParams.ricochetCount;
                }
              }
              const projKind =
                isHeroQueen || tr.isMirrorClone
                  ? 'queen_arrow'
                  : tr.type === 'minion'
                    ? 'minion_bolt'
                    : 'troop_arrow';
              battle.projectiles.push({
                id: `pr_${battle.nextEntitySeq++}`,
                kind: projKind,
                startX: tr.x,
                startY: tr.y,
                x: tr.x,
                y: tr.y,
                targetX: nearestDef.x,
                targetY: nearestDef.y,
                targetEntityId: nearestDef.id,
                targetIsTroop: true,
                progress: 0,
                duration: isHeroQueen || tr.isMirrorClone ? 0.16 : 0.2,
                arcHeight: tr.type === 'minion' ? 0.35 : 0.65,
                damage: hitDmg,
                splashRadius: 0,
                hitsAir: true,
                hitsGround: true,
                isCrit: isCritShot,
                ricochetRemaining: ricochetCount > 0 ? ricochetCount : undefined,
                hitEntityIds: ricochetCount > 0 ? [nearestDef.id] : undefined,
                isMirrorCloneShot: Boolean(tr.isMirrorClone),
              });
              sound.playArrowShot();
            } else if (def.whirlwindSplash) {
              const cleaveRadius = def.splashRadius ?? 1.75;
              for (const dtUnit of battle.troops) {
                if (dtUnit.dead || !dtUnit.defendingTeam || dtUnit.isAir) continue;
                if (dist2D(tr.x, tr.y, dtUnit.x, dtUnit.y) <= cleaveRadius) {
                  damageTroop(dtUnit, hitDmg, pools, true, battle);
                }
              }
              for (const b of battle.buildings) {
                if (b.destroyed || b.isHiddenTrap || isDecorationBuilding(b.type)) continue;
                if (b.isHiddenDefense && !b.revealed) continue;
                if (distanceToBuildingEdge(tr.x, tr.y, b.gx, b.gy, b.size) <= cleaveRadius) {
                  damageBuilding(battle, b, hitDmg, pools, true);
                }
              }
              if (pools) {
                spawnParticles(pools, tr.x, tr.y, 14, '#f43f5e', 3.2, 4.0, 0.35);
              }
              sound.playDeployTroop();
            } else if (tr.type === 'wall_breaker') {
              const bombRadius = 2.4;
              for (const dtUnit of battle.troops) {
                if (dtUnit.dead || !dtUnit.defendingTeam || dtUnit.isAir) continue;
                if (dist2D(tr.x, tr.y, dtUnit.x, dtUnit.y) <= bombRadius) {
                  damageTroop(dtUnit, hitDmg * 2.8, pools, true, battle);
                }
              }
              tr.hp = 0;
              tr.dead = true;
              tr.koTimer = 0.45;
              sound.playExplosion();
              if (pools) {
                spawnParticles(pools, tr.x, tr.y, 22, '#f97316', 3.5, 5.0, 0.45);
                spawnFloatingText(pools, tr.x, tr.y, '💥 破阵爆破！', '#fb923c', {
                  anchorPx: 64,
                  riseSpeedPx: 42,
                  scale: 1.25,
                  kind: 'damage_troop',
                  maxLife: 1.0,
                });
              }
            } else if (tr.type === 'balloon') {
              battle.projectiles.push({
                id: `pr_${battle.nextEntitySeq++}`,
                kind: 'bomb',
                startX: tr.x,
                startY: tr.y,
                x: tr.x,
                y: tr.y,
                targetX: nearestDef.x,
                targetY: nearestDef.y,
                targetEntityId: nearestDef.id,
                targetIsTroop: true,
                progress: 0,
                duration: 0.22,
                arcHeight: 0.1,
                damage: hitDmg,
                splashRadius: 1.8,
                hitsAir: false,
                hitsGround: true,
              });
              sound.playExplosion();
            } else {
              damageTroop(nearestDef, hitDmg, pools, isHeroKing, battle);
              if (isHeroKing && kingPassives) {
                tr.heroAttackCount = (tr.heroAttackCount ?? 0) + 1;
                if (kingPassives.hasRageCleaver) {
                  tr.hp = Math.min(tr.maxHp, tr.hp + Math.round(hitDmg * 0.18));
                }
                if (kingPassives.hasEarthshakerHammer) {
                  const hParams = getEquipmentMechanicParams(
                    'earthshaker_hammer',
                    kingPassives.earthshakerLevel
                  )!;
                  if (tr.heroAttackCount % hParams.slamInterval === 0) {
                    const slamDmg = Math.round(hitDmg * 0.72);
                    for (const b of battle.buildings) {
                      if (b.destroyed || b.isHiddenTrap || isDecorationBuilding(b.type)) continue;
                      if (b.isHiddenDefense && !b.revealed) continue;
                      if (distanceToBuildingEdge(tr.x, tr.y, b.gx, b.gy, b.size) <= hParams.slamRadius) {
                        damageBuilding(battle, b, slamDmg, pools, true);
                        if (!b.destroyed && isDefenseBuilding(b.type)) {
                          b.stunTimer = Math.max(b.stunTimer ?? 0, hParams.slamStunSec);
                        }
                      }
                    }
                    if (pools) {
                      spawnParticles(pools, tr.x, tr.y, 16, '#f59e0b', 3.2, 4.5, 0.35);
                    }
                  }
                }
              }
              if (pools) {
                spawnParticles(pools, nearestDef.x, nearestDef.y, 6, '#fde047', 1.8, 2.5, 0.3);
              }
              sound.playDeployTroop();
            }
          }
        }
        continue;
      }
    }

    // Validate current target (exclude hidden traps & unrevealed teslas)
    let target = tr.targetId
      ? battle.buildings.find(
          (b) =>
            b.id === tr.targetId &&
            !b.destroyed &&
            !b.isHiddenTrap &&
            !(b.isHiddenDefense && !b.revealed)
        ) ?? null
      : null;

    if (!target) {
      target = battle.isNightRaid
        ? selectNightRaidInvaderTarget(tr, battle)
        : selectTargetForTroop(tr, battle.buildings);
      tr.targetId = target ? target.id : null;
    }

    if (!target) continue;

    const tx = target.gx + target.size / 2;
    const ty = target.gy + target.size / 2;
    const edgeDist = distanceToBuildingEdge(tr.x, tr.y, target.gx, target.gy, target.size);

    const dx = tx - tr.x;
    const dy = ty - tr.y;
    const centerDist = Math.sqrt(dx * dx + dy * dy) || 1;
    tr.facingX = dx / centerDist;
    tr.facingY = dy / centerDist;

    const effectiveRange =
      tr.eliteKind === 'grenadier'
        ? 3.6
        : tr.isMirrorClone && queenStats
          ? queenStats.range
          : heroStats
            ? heroStats.range
            : def.range;
    const canJump = Boolean(def.canJumpWalls || (tr.jumpTimer ?? 0) > 0);

    if (edgeDist > effectiveRange) {
      const stepDist = baseMoveSpeed * speedMult * dt;
      const nx = tr.x + (dx / centerDist) * stepDist;
      const ny = tr.y + (dy / centerDist) * stepDist;

      // Ground unit wall collision check unless unit can jump walls (Hog Rider or Jump Spell)
      if (!def.isAir && !canJump) {
        const hitWall = battle.buildings.find(
          (b) =>
            !b.destroyed &&
            b.type === 'wall' &&
            nx >= b.gx - 0.1 &&
            nx <= b.gx + b.size + 0.1 &&
            ny >= b.gy - 0.1 &&
            ny <= b.gy + b.size + 0.1
        );
        if (hitWall) {
          tr.targetId = hitWall.id;
        } else {
          tr.x = nx;
          tr.y = ny;
          tr.walkPhase += stepDist * 4.5;
        }
      } else {
        tr.x = nx;
        tr.y = ny;
        tr.walkPhase += stepDist * 3.5;
      }
    } else {
      // Attack!
      const eliteAttackSpeed =
        tr.eliteKind === 'berserker'
          ? 0.55
          : tr.eliteKind === 'grenadier'
            ? 1.6
            : baseAttackSpeed;

      tr.attackCooldown -= dt * speedMult * attackSpeedBuff;
      if (tr.attackCooldown <= 0) {
        tr.attackCooldown = eliteAttackSpeed;
        tr.attackAnimTimer = 0.22;

        const lvStats = getTroopLevelStats(tr.type, tr.level ?? 1);
        let hitDmg: number;
        if (heroStats) {
          hitDmg = heroStats.dps * heroStats.attackSpeed * dmgMult;
        } else if (tr.isMirrorClone && queenStats && queenPassives) {
          const cloneRatio =
            getEquipmentMechanicParams('mirror_veil_cloak', queenPassives.mirrorVeilLevel)
              ?.cloneDpsRatio ?? 0.35;
          hitDmg = queenStats.dps * def.attackSpeed * cloneRatio * dmgMult;
        } else {
          hitDmg = lvStats.dps * def.attackSpeed * dmgMult;
          if (
            (def.favoriteTarget === 'resource' && isResourceBuilding(target.type)) ||
            (def.favoriteTarget === 'wall' && target.type === 'wall')
          ) {
            hitDmg *= def.favoriteMultiplier ?? 1;
          }
        }
        if (
          battle.equippedRelicId === 'plunder_compass' &&
          (target.type === 'town_hall' || isResourceBuilding(target.type))
        ) {
          hitDmg *= getWarRelicPlunderDamageMult(battle.equippedRelicLevel ?? 1);
        }

        if (isHeroQueen || tr.isMirrorClone || tr.type === 'archer' || tr.type === 'minion') {
          let isCritShot = false;
          let ricochetCount = 0;
          let firedPiercingBeam = false;

          if ((isHeroQueen || tr.isMirrorClone) && queenPassives) {
            if (queenPassives.hasFrostbloom) {
              target.frozenTimer = Math.max(target.frozenTimer ?? 0, 2.0);
            }
            if (isHeroQueen && queenPassives.hasShadowCrossbow && (tr.cloakTimer ?? 0) > 0) {
              hitDmg = Math.round(hitDmg * 2.2);
              isCritShot = true;
            }
            if (queenPassives.hasRicochetPrism) {
              const rParams = getEquipmentMechanicParams(
                'ricochet_prism_bow',
                queenPassives.ricochetPrismLevel
              )!;
              if (isHeroQueen && !tr.isMirrorClone) {
                tr.heroAttackCount = (tr.heroAttackCount ?? 0) + 1;
                if (tr.heroAttackCount % rParams.beamCadence === 0) {
                  firedPiercingBeam = true;
                  const beamLen = 11.0;
                  const dirX = dx / centerDist;
                  const dirY = dy / centerDist;
                  const beamDmg = Math.round(hitDmg * 1.15);

                  // Pierce every building & disarm hidden traps along beam line
                  for (const b of battle.buildings) {
                    if (b.destroyed || isDecorationBuilding(b.type)) continue;
                    const bcx = b.gx + b.size / 2 - tr.x;
                    const bcy = b.gy + b.size / 2 - tr.y;
                    const along = bcx * dirX + bcy * dirY;
                    const perp = Math.abs(bcx * -dirY + bcy * dirX);
                    if (along >= -0.4 && along <= beamLen && perp <= b.size * 0.6 + 0.45) {
                      if (b.isHiddenTrap) {
                        b.triggered = true;
                        b.destroyed = true;
                      } else {
                        if (b.isHiddenDefense && !b.revealed) {
                          b.revealed = true;
                        }
                        damageBuilding(battle, b, beamDmg, pools, true);
                        if (!b.destroyed && isDefenseBuilding(b.type)) {
                          b.stunTimer = Math.max(b.stunTimer ?? 0, rParams.beamStunSec);
                        }
                      }
                    }
                  }
                  for (const dtUnit of battle.troops) {
                    if (dtUnit.dead || !dtUnit.defendingTeam) continue;
                    const ux = dtUnit.x - tr.x;
                    const uy = dtUnit.y - tr.y;
                    const along = ux * dirX + uy * dirY;
                    const perp = Math.abs(ux * -dirY + uy * dirX);
                    if (along >= -0.4 && along <= beamLen && perp <= 0.75) {
                      damageTroop(dtUnit, beamDmg, pools, true, battle);
                    }
                  }

                  // Visual beam projectile (damage=0 since beam resolves instantaneously)
                  battle.projectiles.push({
                    id: `pr_${battle.nextEntitySeq++}`,
                    kind: 'queen_arrow',
                    startX: tr.x,
                    startY: tr.y,
                    x: tr.x,
                    y: tr.y,
                    targetX: tr.x + dirX * beamLen,
                    targetY: tr.y + dirY * beamLen,
                    targetEntityId: target.id,
                    targetIsTroop: false,
                    progress: 0,
                    duration: 0.2,
                    arcHeight: 0.1,
                    damage: 0,
                    splashRadius: 0,
                    hitsAir: true,
                    hitsGround: true,
                    isPiercing: true,
                  });

                  if (pools) {
                    spawnParticles(pools, tx, ty, 16, '#38bdf8', 3.4, 4.8, 0.35);
                    spawnFloatingText(pools, tr.x, tr.y, '✨ 穿云破甲箭！', '#7dd3fc', {
                      anchorPx: 62,
                      riseSpeedPx: 40,
                      scale: 1.15,
                      kind: 'damage_building',
                      maxLife: 0.95,
                    });
                  }
                  sound.playHeroAbility();
                }
              }
              if (!firedPiercingBeam) {
                ricochetCount = tr.isMirrorClone
                  ? Math.max(1, rParams.ricochetCount - 1)
                  : rParams.ricochetCount;
              }
            }
          }

          if (!firedPiercingBeam) {
            if (battle.expeditionBlessings?.includes('piercing_arrow') && (isHeroQueen || tr.type === 'archer')) {
              const nextTarget = battle.buildings.find(
                (b) =>
                  b.id !== target.id &&
                  !b.destroyed &&
                  !b.isHiddenTrap &&
                  distanceToBuildingEdge(tx, ty, b.gx, b.gy, b.size) <= 3.5
              );
              if (nextTarget) {
                damageBuilding(battle, nextTarget, Math.round(hitDmg * 0.5), pools, false);
              }
            }

            const projKind =
              isHeroQueen || tr.isMirrorClone
                ? 'queen_arrow'
                : tr.type === 'minion'
                  ? 'minion_bolt'
                  : 'troop_arrow';
            battle.projectiles.push({
              id: `pr_${battle.nextEntitySeq++}`,
              kind: projKind,
              startX: tr.x,
              startY: tr.y,
              x: tr.x,
              y: tr.y,
              targetX: tx,
              targetY: ty,
              targetEntityId: target.id,
              targetIsTroop: false,
              progress: 0,
              duration: isHeroQueen || tr.isMirrorClone ? 0.16 : tr.type === 'minion' ? 0.18 : 0.22,
              arcHeight: tr.type === 'minion' ? 0.35 : 0.75,
              damage: hitDmg,
              splashRadius: 0,
              hitsAir: false,
              hitsGround: true,
              isCrit: isCritShot,
              ricochetRemaining: ricochetCount > 0 ? ricochetCount : undefined,
              hitEntityIds: ricochetCount > 0 ? [target.id] : undefined,
              isMirrorCloneShot: Boolean(tr.isMirrorClone),
            });
            sound.playArrowShot();
          }
        } else if (tr.type === 'wall_breaker') {
          for (const b of battle.buildings) {
            if (b.destroyed || b.isHiddenTrap) continue;
            const d = distanceToBuildingEdge(tr.x, tr.y, b.gx, b.gy, b.size);
            if (d <= (def.splashRadius ?? 1.6)) {
              const mult = b.type === 'wall' ? (def.favoriteMultiplier ?? 6) : 1;
              damageBuilding(
                battle,
                b,
                lvStats.dps * def.attackSpeed * mult * dmgMult,
                pools,
                b.type === 'wall'
              );
            }
          }
          tr.hp = 0;
          tr.dead = true;
          tr.koTimer = 0.3;
          if (pools) {
            spawnParticles(pools, tr.x, tr.y, 18, '#fb923c', 3.8, 5, 0.4);
          }
          sound.playExplosion();
        } else if (tr.type === 'balloon') {
          const balloonSplash = battle.expeditionBlessings?.includes('balloon_blast')
            ? (def.splashRadius ?? 1.3) * 1.5
            : (def.splashRadius ?? 1.3);
          const balloonDmg = battle.expeditionBlessings?.includes('balloon_blast')
            ? hitDmg * 1.45
            : hitDmg;
          for (const b of battle.buildings) {
            if (b.destroyed || b.isHiddenTrap) continue;
            const d = distanceToBuildingEdge(tr.x, tr.y, b.gx, b.gy, b.size);
            if (d <= balloonSplash) {
              damageBuilding(battle, b, balloonDmg, pools, true);
            }
          }
          if (pools) {
            spawnParticles(pools, tx, ty, 12, '#f97316', 2.8, 4.2, 0.3);
          }
          sound.playCannonFire();
        } else if (def.whirlwindSplash) {
          // Valkyrie 360-degree whirlwind cleave around herself (hits buildings + defending troops)
          const cleaveRadius = def.splashRadius ?? 1.75;
          for (const b of battle.buildings) {
            if (b.destroyed || b.isHiddenTrap || isDecorationBuilding(b.type)) continue;
            if (b.isHiddenDefense && !b.revealed) continue;
            const d = distanceToBuildingEdge(tr.x, tr.y, b.gx, b.gy, b.size);
            if (d <= cleaveRadius) {
              damageBuilding(battle, b, hitDmg, pools, true);
            }
          }
          for (const dtUnit of battle.troops) {
            if (dtUnit.dead || !dtUnit.defendingTeam || dtUnit.isAir) continue;
            if (dist2D(tr.x, tr.y, dtUnit.x, dtUnit.y) <= cleaveRadius) {
              damageTroop(dtUnit, hitDmg, pools, true, battle);
            }
          }
          if (pools) {
            spawnParticles(pools, tr.x, tr.y, 14, '#f43f5e', 3.2, 4.0, 0.35);
            spawnParticles(pools, tr.x, tr.y, 8, '#fbbf24', 2.6, 3.2, 0.35);
          }
          sound.playDeployTroop();
        } else if (tr.eliteKind === 'grenadier') {
          battle.projectiles.push({
            id: `pr_${battle.nextEntitySeq++}`,
            kind: 'bomb',
            startX: tr.x,
            startY: tr.y,
            x: tr.x,
            y: tr.y,
            targetX: tx,
            targetY: ty,
            targetEntityId: target.id,
            targetIsTroop: false,
            progress: 0,
            duration: 0.38,
            arcHeight: 1.4,
            damage: hitDmg * 1.5,
            splashRadius: 1.8,
            hitsAir: false,
            hitsGround: true,
          });
          sound.playCannonFire();
        } else {
          const isFavBonus =
            def.favoriteTarget === 'resource' && isResourceBuilding(target.type);
          const earthshakerParams =
            isHeroKing && kingPassives?.hasEarthshakerHammer
              ? getEquipmentMechanicParams('earthshaker_hammer', kingPassives.earthshakerLevel)!
              : null;
          const primaryDmg =
            earthshakerParams && target.type === 'wall'
              ? Math.round(hitDmg * earthshakerParams.wallMult)
              : hitDmg;
          damageBuilding(
            battle,
            target,
            primaryDmg,
            pools,
            isFavBonus || tr.rageTimer > 0 || (earthshakerParams !== null && target.type === 'wall')
          );

          if (isHeroKing && kingPassives) {
            tr.heroAttackCount = (tr.heroAttackCount ?? 0) + 1;
            if (kingPassives.hasRageCleaver) {
              tr.hp = Math.min(tr.maxHp, tr.hp + Math.round(hitDmg * 0.18));
              for (const b of battle.buildings) {
                if (b.id !== target.id && !b.destroyed && !b.isHiddenTrap) {
                  if (distanceToBuildingEdge(tr.x, tr.y, b.gx, b.gy, b.size) <= 1.5) {
                    damageBuilding(battle, b, Math.round(hitDmg * 0.65), pools, false);
                  }
                }
              }
            }
            if (earthshakerParams && tr.heroAttackCount % earthshakerParams.slamInterval === 0) {
              const baseSlamDmg = Math.round(hitDmg * 0.72);
              for (const b of battle.buildings) {
                if (b.destroyed || b.isHiddenTrap || isDecorationBuilding(b.type)) continue;
                if (b.isHiddenDefense && !b.revealed) continue;
                if (distanceToBuildingEdge(tx, ty, b.gx, b.gy, b.size) <= earthshakerParams.slamRadius) {
                  if (b.id !== target.id) {
                    const bDmg =
                      b.type === 'wall'
                        ? Math.round(baseSlamDmg * earthshakerParams.wallMult)
                        : baseSlamDmg;
                    damageBuilding(battle, b, bDmg, pools, true);
                  }
                  if (!b.destroyed && isDefenseBuilding(b.type)) {
                    b.stunTimer = Math.max(b.stunTimer ?? 0, earthshakerParams.slamStunSec);
                  }
                }
              }
              for (const dtUnit of battle.troops) {
                if (dtUnit.dead || !dtUnit.defendingTeam || dtUnit.isAir) continue;
                if (dist2D(tx, ty, dtUnit.x, dtUnit.y) <= earthshakerParams.slamRadius) {
                  damageTroop(dtUnit, baseSlamDmg, pools, true, battle);
                }
              }
              if (pools) {
                spawnParticles(pools, tx, ty, 18, '#f59e0b', 3.4, 4.8, 0.35);
                spawnFloatingText(pools, tr.x, tr.y, '💥 震地重锤！', '#fde047', {
                  anchorPx: 60,
                  riseSpeedPx: 38,
                  scale: 1.15,
                  kind: 'damage_building',
                  maxLife: 0.9,
                });
              }
            }
          }

          if (pools) {
            spawnParticles(
              pools,
              tx,
              ty,
              tr.eliteKind === 'berserker' ? 10 : 4,
              tr.eliteKind === 'berserker' ? '#e879f9' : '#fde047',
              1.6,
              2.5,
              0.3
            );
          }
        }
      }
    }
  }

  // 3. Update defense buildings
  for (const b of battle.buildings) {
    if (b.hitFlashTimer > 0) b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
    if (b.fireRecoilTimer > 0) b.fireRecoilTimer = Math.max(0, b.fireRecoilTimer - dt);
    if (b.frozenTimer && b.frozenTimer > 0) b.frozenTimer = Math.max(0, b.frozenTimer - dt);
    if (b.stunTimer && b.stunTimer > 0) b.stunTimer = Math.max(0, b.stunTimer - dt);
    if (b.tauntedTimer && b.tauntedTimer > 0) {
      b.tauntedTimer = Math.max(0, b.tauntedTimer - dt);
      if (b.tauntedTimer <= 0) b.tauntedTargetId = undefined;
    }
    if (b.destroyed) continue;
    const kingAwakened = Boolean(
      battle.isTroopBattleMode &&
        b.isKingTower &&
        (b.hp < b.maxHp ||
          battle.buildings.some(
            (pt) =>
              pt.isPrincessTower &&
              Boolean(pt.friendlyTeam) === Boolean(b.friendlyTeam) &&
              pt.destroyed
          ))
    );
    if (!isDefenseBuilding(b.type) && !kingAwakened) continue;
    if (b.isHiddenDefense && !b.revealed) continue;
    if ((b.frozenTimer ?? 0) > 0 || (b.stunTimer ?? 0) > 0) {
      b.windupTimer = 0;
      continue;
    }

    const def = BUILDING_CATALOG[b.type];
    const lvStats = kingAwakened
      ? {
          range: 7.5,
          minRange: 0,
          attackSpeed: 1.0,
          damagePerShot: 48 + b.level * 12,
          splashRadius: 0,
          targetAir: true,
          targetGround: true,
        }
      : (def.levels[Math.min(b.level, def.levels.length) - 1] ?? def.levels[0]);
    const baseRange = lvStats.range ?? 8;
    const range =
      battle.trialModifier === 'thunder_storm' &&
      (b.type === 'hidden_tesla' || b.type === 'wizard_tower')
        ? baseRange + 1.0
        : baseRange;
    const minRange = lvStats.minRange ?? 0;
    const bx = b.gx + b.size / 2;
    const by = b.gy + b.size / 2;

    // Respect active taunt target if alive, visible, and within range; otherwise pick closest
    const targetDefendingTeam = battle.isTroopBattleMode ? Boolean(b.friendlyTeam) : false;
    let bestTroop: BattleTroop | null = null;
    if (b.tauntedTargetId && (b.tauntedTimer ?? 0) > 0) {
      const taunter = battle.troops.find((tr) => tr.id === b.tauntedTargetId);
      if (
        taunter &&
        !taunter.dead &&
        Boolean(taunter.defendingTeam) === targetDefendingTeam &&
        (taunter.cloakTimer ?? 0) <= 0 &&
        !(taunter.isAir && !lvStats.targetAir) &&
        !(!taunter.isAir && !lvStats.targetGround)
      ) {
        const td = dist2D(bx, by, taunter.x, taunter.y);
        if (td <= range && td >= minRange) {
          bestTroop = taunter;
        }
      }
    }

    if (!bestTroop) {
      let bestDist = Infinity;
      for (const tr of battle.troops) {
        if (tr.dead) continue;
        if (battle.isTroopBattleMode) {
          if (Boolean(tr.defendingTeam) !== targetDefendingTeam) continue;
        } else {
          if (tr.defendingTeam || tr.id.startsWith('militia_')) continue;
        }
        if ((tr.cloakTimer ?? 0) > 0) continue; // Royal Cloak invisibility
        if (tr.isAir && !lvStats.targetAir) continue;
        if (!tr.isAir && !lvStats.targetGround) continue;
        const d = dist2D(bx, by, tr.x, tr.y);
        if (d <= range && d >= minRange && d < bestDist) {
          bestDist = d;
          bestTroop = tr;
        }
      }
    }

    if (bestTroop) {
      b.turretAngle = Math.atan2(bestTroop.y - by, bestTroop.x - bx);
      if (b.windupTimer > 0) {
        b.windupTimer -= dt;
        if (b.windupTimer <= 0) {
          let defCdMult =
            battle.trialModifier === 'wind_rush' &&
            (b.type === 'mortar' || b.type === 'archer_tower')
              ? 0.83
              : 1.0;
          if ((battle.defenseOverdriveTimer ?? 0) > 0) {
            const thBld = battle.buildings.find((tb) => tb.type === 'town_hall');
            if (
              thBld &&
              dist2D(bx, by, thBld.gx + thBld.size / 2, thBld.gy + thBld.size / 2) <=
                TH_OVERLOAD_RADIUS
            ) {
              defCdMult *= 0.74;
            }
          }
          if (battle.isExpedition && battle.expeditionEliteTowerBuff) {
            defCdMult *=
              1 / (1 + battle.expeditionEliteTowerBuff.attackSpeedBonusPercent / 100);
          }
          b.attackCooldown = (lvStats.attackSpeed ?? 1.0) * defCdMult;
          b.fireRecoilTimer = 0.16;
          const kind = kingAwakened
            ? 'cannonball'
            : b.type === 'cannon'
              ? 'cannonball'
              : b.type === 'archer_tower'
                ? 'arrow'
                : b.type === 'mortar'
                  ? 'mortar'
                  : b.type === 'air_defense'
                    ? 'rocket'
                    : b.type === 'hidden_tesla'
                      ? 'tesla_zap'
                      : 'fireball';
          const duration =
            kind === 'mortar'
              ? 0.9
              : kind === 'fireball'
                ? 0.35
                : kind === 'cannonball'
                  ? 0.25
                  : kind === 'tesla_zap'
                    ? 0.12
                    : 0.2;

          const expDmgMult = battle.isExpedition
            ? Math.max(1, battle.expeditionDifficultyMultiplier ?? 1)
            : 1;
          const eliteTowerDmgMult =
            battle.isExpedition && battle.expeditionEliteTowerBuff
              ? 1 + battle.expeditionEliteTowerBuff.damageBonusPercent / 100
              : 1;
          battle.projectiles.push({
            id: `dp_${battle.nextEntitySeq++}`,
            kind,
            startX: bx,
            startY: by,
            x: bx,
            y: by,
            targetX: bestTroop.x,
            targetY: bestTroop.y,
            targetEntityId: bestTroop.id,
            targetIsTroop: true,
            progress: 0,
            duration,
            arcHeight: kind === 'mortar' ? 4.5 : kind === 'arrow' ? 0.9 : kind === 'tesla_zap' ? 0.15 : 0.4,
            damage: Math.round((lvStats.damagePerShot ?? 15) * expDmgMult * eliteTowerDmgMult),
            splashRadius: lvStats.splashRadius ?? 0,
            hitsAir: Boolean(lvStats.targetAir),
            hitsGround: Boolean(lvStats.targetGround),
            sourceFriendlyTeam: battle.isTroopBattleMode ? Boolean(b.friendlyTeam) : undefined,
            sourceBuildingType: b.type,
          });

          if (kind === 'mortar') sound.playMortarFire();
          else if (kind === 'cannonball' || kind === 'rocket') sound.playCannonFire();
          else sound.playArrowShot();
        }
      } else {
        b.attackCooldown -= dt;
        if (b.attackCooldown <= 0) {
          b.windupTimer = 0.12;
          b.windupTargetId = bestTroop.id;
        }
      }
    } else {
      b.windupTimer = 0;
      b.attackCooldown = Math.max(0, b.attackCooldown - dt);
    }
  }

  // 4. Update projectiles
  for (let i = battle.projectiles.length - 1; i >= 0; i--) {
    const pr = battle.projectiles[i];
    // Non-mortar homing onto moving target
    if (pr.kind !== 'mortar' && pr.targetIsTroop) {
      const targetTr = battle.troops.find((t) => t.id === pr.targetEntityId && !t.dead);
      if (targetTr) {
        pr.targetX = targetTr.x;
        pr.targetY = targetTr.y;
      }
    }

    pr.progress += dt / pr.duration;
    pr.x = pr.startX + (pr.targetX - pr.startX) * Math.min(1, pr.progress);
    pr.y = pr.startY + (pr.targetY - pr.startY) * Math.min(1, pr.progress);

    if (pr.progress >= 1) {
      battle.projectiles.splice(i, 1);
      if (pr.isPiercing || pr.damage <= 0) {
        continue;
      }
      const queenPassivesOnHit =
        pr.kind === 'queen_arrow' && battle.heroEquipment
          ? getHeroEquipmentPassives(battle.heroEquipment, 'archer_queen')
          : null;
      if (pr.targetIsTroop) {
        if (pr.splashRadius > 0) {
          for (const tr of battle.troops) {
            if (tr.dead) continue;
            if (battle.isTroopBattleMode && pr.sourceFriendlyTeam !== undefined) {
              if (Boolean(tr.defendingTeam) !== pr.sourceFriendlyTeam) continue;
            } else {
              if (tr.defendingTeam || tr.id.startsWith('militia_')) continue;
            }
            if (tr.isAir && !pr.hitsAir) continue;
            if (!tr.isAir && !pr.hitsGround) continue;
            if (dist2D(pr.targetX, pr.targetY, tr.x, tr.y) <= pr.splashRadius) {
              const { relation } = getDefenseDamageMultiplier(pr.sourceBuildingType, tr);
              const shotDmg = calculateDefenseShotDamage(pr.damage, pr.sourceBuildingType, tr);
              damageTroop(
                tr,
                shotDmg,
                pools,
                pr.kind === 'mortar' || pr.kind === 'fireball' || relation === 'advantage',
                battle
              );
            }
          }
          if (pools) {
            spawnParticles(
              pools,
              pr.targetX,
              pr.targetY,
              pr.kind === 'mortar' ? 16 : 10,
              pr.kind === 'fireball' ? '#a855f7' : '#fb923c',
              3.0,
              4.2,
              0.3
            );
          }
          if (pr.kind === 'mortar') {
            battle.cameraTrauma = Math.min(1, battle.cameraTrauma + 0.18);
          }
        } else {
          const targetTr = battle.troops.find((t) => t.id === pr.targetEntityId && !t.dead);
          if (targetTr) {
            const { relation } = getDefenseDamageMultiplier(pr.sourceBuildingType, targetTr);
            const shotDmg = calculateDefenseShotDamage(pr.damage, pr.sourceBuildingType, targetTr);
            damageTroop(
              targetTr,
              shotDmg,
              pools,
              Boolean(pr.isCrit) ||
                pr.kind === 'rocket' ||
                pr.kind === 'tesla_zap' ||
                relation === 'advantage',
              battle
            );
            if (queenPassivesOnHit?.hasFrostbloom && !targetTr.dead) {
              targetTr.frozenTimer = Math.max(targetTr.frozenTimer ?? 0, 2.0);
            }
            if ((pr.ricochetRemaining ?? 0) > 0 && queenPassivesOnHit?.hasRicochetPrism) {
              const rParams = getEquipmentMechanicParams('ricochet_prism_bow', queenPassivesOnHit.ricochetPrismLevel)!;
              const hitSet = new Set(pr.hitEntityIds ?? [targetTr.id]);
              let nextTr: BattleTroop | null = null;
              let nextDist = Infinity;
              for (const dtUnit of battle.troops) {
                if (dtUnit.dead || !dtUnit.defendingTeam || hitSet.has(dtUnit.id)) continue;
                const d = dist2D(targetTr.x, targetTr.y, dtUnit.x, dtUnit.y);
                if (d <= rParams.ricochetRadius && d < nextDist) {
                  nextDist = d;
                  nextTr = dtUnit;
                }
              }
              if (nextTr) {
                battle.projectiles.push({
                  id: `pr_${battle.nextEntitySeq++}`,
                  kind: 'queen_arrow',
                  startX: targetTr.x,
                  startY: targetTr.y,
                  x: targetTr.x,
                  y: targetTr.y,
                  targetX: nextTr.x,
                  targetY: nextTr.y,
                  targetEntityId: nextTr.id,
                  targetIsTroop: true,
                  progress: 0,
                  duration: 0.14,
                  arcHeight: 0.3,
                  damage: Math.max(1, Math.round(pr.damage * rParams.ricochetDamageRatio)),
                  splashRadius: 0,
                  hitsAir: true,
                  hitsGround: true,
                  isCrit: pr.isCrit,
                  ricochetRemaining: (pr.ricochetRemaining ?? 1) - 1,
                  hitEntityIds: [...hitSet, nextTr.id],
                  isMirrorCloneShot: pr.isMirrorCloneShot,
                });
              }
            }
            if (pools) {
              spawnParticles(
                pools,
                targetTr.x,
                targetTr.y,
                pr.kind === 'tesla_zap' ? 7 : 4,
                pr.kind === 'tesla_zap' ? '#38bdf8' : '#f87171',
                1.6,
                2.8,
                0.3
              );
            }
          }
        }
      } else {
        const b = battle.buildings.find((x) => x.id === pr.targetEntityId);
        if (b && !b.destroyed) {
          if (pr.splashRadius > 0) {
            for (const bld of battle.buildings) {
              if (bld.destroyed) continue;
              if (battle.isTroopBattleMode && pr.sourceFriendlyTeam !== undefined) {
                if (Boolean(bld.friendlyTeam) === pr.sourceFriendlyTeam) continue;
              }
              const d = distanceToBuildingEdge(pr.targetX, pr.targetY, bld.gx, bld.gy, bld.size);
              if (d <= pr.splashRadius) {
                damageBuilding(battle, bld, pr.damage, pools, true);
              }
            }
          } else {
            damageBuilding(battle, b, pr.damage, pools, Boolean(pr.isCrit));
            if (queenPassivesOnHit?.hasFrostbloom && !b.destroyed) {
              b.frozenTimer = Math.max(b.frozenTimer ?? 0, 2.0);
            }
          }
          if ((pr.ricochetRemaining ?? 0) > 0 && queenPassivesOnHit?.hasRicochetPrism) {
            const rParams = getEquipmentMechanicParams('ricochet_prism_bow', queenPassivesOnHit.ricochetPrismLevel)!;
            const hitSet = new Set(pr.hitEntityIds ?? [b.id]);
            const bx = b.gx + b.size / 2;
            const by = b.gy + b.size / 2;
            let nextB: BattleBuilding | null = null;
            let nextDist = Infinity;
            for (const cand of battle.buildings) {
              if (
                cand.destroyed ||
                hitSet.has(cand.id) ||
                cand.isHiddenTrap ||
                isDecorationBuilding(cand.type) ||
                (cand.isHiddenDefense && !cand.revealed)
              ) {
                continue;
              }
              const d = distanceToBuildingEdge(bx, by, cand.gx, cand.gy, cand.size);
              if (d <= rParams.ricochetRadius) {
                const score = d + (cand.type === 'wall' ? 5.0 : 0);
                if (score < nextDist) {
                  nextDist = score;
                  nextB = cand;
                }
              }
            }
            if (nextB) {
              battle.projectiles.push({
                id: `pr_${battle.nextEntitySeq++}`,
                kind: 'queen_arrow',
                startX: bx,
                startY: by,
                x: bx,
                y: by,
                targetX: nextB.gx + nextB.size / 2,
                targetY: nextB.gy + nextB.size / 2,
                targetEntityId: nextB.id,
                targetIsTroop: false,
                progress: 0,
                duration: 0.14,
                arcHeight: 0.35,
                damage: Math.max(1, Math.round(pr.damage * rParams.ricochetDamageRatio)),
                splashRadius: 0,
                hitsAir: false,
                hitsGround: true,
                isCrit: pr.isCrit,
                ricochetRemaining: (pr.ricochetRemaining ?? 1) - 1,
                hitEntityIds: [...hitSet, nextB.id],
                isMirrorCloneShot: pr.isMirrorCloneShot,
              });
              if (pools) {
                spawnParticles(pools, bx, by, 6, '#38bdf8', 2.0, 3.0, 0.2);
              }
            }
          }
          if (pools && pr.kind === 'bomb') {
            spawnParticles(pools, pr.targetX, pr.targetY, 14, '#f97316', 3.0, 4.5, 0.4);
          }
        }
      }
    }
  }

  // 5. Recompute destruction % and stars (traps are excluded from 100% destruction)
  let allDestroyed = false;
  if (battle.isTroopBattleMode) {
    const enemyBlds = battle.buildings.filter(
      (b) => !b.friendlyTeam && b.type !== 'wall' && !isDecorationBuilding(b.type) && !b.isHiddenTrap
    );
    const destroyedEnemyBlds = enemyBlds.filter((b) => b.destroyed).length;
    const pct =
      enemyBlds.length > 0 ? Math.min(100, Math.round((destroyedEnemyBlds / enemyBlds.length) * 100)) : 100;
    battle.destructionPercent = pct;
    battle.stars = Math.max(0, Math.min(3, battle.crPlayerCrowns ?? 0));

    const redKingDead = battle.buildings.some((b) => !b.friendlyTeam && b.isKingTower && b.destroyed);
    const blueKingDead = battle.buildings.some((b) => b.friendlyTeam && b.isKingTower && b.destroyed);
    if (redKingDead) {
      battle.crPlayerCrowns = 3;
      battle.stars = 3;
      battle.townHallDestroyed = true;
    }
    if (blueKingDead) {
      battle.crEnemyCrowns = 3;
    }

    const suddenDeathEnded =
      Boolean(battle.crOvertime) &&
      (battle.crPlayerCrowns ?? 0) !== (battle.crEnemyCrowns ?? 0);
    allDestroyed = redKingDead || blueKingDead || suddenDeathEnded;
  } else {
    const nonWallBuildings = battle.buildings.filter(
      (b) => b.type !== 'wall' && !isDecorationBuilding(b.type) && !b.isHiddenTrap
    );
    const destroyedCount = nonWallBuildings.filter((b) => b.destroyed).length;
    const pct =
      nonWallBuildings.length > 0
        ? Math.round((destroyedCount / nonWallBuildings.length) * 100)
        : 100;

    const prevStars = battle.stars;
    battle.destructionPercent = pct;
    if (!battle.isNightRaid) {
      battle.stars = calculateBattleStars(pct, battle.townHallDestroyed);
      if (battle.stars > prevStars) {
        sound.playStarEarned();
      }

      // Trial Stage 4 Thunder Storm 50% Surge
      if (battle.trialModifier === 'thunder_storm' && !battle.trialStormTriggered && pct >= 50) {
        battle.trialStormTriggered = true;
        for (const tr of battle.troops) {
          if (tr.dead || tr.defendingTeam || tr.id.startsWith('militia_')) continue;
          tr.rageTimer = Math.max(tr.rageTimer, 6.0);
          tr.hp = Math.min(tr.maxHp, tr.hp + 150);
          tr.healTimer = Math.max(tr.healTimer, 0.8);
        }
        if (pools) {
          spawnFloatingText(pools, 12, 12, '⚡ 雷暴共鸣：全军狂暴 +150 HP！', '#c084fc', {
            anchorPx: 72,
            riseSpeedPx: 36,
            scale: 1.25,
            kind: 'loot',
            maxLife: 1.4,
          });
        }
        sound.playHeroAbility();
      }

      // Storm Core War Relic lightning strikes at 25% / 50% / 75% destruction
      if (battle.equippedRelicId === 'storm_core') {
        if (!battle.relicStormMilestonesTriggered) {
          battle.relicStormMilestonesTriggered = [];
        }
        const strikeDmg = getWarRelicStormDamage(battle.equippedRelicLevel ?? 1);
        for (const milestone of [25, 50, 75]) {
          if (pct >= milestone && !battle.relicStormMilestonesTriggered.includes(milestone)) {
            battle.relicStormMilestonesTriggered.push(milestone);
            const candidateDefs = battle.buildings
              .filter(
                (b) =>
                  !b.destroyed &&
                  isDefenseBuilding(b.type) &&
                  !(b.isHiddenDefense && !b.revealed)
              )
              .sort((a, b) => b.hp - a.hp);
            const targetDef = candidateDefs[0];
            if (targetDef) {
              damageBuilding(battle, targetDef, strikeDmg, pools, true);
              if (!targetDef.destroyed) {
                targetDef.stunTimer = Math.max(targetDef.stunTimer ?? 0, 1.2);
              }
              const sx = targetDef.gx + targetDef.size / 2;
              const sy = targetDef.gy + targetDef.size / 2;
              if (pools) {
                spawnParticles(pools, sx, sy, 18, '#a855f7', 3.4, 4.6, 0.45);
                spawnFloatingText(pools, sx, sy, `⚡ 风暴雷核 -${strikeDmg}`, '#e879f9', {
                  anchorPx: 66,
                  riseSpeedPx: 38,
                  scale: 1.15,
                  kind: 'damage_building',
                  maxLife: 0.95,
                });
              }
              sound.playExplosion();
            }
          }
        }
      }
    }
    allDestroyed = nonWallBuildings.length > 0 && destroyedCount === nonWallBuildings.length;
  }

  // 6. Check battle termination
  if (battle.isNightRaid) {
    return;
  }
  if (battle.isTroopBattleMode) {
    if (battle.timeRemainingSec <= 0 && !battle.crOvertime) {
      if ((battle.crPlayerCrowns ?? 0) === (battle.crEnemyCrowns ?? 0) && !allDestroyed) {
        battle.crOvertime = true;
        battle.crDoubleElixir = true;
        battle.timeRemainingSec = CR_OVERTIME_SEC;
        battle.combatBanner = {
          text: '⚡ 突然死亡加时赛！60秒内率先推塔者直接胜出！',
          tone: 'warning',
          timer: 4.0,
        };
        sound.playHorn();
        return;
      }
    }
    if (allDestroyed || battle.timeRemainingSec <= 0) {
      battle.endBeatTimer += dt;
      if (battle.endBeatTimer >= 0.45) {
        finalizeBattle(battle);
      }
    }
    return;
  }
  const remainingTroopsToDeploy = Object.values(battle.availableTroops).reduce((a, b) => a + b, 0);
  const remainingReinforcementsToDeploy = Object.values(battle.availableReinforcements).reduce(
    (a, b) => a + (b ?? 0),
    0
  );
  const remainingSpellsToDeploy = Object.values(battle.availableSpells).reduce((a, b) => a + b, 0);
  const remainingHeroKing = battle.hasHeroKing && !battle.heroKingDeployed ? 1 : 0;
  const remainingHeroQueen = battle.hasHeroQueen && !battle.heroQueenDeployed ? 1 : 0;
  const aliveTroopsOnField = battle.troops.some(
    (t) => !t.dead && !t.defendingTeam && !t.id.startsWith('militia_')
  );
  const activeProjectiles = battle.projectiles.length > 0;
  const noForceLeft =
    remainingTroopsToDeploy === 0 &&
    remainingReinforcementsToDeploy === 0 &&
    remainingSpellsToDeploy === 0 &&
    remainingHeroKing === 0 &&
    remainingHeroQueen === 0 &&
    !aliveTroopsOnField &&
    !activeProjectiles;

  if (allDestroyed || battle.timeRemainingSec <= 0 || noForceLeft) {
    battle.endBeatTimer += dt;
    if (battle.endBeatTimer >= 0.55) {
      finalizeBattle(battle);
    }
  }
}

export function finalizeBattle(battle: BattleState, endedEarly = false): BattleResult {
  if (battle.result) return battle.result;
  battle.phase = 'ended';
  battle.endedEarly = endedEarly;

  let crDraw = false;
  let victory = battle.stars >= 1;
  if (battle.isTroopBattleMode) {
    const pCrowns = battle.crPlayerCrowns ?? 0;
    const eCrowns = battle.crEnemyCrowns ?? 0;
    if (endedEarly && pCrowns <= eCrowns) {
      victory = false;
    } else if (pCrowns > eCrowns) {
      victory = true;
    } else if (eCrowns > pCrowns) {
      victory = false;
    } else {
      // Tiebreaker: compare lowest intact King/Princess tower HP ratio
      const blueRatios = battle.buildings
        .filter((b) => b.friendlyTeam && (b.isPrincessTower || b.isKingTower) && !b.destroyed)
        .map((b) => b.hp / Math.max(1, b.maxHp));
      const redRatios = battle.buildings
        .filter((b) => !b.friendlyTeam && (b.isPrincessTower || b.isKingTower) && !b.destroyed)
        .map((b) => b.hp / Math.max(1, b.maxHp));
      const minBlue = blueRatios.length > 0 ? Math.min(...blueRatios) : 0;
      const minRed = redRatios.length > 0 ? Math.min(...redRatios) : 0;
      if (Math.abs(minRed - minBlue) > 0.001) {
        victory = minRed < minBlue;
      } else {
        victory = false;
        crDraw = true;
      }
    }
    battle.stars = victory ? Math.max(1, Math.min(3, pCrowns)) : 0;
  }
  const trophyDelta =
    battle.isFriendlyChallenge || battle.isClanWar || battle.isTrial || battle.isExpedition || battle.isTroopBattleMode
      ? 0
      : battle.isCampaign
        ? victory
          ? 12 + battle.stars * 4
          : 0
        : victory
          ? 10 + battle.stars * 7
          : -12;

  const lootMult =
    !battle.isFriendlyChallenge && battle.equippedRelicId === 'plunder_compass'
      ? getWarRelicPlunderLootMult(battle.equippedRelicLevel ?? 1)
      : 1;
  const finalGold = battle.isFriendlyChallenge
    ? 0
    : battle.isTroopBattleMode
      ? (victory ? battle.totalLootGold : battle.lootGold)
      : Math.round(battle.lootGold * lootMult);
  const finalElixir = battle.isFriendlyChallenge
    ? 0
    : battle.isTroopBattleMode
      ? (victory ? battle.totalLootElixir : battle.lootElixir)
      : Math.round(battle.lootElixir * lootMult);
  const finalDarkElixir = battle.isFriendlyChallenge
    ? 0
    : Math.round((battle.lootDarkElixir ?? 0) * lootMult);

  const troopBattleStagePreset = battle.isTroopBattleMode
    ? TROOP_BATTLE_STAGES.find((s) => s.id === battle.troopBattleStageId)
    : undefined;
  const rewardRelicShards = battle.isTroopBattleMode
    ? (victory ? (troopBattleStagePreset?.rewardRelicShards ?? (5 + battle.stars * 3)) : 0)
    : calculateBattleRelicShardReward({
        victory,
        stars: battle.stars,
        isFriendlyChallenge: battle.isFriendlyChallenge,
        isTrial: battle.isTrial,
        trialStageId: battle.trialStageId,
        previouslyClearedTrial: battle.trialPreviouslyCleared,
      });

  let expeditionSurvivingTroops: Partial<Record<TroopType, number>> | undefined;
  let expeditionSurvivingSpells: Partial<Record<SpellType, number>> | undefined;
  let rewardDust: number | undefined;
  let rewardEquipmentShards: number | undefined;

  if (battle.isExpedition) {
    const aliveCounts: Partial<Record<TroopType, number>> = {};
    for (const tr of battle.troops) {
      if (!tr.dead && !tr.defendingTeam && !tr.isHero && !tr.isReinforcement && tr.id.startsWith('tr_')) {
        aliveCounts[tr.type] = (aliveCounts[tr.type] ?? 0) + 1;
      }
    }
    expeditionSurvivingTroops = {};
    for (const t of TROOP_ORDER) {
      expeditionSurvivingTroops[t] = (battle.availableTroops[t] ?? 0) + (aliveCounts[t] ?? 0);
    }
    expeditionSurvivingSpells = { ...battle.availableSpells };
    if (victory) {
      const baseDust = battle.expeditionRewardDust ?? 15;
      rewardDust = battle.expeditionBlessings?.includes('dust_scavenger')
        ? Math.round(baseDust * 1.5)
        : baseDust;
      rewardEquipmentShards =
        battle.expeditionRewardEquipmentShards ??
        (battle.expeditionNodeType === 'boss' ? 3 : 0);
    } else {
      rewardDust = 0;
      rewardEquipmentShards = 0;
    }
  }

  const result: BattleResult = {
    victory,
    stars: battle.stars,
    destructionPercent: battle.destructionPercent,
    townHallDestroyed: battle.townHallDestroyed,
    lootGold: finalGold,
    lootElixir: finalElixir,
    lootDarkElixir: finalDarkElixir,
    trophyDelta,
    troopsDeployed: { ...battle.troopsDeployed },
    reinforcementsDeployed: { ...battle.reinforcementsDeployed },
    spellsUsed: { ...battle.spellsUsed },
    durationSec: Math.round(battle.elapsedSec),
    targetName: battle.targetName,
    campaignStageId: battle.campaignStageId,
    isFriendlyChallenge: Boolean(battle.isFriendlyChallenge),
    isClanWar: Boolean(battle.isClanWar),
    clanWarTargetId: battle.clanWarTargetId,
    clanWarTargetRank: battle.clanWarTargetRank,
    isOnlinePvp: Boolean(battle.isOnlinePvp),
    onlineTargetUid: battle.onlineTargetUid,
    isTrial: Boolean(battle.isTrial),
    trialStageId: battle.trialStageId,
    trialModifier: battle.trialModifier,
    trialBlessing: battle.trialBlessing,
    equippedRelicId: battle.equippedRelicId,
    equippedRelicLevel: battle.equippedRelicLevel,
    rewardRelicShards,
    isExpedition: battle.isExpedition,
    expeditionNodeId: battle.expeditionNodeId,
    rewardDust,
    ...(rewardEquipmentShards && rewardEquipmentShards > 0
      ? { rewardEquipmentShards }
      : {}),
    expeditionSurvivingTroops,
    expeditionSurvivingSpells,
    heroKingDeployed: battle.heroKingDeployed,
    heroKingRemainingHpPercent: battle.heroKingDeployed
      ? (() => {
          const king = battle.troops.find(
            (t) => t.isHero && t.heroKind === 'barbarian_king' && !t.defendingTeam
          );
          return king && !king.dead && king.maxHp > 0
            ? Math.max(1, Math.min(100, Math.round((king.hp / king.maxHp) * 100)))
            : 0;
        })()
      : undefined,
    heroQueenDeployed: battle.heroQueenDeployed,
    heroQueenRemainingHpPercent: battle.heroQueenDeployed
      ? (() => {
          const queen = battle.troops.find(
            (t) => t.isHero && t.heroKind === 'archer_queen' && !t.defendingTeam
          );
          return queen && !queen.dead && queen.maxHp > 0
            ? Math.max(1, Math.min(100, Math.round((queen.hp / queen.maxHp) * 100)))
            : 0;
        })()
      : undefined,
    isSymmetricClashArena: Boolean(battle.isSymmetricClashArena),
    isTroopBattleMode: Boolean(battle.isTroopBattleMode),
    troopBattleStageId: battle.troopBattleStageId,
    crPlayerCrowns: battle.isTroopBattleMode ? (battle.crPlayerCrowns ?? 0) : undefined,
    crEnemyCrowns: battle.isTroopBattleMode ? (battle.crEnemyCrowns ?? 0) : undefined,
    crDraw: battle.isTroopBattleMode ? crDraw : undefined,
  };

  battle.result = result;
  if (victory) sound.playVictory();
  else sound.playDefeat();
  return result;
}

export interface BattleDeploymentCardItem {
  keyLabel: string;
  card: NonNullable<BattleState['selectedCard']>;
  name: string;
  role: string;
  count: number;
  deployed: number;
  depleted: boolean;
  isSelected: boolean;
  isReinforcement: boolean;
  isHero?: boolean;
  isHeroAbility?: boolean;
  heroLevel?: number;
}

export function buildBattleDeploymentCards(
  battle: BattleState
): BattleDeploymentCardItem[] {
  const items: BattleDeploymentCardItem[] = [];
  let shortcutIdx = 1;

  // 0a. Barbarian King Hero Card
  if (battle.hasHeroKing) {
    const kingTroop = battle.troops.find(
      (t) => t.isHero && t.heroKind === 'barbarian_king' && !t.defendingTeam && !t.dead
    );
    const kingSelected =
      battle.selectedCard?.kind === 'hero' && battle.selectedCard.heroType === 'barbarian_king';
    if (!battle.heroKingDeployed) {
      items.push({
        keyLabel: 'H',
        card: { kind: 'hero', heroType: 'barbarian_king' },
        name: '野蛮人之王',
        role: `王牌英雄 Lv.${battle.heroKingLevel ?? 1} · 狂暴肉盾`,
        count: 1,
        deployed: 0,
        depleted: false,
        isSelected: kingSelected,
        isReinforcement: false,
        isHero: true,
        heroLevel: battle.heroKingLevel ?? 1,
      });
    } else if (kingTroop && !battle.heroKingAbilityUsed) {
      items.push({
        keyLabel: '★',
        card: { kind: 'hero', heroType: 'barbarian_king' },
        name: '铁拳出击',
        role: '瞬间回血 + 狂暴 + 召唤近卫',
        count: 1,
        deployed: 1,
        depleted: false,
        isSelected: true,
        isReinforcement: false,
        isHero: true,
        isHeroAbility: true,
        heroLevel: battle.heroKingLevel ?? 1,
      });
    } else {
      items.push({
        keyLabel: 'H',
        card: { kind: 'hero', heroType: 'barbarian_king' },
        name: '野蛮人之王',
        role: kingTroop ? '技能已释放 · 作战中' : '英雄已阵亡',
        count: 0,
        deployed: 1,
        depleted: true,
        isSelected: false,
        isReinforcement: false,
        isHero: true,
        heroLevel: battle.heroKingLevel ?? 1,
      });
    }
  }

  // 0b. Archer Queen Hero Card
  if (battle.hasHeroQueen) {
    const queenTroop = battle.troops.find(
      (t) => t.isHero && t.heroKind === 'archer_queen' && !t.defendingTeam && !t.dead
    );
    const queenSelected =
      battle.selectedCard?.kind === 'hero' && battle.selectedCard.heroType === 'archer_queen';
    if (!battle.heroQueenDeployed) {
      items.push({
        keyLabel: 'J',
        card: { kind: 'hero', heroType: 'archer_queen' },
        name: '弓箭女皇',
        role: `暗黑英雄 Lv.${battle.heroQueenLevel ?? 1} · 超远连弩`,
        count: 1,
        deployed: 0,
        depleted: false,
        isSelected: queenSelected,
        isReinforcement: false,
        isHero: true,
        heroLevel: battle.heroQueenLevel ?? 1,
      });
    } else if (queenTroop && !battle.heroQueenAbilityUsed) {
      items.push({
        keyLabel: '✦',
        card: { kind: 'hero', heroType: 'archer_queen' },
        name: '皇家披风',
        role: '隐身爆发 + 回血 + 召唤弓箭手',
        count: 1,
        deployed: 1,
        depleted: false,
        isSelected: true,
        isReinforcement: false,
        isHero: true,
        isHeroAbility: true,
        heroLevel: battle.heroQueenLevel ?? 1,
      });
    } else {
      items.push({
        keyLabel: 'J',
        card: { kind: 'hero', heroType: 'archer_queen' },
        name: '弓箭女皇',
        role: queenTroop ? '技能已释放 · 作战中' : '英雄已阵亡',
        count: 0,
        deployed: 1,
        depleted: true,
        isSelected: false,
        isReinforcement: false,
        isHero: true,
        heroLevel: battle.heroQueenLevel ?? 1,
      });
    }
  }

  for (const t of TROOP_ORDER) {
    const count = battle.availableTroops[t] ?? 0;
    const deployed = battle.troopsDeployed[t] ?? 0;
    if (count > 0 || deployed > 0) {
      const card: NonNullable<BattleState['selectedCard']> = { kind: 'troop', type: t };
      items.push({
        keyLabel: String(shortcutIdx++),
        card,
        name: TROOP_CATALOG[t].name,
        role: TROOP_CATALOG[t].role,
        count,
        deployed,
        depleted: count <= 0,
        isSelected:
          battle.selectedCard?.kind === card.kind && battle.selectedCard?.type === card.type,
        isReinforcement: false,
      });
    }
  }

  for (const t of TROOP_ORDER) {
    const count = battle.availableReinforcements?.[t] ?? 0;
    const deployed = battle.reinforcementsDeployed?.[t] ?? 0;
    if (count > 0 || deployed > 0) {
      const card: NonNullable<BattleState['selectedCard']> = {
        kind: 'reinforcement',
        type: t,
      };
      items.push({
        keyLabel: String(shortcutIdx++),
        card,
        name: TROOP_CATALOG[t].name,
        role: '部落城堡援军 (+15% 战力)',
        count,
        deployed,
        depleted: count <= 0,
        isSelected:
          battle.selectedCard?.kind === card.kind && battle.selectedCard?.type === card.type,
        isReinforcement: true,
      });
    }
  }

  for (const s of SPELL_ORDER) {
    const count = battle.availableSpells[s] ?? 0;
    const deployed = battle.spellsUsed[s] ?? 0;
    if (count > 0 || deployed > 0) {
      const card: NonNullable<BattleState['selectedCard']> = { kind: 'spell', type: s };
      items.push({
        keyLabel: String(shortcutIdx++),
        card,
        name: SPELL_CATALOG[s].name,
        role: SPELL_CATALOG[s].role,
        count,
        deployed,
        depleted: count <= 0,
        isSelected:
          battle.selectedCard?.kind === card.kind && battle.selectedCard?.type === card.type,
        isReinforcement: false,
      });
    }
  }

  return items;
}

export { canActivateDualHeroSynergy, activateDualHeroSynergy };
