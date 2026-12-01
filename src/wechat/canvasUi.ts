import {
  BUILDING_CATALOG,
  BUILDING_ORDER,
  CAMPAIGN_STAGES,
  SPELL_CATALOG,
  SPELL_ORDER,
  TROOP_CATALOG,
  TROOP_ORDER,
  generateMultiplayerOpponent,
  getBuildingLevelStats,
  getHeroKingStats,
  getHeroQueenStats,
  getMaxBuildingCount,
  getTroopLevelStats,
} from '../game/catalog';
import { getBuildingSprite } from '../game/buildingAssets';
import {
  getAllianceByName,
  getClanRequestCooldownState,
  SIMULATED_ALLIANCES,
  type ClanDonationEvent,
  type ReinforcementPreference,
} from '../game/clanLogic';
import {
  CLAN_WAR_MAX_PLAYER_ATTACKS,
  getClanWarScoreSummary,
  getLatestLogForWarParticipant,
} from '../game/clanWarLogic';
import {
  ensureDailyMissions,
  getClaimableMissionCount,
} from '../game/dailyMissions';
import {
  GAMEPLAY_MODE_GUIDES,
  TUTORIAL_STEPS,
  formatFavoriteTargetLabel,
  formatRewardLabel,
  getBuildingMinTH,
  getHeroCompendiumEntries,
  getTutorialSummary,
  type TutorialActionTarget,
} from '../game/guideCatalog';
import { NIGHT_RAID_STAGES } from '../game/nightRaidLogic';
import {
  filterAndSortOnlineVillages,
  formatLastActiveLabel,
} from '../game/onlineMatchmakingLogic';
import type { ReplayPlaybackState } from '../game/replayLogic';
import { getTroopSprite } from '../game/troopAssets';
import type {
  BattleReplay,
  BattleState,
  BuildingCategory,
  BuildingType,
  ClanWarAttackLog,
  ClanWarParticipant,
  GameScreenState,
  HeroType,
  NightRaidWaveDef,
  OnlineVillageProfile,
  PlayMode,
  PlacedBuilding,
  SpellType,
  TroopType,
  TutorialStepId,
  VillageState,
} from '../game/types';
import type { WechatOnlineSnapshot } from './wechatOnlineClient';
import {
  getBatchUpgradePreviewByType,
  getBuildingCountByType,
  getBusyBuilderCount,
  getHeroKingVillageStatus,
  getHeroQueenVillageStatus,
  getResourceCaps,
  getRecommendedTroopUpgrade,
  getSpellLevel,
  getSpellUpgradeInfo,
  getTroopLevel,
  getTroopUpgradeInfo,
  getUsedClanSpace,
  getUsedSpellSpace,
  getUsedTroopSpace,
  hasTrainingQueueEntries,
  isResourceNearCapacity,
} from '../game/villageLogic';
import type {
  TrialBlessingId,
  TrialStage,
  WarRelicId,
} from '../game/types';
import {
  TRIAL_BLESSINGS,
  TRIAL_STAGES,
  WAR_RELIC_CATALOG,
  WAR_RELIC_ORDER,
  getEquippedRelic,
  getRelicLevel,
  getRelicNextCost,
  getUpgradeableRelicCount,
} from '../game/warRelicsAndTrials';
import {
  applyDifficultyMultiplierToNode,
  EXPEDITION_BLESSING_CATALOG,
  getExpeditionDifficultyMultiplier,
  getExpeditionDifficultyScaling,
  getExpeditionNodeDifficultyStats,
  getNextExpeditionChallengeNode,
} from '../game/expeditionLogic';
import {
  HERO_EQUIPMENT_CATALOG,
  canUnlockOrUpgradeEquipment,
  canUnlockOrUpgradeWithShards,
  getEquipmentMechanicSummary,
  getHeroEquipmentListByHero,
  getHeroEquipmentPassives,
  getHeroEquipmentState,
} from '../game/heroEquipmentLogic';
import type {
  ExpeditionBlessingId,
  ExpeditionFloorNode,
  HeroEquipmentId,
} from '../game/types';

export type WechatModalType =
  | 'none'
  | 'shop'
  | 'barracks'
  | 'laboratory'
  | 'hero_altar'
  | 'hero_equipment'
  | 'expedition'
  | 'clan_castle'
  | 'clan_war'
  | 'replays'
  | 'missions'
  | 'attack'
  | 'relics'
  | 'guide'
  | 'settings';

export type WechatGuideTab = 'tutorial' | 'modes' | 'troops' | 'catalog';

export type WechatAttackTab = 'campaign' | 'multiplayer' | 'trial' | 'friendly' | 'night_raid';

export type WechatDockDrawer = 'none' | 'clan' | 'growth' | 'more';

export interface HitRegion {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  onTap: () => void;
}

export interface WechatUIState {
  screen: GameScreenState;
  mode: PlayMode;
  hasSavedProgress: boolean;
  village: VillageState;
  battle: BattleState | null;
  replayPlayback: ReplayPlaybackState | null;
  replayReturnModal: 'none' | 'replays' | 'clan_war';
  scoutingWarTarget: ClanWarParticipant | null;
  nowMs: number;
  modal: WechatModalType;
  dockDrawer: WechatDockDrawer;
  shopCategory: BuildingCategory;
  shopPage: number;
  barracksTab: 'troop' | 'spell';
  barracksPage: number;
  labTab: 'troop' | 'spell';
  labPage: number;
  heroTab: HeroType;
  attackTab: WechatAttackTab;
  campaignPage: number;
  trialPage: number;
  selectedTrialBlessing: TrialBlessingId;
  nightRaidPage: number;
  clanWarTab: 'enemies' | 'allies' | 'logs';
  clanWarPage: number;
  replayPage: number;
  guideTab: WechatGuideTab;
  guidePage: number;
  multiplayerSeed: number;
  clanPreference: ReinforcementPreference;
  recentDonations: ClanDonationEvent[];
  selectedBuildingId: string | null;
  placingType: BuildingType | null;
  movingBuildingId: string | null;
  muted: boolean;
  bgmVolume: number;
  battleSpeed: 1 | 2;
  toastText: string | null;
  expeditionCampNodeId: string | null;
  heroEquipmentTab: HeroType;
  heroEquipmentSlot?: 'weapon' | 'armor';
  onlineSnapshot?: WechatOnlineSnapshot;
  onlineViewMode?: 'rivals' | 'leaderboard' | 'logs';
  onlinePage?: number;
  onlineSearchQuery?: string;
}

export interface WechatUIActions {
  onStartGame: () => void;
  onOpenModal: (modal: WechatModalType) => void;
  onCloseModal: () => void;
  onToggleDockDrawer: (drawer: WechatDockDrawer) => void;
  onSetGuideTab: (tab: WechatGuideTab) => void;
  onSetGuidePage: (page: number) => void;
  onExecuteTutorialAction: (target: TutorialActionTarget) => void;
  onClaimTutorialReward: (stepId: TutorialStepId) => void;
  onToggleTutorialBanner: (show: boolean) => void;
  onToggleMute: () => void;
  onCycleBgmVolume: () => void;
  onCollectAll: () => void;
  onZoomDelta: (delta: number) => void;
  onCenterCamera: () => void;
  onSetShopCategory: (cat: BuildingCategory) => void;
  onSetShopPage: (page: number) => void;
  onSelectShopBuilding: (type: BuildingType) => void;
  onBatchUpgradeBuilding?: (type: BuildingType) => void;
  onCancelPlacementOrMove: () => void;
  onCollectBuilding: (id: string) => void;
  onUpgradeBuilding: (id: string) => void;
  onFinishWithGems: (id: string) => void;
  onStartMoveBuilding: (id: string) => void;
  onSetBarracksTab: (tab: 'troop' | 'spell') => void;
  onSetBarracksPage: (page: number) => void;
  onTrainTroop: (t: TroopType) => void;
  onDismissTroop: (t: TroopType) => void;
  onBrewSpell: (s: SpellType) => void;
  onDismissSpell: (s: SpellType) => void;
  onRepeatTrainingQueue: () => void;
  onSetLabTab: (tab: 'troop' | 'spell') => void;
  onSetLabPage: (page: number) => void;
  onUpgradeTroop: (t: TroopType) => void;
  onUpgradeSpell: (s: SpellType) => void;
  onSetHeroTab: (hero: HeroType) => void;
  onToggleHeroSleep: (hero: HeroType) => void;
  onHealHeroWithGems: (hero: HeroType) => void;
  onJoinAlliance: (name: string) => void;
  onSetClanPreference: (pref: ReinforcementPreference) => void;
  onRequestReinforcements: () => void;
  onDismissReinforcement: (t: TroopType) => void;
  onClaimMission: (missionId: string) => void;
  onSetAttackTab: (tab: WechatAttackTab) => void;
  onSetCampaignPage: (page: number) => void;
  onSetTrialPage: (page: number) => void;
  onSelectTrialBlessing: (blessing: TrialBlessingId) => void;
  onSetNightRaidPage: (page: number) => void;
  onRerollOpponent: () => void;
  onStartCampaign: (stageId: number) => void;
  onStartTrial: (stage: TrialStage, blessing: TrialBlessingId) => void;
  onStartMultiplayer: () => void;
  onStartFriendlyChallenge: () => void;
  onStartNightRaid: (stageId: number) => void;
  onUnlockUpgradeRelic: (relicId: WarRelicId) => void;
  onEquipRelic: (relicId: WarRelicId) => void;
  onSetClanWarTab: (tab: 'enemies' | 'allies' | 'logs') => void;
  onSetClanWarPage: (page: number) => void;
  onStartClanWar: () => void;
  onAdvanceClanWarToBattleDay: () => void;
  onSettleClanWarNow: () => void;
  onClaimClanWarReward: () => void;
  onScoutClanWarTarget: (participant: ClanWarParticipant) => void;
  onExitClanWarScout: () => void;
  onAttackClanWarTarget: (participant: ClanWarParticipant) => void;
  onWatchClanWarLogReplay: (log: ClanWarAttackLog) => void;
  onSetReplayPage: (page: number) => void;
  onWatchReplay: (replay: BattleReplay, returnModal: 'replays' | 'clan_war') => void;
  onDeleteReplay: (replayId: string) => void;
  onToggleReplayPause: () => void;
  onCycleReplaySpeed: () => void;
  onRestartReplay: () => void;
  onExitReplay: () => void;
  onSelectBattleCard: (card: NonNullable<BattleState['selectedCard']>) => void;
  onActivateHeroAbility: (hero: HeroType) => void;
  onActivateWarCry: () => void;
  onToggleBattleSpeed: () => void;
  onNightRaidSelectLightning: () => void;
  onNightRaidOverdrive: () => void;
  onNightRaidRepair: () => void;
  onNightRaidMilitia: () => void;
  onEndBattleEarly: () => void;
  onReturnHomeFromBattle: () => void;
  onSaveNow: () => void;
  onResetVillage: () => void;
  onStartExpeditionRun: () => void;
  onAbandonExpeditionRun: () => void;
  onSelectExpeditionBattle: (node: ExpeditionFloorNode) => void;
  onOpenExpeditionCamp: (nodeId: string | null) => void;
  onRestAtExpeditionCamp: (nodeId: string, action: 'heal' | 'recruit' | 'pass') => void;
  onCommuneAtExpeditionAltar: (nodeId: string) => void;
  onChooseExpeditionBlessing: (blessingId: ExpeditionBlessingId) => void;
  onSkipExpeditionBlessing: () => void;
  onContinueExpeditionBattle: () => void;
  onSetHeroEquipmentTab: (hero: HeroType) => void;
  onSetHeroEquipmentSlot?: (slot: 'weapon' | 'armor') => void;
  onUnlockUpgradeHeroEquipment: (eqId: HeroEquipmentId) => void;
  onUnlockUpgradeHeroEquipmentWithShards?: (eqId: HeroEquipmentId) => void;
  onEquipHeroEquipment: (hero: HeroType, eqId: HeroEquipmentId) => void;
  onUnequipHeroEquipment: (hero: HeroType, slot: 'weapon' | 'armor') => void;
  onActivateDualHeroSynergy: () => void;
  onWechatLogin?: () => void;
  onWechatLogout?: () => void;
  onWechatSyncVillage?: () => void;
  onWechatRefreshDirectory?: () => void;
  onWechatEditCommanderName?: () => void;
  onWechatEditServerUrl?: () => void;
  onWechatEditSearchQuery?: () => void;
  onSetOnlineViewMode?: (mode: 'rivals' | 'leaderboard' | 'logs') => void;
  onSetOnlinePage?: (page: number) => void;
  onAttackOnlineRival?: (rival: OnlineVillageProfile) => void;
}

export interface UILayoutMetrics {
  width: number;
  height: number;
  safeLeft: number;
  safeRight: number;
  safeTop: number;
  safeBottom: number;
  menuReserveRight?: number;
}

interface ResponsiveLayout {
  padX: number;
  padY: number;
  left: number;
  right: number;
  topRight: number;
  top: number;
  bottom: number;
  usableW: number;
  usableH: number;
  compact: boolean;
  ultraCompact: boolean;
  isTall: boolean;
}

function getResponsiveLayout(m: UILayoutMetrics): ResponsiveLayout {
  const rawUsableW = m.width - m.safeLeft - m.safeRight;
  const rawUsableH = m.height - m.safeTop - m.safeBottom;
  const padX = rawUsableW < 620 ? 8 : 10;
  const padY = rawUsableH < 350 ? 6 : 10;
  const left = m.safeLeft + padX;
  const right = Math.max(left + 260, m.width - m.safeRight - padX);
  const topRight = Math.max(
    left + 220,
    m.width - Math.max(m.safeRight + padX, m.menuReserveRight ?? 0)
  );
  const top = m.safeTop + padY;
  const bottom = m.height - m.safeBottom - padY;
  const usableW = Math.max(260, right - left);
  const usableH = Math.max(220, bottom - top);
  const compact = usableW < 660 || usableH < 340;
  const ultraCompact = usableW < 550 || usableH < 310;
  const isTall = usableH >= 460;
  return {
    padX,
    padY,
    left,
    right,
    topRight,
    top,
    bottom,
    usableW,
    usableH,
    compact,
    ultraCompact,
    isTall,
  };
}

function drawFittedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  maxWidth: number,
  baseSize: number,
  minSize = 8
): void {
  const limit = Math.max(12, maxWidth);
  let size = baseSize;
  ctx.font = `bold ${size}px sans-serif`;
  while (size > minSize && ctx.measureText(text).width > limit) {
    size -= 1;
    ctx.font = `bold ${size}px sans-serif`;
  }
  if (ctx.measureText(text).width <= limit) {
    ctx.fillText(text, cx, cy);
    return;
  }
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > limit) {
    clipped = clipped.slice(0, -1);
  }
  ctx.fillText(`${clipped}…`, cx, cy);
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bg = 'rgba(42, 28, 17, 0.94)',
  border = '#7c5329',
  radius = 12,
  borderWidth = 2
): void {
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = borderWidth;
  ctx.strokeStyle = border;
  ctx.stroke();
  if (w > 24 && h > 16) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + radius, y + 1.5);
    ctx.lineTo(x + w - radius, y + 1.5);
    ctx.strokeStyle = 'rgba(255, 248, 225, 0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

function drawButton(
  ctx: CanvasRenderingContext2D,
  hits: HitRegion[],
  opts: {
    id: string;
    x: number;
    y: number;
    w: number;
    h: number;
    label: string;
    sublabel?: string;
    bgTop?: string;
    bgBot?: string;
    border?: string;
    borderWidth?: number;
    radius?: number;
    textColor?: string;
    disabled?: boolean;
    badge?: string;
    progressRatio?: number;
    fontSize?: number;
    onTap: () => void;
  }
): void {
  const {
    id,
    x,
    y,
    w,
    h,
    label,
    sublabel,
    bgTop = '#4c321c',
    bgBot = '#2a1c11',
    border = '#8b5e34',
    borderWidth = 2,
    radius = 10,
    textColor = '#fef3c7',
    disabled = false,
    badge,
    progressRatio,
    fontSize = 12,
    onTap,
  } = opts;

  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  if (disabled) {
    ctx.fillStyle = '#24170d';
  } else {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBot);
    ctx.fillStyle = grad;
  }
  ctx.fill();

  if (typeof progressRatio === 'number' && progressRatio > 0 && progressRatio < 1) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, progressRatio)), h);
    ctx.restore();
  }

  ctx.lineWidth = borderWidth;
  ctx.strokeStyle = disabled ? '#4a311b' : border;
  ctx.stroke();

  if (!disabled && w > 20 && h > 16) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y + 1.5);
    ctx.lineTo(x + w - radius, y + 1.5);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = disabled ? 'rgba(252, 211, 77, 0.45)' : textColor;
  const textMaxW = Math.max(14, w - 8);
  if (sublabel) {
    drawFittedCenteredText(ctx, label, x + w / 2, y + h * 0.36, textMaxW, fontSize, 8);
    ctx.fillStyle = disabled ? 'rgba(252, 211, 77, 0.35)' : 'rgba(254, 243, 199, 0.85)';
    drawFittedCenteredText(ctx, sublabel, x + w / 2, y + h * 0.72, textMaxW, Math.min(10, fontSize), 8);
  } else {
    drawFittedCenteredText(ctx, label, x + w / 2, y + h / 2, textMaxW, fontSize, 8);
  }

  if (badge) {
    const bw = Math.min(22, Math.max(16, w * 0.35));
    const bx = x + w - bw + 2;
    ctx.fillStyle = '#ef4444';
    roundRectPath(ctx, bx, y - 5, bw, 15, 7.5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(badge, bx + bw / 2, y + 2.5);
  }
  ctx.restore();

  if (!disabled) {
    hits.push({ id, x, y, w, h, onTap });
  }
}

function drawGoldCoinIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r = 7): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#92400e';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - r * 0.25, cy - r * 0.25, r * 0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#fef9c3';
  ctx.fill();
  ctx.restore();
}

function drawElixirDropIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r = 7): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r, cy + r * 0.1, cx + r * 0.72, cy + r * 0.65);
  ctx.quadraticCurveTo(cx, cy + r * 1.15, cx - r * 0.72, cy + r * 0.65);
  ctx.quadraticCurveTo(cx - r, cy + r * 0.1, cx, cy - r);
  ctx.closePath();
  ctx.fillStyle = '#e879f9';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#701a75';
  ctx.stroke();
  ctx.restore();
}

function drawDarkElixirIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r = 7): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r, cy + r * 0.1, cx + r * 0.72, cy + r * 0.65);
  ctx.quadraticCurveTo(cx, cy + r * 1.15, cx - r * 0.72, cy + r * 0.65);
  ctx.quadraticCurveTo(cx - r, cy + r * 0.1, cx, cy - r);
  ctx.closePath();
  ctx.fillStyle = '#18181b';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#c084fc';
  ctx.stroke();
  ctx.restore();
}

function drawGemIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r = 7): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.85, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.85, cy);
  ctx.closePath();
  ctx.fillStyle = '#34d399';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#065f46';
  ctx.stroke();
  ctx.restore();
}

function drawVectorUnitBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  accent: string,
  tag: string
): void {
  fillPanel(ctx, x, y, size, size, accent, color, 8, 1.5);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tag.slice(0, 2), x + size / 2, y + size / 2);
}

function formatSecLabel(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function previewWaveComposition(wave: NightRaidWaveDef): Array<{ label: string; count: number }> {
  const map = new Map<string, { label: string; count: number }>();
  for (const g of wave.groups) {
    const key = `${g.type}:${g.eliteKind ?? ''}`;
    const label =
      g.type === 'goblin' && g.eliteKind === 'berserker'
        ? '强盗哥布林'
        : g.type === 'goblin' && g.eliteKind === 'grenadier'
          ? '掷弹手'
          : g.type === 'goblin'
            ? '普通哥布林'
            : TROOP_CATALOG[g.type].name;
    const prev = map.get(key);
    if (prev) {
      prev.count += g.count;
    } else {
      map.set(key, { label, count: g.count });
    }
  }
  return Array.from(map.values());
}

function renderTitleOverlay(
  ctx: CanvasRenderingContext2D,
  m: UILayoutMetrics,
  state: WechatUIState,
  actions: WechatUIActions,
  hits: HitRegion[]
): void {
  const rl = getResponsiveLayout(m);
  const cardW = Math.min(368, rl.usableW - 12);
  const cardH = Math.min(220, rl.usableH - 12);
  const x = rl.usableW < 460 ? rl.left + (rl.usableW - cardW) / 2 : rl.left + 14;
  const y = rl.top + (rl.usableH - cardH) / 2;
  const tight = cardH < 195;

  fillPanel(ctx, x, y, cardW, cardH, 'rgba(28, 18, 10, 0.92)', '#d97706', 18, 3);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fcd34d';
  ctx.font = 'bold 11px sans-serif';
  drawTruncatedLine(ctx, '微信小游戏版 · WECHAT MINI GAME', x + 20, y + (tight ? 14 : 20), cardW - 40);

  ctx.fillStyle = '#fef3c7';
  ctx.font = `bold ${tight ? 22 : 26}px sans-serif`;
  ctx.fillText('天启崛起', x + 20, y + (tight ? 32 : 42));

  ctx.fillStyle = '#d6b48c';
  ctx.font = `${rl.compact ? 11 : 12}px sans-serif`;
  drawTruncatedLine(ctx, '等距村庄 · 双英雄 · 部落对战 · 天启试炼', x + 20, y + (tight ? 64 : 80), cardW - 40);
  drawTruncatedLine(
    ctx,
    state.hasSavedProgress
      ? `本地存档已就绪 · 大本营 Lv.${state.village.townHallLevel}`
      : '首次启动 · 点击下方按钮立即进入村庄',
    x + 20,
    y + (tight ? 84 : 104),
    cardW - 40
  );

  const btnH = tight ? 42 : 50;
  drawButton(ctx, hits, {
    id: 'title_start',
    x: x + 20,
    y: y + cardH - btnH - (tight ? 14 : 22),
    w: cardW - 40,
    h: btnH,
    label: state.hasSavedProgress ? '继续建设村庄' : '进入部落村庄',
    bgTop: '#f59e0b',
    bgBot: '#b45309',
    border: '#fde68a',
    textColor: '#1c120a',
    fontSize: 15,
    onTap: actions.onStartGame,
  });
}

function renderVillageTopAndDock(
  ctx: CanvasRenderingContext2D,
  m: UILayoutMetrics,
  state: WechatUIState,
  actions: WechatUIActions,
  hits: HitRegion[]
): void {
  const rl = getResponsiveLayout(m);
  const v = state.village;
  const caps = getResourceCaps(v);
  const usedTroops = getUsedTroopSpace(v.army);
  const usedClan = getUsedClanSpace(v.clanReinforcements);
  const busyBuilders = getBusyBuilderCount(v);
  const claimable = getClaimableMissionCount(v);
  const hasDarkElixir = caps.maxDarkElixir > 0 || (v.darkElixir ?? 0) > 0;
  const goldWarn = isResourceNearCapacity(v.gold, caps.maxGold);
  const elixirWarn = isResourceNearCapacity(v.elixir, caps.maxElixir);

  const { left, right, topRight, top, bottom } = rl;
  const topBarH = rl.compact ? 34 : 40;
  const statusW = rl.ultraCompact ? 156 : rl.compact ? 178 : 220;

  // Top-left unified status bar with crisp divider
  fillPanel(ctx, left, top, statusW, topBarH, 'rgba(32, 21, 12, 0.94)', '#8b5e34', 11, 1.5);
  const div1X = left + Math.round(statusW * 0.45);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(div1X, top + 7);
  ctx.lineTo(div1X, top + topBarH - 7);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `bold ${rl.compact ? 11 : 12}px sans-serif`;
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(`TH ${v.townHallLevel}`, left + 12, top + topBarH / 2);
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText(
    `工人 ${v.buildersTotal - busyBuilders}/${v.buildersTotal}`,
    div1X + 12,
    top + topBarH / 2
  );

  // Top-right unified system capsule (clear of WeChat capsule)
  const sysPad = 4;
  const sysGap = 5;
  const audioBtnSize = rl.compact ? 28 : 32;
  const sysBoxW = audioBtnSize * 2 + sysGap + sysPad * 2;
  const sysBoxH = topBarH;
  const sysBoxX = topRight - sysBoxW;
  fillPanel(ctx, sysBoxX, top, sysBoxW, sysBoxH, 'rgba(24, 15, 9, 0.94)', '#8b5e34', 11, 1.5);

  drawButton(ctx, hits, {
    id: 'hud_mute',
    x: sysBoxX + sysPad,
    y: top + Math.round((sysBoxH - audioBtnSize) / 2),
    w: audioBtnSize,
    h: audioBtnSize,
    label: state.muted ? '静音' : '声音',
    bgTop: '#3d2817',
    bgBot: '#24170c',
    border: 'rgba(253, 230, 138, 0.2)',
    borderWidth: 1,
    radius: 8,
    fontSize: rl.compact ? 9 : 10,
    onTap: actions.onToggleMute,
  });

  drawButton(ctx, hits, {
    id: 'hud_settings',
    x: sysBoxX + sysPad + audioBtnSize + sysGap,
    y: top + Math.round((sysBoxH - audioBtnSize) / 2),
    w: audioBtnSize,
    h: audioBtnSize,
    label: '设置',
    bgTop: '#3d2817',
    bgBot: '#24170c',
    border: 'rgba(253, 230, 138, 0.2)',
    borderWidth: 1,
    radius: 8,
    fontSize: rl.compact ? 9 : 10,
    onTap: () => actions.onOpenModal('settings'),
  });

  // Top resource bar (shrinks gracefully or wraps below status if ultra-narrow)
  const idealResW = hasDarkElixir ? 360 : 280;
  const availTopResW = sysBoxX - 6 - (left + statusW + 8);
  const minInlineResW = hasDarkElixir ? 210 : 168;
  const resInline = availTopResW >= minInlineResW;
  const resPanelW = resInline
    ? Math.min(idealResW, availTopResW)
    : Math.min(idealResW, Math.max(180, right - left));
  const resX = resInline ? sysBoxX - 6 - resPanelW : right - resPanelW;
  const resY = resInline ? top : top + topBarH + 4;
  const resH = resInline ? topBarH : 30;

  fillPanel(
    ctx,
    resX,
    resY,
    resPanelW,
    resH,
    'rgba(42, 28, 17, 0.92)',
    goldWarn || elixirWarn ? '#f59e0b' : '#7c5329',
    10
  );
  const resCount = hasDarkElixir ? 4 : 3;
  const slotW = (resPanelW - 14) / resCount;
  const iconR = resPanelW < 235 ? 5.5 : 7;
  const resFont = resPanelW < 235 ? 10 : resPanelW < 280 ? 11 : 12;
  const resMidY = resY + resH / 2;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${resFont}px sans-serif`;

  const s0 = resX + 12;
  drawGoldCoinIcon(ctx, s0, resMidY, iconR);
  ctx.fillStyle = goldWarn ? '#fca5a5' : '#fde68a';
  ctx.fillText(`${Math.floor(v.gold)}${goldWarn ? '!' : ''}`, s0 + iconR + 4, resMidY);

  const s1 = s0 + slotW;
  drawElixirDropIcon(ctx, s1, resMidY, iconR);
  ctx.fillStyle = elixirWarn ? '#fca5a5' : '#f5d0fe';
  ctx.fillText(`${Math.floor(v.elixir)}${elixirWarn ? '!' : ''}`, s1 + iconR + 4, resMidY);

  if (hasDarkElixir) {
    const s2 = s0 + slotW * 2;
    drawDarkElixirIcon(ctx, s2, resMidY, iconR);
    ctx.fillStyle = '#d8b4fe';
    ctx.fillText(`${Math.floor(v.darkElixir ?? 0)}`, s2 + iconR + 4, resMidY);

    const s3 = s0 + slotW * 3;
    drawGemIcon(ctx, s3, resMidY, iconR);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText(`${v.gems}`, s3 + iconR + 4, resMidY);
  } else {
    const s2 = s0 + slotW * 2;
    drawGemIcon(ctx, s2, resMidY, iconR);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText(`${v.gems}`, s2 + iconR + 4, resMidY);
  }

  const tutSummary = getTutorialSummary(v);
  const upgradeableRelics = getUpgradeableRelicCount(v);
  const warActionable = Boolean(
    (v.clanWar?.phase === 'battle' && v.clanWar.attacksRemaining > 0) ||
      (v.clanWar?.phase === 'ended' && !v.clanWar.rewardClaimed)
  );
  const nrStars = Object.values(v.nightRaidStars ?? {}).reduce((a, b) => a + b, 0);
  const hasCollectible = v.buildings.some(
    (b) =>
      b.upgradingToLevel === undefined &&
      ((b.type === 'dark_elixir_drill' && (b.storedResource ?? 0) >= 1) ||
        (b.type !== 'dark_elixir_drill' && (b.storedResource ?? 0) >= 12))
  );

  // Bottom 3-Wing Command Bar (Left: 进攻 + 练兵 | Center: 部落 ▴ · 成长 ▴ · 任务 · 更多 ▴ | Right: 收矿 + 商店)
  const dockH = rl.compact ? 42 : 48;
  const dockY = bottom - dockH;
  const wingGap = rl.compact ? 6 : 10;
  const btnGap = rl.compact ? 4 : 6;
  const centerPad = 5;
  const btnCount = 8;
  const availBtnW = rl.usableW - wingGap * 2 - centerPad * 2 - btnGap * 5;
  const unitW = Math.min(82, Math.max(46, Math.floor(availBtnW / btnCount)));
  const primaryW = Math.min(92, Math.round(unitW * 1.1));
  const midW = Math.min(76, Math.max(46, Math.floor((availBtnW - primaryW * 2) / 6)));
  const dockFont = midW < 58 ? 10 : 12;

  // Left Wing: 进攻 (Primary Combat CTA) + 练兵 (Army Training CTA)
  drawButton(ctx, hits, {
    id: 'dock_attack',
    x: left,
    y: dockY,
    w: primaryW,
    h: dockH,
    label: '进攻',
    sublabel: `${usedTroops}/${caps.maxTroopSpace} · 出征`,
    fontSize: dockFont,
    radius: 12,
    bgTop: '#ef4444',
    bgBot: '#991b1b',
    border: '#fca5a5',
    textColor: '#ffffff',
    onTap: () => actions.onOpenModal('attack'),
  });

  const barracksX = left + primaryW + btnGap;
  drawButton(ctx, hits, {
    id: 'dock_barracks',
    x: barracksX,
    y: dockY,
    w: midW,
    h: dockH,
    label: '练兵',
    sublabel: `${usedTroops}/${caps.maxTroopSpace}`,
    fontSize: dockFont,
    radius: 12,
    bgTop: '#0284c7',
    bgBot: '#075985',
    border: '#7dd3fc',
    textColor: '#ffffff',
    onTap: () => actions.onOpenModal('barracks'),
  });

  // Center Unified Dock (4 core hub items inside one cohesive tray: 部落 ▴ | 成长 ▴ | 任务 | 更多 ▴)
  const centerItemsW = midW * 4 + btnGap * 3 + centerPad * 2;
  const leftEnd = barracksX + midW;
  const rightStart = right - (primaryW + btnGap + midW);
  const centerX = Math.round(leftEnd + Math.max(wingGap, (rightStart - leftEnd - centerItemsW) / 2));
  const centerY = dockY - 3;
  const centerH = dockH + 6;
  fillPanel(ctx, centerX, centerY, centerItemsW, centerH, 'rgba(20, 12, 7, 0.94)', '#8b5e34', 14, 1.5);

  const cBtnX0 = centerX + centerPad;
  const clanHubX = cBtnX0;
  const clanOpen = state.dockDrawer === 'clan';
  drawButton(ctx, hits, {
    id: 'dock_clan_hub',
    x: clanHubX,
    y: dockY,
    w: midW,
    h: dockH,
    label: clanOpen ? '部落 ▾' : '部落 ▴',
    sublabel: caps.hasClanCastle ? `援${usedClan}/${caps.maxClanSpace}` : '城堡·对战',
    fontSize: dockFont,
    radius: 10,
    borderWidth: clanOpen ? 2 : 1,
    badge: warActionable ? '!' : undefined,
    bgTop: clanOpen ? '#0369a1' : '#352315',
    bgBot: clanOpen ? '#0c4a6e' : '#1f140c',
    border: clanOpen ? '#fde047' : 'rgba(255, 255, 255, 0.1)',
    onTap: () => actions.onToggleDockDrawer('clan'),
  });

  const growthX = cBtnX0 + (midW + btnGap);
  const growthOpen = state.dockDrawer === 'growth';
  drawButton(ctx, hits, {
    id: 'dock_growth',
    x: growthX,
    y: dockY,
    w: midW,
    h: dockH,
    label: growthOpen ? '成长 ▾' : '成长 ▴',
    sublabel: '科研·英雄',
    fontSize: dockFont,
    radius: 10,
    borderWidth: growthOpen ? 2 : 1,
    badge: upgradeableRelics > 0 ? '!' : undefined,
    bgTop: growthOpen ? '#c2410c' : '#352315',
    bgBot: growthOpen ? '#9a3412' : '#1f140c',
    border: growthOpen ? '#fde047' : 'rgba(255, 255, 255, 0.1)',
    onTap: () => actions.onToggleDockDrawer('growth'),
  });

  const missionsX = cBtnX0 + (midW + btnGap) * 2;
  drawButton(ctx, hits, {
    id: 'dock_missions',
    x: missionsX,
    y: dockY,
    w: midW,
    h: dockH,
    label: '任务',
    sublabel: claimable > 0 ? `可领 ${claimable}` : '每日3项',
    fontSize: dockFont,
    radius: 10,
    borderWidth: claimable > 0 ? 1.5 : 1,
    badge: claimable > 0 ? String(claimable) : undefined,
    bgTop: claimable > 0 ? '#065f46' : '#352315',
    bgBot: claimable > 0 ? '#064e3b' : '#1f140c',
    border: claimable > 0 ? '#34d399' : 'rgba(255, 255, 255, 0.1)',
    onTap: () => actions.onOpenModal('missions'),
  });

  const moreX = cBtnX0 + (midW + btnGap) * 3;
  const moreOpen = state.dockDrawer === 'more';
  drawButton(ctx, hits, {
    id: 'dock_more',
    x: moreX,
    y: dockY,
    w: midW,
    h: dockH,
    label: moreOpen ? '更多 ▾' : '更多 ▴',
    sublabel: '图鉴·战报',
    fontSize: dockFont,
    radius: 10,
    borderWidth: moreOpen ? 2 : 1,
    badge: tutSummary.claimableStep ? '!' : undefined,
    bgTop: moreOpen ? '#b45309' : '#352315',
    bgBot: moreOpen ? '#78350f' : '#1f140c',
    border: moreOpen ? '#fde047' : 'rgba(255, 255, 255, 0.1)',
    onTap: () => actions.onToggleDockDrawer('more'),
  });

  // Right Wing: 收矿 + 商店 (Primary Economy/Build CTA)
  const shopX = right - primaryW;
  const collectX = shopX - btnGap - midW;

  drawButton(ctx, hits, {
    id: 'dock_collect',
    x: collectX,
    y: dockY,
    w: midW,
    h: dockH,
    label: '收矿',
    sublabel: hasCollectible ? '可收获!' : '一键入库',
    fontSize: dockFont,
    radius: 12,
    badge: hasCollectible ? '+' : undefined,
    bgTop: hasCollectible ? '#10b981' : '#1f3a30',
    bgBot: hasCollectible ? '#047857' : '#13261f',
    border: hasCollectible ? '#a7f3d0' : '#3d6b59',
    textColor: hasCollectible ? '#ffffff' : '#c7f2df',
    onTap: actions.onCollectAll,
  });

  drawButton(ctx, hits, {
    id: 'dock_shop',
    x: shopX,
    y: dockY,
    w: primaryW,
    h: dockH,
    label: '商店',
    sublabel: '建造设施',
    fontSize: dockFont,
    radius: 12,
    bgTop: '#f59e0b',
    bgBot: '#b45309',
    border: '#fde68a',
    textColor: '#1c120a',
    onTap: () => actions.onOpenModal('shop'),
  });

  // Right-Edge Vertical Camera Rail (+, -, 居中) separated cleanly from bottom bar
  const railW = rl.compact ? 32 : 36;
  const railPad = 4;
  const railGap = 4;
  const camBtnH = rl.compact ? 26 : 30;
  const railH = camBtnH * 3 + railGap * 2 + railPad * 2;
  const railX = right - railW;
  const railTopMin = (resInline ? top + topBarH : resY + resH) + 8;
  const railMaxBottom = dockY - 12;
  const railY = Math.max(railTopMin, Math.min(railMaxBottom - railH, Math.round((railTopMin + railMaxBottom - railH) * 0.55)));
  fillPanel(ctx, railX, railY, railW, railH, 'rgba(20, 12, 7, 0.92)', '#8b5e34', 11, 1.5);

  drawButton(ctx, hits, {
    id: 'dock_zoom_in',
    x: railX + railPad,
    y: railY + railPad,
    w: railW - railPad * 2,
    h: camBtnH,
    label: '+',
    bgTop: '#352315',
    bgBot: '#1f140c',
    border: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    radius: 8,
    fontSize: 14,
    onTap: () => actions.onZoomDelta(0.15),
  });
  drawButton(ctx, hits, {
    id: 'dock_zoom_out',
    x: railX + railPad,
    y: railY + railPad + camBtnH + railGap,
    w: railW - railPad * 2,
    h: camBtnH,
    label: '-',
    bgTop: '#352315',
    bgBot: '#1f140c',
    border: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    radius: 8,
    fontSize: 14,
    onTap: () => actions.onZoomDelta(-0.15),
  });
  drawButton(ctx, hits, {
    id: 'dock_center',
    x: railX + railPad,
    y: railY + railPad + (camBtnH + railGap) * 2,
    w: railW - railPad * 2,
    h: camBtnH,
    label: '居中',
    bgTop: '#352315',
    bgBot: '#1f140c',
    border: 'rgba(253, 230, 138, 0.2)',
    borderWidth: 1,
    radius: 8,
    fontSize: 9,
    onTap: actions.onCenterCamera,
  });

  // Upward Popover Drawer for consolidated groups ('clan' | 'growth' | 'more')
  if (state.modal === 'none' && state.dockDrawer !== 'none') {
    hits.push({
      id: 'drawer_backdrop',
      x: 0,
      y: 0,
      w: m.width,
      h: m.height,
      onTap: () => actions.onToggleDockDrawer('none'),
    });

    const warSub = !v.clanWar
      ? '5v5 匹配'
      : v.clanWar.phase === 'preparation'
        ? '筹备侦察'
        : v.clanWar.phase === 'battle'
          ? `战斗 ${v.clanWar.attacksRemaining}/${v.clanWar.maxAttacks}`
          : v.clanWar.rewardClaimed
            ? '已结算'
            : '可领奖励';

    interface DrawerItem {
      id: string;
      label: string;
      sublabel: string;
      badge?: string;
      bgTop: string;
      bgBot: string;
      border: string;
      onTap: () => void;
    }

    const drawerTitle =
      state.dockDrawer === 'clan'
        ? '部落联防与城堡'
        : state.dockDrawer === 'growth'
          ? '战力成长体系'
          : '扩展玩法与工具';

    const drawerItems: DrawerItem[] =
      state.dockDrawer === 'clan'
        ? [
            {
              id: 'dock_clan',
              label: '部落城堡',
              sublabel: caps.hasClanCastle ? `援军 ${usedClan}/${caps.maxClanSpace}` : '未建造',
              bgTop: '#0369a1',
              bgBot: '#0c4a6e',
              border: '#7dd3fc',
              onTap: () => actions.onOpenModal('clan_castle'),
            },
            {
              id: 'dock_clan_war',
              label: '部落对战',
              sublabel: warSub,
              badge: warActionable ? '!' : undefined,
              bgTop: '#ea580c',
              bgBot: '#9a3412',
              border: '#fed7aa',
              onTap: () => actions.onOpenModal('clan_war'),
            },
          ]
        : state.dockDrawer === 'growth'
          ? [
              {
                id: 'top_lab',
                label: '科研实验室',
                sublabel: caps.hasLaboratory ? `Lv.${caps.laboratoryLevel} 升级兵种` : '需建造实验室',
                bgTop: '#0369a1',
                bgBot: '#0c4a6e',
                border: '#7dd3fc',
                onTap: () => actions.onOpenModal('laboratory'),
              },
              {
                id: 'top_heroes',
                label: '英雄祭坛',
                sublabel: '蛮王与弓箭女皇',
                bgTop: '#b45309',
                bgBot: '#78350f',
                border: '#fcd34d',
                onTap: () => actions.onOpenModal('hero_altar'),
              },
              {
                id: 'top_relics',
                label: '战魂圣物',
                sublabel: `圣徽 ${v.relicShards ?? 15}`,
                badge: upgradeableRelics > 0 ? '!' : undefined,
                bgTop: '#9a3412',
                bgBot: '#7c2d12',
                border: '#fb923c',
                onTap: () => actions.onOpenModal('relics'),
              },
              {
                id: 'top_hero_equipment',
                label: '英雄神装',
                sublabel: `星尘 ${v.expeditionDust ?? 0}`,
                bgTop: '#7e22ce',
                bgBot: '#4c1d95',
                border: '#d8b4fe',
                onTap: () => actions.onOpenModal('hero_equipment'),
              },
            ]
          : [
              {
                id: 'dock_expedition',
                label: '地牢远征',
                sublabel:
                  v.expeditionState && !v.expeditionState.completed && !v.expeditionState.failed
                    ? `进行中 第${v.expeditionState.currentFloor + 1}层`
                    : '6层肉鸽',
                badge:
                  v.expeditionState?.pendingBlessingChoices?.length
                    ? '!'
                    : undefined,
                bgTop: '#b45309',
                bgBot: '#78350f',
                border: '#fde047',
                onTap: () => actions.onOpenModal('expedition'),
              },
              {
                id: 'top_guide',
                label: '新手与图鉴',
                sublabel: `引导 ${tutSummary.claimedCount}/${tutSummary.totalCount}`,
                badge: tutSummary.claimableStep ? '!' : undefined,
                bgTop: '#92400e',
                bgBot: '#78350f',
                border: '#fbbf24',
                onTap: () => actions.onOpenModal('guide'),
              },
              {
                id: 'top_replays',
                label: '战报回放',
                sublabel: `已存 ${v.battleReplays?.length ?? 0} 场`,
                bgTop: '#3a2717',
                bgBot: '#1c120a',
                border: '#8b5e34',
                onTap: () => actions.onOpenModal('replays'),
              },
              {
                id: 'dock_night_raid',
                label: '夜袭防守',
                sublabel: nrStars > 0 ? `已获 ★${nrStars}` : '波次守城',
                bgTop: '#4f46e5',
                bgBot: '#312e81',
                border: '#a5b4fc',
                onTap: () => {
                  actions.onSetAttackTab('night_raid');
                  actions.onOpenModal('attack');
                },
              },
            ];

    const anchorCenterX =
      state.dockDrawer === 'clan'
        ? clanHubX + midW / 2
        : state.dockDrawer === 'growth'
          ? growthX + midW / 2
          : moreX + midW / 2;
    const itemW = rl.compact ? 136 : 154;
    const itemH = rl.compact ? 38 : 42;
    const itemGap = 6;
    const boxPad = 8;
    const headerH = 20;
    const boxW = itemW + boxPad * 2;
    const boxH = headerH + drawerItems.length * itemH + (drawerItems.length - 1) * itemGap + boxPad * 2;
    const maxRightForPop = Math.min(right, railX - 6);
    const boxX = Math.max(left, Math.min(maxRightForPop - boxW, anchorCenterX - boxW / 2));
    const boxY = Math.max(top + topBarH + 4, dockY - boxH - 10);

    fillPanel(ctx, boxX, boxY, boxW, boxH, 'rgba(22, 14, 8, 0.96)', '#d97706', 14, 2);

    // Subtle pointer caret pointing down toward anchor button
    const caretX = Math.max(boxX + 14, Math.min(boxX + boxW - 14, anchorCenterX));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(caretX - 7, boxY + boxH - 1);
    ctx.lineTo(caretX, boxY + boxH + 7);
    ctx.lineTo(caretX + 7, boxY + boxH - 1);
    ctx.closePath();
    ctx.fillStyle = 'rgba(22, 14, 8, 0.96)';
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fcd34d';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(drawerTitle, boxX + boxW / 2, boxY + boxPad + 8);

    drawerItems.forEach((item, idx) => {
      drawButton(ctx, hits, {
        id: item.id,
        x: boxX + boxPad,
        y: boxY + boxPad + headerH + idx * (itemH + itemGap),
        w: itemW,
        h: itemH,
        label: item.label,
        sublabel: item.sublabel,
        badge: item.badge,
        fontSize: 11,
        radius: 10,
        borderWidth: 1.5,
        bgTop: item.bgTop,
        bgBot: item.bgBot,
        border: item.border,
        onTap: item.onTap,
      });
    });
  }

  // Placement / move banner
  const bannerTopY = (resInline ? top + topBarH : resY + resH) + (rl.compact ? 4 : 6);
  if (state.placingType || state.movingBuildingId) {
    const label = state.placingType
      ? `正在放置「${BUILDING_CATALOG[state.placingType].name}」· 点击草地确认`
      : '正在移动建筑 · 点击空地完成搬迁';
    const bannerW = Math.min(390, rl.usableW - 16);
    const bx = left + (rl.usableW - bannerW) / 2;
    const by = bannerTopY;
    fillPanel(ctx, bx, by, bannerW, 36, 'rgba(28, 18, 10, 0.94)', '#f59e0b', 10);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef3c7';
    ctx.font = `bold ${rl.compact ? 11 : 12}px sans-serif`;
    drawTruncatedLine(ctx, label, bx + 12, by + 18, bannerW - 82);
    drawButton(ctx, hits, {
      id: 'cancel_place_move',
      x: bx + bannerW - 62,
      y: by + 4,
      w: 54,
      h: 28,
      label: '取消',
      bgTop: '#b91c1c',
      bgBot: '#7f1d1d',
      border: '#fca5a5',
      onTap: actions.onCancelPlacementOrMove,
    });
    return;
  }

  // Non-blocking Beginner Tutorial banner in Village HUD (cleanly placed right below top status)
  if (
    state.modal === 'none' &&
    state.dockDrawer === 'none' &&
    !state.selectedBuildingId &&
    tutSummary.showBanner &&
    tutSummary.activeStep
  ) {
    const step = tutSummary.activeStep;
    const isClaimable = Boolean(tutSummary.claimableStep);
    const bannerW = Math.min(448, rl.usableW - railW - 12);
    const bannerH = rl.compact ? 32 : 36;
    const by = bannerTopY;
    fillPanel(
      ctx,
      left,
      by,
      bannerW,
      bannerH,
      isClaimable ? 'rgba(6, 78, 59, 0.92)' : 'rgba(34, 22, 12, 0.92)',
      isClaimable ? '#34d399' : '#8b5e34',
      10,
      1.5
    );
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fcd34d';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`引导 ${tutSummary.completedCount}/${tutSummary.totalCount}`, left + 10, by + bannerH / 2);

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 12px sans-serif';
    drawTruncatedLine(ctx, step.title, left + 70, by + bannerH / 2, Math.max(40, bannerW - 228));

    const actBtnW = rl.compact ? 66 : 74;
    drawButton(ctx, hits, {
      id: 'tut_banner_act',
      x: left + bannerW - actBtnW - 76,
      y: by + 4,
      w: actBtnW,
      h: bannerH - 8,
      label: isClaimable ? '领奖' : step.actionLabel,
      fontSize: 11,
      bgTop: isClaimable ? '#10b981' : '#f59e0b',
      bgBot: isClaimable ? '#047857' : '#b45309',
      border: isClaimable ? '#a7f3d0' : '#fde68a',
      textColor: '#1c120a',
      onTap: () =>
        isClaimable
          ? actions.onClaimTutorialReward(step.id)
          : actions.onExecuteTutorialAction(step.actionTarget),
    });

    drawButton(ctx, hits, {
      id: 'tut_banner_open',
      x: left + bannerW - 72,
      y: by + 4,
      w: 42,
      h: bannerH - 8,
      label: '详情',
      fontSize: 11,
      onTap: () => actions.onOpenModal('guide'),
    });

    drawButton(ctx, hits, {
      id: 'tut_banner_close',
      x: left + bannerW - 26,
      y: by + 4,
      w: 22,
      h: bannerH - 8,
      label: '✕',
      fontSize: 10,
      onTap: () => actions.onToggleTutorialBanner(false),
    });
  }

  // Selected building floating inspector bar
  if (state.selectedBuildingId && state.modal === 'none') {
    const sel: PlacedBuilding | undefined = v.buildings.find(
      (b) => b.id === state.selectedBuildingId
    );
    if (sel) {
      const def = BUILDING_CATALOG[sel.type];
      const nextLv = def.levels[sel.level];
      const isUpgrading = sel.upgradingToLevel !== undefined;
      const barW = Math.min(540, rl.usableW);
      const barH = rl.compact ? 42 : 48;
      const bx = left + (rl.usableW - barW) / 2;
      const by = dockY - barH - 6;
      fillPanel(ctx, bx, by, barW, barH, 'rgba(28, 18, 10, 0.95)', '#d97706', 12);

      const actionBtnW = rl.compact ? 64 : 76;
      let cursorX = bx + barW - 8;
      const addActionBtn = (
        id: string,
        label: string,
        sublabel: string | undefined,
        onTap: () => void,
        bgTop?: string,
        bgBot?: string
      ) => {
        cursorX -= actionBtnW;
        drawButton(ctx, hits, {
          id,
          x: cursorX,
          y: by + 5,
          w: actionBtnW,
          h: barH - 10,
          label,
          sublabel,
          fontSize: rl.compact ? 10 : 12,
          bgTop,
          bgBot,
          onTap,
        });
        cursorX -= 5;
      };

      addActionBtn('sel_move', '移动', undefined, () => actions.onStartMoveBuilding(sel.id));

      if (isUpgrading) {
        addActionBtn('sel_gem', '立即完成', '宝石加速', () => actions.onFinishWithGems(sel.id), '#059669', '#064e3b');
      } else if (nextLv) {
        addActionBtn(
          'sel_upgrade',
          '升级',
          `${nextLv.cost}${nextLv.costType === 'gold' ? '金' : nextLv.costType === 'elixir' ? '水' : nextLv.costType === 'dark_elixir' ? '黑油' : '钻'}`,
          () => actions.onUpgradeBuilding(sel.id),
          '#d97706',
          '#92400e'
        );
      }

      if (
        (sel.type === 'gold_mine' || sel.type === 'elixir_collector' || sel.type === 'dark_elixir_drill') &&
        (sel.storedResource ?? 0) >= 1 &&
        !isUpgrading
      ) {
        addActionBtn(
          'sel_collect',
          '收集',
          `${Math.floor(sel.storedResource ?? 0)}`,
          () => actions.onCollectBuilding(sel.id),
          '#047857',
          '#064e3b'
        );
      }

      if (sel.type === 'clan_castle') {
        addActionBtn('sel_clan', '援军', '管理联盟', () => actions.onOpenModal('clan_castle'), '#0284c7', '#075985');
      } else if (sel.type === 'barracks' || sel.type === 'dark_barracks' || sel.type === 'spell_factory' || sel.type === 'army_camp') {
        addActionBtn('sel_bar', '练兵', '训练配置', () => actions.onOpenModal('barracks'), '#b45309', '#78350f');
      } else if (sel.type === 'laboratory') {
        addActionBtn('sel_lab', '科研', '升级兵种', () => actions.onOpenModal('laboratory'), '#0284c7', '#075985');
      } else if (sel.type === 'barbarian_king_altar') {
        addActionBtn('sel_king', '蛮王', '祭坛管理', () => {
          actions.onSetHeroTab('barbarian_king');
          actions.onOpenModal('hero_altar');
        }, '#d97706', '#78350f');
      } else if (sel.type === 'archer_queen_altar') {
        addActionBtn('sel_queen', '女皇', '祭坛管理', () => {
          actions.onSetHeroTab('archer_queen');
          actions.onOpenModal('hero_altar');
        }, '#9333ea', '#581c87');
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde68a';
      ctx.font = `bold ${rl.compact ? 12 : 13}px sans-serif`;
      drawTruncatedLine(ctx, `${def.name} Lv.${sel.level}`, bx + 12, by + barH / 2, Math.max(40, cursorX - bx - 16));
    }
  }
}

function renderModalShell(
  ctx: CanvasRenderingContext2D,
  m: UILayoutMetrics,
  title: string,
  subtitle: string,
  onClose: () => void,
  hits: HitRegion[]
): { x: number; y: number; w: number; h: number; bodyY: number } {
  const rl = getResponsiveLayout(m);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(0, 0, m.width, m.height);
  hits.push({ id: 'modal_backdrop', x: 0, y: 0, w: m.width, h: m.height, onTap: onClose });

  const w = Math.min(rl.isTall ? 680 : 640, rl.usableW - 4);
  const h = Math.min(rl.isTall ? 400 : 344, rl.usableH - 4);
  const x = rl.left + (rl.usableW - w) / 2;
  const y = rl.top + (rl.usableH - h) / 2;
  const headerH = h < 310 ? 44 : 48;

  fillPanel(ctx, x, y, w, h, '#2a1c11', '#8b5e34', 16, 3);
  hits.push({ id: 'modal_body_guard', x, y, w, h, onTap: () => {} });

  fillPanel(ctx, x + 2, y + 2, w - 4, headerH, '#1c120a', '#6e4723', 14, 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = `bold ${h < 310 ? 14 : 16}px sans-serif`;
  drawTruncatedLine(ctx, title, x + 16, y + (h < 310 ? 16 : 19), w - 72);
  ctx.fillStyle = 'rgba(252, 211, 77, 0.8)';
  ctx.font = '11px sans-serif';
  drawTruncatedLine(ctx, subtitle, x + 16, y + (h < 310 ? 33 : 37), w - 72);

  drawButton(ctx, hits, {
    id: 'modal_close',
    x: x + w - 44,
    y: y + Math.round((headerH - 30) / 2) + 2,
    w: 32,
    h: 30,
    label: '✕',
    bgTop: '#b91c1c',
    bgBot: '#7f1d1d',
    border: '#fca5a5',
    onTap: onClose,
  });

  return { x, y, w, h, bodyY: y + headerH + 8 };
}

function drawPaginationFooter(
  ctx: CanvasRenderingContext2D,
  hits: HitRegion[],
  box: { x: number; y: number; w: number; h: number },
  idPrefix: string,
  page: number,
  totalPages: number,
  onSetPage: (p: number) => void
): void {
  if (totalPages <= 1) return;
  const py = box.y + box.h - 32;
  drawButton(ctx, hits, {
    id: `${idPrefix}_prev`,
    x: box.x + 14,
    y: py,
    w: 76,
    h: 24,
    label: '◀ 上一页',
    disabled: page <= 0,
    fontSize: 10,
    onTap: () => onSetPage(Math.max(0, page - 1)),
  });
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`第 ${page + 1}/${totalPages} 页`, box.x + box.w / 2, py + 12);
  drawButton(ctx, hits, {
    id: `${idPrefix}_next`,
    x: box.x + box.w - 90,
    y: py,
    w: 76,
    h: 24,
    label: '下一页 ▶',
    disabled: page >= totalPages - 1,
    fontSize: 10,
    onTap: () => onSetPage(Math.min(totalPages - 1, page + 1)),
  });
}

function drawTruncatedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
): void {
  if (maxWidth <= 8) return;
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  ctx.fillText(`${clipped}…`, x, y);
}

function drawWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): void {
  const lines: string[] = [];
  let current = '';
  for (const ch of text) {
    const candidate = current + ch;
    if (ctx.measureText(candidate).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines) break;
    } else {
      current = candidate;
    }
  }
  if (lines.length < maxLines && current.length > 0) {
    lines.push(current);
  } else if (lines.length === maxLines && current.length > 0) {
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = `${last}…`;
  }
  lines.forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight);
  });
}

function renderActiveModal(
  ctx: CanvasRenderingContext2D,
  m: UILayoutMetrics,
  state: WechatUIState,
  actions: WechatUIActions,
  hits: HitRegion[]
): void {
  const v = state.village;

  if (state.modal === 'clan_castle') {
    const caps = getResourceCaps(v);
    const used = getUsedClanSpace(v.clanReinforcements);
    const cooldown = getClanRequestCooldownState(v, state.nowMs);
    const alliance = getAllianceByName(v.clanName);
    const box = renderModalShell(
      ctx,
      m,
      '部落城堡 · 模拟联盟',
      caps.hasClanCastle
        ? `所属联盟：${alliance.name} · 援军容量 ${used}/${caps.maxClanSpace}`
        : '尚未建成部落城堡，请先前往商店建造',
      actions.onCloseModal,
      hits
    );

    if (!caps.hasClanCastle) {
      drawButton(ctx, hits, {
        id: 'cc_goto_shop',
        x: box.x + box.w / 2 - 80,
        y: box.bodyY + 80,
        w: 160,
        h: 44,
        label: '前往商店建造',
        bgTop: '#f59e0b',
        bgBot: '#b45309',
        textColor: '#1c120a',
        onTap: () => {
          actions.onSetShopCategory('army');
          actions.onOpenModal('shop');
        },
      });
      return;
    }

    const availH = box.y + box.h - box.bodyY - 8;
    const alW = Math.floor((box.w - 28 - (SIMULATED_ALLIANCES.length - 1) * 6) / SIMULATED_ALLIANCES.length);
    const alH = Math.min(36, Math.max(28, Math.floor(availH * 0.16)));
    SIMULATED_ALLIANCES.forEach((al, idx) => {
      const selected = al.name === alliance.name;
      drawButton(ctx, hits, {
        id: `cc_al_${al.id}`,
        x: box.x + 14 + idx * (alW + 6),
        y: box.bodyY + 2,
        w: alW,
        h: alH,
        label: al.name,
        sublabel: selected ? '已加入' : '点击切换',
        fontSize: 11,
        bgTop: selected ? '#0369a1' : '#3a2717',
        bgBot: selected ? '#0c4a6e' : '#1c120a',
        border: selected ? '#38bdf8' : '#6e4723',
        onTap: () => actions.onJoinAlliance(al.name),
      });
    });

    const stripY = box.bodyY + alH + 8;
    const stripH = Math.min(74, Math.max(58, availH - alH - 96));
    fillPanel(ctx, box.x + 14, stripY, box.w - 28, stripH, '#1c120a', '#6e4723', 10, 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 11px sans-serif';
    drawTruncatedLine(
      ctx,
      `当前驻扎援军 (${used}/${caps.maxClanSpace} 人口 · 参战 +15% 战力)`,
      box.x + 24,
      stripY + 7,
      box.w - 48
    );

    const stationed = TROOP_ORDER.filter((t) => (v.clanReinforcements?.[t] ?? 0) > 0);
    if (stationed.length === 0) {
      ctx.fillStyle = 'rgba(254, 243, 199, 0.55)';
      ctx.font = '11px sans-serif';
      drawTruncatedLine(
        ctx,
        '暂无援军，选择下方兵种偏好并点击请求联盟增援',
        box.x + 24,
        stripY + Math.round(stripH * 0.48),
        box.w - 48
      );
    } else {
      const unitBtnW = Math.min(110, Math.floor((box.w - 56) / Math.max(1, stationed.length)) - 6);
      stationed.forEach((t, idx) => {
        const count = v.clanReinforcements?.[t] ?? 0;
        const cx = box.x + 22 + idx * (unitBtnW + 6);
        if (cx + unitBtnW <= box.x + box.w - 18) {
          drawButton(ctx, hits, {
            id: `cc_dismiss_${t}`,
            x: cx,
            y: stripY + 24,
            w: unitBtnW,
            h: Math.max(28, stripH - 30),
            label: `${TROOP_CATALOG[t].name} ×${count}`,
            sublabel: '点击遣散1名',
            fontSize: 10,
            bgTop: '#1e3a5f',
            bgBot: '#13253d',
            border: '#38bdf8',
            onTap: () => actions.onDismissReinforcement(t),
          });
        }
      });
    }

    const prefs: Array<{ id: ReinforcementPreference; label: string }> = [
      { id: 'balanced', label: '均衡援军' },
      { id: 'tank', label: '前排坦克' },
      { id: 'ranged', label: '空中/远程' },
    ];
    const prefY = stripY + stripH + 8;
    const prefW = Math.floor((box.w - 40) / 3);
    const prefH = Math.min(34, Math.max(26, availH - alH - stripH - 58));
    prefs.forEach((p, idx) => {
      const active = state.clanPreference === p.id;
      drawButton(ctx, hits, {
        id: `cc_pref_${p.id}`,
        x: box.x + 14 + idx * (prefW + 6),
        y: prefY,
        w: prefW,
        h: prefH,
        label: p.label,
        fontSize: 11,
        bgTop: active ? '#d97706' : '#3a2717',
        bgBot: active ? '#92400e' : '#1c120a',
        border: active ? '#fde68a' : '#5c3a1d',
        onTap: () => actions.onSetClanPreference(p.id),
      });
    });

    const footY = prefY + prefH + 8;
    const isFull = used >= caps.maxClanSpace;
    const timerStr = cooldown.active
      ? `下一次请求剩余时间：00:${String(cooldown.remainingSec).padStart(2, '0')} (${cooldown.remainingSec}s)`
      : '增援冷却状态：已就绪 · 可立即请求';
    const reqBtnW = Math.min(156, Math.max(120, Math.floor(box.w * 0.28)));
    const barW = box.w - reqBtnW - 42;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = cooldown.active ? '#7dd3fc' : '#6ee7b7';
    ctx.font = 'bold 11px sans-serif';
    drawTruncatedLine(ctx, timerStr, box.x + 14, footY, barW);

    fillPanel(ctx, box.x + 14, footY + 18, barW, 14, '#1c120a', '#5c3a1d', 7, 1);
    const fillW = Math.max(0, (barW - 4) * (cooldown.progressPercent / 100));
    if (fillW > 0) {
      roundRectPath(ctx, box.x + 16, footY + 20, fillW, 10, 5);
      ctx.fillStyle = cooldown.active ? '#38bdf8' : '#34d399';
      ctx.fill();
    }

    drawButton(ctx, hits, {
      id: 'cc_request',
      x: box.x + box.w - reqBtnW - 14,
      y: footY - 2,
      w: reqBtnW,
      h: Math.min(40, box.y + box.h - footY - 4),
      label: isFull
        ? cooldown.active
          ? `已满 (${cooldown.remainingSec}s)`
          : '援军已满'
        : cooldown.active
          ? `冷却中 (${cooldown.remainingSec}s)`
          : '请求联盟增援',
      disabled: isFull || cooldown.active,
      progressRatio: cooldown.active ? cooldown.progressPercent / 100 : undefined,
      bgTop: '#38bdf8',
      bgBot: '#0284c7',
      border: '#bae6fd',
      textColor: '#082f49',
      fontSize: 11,
      onTap: actions.onRequestReinforcements,
    });
    return;
  }

  if (state.modal === 'barracks') {
    const caps = getResourceCaps(v);
    const usedTroops = getUsedTroopSpace(v.army);
    const usedSpells = getUsedSpellSpace(v.spells);
    const box = renderModalShell(
      ctx,
      m,
      '兵营与法术工厂',
      `部队人口 ${usedTroops}/${caps.maxTroopSpace} · 法术容量 ${usedSpells}/${caps.maxSpellSpace}`,
      actions.onCloseModal,
      hits
    );

    const topTabW = Math.min(140, Math.floor((box.w - 40) * 0.31));
    const repeatW = Math.min(136, Math.max(100, box.w - 40 - topTabW * 2));
    drawButton(ctx, hits, {
      id: 'bar_tab_troop',
      x: box.x + 14,
      y: box.bodyY + 2,
      w: topTabW,
      h: 28,
      label: `兵种训练 (${TROOP_ORDER.length})`,
      fontSize: 11,
      bgTop: state.barracksTab === 'troop' ? '#d97706' : '#3a2717',
      bgBot: state.barracksTab === 'troop' ? '#92400e' : '#1c120a',
      border: state.barracksTab === 'troop' ? '#fde68a' : '#5c3a1d',
      onTap: () => actions.onSetBarracksTab('troop'),
    });
    drawButton(ctx, hits, {
      id: 'bar_tab_spell',
      x: box.x + 20 + topTabW,
      y: box.bodyY + 2,
      w: topTabW,
      h: 28,
      label: `法术配制 (${SPELL_ORDER.length})`,
      fontSize: 11,
      bgTop: state.barracksTab === 'spell' ? '#7e22ce' : '#3a2717',
      bgBot: state.barracksTab === 'spell' ? '#581c87' : '#1c120a',
      border: state.barracksTab === 'spell' ? '#e9d5ff' : '#5c3a1d',
      onTap: () => actions.onSetBarracksTab('spell'),
    });
    const canRepeat = hasTrainingQueueEntries(v.lastTrainingQueue);
    drawButton(ctx, hits, {
      id: 'bar_repeat',
      x: box.x + box.w - repeatW - 14,
      y: box.bodyY + 2,
      w: repeatW,
      h: 28,
      label: '⚡ 一键按上局补兵',
      fontSize: 10,
      disabled: !canRepeat,
      bgTop: '#059669',
      bgBot: '#064e3b',
      border: '#6ee7b7',
      onTap: actions.onRepeatTrainingQueue,
    });

    const gridTop = box.bodyY + 34;
    if (state.barracksTab === 'troop') {
      const perPage = 6;
      const totalPages = Math.max(1, Math.ceil(TROOP_ORDER.length / perPage));
      const page = Math.min(state.barracksPage, totalPages - 1);
      const slice = TROOP_ORDER.slice(page * perPage, page * perPage + perPage);
      const cardW = Math.floor((box.w - 42) / 3);
      const gridH = box.y + box.h - 36 - gridTop;
      const rowStep = Math.floor(gridH / 2);
      const cardH = Math.min(98, rowStep - 5);
      const iconSz = cardH < 84 ? 30 : 36;
      const btnH = cardH < 84 ? 22 : 26;

      slice.forEach((t, idx) => {
        const def = TROOP_CATALOG[t];
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx = box.x + 14 + col * (cardW + 7);
        const cy = gridTop + row * rowStep;
        const isDark = def.trainResource === 'dark_elixir';
        const reqDarkLv = def.darkBarracksLevelRequired ?? 1;
        const locked = isDark
          ? caps.maxDarkBarracksLevel < reqDarkLv
          : caps.maxBarracksLevel < def.barracksLevelRequired;
        const count = v.army[t] ?? 0;
        const lv = getTroopLevel(v, t);
        const afford = isDark
          ? (v.darkElixir ?? 0) >= def.trainCostElixir
          : v.elixir >= def.trainCostElixir;

        fillPanel(ctx, cx, cy, cardW, cardH, '#3a2717', isDark ? '#7e22ce' : '#6e4723', 10, 1.5);
        const sp = getTroopSprite(t);
        if (sp) {
          ctx.drawImage(sp.canvas, cx + 8, cy + 7, iconSz, iconSz);
        } else {
          drawVectorUnitBadge(ctx, cx + 8, cy + 7, iconSz, def.color, def.accentColor, def.name);
        }
        const txLeft = cx + 12 + iconSz;
        const txMaxW = cardW - iconSz - 18;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(ctx, `${def.name} Lv.${lv}`, txLeft, cy + 7, txMaxW);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 11px sans-serif';
        drawTruncatedLine(ctx, `库存 ×${count}`, txLeft, cy + (cardH < 84 ? 22 : 24), txMaxW);
        ctx.fillStyle = locked ? '#fca5a5' : isDark ? '#d8b4fe' : '#f5d0fe';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(
          ctx,
          locked
            ? isDark
              ? `需暗黑营 Lv.${reqDarkLv}`
              : `需兵营 Lv.${def.barracksLevelRequired}`
            : `${def.trainCostElixir}${isDark ? '黑油' : '水'} · ${def.housingSpace}口`,
          txLeft,
          cy + (cardH < 84 ? 36 : 39),
          txMaxW
        );

        const btnY = cy + cardH - btnH - 6;
        drawButton(ctx, hits, {
          id: `bar_train_${t}`,
          x: cx + 8,
          y: btnY,
          w: cardW - 46,
          h: btnH,
          label: locked ? '未解锁' : '+1 训练',
          fontSize: 11,
          disabled: locked || !afford || usedTroops + def.housingSpace > caps.maxTroopSpace,
          bgTop: isDark ? '#6d28d9' : '#9333ea',
          bgBot: isDark ? '#4c1d95' : '#6b21a8',
          border: '#e9d5ff',
          onTap: () => actions.onTrainTroop(t),
        });
        drawButton(ctx, hits, {
          id: `bar_dismiss_${t}`,
          x: cx + cardW - 34,
          y: btnY,
          w: 26,
          h: btnH,
          label: '-1',
          fontSize: 10,
          disabled: count <= 0,
          bgTop: '#991b1b',
          bgBot: '#7f1d1d',
          onTap: () => actions.onDismissTroop(t),
        });
      });

      drawPaginationFooter(ctx, hits, box, 'bar_tr_pg', page, totalPages, actions.onSetBarracksPage);
    } else {
      const cols = 3;
      const cardW = Math.floor((box.w - 42) / cols);
      const gridH = box.y + box.h - 10 - gridTop;
      const rowStep = Math.floor(gridH / 2);
      const cardH = Math.min(104, rowStep - 6);
      const btnH = cardH < 84 ? 22 : 26;
      SPELL_ORDER.forEach((s, idx) => {
        const def = SPELL_CATALOG[s];
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const sx = box.x + 14 + col * (cardW + 7);
        const sy = gridTop + row * rowStep;
        const count = v.spells[s] ?? 0;
        const lv = getSpellLevel(v, s);
        const reqFactoryLv = def.spellFactoryLevelRequired ?? 1;
        const locked = !caps.hasSpellFactory || caps.maxSpellFactoryLevel < reqFactoryLv;

        fillPanel(ctx, sx, sy, cardW, cardH, '#1c120a', '#6e4723', 10, 1.5);
        drawVectorUnitBadge(ctx, sx + 8, sy + 7, 32, def.color, '#2e1065', def.name);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(ctx, `${def.name} Lv.${lv} ×${count}`, sx + 46, sy + 8, cardW - 54);
        ctx.fillStyle = '#d8b4fe';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(
          ctx,
          locked ? `需法术厂 Lv.${reqFactoryLv}` : `${def.brewCostElixir}水 · ${def.housingSpace}格`,
          sx + 46,
          sy + 24,
          cardW - 54
        );
        ctx.fillStyle = 'rgba(254, 243, 199, 0.65)';
        drawTruncatedLine(ctx, def.role, sx + 46, sy + 39, cardW - 54);

        const btnY = sy + cardH - btnH - 6;
        drawButton(ctx, hits, {
          id: `bar_brew_${s}`,
          x: sx + 8,
          y: btnY,
          w: cardW - 46,
          h: btnH,
          label: locked ? '未解锁' : '+1 配制',
          fontSize: 11,
          disabled: locked || v.elixir < def.brewCostElixir || usedSpells + def.housingSpace > caps.maxSpellSpace,
          bgTop: '#7e22ce',
          bgBot: '#581c87',
          onTap: () => actions.onBrewSpell(s),
        });
        drawButton(ctx, hits, {
          id: `bar_unbrew_${s}`,
          x: sx + cardW - 34,
          y: btnY,
          w: 26,
          h: btnH,
          label: '-1',
          fontSize: 10,
          disabled: count <= 0,
          bgTop: '#991b1b',
          bgBot: '#7f1d1d',
          onTap: () => actions.onDismissSpell(s),
        });
      });
    }
    return;
  }

  if (state.modal === 'laboratory') {
    const caps = getResourceCaps(v);
    const box = renderModalShell(
      ctx,
      m,
      '科研实验室',
      caps.hasLaboratory
        ? `实验室 Lv.${caps.laboratoryLevel} · 消耗圣水/暗黑重油永久提升兵种与法术`
        : '尚未建造实验室（需大本营 Lv.3，在商店建造）',
      actions.onCloseModal,
      hits
    );

    if (!caps.hasLaboratory) {
      drawButton(ctx, hits, {
        id: 'lab_goto_shop',
        x: box.x + box.w / 2 - 80,
        y: box.bodyY + 84,
        w: 160,
        h: 44,
        label: '前往商店建造',
        bgTop: '#0284c7',
        bgBot: '#075985',
        onTap: () => {
          actions.onSetShopCategory('army');
          actions.onOpenModal('shop');
        },
      });
      return;
    }

    const labTabW = Math.min(140, Math.floor((box.w - 36) / 2));
    drawButton(ctx, hits, {
      id: 'lab_tab_troop',
      x: box.x + 14,
      y: box.bodyY + 2,
      w: labTabW,
      h: 28,
      label: `兵种研究 (${TROOP_ORDER.length})`,
      fontSize: 11,
      bgTop: state.labTab === 'troop' ? '#0284c7' : '#3a2717',
      bgBot: state.labTab === 'troop' ? '#075985' : '#1c120a',
      border: state.labTab === 'troop' ? '#7dd3fc' : '#5c3a1d',
      onTap: () => actions.onSetLabTab('troop'),
    });
    drawButton(ctx, hits, {
      id: 'lab_tab_spell',
      x: box.x + 20 + labTabW,
      y: box.bodyY + 2,
      w: labTabW,
      h: 28,
      label: `法术研究 (${SPELL_ORDER.length})`,
      fontSize: 11,
      bgTop: state.labTab === 'spell' ? '#7e22ce' : '#3a2717',
      bgBot: state.labTab === 'spell' ? '#581c87' : '#1c120a',
      border: state.labTab === 'spell' ? '#e9d5ff' : '#5c3a1d',
      onTap: () => actions.onSetLabTab('spell'),
    });

    const gridTop = box.bodyY + 34;
    if (state.labTab === 'troop') {
      const perPage = 6;
      const totalPages = Math.max(1, Math.ceil(TROOP_ORDER.length / perPage));
      const page = Math.min(state.labPage, totalPages - 1);
      const slice = TROOP_ORDER.slice(page * perPage, page * perPage + perPage);
      const cardW = Math.floor((box.w - 42) / 3);
      const gridH = box.y + box.h - 36 - gridTop;
      const rowStep = Math.floor(gridH / 2);
      const cardH = Math.min(98, rowStep - 5);
      const iconSz = cardH < 84 ? 28 : 34;
      const btnH = cardH < 84 ? 22 : 26;

      const recTroop = getRecommendedTroopUpgrade(v);

      slice.forEach((t, idx) => {
        const info = getTroopUpgradeInfo(v, t);
        const def = TROOP_CATALOG[t];
        const isRec = recTroop === t;
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx = box.x + 14 + col * (cardW + 7);
        const cy = gridTop + row * rowStep;
        const isDark = info.costType === 'dark_elixir';

        fillPanel(ctx, cx, cy, cardW, cardH, '#3a2717', isRec ? '#38bdf8' : info.canUpgrade ? '#38bdf8' : '#6e4723', 10, isRec ? 2.2 : 1.5);
        if (isRec) {
          ctx.fillStyle = '#38bdf8';
          ctx.font = 'bold 9px sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText('★推荐', cx + cardW - 6, cy + 8);
          ctx.textAlign = 'left';
        }
        const sp = getTroopSprite(t);
        if (sp) ctx.drawImage(sp.canvas, cx + 8, cy + 7, iconSz, iconSz);
        else drawVectorUnitBadge(ctx, cx + 8, cy + 7, iconSz, def.color, def.accentColor, def.name);

        const txLeft = cx + 12 + iconSz;
        const txMaxW = cardW - iconSz - 18;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(ctx, `${def.name} Lv.${info.currentLevel}`, txLeft, cy + 7, txMaxW);
        ctx.fillStyle = '#a7f3d0';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(ctx, `HP:${info.currentStats.hp} DPS:${info.currentStats.dps}`, txLeft, cy + (cardH < 84 ? 22 : 24), txMaxW);
        ctx.fillStyle = info.isMaxLevel ? '#fcd34d' : isDark ? '#d8b4fe' : '#f5d0fe';
        drawTruncatedLine(
          ctx,
          info.isMaxLevel
            ? '已满级'
            : `${info.elixirCost}${isDark ? '黑油' : '水'} · 需TH${info.requiredTownHall}`,
          txLeft,
          cy + (cardH < 84 ? 36 : 39),
          txMaxW
        );

        drawButton(ctx, hits, {
          id: `lab_upg_tr_${t}`,
          x: cx + 10,
          y: cy + cardH - btnH - 6,
          w: cardW - 20,
          h: btnH,
          label: info.isMaxLevel
            ? '已满级'
            : !info.unlocked
              ? '兵种未解锁'
              : `升级 Lv.${info.nextLevel}`,
          fontSize: 11,
          disabled: !info.canUpgrade,
          bgTop: '#0284c7',
          bgBot: '#075985',
          border: '#7dd3fc',
          onTap: () => actions.onUpgradeTroop(t),
        });
      });

      drawPaginationFooter(ctx, hits, box, 'lab_tr_pg', page, totalPages, actions.onSetLabPage);
    } else {
      const cardW = Math.floor((box.w - 42) / 3);
      const gridH = box.y + box.h - 10 - gridTop;
      const rowStep = Math.floor(gridH / 2);
      const cardH = Math.min(104, rowStep - 6);
      const btnH = cardH < 84 ? 22 : 26;
      SPELL_ORDER.forEach((s, idx) => {
        const info = getSpellUpgradeInfo(v, s);
        const def = SPELL_CATALOG[s];
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx = box.x + 14 + col * (cardW + 7);
        const cy = gridTop + row * rowStep;

        fillPanel(ctx, cx, cy, cardW, cardH, '#1c120a', info.canUpgrade ? '#c084fc' : '#6e4723', 10, 1.5);
        drawVectorUnitBadge(ctx, cx + 8, cy + 7, 32, def.color, '#2e1065', def.name);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(ctx, `${def.name} Lv.${info.currentLevel}`, cx + 46, cy + 7, cardW - 54);
        ctx.fillStyle = '#d8b4fe';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(ctx, def.role, cx + 46, cy + 23, cardW - 54);
        ctx.fillStyle = '#fde68a';
        drawTruncatedLine(
          ctx,
          info.isMaxLevel
            ? '已满级'
            : `${info.elixirCost}水 · 需法术厂Lv.${info.requiredSpellFactory}`,
          cx + 46,
          cy + 38,
          cardW - 54
        );

        drawButton(ctx, hits, {
          id: `lab_upg_sp_${s}`,
          x: cx + 10,
          y: cy + cardH - btnH - 6,
          w: cardW - 20,
          h: btnH,
          label: info.isMaxLevel ? '已满级' : `升级 Lv.${info.nextLevel}`,
          fontSize: 11,
          disabled: !info.canUpgrade,
          bgTop: '#9333ea',
          bgBot: '#6b21a8',
          border: '#e9d5ff',
          onTap: () => actions.onUpgradeSpell(s),
        });
      });
    }
    return;
  }

  if (state.modal === 'hero_altar') {
    const isKing = state.heroTab === 'barbarian_king';
    const kingStatus = getHeroKingVillageStatus(v, state.nowMs);
    const queenStatus = getHeroQueenVillageStatus(v, state.nowMs);
    const activeStatus = isKing ? kingStatus : queenStatus;
    const stats = isKing
      ? getHeroKingStats(kingStatus.level)
      : getHeroQueenStats(queenStatus.level);

    const box = renderModalShell(
      ctx,
      m,
      '英雄祭坛管理',
      '英雄出战不占兵营人口 · 4本解锁蛮王 · 5本解锁女皇',
      actions.onCloseModal,
      hits
    );

    const tabW = Math.floor((box.w - 36) / 2);
    drawButton(ctx, hits, {
      id: 'hero_tab_king',
      x: box.x + 14,
      y: box.bodyY + 2,
      w: tabW,
      h: 32,
      label: `👑 野蛮人之王 ${kingStatus.hasAltar ? `Lv.${kingStatus.level}` : '(未建造)'}`,
      bgTop: isKing ? '#d97706' : '#3a2717',
      bgBot: isKing ? '#92400e' : '#1c120a',
      border: isKing ? '#fde68a' : '#5c3a1d',
      onTap: () => actions.onSetHeroTab('barbarian_king'),
    });
    drawButton(ctx, hits, {
      id: 'hero_tab_queen',
      x: box.x + 22 + tabW,
      y: box.bodyY + 2,
      w: tabW,
      h: 32,
      label: `🏹 弓箭女皇 ${queenStatus.hasAltar ? `Lv.${queenStatus.level}` : '(未建造)'}`,
      bgTop: !isKing ? '#9333ea' : '#3a2717',
      bgBot: !isKing ? '#581c87' : '#1c120a',
      border: !isKing ? '#f0abfc' : '#5c3a1d',
      onTap: () => actions.onSetHeroTab('archer_queen'),
    });

    if (!activeStatus.hasAltar) {
      fillPanel(ctx, box.x + 14, box.bodyY + 48, box.w - 28, 130, '#1c120a', '#6e4723', 12, 1.5);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(
        isKing ? '尚未建造野蛮人之王祭坛（大本营 Lv.4 解锁）' : '尚未建造弓箭女皇祭坛（大本营 Lv.5 解锁）',
        box.x + box.w / 2,
        box.bodyY + 95
      );
      drawButton(ctx, hits, {
        id: 'hero_goto_shop',
        x: box.x + box.w / 2 - 90,
        y: box.bodyY + 125,
        w: 180,
        h: 40,
        label: '前往商店建造祭坛',
        bgTop: '#f59e0b',
        bgBot: '#b45309',
        textColor: '#1c120a',
        onTap: () => {
          actions.onSetShopCategory('army');
          actions.onOpenModal('shop');
        },
      });
      return;
    }

    const cardY = box.bodyY + 42;
    const cardH = Math.max(146, box.y + box.h - cardY - 12);
    fillPanel(ctx, box.x + 14, cardY, box.w - 28, cardH, '#1c120a', isKing ? '#d97706' : '#a855f7', 12, 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isKing ? '#fde68a' : '#f0abfc';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(
      `${isKing ? '野蛮人之王' : '弓箭女皇'} Lv.${activeStatus.level}`,
      box.x + 26,
      cardY + 12
    );
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '11px sans-serif';
    drawTruncatedLine(
      ctx,
      `生命值 ${stats.hp} · 每秒伤害 ${stats.dps} · 射程 ${stats.range} 格`,
      box.x + 26,
      cardY + 36,
      box.w - 52
    );
    ctx.fillStyle = '#fcd34d';
    drawWrappedLines(
      ctx,
      isKing
        ? `技能「钢铁之拳 Lv.${stats.abilityLevel}」：回血 +${stats.abilityHealHp}、狂暴 ${stats.abilityDamageBoost.toFixed(1)}x、召唤 ${stats.abilitySummonCount} 蛮子`
        : `技能「皇家披风 Lv.${stats.abilityLevel}」：隐身 ${getHeroQueenStats(queenStatus.level).abilityCloakDurationSec.toFixed(1)}s、回血 +${stats.abilityHealHp}、召唤 ${stats.abilitySummonCount} 弓箭手`,
      box.x + 26,
      cardY + 56,
      box.w - 52,
      14,
      2
    );
    ctx.fillStyle = activeStatus.isRecovering ? '#fca5a5' : activeStatus.isSleeping ? '#93c5fd' : '#6ee7b7';
    ctx.font = 'bold 12px sans-serif';
    drawTruncatedLine(
      ctx,
      activeStatus.isRecovering
        ? `当前状态：受伤恢复中（剩余 ${activeStatus.remainingRecoverySec}s · 体力 ${activeStatus.hpPercent}%）`
        : activeStatus.isSleeping
          ? '当前状态：休息模式（仅随军出征，不参与村庄防守）'
          : '当前状态：守护村庄 & 随时出征就绪！',
      box.x + 26,
      cardY + Math.max(86, cardH - 58),
      box.w - 52
    );

    const hBtnW = Math.min(190, Math.floor((box.w - 64) / 2));
    const hBtnY = cardY + cardH - 36;
    drawButton(ctx, hits, {
      id: 'hero_toggle_sleep',
      x: box.x + 26,
      y: hBtnY,
      w: hBtnW,
      h: 28,
      label: activeStatus.isSleeping ? '切换为：守护模式' : '切换为：休息模式',
      fontSize: 11,
      bgTop: '#0369a1',
      bgBot: '#0c4a6e',
      onTap: () => actions.onToggleHeroSleep(state.heroTab),
    });

    if (activeStatus.isRecovering) {
      const gemHealCost = Math.max(1, Math.min(15, Math.ceil(activeStatus.remainingRecoverySec / 30)));
      drawButton(ctx, hits, {
        id: 'hero_gem_heal',
        x: box.x + box.w - hBtnW - 26,
        y: hBtnY,
        w: hBtnW,
        h: 28,
        label: `立即唤醒 (${gemHealCost} 宝石)`,
        fontSize: 11,
        bgTop: '#059669',
        bgBot: '#064e3b',
        border: '#6ee7b7',
        onTap: () => actions.onHealHeroWithGems(state.heroTab),
      });
    }
    return;
  }

  if (state.modal === 'shop') {
    const box = renderModalShell(
      ctx,
      m,
      '建筑商店',
      `当前大本营 Lv.${v.townHallLevel} · 选择建筑并在草地上点击建造`,
      actions.onCloseModal,
      hits
    );

    const cats: Array<{ id: BuildingCategory; label: string }> = [
      { id: 'resource', label: '资源设施' },
      { id: 'army', label: '军事建筑' },
      { id: 'defense', label: '防御建筑' },
      { id: 'trap', label: '隐形陷阱' },
      { id: 'decoration', label: '村庄装饰' },
    ];
    const tabW = Math.floor((box.w - 52) / cats.length);
    cats.forEach((c, idx) => {
      const active = state.shopCategory === c.id;
      drawButton(ctx, hits, {
        id: `shop_cat_${c.id}`,
        x: box.x + 14 + idx * (tabW + 6),
        y: box.bodyY + 2,
        w: tabW,
        h: 30,
        label: c.label,
        fontSize: 11,
        bgTop: active ? '#d97706' : '#3a2717',
        bgBot: active ? '#92400e' : '#1c120a',
        border: active ? '#fde68a' : '#5c3a1d',
        onTap: () => actions.onSetShopCategory(c.id),
      });
    });

    const items = (Object.keys(BUILDING_CATALOG) as BuildingType[]).filter(
      (t) => t !== 'town_hall' && BUILDING_CATALOG[t].category === state.shopCategory
    );
    const perPage = 6;
    const totalPages = Math.max(1, Math.ceil(items.length / perPage));
    const page = Math.min(state.shopPage, totalPages - 1);
    const visibleItems = items.slice(page * perPage, page * perPage + perPage);

    const cols = 3;
    const cardW = Math.floor((box.w - 42) / cols);
    const gridTop = box.bodyY + 36;
    const gridH = box.y + box.h - 36 - gridTop;
    const rowStep = Math.floor(gridH / 2);
    const cardH = Math.min(98, rowStep - 5);
    const iconSz = cardH < 84 ? 32 : 40;
    const btnH = cardH < 84 ? 22 : 26;
    visibleItems.forEach((t, idx) => {
      const def = BUILDING_CATALOG[t];
      const lv1 = def.levels[0];
      const curCount = getBuildingCountByType(v, t);
      const maxCount = def.maxCountByTH[v.townHallLevel] ?? 0;
      const limitReached = curCount >= maxCount;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = box.x + 14 + col * (cardW + 7);
      const cy = gridTop + row * rowStep;

      fillPanel(ctx, cx, cy, cardW, cardH, '#3a2717', '#6e4723', 10, 1.5);
      const sp = getBuildingSprite(t);
      if (sp) {
        ctx.drawImage(sp.canvas, cx + 8, cy + 7, iconSz, iconSz);
      } else {
        drawVectorUnitBadge(ctx, cx + 8, cy + 7, iconSz, '#f59e0b', '#1c120a', def.name);
      }
      const txLeft = cx + 12 + iconSz;
      const txMaxW = cardW - iconSz - 18;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 12px sans-serif';
      drawTruncatedLine(ctx, def.name, txLeft, cy + 7, txMaxW);
      ctx.fillStyle = '#fcd34d';
      ctx.font = '10px sans-serif';
      drawTruncatedLine(ctx, `数量 ${curCount}/${maxCount}`, txLeft, cy + (cardH < 84 ? 22 : 24), txMaxW);
      ctx.fillStyle = '#e5e7eb';
      drawTruncatedLine(
        ctx,
        `${lv1.cost}${lv1.costType === 'gold' ? '金' : lv1.costType === 'elixir' ? '水' : lv1.costType === 'dark_elixir' ? '黑油' : '钻'}`,
        txLeft,
        cy + (cardH < 84 ? 35 : 39),
        txMaxW
      );

      const batchPreview = getBatchUpgradePreviewByType(v, t);
      const canBatchUpgrade = batchPreview.upgradeableCount > 0;
      const btnGap = 5;
      const halfBtnW = Math.floor((cardW - 20 - btnGap) / 2);

      drawButton(ctx, hits, {
        id: `shop_buy_${t}`,
        x: cx + 10,
        y: cy + cardH - btnH - 6,
        w: halfBtnW,
        h: btnH,
        label: limitReached ? (maxCount === 0 ? `需${lv1.thRequired}本` : '已满') : '建造',
        fontSize: 10,
        disabled: limitReached,
        bgTop: '#10b981',
        bgBot: '#047857',
        textColor: '#ecfdf5',
        onTap: () => actions.onSelectShopBuilding(t),
      });

      drawButton(ctx, hits, {
        id: `shop_batch_up_${t}`,
        x: cx + 10 + halfBtnW + btnGap,
        y: cy + cardH - btnH - 6,
        w: halfBtnW,
        h: btnH,
        label: canBatchUpgrade ? `一键升级(${batchPreview.upgradeableCount})` : '一键升级',
        fontSize: 10,
        disabled: !canBatchUpgrade,
        bgTop: '#f59e0b',
        bgBot: '#b45309',
        textColor: '#1c120a',
        onTap: () => actions.onBatchUpgradeBuilding?.(t),
      });
    });

    drawPaginationFooter(ctx, hits, box, 'shop_pg', page, totalPages, actions.onSetShopPage);
    return;
  }

  if (state.modal === 'missions') {
    const synced = ensureDailyMissions(v);
    const dm = synced.dailyMissions!;
    const box = renderModalShell(
      ctx,
      m,
      '每日任务',
      `日期 ${dm.dateKey} · 完成每日目标领取资源与宝石`,
      actions.onCloseModal,
      hits
    );

    const availH = box.y + box.h - box.bodyY - 12;
    const rowStep = Math.floor(availH / Math.max(1, dm.missions.length));
    const cardH = Math.min(76, rowStep - 6);
    const btnW = Math.min(108, Math.floor(box.w * 0.22));
    dm.missions.forEach((ms, idx) => {
      const ry = box.bodyY + 4 + idx * rowStep;
      fillPanel(ctx, box.x + 14, ry, box.w - 28, cardH, '#3a2717', '#6e4723', 10, 1.5);
      const barW = box.w - btnW - 72;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 12px sans-serif';
      drawTruncatedLine(ctx, ms.title, box.x + 24, ry + 8, barW);
      ctx.fillStyle = 'rgba(254, 243, 199, 0.78)';
      ctx.font = '10px sans-serif';
      drawTruncatedLine(
        ctx,
        `${ms.description} (${Math.min(ms.progress, ms.target)}/${ms.target})`,
        box.x + 24,
        ry + Math.round(cardH * 0.38),
        barW
      );

      const barY = ry + cardH - 17;
      fillPanel(ctx, box.x + 24, barY, barW, 10, '#1c120a', '#5c3a1d', 5, 1);
      const pct = Math.min(1, ms.progress / Math.max(1, ms.target));
      if (pct > 0) {
        roundRectPath(ctx, box.x + 25, barY + 1, Math.max(4, (barW - 2) * pct), 8, 4);
        ctx.fillStyle = ms.progress >= ms.target ? '#34d399' : '#f59e0b';
        ctx.fill();
      }

      const ready = ms.progress >= ms.target && !ms.claimed;
      const btnH = Math.min(40, cardH - 16);
      drawButton(ctx, hits, {
        id: `mission_claim_${ms.id}`,
        x: box.x + box.w - btnW - 24,
        y: ry + Math.round((cardH - btnH) / 2),
        w: btnW,
        h: btnH,
        label: ms.claimed ? '已领取' : ready ? '领取奖励' : '进行中',
        sublabel: `+${ms.rewardAmount}${ms.rewardType === 'gold' ? '金' : ms.rewardType === 'elixir' ? '水' : '钻'}`,
        fontSize: 11,
        disabled: !ready,
        bgTop: '#10b981',
        bgBot: '#047857',
        textColor: '#ffffff',
        onTap: () => actions.onClaimMission(ms.id),
      });
    });
    return;
  }

  if (state.modal === 'attack') {
    const troopSpace = getUsedTroopSpace(v.army);
    const hasArmy = troopSpace > 0;
    const box = renderModalShell(
      ctx,
      m,
      '发起进攻 · 战役模式',
      `当前出征部队：${troopSpace} 人口${hasArmy ? '' : '（单人/联机需至少训练 1 名士兵）'}`,
      actions.onCloseModal,
      hits
    );

    const tabs: Array<{ id: WechatAttackTab; label: string }> = [
      { id: 'campaign', label: '哥布林战役' },
      { id: 'multiplayer', label: '联机掠夺' },
      { id: 'trial', label: '天启试炼' },
      { id: 'friendly', label: '友谊战演练' },
      { id: 'night_raid', label: '夜袭防守' },
    ];
    const tabW = Math.floor((box.w - 52) / tabs.length);
    tabs.forEach((t, idx) => {
      const active = state.attackTab === t.id;
      drawButton(ctx, hits, {
        id: `atk_tab_${t.id}`,
        x: box.x + 14 + idx * (tabW + 6),
        y: box.bodyY + 2,
        w: tabW,
        h: 32,
        label: t.label,
        fontSize: 11,
        bgTop: active
          ? t.id === 'night_raid'
            ? '#4f46e5'
            : t.id === 'trial'
              ? '#ea580c'
              : '#dc2626'
          : '#1c120a',
        bgBot: active
          ? t.id === 'night_raid'
            ? '#312e81'
            : t.id === 'trial'
              ? '#9a3412'
              : '#991b1b'
          : '#1c120a',
        border: active ? '#fca5a5' : '#5c3a1d',
        onTap: () => actions.onSetAttackTab(t.id),
      });
    });

    const atkListTop = box.bodyY + 38;
    const atkListH = box.y + box.h - 36 - atkListTop;

    if (state.attackTab === 'campaign') {
      const perPage = 3;
      const totalPages = Math.max(1, Math.ceil(CAMPAIGN_STAGES.length / perPage));
      const page = Math.min(state.campaignPage, totalPages - 1);
      const rowStep = Math.floor(atkListH / perPage);
      const cardH = Math.min(68, rowStep - 5);
      CAMPAIGN_STAGES.slice(page * perPage, page * perPage + perPage).forEach((stage, idx) => {
        const sy = atkListTop + idx * rowStep;
        const stars = v.campaignStars[stage.id] ?? 0;
        fillPanel(ctx, box.x + 14, sy, box.w - 28, cardH, '#3a2717', '#6e4723', 10, 1.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(ctx, `${stage.name} (推荐${stage.recommendedTH}本)`, box.x + 24, sy + 8, box.w - 138);
        ctx.fillStyle = '#fcd34d';
        ctx.font = '11px sans-serif';
        drawTruncatedLine(
          ctx,
          `战利品 ${stage.rewardGold}金 · ${stage.rewardElixir}水 · 历史 ★${stars}/3`,
          box.x + 24,
          sy + Math.max(26, cardH - 22),
          box.w - 138
        );

        const btnH = Math.min(38, cardH - 12);
        drawButton(ctx, hits, {
          id: `atk_stage_${stage.id}`,
          x: box.x + box.w - 110,
          y: sy + Math.round((cardH - btnH) / 2),
          w: 84,
          h: btnH,
          label: '进攻',
          disabled: !hasArmy,
          bgTop: '#ef4444',
          bgBot: '#991b1b',
          border: '#fca5a5',
          onTap: () => actions.onStartCampaign(stage.id),
        });
      });
      drawPaginationFooter(ctx, hits, box, 'atk_cmp_pg', page, totalPages, actions.onSetCampaignPage);
    } else if (state.attackTab === 'trial') {
      const blessW = Math.floor((box.w - 40) / TRIAL_BLESSINGS.length);
      const blessH = Math.min(36, Math.max(28, Math.floor(atkListH * 0.19)));
      TRIAL_BLESSINGS.forEach((bDef, idx) => {
        const selected = state.selectedTrialBlessing === bDef.id;
        drawButton(ctx, hits, {
          id: `atk_bless_${bDef.id}`,
          x: box.x + 14 + idx * (blessW + 6),
          y: atkListTop,
          w: blessW,
          h: blessH,
          label: bDef.name,
          sublabel: bDef.summary,
          fontSize: 10,
          bgTop: selected ? '#d97706' : '#2c1c0f',
          bgBot: selected ? '#92400e' : '#1c120a',
          border: selected ? '#fde68a' : '#6e4723',
          textColor: selected ? '#fef3c7' : '#fcd34d',
          onTap: () => actions.onSelectTrialBlessing(bDef.id),
        });
      });

      const perPage = 2;
      const totalPages = Math.max(1, Math.ceil(TRIAL_STAGES.length / perPage));
      const page = Math.min(state.trialPage, totalPages - 1);
      const trlTop = atkListTop + blessH + 6;
      const trlH = box.y + box.h - 36 - trlTop;
      const rowStep = Math.floor(trlH / perPage);
      const cardH = Math.min(76, rowStep - 5);
      TRIAL_STAGES.slice(page * perPage, page * perPage + perPage).forEach((stage, idx) => {
        const sy = trlTop + idx * rowStep;
        const stars = v.trialStars?.[stage.id] ?? 0;
        const cleared = (v.clearedTrialStages ?? []).includes(stage.id);
        const shardHint = cleared
          ? '重复挑战+4~6徽'
          : `首通+${stage.rewardRelicShards}徽`;
        fillPanel(ctx, box.x + 14, sy, box.w - 28, cardH, '#321c10', cleared ? '#34d399' : '#ea580c', 10, 1.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fed7aa';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(
          ctx,
          `${stage.name} · ${stage.subtitle} (${stage.recommendedTH}本) · ★${stars}/3`,
          box.x + 24,
          sy + 7,
          box.w - 144
        );
        ctx.fillStyle = '#fde68a';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(ctx, stage.modifierSummary, box.x + 24, sy + Math.round(cardH * 0.37), box.w - 144);
        ctx.fillStyle = '#6ee7b7';
        drawTruncatedLine(
          ctx,
          `零战损 · ${shardHint} · ${stage.rewardGold}金/${stage.rewardElixir}水`,
          box.x + 24,
          sy + cardH - 18,
          box.w - 144
        );

        const btnH = Math.min(38, cardH - 14);
        drawButton(ctx, hits, {
          id: `atk_trial_${stage.id}`,
          x: box.x + box.w - 114,
          y: sy + Math.round((cardH - btnH) / 2),
          w: 90,
          h: btnH,
          label: '出征试炼',
          disabled: !hasArmy,
          bgTop: '#ea580c',
          bgBot: '#9a3412',
          border: '#fed7aa',
          onTap: () => actions.onStartTrial(stage, state.selectedTrialBlessing),
        });
      });
      drawPaginationFooter(ctx, hits, box, 'atk_trl_pg', page, totalPages, actions.onSetTrialPage);
    } else if (state.attackTab === 'multiplayer') {
      const snap = state.onlineSnapshot;
      const topY = box.bodyY + 42;
      const availH = box.y + box.h - topY - 12;

      if (!snap || snap.status !== 'signed_in') {
        const authH = Math.min(104, Math.max(88, Math.floor(availH * 0.42)));
        fillPanel(ctx, box.x + 14, topY, box.w - 28, authH, '#152232', '#38bdf8', 10, 1.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#7dd3fc';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(
          ctx,
          '微信小游戏联机对战 (wx.login · 与国内网页端同服)',
          box.x + 24,
          topY + 10,
          box.w - 48
        );
        ctx.fillStyle = snap?.lastError ? '#fca5a5' : '#cbd5e1';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(
          ctx,
          snap?.lastError
            ? `登录提示：${snap.lastError}`
            : `昵称「${snap?.commanderName ?? '微信指挥官'}」· 服务器 ${snap?.serverBaseUrl ?? 'http://localhost:3000'}`,
          box.x + 24,
          topY + 29,
          box.w - 48
        );

        const isLogging = snap?.status === 'signing_in';
        const btnY = topY + authH - 40;
        drawButton(ctx, hits, {
          id: 'wx_online_login',
          x: box.x + 24,
          y: btnY,
          w: Math.min(156, Math.floor((box.w - 76) * 0.48)),
          h: 32,
          label: isLogging ? '微信登录中...' : '微信一键登录',
          disabled: isLogging,
          bgTop: '#10b981',
          bgBot: '#047857',
          border: '#6ee7b7',
          onTap: () => actions.onWechatLogin?.(),
        });
        drawButton(ctx, hits, {
          id: 'wx_online_name',
          x: box.x + 24 + Math.min(156, Math.floor((box.w - 76) * 0.48)) + 8,
          y: btnY,
          w: 84,
          h: 32,
          label: '改指挥官名',
          bgTop: '#334155',
          bgBot: '#1e293b',
          border: '#64748b',
          onTap: () => actions.onWechatEditCommanderName?.(),
        });
        drawButton(ctx, hits, {
          id: 'wx_online_srv',
          x: box.x + box.w - 108,
          y: btnY,
          w: 84,
          h: 32,
          label: '设置服务器',
          bgTop: '#334155',
          bgBot: '#1e293b',
          border: '#64748b',
          onTap: () => actions.onWechatEditServerUrl?.(),
        });

        const opp = generateMultiplayerOpponent(v.townHallLevel, state.multiplayerSeed);
        const oy = topY + authH + 8;
        const oh = Math.max(106, box.y + box.h - oy - 12);
        fillPanel(ctx, box.x + 14, oy, box.w - 28, oh, '#3a2717', '#6e4723', 10, 1.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fcd34d';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('单机演练对手（未登录离线可打）', box.x + 24, oy + 10);
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 16px sans-serif';
        drawTruncatedLine(ctx, opp.name, box.x + 24, oy + 28, box.w - 48);
        ctx.fillStyle = '#e5e7eb';
        ctx.font = '11px sans-serif';
        drawTruncatedLine(
          ctx,
          `敌方大本 Lv.${opp.thLevel} · 建筑 ${opp.buildings.length} · 掠夺 ${opp.rewardGold}金 / ${opp.rewardElixir}水${opp.rewardDarkElixir > 0 ? ` / ${opp.rewardDarkElixir}黑油` : ''}`,
          box.x + 24,
          oy + 52,
          box.w - 48
        );

        const mpBtnW = Math.min(136, Math.floor((box.w - 72) / 2));
        drawButton(ctx, hits, {
          id: 'atk_reroll',
          x: box.x + 24,
          y: oy + oh - 42,
          w: mpBtnW,
          h: 34,
          label: '下一个对手',
          bgTop: '#f59e0b',
          bgBot: '#b45309',
          textColor: '#1c120a',
          onTap: actions.onRerollOpponent,
        });

        drawButton(ctx, hits, {
          id: 'atk_mp_go',
          x: box.x + box.w - mpBtnW - 24,
          y: oy + oh - 42,
          w: mpBtnW,
          h: 34,
          label: '演练开战',
          disabled: !hasArmy,
          bgTop: '#ef4444',
          bgBot: '#991b1b',
          border: '#fca5a5',
          onTap: actions.onStartMultiplayer,
        });
      } else {
        // Signed in to WeChat / Domestic shared server pool
        const headerH = 54;
        fillPanel(ctx, box.x + 14, topY, box.w - 28, headerH, '#162434', '#34d399', 10, 1.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#6ee7b7';
        ctx.font = 'bold 11px sans-serif';
        drawTruncatedLine(
          ctx,
          `● ${snap.commanderName} (${snap.user?.wechatMode === 'official' ? '微信OpenID' : '微信沙盒/国服'}) · ${v.townHallLevel}本 ${Math.round(v.trophies)}杯`,
          box.x + 22,
          topY + 7,
          box.w - 252
        );
        ctx.fillStyle = snap.lastError ? '#fca5a5' : '#94a3b8';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(
          ctx,
          snap.lastError
            ? snap.lastError
            : `防力 ${snap.ownProfile?.defensePower ?? '--'} · 胜场 ${snap.ownProfile?.winsCount ?? 0} · 在线池 ${snap.villages.length} 座村庄`,
          box.x + 22,
          topY + 26,
          box.w - 252
        );

        drawButton(ctx, hits, {
          id: 'wx_online_sync',
          x: box.x + box.w - 216,
          y: topY + 11,
          w: 64,
          h: 30,
          label: snap.isSyncing ? '同步中' : '同步阵型',
          disabled: snap.isSyncing,
          bgTop: '#0ea5e9',
          bgBot: '#0369a1',
          border: '#bae6fd',
          onTap: () => actions.onWechatSyncVillage?.(),
        });
        drawButton(ctx, hits, {
          id: 'wx_online_refresh',
          x: box.x + box.w - 146,
          y: topY + 11,
          w: 62,
          h: 30,
          label: '刷新',
          bgTop: '#334155',
          bgBot: '#1e293b',
          border: '#64748b',
          onTap: () => actions.onWechatRefreshDirectory?.(),
        });
        drawButton(ctx, hits, {
          id: 'wx_online_logout',
          x: box.x + box.w - 78,
          y: topY + 11,
          w: 56,
          h: 30,
          label: '退出',
          bgTop: '#475569',
          bgBot: '#334155',
          border: '#94a3b8',
          onTap: () => actions.onWechatLogout?.(),
        });

        // Sub-view switcher & search button
        const subY = topY + headerH + 6;
        const viewMode = state.onlineViewMode ?? 'rivals';
        const subModes: Array<{ id: 'rivals' | 'leaderboard' | 'logs'; label: string }> = [
          { id: 'rivals', label: '在线对手' },
          { id: 'leaderboard', label: '排行榜' },
          { id: 'logs', label: `战报(${snap.defenses.length + snap.attacks.length})` },
        ];
        subModes.forEach((m, i) => {
          const active = viewMode === m.id;
          drawButton(ctx, hits, {
            id: `wx_sub_${m.id}`,
            x: box.x + 14 + i * 78,
            y: subY,
            w: 74,
            h: 26,
            label: m.label,
            bgTop: active ? '#f59e0b' : '#2b1c10',
            bgBot: active ? '#b45309' : '#1b1109',
            border: active ? '#fde68a' : '#6e4723',
            textColor: active ? '#1c120a' : '#fde68a',
            onTap: () => actions.onSetOnlineViewMode?.(m.id),
          });
        });

        drawButton(ctx, hits, {
          id: 'wx_online_search',
          x: box.x + box.w - 178,
          y: subY,
          w: 84,
          h: 26,
          label: state.onlineSearchQuery ? `搜:${state.onlineSearchQuery.slice(0, 4)}` : '搜索对手',
          bgTop: '#334155',
          bgBot: '#1e293b',
          border: '#64748b',
          onTap: () => actions.onWechatEditSearchQuery?.(),
        });
        drawButton(ctx, hits, {
          id: 'wx_online_rename',
          x: box.x + box.w - 88,
          y: subY,
          w: 74,
          h: 26,
          label: '改昵称',
          bgTop: '#334155',
          bgBot: '#1e293b',
          border: '#64748b',
          onTap: () => actions.onWechatEditCommanderName?.(),
        });

        const listTop = subY + 32;
        const listH = box.y + box.h - 36 - listTop;

        if (viewMode === 'rivals') {
          const rivals = filterAndSortOnlineVillages(
            snap.villages,
            {
              queryText: state.onlineSearchQuery ?? '',
              onlineOnly: false,
              thFilter: 'all',
              playerTH: v.townHallLevel,
              sortBy: 'online_first',
            },
            snap.user?.uid
          );
          if (rivals.length === 0) {
            fillPanel(ctx, box.x + 14, listTop, box.w - 28, Math.max(76, listH), '#24170d', '#6e4723', 10, 1.5);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillStyle = '#fde68a';
            ctx.font = 'bold 12px sans-serif';
            ctx.fillText('暂无匹配到其他在线玩家村庄', box.x + 26, listTop + 14);
            ctx.fillStyle = '#d1d5db';
            ctx.font = '10px sans-serif';
            ctx.fillText('可等待其他国内/微信玩家登录，或先挑战单机演练靶场对手', box.x + 26, listTop + 34);
            drawButton(ctx, hits, {
              id: 'atk_mp_fallback',
              x: box.x + 26,
              y: listTop + 52,
              w: 136,
              h: 28,
              label: '挑战单机靶场对手',
              disabled: !hasArmy,
              bgTop: '#f59e0b',
              bgBot: '#b45309',
              textColor: '#1c120a',
              onTap: actions.onStartMultiplayer,
            });
          } else {
            const perPage = 2;
            const totalPages = Math.max(1, Math.ceil(rivals.length / perPage));
            const page = Math.min(state.onlinePage ?? 0, totalPages - 1);
            const rowStep = Math.floor(listH / perPage);
            const cardH = Math.min(72, rowStep - 5);
            rivals.slice(page * perPage, page * perPage + perPage).forEach((rival, idx) => {
              const sy = listTop + idx * rowStep;
              fillPanel(ctx, box.x + 14, sy, box.w - 28, cardH, '#352315', rival.isOnlineNow ? '#34d399' : '#6e4723', 10, 1.5);
              ctx.textAlign = 'left';
              ctx.textBaseline = 'top';
              ctx.fillStyle = rival.isOnlineNow ? '#6ee7b7' : '#fde68a';
              ctx.font = 'bold 12px sans-serif';
              drawTruncatedLine(
                ctx,
                `${rival.isOnlineNow ? '● 在线' : formatLastActiveLabel(rival.lastActiveAtMs, false)} · ${rival.commanderName} (${rival.clanName})`,
                box.x + 24,
                sy + 8,
                box.w - 134
              );
              ctx.fillStyle = '#e5e7eb';
              ctx.font = '10px sans-serif';
              drawTruncatedLine(
                ctx,
                `${rival.townHallLevel}本 · ${rival.trophies}杯 · 防力${rival.defensePower} · 奖 ${rival.lootGoldPool}金/${rival.lootElixirPool}水`,
                box.x + 24,
                sy + Math.max(26, cardH - 22),
                box.w - 134
              );
              const btnH = Math.min(36, cardH - 14);
              drawButton(ctx, hits, {
                id: `wx_atk_rival_${rival.uid}`,
                x: box.x + box.w - 110,
                y: sy + Math.round((cardH - btnH) / 2),
                w: 86,
                h: btnH,
                label: '挑战村庄',
                disabled: !hasArmy,
                bgTop: '#ef4444',
                bgBot: '#991b1b',
                border: '#fca5a5',
                onTap: () => actions.onAttackOnlineRival?.(rival),
              });
            });
            drawPaginationFooter(ctx, hits, box, 'wx_onl_pg', page, totalPages, (p) =>
              actions.onSetOnlinePage?.(p)
            );
          }
        } else if (viewMode === 'leaderboard') {
          const merged = [...snap.villages];
          if (snap.ownProfile && !merged.some((x) => x.uid === snap.ownProfile!.uid)) {
            merged.push(snap.ownProfile);
          }
          merged.sort((a, b) => b.trophies - a.trophies || b.winsCount - a.winsCount);
          const perPage = 3;
          const totalPages = Math.max(1, Math.ceil(merged.length / perPage));
          const page = Math.min(state.onlinePage ?? 0, totalPages - 1);
          const rowStep = Math.floor(listH / perPage);
          const cardH = Math.min(48, rowStep - 4);
          merged.slice(page * perPage, page * perPage + perPage).forEach((entry, idx) => {
            const rank = page * perPage + idx + 1;
            const sy = listTop + idx * rowStep;
            const isSelf = entry.uid === snap.user?.uid;
            fillPanel(ctx, box.x + 14, sy, box.w - 28, cardH, isSelf ? '#1e3226' : '#24170d', isSelf ? '#34d399' : '#5c3a1d', 8, 1);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fcd34d';
            ctx.font = 'bold 11px sans-serif';
            drawTruncatedLine(
              ctx,
              `#${rank} ${entry.commanderName}${isSelf ? '(我)' : ''} · ${entry.townHallLevel}本 · ${entry.trophies}杯 · 胜${entry.winsCount}`,
              box.x + 24,
              sy + cardH / 2,
              box.w - 48
            );
          });
          drawPaginationFooter(ctx, hits, box, 'wx_lb_pg', page, totalPages, (p) =>
            actions.onSetOnlinePage?.(p)
          );
        } else {
          const allLogs = [
            ...snap.defenses.map((d) => ({ kind: 'def' as const, rec: d })),
            ...snap.attacks.map((a) => ({ kind: 'atk' as const, rec: a })),
          ].sort((a, b) => b.rec.createdAtMs - a.rec.createdAtMs);
          if (allLogs.length === 0) {
            fillPanel(ctx, box.x + 14, listTop, box.w - 28, Math.max(64, listH), '#24170d', '#5c3a1d', 8, 1);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillStyle = '#d1d5db';
            ctx.font = '11px sans-serif';
            ctx.fillText('暂无联机攻防战报记录', box.x + 26, listTop + 18);
          } else {
            const perPage = 3;
            const totalPages = Math.max(1, Math.ceil(allLogs.length / perPage));
            const page = Math.min(state.onlinePage ?? 0, totalPages - 1);
            const rowStep = Math.floor(listH / perPage);
            const cardH = Math.min(48, rowStep - 4);
            allLogs.slice(page * perPage, page * perPage + perPage).forEach((item, idx) => {
              const sy = listTop + idx * rowStep;
              const isDef = item.kind === 'def';
              fillPanel(ctx, box.x + 14, sy, box.w - 28, cardH, isDef ? '#2c1714' : '#1b140d', isDef ? '#ef4444' : '#6e4723', 8, 1);
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = isDef ? '#fca5a5' : '#fde68a';
              ctx.font = 'bold 11px sans-serif';
              const text = isDef
                ? `守防 ${item.rec.attackerName}(${item.rec.attackerTH}本) · ★${item.rec.stars} ${item.rec.destructionPercent}%`
                : `出征 ${item.rec.defenderName}(${item.rec.defenderTH}本) · ★${item.rec.stars} ${item.rec.trophyDelta >= 0 ? '+' : ''}${item.rec.trophyDelta}杯`;
              drawTruncatedLine(ctx, text, box.x + 24, sy + cardH / 2, box.w - 48);
            });
            drawPaginationFooter(ctx, hits, box, 'wx_log_pg', page, totalPages, (p) =>
              actions.onSetOnlinePage?.(p)
            );
          }
        }
      }
    } else if (state.attackTab === 'friendly') {
      const fy = box.bodyY + 46;
      const fh = Math.min(172, box.y + box.h - fy - 16);
      fillPanel(ctx, box.x + 14, fy, box.w - 28, fh, '#1e293b', '#38bdf8', 12, 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('友谊战攻防切磋 · ZERO COST', box.x + 28, fy + 14);
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 17px sans-serif';
      drawTruncatedLine(ctx, '演练攻打当前己方本阵阵型', box.x + 28, fy + 36, box.w - 56);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px sans-serif';
      drawTruncatedLine(ctx, '• 不消耗任何部队、法术、援军或英雄体力', box.x + 28, fy + 66, box.w - 56);
      drawTruncatedLine(ctx, '• 不增减资源，敌方隐形陷阱与守城英雄全部激活', box.x + 28, fy + 86, box.w - 56);

      drawButton(ctx, hits, {
        id: 'atk_friendly_go',
        x: box.x + box.w - 180,
        y: fy + fh - 50,
        w: 154,
        h: 38,
        label: '发起友谊战演练',
        disabled: !hasArmy,
        bgTop: '#0284c7',
        bgBot: '#0369a1',
        border: '#bae6fd',
        onTap: actions.onStartFriendlyChallenge,
      });
    } else {
      const perPage = 3;
      const totalPages = Math.max(1, Math.ceil(NIGHT_RAID_STAGES.length / perPage));
      const page = Math.min(state.nightRaidPage, totalPages - 1);
      const rowStep = Math.floor(atkListH / perPage);
      const cardH = Math.min(68, rowStep - 5);
      NIGHT_RAID_STAGES.slice(page * perPage, page * perPage + perPage).forEach((stage, idx) => {
        const sy = atkListTop + idx * rowStep;
        const stars = v.nightRaidStars?.[stage.id] ?? 0;
        const nextWaveSummary = stage.waves[0]
          ? previewWaveComposition(stage.waves[0])
              .map((g) => `${g.label}×${g.count}`)
              .join(' ')
          : '';
        fillPanel(ctx, box.x + 14, sy, box.w - 28, cardH, '#1e1b4b', '#6366f1', 10, 1.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#e0e7ff';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(ctx, `第${stage.id}夜 · ${stage.name} (${stage.waves.length}波)`, box.x + 24, sy + 8, box.w - 138);
        ctx.fillStyle = '#a5b4fc';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(
          ctx,
          `奖 ${stage.rewardGems}钻 · ${stage.rewardGold}金 · 首发: ${nextWaveSummary} · ★${stars}/3`,
          box.x + 24,
          sy + Math.max(26, cardH - 22),
          box.w - 138
        );

        const btnH = Math.min(38, cardH - 12);
        drawButton(ctx, hits, {
          id: `atk_nr_${stage.id}`,
          x: box.x + box.w - 110,
          y: sy + Math.round((cardH - btnH) / 2),
          w: 84,
          h: btnH,
          label: '布防迎敌',
          bgTop: '#4f46e5',
          bgBot: '#312e81',
          border: '#a5b4fc',
          onTap: () => actions.onStartNightRaid(stage.id),
        });
      });
      drawPaginationFooter(ctx, hits, box, 'atk_nr_pg', page, totalPages, actions.onSetNightRaidPage);
    }
    return;
  }

  if (state.modal === 'clan_war') {
    const war = v.clanWar;
    const stats = v.clanWarStats ?? { wins: 0, losses: 0, draws: 0, totalStars: 0 };
    const box = renderModalShell(
      ctx,
      m,
      '5v5 部落对战 · CLAN WARS',
      war
        ? `${war.allyClanName} vs ${war.enemyClanName} · ${war.phase === 'preparation' ? '筹备侦察日' : war.phase === 'battle' ? '战斗掠夺日' : '战争已结算'}`
        : `历史战绩：${stats.wins}胜 ${stats.draws}平 ${stats.losses}负 · 累计 ★${stats.totalStars}`,
      actions.onCloseModal,
      hits
    );

    if (!war) {
      fillPanel(ctx, box.x + 14, box.bodyY + 12, box.w - 28, 178, '#1c120a', '#ea580c', 12, 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fed7aa';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('发起新一轮 5v5 部落对战匹配', box.x + box.w / 2, box.bodyY + 56);
      ctx.fillStyle = '#d6b48c';
      ctx.font = '12px sans-serif';
      ctx.fillText('筹备日侦察敌方阵型（隐藏陷阱） · 战斗日每人拥有 2 次掠夺机会', box.x + box.w / 2, box.bodyY + 90);
      ctx.fillText('根据双方 5 座阵地最高总星数（平星比拼总摧毁度）决出胜负！', box.x + box.w / 2, box.bodyY + 114);

      drawButton(ctx, hits, {
        id: 'cw_start',
        x: box.x + box.w / 2 - 96,
        y: box.bodyY + 138,
        w: 192,
        h: 42,
        label: '立即匹配部落战',
        bgTop: '#ea580c',
        bgBot: '#9a3412',
        border: '#fed7aa',
        onTap: actions.onStartClanWar,
      });
      return;
    }

    const totals = getClanWarScoreSummary(war);
    const cdMs = Math.max(
      0,
      (war.phase === 'preparation' ? war.prepEndsAtMs : war.battleEndsAtMs) - state.nowMs
    );
    fillPanel(ctx, box.x + 14, box.bodyY + 2, box.w - 28, 44, '#1c120a', '#7c2d12', 10, 1.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fcd34d';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(
      `我方 ★${totals.ourStars} (${totals.ourDestruction}%)  VS  敌方 ★${totals.enemyStars} (${totals.enemyDestruction}%)`,
      box.x + 24,
      box.bodyY + 16
    );
    ctx.fillStyle = '#fed7aa';
    ctx.font = '11px sans-serif';
    ctx.fillText(
      war.phase === 'ended'
        ? `结算结果：${war.outcome === 'victory' ? '胜利' : war.outcome === 'defeat' ? '惜败' : '平局'} · 奖励 ${war.earnedBonusGold}金/${war.earnedBonusElixir}水`
        : `${war.phase === 'preparation' ? '距开战' : '距结算'} ${formatSecLabel(cdMs / 1000)} · 剩余进攻 ${war.attacksRemaining}/${CLAN_WAR_MAX_PLAYER_ATTACKS}`,
      box.x + 24,
      box.bodyY + 34
    );

    if (war.phase === 'preparation') {
      drawButton(ctx, hits, {
        id: 'cw_enter_battle',
        x: box.x + box.w - 134,
        y: box.bodyY + 8,
        w: 112,
        h: 32,
        label: '立即进入战斗日',
        fontSize: 11,
        bgTop: '#dc2626',
        bgBot: '#991b1b',
        border: '#fca5a5',
        onTap: actions.onAdvanceClanWarToBattleDay,
      });
    } else if (war.phase === 'battle') {
      drawButton(ctx, hits, {
        id: 'cw_settle_now',
        x: box.x + box.w - 124,
        y: box.bodyY + 8,
        w: 102,
        h: 32,
        label: '提前结算',
        fontSize: 11,
        bgTop: '#b45309',
        bgBot: '#78350f',
        onTap: actions.onSettleClanWarNow,
      });
    } else {
      drawButton(ctx, hits, {
        id: 'cw_claim_or_new',
        x: box.x + box.w - 134,
        y: box.bodyY + 8,
        w: 112,
        h: 32,
        label: war.rewardClaimed ? '开启新部落战' : '领取战争奖励',
        fontSize: 11,
        bgTop: war.rewardClaimed ? '#ea580c' : '#10b981',
        bgBot: war.rewardClaimed ? '#9a3412' : '#047857',
        onTap: war.rewardClaimed ? actions.onStartClanWar : actions.onClaimClanWarReward,
      });
    }

    const tabs: Array<{ id: 'enemies' | 'allies' | 'logs'; label: string }> = [
      { id: 'enemies', label: '敌方阵地 (5)' },
      { id: 'allies', label: '我方阵容 (5)' },
      { id: 'logs', label: `战况日志 (${war.logs.length})` },
    ];
    const cwTabW = Math.floor((box.w - 40) / 3);
    tabs.forEach((t, idx) => {
      const active = state.clanWarTab === t.id;
      drawButton(ctx, hits, {
        id: `cw_tab_${t.id}`,
        x: box.x + 14 + idx * (cwTabW + 6),
        y: box.bodyY + 52,
        w: cwTabW,
        h: 28,
        label: t.label,
        fontSize: 11,
        bgTop: active ? '#ea580c' : '#3a2717',
        bgBot: active ? '#9a3412' : '#1c120a',
        border: active ? '#fed7aa' : '#5c3a1d',
        onTap: () => actions.onSetClanWarTab(t.id),
      });
    });

    const perPage = 3;
    const listY = box.bodyY + 84;
    const cwAvailH = box.y + box.h - 36 - listY;
    const cwRowStep = Math.floor(cwAvailH / perPage);
    const cwCardH = Math.min(50, cwRowStep - 4);
    const cwBtnH = Math.min(30, cwCardH - 12);
    if (state.clanWarTab === 'enemies' || state.clanWarTab === 'allies') {
      const list = state.clanWarTab === 'enemies' ? war.enemies : war.allies;
      const totalPages = Math.max(1, Math.ceil(list.length / perPage));
      const page = Math.min(state.clanWarPage, totalPages - 1);
      const hasArmy = getUsedTroopSpace(v.army) > 0;

      list.slice(page * perPage, page * perPage + perPage).forEach((p, idx) => {
        const ry = listY + idx * cwRowStep;
        fillPanel(ctx, box.x + 14, ry, box.w - 28, cwCardH, '#3a2717', p.isPlayer ? '#fbbf24' : '#6e4723', 9, 1.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(ctx, `#${p.rank} ${p.name} (TH${p.thLevel})`, box.x + 24, ry + 6, box.w - 196);
        ctx.fillStyle = '#fcd34d';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(
          ctx,
          `战力 ${p.defensePower} · 被攻 ★${p.bestStars}/3 (${p.bestDestructionPercent}%)`,
          box.x + 24,
          ry + Math.max(22, cwCardH - 18),
          box.w - 196
        );

        if (state.clanWarTab === 'enemies') {
          drawButton(ctx, hits, {
            id: `cw_scout_${p.id}`,
            x: box.x + box.w - 178,
            y: ry + Math.round((cwCardH - cwBtnH) / 2),
            w: 72,
            h: cwBtnH,
            label: '侦察阵型',
            fontSize: 10,
            bgTop: '#0284c7',
            bgBot: '#075985',
            onTap: () => actions.onScoutClanWarTarget(p),
          });
          drawButton(ctx, hits, {
            id: `cw_atk_${p.id}`,
            x: box.x + box.w - 98,
            y: ry + Math.round((cwCardH - cwBtnH) / 2),
            w: 76,
            h: cwBtnH,
            label: war.phase === 'battle' ? '发起掠夺' : '筹备中',
            fontSize: 10,
            disabled: war.phase !== 'battle' || war.attacksRemaining <= 0 || !hasArmy,
            bgTop: '#dc2626',
            bgBot: '#991b1b',
            onTap: () => actions.onAttackClanWarTarget(p),
          });
        } else {
          const bestLog = getLatestLogForWarParticipant(war, p.id, 'enemy', p.rank);
          if (bestLog) {
            drawButton(ctx, hits, {
              id: `cw_ally_rep_${p.id}`,
              x: box.x + box.w - 108,
              y: ry + Math.round((cwCardH - cwBtnH) / 2),
              w: 86,
              h: cwBtnH,
              label: '观看防守回放',
              fontSize: 10,
              bgTop: '#0284c7',
              bgBot: '#075985',
              onTap: () => actions.onWatchClanWarLogReplay(bestLog),
            });
          }
        }
      });

      drawPaginationFooter(ctx, hits, box, 'cw_pg', page, totalPages, actions.onSetClanWarPage);
    } else {
      const logs = war.logs;
      const totalPages = Math.max(1, Math.ceil(logs.length / perPage));
      const page = Math.min(state.clanWarPage, totalPages - 1);
      if (logs.length === 0) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(254, 243, 199, 0.6)';
        ctx.font = '12px sans-serif';
        ctx.fillText('战斗尚未打响，进入战斗日后将在此记录所有攻防战报。', box.x + box.w / 2, listY + 60);
      } else {
        logs.slice(page * perPage, page * perPage + perPage).forEach((log, idx) => {
          const ry = listY + idx * cwRowStep;
          fillPanel(
            ctx,
            box.x + 14,
            ry,
            box.w - 28,
            cwCardH,
            '#3a2717',
            log.side === 'ally' ? '#22c55e' : '#ef4444',
            9,
            1.5
          );
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillStyle = '#fef3c7';
          ctx.font = 'bold 11px sans-serif';
          drawTruncatedLine(
            ctx,
            `${log.side === 'ally' ? '[我方]' : '[敌方]'} ${log.attackerName} → #${log.defenderRank} ${log.defenderName}`,
            box.x + 24,
            ry + 6,
            box.w - 134
          );
          ctx.fillStyle = '#fcd34d';
          ctx.font = '10px sans-serif';
          drawTruncatedLine(
            ctx,
            `★${log.stars} · ${log.destructionPercent}% 摧毁 · 净增 +${log.starsGained} 星`,
            box.x + 24,
            ry + Math.max(22, cwCardH - 18),
            box.w - 134
          );
          drawButton(ctx, hits, {
            id: `cw_log_rep_${log.id}`,
            x: box.x + box.w - 104,
            y: ry + Math.round((cwCardH - cwBtnH) / 2),
            w: 82,
            h: cwBtnH,
            label: '观看回放',
            fontSize: 10,
            bgTop: '#0284c7',
            bgBot: '#075985',
            onTap: () => actions.onWatchClanWarLogReplay(log),
          });
        });
        drawPaginationFooter(ctx, hits, box, 'cw_log_pg', page, totalPages, actions.onSetClanWarPage);
      }
    }
    return;
  }

  if (state.modal === 'replays') {
    const replays = v.battleReplays ?? [];
    const box = renderModalShell(
      ctx,
      m,
      '战斗录像回放中心',
      `已保存 ${replays.length} 场战斗记录 · 点击即可精准重现攻防过程`,
      actions.onCloseModal,
      hits
    );

    if (replays.length === 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(254, 243, 199, 0.65)';
      ctx.font = '13px sans-serif';
      ctx.fillText('暂无保存的战斗录像，完成一次掠夺进攻后将自动归档！', box.x + box.w / 2, box.bodyY + 100);
      return;
    }

    const perPage = 3;
    const totalPages = Math.max(1, Math.ceil(replays.length / perPage));
    const page = Math.min(state.replayPage, totalPages - 1);
    const repAvailH = box.y + box.h - 36 - (box.bodyY + 4);
    const repRowStep = Math.floor(repAvailH / perPage);
    const repCardH = Math.min(68, repRowStep - 5);
    const repBtnH = Math.min(36, repCardH - 14);
    replays.slice(page * perPage, page * perPage + perPage).forEach((rep, idx) => {
      const ry = box.bodyY + 4 + idx * repRowStep;
      fillPanel(ctx, box.x + 14, ry, box.w - 28, repCardH, '#3a2717', '#6e4723', 10, 1.5);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 12px sans-serif';
      drawTruncatedLine(ctx, `${rep.targetName} (TH${rep.targetTH})`, box.x + 24, ry + 8, box.w - 196);
      ctx.fillStyle = '#fcd34d';
      ctx.font = '10px sans-serif';
      drawTruncatedLine(
        ctx,
        `★${rep.result.stars}/3 · ${rep.result.destructionPercent}% · 时长 ${Math.round(rep.exactDurationSec)}s · 掠夺 ${rep.result.lootGold}金/${rep.result.lootElixir}水`,
        box.x + 24,
        ry + Math.max(26, repCardH - 22),
        box.w - 196
      );

      drawButton(ctx, hits, {
        id: `rep_watch_${rep.id}`,
        x: box.x + box.w - 174,
        y: ry + Math.round((repCardH - repBtnH) / 2),
        w: 84,
        h: repBtnH,
        label: '观看回放',
        fontSize: 11,
        bgTop: '#0284c7',
        bgBot: '#075985',
        border: '#7dd3fc',
        onTap: () => actions.onWatchReplay(rep, 'replays'),
      });
      drawButton(ctx, hits, {
        id: `rep_del_${rep.id}`,
        x: box.x + box.w - 82,
        y: ry + Math.round((repCardH - repBtnH) / 2),
        w: 58,
        h: repBtnH,
        label: '删除',
        fontSize: 11,
        bgTop: '#991b1b',
        bgBot: '#7f1d1d',
        onTap: () => actions.onDeleteReplay(rep.id),
      });
    });

    drawPaginationFooter(ctx, hits, box, 'rep_pg', page, totalPages, actions.onSetReplayPage);
    return;
  }

  if (state.modal === 'settings') {
    const box = renderModalShell(
      ctx,
      m,
      '游戏设置与存档',
      '微信小游戏本地存档 · 音频与背景音乐音量',
      actions.onCloseModal,
      hits
    );

    const availH = box.y + box.h - box.bodyY - 12;
    const btnH = Math.min(44, Math.max(34, Math.floor((availH - 36) / 3)));
    const gap = Math.min(14, Math.max(8, Math.floor((availH - btnH * 3) / 4)));
    const startY = box.bodyY + gap;

    drawButton(ctx, hits, {
      id: 'set_mute',
      x: box.x + 20,
      y: startY,
      w: box.w - 40,
      h: btnH,
      label: state.muted ? '当前：已静音（点击开启声音）' : '当前：音效已开启（点击静音）',
      onTap: actions.onToggleMute,
    });

    drawButton(ctx, hits, {
      id: 'set_bgm',
      x: box.x + 20,
      y: startY + btnH + gap,
      w: box.w - 40,
      h: btnH,
      label: `背景音乐音量：${Math.round(state.bgmVolume * 100)}%（点击切换档位）`,
      onTap: actions.onCycleBgmVolume,
    });

    const halfW = Math.floor((box.w - 52) / 2);
    drawButton(ctx, hits, {
      id: 'set_save',
      x: box.x + 20,
      y: startY + (btnH + gap) * 2,
      w: halfW,
      h: btnH,
      label: '立即保存进度',
      bgTop: '#047857',
      bgBot: '#064e3b',
      border: '#6ee7b7',
      onTap: actions.onSaveNow,
    });

    drawButton(ctx, hits, {
      id: 'set_reset',
      x: box.x + 32 + halfW,
      y: startY + (btnH + gap) * 2,
      w: halfW,
      h: btnH,
      label: '重置村庄初始状态',
      bgTop: '#991b1b',
      bgBot: '#7f1d1d',
      border: '#fca5a5',
      onTap: actions.onResetVillage,
    });
    return;
  }

  if (state.modal === 'guide') {
    const tutSummary = getTutorialSummary(v);
    const caps = getResourceCaps(v);
    const box = renderModalShell(
      ctx,
      m,
      '新手引导与玩法图鉴',
      `大本营 Lv.${v.townHallLevel} · 新手完成 ${tutSummary.completedCount}/${tutSummary.totalCount} · 随时查阅全兵种/法术/防御/模式规则`,
      actions.onCloseModal,
      hits
    );

    const tabs: Array<{ id: WechatGuideTab; label: string }> = [
      { id: 'tutorial', label: `新手引导 (${tutSummary.claimedCount}/${tutSummary.totalCount})` },
      { id: 'modes', label: `玩法百科 (${GAMEPLAY_MODE_GUIDES.length})` },
      { id: 'troops', label: `兵种英雄 (${TROOP_ORDER.length + 2})` },
      { id: 'catalog', label: `法术建筑 (${SPELL_ORDER.length + BUILDING_ORDER.length})` },
    ];
    const tabW = Math.floor((box.w - 28 - 18) / tabs.length);
    tabs.forEach((tab, idx) => {
      const active = state.guideTab === tab.id;
      drawButton(ctx, hits, {
        id: `guide_tab_${tab.id}`,
        x: box.x + 14 + idx * (tabW + 6),
        y: box.bodyY + 2,
        w: tabW,
        h: 28,
        label: tab.label,
        fontSize: 11,
        bgTop: active ? '#f59e0b' : '#3a2717',
        bgBot: active ? '#b45309' : '#1c120a',
        border: active ? '#fde68a' : '#5c3a1d',
        textColor: active ? '#1c120a' : '#fef3c7',
        onTap: () => actions.onSetGuideTab(tab.id),
      });
    });

    const contentY = box.bodyY + 34;
    const guideAvailH = box.y + box.h - 36 - contentY;

    if (state.guideTab === 'tutorial') {
      fillPanel(ctx, box.x + 14, contentY, box.w - 28, 28, '#1c120a', '#5c3a1d', 8, 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 11px sans-serif';
      drawTruncatedLine(
        ctx,
        `启程五步曲：已完成 ${tutSummary.completedCount}/${tutSummary.totalCount} · 已领奖 ${tutSummary.claimedCount}/${tutSummary.totalCount}`,
        box.x + 22,
        contentY + 14,
        box.w - 156
      );

      drawButton(ctx, hits, {
        id: 'guide_toggle_banner',
        x: box.x + box.w - 130,
        y: contentY + 2,
        w: 110,
        h: 24,
        label: tutSummary.progress.dismissed ? '开启顶部引导条' : '暂隐顶部引导条',
        fontSize: 10,
        onTap: () => actions.onToggleTutorialBanner(Boolean(tutSummary.progress.dismissed)),
      });

      const perPage = 3;
      const totalPages = Math.max(1, Math.ceil(TUTORIAL_STEPS.length / perPage));
      const page = Math.min(state.guidePage, totalPages - 1);
      const tutTop = contentY + 34;
      const tutRowStep = Math.floor((box.y + box.h - 36 - tutTop) / perPage);
      const tutCardH = Math.min(56, tutRowStep - 4);
      TUTORIAL_STEPS.slice(page * perPage, page * perPage + perPage).forEach((step, idx) => {
        const completed = tutSummary.progress.completedIds.includes(step.id);
        const claimed = tutSummary.progress.claimedIds.includes(step.id);
        const ry = tutTop + idx * tutRowStep;
        fillPanel(
          ctx,
          box.x + 14,
          ry,
          box.w - 28,
          tutCardH,
          claimed ? '#1a130b' : completed ? '#064e3b' : '#3a2717',
          claimed ? '#4a311b' : completed ? '#34d399' : '#6e4723',
          10,
          1.5
        );
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 11px sans-serif';
        drawTruncatedLine(
          ctx,
          `0${step.order}. ${step.title} · 奖励 ${formatRewardLabel(step.rewardType, step.rewardAmount)}`,
          box.x + 24,
          ry + 6,
          box.w - 138
        );
        ctx.fillStyle = 'rgba(254, 243, 199, 0.8)';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(ctx, step.summary, box.x + 24, ry + Math.max(23, tutCardH - 20), box.w - 138);

        const btnH = Math.min(30, tutCardH - 12);
        const btnY = ry + Math.round((tutCardH - btnH) / 2);
        if (claimed) {
          drawButton(ctx, hits, {
            id: `guide_tut_done_${step.id}`,
            x: box.x + box.w - 102,
            y: btnY,
            w: 78,
            h: btnH,
            label: '已完成',
            fontSize: 11,
            disabled: true,
            onTap: () => {},
          });
        } else if (completed) {
          drawButton(ctx, hits, {
            id: `guide_tut_claim_${step.id}`,
            x: box.x + box.w - 102,
            y: btnY,
            w: 78,
            h: btnH,
            label: '领取奖励',
            fontSize: 11,
            bgTop: '#10b981',
            bgBot: '#047857',
            border: '#a7f3d0',
            textColor: '#052e16',
            onTap: () => actions.onClaimTutorialReward(step.id),
          });
        } else {
          drawButton(ctx, hits, {
            id: `guide_tut_act_${step.id}`,
            x: box.x + box.w - 102,
            y: btnY,
            w: 78,
            h: btnH,
            label: step.actionLabel,
            fontSize: 11,
            bgTop: '#f59e0b',
            bgBot: '#b45309',
            border: '#fde68a',
            textColor: '#1c120a',
            onTap: () => actions.onExecuteTutorialAction(step.actionTarget),
          });
        }
      });

      drawPaginationFooter(ctx, hits, box, 'guide_pg', page, totalPages, actions.onSetGuidePage);
      return;
    }

    if (state.guideTab === 'modes') {
      const perPage = 2;
      const totalPages = Math.max(1, Math.ceil(GAMEPLAY_MODE_GUIDES.length / perPage));
      const page = Math.min(state.guidePage, totalPages - 1);
      const rowStep = Math.floor(guideAvailH / perPage);
      const cardH = Math.min(100, rowStep - 5);
      GAMEPLAY_MODE_GUIDES.slice(page * perPage, page * perPage + perPage).forEach((g, idx) => {
        const ry = contentY + idx * rowStep;
        fillPanel(ctx, box.x + 14, ry, box.w - 28, cardH, '#3a2717', '#6e4723', 10, 1.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(ctx, `0${page * perPage + idx + 1}. ${g.title}`, box.x + 24, ry + 7, box.w - 170);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#fcd34d';
        ctx.font = '10px sans-serif';
        ctx.fillText(g.unlockRequirement, box.x + box.w - 24, ry + 8);

        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(254, 243, 199, 0.9)';
        ctx.font = '10px sans-serif';
        drawWrappedLines(ctx, `${g.summary} ${g.mechanics[0] ?? ''}`, box.x + 24, ry + 25, box.w - 48, 13, 2);

        ctx.fillStyle = '#6ee7b7';
        ctx.font = '10px sans-serif';
        drawWrappedLines(ctx, `技巧：${g.proTip}`, box.x + 24, ry + Math.max(54, cardH - 30), box.w - 48, 12, 2);
      });

      drawPaginationFooter(ctx, hits, box, 'guide_pg', page, totalPages, actions.onSetGuidePage);
      return;
    }

    if (state.guideTab === 'troops') {
      const heroes = getHeroCompendiumEntries(v);
      type TroopOrHeroItem =
        | { kind: 'hero'; hero: (typeof heroes)[number] }
        | { kind: 'troop'; tType: TroopType };
      const items: TroopOrHeroItem[] = [
        ...heroes.map((hero) => ({ kind: 'hero' as const, hero })),
        ...TROOP_ORDER.map((tType) => ({ kind: 'troop' as const, tType })),
      ];
      const perPage = 4;
      const totalPages = Math.max(1, Math.ceil(items.length / perPage));
      const page = Math.min(state.guidePage, totalPages - 1);
      const cardW = Math.floor((box.w - 36) / 2);
      const rowStep = Math.floor(guideAvailH / 2);
      const cardH = Math.min(100, rowStep - 5);

      items.slice(page * perPage, page * perPage + perPage).forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = box.x + 14 + col * (cardW + 8);
        const cy = contentY + row * rowStep;
        fillPanel(ctx, cx, cy, cardW, cardH, '#3a2717', '#6e4723', 10, 1.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        if (item.kind === 'hero') {
          const h = item.hero;
          const unlocked = v.townHallLevel >= h.unlockTH;
          ctx.fillStyle = '#fcd34d';
          ctx.font = 'bold 12px sans-serif';
          drawTruncatedLine(ctx, `👑 ${h.name}`, cx + 10, cy + 7, cardW - 20);
          ctx.fillStyle = unlocked ? '#6ee7b7' : '#fca5a5';
          ctx.font = '10px sans-serif';
          drawTruncatedLine(ctx, unlocked ? '已达到解锁本数' : `需大本营 Lv.${h.unlockTH}`, cx + 10, cy + 23, cardW - 20);
          ctx.fillStyle = '#e0f2fe';
          drawTruncatedLine(ctx, h.statsSummary, cx + 10, cy + 37, cardW - 20);
          ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
          drawWrappedLines(ctx, `【${h.abilityName}】${h.abilitySummary}`, cx + 10, cy + 52, cardW - 20, 12, 2);
        } else {
          const def = TROOP_CATALOG[item.tType];
          const lv = getTroopLevel(v, item.tType);
          const stats = getTroopLevelStats(item.tType, lv);
          const sprite = getTroopSprite(item.tType);
          const isDark = def.trainResource === 'dark_elixir';
          const unlocked = isDark
            ? caps.maxDarkBarracksLevel >= (def.darkBarracksLevelRequired ?? 1)
            : caps.maxBarracksLevel >= def.barracksLevelRequired;

          if (sprite) {
            ctx.drawImage(sprite.canvas, cx + 8, cy + 7, 28, 28);
          } else {
            ctx.fillStyle = def.color;
            ctx.beginPath();
            ctx.arc(cx + 22, cy + 21, 11, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = '#fef3c7';
          ctx.font = 'bold 12px sans-serif';
          drawTruncatedLine(ctx, `${def.name} Lv.${lv}`, cx + 42, cy + 7, cardW - 50);
          ctx.fillStyle = unlocked ? '#6ee7b7' : '#fcd34d';
          ctx.font = '10px sans-serif';
          drawTruncatedLine(
            ctx,
            `${def.housingSpace}人口 · ${def.isAir ? '空中' : '地面'} · ${unlocked ? '已解锁' : isDark ? `暗黑营Lv.${def.darkBarracksLevelRequired ?? 1}` : `兵营Lv.${def.barracksLevelRequired}`}`,
            cx + 42,
            cy + 22,
            cardW - 50
          );
          ctx.fillStyle = '#bae6fd';
          drawTruncatedLine(
            ctx,
            `HP ${stats.hp} · 秒伤 ${stats.dps} · 射程 ${def.range} · ${formatFavoriteTargetLabel(def.favoriteTarget, def.favoriteMultiplier)}`,
            cx + 10,
            cy + 39,
            cardW - 20
          );
          ctx.fillStyle = 'rgba(254, 243, 199, 0.82)';
          drawWrappedLines(ctx, def.role, cx + 10, cy + 54, cardW - 20, 12, 2);
        }
      });

      drawPaginationFooter(ctx, hits, box, 'guide_pg', page, totalPages, actions.onSetGuidePage);
      return;
    }

    // state.guideTab === 'catalog' (Spells + Buildings & Traps)
    type CatalogEntryItem =
      | { kind: 'spell'; sType: SpellType }
      | { kind: 'building'; bType: BuildingType };
    const catalogItems: CatalogEntryItem[] = [
      ...SPELL_ORDER.map((sType) => ({ kind: 'spell' as const, sType })),
      ...BUILDING_ORDER.map((bType) => ({ kind: 'building' as const, bType })),
    ];
    const perPage = 4;
    const totalPages = Math.max(1, Math.ceil(catalogItems.length / perPage));
    const page = Math.min(state.guidePage, totalPages - 1);
    const cardW = Math.floor((box.w - 36) / 2);
    const rowStep = Math.floor(guideAvailH / 2);
    const cardH = Math.min(100, rowStep - 5);

    catalogItems.slice(page * perPage, page * perPage + perPage).forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = box.x + 14 + col * (cardW + 8);
      const cy = contentY + row * rowStep;
      fillPanel(ctx, cx, cy, cardW, cardH, '#3a2717', '#6e4723', 10, 1.5);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      if (item.kind === 'spell') {
        const def = SPELL_CATALOG[item.sType];
        const lv = getSpellLevel(v, item.sType);
        const reqLv = def.spellFactoryLevelRequired ?? 1;
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(cx + 21, cy + 20, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f5d0fe';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(ctx, `✨ ${def.name} Lv.${lv}`, cx + 38, cy + 7, cardW - 46);
        ctx.fillStyle = '#fde68a';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(
          ctx,
          `占${def.housingSpace}格 · 半径${def.radius} · 工厂Lv.${reqLv} · ${def.brewCostElixir}水`,
          cx + 38,
          cy + 22,
          cardW - 46
        );
        ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
        drawWrappedLines(ctx, def.role, cx + 10, cy + 41, cardW - 20, 13, 2);
      } else {
        const def = BUILDING_CATALOG[item.bType];
        const lv1 = getBuildingLevelStats(item.bType, 1);
        const minTH = getBuildingMinTH(item.bType);
        const maxCnt = getMaxBuildingCount(item.bType, v.townHallLevel);
        const sprite = getBuildingSprite(item.bType);
        if (sprite) {
          ctx.drawImage(sprite.canvas, cx + 8, cy + 7, 28, 28);
        }
        const textLeft = sprite ? cx + 42 : cx + 10;
        const textMax = sprite ? cardW - 50 : cardW - 20;
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 12px sans-serif';
        drawTruncatedLine(ctx, `${def.name} (${def.size}×${def.size})`, textLeft, cy + 7, textMax);
        ctx.fillStyle = '#fcd34d';
        ctx.font = '10px sans-serif';
        drawTruncatedLine(ctx, `TH${minTH}解锁 · 本本上限${maxCnt}座`, textLeft, cy + 22, textMax);
        ctx.fillStyle = '#bae6fd';
        const statsLine = lv1
          ? def.isTrap
            ? `触发半径${def.triggerRange ?? 1.5} · ${lv1.trapSpringCapacity ? `弹飞${lv1.trapSpringCapacity}人口` : `伤害${lv1.trapDamage ?? 0}`}`
            : lv1.dps
              ? `Lv.1 HP ${lv1.hp} · 秒伤 ${lv1.dps} · 射程 ${lv1.range ?? 0}`
              : `Lv.1 HP ${lv1.hp} · 最高Lv.${def.levels.length}`
          : '';
        drawTruncatedLine(ctx, statsLine, cx + 10, cy + 39, cardW - 20);
        ctx.fillStyle = 'rgba(254, 243, 199, 0.82)';
        drawWrappedLines(ctx, def.description, cx + 10, cy + 54, cardW - 20, 12, 2);
      }
    });

    drawPaginationFooter(ctx, hits, box, 'guide_pg', page, totalPages, actions.onSetGuidePage);
    return;
  }

  if (state.modal === 'relics') {
    const equipped = getEquippedRelic(v);
    const box = renderModalShell(
      ctx,
      m,
      '战魂圣物工坊 · WAR RELICS',
      `持有荣耀圣徽：${v.relicShards ?? 15} · 当前已装备：${equipped.def.name} Lv.${equipped.level}`,
      actions.onCloseModal,
      hits
    );

    const cols = 3;
    const cardW = Math.floor((box.w - 42) / cols);
    const availH = box.y + box.h - box.bodyY - 10;
    const rowStep = Math.floor(availH / 2);
    const cardH = Math.min(132, rowStep - 5);
    const btnH = cardH < 108 ? 22 : 26;
    WAR_RELIC_ORDER.forEach((relicId, idx) => {
      const def = WAR_RELIC_CATALOG[relicId];
      const lv = getRelicLevel(v, relicId);
      const nextCost = getRelicNextCost(v, relicId);
      const isEquipped = equipped.id === relicId;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = box.x + 14 + col * (cardW + 7);
      const cy = box.bodyY + 4 + row * rowStep;
      const effText = lv > 0 ? def.levelDescriptions[lv - 1] : def.levelDescriptions[0];

      fillPanel(
        ctx,
        cx,
        cy,
        cardW,
        cardH,
        isEquipped ? '#3a2210' : '#24170d',
        isEquipped ? '#fb923c' : '#6e4723',
        10,
        isEquipped ? 2 : 1.5
      );
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = isEquipped ? '#fed7aa' : '#fef3c7';
      ctx.font = 'bold 12px sans-serif';
      drawTruncatedLine(
        ctx,
        `${def.name} ${lv > 0 ? `Lv.${lv}` : '(未解锁)'}`,
        cx + 10,
        cy + 7,
        isEquipped ? cardW - 54 : cardW - 20
      );
      if (isEquipped) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fb923c';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText('已装备', cx + cardW - 10, cy + 8);
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = '#fcd34d';
      ctx.font = '10px sans-serif';
      drawTruncatedLine(ctx, def.tagline, cx + 10, cy + 24, cardW - 20);
      ctx.fillStyle = '#e5e7eb';
      drawWrappedLines(ctx, effText, cx + 10, cy + 39, cardW - 20, cardH < 108 ? 12 : 14, 2);

      const btnY = cy + cardH - btnH - 6;
      if (lv > 0 && !isEquipped) {
        const halfW = Math.floor((cardW - 24) / 2);
        drawButton(ctx, hits, {
          id: `relic_equip_${relicId}`,
          x: cx + 10,
          y: btnY,
          w: halfW,
          h: btnH,
          label: '装备',
          fontSize: 10,
          bgTop: '#0284c7',
          bgBot: '#075985',
          border: '#7dd3fc',
          onTap: () => actions.onEquipRelic(relicId),
        });
        drawButton(ctx, hits, {
          id: `relic_upg_${relicId}`,
          x: cx + 14 + halfW,
          y: btnY,
          w: halfW,
          h: btnH,
          label: nextCost === null ? '已满级' : `升级 ${nextCost}徽`,
          disabled: nextCost === null || (v.relicShards ?? 15) < nextCost,
          fontSize: 10,
          bgTop: '#ea580c',
          bgBot: '#9a3412',
          border: '#fed7aa',
          onTap: () => actions.onUnlockUpgradeRelic(relicId),
        });
      } else {
        drawButton(ctx, hits, {
          id: `relic_upg_${relicId}`,
          x: cx + 10,
          y: btnY,
          w: cardW - 20,
          h: btnH,
          label:
            nextCost === null
              ? '已满级 · 生效中'
              : lv === 0
                ? `解锁 ${nextCost} 圣徽`
                : `升级 Lv.${lv + 1} (${nextCost} 圣徽)`,
          disabled: nextCost === null || (v.relicShards ?? 15) < nextCost,
          fontSize: 10,
          bgTop: '#ea580c',
          bgBot: '#9a3412',
          border: '#fed7aa',
          onTap: () => actions.onUnlockUpgradeRelic(relicId),
        });
      }
    });
    return;
  }

  if (state.modal === 'hero_equipment') {
    const dust = v.expeditionDust ?? 0;
    const eqShards = v.heroEquipmentShards ?? 0;
    const eqState = getHeroEquipmentState(v);
    const activeHero = state.heroEquipmentTab;
    const passives = getHeroEquipmentPassives(eqState, activeHero);
    const box = renderModalShell(
      ctx,
      m,
      '英雄神装锻造工坊 · EQUIPMENT',
      `神装碎片：${eqShards} · 星尘：${dust} · HP +${Math.round((passives.hpMult - 1) * 100)}% · DPS +${Math.round((passives.dpsMult - 1) * 100)}%`,
      actions.onCloseModal,
      hits
    );

    const innerW = box.w - 28;
    const expW = Math.min(96, Math.max(66, Math.floor(innerW * 0.18)));
    const slotW = Math.min(76, Math.max(54, Math.floor(innerW * 0.15)));
    const gap = 5;
    const tabW = Math.max(78, Math.floor((innerW - expW - slotW * 2 - gap * 4) / 2));
    drawButton(ctx, hits, {
      id: 'heq_tab_king',
      x: box.x + 14,
      y: box.bodyY,
      w: tabW,
      h: 28,
      label: '👑 野蛮人之王',
      fontSize: 11,
      bgTop: activeHero === 'barbarian_king' ? '#d97706' : '#3a2717',
      bgBot: activeHero === 'barbarian_king' ? '#92400e' : '#1c120a',
      border: activeHero === 'barbarian_king' ? '#fde047' : '#6e4723',
      textColor: '#fef3c7',
      onTap: () => actions.onSetHeroEquipmentTab('barbarian_king'),
    });
    drawButton(ctx, hits, {
      id: 'heq_tab_queen',
      x: box.x + 14 + tabW + gap,
      y: box.bodyY,
      w: tabW,
      h: 28,
      label: '🏹 弓箭女皇',
      fontSize: 11,
      bgTop: activeHero === 'archer_queen' ? '#9333ea' : '#3a2717',
      bgBot: activeHero === 'archer_queen' ? '#581c87' : '#1c120a',
      border: activeHero === 'archer_queen' ? '#e879f9' : '#6e4723',
      textColor: '#fef3c7',
      onTap: () => actions.onSetHeroEquipmentTab('archer_queen'),
    });

    const activeSlot: 'weapon' | 'armor' = state.heroEquipmentSlot ?? 'weapon';
    const slotBtnX = box.x + 14 + (tabW + gap) * 2;
    drawButton(ctx, hits, {
      id: 'heq_slot_weapon',
      x: slotBtnX,
      y: box.bodyY,
      w: slotW,
      h: 28,
      label: '⚔️ 武器',
      fontSize: 10,
      bgTop: activeSlot === 'weapon' ? '#b45309' : '#2a1b0e',
      bgBot: activeSlot === 'weapon' ? '#78350f' : '#180f07',
      border: activeSlot === 'weapon' ? '#fcd34d' : '#5c3c1e',
      textColor: '#fef3c7',
      onTap: () => actions.onSetHeroEquipmentSlot?.('weapon'),
    });
    drawButton(ctx, hits, {
      id: 'heq_slot_armor',
      x: slotBtnX + slotW + gap,
      y: box.bodyY,
      w: slotW,
      h: 28,
      label: '🛡️ 防具',
      fontSize: 10,
      bgTop: activeSlot === 'armor' ? '#b45309' : '#2a1b0e',
      bgBot: activeSlot === 'armor' ? '#78350f' : '#180f07',
      border: activeSlot === 'armor' ? '#fcd34d' : '#5c3c1e',
      textColor: '#fef3c7',
      onTap: () => actions.onSetHeroEquipmentSlot?.('armor'),
    });

    drawButton(ctx, hits, {
      id: 'heq_go_expedition',
      x: box.x + box.w - 14 - expW,
      y: box.bodyY,
      w: expW,
      h: 28,
      label: '🧭 刷星尘',
      fontSize: 11,
      bgTop: '#0369a1',
      bgBot: '#0c4a6e',
      border: '#7dd3fc',
      onTap: () => actions.onOpenModal('expedition'),
    });

    const list: HeroEquipmentId[] = getHeroEquipmentListByHero(activeHero)
      .filter((def) => def.slot === activeSlot)
      .map((def) => def.id);
    const cardW = Math.floor((box.w - 36) / 2);
    const cardY = box.bodyY + 36;
    const cardH = Math.max(168, box.y + box.h - cardY - 14);
    const equippedMap =
      activeHero === 'barbarian_king' ? eqState.equippedKing : eqState.equippedQueen;

    list.forEach((eqId, idx) => {
      const def = HERO_EQUIPMENT_CATALOG[eqId];
      const lv = eqState.unlockedEquipment[eqId]?.level ?? 0;
      const isUnlocked = lv > 0;
      const isEquipped =
        def.slot === 'weapon' ? equippedMap?.weapon === eqId : equippedMap?.armor === eqId;
      const check = canUnlockOrUpgradeEquipment(v, eqId);
      const cx = box.x + 14 + idx * (cardW + 8);
      const mechSummary = getEquipmentMechanicSummary(eqId, Math.max(1, lv));

      fillPanel(
        ctx,
        cx,
        cardY,
        cardW,
        cardH,
        isEquipped ? '#311c0e' : '#21150c',
        isEquipped ? '#fbbf24' : def.isMechanicFocused ? '#f97316' : '#6e4723',
        12,
        isEquipped ? 2 : 1.5
      );
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 13px sans-serif';
      drawTruncatedLine(
        ctx,
        `${def.name} ${isUnlocked ? `Lv.${lv}/${def.maxLevel}` : '(未解锁)'}`,
        cx + 12,
        cardY + 10,
        cardW - 24
      );
      ctx.fillStyle = def.isMechanicFocused ? '#fb923c' : '#c084fc';
      ctx.font = 'bold 11px sans-serif';
      drawTruncatedLine(
        ctx,
        `${def.isMechanicFocused ? '纯机制传奇' : '属性流'} · ${def.perkTitle}`,
        cx + 12,
        cardY + 30,
        cardW - 24
      );
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '11px sans-serif';
      drawWrappedLines(ctx, def.perkDescription, cx + 12, cardY + 50, cardW - 24, 15, 3);

      ctx.fillStyle = def.isMechanicFocused ? '#7dd3fc' : '#86efac';
      ctx.font = 'bold 11px sans-serif';
      drawTruncatedLine(
        ctx,
        def.isMechanicFocused ? `Lv.${Math.max(1, lv)}: ${mechSummary.current}` : mechSummary.current,
        cx + 12,
        cardY + 102,
        cardW - 24
      );

      const btnY = cardY + cardH - 42;
      const halfW = Math.floor((cardW - 30) / 2);
      const shardCheck = canUnlockOrUpgradeWithShards(v, eqId);
      const useShards = Boolean(
        eqShards > 0 &&
          lv < def.maxLevel &&
          shardCheck.can &&
          actions.onUnlockUpgradeHeroEquipmentWithShards
      );
      drawButton(ctx, hits, {
        id: `heq_upg_${eqId}`,
        x: cx + 12,
        y: btnY,
        w: isUnlocked ? halfW : cardW - 24,
        h: 32,
        label:
          lv >= def.maxLevel
            ? '已满级'
            : useShards
              ? `${!isUnlocked ? '碎片锻' : '碎片强'} ${shardCheck.shardsCost}片${shardCheck.dustCost > 0 ? `+${shardCheck.dustCost}尘` : ''}`
              : !isUnlocked
                ? `锻造 ${check.cost}尘`
                : `强化 ${check.cost}尘`,
        disabled: useShards ? !shardCheck.can : !check.can,
        fontSize: 11,
        bgTop: useShards ? '#e11d48' : '#d97706',
        bgBot: useShards ? '#881337' : '#92400e',
        border: useShards ? '#fda4af' : '#fde68a',
        onTap: () =>
          useShards
            ? actions.onUnlockUpgradeHeroEquipmentWithShards?.(eqId)
            : actions.onUnlockUpgradeHeroEquipment(eqId),
      });

      if (isUnlocked) {
        drawButton(ctx, hits, {
          id: `heq_eq_${eqId}`,
          x: cx + 18 + halfW,
          y: btnY,
          w: halfW,
          h: 32,
          label: isEquipped ? '卸下' : '穿戴',
          fontSize: 11,
          bgTop: isEquipped ? '#475569' : '#0284c7',
          bgBot: isEquipped ? '#1e293b' : '#075985',
          border: isEquipped ? '#94a3b8' : '#7dd3fc',
          onTap: () =>
            isEquipped
              ? actions.onUnequipHeroEquipment(activeHero, def.slot)
              : actions.onEquipHeroEquipment(activeHero, eqId),
        });
      }
    });
    return;
  }

  if (state.modal === 'expedition') {
    const exp = v.expeditionState;
    const dust = v.expeditionDust ?? 0;
    const eqShards = v.heroEquipmentShards ?? 0;
    const currentDiffMult =
      exp?.difficultyMultiplier ??
      getExpeditionDifficultyMultiplier(exp?.totalFloorsCleared ?? 0);
    const diffScaling = getExpeditionDifficultyScaling(currentDiffMult);
    const box = renderModalShell(
      ctx,
      m,
      '肉鸽地牢远征 · 幽冥古墟',
      `碎片 ${eqShards} · 星尘 ${dust} · ${
        exp && !exp.completed && !exp.failed
          ? `第 ${exp.currentFloor + 1}/6 层 · 难度 ${diffScaling.difficultyMultiplier.toFixed(2)}× · 蛮王 ${exp.heroKingHpPercent}% · 女皇 ${exp.heroQueenHpPercent}%`
          : '6 层递进连战地牢 · 精英强化塔防 · 首领掉神装碎片'
      }`,
      actions.onCloseModal,
      hits
    );

    drawButton(ctx, hits, {
      id: 'exp_open_eq',
      x: box.x + box.w - 154,
      y: box.y + 8,
      w: 100,
      h: 30,
      label: '👑 英雄神装',
      fontSize: 11,
      bgTop: '#7e22ce',
      bgBot: '#4c1d95',
      border: '#d8b4fe',
      onTap: () => actions.onOpenModal('hero_equipment'),
    });

    // Completed / Failed / Pre-Run View
    if (!exp || exp.completed || exp.failed) {
      const titleTxt = exp?.completed
        ? '🏆 地牢远征凯旋通关！'
        : exp?.failed
          ? '💀 远征军全军覆没'
          : '🧭 幽冥古墟 · 6 层递进远征';
      const descTxt = exp?.completed
        ? `已击破全部 ${exp.totalFloorsCleared} 层，累计 +${exp.totalDustEarned} 星尘 · +${exp.totalEquipmentShardsEarned ?? 0} 特殊神装碎片！`
        : exp?.failed
          ? `推进至 ${exp.totalFloorsCleared}/6 层，保留 +${exp.totalDustEarned} 星尘！`
          : '部队生还跨层继承 · 4-5层精英守卫强化塔 · 6层首领掉神装碎片';

      ctx.textAlign = 'center';
      ctx.fillStyle = exp?.completed ? '#fde047' : exp?.failed ? '#fca5a5' : '#fef3c7';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(titleTxt, box.x + box.w / 2, box.bodyY + 20);
      ctx.fillStyle = '#fde68a';
      ctx.font = '12px sans-serif';
      drawTruncatedLine(ctx, descTxt, box.x + box.w / 2, box.bodyY + 42, box.w - 30);

      // 6-floor escalating preview strip
      const previewItems = [
        { f: '第1层', t: '⚔️ 轻哨·2防' },
        { f: '第2层', t: '⚔️ 双翼·4防' },
        { f: '第3层', t: '⚔️ 十字·6防' },
        { f: '第4层', t: '🛡️ 精英·8防' },
        { f: '第5层', t: '🛡️ 精英·10防' },
        { f: '第6层', t: '👑 首领·+碎片' },
      ];
      const pw = Math.floor((box.w - 58) / 6);
      previewItems.forEach((it, idx) => {
        const px = box.x + 14 + idx * (pw + 6);
        fillPanel(ctx, px, box.bodyY + 64, pw, 72, '#1c120a', '#6e4723', 10, 1.5);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(it.f, px + pw / 2, box.bodyY + 86);
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 10px sans-serif';
        drawTruncatedLine(ctx, it.t, px + pw / 2, box.bodyY + 112, pw - 8);
      });

      drawButton(ctx, hits, {
        id: 'exp_start_run',
        x: box.x + box.w / 2 - 110,
        y: box.y + box.h - 54,
        w: 220,
        h: 40,
        label: exp ? '开启新一轮远征' : '踏上远征征途',
        fontSize: 14,
        bgTop: '#f59e0b',
        bgBot: '#b45309',
        border: '#fef08a',
        textColor: '#1c120a',
        onTap: actions.onStartExpeditionRun,
      });
      return;
    }

    // Active 6-floor branching dungeon map
    const mapTop = box.bodyY + 6;
    const mapBottom = box.y + box.h - 42;
    const mapH = mapBottom - mapTop;
    const floorCount = exp.floorOrder.length;
    const colGap = 10;
    const colW = Math.floor((box.w - 28 - colGap * (floorCount - 1)) / floorCount);
    const nodeCenters = new Map<string, { x: number; y: number }>();

    exp.floorOrder.forEach((ids, fIdx) => {
      const colX = box.x + 14 + fIdx * (colW + colGap);
      const slotH = Math.floor((mapH - 18) / ids.length);
      const nodeH = Math.min(62, slotH - 6);
      ids.forEach((id, bIdx) => {
        const ny = mapTop + 18 + bIdx * slotH + (slotH - nodeH) / 2;
        nodeCenters.set(id, { x: colX + colW / 2, y: ny + nodeH / 2 });
      });
    });

    // Draw connector lines
    ctx.save();
    for (const ids of exp.floorOrder) {
      for (const nid of ids) {
        const node = exp.nodes[nid];
        const from = nodeCenters.get(nid);
        if (!node || !from) continue;
        for (const nextId of node.connectedNextNodeIds) {
          const to = nodeCenters.get(nextId);
          const nextNode = exp.nodes[nextId];
          if (!to || !nextNode) continue;
          ctx.beginPath();
          ctx.moveTo(from.x + colW / 2 - 2, from.y);
          ctx.lineTo(to.x - colW / 2 + 2, to.y);
          ctx.strokeStyle =
            node.cleared && (nextNode.available || nextNode.cleared)
              ? '#fbbf24'
              : 'rgba(180, 120, 60, 0.45)';
          ctx.lineWidth = node.cleared && nextNode.available ? 2.5 : 1.5;
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    exp.floorOrder.forEach((ids, fIdx) => {
      const colX = box.x + 14 + fIdx * (colW + colGap);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(fIdx === 5 ? '★ 领主' : `第${fIdx + 1}层`, colX + colW / 2, mapTop + 8);

      const slotH = Math.floor((mapH - 18) / ids.length);
      const nodeH = Math.min(62, slotH - 6);
      ids.forEach((nid, bIdx) => {
        const node = exp.nodes[nid];
        if (!node) return;
        const ny = mapTop + 18 + bIdx * slotH + (slotH - nodeH) / 2;
        const isAvail = node.available && !node.cleared;
        const effectiveNode = node.cleared
          ? node
          : applyDifficultyMultiplierToNode(
              node,
              Math.max(node.difficultyMultiplier ?? 1, currentDiffMult)
            );
        const diffStats = getExpeditionNodeDifficultyStats(effectiveNode);
        const typeLabel =
          effectiveNode.type === 'boss'
            ? '👑 地牢首领'
            : effectiveNode.type === 'elite'
              ? '🛡️ 精英守卫'
              : '⚔️ 敌阵哨点';

        drawButton(ctx, hits, {
          id: `exp_node_${nid}`,
          x: colX,
          y: ny,
          w: colW,
          h: nodeH,
          label: typeLabel,
          sublabel: effectiveNode.cleared
            ? '✓ 已通关'
            : effectiveNode.type === 'boss'
              ? `+${effectiveNode.rewardEquipmentShards ?? 3}碎片·${diffStats.defenseCount}防`
              : isAvail
                ? `${(effectiveNode.difficultyMultiplier ?? 1).toFixed(2)}× · ${diffStats.defenseCount}防`
                : effectiveNode.type === 'elite' && effectiveNode.eliteTowerBuff
                  ? `塔伤+${effectiveNode.eliteTowerBuff.damageBonusPercent}%`
                  : `TH${effectiveNode.targetTH} · ${diffStats.defenseCount}防`,
          disabled: !isAvail,
          fontSize: 10,
          bgTop: effectiveNode.cleared
            ? '#1e293b'
            : isAvail
              ? '#d97706'
              : effectiveNode.type === 'boss'
                ? '#3b0d19'
                : effectiveNode.type === 'elite'
                  ? '#0f2740'
                  : '#24170d',
          bgBot: effectiveNode.cleared
            ? '#0f172a'
            : isAvail
              ? '#92400e'
              : effectiveNode.type === 'boss'
                ? '#1f070e'
                : effectiveNode.type === 'elite'
                  ? '#091829'
                  : '#180f08',
          border: effectiveNode.cleared
            ? '#34d399'
            : isAvail
              ? '#fef08a'
              : effectiveNode.type === 'boss'
                ? '#be123c'
                : effectiveNode.type === 'elite'
                  ? '#0284c7'
                  : '#4a311b',
          textColor: effectiveNode.cleared ? '#a7f3d0' : isAvail ? '#fffbeb' : '#cbd5e1',
          onTap: () => {
            actions.onSelectExpeditionBattle(effectiveNode);
          },
        });
      });
    });

    const totalArmy = Object.values(exp.expeditionArmy).reduce((a, b) => a + b, 0);
    const totalSp = Object.values(exp.expeditionSpells ?? {}).reduce((a, b) => a + b, 0);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 11px sans-serif';
    drawTruncatedLine(
      ctx,
      `难度 ${diffScaling.difficultyMultiplier.toFixed(2)}× (+${diffScaling.bonusPercent}%攻血/收益) · 部队 ${totalArmy} · 法术 ${totalSp}`,
      box.x + 14,
      box.y + box.h - 22,
      box.w - 140
    );

    drawButton(ctx, hits, {
      id: 'exp_abandon',
      x: box.x + box.w - 110,
      y: box.y + box.h - 34,
      w: 96,
      h: 26,
      label: '撤退放弃',
      fontSize: 10,
      bgTop: '#991b1b',
      bgBot: '#450a0a',
      border: '#f87171',
      onTap: actions.onAbandonExpeditionRun,
    });
    return;
  }
}

function renderClanWarScoutHUD(
  ctx: CanvasRenderingContext2D,
  m: UILayoutMetrics,
  target: ClanWarParticipant,
  actions: WechatUIActions,
  hits: HitRegion[]
): void {
  const rl = getResponsiveLayout(m);
  const exitW = rl.compact ? 94 : 114;
  const infoW = Math.min(430, Math.max(170, rl.topRight - rl.left - exitW - 10));

  fillPanel(ctx, rl.left, rl.top, infoW, 44, 'rgba(30, 27, 75, 0.94)', '#38bdf8', 10);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#bae6fd';
  ctx.font = `bold ${rl.compact ? 11 : 12}px sans-serif`;
  drawTruncatedLine(
    ctx,
    `战前侦察：#${target.rank} ${target.name} (TH${target.thLevel})`,
    rl.left + 12,
    rl.top + 14,
    infoW - 22
  );
  ctx.fillStyle = '#fde68a';
  ctx.font = `${rl.compact ? 10 : 11}px sans-serif`;
  drawTruncatedLine(
    ctx,
    `防御战力 ${target.defensePower} · 敌方隐形陷阱已隐藏`,
    rl.left + 12,
    rl.top + 31,
    infoW - 22
  );

  drawButton(ctx, hits, {
    id: 'cw_scout_exit',
    x: rl.topRight - exitW,
    y: rl.top + 2,
    w: exitW,
    h: 40,
    label: '返回部落战',
    fontSize: rl.compact ? 11 : 12,
    bgTop: '#ea580c',
    bgBot: '#9a3412',
    border: '#fed7aa',
    onTap: actions.onExitClanWarScout,
  });
}

function renderReplayHUD(
  ctx: CanvasRenderingContext2D,
  m: UILayoutMetrics,
  state: WechatUIState,
  actions: WechatUIActions,
  hits: HitRegion[]
): void {
  const pb = state.replayPlayback;
  if (!pb) return;
  const b = pb.battle;
  const rl = getResponsiveLayout(m);
  const exitW = rl.compact ? 92 : 112;
  const infoW = Math.min(270, Math.max(165, rl.topRight - rl.left - exitW - 10));

  fillPanel(ctx, rl.left, rl.top, infoW, 44, 'rgba(15, 23, 42, 0.92)', '#38bdf8', 10);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#bae6fd';
  ctx.font = `bold ${rl.compact ? 11 : 12}px sans-serif`;
  drawTruncatedLine(ctx, `回放 · ${b.targetName} (TH${b.targetTH})`, rl.left + 10, rl.top + 14, infoW - 20);
  ctx.fillStyle = '#fbbf24';
  drawTruncatedLine(
    ctx,
    `★ ${b.stars}/3 · ${b.destructionPercent}% · ${b.elapsedSec.toFixed(1)}s / ${pb.replay.exactDurationSec.toFixed(1)}s`,
    rl.left + 10,
    rl.top + 32,
    infoW - 20
  );

  drawButton(ctx, hits, {
    id: 'rep_exit',
    x: rl.topRight - exitW,
    y: rl.top + 2,
    w: exitW,
    h: 38,
    label: state.replayReturnModal === 'clan_war' ? '返回部落战' : '返回村庄',
    fontSize: rl.compact ? 11 : 12,
    bgTop: '#dc2626',
    bgBot: '#991b1b',
    border: '#fca5a5',
    onTap: actions.onExitReplay,
  });

  const dockW = Math.min(300, rl.usableW - 8);
  const dockH = rl.compact ? 42 : 46;
  const dockY = rl.bottom - dockH - 2;
  const dockX = rl.left + (rl.usableW - dockW) / 2;
  fillPanel(ctx, dockX, dockY, dockW, dockH, 'rgba(15, 23, 42, 0.92)', '#38bdf8', 12);

  const gap = 6;
  const btnW = Math.floor((dockW - 16 - gap * 2) / 3);
  const btnH = dockH - 12;

  drawButton(ctx, hits, {
    id: 'rep_pause',
    x: dockX + 8,
    y: dockY + 6,
    w: btnW,
    h: btnH,
    label: pb.finished ? '已结束' : pb.paused ? '▶ 继续' : '⏸ 暂停',
    disabled: pb.finished,
    fontSize: rl.compact ? 11 : 12,
    bgTop: '#0284c7',
    bgBot: '#075985',
    onTap: actions.onToggleReplayPause,
  });
  drawButton(ctx, hits, {
    id: 'rep_speed',
    x: dockX + 8 + (btnW + gap),
    y: dockY + 6,
    w: btnW,
    h: btnH,
    label: `倍速 ${pb.speed}x`,
    fontSize: rl.compact ? 11 : 12,
    bgTop: '#d97706',
    bgBot: '#92400e',
    onTap: actions.onCycleReplaySpeed,
  });
  drawButton(ctx, hits, {
    id: 'rep_restart',
    x: dockX + 8 + (btnW + gap) * 2,
    y: dockY + 6,
    w: btnW,
    h: btnH,
    label: '↺ 重播',
    fontSize: rl.compact ? 11 : 12,
    bgTop: '#047857',
    bgBot: '#064e3b',
    onTap: actions.onRestartReplay,
  });
}

function renderNightRaidHUD(
  ctx: CanvasRenderingContext2D,
  m: UILayoutMetrics,
  state: WechatUIState,
  actions: WechatUIActions,
  hits: HitRegion[]
): void {
  const b = state.battle;
  const cfg = b?.nightRaidConfig;
  if (!b || !cfg) return;

  const rl = getResponsiveLayout(m);
  const endW = rl.compact ? 72 : 82;
  const infoW = Math.min(276, Math.max(165, rl.topRight - rl.left - endW - 10));

  fillPanel(ctx, rl.left, rl.top, infoW, 44, 'rgba(30, 27, 75, 0.94)', '#818cf8', 10);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e0e7ff';
  ctx.font = `bold ${rl.compact ? 11 : 12}px sans-serif`;
  drawTruncatedLine(
    ctx,
    `夜袭第 ${cfg.currentWave}/${cfg.totalWaves} 波 · ${cfg.stageName}`,
    rl.left + 10,
    rl.top + 14,
    infoW - 20
  );
  ctx.fillStyle = '#fde047';
  const alive = b.troops.filter((t) => !t.dead && !t.defendingTeam).length + cfg.pendingSpawns.length;
  drawTruncatedLine(
    ctx,
    cfg.waveState === 'countdown'
      ? `倒计时 ${cfg.waveCountdownSec.toFixed(1)}s · 剩余时间 ${formatSecLabel(b.timeRemainingSec)}`
      : `来袭余敌 ${alive} · 击败 ${cfg.totalInvadersKilled} · ${formatSecLabel(b.timeRemainingSec)}`,
    rl.left + 10,
    rl.top + 32,
    infoW - 20
  );

  // Next wave preview pill (only when space fits cleanly without colliding with end button)
  const stageDef = NIGHT_RAID_STAGES.find((s) => s.id === cfg.stageId);
  const nextWaveDef = stageDef?.waves.find((w) => w.waveNumber === cfg.currentWave + 1);
  const previewX = rl.left + infoW + 8;
  const previewAvailW = rl.topRight - endW - 8 - previewX;
  if (nextWaveDef && previewAvailW >= 145) {
    const previewW = Math.min(220, previewAvailW);
    const preview = previewWaveComposition(nextWaveDef)
      .map((g) => `${g.label}×${g.count}`)
      .join(' ');
    fillPanel(ctx, previewX, rl.top, previewW, 40, 'rgba(30, 27, 75, 0.9)', '#6366f1', 10);
    ctx.fillStyle = '#c7d2fe';
    ctx.font = '10px sans-serif';
    ctx.fillText('下波预告', previewX + 10, rl.top + 13);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 11px sans-serif';
    drawTruncatedLine(ctx, preview, previewX + 10, rl.top + 29, previewW - 20);
  }

  drawButton(ctx, hits, {
    id: 'battle_end',
    x: rl.topRight - endW,
    y: rl.top + 2,
    w: endW,
    h: 36,
    label: '结束防守',
    fontSize: rl.compact ? 11 : 12,
    bgTop: '#dc2626',
    bgBot: '#991b1b',
    border: '#fca5a5',
    onTap: actions.onEndBattleEarly,
  });

  // Tactical skills dock
  const dockW = Math.min(412, rl.usableW - 8);
  const dockH = rl.compact ? 48 : 54;
  const dockX = rl.left + (rl.usableW - dockW) / 2;
  const dockY = rl.bottom - dockH - 2;
  fillPanel(ctx, dockX, dockY, dockW, dockH, 'rgba(15, 23, 42, 0.92)', '#6366f1', 12);

  const skills = [
    {
      id: 'nr_sk_lightning',
      label: cfg.selectedTacticalSkill === 'lightning' ? '⚡ 点击落雷' : '⚡ 战术雷电',
      cd: cfg.skillLightningCooldown,
      onTap: actions.onNightRaidSelectLightning,
      active: cfg.selectedTacticalSkill === 'lightning',
    },
    {
      id: 'nr_sk_overdrive',
      label: '🔥 防御超载',
      cd: cfg.skillOverdriveCooldown,
      onTap: actions.onNightRaidOverdrive,
      active: cfg.overdriveActiveTimer > 0,
    },
    {
      id: 'nr_sk_repair',
      label: '🛠 紧急维修',
      cd: cfg.skillRepairCooldown,
      onTap: actions.onNightRaidRepair,
      active: false,
    },
    {
      id: 'nr_sk_militia',
      label: '🛡 召唤民兵',
      cd: cfg.skillMilitiaCooldown,
      onTap: actions.onNightRaidMilitia,
      active: false,
    },
  ];
  const gap = rl.compact ? 4 : 6;
  const btnW = Math.floor((dockW - 14 - gap * (skills.length - 1)) / skills.length);
  skills.forEach((sk, idx) => {
    const ready = sk.cd <= 0.01;
    drawButton(ctx, hits, {
      id: sk.id,
      x: dockX + 7 + idx * (btnW + gap),
      y: dockY + 6,
      w: btnW,
      h: dockH - 12,
      label: sk.label,
      sublabel: ready ? (sk.active ? '已激活' : '就绪') : `冷却 ${Math.ceil(sk.cd)}s`,
      disabled: !ready && !sk.active,
      bgTop: sk.active ? '#f59e0b' : '#312e81',
      bgBot: sk.active ? '#b45309' : '#1e1b4b',
      border: sk.active ? '#fde68a' : '#818cf8',
      textColor: sk.active ? '#1c120a' : '#e0e7ff',
      fontSize: rl.compact ? 10 : 11,
      onTap: sk.onTap,
    });
  });

  if (state.screen === 'gameover' && b.result) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(0, 0, m.width, m.height);
    const rw = Math.min(400, rl.usableW - 12);
    const rh = Math.min(240, rl.usableH - 12);
    const rx = rl.left + (rl.usableW - rw) / 2;
    const ry = rl.top + (rl.usableH - rh) / 2;
    fillPanel(ctx, rx, ry, rw, rh, '#1e1b4b', b.result.victory ? '#818cf8' : '#ef4444', 18, 3);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = b.result.victory ? '#fde047' : '#fca5a5';
    ctx.font = `bold ${rh < 210 ? 20 : 24}px sans-serif`;
    drawTruncatedLine(ctx, b.result.victory ? '守夜大捷！' : '大本营失守', rx + rw / 2, ry + rh * 0.19, rw - 24);
    ctx.fillStyle = '#e0e7ff';
    ctx.font = `bold ${rh < 210 ? 14 : 16}px sans-serif`;
    drawTruncatedLine(
      ctx,
      `★ ${b.result.stars}/3 星 · 击退 ${cfg.totalInvadersKilled} 名来袭哥布林`,
      rx + rw / 2,
      ry + rh * 0.38,
      rw - 24
    );
    ctx.fillStyle = '#fde68a';
    ctx.font = `bold ${rh < 210 ? 12 : 14}px sans-serif`;
    const nrShardHint = b.result.victory ? ' · +5 圣徽' : '';
    drawTruncatedLine(
      ctx,
      `奖励 +${b.result.lootGold} 金币 · +${b.result.lootElixir} 圣水${b.result.victory ? ` · +${cfg.rewardGems} 宝石` : ''}${nrShardHint}`,
      rx + rw / 2,
      ry + rh * 0.54,
      rw - 24
    );

    const retBtnW = Math.min(180, rw - 40);
    const retBtnH = rh < 210 ? 38 : 46;
    drawButton(ctx, hits, {
      id: 'battle_return_home',
      x: rx + rw / 2 - retBtnW / 2,
      y: ry + rh - retBtnH - 18,
      w: retBtnW,
      h: retBtnH,
      label: '返回村庄',
      bgTop: '#f59e0b',
      bgBot: '#b45309',
      border: '#fde68a',
      textColor: '#1c120a',
      onTap: actions.onReturnHomeFromBattle,
    });
  }
}

function renderBattleHUD(
  ctx: CanvasRenderingContext2D,
  m: UILayoutMetrics,
  state: WechatUIState,
  actions: WechatUIActions,
  hits: HitRegion[]
): void {
  if (state.replayPlayback) {
    renderReplayHUD(ctx, m, state, actions, hits);
    return;
  }
  const b = state.battle;
  if (!b) return;
  if (b.isNightRaid) {
    renderNightRaidHUD(ctx, m, state, actions, hits);
    return;
  }

  const rl = getResponsiveLayout(m);
  const endW = rl.compact ? 66 : 78;
  const spdW = rl.compact ? 42 : 48;
  const lootRight = rl.topRight - endW - spdW - 12;
  const hasDarkLoot = (b.totalLootDarkElixir ?? 0) > 0;
  const idealLootW = hasDarkLoot ? 236 : 168;
  const availForTopPanels = Math.max(176, lootRight - rl.left - 8);
  const fitsIdeal = availForTopPanels >= 224 + idealLootW;
  const lootW = fitsIdeal
    ? idealLootW
    : Math.min(
        idealLootW,
        Math.max(hasDarkLoot ? 136 : 102, Math.floor(availForTopPanels * (hasDarkLoot ? 0.48 : 0.40)))
      );
  const infoW = fitsIdeal ? 224 : Math.max(112, availForTopPanels - lootW);

  // Top-left target + destruction
  fillPanel(ctx, rl.left, rl.top, infoW, 44, 'rgba(42, 28, 17, 0.92)', b.isClanWar ? '#ea580c' : '#7c5329', 10);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = `bold ${rl.compact ? 11 : 12}px sans-serif`;
  const modeTag = b.isTrial
    ? '[试炼] '
    : b.isClanWar
      ? '[部落战] '
      : b.isFriendlyChallenge
        ? '[友谊战] '
        : '';
  drawTruncatedLine(ctx, `${modeTag}${b.targetName} (TH${b.targetTH})`, rl.left + 10, rl.top + 14, infoW - 18);
  ctx.fillStyle = '#fbbf24';
  ctx.font = `bold ${rl.compact ? 11 : 12}px sans-serif`;
  drawTruncatedLine(
    ctx,
    `★ ${b.stars}/3 · 摧毁 ${b.destructionPercent}% · ${Math.ceil(b.timeRemainingSec)}s`,
    rl.left + 10,
    rl.top + 32,
    infoW - 18
  );

  // Top-right loot + 1x/2x speed + end battle
  const lx = lootRight - lootW;
  fillPanel(ctx, lx, rl.top, lootW, 40, 'rgba(42, 28, 17, 0.92)', '#7c5329', 10);
  const slotCount = hasDarkLoot ? 3 : 2;
  const slotW = (lootW - 14) / slotCount;
  const iconR = rl.compact ? 6 : 7;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${rl.compact ? 11 : 12}px sans-serif`;

  const sx0 = lx + 8;
  drawGoldCoinIcon(ctx, sx0 + iconR, rl.top + 20, iconR);
  ctx.fillStyle = '#fde68a';
  drawTruncatedLine(ctx, `${b.lootGold}`, sx0 + iconR * 2 + 4, rl.top + 20, slotW - iconR * 2 - 6);

  const sx1 = sx0 + slotW;
  drawElixirDropIcon(ctx, sx1 + iconR, rl.top + 20, iconR);
  ctx.fillStyle = '#f5d0fe';
  drawTruncatedLine(ctx, `${b.lootElixir}`, sx1 + iconR * 2 + 4, rl.top + 20, slotW - iconR * 2 - 6);

  if (hasDarkLoot) {
    const sx2 = sx0 + slotW * 2;
    drawDarkElixirIcon(ctx, sx2 + iconR, rl.top + 20, iconR);
    ctx.fillStyle = '#d8b4fe';
    drawTruncatedLine(ctx, `${b.lootDarkElixir ?? 0}`, sx2 + iconR * 2 + 4, rl.top + 20, slotW - iconR * 2 - 6);
  }

  drawButton(ctx, hits, {
    id: 'battle_speed',
    x: rl.topRight - endW - spdW - 6,
    y: rl.top + 2,
    w: spdW,
    h: 36,
    label: `${state.battleSpeed}×`,
    fontSize: rl.compact ? 11 : 12,
    bgTop: state.battleSpeed === 2 ? '#f59e0b' : '#4a311c',
    bgBot: state.battleSpeed === 2 ? '#b45309' : '#26180d',
    border: state.battleSpeed === 2 ? '#fef08a' : '#8d6134',
    textColor: state.battleSpeed === 2 ? '#1c120a' : '#fef3c7',
    onTap: actions.onToggleBattleSpeed,
  });

  drawButton(ctx, hits, {
    id: 'battle_end',
    x: rl.topRight - endW,
    y: rl.top + 2,
    w: endW,
    h: 36,
    label: '结束战斗',
    fontSize: rl.compact ? 11 : 12,
    bgTop: '#dc2626',
    bgBot: '#991b1b',
    border: '#fca5a5',
    onTap: actions.onEndBattleEarly,
  });

  // Live garrison / overload / combo / combat alert banner
  if (state.screen === 'playing') {
    const hasGarrison = (b.enemyGarrison?.length ?? 0) > 0;
    const aliveDefenders = b.troops.filter(
      (t) => !t.dead && t.defendingTeam && !t.id.startsWith('militia_')
    ).length;
    const comboCount = b.comboCount ?? 0;
    const statusParts: string[] = [];
    if (hasGarrison) {
      statusParts.push(
        !b.enemyGarrisonReleased
          ? `🛡 守军埋伏(${b.enemyGarrison?.length ?? 0})`
          : aliveDefenders > 0
            ? `⚔ 守军余${aliveDefenders}`
            : '✓ 守军已溃'
      );
    }
    if ((b.defenseOverdriveTimer ?? 0) > 0) {
      statusParts.push(`🔥 超载 ${Math.ceil(b.defenseOverdriveTimer ?? 0)}s`);
    }
    if (comboCount >= 2) {
      statusParts.push(`连破×${comboCount}`);
    }
    let nextStripY = rl.top + (rl.compact ? 47 : 50);
    if (statusParts.length > 0) {
      const stripText = statusParts.join(' · ');
      const stripW = Math.min(rl.usableW - 24, Math.max(150, stripText.length * 10 + 26));
      const stripX = rl.left + (rl.usableW - stripW) / 2;
      fillPanel(
        ctx,
        stripX,
        nextStripY,
        stripW,
        24,
        aliveDefenders > 0 || (b.defenseOverdriveTimer ?? 0) > 0
          ? 'rgba(127, 29, 29, 0.9)'
          : 'rgba(28, 19, 11, 0.88)',
        aliveDefenders > 0 ? '#f97316' : '#a16207',
        8,
        1.2
      );
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fef3c7';
      ctx.font = `bold ${rl.compact ? 10 : 11}px sans-serif`;
      drawTruncatedLine(ctx, stripText, rl.left + rl.usableW / 2, nextStripY + 12, stripW - 16);
      nextStripY += 28;
    }
    if (b.combatBanner && !state.toastText) {
      const bw = Math.min(370, rl.usableW - 16);
      const bx = rl.left + (rl.usableW - bw) / 2;
      const borderCol =
        b.combatBanner.tone === 'warning'
          ? '#fb923c'
          : b.combatBanner.tone === 'surge'
            ? '#fde047'
            : '#f59e0b';
      const fillCol =
        b.combatBanner.tone === 'warning' ? 'rgba(124, 45, 18, 0.94)' : 'rgba(42, 28, 17, 0.94)';
      fillPanel(ctx, bx, nextStripY, bw, 28, fillCol, borderCol, 9, 1.5);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fef3c7';
      ctx.font = `bold ${rl.compact ? 10 : 12}px sans-serif`;
      drawTruncatedLine(ctx, b.combatBanner.text, rl.left + rl.usableW / 2, nextStripY + 14, bw - 18);
    }
  }

  // Bottom deployment dock (Troops + Reinforcements + Heroes + Spells)
  interface DockCardItem {
    id: string;
    label: string;
    sublabel: string;
    disabled: boolean;
    selected: boolean;
    progressRatio?: number;
    bgTop: string;
    bgBot: string;
    border: string;
    textColor: string;
    onTap: () => void;
  }

  const dockItems: DockCardItem[] = [];

  for (const t of TROOP_ORDER) {
    const avail = b.availableTroops[t] ?? 0;
    const dep = b.troopsDeployed[t] ?? 0;
    if (avail > 0 || dep > 0) {
      const selected = b.selectedCard?.kind === 'troop' && b.selectedCard.type === t;
      dockItems.push({
        id: `bcard_troop_${t}`,
        label: TROOP_CATALOG[t].name,
        sublabel: `×${avail}`,
        disabled: avail <= 0,
        selected,
        bgTop: selected ? '#f59e0b' : '#3a2717',
        bgBot: selected ? '#b45309' : '#1c120a',
        border: selected ? '#fef08a' : '#6e4723',
        textColor: selected ? '#1c120a' : '#fef3c7',
        onTap: () => actions.onSelectBattleCard({ kind: 'troop', type: t }),
      });
    }
  }

  for (const t of TROOP_ORDER) {
    const avail = b.availableReinforcements[t] ?? 0;
    const dep = b.reinforcementsDeployed[t] ?? 0;
    if (avail > 0 || dep > 0) {
      const selected = b.selectedCard?.kind === 'reinforcement' && b.selectedCard.type === t;
      dockItems.push({
        id: `bcard_reinforcement_${t}`,
        label: `援·${TROOP_CATALOG[t].name}`,
        sublabel: `×${avail}`,
        disabled: avail <= 0,
        selected,
        bgTop: selected ? '#38bdf8' : '#173049',
        bgBot: selected ? '#0284c7' : '#0f2235',
        border: selected ? '#fef08a' : '#38bdf8',
        textColor: selected ? '#1c120a' : '#fef3c7',
        onTap: () => actions.onSelectBattleCard({ kind: 'reinforcement', type: t }),
      });
    }
  }

  if (b.hasHeroKing) {
    const deployed = Boolean(b.heroKingDeployed);
    const usedAbility = Boolean(b.heroKingAbilityUsed);
    const selected = b.selectedCard?.kind === 'hero' && b.selectedCard.heroType === 'barbarian_king';
    dockItems.push({
      id: 'bcard_hero_king',
      label: deployed ? (usedAbility ? '铁拳已用' : '⚡ 铁拳') : '👑 蛮王',
      sublabel: deployed ? `Lv.${b.heroKingLevel ?? 1}` : '出战',
      disabled: deployed && usedAbility,
      selected: !deployed && selected,
      bgTop: deployed ? '#ea580c' : selected ? '#facc15' : '#78350f',
      bgBot: deployed ? '#9a3412' : selected ? '#ca8a04' : '#451a03',
      border: '#fde047',
      textColor: selected && !deployed ? '#1c120a' : '#fef3c7',
      onTap: () =>
        deployed
          ? actions.onActivateHeroAbility('barbarian_king')
          : actions.onSelectBattleCard({ kind: 'hero', heroType: 'barbarian_king' }),
    });
  }

  if (b.hasHeroQueen) {
    const deployed = Boolean(b.heroQueenDeployed);
    const usedAbility = Boolean(b.heroQueenAbilityUsed);
    const selected = b.selectedCard?.kind === 'hero' && b.selectedCard.heroType === 'archer_queen';
    dockItems.push({
      id: 'bcard_hero_queen',
      label: deployed ? (usedAbility ? '披风已用' : '✨ 披风') : '🏹 女皇',
      sublabel: deployed ? `Lv.${b.heroQueenLevel ?? 1}` : '出战',
      disabled: deployed && usedAbility,
      selected: !deployed && selected,
      bgTop: deployed ? '#c026d3' : selected ? '#e879f9' : '#581c87',
      bgBot: deployed ? '#701a75' : selected ? '#9333ea' : '#3b0764',
      border: '#f0abfc',
      textColor: selected && !deployed ? '#1c120a' : '#fef3c7',
      onTap: () =>
        deployed
          ? actions.onActivateHeroAbility('archer_queen')
          : actions.onSelectBattleCard({ kind: 'hero', heroType: 'archer_queen' }),
    });
  }

  for (const s of SPELL_ORDER) {
    const avail = b.availableSpells[s] ?? 0;
    const used = b.spellsUsed[s] ?? 0;
    if (avail > 0 || used > 0) {
      const selected = b.selectedCard?.kind === 'spell' && b.selectedCard.type === s;
      dockItems.push({
        id: `bcard_spell_${s}`,
        label: SPELL_CATALOG[s].name,
        sublabel: `×${avail}`,
        disabled: avail <= 0,
        selected,
        bgTop: selected ? '#c084fc' : '#2e1065',
        bgBot: selected ? '#7e22ce' : '#1e1b4b',
        border: selected ? '#fef08a' : '#a855f7',
        textColor: selected ? '#1c120a' : '#fef3c7',
        onTap: () => actions.onSelectBattleCard({ kind: 'spell', type: s }),
      });
    }
  }

  const flareCd = b.flareCooldownSec ?? 0;
  const flareSelected = b.selectedCard?.kind === 'flare';
  dockItems.push({
    id: 'bcard_flare',
    label: flareCd > 0 ? `信号 ${Math.ceil(flareCd)}s` : '🎯 集火弹',
    sublabel: flareCd > 0 ? '冷却中' : flareSelected ? '点战场' : '引导',
    disabled: flareCd > 0,
    selected: flareSelected,
    bgTop: flareSelected ? '#f97316' : '#431407',
    bgBot: flareSelected ? '#c2410c' : '#270b02',
    border: flareSelected ? '#fef08a' : '#fb923c',
    textColor: flareSelected ? '#fff7ed' : '#fed7aa',
    onTap: () => actions.onSelectBattleCard({ kind: 'flare' }),
  });

  const momentum = Math.max(0, Math.min(100, Math.floor(b.momentum ?? 0)));
  const warCryReady = momentum >= 100 && b.phase !== 'ended';
  dockItems.push({
    id: 'bcard_warcry',
    label: warCryReady ? '📣 战吼!' : '📣 战吼',
    sublabel: warCryReady ? '爆发!' : `${momentum}%`,
    disabled: false,
    selected: warCryReady,
    progressRatio: warCryReady ? undefined : momentum / 100,
    bgTop: warCryReady ? '#facc15' : '#2b1b0f',
    bgBot: warCryReady ? '#d97706' : '#180f08',
    border: warCryReady ? '#fef9c3' : '#78502a',
    textColor: warCryReady ? '#1c120a' : '#fde68a',
    onTap: actions.onActivateWarCry,
  });

  if (b.hasHeroKing && b.hasHeroQueen) {
    const synCharge = Math.max(0, Math.min(100, Math.floor(b.dualHeroSynergyCharge ?? 0)));
    const synReady = synCharge >= 100 && b.phase === 'fighting';
    dockItems.push({
      id: 'bcard_dual_synergy',
      label: synReady ? '⚡ 王权风暴!' : '👑 合体技',
      sublabel: synReady ? '爆发!' : `${synCharge}%`,
      disabled: false,
      selected: synReady,
      progressRatio: synReady ? undefined : synCharge / 100,
      bgTop: synReady ? '#a855f7' : '#2b1842',
      bgBot: synReady ? '#6b21a8' : '#180d26',
      border: synReady ? '#fef08a' : '#7e22ce',
      textColor: synReady ? '#fef9c3' : '#e9d5ff',
      onTap: actions.onActivateDualHeroSynergy,
    });
  }

  const len = Math.max(1, dockItems.length);
  const cardGap = len > 9 || rl.compact ? 4 : 6;
  const innerPad = 14;
  const maxDockW = rl.usableW - 4;
  const cardW = Math.max(30, Math.min(82, Math.floor((maxDockW - innerPad - (len - 1) * cardGap) / len)));
  const dockW = len * cardW + (len - 1) * cardGap + innerPad;
  const dockX = rl.left + (rl.usableW - dockW) / 2;
  const dockH = rl.compact ? 48 : 54;
  const dockY = rl.bottom - dockH - 2;
  fillPanel(ctx, dockX, dockY, dockW, dockH, 'rgba(28, 18, 10, 0.92)', '#7c5329', 12);

  dockItems.forEach((c, idx) => {
    drawButton(ctx, hits, {
      id: c.id,
      x: dockX + innerPad / 2 + idx * (cardW + cardGap),
      y: dockY + 6,
      w: cardW,
      h: dockH - 12,
      label: c.label,
      sublabel: c.sublabel,
      disabled: c.disabled,
      progressRatio: c.progressRatio,
      bgTop: c.bgTop,
      bgBot: c.bgBot,
      border: c.border,
      textColor: c.textColor,
      fontSize: cardW < 52 ? 9 : cardW < 64 ? 10 : 12,
      onTap: c.onTap,
    });
  });

  // Battle result overlay
  if (state.screen === 'gameover' && b.result) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(0, 0, m.width, m.height);
    const rw = Math.min(420, rl.usableW - 12);
    const rh = Math.min(240, rl.usableH - 12);
    const rx = rl.left + (rl.usableW - rw) / 2;
    const ry = rl.top + (rl.usableH - rh) / 2;
    fillPanel(ctx, rx, ry, rw, rh, '#2a1c11', b.result.victory ? '#f59e0b' : '#ef4444', 18, 3);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = b.result.victory ? '#fcd34d' : '#fca5a5';
    ctx.font = `bold ${rh < 210 ? 20 : 24}px sans-serif`;
    drawTruncatedLine(
      ctx,
      b.result.isFriendlyChallenge
        ? '友谊战演练结束'
        : b.result.isTrial
          ? b.result.victory
            ? '试炼秘境通关！'
            : '试炼挑战惜败'
          : b.result.victory
            ? '战斗胜利！'
            : '惜败撤退',
      rx + rw / 2,
      ry + rh * 0.18,
      rw - 24
    );

    ctx.fillStyle = '#fef3c7';
    ctx.font = `bold ${rh < 210 ? 14 : 16}px sans-serif`;
    drawTruncatedLine(
      ctx,
      `★ ${b.result.stars}/3 星 · 摧毁度 ${b.result.destructionPercent}%`,
      rx + rw / 2,
      ry + rh * 0.36,
      rw - 24
    );
    ctx.fillStyle = '#fde68a';
    ctx.font = `bold ${rh < 210 ? 12 : 13}px sans-serif`;
    const shardSuffix =
      (b.result.rewardRelicShards ?? 0) > 0 ? ` · +${b.result.rewardRelicShards} 圣徽` : '';
    const dustSuffix =
      (b.result.rewardDust ?? 0) > 0 ? ` · +${b.result.rewardDust} 星尘` : '';
    const eqShardSuffix =
      (b.result.rewardEquipmentShards ?? 0) > 0
        ? ` · +${b.result.rewardEquipmentShards} 神装碎片`
        : '';
    drawTruncatedLine(
      ctx,
      b.result.isFriendlyChallenge
        ? '切磋演练 · 零战损不扣减资源'
        : b.result.isTrial
          ? `零战损 · +${b.result.lootGold}金 +${b.result.lootElixir}水${shardSuffix}`
          : `掠夺 +${b.result.lootGold} 金 · +${b.result.lootElixir} 水${(b.result.lootDarkElixir ?? 0) > 0 ? ` · +${b.result.lootDarkElixir} 黑油` : ''}${shardSuffix}${dustSuffix}${eqShardSuffix}`,
      rx + rw / 2,
      ry + rh * 0.52,
      rw - 24
    );

    const nextExpNode =
      b.isExpedition && b.result.victory
        ? getNextExpeditionChallengeNode(state.village.expeditionState)
        : null;
    const retBtnH = rh < 210 ? 38 : 44;

    if (nextExpNode) {
      ctx.fillStyle = '#6ee7b7';
      ctx.font = `bold ${rh < 210 ? 11 : 12}px sans-serif`;
      drawTruncatedLine(
        ctx,
        `即将自动跳转下一挑战：${nextExpNode.name}`,
        rx + rw / 2,
        ry + rh * 0.67,
        rw - 24
      );
      const halfW = Math.min(155, Math.floor((rw - 44) / 2));
      drawButton(ctx, hits, {
        id: 'battle_return_home',
        x: rx + rw / 2 - halfW - 6,
        y: ry + rh - retBtnH - 16,
        w: halfW,
        h: retBtnH,
        label: '返回总览',
        bgTop: '#334155',
        bgBot: '#1e293b',
        border: '#94a3b8',
        textColor: '#f8fafc',
        onTap: actions.onReturnHomeFromBattle,
      });
      drawButton(ctx, hits, {
        id: 'battle_next_expedition',
        x: rx + rw / 2 + 6,
        y: ry + rh - retBtnH - 16,
        w: halfW,
        h: retBtnH,
        label: `立即挑战第 ${nextExpNode.floor + 1} 层`,
        bgTop: '#10b981',
        bgBot: '#047857',
        border: '#a7f3d0',
        textColor: '#052e16',
        onTap: actions.onContinueExpeditionBattle,
      });
    } else {
      const retBtnW = Math.min(180, rw - 40);
      drawButton(ctx, hits, {
        id: 'battle_return_home',
        x: rx + rw / 2 - retBtnW / 2,
        y: ry + rh - retBtnH - 18,
        w: retBtnW,
        h: retBtnH,
        label: b.isExpedition ? '返回远征总览' : b.isClanWar ? '返回部落战' : '返回村庄',
        bgTop: '#f59e0b',
        bgBot: '#b45309',
        border: '#fde68a',
        textColor: '#1c120a',
        onTap: actions.onReturnHomeFromBattle,
      });
    }
  }
}

export function renderWechatUI(
  ctx: CanvasRenderingContext2D,
  metrics: UILayoutMetrics,
  state: WechatUIState,
  actions: WechatUIActions
): HitRegion[] {
  const hits: HitRegion[] = [];

  if (state.screen === 'title') {
    renderTitleOverlay(ctx, metrics, state, actions, hits);
  } else if (state.scoutingWarTarget) {
    renderClanWarScoutHUD(ctx, metrics, state.scoutingWarTarget, actions, hits);
  } else if (state.mode === 'battle') {
    renderBattleHUD(ctx, metrics, state, actions, hits);
  } else {
    renderVillageTopAndDock(ctx, metrics, state, actions, hits);
    if (state.modal !== 'none') {
      renderActiveModal(ctx, metrics, state, actions, hits);
    }
  }

  if (state.toastText) {
    const rl = getResponsiveLayout(metrics);
    const tw = Math.min(360, rl.usableW - 16);
    const tx = rl.left + (rl.usableW - tw) / 2;
    const ty = rl.top + (rl.compact ? 44 : 52);
    fillPanel(ctx, tx, ty, tw, 34, 'rgba(28, 19, 11, 0.94)', '#f59e0b', 10, 1.5);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef3c7';
    ctx.font = `bold ${rl.compact ? 11 : 12}px sans-serif`;
    drawTruncatedLine(ctx, state.toastText, rl.left + rl.usableW / 2, ty + 17, tw - 20);
  }

  return hits;
}

export function findHitRegionAt(
  hits: HitRegion[],
  x: number,
  y: number
): HitRegion | null {
  for (let i = hits.length - 1; i >= 0; i--) {
    const r = hits[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return r;
    }
  }
  return null;
}
