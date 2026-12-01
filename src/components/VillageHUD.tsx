import React, { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Volume2,
  VolumeX,
  Plus,
  Minus,
  Swords,
  Users,
  ShoppingBag,
  Sparkles,
  Boxes,
  Move,
  ArrowUpCircle,
  X,
  ClipboardList,
  Settings,
  Shield,
  MessageSquare,
  Gauge,
  LayoutGrid,
  Film,
  Camera,
  LocateFixed,
  Moon,
  Crown,
  FlaskConical,
  Crosshair,
  Flag,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Flame,
  MoreHorizontal,
  Compass,
  Trophy,
} from 'lucide-react';
import { BUILDING_CATALOG, getBuildingLevelStats } from '../game/catalog';
import {
  formatRewardLabel,
  getTutorialSummary,
  type TutorialActionTarget,
} from '../game/guideCatalog';
import {
  getEquippedRelic,
  getUpgradeableRelicCount,
} from '../game/warRelicsAndTrials';
import {
  BuilderIcon,
  DarkElixirIcon,
  ElixirIcon,
  GemIcon,
  GoldIcon,
} from '../game/svgIcons';
import type {
  BuildingType,
  HeroType,
  PlacedBuilding,
  TutorialStepId,
  VillageState,
} from '../game/types';
import {
  getBuildingProductionInfo,
  getBusyBuilderCount,
  getHeroKingVillageStatus,
  getHeroQueenVillageStatus,
  getResourceCaps,
  getUsedClanSpace,
  getUsedTroopSpace,
  getVillageProductionRates,
  isResourceNearCapacity,
} from '../game/villageLogic';

interface VillageHUDProps {
  village: VillageState;
  nowMs: number;
  muted: boolean;
  selectedBuilding: PlacedBuilding | null;
  placingType: BuildingType | null;
  movingBuildingId: string | null;
  toastMessage: string | null;
  claimableMissions: number;
  clanChatOpen: boolean;
  unreadClanMessages: number;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onPause: () => void;
  onZoom: (delta: number) => void;
  onCenterView: () => void;
  onOpenShop: () => void;
  onOpenBarracks: () => void;
  onOpenLaboratory: () => void;
  onOpenClanCastle: () => void;
  onOpenHeroAltar: (heroType?: HeroType) => void;
  onToggleClanChat: () => void;
  onOpenMissions: () => void;
  onOpenReplays: () => void;
  onOpenAttack: () => void;
  onOpenOnlineMatchmaking?: () => void;
  onlineSignedIn?: boolean;
  onlineUnreadDefenses?: number;
  onOpenClanWar: () => void;
  onOpenFriendlyChallenge: () => void;
  onOpenNightRaid: () => void;
  onOpenRelics: () => void;
  onOpenExpedition: () => void;
  onOpenHeroEquipment: () => void;
  onCollectAll: () => void;
  onCollectBuilding: (id: string) => void;
  onUpgradeBuilding: (id: string) => void;
  onFinishWithGems: (id: string) => void;
  onStartMoveBuilding: (id: string) => void;
  onEnterEditMode: () => void;
  onAutoTileLayout?: () => void;
  onGenerateThumbnail: () => void;
  onOpenGuide: (tab?: 'tutorial' | 'modes' | 'troops' | 'spells' | 'buildings') => void;
  onExecuteTutorialAction: (target: TutorialActionTarget) => void;
  onClaimTutorialReward: (stepId: TutorialStepId) => void;
  onDismissTutorialBanner: () => void;
  onCancelPlacementOrMove: () => void;
  onDeselect: () => void;
}

export const VillageHUD: React.FC<VillageHUDProps> = ({
  village,
  nowMs,
  muted,
  selectedBuilding,
  placingType,
  movingBuildingId,
  toastMessage,
  claimableMissions,
  clanChatOpen,
  unreadClanMessages,
  onToggleMute,
  onOpenSettings,
  onPause,
  onZoom,
  onCenterView,
  onOpenShop,
  onOpenBarracks,
  onOpenLaboratory,
  onOpenClanCastle,
  onOpenHeroAltar,
  onToggleClanChat,
  onOpenMissions,
  onOpenReplays,
  onOpenAttack,
  onOpenOnlineMatchmaking,
  onlineSignedIn = false,
  onlineUnreadDefenses = 0,
  onOpenClanWar,
  onOpenFriendlyChallenge,
  onOpenNightRaid,
  onOpenRelics,
  onOpenExpedition,
  onOpenHeroEquipment,
  onCollectAll,
  onCollectBuilding,
  onUpgradeBuilding,
  onFinishWithGems,
  onStartMoveBuilding,
  onEnterEditMode,
  onAutoTileLayout,
  onGenerateThumbnail,
  onOpenGuide,
  onExecuteTutorialAction,
  onClaimTutorialReward,
  onDismissTutorialBanner,
  onCancelPlacementOrMove,
  onDeselect,
}) => {
  const [openDrawer, setOpenDrawer] = useState<'none' | 'clan' | 'growth' | 'more'>('none');
  const dockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (placingType || movingBuildingId) {
      setOpenDrawer('none');
    }
  }, [placingType, movingBuildingId]);

  useEffect(() => {
    if (openDrawer === 'none') return;
    const handlePointerDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenDrawer('none');
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDrawer('none');
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDrawer]);

  const tutorialSummary = getTutorialSummary(village);
  const equippedRelic = getEquippedRelic(village);
  const upgradeableRelicCount = getUpgradeableRelicCount(village);
  const caps = getResourceCaps(village);
  const busyBuilders = getBusyBuilderCount(village);
  const freeBuilders = Math.max(0, village.buildersTotal - busyBuilders);
  const usedTroops = getUsedTroopSpace(village.army);
  const usedClanSpace = getUsedClanSpace(village.clanReinforcements);
  const isGoldNearCapacity = isResourceNearCapacity(village.gold, caps.maxGold);
  const isElixirNearCapacity = isResourceNearCapacity(village.elixir, caps.maxElixir);
  const nightRaidTotalStars = Object.values(village.nightRaidStars ?? {}).reduce((a, b) => a + b, 0);
  const warActionable = Boolean(
    (village.clanWar?.phase === 'battle' && village.clanWar.attacksRemaining > 0) ||
      (village.clanWar?.phase === 'ended' && !village.clanWar.rewardClaimed)
  );

  const hasCollectible = village.buildings.some(
    (b) =>
      b.upgradingToLevel === undefined &&
      ((b.type === 'dark_elixir_drill' && (b.storedResource ?? 0) >= 1) ||
        (b.type !== 'dark_elixir_drill' && (b.storedResource ?? 0) >= 12))
  );

  // Selected building details
  const selectedDef = selectedBuilding ? BUILDING_CATALOG[selectedBuilding.type] : null;
  const selectedNextLv =
    selectedBuilding && selectedDef
      ? getBuildingLevelStats(selectedBuilding.type, selectedBuilding.level + 1)
      : undefined;
  const isUpgrading = selectedBuilding?.upgradingToLevel !== undefined;
  const remUpgradeSec =
    isUpgrading && selectedBuilding?.upgradeEndsAt
      ? Math.max(0, Math.ceil((selectedBuilding.upgradeEndsAt - nowMs) / 1000))
      : 0;
  const gemInstantCost = Math.max(1, Math.ceil(remUpgradeSec / 4));
  const selectedProductionInfo = selectedBuilding
    ? getBuildingProductionInfo(selectedBuilding)
    : null;
  const villageProductionRates = selectedProductionInfo
    ? getVillageProductionRates(village)
    : null;
  const heroStatus =
    selectedBuilding?.type === 'barbarian_king_altar'
      ? getHeroKingVillageStatus(village, nowMs)
      : null;
  const queenStatus =
    selectedBuilding?.type === 'archer_queen_altar'
      ? getHeroQueenVillageStatus(village, nowMs)
      : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top Perimeter Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Unified Town Hall, Trophies, Builders Status Bar */}
        <div className="pointer-events-auto h-11 flex items-center rounded-xl bg-[#24170d]/94 backdrop-blur-sm border-2 border-[#8b5e34]/90 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_4px_0_#140c06] divide-x divide-amber-200/15">
          <div className="flex items-center gap-2 px-3 h-full">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-b from-amber-400 to-amber-600 border border-amber-200/80 shadow-sm flex items-center justify-center font-display font-black text-amber-950 text-xs tabular-nums shrink-0">
              {village.townHallLevel}
            </div>
            <div className="leading-tight">
              <div className="text-[10px] font-bold text-amber-300/85 whitespace-nowrap">大本营</div>
              <div className="text-xs font-extrabold text-amber-50 tabular-nums whitespace-nowrap">
                {village.townHallLevel} 级
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-3 h-full">
            <BuilderIcon className="w-4 h-4 shrink-0" />
            <div className="leading-tight">
              <div className="text-[10px] font-bold text-amber-300/80 whitespace-nowrap">建筑工人</div>
              <div className="text-xs font-extrabold text-amber-100 tabular-nums whitespace-nowrap">
                {freeBuilders}/{village.buildersTotal}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="hud-online-matchmaking-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              (onOpenOnlineMatchmaking ?? onOpenAttack)();
            }}
            className="flex items-center gap-1.5 px-3 h-full hover:bg-white/5 transition-colors cursor-pointer"
            title="打开联网对战匹配与奖杯排行榜"
          >
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="leading-tight text-left">
              <div className="text-[10px] font-bold text-amber-300/85 flex items-center gap-1 whitespace-nowrap">
                <span>奖杯</span>
                <span
                  className={
                    onlineSignedIn ? 'text-emerald-300' : 'text-amber-200/60'
                  }
                >
                  · {onlineSignedIn ? '已联网' : '未联网'}
                </span>
                {onlineUnreadDefenses > 0 && (
                  <span className="text-red-400 font-black tabular-nums">
                    +{onlineUnreadDefenses}
                  </span>
                )}
              </div>
              <div className="text-xs font-extrabold text-amber-100 tabular-nums whitespace-nowrap">
                {Math.round(village.trophies)}
              </div>
            </div>
          </button>
        </div>

        {/* Top-Right: Gold, Elixir, Gems + Unified System Capsule */}
        <div className="pointer-events-auto flex items-center gap-2">
          {/* Gold Storage Meter with breathing animation & pulsating glow when >= 80% */}
          <div
            data-testid="gold-storage-hud"
            className={`h-11 flex items-center gap-2 px-3 rounded-xl bg-[#24170d]/94 backdrop-blur-sm border-2 transition-all ${
              isGoldNearCapacity
                ? 'storage-container-pulse-gold border-amber-400'
                : 'border-[#8b5e34]/90 shadow-[inset_0_1px_0_rgba(255,248,225,0.1),0_4px_0_#140c06]'
            }`}
          >
            <div className="relative">
              <div
                className={`transition-transform ${
                  isGoldNearCapacity ? 'storage-icon-glow-gold' : ''
                }`}
              >
                <GoldIcon className="w-5 h-5 shrink-0" />
              </div>
              {isGoldNearCapacity && (
                <span
                  data-testid="gold-storage-warning"
                  aria-label="金币库容量告警：已超过80%"
                  title={`金币库容量已超 80% (${Math.round((village.gold / caps.maxGold) * 100)}%)，请尽快建造或升级设施消耗资源！`}
                  className="warning-exclamation-pulse absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-gradient-to-br from-amber-400 to-red-600 border border-white text-white text-[10px] font-black flex items-center justify-center shadow-md z-10"
                >
                  !
                </span>
              )}
            </div>
            <div className="min-w-[74px]">
              <div className="flex items-baseline justify-between gap-1.5">
                <span
                  className={`text-sm font-extrabold tabular-nums ${
                    isGoldNearCapacity ? 'text-amber-300 font-black' : 'text-amber-200'
                  }`}
                >
                  {Math.round(village.gold)}
                </span>
                <span className="text-[10px] text-amber-300/70 tabular-nums">
                  /{caps.maxGold}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#140c06] overflow-hidden mt-0.5">
                <div
                  className={`h-full ${
                    isGoldNearCapacity
                      ? 'bg-gradient-to-r from-amber-400 via-amber-300 to-red-500 animate-pulse'
                      : 'bg-amber-400'
                  }`}
                  style={{ width: `${Math.min(100, (village.gold / caps.maxGold) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Elixir Storage Meter with breathing animation & pulsating glow when >= 80% */}
          <div
            data-testid="elixir-storage-hud"
            className={`h-11 flex items-center gap-2 px-3 rounded-xl bg-[#24170d]/94 backdrop-blur-sm border-2 transition-all ${
              isElixirNearCapacity
                ? 'storage-container-pulse-elixir border-fuchsia-400'
                : 'border-[#8b5e34]/90 shadow-[inset_0_1px_0_rgba(255,248,225,0.1),0_4px_0_#140c06]'
            }`}
          >
            <div className="relative">
              <div
                className={`transition-transform ${
                  isElixirNearCapacity ? 'storage-icon-glow-elixir' : ''
                }`}
              >
                <ElixirIcon className="w-5 h-5 shrink-0" />
              </div>
              {isElixirNearCapacity && (
                <span
                  data-testid="elixir-storage-warning"
                  aria-label="圣水瓶容量告警：已超过80%"
                  title={`圣水瓶容量已超 80% (${Math.round((village.elixir / caps.maxElixir) * 100)}%)，请尽快训练部队或升级科技消耗资源！`}
                  className="warning-exclamation-pulse absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-gradient-to-br from-fuchsia-400 to-red-600 border border-white text-white text-[10px] font-black flex items-center justify-center shadow-md z-10"
                >
                  !
                </span>
              )}
            </div>
            <div className="min-w-[74px]">
              <div className="flex items-baseline justify-between gap-1.5">
                <span
                  className={`text-sm font-extrabold tabular-nums ${
                    isElixirNearCapacity ? 'text-fuchsia-300 font-black' : 'text-fuchsia-200'
                  }`}
                >
                  {Math.round(village.elixir)}
                </span>
                <span className="text-[10px] text-fuchsia-300/70 tabular-nums">
                  /{caps.maxElixir}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#140c06] overflow-hidden mt-0.5">
                <div
                  className={`h-full ${
                    isElixirNearCapacity
                      ? 'bg-gradient-to-r from-fuchsia-500 via-fuchsia-400 to-red-500 animate-pulse'
                      : 'bg-fuchsia-500'
                  }`}
                  style={{ width: `${Math.min(100, (village.elixir / caps.maxElixir) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {(caps.maxDarkElixir > 0 || (village.darkElixir ?? 0) > 0) && (
            <div
              data-testid="dark-elixir-storage-hud"
              className="h-11 flex items-center gap-2 px-3 rounded-xl bg-[#24170d]/94 backdrop-blur-sm border-2 border-[#6e3a88] shadow-[inset_0_1px_0_rgba(255,248,225,0.08),0_4px_0_#140c06]"
            >
              <DarkElixirIcon className="w-5 h-5 shrink-0" />
              <div className="min-w-[66px]">
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="text-sm font-extrabold text-purple-200 tabular-nums">
                    {Math.round(village.darkElixir ?? 0)}
                  </span>
                  <span className="text-[10px] text-purple-300/70 tabular-nums">
                    /{caps.maxDarkElixir}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#140c06] overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-purple-500"
                    style={{
                      width: `${
                        caps.maxDarkElixir > 0
                          ? Math.min(100, ((village.darkElixir ?? 0) / caps.maxDarkElixir) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="h-11 flex items-center gap-1.5 px-3 rounded-xl bg-[#24170d]/94 backdrop-blur-sm border-2 border-[#8b5e34]/90 shadow-[inset_0_1px_0_rgba(255,248,225,0.1),0_4px_0_#140c06]">
            <GemIcon className="w-5 h-5 shrink-0" />
            <span className="text-sm font-extrabold text-emerald-300 tabular-nums">
              {Math.round(village.gems)}
            </span>
          </div>

          <div
            aria-label="系统控制"
            className="h-11 flex items-center gap-0.5 px-1 rounded-xl bg-[#24170d]/94 backdrop-blur-sm border-2 border-[#8b5e34]/90 shadow-[inset_0_1px_0_rgba(255,248,225,0.1),0_4px_0_#140c06]"
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? '取消静音' : '静音'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-8 h-8 rounded-lg hover:bg-white/10 text-amber-100 flex items-center justify-center cursor-pointer transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <div className="w-px h-5 bg-amber-200/15" aria-hidden="true" />

            <button
              type="button"
              tabIndex={-1}
              aria-label="打开设置"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              className="w-8 h-8 rounded-lg hover:bg-white/10 text-amber-100 flex items-center justify-center cursor-pointer transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>

            <div className="w-px h-5 bg-amber-200/15" aria-hidden="true" />

            <button
              type="button"
              tabIndex={-1}
              aria-label="暂停游戏"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-8 h-8 rounded-lg hover:bg-white/10 text-amber-100 flex items-center justify-center cursor-pointer transition-colors"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Non-blocking Beginner Tutorial Strip */}
      {tutorialSummary.showBanner &&
        tutorialSummary.activeStep &&
        !placingType &&
        !movingBuildingId && (
          <div className="pointer-events-auto self-start mt-2 max-w-xl">
            <div
              data-testid="tutorial-banner"
              className={`rounded-xl px-3.5 py-2 border shadow-[0_6px_18px_rgba(0,0,0,0.45)] flex items-center gap-3 backdrop-blur-sm ${
                tutorialSummary.claimableStep
                  ? 'bg-emerald-950/92 border-emerald-400/70'
                  : 'bg-[#22160c]/92 border-[#8b5e34]'
              }`}
            >
              <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 border-2 border-amber-950 flex items-center justify-center text-amber-950 shrink-0 shadow-md">
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500 border border-amber-950" />
                </span>
                {tutorialSummary.claimableStep ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-950" />
                ) : (
                  <BookOpen className="w-5 h-5 text-amber-950" />
                )}
              </div>

              <div className="min-w-0 flex-1 leading-tight">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-100">
                  <span className="font-mono text-[11px] text-amber-300 tabular-nums shrink-0">
                    新手引导 {tutorialSummary.completedCount}/{tutorialSummary.totalCount}
                  </span>
                  <span className="truncate">{tutorialSummary.activeStep.title}</span>
                  <span className="text-[11px] font-semibold text-amber-300/80 whitespace-nowrap shrink-0 hidden sm:inline">
                    · 奖励 {formatRewardLabel(
                      tutorialSummary.activeStep.rewardType,
                      tutorialSummary.activeStep.rewardAmount
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-amber-100/75 truncate mt-0.5">
                  {tutorialSummary.activeStep.summary}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {tutorialSummary.claimableStep ? (
                  <button
                    type="button"
                    data-testid="tutorial-banner-claim-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onClaimTutorialReward(tutorialSummary.claimableStep!.id);
                    }}
                    className="clash-btn px-3 py-1.5 rounded-lg bg-gradient-to-b from-emerald-400 to-emerald-600 border border-emerald-950 text-emerald-950 text-xs font-extrabold whitespace-nowrap cursor-pointer"
                  >
                    领取奖励
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="tutorial-banner-action-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onExecuteTutorialAction(tutorialSummary.activeStep!.actionTarget);
                    }}
                    className="clash-btn px-3 py-1.5 rounded-lg bg-gradient-to-b from-amber-400 to-amber-600 border border-amber-950 text-amber-950 text-xs font-extrabold whitespace-nowrap flex items-center gap-1 cursor-pointer"
                  >
                    <span>{tutorialSummary.activeStep.actionLabel}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  data-testid="tutorial-banner-detail-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenGuide('tutorial');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#352315] hover:bg-[#49301c] border border-[#7c5329] text-amber-200 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                >
                  图鉴
                </button>

                <button
                  type="button"
                  data-testid="dismiss-tutorial-banner-btn"
                  aria-label="收起新手引导条"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onDismissTutorialBanner();
                  }}
                  className="w-7 h-7 rounded-lg bg-[#1a1008] hover:bg-[#322114] border border-[#5c3a1d] text-amber-200/75 hover:text-amber-100 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Transient Toast Banner */}
      {toastMessage && (
        <div className="self-center px-5 py-2 rounded-xl bg-[#1c130b]/95 border-2 border-amber-500 text-amber-100 text-sm font-bold shadow-lg">
          {toastMessage}
        </div>
      )}

      {/* Placement / Move Banner */}
      {(placingType || movingBuildingId) && (
        <div className="pointer-events-auto self-center flex items-center gap-4 px-5 py-2.5 rounded-xl bg-[#2a1c11]/95 border-2 border-emerald-500 shadow-xl">
          <span className="text-sm font-bold text-emerald-100">
            {placingType
              ? `点击绿色空地建造：${BUILDING_CATALOG[placingType].name}`
              : '点击绿色空地放置移动后的建筑'}
          </span>
          <button
            type="button"
            onClick={onCancelPlacementOrMove}
            className="clash-btn px-3 py-1 rounded-lg bg-red-700 border border-red-950 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            取消
          </button>
        </div>
      )}

      {/* Bottom Area: Selected Building Inspector (above dock) + Bottom Dock Row */}
      <div className="flex flex-col gap-2">
        {/* Selected Building Inspector + Resource Production Panel */}
        {selectedBuilding && selectedDef && !placingType && !movingBuildingId && (
          <div className="pointer-events-auto self-center flex flex-col items-center gap-2">
            {selectedProductionInfo && villageProductionRates && (
              <section
                aria-label="资源生产速率面板"
                data-testid="resource-production-panel"
                className="w-full max-w-md rounded-2xl bg-[#24170d]/95 border-2 border-[#8b5e34] shadow-[0_5px_0_#140c06] px-4 py-2.5 text-amber-50"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200">
                    <Gauge className="w-4 h-4 text-amber-400" />
                    <span>资源生产速率</span>
                  </div>
                  <span className="text-[11px] font-bold text-amber-300/80 tabular-nums">
                    全村总产出：
                    {(selectedProductionInfo.resourceType === 'gold'
                      ? villageProductionRates.goldPerHour
                      : selectedProductionInfo.resourceType === 'elixir'
                        ? villageProductionRates.elixirPerHour
                        : villageProductionRates.darkElixirPerHour
                    ).toLocaleString()}{' '}
                    {selectedProductionInfo.resourceLabel}/小时
                  </span>
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {selectedProductionInfo.resourceType === 'gold' ? (
                      <GoldIcon className="w-5 h-5 shrink-0" />
                    ) : selectedProductionInfo.resourceType === 'elixir' ? (
                      <ElixirIcon className="w-5 h-5 shrink-0" />
                    ) : (
                      <DarkElixirIcon className="w-5 h-5 shrink-0" />
                    )}
                    <div>
                      <div className="text-sm font-extrabold tabular-nums">
                        {selectedProductionInfo.isPausedByUpgrade ? (
                          <span className="text-amber-300">
                            0 {selectedProductionInfo.resourceLabel}/小时（升级中暂停）
                          </span>
                        ) : (
                          <span
                            className={
                              selectedProductionInfo.resourceType === 'gold'
                                ? 'text-amber-300'
                                : selectedProductionInfo.resourceType === 'elixir'
                                  ? 'text-fuchsia-300'
                                  : 'text-purple-300'
                            }
                          >
                            +{selectedProductionInfo.perHour.toLocaleString()}{' '}
                            {selectedProductionInfo.resourceLabel}/小时
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-amber-200/75 tabular-nums">
                        {selectedProductionInfo.isPausedByUpgrade &&
                        selectedProductionInfo.nextLevelPerHour !== null
                          ? `完工后产出：+${selectedProductionInfo.nextLevelPerHour.toLocaleString()} ${selectedProductionInfo.resourceLabel}/小时`
                          : `约 ${Math.round(selectedProductionInfo.perHour / 60).toLocaleString()} ${selectedProductionInfo.resourceLabel}/分钟`}
                        {!selectedProductionInfo.isPausedByUpgrade &&
                          selectedProductionInfo.nextLevelPerHour !== null && (
                            <span className="ml-2 text-emerald-300">
                              · 升级后 +
                              {(
                                selectedProductionInfo.nextLevelPerHour -
                                selectedProductionInfo.perHour
                              ).toLocaleString()}
                              /小时
                            </span>
                          )}
                      </div>
                    </div>
                  </div>

                  {selectedProductionInfo.capacity > 0 && (
                    <div className="text-right shrink-0 min-w-[92px]">
                      <div className="text-[11px] font-bold text-amber-200/85 tabular-nums">
                        暂存 {selectedProductionInfo.stored}/{selectedProductionInfo.capacity}
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#140c06] overflow-hidden mt-1">
                        <div
                          className={`h-full ${
                            selectedProductionInfo.resourceType === 'gold'
                              ? 'bg-amber-400'
                              : selectedProductionInfo.resourceType === 'elixir'
                                ? 'bg-fuchsia-500'
                                : 'bg-purple-500'
                          }`}
                          style={{
                            width: `${Math.min(
                              100,
                              (selectedProductionInfo.stored /
                                selectedProductionInfo.capacity) *
                                100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            <div className="flex flex-wrap items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#2a1c11]/95 border-2 border-amber-600 shadow-[0_5px_0_#140c06]">
              <div className="pr-2 border-r border-amber-800/80">
                <div className="text-sm font-extrabold text-amber-100">
                  {selectedDef.name}{' '}
                  <span className="text-amber-400 tabular-nums">
                    {selectedDef.category === 'decoration'
                      ? '装饰'
                      : selectedBuilding.level > 0
                        ? `Lv.${selectedBuilding.level}`
                        : '建造中'}
                  </span>
                </div>
                <div className="text-[11px] text-amber-200/75 flex items-center gap-1">
                  {selectedDef.category === 'decoration' ? (
                    '纯美观装饰 · 无属性加成'
                  ) : isUpgrading ? (
                    `升级至 Lv.${selectedBuilding.upgradingToLevel} · 剩余 ${remUpgradeSec}s`
                  ) : selectedNextLv ? (
                    <>
                      <span>下一级:</span>
                      {selectedNextLv.costType === 'gold' ? (
                        <GoldIcon className="w-3.5 h-3.5 shrink-0" />
                      ) : selectedNextLv.costType === 'dark_elixir' ? (
                        <DarkElixirIcon className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ElixirIcon className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="tabular-nums font-bold">{selectedNextLv.cost}</span>
                    </>
                  ) : (
                    '已满级'
                  )}
                </div>
              </div>

              {(selectedBuilding.storedResource ?? 0) >= 1 && !isUpgrading && (
                <button
                  type="button"
                  onClick={() => onCollectBuilding(selectedBuilding.id)}
                  className="clash-btn px-3 py-1.5 rounded-xl bg-amber-500 border border-amber-900 text-amber-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer tabular-nums"
                >
                  {selectedBuilding.type === 'gold_mine' ? (
                    <GoldIcon className="w-3.5 h-3.5 shrink-0" />
                  ) : selectedBuilding.type === 'dark_elixir_drill' ? (
                    <DarkElixirIcon className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ElixirIcon className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>+{Math.floor(selectedBuilding.storedResource ?? 0)}</span>
                </button>
              )}

              {(selectedBuilding.type === 'barracks' ||
                selectedBuilding.type === 'dark_barracks' ||
                selectedBuilding.type === 'army_camp' ||
                selectedBuilding.type === 'spell_factory') && (
                <button
                  type="button"
                  onClick={onOpenBarracks}
                  className="clash-btn px-3 py-1.5 rounded-xl bg-sky-600 border border-sky-900 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  训练/配兵
                </button>
              )}

              {selectedBuilding.type === 'laboratory' && !isUpgrading && selectedBuilding.level > 0 && (
                <button
                  type="button"
                  data-testid="open-laboratory-btn"
                  onClick={onOpenLaboratory}
                  className="clash-btn px-3 py-1.5 rounded-xl bg-sky-500 border border-sky-950 text-sky-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  科研研究
                </button>
              )}

              {selectedBuilding.type === 'clan_castle' && !isUpgrading && selectedBuilding.level > 0 && (
                <button
                  type="button"
                  onClick={onOpenClanCastle}
                  className="clash-btn px-3 py-1.5 rounded-xl bg-indigo-600 border border-indigo-950 text-white text-xs font-extrabold cursor-pointer"
                >
                  请求援军
                </button>
              )}

              {selectedBuilding.type === 'barbarian_king_altar' && selectedBuilding.level > 0 && (
                <button
                  type="button"
                  data-testid="open-hero-altar-btn"
                  onClick={() => onOpenHeroAltar('barbarian_king')}
                  className="clash-btn px-3 py-1.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 border border-amber-950 text-amber-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer tabular-nums"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>
                    {heroStatus?.isRecovering
                      ? `蛮王祭坛 (恢复 ${heroStatus.remainingRecoverySec}s)`
                      : '蛮王祭坛'}
                  </span>
                </button>
              )}

              {selectedBuilding.type === 'archer_queen_altar' && selectedBuilding.level > 0 && (
                <button
                  type="button"
                  data-testid="open-queen-altar-btn"
                  onClick={() => onOpenHeroAltar('archer_queen')}
                  className="clash-btn px-3 py-1.5 rounded-xl bg-gradient-to-b from-purple-400 to-purple-600 border border-purple-950 text-purple-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer tabular-nums"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>
                    {queenStatus?.isRecovering
                      ? `女皇祭坛 (恢复 ${queenStatus.remainingRecoverySec}s)`
                      : '女皇祭坛'}
                  </span>
                </button>
              )}

              {isUpgrading ? (
                <button
                  type="button"
                  onClick={() => onFinishWithGems(selectedBuilding.id)}
                  className="clash-btn px-3 py-1.5 rounded-xl bg-emerald-600 border border-emerald-950 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer tabular-nums"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  立即完成 ({gemInstantCost} 宝石)
                </button>
              ) : (
                selectedNextLv && (
                  <button
                    type="button"
                    onClick={() => onUpgradeBuilding(selectedBuilding.id)}
                    className="clash-btn px-3 py-1.5 rounded-xl bg-amber-500 border border-amber-950 text-amber-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer tabular-nums"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    <span>升级</span>
                    {selectedNextLv.costType === 'gold' ? (
                      <GoldIcon className="w-3.5 h-3.5 shrink-0" />
                    ) : selectedNextLv.costType === 'dark_elixir' ? (
                      <DarkElixirIcon className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ElixirIcon className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{selectedNextLv.cost}</span>
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => onStartMoveBuilding(selectedBuilding.id)}
                className="clash-btn px-3 py-1.5 rounded-xl bg-[#44301d] border border-amber-800 text-amber-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Move className="w-3.5 h-3.5" />
                移动
              </button>

              <button
                type="button"
                aria-label="关闭建筑面板"
                onClick={onDeselect}
                className="clash-btn w-7 h-7 rounded-lg bg-[#1c130b] text-amber-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Floating Camera Viewport & Quick Layout Controls (右侧独立浮动视控台) */}
        <div
          aria-label="视角与阵型微调控制台"
          className="fixed right-3 sm:right-4 bottom-24 sm:bottom-28 z-20 pointer-events-auto flex flex-col items-end gap-2"
        >
          {onAutoTileLayout && (
            <button
              type="button"
              data-testid="hud-auto-tile-btn"
              aria-label="一键微调全部建筑位置"
              title="消除重叠、保证所有建筑轻松点中，并按建筑数量自动扩展地图"
              onClick={(e) => {
                e.currentTarget.blur();
                setOpenDrawer('none');
                onAutoTileLayout();
              }}
              className="clash-btn px-3 py-2 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 border-2 border-amber-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_4px_0_#451a03] text-amber-950 flex items-center gap-1.5 cursor-pointer transition-transform active:translate-y-0.5"
            >
              <Boxes className="w-4 h-4 shrink-0" />
              <div className="text-left leading-tight">
                <div className="text-xs font-black whitespace-nowrap">一键微调</div>
                <div className="text-[10px] font-bold text-amber-900/90 tabular-nums whitespace-nowrap">
                  防重叠·扩地图
                </div>
              </div>
            </button>
          )}

          <div
            aria-label="视角控制台"
            className="flex flex-col items-center gap-1.5 p-1.5 rounded-2xl bg-[#140c07]/90 backdrop-blur-md border border-[#8b5e34]/80 shadow-[0_6px_18px_rgba(0,0,0,0.55)]"
          >
            <button
              type="button"
              aria-label="放大视角"
              title="放大视角"
              onClick={(e) => {
                e.currentTarget.blur();
                onZoom(0.15);
              }}
              className="clash-btn w-8 h-8 rounded-xl bg-[#2a1c11] hover:bg-[#3d2716] text-amber-200 border border-[#8b5e34]/70 flex items-center justify-center cursor-pointer transition-colors active:scale-95"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="缩小视角"
              title="缩小视角"
              onClick={(e) => {
                e.currentTarget.blur();
                onZoom(-0.15);
              }}
              className="clash-btn w-8 h-8 rounded-xl bg-[#2a1c11] hover:bg-[#3d2716] text-amber-200 border border-[#8b5e34]/70 flex items-center justify-center cursor-pointer transition-colors active:scale-95"
            >
              <Minus className="w-4 h-4" />
            </button>
            <div className="w-5 h-px bg-amber-200/15" aria-hidden="true" />
            <button
              type="button"
              data-testid="center-view-btn"
              aria-label="视野居中"
              title="重置视野至村庄中心"
              onClick={(e) => {
                e.currentTarget.blur();
                onCenterView();
              }}
              className="clash-btn w-8 h-8 rounded-xl bg-[#2a1c11] hover:bg-[#3d2716] text-amber-300 border border-[#8b5e34]/70 flex items-center justify-center cursor-pointer transition-colors active:scale-95"
            >
              <LocateFixed className="w-4 h-4 text-amber-300 shrink-0" />
            </button>
          </div>
        </div>

        {/* Bottom Cockpit: Consolidated 3-Wing Command Deck + Popover Drawers */}
        <div ref={dockRef} className="w-full pointer-events-none flex flex-col gap-2">
          <div className="w-full flex flex-wrap lg:flex-nowrap items-end justify-between gap-2.5">
            {/* Left Wing: 进攻 (Primary Combat CTA) + 练兵 (Army Training CTA) */}
            <div className="pointer-events-auto flex items-end gap-2 shrink-0 order-2 lg:order-1">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setOpenDrawer('none');
                  onOpenAttack();
                }}
                className="clash-btn h-[54px] px-4 rounded-2xl bg-gradient-to-b from-red-500 to-red-700 border-2 border-red-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_5px_0_#450a0a] text-white flex items-center gap-2 cursor-pointer transition-transform active:translate-y-0.5"
              >
                <Swords className="w-6 h-6 text-amber-200 shrink-0" />
                <div className="text-left leading-tight">
                  <div className="text-base font-extrabold tracking-wide text-stroke-sm whitespace-nowrap">进攻</div>
                  <div className="text-[11px] font-bold text-red-100 tabular-nums whitespace-nowrap">
                    兵力 {usedTroops}/{caps.maxTroopSpace}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setOpenDrawer('none');
                  onOpenBarracks();
                }}
                className="clash-btn h-[54px] px-3.5 rounded-2xl bg-gradient-to-b from-sky-500 to-sky-700 border-2 border-sky-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_5px_0_#082f49] text-white flex items-center gap-2 cursor-pointer transition-transform active:translate-y-0.5"
              >
                <Users className="w-5 h-5 text-sky-100 shrink-0" />
                <div className="text-left leading-tight">
                  <div className="text-sm font-extrabold tracking-wide whitespace-nowrap">练兵</div>
                  <div className="text-[11px] font-bold text-sky-100/95 tabular-nums whitespace-nowrap">
                    {usedTroops}/{caps.maxTroopSpace}
                  </div>
                </div>
              </button>
            </div>

            {/* Center Dock: 4 Core Pillars (部落 ▾ | 成长 ▾ | 任务 | 更多 ▾) */}
            <div className="pointer-events-auto w-full lg:w-auto flex justify-center order-1 lg:order-2 mb-1 lg:mb-0">
              <div
                role="toolbar"
                aria-label="核心功能指挥坞"
                data-testid="unified-utility-bar"
                className="h-[54px] flex items-center gap-1 sm:gap-1.5 px-1.5 rounded-2xl bg-[#160e08]/94 backdrop-blur-md border-2 border-[#8b5e34]/90 shadow-[inset_0_1px_0_rgba(255,248,225,0.1),0_5px_0_#0c0704]"
              >
                {/* 1. 部落 (Popover: 部落对战 / 部落城堡 / 联盟聊天) */}
                <div className="relative">
                  {openDrawer === 'clan' && (
                    <div
                      role="menu"
                      aria-label="部落功能菜单"
                      className="popover-enter absolute left-1/2 -translate-x-1/2 bottom-full mb-3.5 z-30 w-56 rounded-2xl bg-[#1b1109]/96 backdrop-blur-md border-2 border-amber-500/80 shadow-[0_12px_32px_rgba(0,0,0,0.7)] p-2 flex flex-col gap-1.5"
                    >
                      <div className="px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-amber-300/85 border-b border-amber-200/10 flex items-center justify-between">
                        <span>部落联防与城堡</span>
                        <Shield className="w-3 h-3 text-sky-300" />
                      </div>

                      <button
                        type="button"
                        data-testid="open-clan-war-btn"
                        aria-label="打开部落对战面板"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setOpenDrawer('none');
                          onOpenClanWar();
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-amber-800/70 to-orange-900/60 hover:from-amber-700/80 hover:to-orange-800/75 border border-amber-400/40 text-amber-50 flex items-center gap-2.5 cursor-pointer transition-colors text-left"
                      >
                        <Flag className="w-4 h-4 text-amber-300 shrink-0" />
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="text-xs font-extrabold whitespace-nowrap">部落对战</div>
                          <div className="text-[10px] font-bold text-amber-200/85 tabular-nums whitespace-nowrap">
                            {!village.clanWar
                              ? '5v5 匹配'
                              : village.clanWar.phase === 'preparation'
                                ? '筹备侦察'
                                : village.clanWar.phase === 'battle'
                                  ? `战斗 ${village.clanWar.attacksRemaining}/${village.clanWar.maxAttacks}`
                                  : village.clanWar.rewardClaimed
                                    ? '已结算'
                                    : '可领奖励'}
                          </div>
                        </div>
                        {warActionable && (
                          <span className="w-4 h-4 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black flex items-center justify-center shrink-0">
                            !
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        data-testid="open-clan-castle-btn"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setOpenDrawer('none');
                          onOpenClanCastle();
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-indigo-950/75 hover:bg-indigo-900/85 border border-indigo-400/35 text-indigo-50 flex items-center gap-2.5 cursor-pointer transition-colors text-left"
                      >
                        <Shield className="w-4 h-4 text-sky-300 shrink-0" />
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="text-xs font-extrabold whitespace-nowrap">部落城堡</div>
                          <div className="text-[10px] font-bold text-sky-200/85 tabular-nums whitespace-nowrap">
                            {caps.hasClanCastle
                              ? `援军 ${usedClanSpace}/${caps.maxClanSpace}`
                              : '未建成'}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        aria-expanded={clanChatOpen}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setOpenDrawer('none');
                          onToggleClanChat();
                        }}
                        className={`w-full px-3 py-2 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-colors text-left ${
                          clanChatOpen
                            ? 'bg-teal-700/70 border-teal-300/75 text-white'
                            : 'bg-white/5 hover:bg-white/12 border-white/10 text-amber-50'
                        }`}
                      >
                        <MessageSquare className="w-4 h-4 text-sky-300 shrink-0" />
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="text-xs font-extrabold whitespace-nowrap">联盟聊天</div>
                          <div className="text-[10px] font-bold text-sky-200/80 tabular-nums whitespace-nowrap">
                            {clanChatOpen
                              ? '当前已展开'
                              : unreadClanMessages > 0
                                ? `${unreadClanMessages} 条未读消息`
                                : '查看盟友动态'}
                          </div>
                        </div>
                        {!clanChatOpen && unreadClanMessages > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-sky-400 text-sky-950 text-[10px] font-black tabular-nums shrink-0">
                            {unreadClanMessages > 9 ? '9+' : unreadClanMessages}
                          </span>
                        )}
                      </button>

                      <div
                        aria-hidden="true"
                        className="absolute left-1/2 -translate-x-1/2 -bottom-2 w-3.5 h-3.5 rotate-45 bg-[#1b1109] border-r-2 border-b-2 border-amber-500/80"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    aria-expanded={openDrawer === 'clan'}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setOpenDrawer((prev) => (prev === 'clan' ? 'none' : 'clan'));
                    }}
                    className={`relative clash-btn h-10 px-3 rounded-xl border flex items-center gap-1.5 cursor-pointer transition-colors ${
                      openDrawer === 'clan'
                        ? 'bg-sky-700/75 border-amber-300 text-white'
                        : 'bg-white/5 hover:bg-white/12 border-white/10 text-amber-50'
                    }`}
                  >
                    <Shield className="w-4 h-4 text-sky-300 shrink-0" />
                    <div className="text-left leading-tight">
                      <div className="text-xs font-extrabold whitespace-nowrap flex items-center gap-0.5">
                        <span>部落</span>
                        {openDrawer === 'clan' ? (
                          <ChevronDown className="w-3 h-3 text-sky-200" />
                        ) : (
                          <ChevronUp className="w-3 h-3 text-sky-200" />
                        )}
                      </div>
                      <div className="text-[10px] font-bold text-sky-200/85 tabular-nums whitespace-nowrap hidden sm:block">
                        {caps.hasClanCastle ? `援军 ${usedClanSpace}/${caps.maxClanSpace}` : '城堡·对战'}
                      </div>
                    </div>
                    {(warActionable || unreadClanMessages > 0) && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 border border-amber-950 text-amber-950 text-[10px] font-black flex items-center justify-center shadow-sm">
                        !
                      </span>
                    )}
                  </button>
                </div>

                <div className="w-px h-6 bg-amber-200/15 shrink-0" aria-hidden="true" />

                {/* 2. 成长 (Popover: 科研实验室 / 英雄祭坛 / 战魂圣物) */}
                <div className="relative">
                  {openDrawer === 'growth' && (
                    <div
                      role="menu"
                      aria-label="战力成长菜单"
                      className="popover-enter absolute left-1/2 -translate-x-1/2 bottom-full mb-3.5 z-30 w-56 rounded-2xl bg-[#1b1109]/96 backdrop-blur-md border-2 border-amber-500/80 shadow-[0_12px_32px_rgba(0,0,0,0.7)] p-2 flex flex-col gap-1.5"
                    >
                      <div className="px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-amber-300/85 border-b border-amber-200/10 flex items-center justify-between">
                        <span>战力成长体系</span>
                        <Flame className="w-3 h-3 text-orange-300" />
                      </div>

                      <button
                        type="button"
                        data-testid="toolbar-laboratory-btn"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setOpenDrawer('none');
                          onOpenLaboratory();
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-sky-950/75 hover:bg-sky-900/85 border border-sky-400/30 text-sky-50 flex items-center gap-2.5 cursor-pointer transition-colors text-left"
                      >
                        <FlaskConical className="w-4 h-4 text-sky-300 shrink-0" />
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="text-xs font-extrabold whitespace-nowrap">科研实验室</div>
                          <div className="text-[10px] font-bold text-sky-300/90 tabular-nums whitespace-nowrap">
                            {caps.hasLaboratory ? `Lv.${caps.laboratoryLevel} 兵种与法术研究` : '需建造实验室'}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setOpenDrawer('none');
                          onOpenHeroAltar('barbarian_king');
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-amber-950/70 hover:bg-amber-900/80 border border-amber-400/35 text-amber-50 flex items-center gap-2.5 cursor-pointer transition-colors text-left"
                      >
                        <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="text-xs font-extrabold whitespace-nowrap">英雄祭坛</div>
                          <div className="text-[10px] font-bold text-amber-200/85 whitespace-nowrap">
                            蛮王与弓箭女皇觉醒
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        data-testid="toolbar-relics-btn"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setOpenDrawer('none');
                          onOpenRelics();
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-orange-950/75 hover:bg-orange-900/85 border border-orange-400/35 text-orange-50 flex items-center gap-2.5 cursor-pointer transition-colors text-left"
                      >
                        <Flame className="w-4 h-4 text-orange-300 shrink-0" />
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="text-xs font-extrabold whitespace-nowrap">战魂圣物</div>
                          <div className="text-[10px] font-bold text-orange-300/90 tabular-nums whitespace-nowrap">
                            {equippedRelic.def.name} · 圣徽 {village.relicShards ?? 15}
                          </div>
                        </div>
                        {upgradeableRelicCount > 0 && (
                          <span className="w-4 h-4 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black flex items-center justify-center shrink-0">
                            !
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        data-testid="toolbar-hero-equipment-btn"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setOpenDrawer('none');
                          onOpenHeroEquipment();
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-purple-950/75 hover:bg-purple-900/85 border border-purple-400/35 text-purple-50 flex items-center gap-2.5 cursor-pointer transition-colors text-left"
                      >
                        <Crown className="w-4 h-4 text-purple-300 shrink-0" />
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="text-xs font-extrabold whitespace-nowrap">英雄神装</div>
                          <div className="text-[10px] font-bold text-purple-300/90 whitespace-nowrap">
                            星尘锻造 · 合体流派
                          </div>
                        </div>
                      </button>

                      <div
                        aria-hidden="true"
                        className="absolute left-1/2 -translate-x-1/2 -bottom-2 w-3.5 h-3.5 rotate-45 bg-[#1b1109] border-r-2 border-b-2 border-amber-500/80"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    aria-expanded={openDrawer === 'growth'}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setOpenDrawer((prev) => (prev === 'growth' ? 'none' : 'growth'));
                    }}
                    className={`relative clash-btn h-10 px-3 rounded-xl border flex items-center gap-1.5 cursor-pointer transition-colors ${
                      openDrawer === 'growth'
                        ? 'bg-orange-700/75 border-amber-300 text-white'
                        : 'bg-white/5 hover:bg-white/12 border-white/10 text-amber-50'
                    }`}
                  >
                    <Flame className="w-4 h-4 text-orange-300 shrink-0" />
                    <div className="text-left leading-tight">
                      <div className="text-xs font-extrabold whitespace-nowrap flex items-center gap-0.5">
                        <span>成长</span>
                        {openDrawer === 'growth' ? (
                          <ChevronDown className="w-3 h-3 text-amber-200" />
                        ) : (
                          <ChevronUp className="w-3 h-3 text-amber-200" />
                        )}
                      </div>
                      <div className="text-[10px] font-bold text-amber-200/80 whitespace-nowrap hidden sm:block">
                        科研·英雄·圣物
                      </div>
                    </div>
                    {upgradeableRelicCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 border border-amber-950 text-amber-950 text-[10px] font-black flex items-center justify-center shadow-sm">
                        !
                      </span>
                    )}
                  </button>
                </div>

                <div className="w-px h-6 bg-amber-200/15 shrink-0" aria-hidden="true" />

                {/* 3. 任务 */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setOpenDrawer('none');
                    onOpenMissions();
                  }}
                  className={`relative clash-btn h-10 px-3 rounded-xl border flex items-center gap-1.5 cursor-pointer transition-colors ${
                    claimableMissions > 0
                      ? 'bg-emerald-900/45 hover:bg-emerald-800/60 border-emerald-400/45 text-emerald-50'
                      : 'bg-white/5 hover:bg-white/12 border-white/10 text-amber-50'
                  }`}
                >
                  <ClipboardList className="w-4 h-4 text-amber-300 shrink-0" />
                  <div className="text-left leading-tight">
                    <div className="text-xs font-extrabold whitespace-nowrap">任务</div>
                    <div
                      className={`text-[10px] font-bold tabular-nums whitespace-nowrap hidden sm:block ${
                        claimableMissions > 0 ? 'text-emerald-300' : 'text-amber-200/75'
                      }`}
                    >
                      {claimableMissions > 0 ? `可领 ${claimableMissions} 项` : '每日 3 项'}
                    </div>
                  </div>
                  {claimableMissions > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-500 border border-emerald-950 text-emerald-950 text-[10px] font-black flex items-center justify-center tabular-nums shadow-sm animate-pulse">
                      {claimableMissions}
                    </span>
                  )}
                </button>

                <div className="w-px h-6 bg-amber-200/15 shrink-0" aria-hidden="true" />

                {/* 4. 更多 (Popover: 图鉴 / 战报 / 夜袭 / 自测 / 阵型编辑 / 快照) */}
                <div className="relative">
                  {openDrawer === 'more' && (
                    <div
                      role="menu"
                      aria-label="扩展玩法与工具菜单"
                      className="popover-enter absolute right-0 sm:left-1/2 sm:-translate-x-1/2 bottom-full mb-3.5 z-30 w-64 rounded-2xl bg-[#1b1109]/96 backdrop-blur-md border-2 border-amber-500/80 shadow-[0_12px_32px_rgba(0,0,0,0.7)] p-2 flex flex-col gap-1.5"
                    >
                      <div className="px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-amber-300/85 border-b border-amber-200/10 flex items-center justify-between">
                        <span>扩展玩法与工具</span>
                        <MoreHorizontal className="w-3.5 h-3.5 text-amber-300" />
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          data-testid="toolbar-guide-btn"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setOpenDrawer('none');
                            onOpenGuide(tutorialSummary.allDone ? 'modes' : 'tutorial');
                          }}
                          className="relative px-2.5 py-2 rounded-xl bg-amber-950/75 hover:bg-amber-900/85 border border-amber-400/35 text-amber-50 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                          <div className="min-w-0 leading-tight">
                            <div className="text-xs font-extrabold whitespace-nowrap">玩法图鉴</div>
                            <div className="text-[10px] font-bold text-amber-300/85 tabular-nums whitespace-nowrap">
                              {tutorialSummary.allDone
                                ? '全百科'
                                : `${tutorialSummary.claimedCount}/${tutorialSummary.totalCount}`}
                            </div>
                          </div>
                          {tutorialSummary.claimableStep && (
                            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400" />
                          )}
                        </button>

                        <button
                          type="button"
                          data-testid="open-replays-btn"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setOpenDrawer('none');
                            onOpenReplays();
                          }}
                          className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 text-amber-50 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <Film className="w-4 h-4 text-amber-300 shrink-0" />
                          <div className="min-w-0 leading-tight">
                            <div className="text-xs font-extrabold whitespace-nowrap">战报回放</div>
                            <div className="text-[10px] font-bold text-amber-200/75 tabular-nums whitespace-nowrap">
                              {(village.battleReplays?.length ?? 0) > 0
                                ? `${village.battleReplays?.length} 场`
                                : '暂无'}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          data-testid="open-night-raid-btn"
                          aria-label="打开哥布林夜袭防守面板"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setOpenDrawer('none');
                            onOpenNightRaid();
                          }}
                          className="px-2.5 py-2 rounded-xl bg-indigo-950/75 hover:bg-indigo-900/85 border border-indigo-400/35 text-indigo-50 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <Moon className="w-4 h-4 text-indigo-300 shrink-0" />
                          <div className="min-w-0 leading-tight">
                            <div className="text-xs font-extrabold whitespace-nowrap">夜袭防守</div>
                            <div className="text-[10px] font-bold text-indigo-200/85 tabular-nums whitespace-nowrap">
                              {nightRaidTotalStars > 0 ? `★ ${nightRaidTotalStars} 星` : '波次生存'}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          data-testid="toolbar-friendly-challenge-btn"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setOpenDrawer('none');
                            onOpenFriendlyChallenge();
                          }}
                          className="px-2.5 py-2 rounded-xl bg-emerald-950/75 hover:bg-emerald-900/85 border border-emerald-400/30 text-emerald-50 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <Crosshair className="w-4 h-4 text-emerald-300 shrink-0" />
                          <div className="min-w-0 leading-tight">
                            <div className="text-xs font-extrabold whitespace-nowrap">友谊切磋</div>
                            <div className="text-[10px] font-bold text-emerald-300/85 whitespace-nowrap">
                              零损自测
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          data-testid="toolbar-expedition-btn"
                          aria-label="打开肉鸽地牢远征"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setOpenDrawer('none');
                            onOpenExpedition();
                          }}
                          className="px-2.5 py-2 rounded-xl bg-purple-950/75 hover:bg-purple-900/85 border border-purple-400/35 text-purple-50 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <Compass className="w-4 h-4 text-purple-300 shrink-0" />
                          <div className="min-w-0 leading-tight">
                            <div className="text-xs font-extrabold whitespace-nowrap">地牢远征</div>
                            <div className="text-[10px] font-bold text-purple-200/85 whitespace-nowrap">
                              肉鸽古墟
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          data-testid="enter-edit-mode-btn"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setOpenDrawer('none');
                            onEnterEditMode();
                          }}
                          className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 text-amber-100 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <LayoutGrid className="w-4 h-4 text-amber-300 shrink-0" />
                          <div className="min-w-0 leading-tight">
                            <div className="text-xs font-extrabold whitespace-nowrap">阵型编辑</div>
                            <div className="text-[10px] font-bold text-amber-200/75 whitespace-nowrap">
                              收起换位
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          data-testid="hud-more-auto-tile-btn"
                          aria-label="一键微调平铺全部建筑"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setOpenDrawer('none');
                            onAutoTileLayout?.();
                          }}
                          className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 text-amber-100 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <Boxes className="w-4 h-4 text-amber-300 shrink-0" />
                          <div className="min-w-0 leading-tight">
                            <div className="text-xs font-extrabold whitespace-nowrap">一键微调</div>
                            <div className="text-[10px] font-bold text-amber-200/75 whitespace-nowrap">
                              防重叠·扩地图
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          data-testid="generate-thumbnail-btn"
                          aria-label="生成村庄等距缩略图"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setOpenDrawer('none');
                            onGenerateThumbnail();
                          }}
                          className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 text-amber-100 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <Camera className="w-4 h-4 text-amber-300 shrink-0" />
                          <div className="min-w-0 leading-tight">
                            <div className="text-xs font-extrabold whitespace-nowrap">阵型快照</div>
                            <div className="text-[10px] font-bold text-amber-200/75 whitespace-nowrap">
                              生成缩略图
                            </div>
                          </div>
                        </button>
                      </div>

                      <div
                        aria-hidden="true"
                        className="hidden sm:block absolute left-1/2 -translate-x-1/2 -bottom-2 w-3.5 h-3.5 rotate-45 bg-[#1b1109] border-r-2 border-b-2 border-amber-500/80"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    aria-expanded={openDrawer === 'more'}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setOpenDrawer((prev) => (prev === 'more' ? 'none' : 'more'));
                    }}
                    className={`relative clash-btn h-10 px-3 rounded-xl border flex items-center gap-1.5 cursor-pointer transition-colors ${
                      openDrawer === 'more'
                        ? 'bg-amber-700/75 border-amber-300 text-white'
                        : 'bg-white/5 hover:bg-white/12 border-white/10 text-amber-50'
                    }`}
                  >
                    <MoreHorizontal className="w-4 h-4 text-amber-300 shrink-0" />
                    <div className="text-left leading-tight">
                      <div className="text-xs font-extrabold whitespace-nowrap flex items-center gap-0.5">
                        <span>更多</span>
                        {openDrawer === 'more' ? (
                          <ChevronDown className="w-3 h-3 text-amber-200" />
                        ) : (
                          <ChevronUp className="w-3 h-3 text-amber-200" />
                        )}
                      </div>
                      <div className="text-[10px] font-bold text-amber-200/80 whitespace-nowrap hidden sm:block">
                        图鉴·战报·阵型
                      </div>
                    </div>
                    {tutorialSummary.claimableStep && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-400 border border-emerald-950 text-emerald-950 text-[10px] font-black flex items-center justify-center shadow-sm">
                        !
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Wing: 收矿 (conditional) + 商店 (Primary Village CTA) */}
            <div className="pointer-events-auto flex items-end gap-2 shrink-0 order-3">
              {hasCollectible && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setOpenDrawer('none');
                    onCollectAll();
                  }}
                  className="clash-btn h-[54px] px-3.5 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-700 border-2 border-emerald-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_5px_0_#064e3b] text-white flex items-center gap-1.5 cursor-pointer transition-transform active:translate-y-0.5"
                >
                  <Sparkles className="w-4 h-4 text-emerald-100 shrink-0 animate-bounce" />
                  <div className="text-left leading-tight">
                    <div className="text-sm font-black whitespace-nowrap">收矿</div>
                    <div className="text-[10px] font-bold text-emerald-100 whitespace-nowrap hidden sm:block">一键入库</div>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setOpenDrawer('none');
                  onOpenShop();
                }}
                className="clash-btn h-[54px] px-4 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 border-2 border-amber-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_5px_0_#451a03] text-amber-950 flex items-center gap-2 cursor-pointer transition-transform active:translate-y-0.5"
              >
                <ShoppingBag className="w-6 h-6 shrink-0" />
                <div className="text-left leading-tight">
                  <div className="text-base font-extrabold whitespace-nowrap">商店</div>
                  <div className="text-[11px] font-bold text-amber-900 whitespace-nowrap hidden sm:block">
                    建造防御与设施
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
