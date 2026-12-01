export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type PlayMode = 'village' | 'battle';

export type ResourceType = 'gold' | 'elixir' | 'dark_elixir' | 'gems';

export type BuildingCategory = 'resource' | 'army' | 'defense' | 'trap' | 'decoration';

export type BuildingType =
  | 'town_hall'
  | 'gold_mine'
  | 'elixir_collector'
  | 'dark_elixir_drill'
  | 'gold_storage'
  | 'elixir_storage'
  | 'dark_elixir_storage'
  | 'builders_hut'
  | 'army_camp'
  | 'barracks'
  | 'dark_barracks'
  | 'laboratory'
  | 'spell_factory'
  | 'clan_castle'
  | 'cannon'
  | 'archer_tower'
  | 'mortar'
  | 'air_defense'
  | 'wizard_tower'
  | 'hidden_tesla'
  | 'wall'
  | 'bomb'
  | 'spring_trap'
  | 'giant_bomb'
  | 'air_bomb'
  | 'flag'
  | 'statue'
  | 'flower_bed'
  | 'barbarian_king_altar'
  | 'archer_queen_altar';

export type TroopType =
  | 'barbarian'
  | 'archer'
  | 'giant'
  | 'goblin'
  | 'wall_breaker'
  | 'balloon'
  | 'minion'
  | 'hog_rider'
  | 'valkyrie';

export type SpellType = 'heal' | 'rage' | 'lightning' | 'jump' | 'freeze';

export type HeroType = 'barbarian_king' | 'archer_queen';

export type WarRelicId =
  | 'vanguard_horn'
  | 'titan_aegis'
  | 'storm_core'
  | 'healing_totem'
  | 'plunder_compass';

export type TrialModifierId =
  | 'wind_rush'
  | 'gold_vault'
  | 'iron_fortress'
  | 'thunder_storm'
  | 'boss_citadel';

export type TrialBlessingId = 'swift_deploy' | 'arcane_surge' | 'steel_bulwark';

export type HeroEquipmentId =
  | 'rage_cleaver'
  | 'titan_bulwark'
  | 'earthshaker_hammer'
  | 'phoenix_heart_plate'
  | 'shadow_crossbow'
  | 'frostbloom_bow'
  | 'ricochet_prism_bow'
  | 'mirror_veil_cloak';

export interface HeroEquipmentDef {
  id: HeroEquipmentId;
  name: string;
  heroType: HeroType;
  slot: 'weapon' | 'armor';
  rarity: 'epic' | 'legendary';
  description: string;
  perkTitle: string;
  perkDescription: string;
  isMechanicFocused?: boolean;
  mechanicStyleLabel?: string;
  mechanicTags?: string[];
  baseHpBonusPercent: number;
  baseDpsBonusPercent: number;
  maxLevel: number;
  craftCostDust: number;
  upgradeCostDust: number;
}

export interface VillageHeroEquipment {
  unlockedEquipment: Partial<Record<HeroEquipmentId, { level: number }>>;
  equippedKing?: {
    weapon?: HeroEquipmentId;
    armor?: HeroEquipmentId;
  };
  equippedQueen?: {
    weapon?: HeroEquipmentId;
    armor?: HeroEquipmentId;
  };
}

export type ExpeditionNodeType = 'battle' | 'elite' | 'altar' | 'camp' | 'boss';

export type ExpeditionBossId =
  | 'abyssal_overlord'
  | 'crimson_archmage'
  | 'iron_colossus';

export interface ExpeditionEliteTowerBuff {
  damageBonusPercent: number;
  hpBonusPercent: number;
  attackSpeedBonusPercent: number;
  label: string;
}

export interface ExpeditionBossSpec {
  id: ExpeditionBossId;
  name: string;
  title: string;
  troopType: TroopType;
  skillName: string;
  skillDescription: string;
  cooldownSec: number;
  baseHp: number;
  baseDps: number;
  speed: number;
  range: number;
}

export type ExpeditionBlessingId =
  | 'blood_rush'
  | 'piercing_arrow'
  | 'titan_split'
  | 'regal_resonance'
  | 'balloon_blast'
  | 'sorcery_surge'
  | 'field_surgeon'
  | 'dust_scavenger';

export interface ExpeditionBlessing {
  id: ExpeditionBlessingId;
  name: string;
  description: string;
  rarity: 'rare' | 'epic' | 'legendary';
  icon: string;
}

export interface ExpeditionFloorNode {
  id: string;
  floor: number;
  branchIndex: number;
  type: ExpeditionNodeType;
  name: string;
  description: string;
  cleared: boolean;
  available: boolean;
  connectedNextNodeIds: string[];
  rewardGold: number;
  rewardElixir: number;
  rewardDarkElixir: number;
  rewardDust: number;
  rewardEquipmentShards?: number;
  baseRewardGold?: number;
  baseRewardElixir?: number;
  baseRewardDarkElixir?: number;
  baseRewardDust?: number;
  baseRewardEquipmentShards?: number;
  difficultyMultiplier?: number;
  eliteTowerBuff?: ExpeditionEliteTowerBuff;
  bossSpec?: ExpeditionBossSpec;
  targetTH: number;
  layout: Array<{ type: BuildingType; level: number; gx: number; gy: number }>;
}

export interface ExpeditionState {
  runId: string;
  currentFloor: number;
  currentNodeId: string | null;
  nodes: Record<string, ExpeditionFloorNode>;
  floorOrder: string[][];
  activeBlessings: ExpeditionBlessingId[];
  pendingBlessingChoices?: ExpeditionBlessingId[];
  expeditionArmy: Record<TroopType, number>;
  expeditionSpells: Record<SpellType, number>;
  heroKingHpPercent: number;
  heroQueenHpPercent: number;
  totalDustEarned: number;
  totalEquipmentShardsEarned?: number;
  rations: number;
  completed: boolean;
  failed: boolean;
  totalFloorsCleared: number;
  difficultyMultiplier?: number;
  lastBattleResult?: BattleResult;
}

export interface ActiveBattleFlare {
  x: number;
  y: number;
  targetBuildingId?: string;
  remainingSec: number;
  totalSec: number;
}

export interface TrialStage {
  id: number;
  name: string;
  subtitle: string;
  recommendedTH: number;
  modifierId: TrialModifierId;
  modifierTitle: string;
  modifierSummary: string;
  rewardGold: number;
  rewardElixir: number;
  rewardRelicShards: number;
  buildings: Array<{
    type: BuildingType;
    level: number;
    gx: number;
    gy: number;
  }>;
}

export interface BuildingLevelStats {
  level: number;
  hp: number;
  cost: number;
  costType: 'gold' | 'elixir' | 'dark_elixir' | 'gems';
  buildTimeSec: number;
  thRequired: number;
  // Optional specialized stats
  productionPerHour?: number;
  storageCapacity?: number;
  troopCapacity?: number;
  spellCapacity?: number;
  clanCapacity?: number;
  dps?: number;
  damagePerShot?: number;
  attackSpeed?: number; // seconds between shots
  range?: number; // in grid tiles
  minRange?: number; // mortar blind spot
  splashRadius?: number;
  targetAir?: boolean;
  targetGround?: boolean;
  // Trap specialized stats
  trapDamage?: number;
  trapSplashRadius?: number;
  trapSpringCapacity?: number;
}

export interface BuildingDefinition {
  type: BuildingType;
  name: string;
  category: BuildingCategory;
  size: number; // grid tiles (e.g., 3 means 3x3, 1 means 1x1)
  description: string;
  levels: BuildingLevelStats[];
  maxCountByTH: Record<number, number>;
  isTrap?: boolean;
  isHiddenDefense?: boolean;
  triggerRange?: number;
  trapTargetDomain?: 'ground' | 'air';
}

export interface PlacedBuilding {
  id: string;
  type: BuildingType;
  level: number;
  gx: number; // top-left grid X
  gy: number; // top-left grid Y
  // Construction/upgrade state
  upgradingToLevel?: number;
  upgradeEndsAt?: number; // epoch ms
  upgradeTotalSec?: number;
  // Uncollected resource stored in mine/collector/drill
  storedResource?: number;
  lastCollectedAt?: number;
}

export interface TrainingOrder {
  troopType: TroopType;
  count: number;
}

export interface TrainingQueueSnapshot {
  army: Partial<Record<TroopType, number>>;
  spells: Partial<Record<SpellType, number>>;
}

export interface FavoriteArmyComposition {
  id: string;
  name: string;
  army: Partial<Record<TroopType, number>>;
  spells: Partial<Record<SpellType, number>>;
  createdAtMs: number;
}

export type DailyMissionKind =
  | 'collect_elixir'
  | 'collect_gold'
  | 'collect_dark_elixir'
  | 'train_troops'
  | 'brew_spells'
  | 'upgrade_or_build'
  | 'upgrade_tech'
  | 'battle_stars'
  | 'loot_resources'
  | 'troop_battle'
  | 'trial_challenge'
  | 'night_raid'
  | 'multiplayer_pvp'
  | 'friendly_challenge'
  | 'cast_spells'
  | 'hero_strike'
  | 'expedition_conquest'
  | 'clan_cooperation'
  | 'three_star_win'
  | 'destroy_defenses';

export type DailyMissionCategory = 'village' | 'military' | 'combat' | 'special';
export type DailyMissionTier = 'novice' | 'advanced' | 'elite' | 'master';

export interface DailyMission {
  id: string;
  kind: DailyMissionKind;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardType: ResourceType;
  rewardAmount: number;
  rewardRelicShards?: number;
  claimed: boolean;
  minTownHall?: number;
  category?: DailyMissionCategory;
  tier?: DailyMissionTier;
}

export interface DailyMissionsState {
  dateKey: string;
  missions: DailyMission[];
  townHallLevel?: number;
  allClaimedBonusClaimed?: boolean;
  rerollsLeft?: number;
}

export interface BattleLayoutItem {
  type: BuildingType;
  level: number;
  gx: number;
  gy: number;
}

export interface HeroState {
  level: number;
  hpPercent: number; // 0..100
  recoveringUntilMs?: number;
  recoveryTotalSec?: number;
  isSleeping?: boolean;
}

export type ClashRoyaleCard =
  | { id: string; kind: 'troop'; type: TroopType; cost: number; spawnCount: number }
  | { id: string; kind: 'spell'; type: SpellType; cost: number }
  | { id: string; kind: 'hero'; heroType: HeroType; cost: number };

export interface BattleReplayEvent {
  seq: number;
  timeSec: number;
  kind: 'troop' | 'reinforcement' | 'spell' | 'hero' | 'hero_ability' | 'flare' | 'warcry' | 'dual_synergy';
  type: TroopType | SpellType | HeroType | 'flare' | 'warcry' | 'dual_synergy';
  gx: number;
  gy: number;
  handIndex?: number;
}

export interface BattleReplay {
  id: string;
  recordedAtMs: number;
  targetName: string;
  targetTH: number;
  isCampaign: boolean;
  campaignStageId?: number;
  isFriendlyChallenge?: boolean;
  isClanWar?: boolean;
  clanWarTargetId?: string;
  clanWarTargetRank?: number;
  isTrial?: boolean;
  trialStageId?: number;
  trialModifier?: TrialModifierId;
  trialBlessing?: TrialBlessingId;
  equippedRelicId?: WarRelicId;
  equippedRelicLevel?: number;
  rewardGold: number;
  rewardElixir: number;
  rewardDarkElixir?: number;
  rewardRelicShards?: number;
  exactDurationSec: number;
  endedEarly: boolean;
  layout: BattleLayoutItem[];
  initialTroops: Record<TroopType, number>;
  initialReinforcements: Partial<Record<TroopType, number>>;
  initialSpells: Record<SpellType, number>;
  initialTroopLevels?: Partial<Record<TroopType, number>>;
  initialSpellLevels?: Partial<Record<SpellType, number>>;
  heroKingLevel?: number;
  heroQueenLevel?: number;
  heroEquipment?: VillageHeroEquipment;
  events: BattleReplayEvent[];
  result: BattleResult;
  isSymmetricClashArena?: boolean;
  isTroopBattleMode?: boolean;
  troopBattleStageId?: number;
  troopBattleArmy?: Array<{ type: TroopType; level: number; count: number }>;
  crDeck?: ClashRoyaleCard[];
}

export type ClanWarPhase = 'preparation' | 'battle' | 'ended';
export type ClanWarOutcome = 'victory' | 'defeat' | 'draw';

export interface ClanWarParticipant {
  id: string;
  rank: number;
  name: string;
  role: string;
  isPlayer?: boolean;
  thLevel: number;
  defensePower: number;
  layout: BattleLayoutItem[];
  bestStars: number;
  bestDestructionPercent: number;
  bestAttackerName?: string;
  attackCount: number;
  warBonusGold: number;
  warBonusElixir: number;
  warBonusDarkElixir: number;
}

export interface ClanWarAttackLog {
  id: string;
  side: 'ally' | 'enemy';
  attackerName: string;
  defenderId?: string;
  defenderName: string;
  defenderRank: number;
  stars: number;
  destructionPercent: number;
  starsGained: number;
  timestampMs: number;
  replayId?: string;
}

export interface ClanWarState {
  warId: string;
  allyClanName: string;
  enemyClanName: string;
  enemyClanBadge: string;
  phase: ClanWarPhase;
  startedAtMs: number;
  prepEndsAtMs: number;
  battleEndsAtMs: number;
  endedAtMs?: number;
  attacksRemaining: number;
  maxAttacks: number;
  allies: ClanWarParticipant[];
  enemies: ClanWarParticipant[];
  logs: ClanWarAttackLog[];
  aiStepCursor: number;
  earnedBonusGold: number;
  earnedBonusElixir: number;
  earnedBonusDarkElixir: number;
  rewardClaimed: boolean;
  outcome?: ClanWarOutcome;
}

export interface ClanWarStats {
  wins: number;
  losses: number;
  draws: number;
  totalStars: number;
}

export type TutorialStepId =
  | 'collect_resource'
  | 'build_or_upgrade'
  | 'train_army'
  | 'first_attack'
  | 'explore_advanced';

export interface TutorialProgressState {
  completedIds: TutorialStepId[];
  claimedIds: TutorialStepId[];
  dismissed?: boolean;
}

export interface VillageState {
  townHallLevel: number;
  gold: number;
  elixir: number;
  darkElixir?: number;
  gems: number;
  trophies: number;
  xp: number;
  buildersTotal: number;
  buildings: PlacedBuilding[];
  army: Record<TroopType, number>;
  troopLevels?: Partial<Record<TroopType, number>>;
  spells: Record<SpellType, number>;
  spellLevels?: Partial<Record<SpellType, number>>;
  clanName?: string;
  clanReinforcements?: Partial<Record<TroopType, number>>;
  clanLastRequestAt?: number;
  lastTrainingQueue?: TrainingQueueSnapshot;
  favoriteArmies?: FavoriteArmyComposition[];
  clearedCampaignStages: number[]; // stage indices
  campaignStars: Record<number, number>; // stageId -> 0..3
  clearedNightRaidStages?: number[]; // stage indices
  nightRaidStars?: Record<number, number>; // stageId -> 0..3
  nightRaidHighWave?: number;
  dailyMissions?: DailyMissionsState;
  battleReplays?: BattleReplay[];
  barbarianKing?: HeroState;
  archerQueen?: HeroState;
  clanWar?: ClanWarState;
  clanWarStats?: ClanWarStats;
  tutorialProgress?: TutorialProgressState;
  relicShards?: number;
  unlockedRelics?: Partial<Record<WarRelicId, number>>;
  equippedRelic?: WarRelicId;
  clearedTrialStages?: number[];
  trialStars?: Record<number, number>;
  clearedTroopBattleStages?: number[];
  troopBattleStars?: Record<number, number>;
  expeditionDust?: number;
  heroEquipmentShards?: number;
  heroEquipment?: VillageHeroEquipment;
  expeditionState?: ExpeditionState;
  /** Dynamic playable village grid width/height (defaults to GRID_SIZE = 28) */
  mapSize?: number;
  lastTickAt: number;
}

export interface TroopDefinition {
  type: TroopType;
  name: string;
  role: string;
  housingSpace: number;
  hp: number;
  dps: number;
  attackSpeed: number;
  moveSpeed: number; // tiles per second
  range: number; // tiles (0.6 for melee)
  isAir: boolean;
  splashRadius?: number;
  favoriteTarget: 'any' | 'defense' | 'resource' | 'wall';
  favoriteMultiplier?: number;
  trainCostElixir: number;
  trainResource?: 'elixir' | 'dark_elixir';
  barracksLevelRequired: number;
  darkBarracksLevelRequired?: number;
  canJumpWalls?: boolean;
  whirlwindSplash?: boolean;
  color: string;
  accentColor: string;
}

export interface SpellDefinition {
  type: SpellType;
  name: string;
  role: string;
  housingSpace: number;
  radius: number;
  durationSec: number;
  healPerSec?: number;
  speedBoost?: number;
  damageBoost?: number;
  instantDamage?: number;
  stunDurationSec?: number;
  freezeDurationSec?: number;
  jumpDurationSec?: number;
  spellFactoryLevelRequired?: number;
  brewCostElixir: number;
  color: string;
}

export interface CampaignStage {
  id: number;
  name: string;
  subtitle: string;
  recommendedTH: number;
  rewardGold: number;
  rewardElixir: number;
  rewardDarkElixir?: number;
  buildings: Array<{
    type: BuildingType;
    level: number;
    gx: number;
    gy: number;
  }>;
}

export interface TroopBattleStage {
  id: number;
  name: string;
  subtitle: string;
  recommendedTH: number;
  rewardGold: number;
  rewardElixir: number;
  rewardRelicShards: number;
  enemyArmy: Array<{ type: TroopType; level: number; count: number }>;
  defenses: Array<{ type: BuildingType; level: number; gx: number; gy: number }>;
  enemyHeroKingLevel?: number;
  enemyHeroQueenLevel?: number;
}

export interface BattleBuilding {
  id: string;
  type: BuildingType;
  level: number;
  gx: number;
  gy: number;
  size: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  lootGold: number;
  lootElixir: number;
  lootDarkElixir?: number;
  // Combat visuals & cooldowns
  attackCooldown: number;
  turretAngle: number;
  hitFlashTimer: number;
  fireRecoilTimer: number;
  windupTimer: number;
  windupTargetId?: string;
  // Hidden trap / Tesla & status effects
  isHiddenTrap?: boolean;
  isHiddenDefense?: boolean;
  revealed?: boolean;
  triggered?: boolean;
  triggerAnimTimer?: number;
  frozenTimer?: number;
  stunTimer?: number;
  tauntedTargetId?: string;
  tauntedTimer?: number;
  friendlyTeam?: boolean;
  isKingTower?: boolean;
  isPrincessTower?: boolean;
  crLane?: 'left' | 'right' | 'center';
}

export type EliteGoblinKind = 'grenadier' | 'berserker';

export interface BattleTroop {
  id: string;
  type: TroopType;
  x: number; // grid float X
  y: number; // grid float Y
  hp: number;
  maxHp: number;
  isAir: boolean;
  targetId: string | null;
  attackCooldown: number;
  walkPhase: number;
  facingX: number;
  facingY: number;
  hitFlashTimer: number;
  attackAnimTimer: number;
  koTimer: number; // >0 while dissolving/falling after hp<=0
  dead: boolean;
  rageTimer: number;
  healTimer: number;
  jumpTimer?: number;
  cloakTimer?: number;
  ejectedTimer?: number;
  frozenTimer?: number;
  isReinforcement?: boolean;
  level?: number;
  eliteKind?: EliteGoblinKind;
  waveNumber?: number;
  isHero?: boolean;
  heroKind?: HeroType;
  abilityUsed?: boolean;
  defendingTeam?: boolean;
  shieldHp?: number;
  warCryTimer?: number;
  isExpeditionBoss?: boolean;
  bossId?: ExpeditionBossId;
  bossName?: string;
  bossSkillName?: string;
  bossSkillCooldown?: number;
  bossSkillInterval?: number;
  bossSkillDps?: number;
  heroAttackCount?: number;
  heroHitsTakenCount?: number;
  invulnTimer?: number;
  phoenixReviveUsed?: boolean;
  phaseEvadeCooldown?: number;
  isMirrorClone?: boolean;
  lifetimeTimer?: number;
}

export interface BattleProjectile {
  id: string;
  kind: 'cannonball' | 'arrow' | 'mortar' | 'rocket' | 'fireball' | 'troop_arrow' | 'bomb' | 'tesla_zap' | 'queen_arrow' | 'minion_bolt';
  startX: number;
  startY: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  targetEntityId: string;
  targetIsTroop: boolean;
  progress: number;
  duration: number;
  arcHeight: number;
  damage: number;
  splashRadius: number;
  hitsAir: boolean;
  hitsGround: boolean;
  isCrit?: boolean;
  isPiercing?: boolean;
  ricochetRemaining?: number;
  hitEntityIds?: string[];
  isMirrorCloneShot?: boolean;
  sourceFriendlyTeam?: boolean;
  sourceBuildingType?: BuildingType;
}

export interface ActiveSpellZone {
  id: string;
  type: SpellType;
  x: number;
  y: number;
  radius: number;
  remainingSec: number;
  totalSec: number;
  pulsePhase: number;
  level?: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  anchorPx: number;
  risePx: number;
  riseSpeedPx: number;
  jitterX: number;
  scale: number;
  kind: 'loot' | 'damage_building' | 'damage_troop';
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface ScreenParticle {
  active: boolean;
  kind: 'streak' | 'shard' | 'ember' | 'spark';
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  size: number;
  length?: number;
  angle: number;
  spin?: number;
  color: string;
  life: number;
  maxLife: number;
  alpha: number;
}

export interface BattleResult {
  victory: boolean;
  stars: number;
  destructionPercent: number;
  townHallDestroyed: boolean;
  lootGold: number;
  lootElixir: number;
  lootDarkElixir?: number;
  trophyDelta: number;
  troopsDeployed: Partial<Record<TroopType, number>>;
  reinforcementsDeployed?: Partial<Record<TroopType, number>>;
  spellsUsed: Partial<Record<SpellType, number>>;
  durationSec: number;
  targetName: string;
  campaignStageId?: number;
  isFriendlyChallenge?: boolean;
  isClanWar?: boolean;
  clanWarTargetId?: string;
  clanWarTargetRank?: number;
  isTrial?: boolean;
  trialStageId?: number;
  trialModifier?: TrialModifierId;
  trialBlessing?: TrialBlessingId;
  equippedRelicId?: WarRelicId;
  equippedRelicLevel?: number;
  rewardRelicShards?: number;
  isExpedition?: boolean;
  expeditionNodeId?: string;
  rewardDust?: number;
  rewardEquipmentShards?: number;
  expeditionSurvivingTroops?: Partial<Record<TroopType, number>>;
  expeditionSurvivingSpells?: Partial<Record<SpellType, number>>;
  isOnlinePvp?: boolean;
  onlineTargetUid?: string;
  heroKingDeployed?: boolean;
  heroKingRemainingHpPercent?: number;
  heroQueenDeployed?: boolean;
  heroQueenRemainingHpPercent?: number;
  isSymmetricClashArena?: boolean;
  isTroopBattleMode?: boolean;
  troopBattleStageId?: number;
  crPlayerCrowns?: number;
  crEnemyCrowns?: number;
  crDraw?: boolean;
}

export interface BattleState {
  targetName: string;
  targetTH: number;
  isCampaign: boolean;
  campaignStageId?: number;
  isFriendlyChallenge?: boolean;
  isClanWar?: boolean;
  clanWarTargetId?: string;
  clanWarTargetRank?: number;
  isOnlinePvp?: boolean;
  onlineTargetUid?: string;
  isTrial?: boolean;
  trialStageId?: number;
  trialPreviouslyCleared?: boolean;
  trialModifier?: TrialModifierId;
  trialBlessing?: TrialBlessingId;
  trialStormTriggered?: boolean;
  equippedRelicId?: WarRelicId;
  equippedRelicLevel?: number;
  relicHornChargesLeft?: number;
  relicStormMilestonesTriggered?: number[];
  activeFlare?: ActiveBattleFlare | null;
  flareCooldownSec?: number;
  enemyGarrison?: Array<{ type: TroopType; level: number }>;
  enemyGarrisonReleased?: boolean;
  enemyGarrisonAnchor?: { gx: number; gy: number };
  momentum?: number;
  comboCount?: number;
  comboTimer?: number;
  maxCombo?: number;
  thOverloadTriggered?: boolean;
  defenseOverdriveTimer?: number;
  combatBanner?: {
    text: string;
    tone: 'warning' | 'gold' | 'combo' | 'surge';
    timer: number;
  } | null;
  phase: 'scouting' | 'fighting' | 'ended';
  timeRemainingSec: number;
  scoutTimeSec: number;
  elapsedSec: number;
  buildings: BattleBuilding[];
  troops: BattleTroop[];
  projectiles: BattleProjectile[];
  spells: ActiveSpellZone[];
  availableTroops: Record<TroopType, number>;
  availableReinforcements: Partial<Record<TroopType, number>>;
  availableSpells: Record<SpellType, number>;
  troopLevels: Record<TroopType, number>;
  spellLevels?: Record<SpellType, number>;
  troopsDeployed: Partial<Record<TroopType, number>>;
  reinforcementsDeployed: Partial<Record<TroopType, number>>;
  spellsUsed: Partial<Record<SpellType, number>>;
  selectedCard:
    | { kind: 'troop'; type: TroopType }
    | { kind: 'reinforcement'; type: TroopType }
    | { kind: 'spell'; type: SpellType }
    | { kind: 'hero'; heroType: HeroType }
    | { kind: 'flare' }
    | null;
  hasHeroKing?: boolean;
  heroKingLevel?: number;
  heroKingDeployed?: boolean;
  heroKingAbilityAvailable?: boolean;
  heroKingAbilityUsed?: boolean;
  hasHeroQueen?: boolean;
  heroQueenLevel?: number;
  heroQueenDeployed?: boolean;
  heroQueenAbilityAvailable?: boolean;
  heroQueenAbilityUsed?: boolean;
  lootGold: number;
  lootElixir: number;
  lootDarkElixir?: number;
  totalLootGold: number;
  totalLootElixir: number;
  totalLootDarkElixir?: number;
  destructionPercent: number;
  townHallDestroyed: boolean;
  stars: number;
  hitstopTimer: number;
  cameraTrauma: number;
  endBeatTimer: number;
  initialLayout: BattleLayoutItem[];
  initialTroops: Record<TroopType, number>;
  initialReinforcements: Partial<Record<TroopType, number>>;
  initialSpells: Record<SpellType, number>;
  replayEvents: BattleReplayEvent[];
  nextEntitySeq: number;
  endedEarly?: boolean;
  result?: BattleResult;
  isNightRaid?: boolean;
  nightRaidConfig?: NightRaidConfig;
  isExpedition?: boolean;
  expeditionNodeId?: string;
  expeditionNodeType?: ExpeditionNodeType;
  expeditionRewardDust?: number;
  expeditionRewardEquipmentShards?: number;
  expeditionDifficultyMultiplier?: number;
  expeditionEliteTowerBuff?: ExpeditionEliteTowerBuff;
  expeditionBossSpec?: ExpeditionBossSpec;
  expeditionBlessings?: ExpeditionBlessingId[];
  heroEquipment?: VillageHeroEquipment;
  dualHeroSynergyCharge?: number;
  dualHeroSynergyActiveTimer?: number;
  dualHeroSynergyUsedCount?: number;
  timeDilationTimer?: number;
  timeDilationTotalSec?: number;
  synergyVfxTimer?: number;
  synergyVfxTotalSec?: number;
  synergyVfxStageTriggered?: number;
  synergyVfxAnchor?: {
    x: number;
    y: number;
    kingX: number;
    kingY: number;
    queenX: number;
    queenY: number;
  };
  heroKingStartingHpPercent?: number;
  heroQueenStartingHpPercent?: number;
  isSymmetricClashArena?: boolean;
  isTroopBattleMode?: boolean;
  troopBattleStageId?: number;
  totalEnemyTroops?: number;
  troopBattleArmy?: Array<{ type: TroopType; level: number; count: number }>;
  crPlayerElixir?: number;
  crEnemyElixir?: number;
  crMaxElixir?: number;
  crDoubleElixir?: boolean;
  crOvertime?: boolean;
  crPlayerCrowns?: number;
  crEnemyCrowns?: number;
  crHand?: ClashRoyaleCard[];
  crNextCard?: ClashRoyaleCard | null;
  crDeckQueue?: ClashRoyaleCard[];
  crInitialDeck?: ClashRoyaleCard[];
  crSelectedHandIndex?: number | null;
  crEnemyAiCooldown?: number;
  crEnemySpawnIndex?: number;
}

export interface OnlineVillageProfile {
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
  isOnlineNow: boolean;
  winsCount: number;
  defensesCount: number;
  lastActiveAtMs: number;
  updatedAtMs: number;
}

export interface OnlineBattleChallengeRecord {
  id: string;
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
  createdAtMs: number;
}

export type MatchmakingSortMode = 'online_first' | 'trophies_desc' | 'loot_desc' | 'power_asc';

export interface MatchmakingSearchCriteria {
  queryText: string;
  onlineOnly: boolean;
  thFilter: 'all' | 'similar' | number;
  playerTH: number;
  sortBy: MatchmakingSortMode;
}

export type NightRaidSpawnEdge = 'north' | 'south' | 'east' | 'west' | 'all';

export interface NightRaidWaveGroup {
  type: TroopType;
  count: number;
  level: number;
  spawnEdge: NightRaidSpawnEdge;
  delaySec: number;
  eliteKind?: EliteGoblinKind;
}

export interface NightRaidWaveDef {
  waveNumber: number;
  title: string;
  description: string;
  groups: NightRaidWaveGroup[];
}

export interface NightRaidStage {
  id: number;
  name: string;
  subtitle: string;
  recommendedTH: number;
  rewardGems: number;
  rewardGold: number;
  rewardElixir: number;
  waves: NightRaidWaveDef[];
}

export interface NightRaidPendingSpawn {
  type: TroopType;
  level: number;
  gx: number;
  gy: number;
  spawnDelaySec: number;
  eliteKind?: EliteGoblinKind;
  waveNumber?: number;
}

export interface NightRaidConfig {
  stageId: number;
  stageName: string;
  recommendedTH: number;
  rewardGems: number;
  rewardGold: number;
  rewardElixir: number;
  totalWaves: number;
  currentWave: number;
  waveState: 'countdown' | 'spawning' | 'fighting' | 'cleared';
  waveCountdownSec: number;
  bannerText: string;
  bannerTimer: number;
  pendingSpawns: NightRaidPendingSpawn[];
  totalInvadersThisWave: number;
  invadersKilledThisWave: number;
  totalInvadersKilled: number;
  skillLightningCooldown: number;
  skillOverdriveCooldown: number;
  skillRepairCooldown: number;
  skillMilitiaCooldown: number;
  overdriveActiveTimer: number;
  selectedTacticalSkill: 'lightning' | null;
}
