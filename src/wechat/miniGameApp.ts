import { preloadBuildingSprites } from '../game/buildingAssets';
import {
  BUILDING_CATALOG,
  CAMPAIGN_STAGES,
  TROOP_CATALOG,
  createInitialVillage,
  generateMultiplayerOpponent,
} from '../game/catalog';
import {
  activateBattleWarCry,
  activateHeroKingAbility,
  activateHeroQueenAbility,
  createBattleState,
  createVFXPools,
  deployCardAt,
  finalizeBattle,
  stepBattle,
  type VFXPools,
} from '../game/battleLogic';
import { renderBattleCanvas, renderVillageCanvas } from '../game/canvasRenderer';
import {
  joinSimulatedAlliance,
  requestClanReinforcements,
  dismissClanReinforcement,
  type ClanDonationEvent,
  type ReinforcementPreference,
} from '../game/clanLogic';
import {
  advanceClanWarToBattleDay,
  claimClanWarReward,
  resolveClanWarAttackReplay,
  settleClanWarNow,
  startClanWar,
  tickClanWarState,
} from '../game/clanWarLogic';
import {
  claimDailyMissionReward,
  ensureDailyMissions,
  recordMissionProgress,
} from '../game/dailyMissions';
import {
  claimTutorialStepReward,
  dismissTutorial,
  formatRewardLabel,
  reopenTutorial,
  syncTutorialProgress,
  type TutorialActionTarget,
} from '../game/guideCatalog';
import {
  type CameraState,
  screenToWorld,
  worldToGrid,
} from '../game/isoMath';
import {
  NIGHT_RAID_STAGES,
  activateEmergencyRepair,
  activateTowerOverdrive,
  applyNightRaidResultToVillage,
  castTacticalLightning,
  createNightRaidBattle,
  finalizeNightRaidBattle,
  stepNightRaid,
  summonMilitiaGuards,
} from '../game/nightRaidLogic';
import {
  buildReplayFromBattle,
  createReplayPlayback,
  deleteBattleReplay,
  stepReplayPlayback,
  type ReplayPlaybackState,
} from '../game/replayLogic';
import {
  applyBattleResultToVillage,
  clearVillageSave,
  loadSavedVillage,
  saveVillageToStorage,
} from '../game/saveStorage';
import { resolveBgmTrack, sound } from '../game/sound';
import { preloadTroopSprites } from '../game/troopAssets';
import type {
  BattleReplay,
  BattleState,
  BuildingCategory,
  BuildingType,
  ClanWarAttackLog,
  ClanWarParticipant,
  ExpeditionBlessingId,
  ExpeditionBossSpec,
  ExpeditionEliteTowerBuff,
  ExpeditionFloorNode,
  ExpeditionNodeType,
  GameScreenState,
  HeroEquipmentId,
  HeroType,
  OnlineVillageProfile,
  PlayMode,
  SpellType,
  TrialBlessingId,
  TrialModifierId,
  TrialStage,
  TroopType,
  TutorialStepId,
  VillageState,
  WarRelicId,
} from '../game/types';
import {
  EXPEDITION_BLESSING_CATALOG,
  abandonExpeditionRun,
  applyExpeditionBattleResult,
  chooseExpeditionBlessing,
  communeWithExpeditionAltar,
  getNextExpeditionChallengeNode,
  restAtExpeditionCamp,
  skipExpeditionBlessing,
  startExpeditionRun,
} from '../game/expeditionLogic';
import {
  HERO_EQUIPMENT_CATALOG,
  activateDualHeroSynergy,
  canUnlockOrUpgradeEquipment,
  canUnlockOrUpgradeWithShards,
  equipHeroItem,
  unequipHeroItem,
  unlockOrUpgradeEquipment,
  unlockOrUpgradeWithShards,
} from '../game/heroEquipmentLogic';
import {
  WAR_RELIC_CATALOG,
  equipWarRelic,
  unlockOrUpgradeRelic,
} from '../game/warRelicsAndTrials';
import {
  batchUpgradeBuildingsByType,
  brewSpell,
  collectBuildingResource,
  dismissSpell,
  dismissTroop,
  finishUpgradeWithGems,
  getResourceCaps,
  healHeroKingWithGems,
  healHeroQueenWithGems,
  moveBuilding,
  repeatTrainingQueue,
  startPlaceNewBuilding,
  startUpgradeBuilding,
  tickVillage,
  toggleHeroKingSleep,
  toggleHeroQueenSleep,
  trainTroop,
  upgradeSpell,
  upgradeTroop,
} from '../game/villageLogic';
import {
  findHitRegionAt,
  renderWechatUI,
  type HitRegion,
  type WechatAttackTab,
  type WechatDockDrawer,
  type WechatGuideTab,
  type WechatModalType,
  type WechatUIActions,
  type WechatUIState,
} from './canvasUi';
import { WechatOnlineClient } from './wechatOnlineClient';
import type { MiniGamePlatformAdapter, WxMiniGameGlobal } from './wxTypes';

const BGM_VOLUME_STEPS = [0, 0.3, 0.55, 0.85, 1];

export class WechatMiniGameApp {
  private readonly platform: MiniGamePlatformAdapter;
  private screen: GameScreenState = 'title';
  private mode: PlayMode = 'village';
  private village: VillageState;
  private hasSavedProgress: boolean;
  private battle: BattleState | null = null;
  private battleResultApplied = false;
  private replayPlayback: ReplayPlaybackState | null = null;
  private replayReturnModal: 'none' | 'replays' | 'clan_war' = 'none';
  private scoutingWarTarget: ClanWarParticipant | null = null;
  private scoutBattleState: BattleState | null = null;

  private pools: VFXPools = createVFXPools();
  private camera: CameraState = { x: -120, y: 10, zoom: 0.95 };

  private modal: WechatModalType = 'none';
  private dockDrawer: WechatDockDrawer = 'none';
  private shopCategory: BuildingCategory = 'resource';
  private shopPage = 0;
  private barracksTab: 'troop' | 'spell' = 'troop';
  private barracksPage = 0;
  private labTab: 'troop' | 'spell' = 'troop';
  private labPage = 0;
  private heroTab: HeroType = 'barbarian_king';
  private attackTab: WechatAttackTab = 'campaign';
  private campaignPage = 0;
  private trialPage = 0;
  private selectedTrialBlessing: TrialBlessingId = 'swift_deploy';
  private nightRaidPage = 0;
  private clanWarTab: 'enemies' | 'allies' | 'logs' = 'enemies';
  private clanWarPage = 0;
  private replayPage = 0;
  private guideTab: WechatGuideTab = 'tutorial';
  private guidePage = 0;
  private multiplayerSeed = 0;
  private clanPreference: ReinforcementPreference = 'balanced';
  private recentDonations: ClanDonationEvent[] = [];
  private selectedBuildingId: string | null = null;
  private placingType: BuildingType | null = null;
  private movingBuildingId: string | null = null;
  private expeditionCampNodeId: string | null = null;
  private expeditionAutoAdvanceAtMs: number | null = null;
  private heroEquipmentTab: HeroType = 'barbarian_king';
  private heroEquipmentSlot: 'weapon' | 'armor' = 'weapon';

  private readonly onlineClient: WechatOnlineClient;
  private onlineViewMode: 'rivals' | 'leaderboard' | 'logs' = 'rivals';
  private onlinePage = 0;
  private onlineSearchQuery = '';
  private onlineHeartbeatAcc = 0;

  private toastText: string | null = null;
  private toastUntilMs = 0;

  private hits: HitRegion[] = [];
  private rafId = 0;
  private running = false;
  private lastPerf = 0;
  private villageTickAcc = 0;
  private hoverGrid: { gx: number; gy: number } | null = null;

  private battleSpeed: 1 | 2 = 1;
  private holdDeploy: {
    active: boolean;
    x: number;
    y: number;
    elapsedSec: number;
    firedCount: number;
  } | null = null;

  // Touch gesture state
  private activeTouches = new Map<number, { x: number; y: number }>();
  private dragStart: { x: number; y: number; camX: number; camY: number; moved: boolean } | null = null;
  private pinchStart: { dist: number; zoom: number } | null = null;

  constructor(platform: MiniGamePlatformAdapter) {
    this.platform = platform;
    this.onlineClient = new WechatOnlineClient();
    const loaded = loadSavedVillage(platform.nowMs());
    this.village = loaded.village;
    this.hasSavedProgress = loaded.hasSave;
    this.camera = { x: -120, y: 10, zoom: this.getAdaptiveZoom('village') };
  }

  private getAdaptiveZoom(targetMode: 'village' | 'battle'): number {
    const base = targetMode === 'village' ? 0.95 : 0.9;
    const usableW = Math.max(320, this.platform.width - this.platform.safeLeft - this.platform.safeRight);
    const usableH = Math.max(240, this.platform.height - this.platform.safeTop - this.platform.safeBottom);
    const factor = Math.max(0.74, Math.min(1.32, Math.min(usableW / 844, usableH / 390)));
    return Math.round(base * factor * 100) / 100;
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    preloadBuildingSprites();
    preloadTroopSprites();
    this.lastPerf = this.platform.nowPerf();
    this.syncBgmTrack();
    this.scheduleNextFrame();
  }

  public stop(): void {
    this.running = false;
    if (this.rafId) {
      this.platform.cancelFrame(this.rafId);
      this.rafId = 0;
    }
  }

  public updateViewport(metrics: {
    width: number;
    height: number;
    dpr: number;
    safeLeft: number;
    safeRight: number;
    safeTop: number;
    safeBottom: number;
    menuReserveRight?: number;
  }): void {
    this.platform.width = metrics.width;
    this.platform.height = metrics.height;
    this.platform.dpr = metrics.dpr;
    this.platform.safeLeft = metrics.safeLeft;
    this.platform.safeRight = metrics.safeRight;
    this.platform.safeTop = metrics.safeTop;
    this.platform.safeBottom = metrics.safeBottom;
    if (typeof metrics.menuReserveRight === 'number') {
      this.platform.menuReserveRight = metrics.menuReserveRight;
    }
  }

  public getStateSummary() {
    return {
      screen: this.screen,
      mode: this.mode,
      modal: this.modal,
      village: this.village,
      battle: this.battle,
      replayPlayback: this.replayPlayback,
      scoutingWarTarget: this.scoutingWarTarget,
      hitsCount: this.hits.length,
    };
  }

  public getHitRegions(): Array<{ id: string; x: number; y: number; w: number; h: number }> {
    return this.hits.map(({ id, x, y, w, h }) => ({ id, x, y, w, h }));
  }

  public handleAppShow(): void {
    sound.setPageHidden(false);
    const now = this.platform.nowMs();
    if (this.mode === 'village') {
      const { next } = tickVillage(this.village, now);
      this.village = ensureDailyMissions(next);
    }
    this.syncBgmTrack();
  }

  public handleAppHide(): void {
    sound.setPageHidden(true);
    this.flushSave();
  }

  public handleTouchStart(points: Array<{ id: number; x: number; y: number }>): void {
    sound.unlockAudio();
    for (const p of points) {
      this.activeTouches.set(p.id, { x: p.x, y: p.y });
    }
    if (this.activeTouches.size === 1) {
      const first = points[0];
      this.dragStart = {
        x: first.x,
        y: first.y,
        camX: this.camera.x,
        camY: this.camera.y,
        moved: false,
      };
      this.pinchStart = null;
      const isUiTouch = Boolean(findHitRegionAt(this.hits, first.x, first.y));
      if (
        !isUiTouch &&
        this.screen === 'playing' &&
        this.mode === 'battle' &&
        this.modal === 'none' &&
        !this.replayPlayback &&
        !this.scoutingWarTarget &&
        this.battle &&
        !this.battle.isNightRaid
      ) {
        this.holdDeploy = {
          active: true,
          x: first.x,
          y: first.y,
          elapsedSec: 0,
          firedCount: 0,
        };
      } else {
        this.holdDeploy = null;
      }
    } else if (this.activeTouches.size >= 2) {
      const vals = Array.from(this.activeTouches.values());
      const dist = Math.hypot(vals[0].x - vals[1].x, vals[0].y - vals[1].y);
      this.pinchStart = { dist: Math.max(10, dist), zoom: this.camera.zoom };
      this.dragStart = null;
      this.holdDeploy = null;
    }
  }

  public handleTouchMove(points: Array<{ id: number; x: number; y: number }>): void {
    for (const p of points) {
      if (this.activeTouches.has(p.id)) {
        this.activeTouches.set(p.id, { x: p.x, y: p.y });
      }
    }
    if (this.activeTouches.size >= 2 && this.pinchStart) {
      const vals = Array.from(this.activeTouches.values());
      const dist = Math.hypot(vals[0].x - vals[1].x, vals[0].y - vals[1].y);
      const ratio = dist / this.pinchStart.dist;
      this.camera.zoom = Math.max(0.55, Math.min(1.75, this.pinchStart.zoom * ratio));
      this.holdDeploy = null;
      return;
    }
    if (this.activeTouches.size === 1 && this.dragStart && this.modal === 'none' && this.screen === 'playing') {
      const vals = Array.from(this.activeTouches.values());
      const dx = vals[0].x - this.dragStart.x;
      const dy = vals[0].y - this.dragStart.y;
      if (Math.hypot(dx, dy) > 8) {
        this.dragStart.moved = true;
        this.holdDeploy = null;
        this.camera.x = Math.max(-560, Math.min(560, this.dragStart.camX - dx / this.camera.zoom));
        this.camera.y = Math.max(-340, Math.min(340, this.dragStart.camY - dy / this.camera.zoom));
      } else if (this.holdDeploy) {
        this.holdDeploy.x = vals[0].x;
        this.holdDeploy.y = vals[0].y;
      }
      const w = screenToWorld(vals[0].x, vals[0].y, this.platform.width, this.platform.height, this.camera);
      this.hoverGrid = worldToGrid(w.x, w.y);
    }
  }

  public handleTouchEnd(changed: Array<{ id: number; x: number; y: number }>): void {
    const holdFired = (this.holdDeploy?.firedCount ?? 0) > 0;
    const singleTapCandidate =
      !holdFired &&
      this.activeTouches.size === 1 &&
      this.dragStart &&
      !this.dragStart.moved &&
      changed.length > 0;
    const tapPoint = changed[0];

    for (const p of changed) {
      this.activeTouches.delete(p.id);
    }
    if (this.activeTouches.size < 2) {
      this.pinchStart = null;
    }
    if (this.activeTouches.size === 0) {
      this.dragStart = null;
      this.holdDeploy = null;
      this.hoverGrid = null;
    }

    if (singleTapCandidate && tapPoint) {
      this.handleTap(tapPoint.x, tapPoint.y);
    }
  }

  public handleTap(x: number, y: number): void {
    sound.unlockAudio();
    const uiHit = findHitRegionAt(this.hits, x, y);
    if (uiHit) {
      uiHit.onTap();
      return;
    }

    if (this.screen !== 'playing' || this.modal !== 'none') return;
    if (this.replayPlayback || this.scoutingWarTarget) return;

    const w = screenToWorld(x, y, this.platform.width, this.platform.height, this.camera);
    const grid = worldToGrid(w.x, w.y);

    if (this.mode === 'battle' && this.battle) {
      if (this.battle.isNightRaid) {
        if (this.battle.nightRaidConfig?.selectedTacticalSkill === 'lightning') {
          const hit = castTacticalLightning(this.battle, grid.gx, grid.gy, this.pools);
          if (!hit) {
            this.showToast('落雷冷却中或无法施放');
          }
        }
        return;
      }
      const res = deployCardAt(this.battle, grid.gx, grid.gy, this.pools);
      if (!res.deployed && res.reason) {
        this.showToast(res.reason);
      }
      return;
    }

    const now = this.platform.nowMs();
    if (this.placingType) {
      const size = BUILDING_CATALOG[this.placingType].size;
      const gx = Math.floor(grid.gx - size / 2 + 0.5);
      const gy = Math.floor(grid.gy - size / 2 + 0.5);
      const res = startPlaceNewBuilding(this.village, this.placingType, gx, gy, now);
      if (res.ok) {
        this.village = recordMissionProgress(res.next, 'upgrade_or_build', 1);
        this.selectedBuildingId = res.buildingId;
        if (this.placingType !== 'wall') {
          this.placingType = null;
        }
        sound.playBuildPlace();
        this.flushSave();
      } else {
        this.showToast(res.reason);
      }
      return;
    }

    if (this.movingBuildingId) {
      const b = this.village.buildings.find((item) => item.id === this.movingBuildingId);
      if (b) {
        const size = BUILDING_CATALOG[b.type].size;
        const gx = Math.floor(grid.gx - size / 2 + 0.5);
        const gy = Math.floor(grid.gy - size / 2 + 0.5);
        const res = moveBuilding(this.village, this.movingBuildingId, gx, gy);
        if (res.ok) {
          this.village = res.next;
          this.movingBuildingId = null;
          sound.playBuildPlace();
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      }
      return;
    }

    // Hit test buildings front-to-back
    const sorted = [...this.village.buildings].sort(
      (a, b) =>
        b.gx +
        b.gy +
        BUILDING_CATALOG[b.type].size -
        (a.gx + a.gy + BUILDING_CATALOG[a.type].size)
    );
    const hit = sorted.find((b) => {
      const s = BUILDING_CATALOG[b.type].size;
      return grid.gx >= b.gx && grid.gx <= b.gx + s && grid.gy >= b.gy && grid.gy <= b.gy + s;
    });

    if (hit) {
      const collectThreshold = hit.type === 'dark_elixir_drill' ? 1 : 12;
      if (
        (hit.type === 'gold_mine' ||
          hit.type === 'elixir_collector' ||
          hit.type === 'dark_elixir_drill') &&
        (hit.storedResource ?? 0) >= collectThreshold &&
        hit.upgradingToLevel === undefined
      ) {
        const col = collectBuildingResource(this.village, hit.id);
        if (col.collectedAmount > 0) {
          if (col.resourceType === 'gold') {
            this.village = recordMissionProgress(col.next, 'collect_gold', col.collectedAmount);
            sound.playCollectGold();
          } else if (col.resourceType === 'elixir') {
            this.village = recordMissionProgress(col.next, 'collect_elixir', col.collectedAmount);
            sound.playCollectElixir();
          } else if (col.resourceType === 'dark_elixir') {
            this.village = recordMissionProgress(col.next, 'collect_dark_elixir', col.collectedAmount);
            sound.playCollectElixir();
          } else {
            this.village = col.next;
            sound.playCollectElixir();
          }
          const unitLabel =
            col.resourceType === 'gold'
              ? '金币'
              : col.resourceType === 'elixir'
                ? '圣水'
                : '暗黑重油';
          this.showToast(`收集 +${col.collectedAmount} ${unitLabel}`);
          this.flushSave();
          return;
        }
      }
      sound.playClick();
      this.selectedBuildingId = hit.id;
    } else {
      this.selectedBuildingId = null;
    }
  }

  public stepAndRender(nowPerf: number): void {
    const rawDt = (nowPerf - this.lastPerf) / 1000;
    this.lastPerf = nowPerf;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    const nowEpoch = this.platform.nowMs();

    if (this.toastText && nowEpoch >= this.toastUntilMs) {
      this.toastText = null;
    }

    if (this.screen === 'title') {
      const t = nowPerf * 0.00025;
      this.camera.x = Math.sin(t) * 60 - 150;
      this.camera.y = Math.cos(t * 0.8) * 40 + 12;
      this.camera.zoom = this.getAdaptiveZoom('village');
    } else if (this.replayPlayback) {
      stepReplayPlayback(this.replayPlayback, dt, this.pools);
    } else if (this.screen === 'playing' && this.mode === 'battle' && this.battle) {
      const hold = this.holdDeploy;
      const card = this.battle.selectedCard;
      if (
        hold?.active &&
        !this.battle.isNightRaid &&
        card &&
        (card.kind === 'troop' || card.kind === 'reinforcement')
      ) {
        hold.elapsedSec += dt;
        const threshold = hold.firedCount === 0 ? 0.24 : 0.13;
        if (hold.elapsedSec >= threshold) {
          hold.elapsedSec = 0;
          const w = screenToWorld(hold.x, hold.y, this.platform.width, this.platform.height, this.camera);
          const grid = worldToGrid(w.x, w.y);
          const res = deployCardAt(this.battle, grid.gx, grid.gy, this.pools);
          if (res.deployed) {
            hold.firedCount += 1;
          } else {
            hold.active = false;
          }
        }
      }

      const prevPhase = this.battle.phase;
      const speedSteps = this.battle.isNightRaid ? 1 : this.battleSpeed;
      for (let s = 0; s < speedSteps; s++) {
        if (this.battle.phase === 'ended') break;
        if (this.battle.isNightRaid) {
          stepNightRaid(this.battle, dt, this.pools);
        }
        stepBattle(this.battle, dt, this.pools);
      }
      if (this.battle.phase === 'ended' && prevPhase !== 'ended') {
        this.commitFinishedBattleResult();
        this.screen = 'gameover';
        if (
          this.battle.isExpedition &&
          this.battle.result?.victory &&
          getNextExpeditionChallengeNode(this.village.expeditionState)
        ) {
          this.expeditionAutoAdvanceAtMs = nowPerf + 1600;
        }
        this.syncBgmTrack();
      }
    }

    if (
      this.screen === 'gameover' &&
      this.expeditionAutoAdvanceAtMs !== null &&
      nowPerf >= this.expeditionAutoAdvanceAtMs
    ) {
      this.expeditionAutoAdvanceAtMs = null;
      this.continueNextExpedition();
    }

    this.villageTickAcc += dt;
    if (this.villageTickAcc >= 1.0) {
      this.villageTickAcc = 0;
      if (this.screen === 'playing' && this.mode === 'village' && !this.scoutingWarTarget) {
        const prevWar = this.village.clanWar;
        const { next, completedUpgrades } = tickVillage(this.village, nowEpoch);
        const synced = tickClanWarState(ensureDailyMissions(next), nowEpoch);
        this.village = synced;
        if (completedUpgrades.length > 0) {
          sound.playUpgradeComplete();
          const first = completedUpgrades[0];
          this.showToast(`${BUILDING_CATALOG[first.type].name} 升级至 Lv.${first.level} 完成`);
          this.flushSave();
        } else if (prevWar && synced.clanWar && synced.clanWar !== prevWar) {
          this.flushSave();
        }
      }
    }

    if (this.onlineClient.isSignedIn()) {
      this.onlineHeartbeatAcc += dt;
      if (this.onlineHeartbeatAcc >= 45) {
        this.onlineHeartbeatAcc = 0;
        void this.onlineClient.sendHeartbeat(true);
      }
    } else {
      this.onlineHeartbeatAcc = 0;
    }

    const { ctx, width, height, dpr } = this.platform;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.scoutingWarTarget && this.scoutBattleState) {
      renderBattleCanvas(
        ctx,
        width,
        height,
        this.camera,
        this.scoutBattleState,
        this.pools,
        nowEpoch,
        null,
        { hideDamageTexts: true }
      );
    } else if (this.replayPlayback) {
      renderBattleCanvas(
        ctx,
        width,
        height,
        this.camera,
        this.replayPlayback.battle,
        this.pools,
        nowEpoch,
        null
      );
    } else if (this.mode === 'battle' && this.battle && this.screen !== 'title') {
      renderBattleCanvas(ctx, width, height, this.camera, this.battle, this.pools, nowEpoch, this.hoverGrid);
    } else {
      renderVillageCanvas(ctx, width, height, this.camera, this.village, nowEpoch, {
        selectedBuildingId: this.screen === 'title' ? null : this.selectedBuildingId,
        placingType: this.placingType,
        movingBuildingId: this.movingBuildingId,
        hoverGrid: this.hoverGrid,
      });
    }

    const uiState: WechatUIState = {
      screen: this.screen,
      mode: this.mode,
      hasSavedProgress: this.hasSavedProgress,
      village: this.village,
      battle: this.battle,
      replayPlayback: this.replayPlayback,
      replayReturnModal: this.replayReturnModal,
      scoutingWarTarget: this.scoutingWarTarget,
      nowMs: nowEpoch,
      modal: this.modal,
      dockDrawer: this.dockDrawer,
      shopCategory: this.shopCategory,
      shopPage: this.shopPage,
      barracksTab: this.barracksTab,
      barracksPage: this.barracksPage,
      labTab: this.labTab,
      labPage: this.labPage,
      heroTab: this.heroTab,
      attackTab: this.attackTab,
      campaignPage: this.campaignPage,
      trialPage: this.trialPage,
      selectedTrialBlessing: this.selectedTrialBlessing,
      nightRaidPage: this.nightRaidPage,
      clanWarTab: this.clanWarTab,
      clanWarPage: this.clanWarPage,
      replayPage: this.replayPage,
      guideTab: this.guideTab,
      guidePage: this.guidePage,
      multiplayerSeed: this.multiplayerSeed,
      clanPreference: this.clanPreference,
      recentDonations: this.recentDonations,
      selectedBuildingId: this.selectedBuildingId,
      placingType: this.placingType,
      movingBuildingId: this.movingBuildingId,
      muted: sound.isMuted(),
      bgmVolume: sound.getBgmVolume(),
      battleSpeed: this.battleSpeed,
      toastText: this.toastText,
      expeditionCampNodeId: this.expeditionCampNodeId,
      heroEquipmentTab: this.heroEquipmentTab,
      heroEquipmentSlot: this.heroEquipmentSlot,
      onlineSnapshot: this.onlineClient.getSnapshot(),
      onlineViewMode: this.onlineViewMode,
      onlinePage: this.onlinePage,
      onlineSearchQuery: this.onlineSearchQuery,
    };

    this.hits = renderWechatUI(
      ctx,
      {
        width,
        height,
        safeLeft: this.platform.safeLeft,
        safeRight: this.platform.safeRight,
        safeTop: this.platform.safeTop,
        safeBottom: this.platform.safeBottom,
        menuReserveRight: this.platform.menuReserveRight,
      },
      uiState,
      this.getActions()
    );
  }

  private scheduleNextFrame(): void {
    if (!this.running) return;
    this.rafId = this.platform.scheduleFrame((t) => {
      if (!this.running) return;
      this.stepAndRender(t);
      this.scheduleNextFrame();
    });
  }

  private showToast(msg: string): void {
    this.toastText = msg;
    this.toastUntilMs = this.platform.nowMs() + 2200;
    this.platform.onShowToast?.(msg);
  }

  private syncBgmTrack(): void {
    sound.setBgmTrack(resolveBgmTrack(this.screen, this.mode));
  }

  private flushSave(): void {
    if (this.battle?.result && !this.battleResultApplied) {
      this.commitFinishedBattleResult();
      return;
    }
    if (this.mode === 'village') {
      const { next } = tickVillage(this.village, this.platform.nowMs());
      this.village = tickClanWarState(ensureDailyMissions(next), this.platform.nowMs());
    }
    if (saveVillageToStorage(this.village)) {
      this.hasSavedProgress = true;
    }
  }

  private commitFinishedBattleResult(): void {
    if (!this.battle?.result || this.battleResultApplied) return;
    this.battleResultApplied = true;

    if (this.battle.isNightRaid && this.battle.nightRaidConfig) {
      const cfg = this.battle.nightRaidConfig;
      const r = this.battle.result;
      this.village = applyNightRaidResultToVillage(
        this.village,
        cfg.stageId,
        r.stars,
        cfg.rewardGems,
        r.lootGold,
        r.lootElixir
      );
    } else if (this.battle.isExpedition) {
      this.village = applyExpeditionBattleResult(this.village, this.battle.result);
    } else {
      const replay = buildReplayFromBattle(this.battle, this.platform.nowMs());
      this.village = syncTutorialProgress(
        applyBattleResultToVillage(this.village, this.battle.result, undefined, replay)
      );
    }

    if (saveVillageToStorage(this.village)) {
      this.hasSavedProgress = true;
    }

    if (
      this.battle.isOnlinePvp &&
      this.battle.onlineTargetUid &&
      this.onlineClient.isSignedIn()
    ) {
      const r = this.battle.result;
      void this.onlineClient.recordPvpResult({
        village: this.village,
        defenderUid: this.battle.onlineTargetUid,
        defenderName: r.targetName,
        defenderTH: this.battle.targetTH,
        stars: r.stars,
        destructionPercent: r.destructionPercent,
        trophyDelta: r.trophyDelta,
        lootGold: r.lootGold,
        lootElixir: r.lootElixir,
        lootDarkElixir: r.lootDarkElixir ?? 0,
        durationSec: r.durationSec,
        victory: r.victory,
      });
    }
  }

  private launchBattle(params: {
    targetName: string;
    targetTH: number;
    isCampaign: boolean;
    campaignStageId?: number;
    isFriendlyChallenge?: boolean;
    isOnlinePvp?: boolean;
    onlineTargetUid?: string;
    isClanWar?: boolean;
    clanWarTargetId?: string;
    clanWarTargetRank?: number;
    isTrial?: boolean;
    trialStageId?: number;
    trialModifier?: TrialModifierId;
    trialBlessing?: TrialBlessingId;
    isExpedition?: boolean;
    expeditionNodeId?: string;
    expeditionNodeType?: ExpeditionNodeType;
    expeditionRewardDust?: number;
    expeditionRewardEquipmentShards?: number;
    expeditionDifficultyMultiplier?: number;
    expeditionEliteTowerBuff?: ExpeditionEliteTowerBuff;
    expeditionBossSpec?: ExpeditionBossSpec;
    rewardGold: number;
    rewardElixir: number;
    rewardDarkElixir?: number;
    buildings: Array<{ type: BuildingType; level: number; gx: number; gy: number }>;
  }): void {
    sound.playClick();
    this.pools = createVFXPools();
    this.replayPlayback = null;
    this.scoutingWarTarget = null;
    this.scoutBattleState = null;
    this.battle = createBattleState({
      targetName: params.targetName,
      targetTH: params.targetTH,
      isCampaign: params.isCampaign,
      campaignStageId: params.campaignStageId,
      isFriendlyChallenge: params.isFriendlyChallenge,
      isOnlinePvp: params.isOnlinePvp,
      onlineTargetUid: params.onlineTargetUid,
      isClanWar: params.isClanWar,
      clanWarTargetId: params.clanWarTargetId,
      clanWarTargetRank: params.clanWarTargetRank,
      isTrial: params.isTrial,
      trialStageId: params.trialStageId,
      trialModifier: params.trialModifier,
      trialBlessing: params.trialBlessing,
      isExpedition: params.isExpedition,
      expeditionNodeId: params.expeditionNodeId,
      expeditionNodeType: params.expeditionNodeType,
      expeditionRewardDust: params.expeditionRewardDust,
      expeditionRewardEquipmentShards: params.expeditionRewardEquipmentShards,
      expeditionDifficultyMultiplier: params.expeditionDifficultyMultiplier,
      expeditionEliteTowerBuff: params.expeditionEliteTowerBuff,
      expeditionBossSpec: params.expeditionBossSpec,
      rewardGold: params.rewardGold,
      rewardElixir: params.rewardElixir,
      rewardDarkElixir: params.rewardDarkElixir ?? 0,
      layout: params.buildings,
      playerVillage: this.village,
    });
    this.battleResultApplied = false;
    this.camera = { x: 0, y: 0, zoom: this.getAdaptiveZoom('battle') };
    this.modal = 'none';
    this.expeditionCampNodeId = null;
    this.expeditionAutoAdvanceAtMs = null;
    this.dockDrawer = 'none';
    this.selectedBuildingId = null;
    this.placingType = null;
    this.movingBuildingId = null;
    this.mode = 'battle';
    this.screen = 'playing';
    this.syncBgmTrack();
  }

  private continueNextExpedition(): void {
    this.expeditionAutoAdvanceAtMs = null;
    this.commitFinishedBattleResult();
    const nextNode = getNextExpeditionChallengeNode(this.village.expeditionState);
    if (!nextNode) {
      this.battle = null;
      this.battleResultApplied = false;
      this.dockDrawer = 'none';
      this.camera = { x: 0, y: 0, zoom: this.getAdaptiveZoom('village') };
      this.mode = 'village';
      this.screen = 'playing';
      this.modal = 'expedition';
      this.syncBgmTrack();
      return;
    }
    this.launchBattle({
      targetName: nextNode.name,
      targetTH: nextNode.targetTH,
      isCampaign: false,
      isExpedition: true,
      expeditionNodeId: nextNode.id,
      expeditionNodeType: nextNode.type,
      expeditionRewardDust: nextNode.rewardDust,
      expeditionRewardEquipmentShards: nextNode.rewardEquipmentShards,
      expeditionDifficultyMultiplier:
        nextNode.difficultyMultiplier ??
        this.village.expeditionState?.difficultyMultiplier ??
        1,
      expeditionEliteTowerBuff: nextNode.eliteTowerBuff,
      expeditionBossSpec: nextNode.bossSpec,
      rewardGold: nextNode.rewardGold,
      rewardElixir: nextNode.rewardElixir,
      rewardDarkElixir: nextNode.rewardDarkElixir,
      buildings: nextNode.layout,
    });
  }

  private startReplaySession(replay: BattleReplay, returnModal: 'replays' | 'clan_war'): void {
    sound.playClick();
    this.pools = createVFXPools();
    this.scoutingWarTarget = null;
    this.scoutBattleState = null;
    this.replayPlayback = createReplayPlayback(replay, 1);
    this.replayReturnModal = returnModal;
    this.modal = 'none';
    this.dockDrawer = 'none';
    this.mode = 'battle';
    this.screen = 'playing';
    this.camera = { x: 0, y: 0, zoom: this.getAdaptiveZoom('battle') };
    this.syncBgmTrack();
  }

  private getActions(): WechatUIActions {
    return {
      onStartGame: () => {
        sound.playClick();
        this.camera = { x: 0, y: 0, zoom: this.getAdaptiveZoom('village') };
        this.dockDrawer = 'none';
        this.screen = 'playing';
        this.mode = 'village';
        this.syncBgmTrack();
      },
      onOpenModal: (modal) => {
        sound.playClick();
        if (modal === 'guide') {
          this.village = syncTutorialProgress(this.village);
        }
        this.dockDrawer = 'none';
        this.modal = modal;
      },
      onCloseModal: () => {
        sound.playClick();
        this.dockDrawer = 'none';
        this.modal = 'none';
      },
      onToggleDockDrawer: (drawer) => {
        sound.playClick();
        this.dockDrawer = this.dockDrawer === drawer ? 'none' : drawer;
      },
      onSetGuideTab: (tab) => {
        sound.playClick();
        this.guideTab = tab;
        this.guidePage = 0;
      },
      onSetGuidePage: (page) => {
        sound.playClick();
        this.guidePage = Math.max(0, page);
      },
      onClaimTutorialReward: (stepId: TutorialStepId) => {
        const res = claimTutorialStepReward(this.village, stepId);
        if (res.ok) {
          this.village = res.next;
          sound.playUpgradeComplete();
          this.showToast(
            `引导奖励：+${formatRewardLabel(res.step.rewardType, res.step.rewardAmount)}`
          );
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onToggleTutorialBanner: (show: boolean) => {
        sound.playClick();
        this.village = show
          ? reopenTutorial(this.village)
          : dismissTutorial(this.village);
        this.showToast(show ? '已开启顶部引导条' : '已暂隐引导条，可在「图鉴」恢复');
        this.flushSave();
      },
      onExecuteTutorialAction: (target: TutorialActionTarget) => {
        sound.playClick();
        this.modal = 'none';
        switch (target) {
          case 'collect_all':
            this.getActions().onCollectAll();
            break;
          case 'open_shop':
            this.modal = 'shop';
            break;
          case 'open_barracks':
            this.modal = 'barracks';
            break;
          case 'open_attack':
            this.attackTab = 'campaign';
            this.modal = 'attack';
            break;
          case 'open_clan_castle':
            this.modal = 'clan_castle';
            break;
        }
      },
      onToggleMute: () => {
        sound.toggleMute();
      },
      onCycleBgmVolume: () => {
        const cur = sound.getBgmVolume();
        const nextIdx =
          (BGM_VOLUME_STEPS.findIndex((v) => Math.abs(v - cur) < 0.08) + 1) %
          BGM_VOLUME_STEPS.length;
        sound.setBgmVolume(BGM_VOLUME_STEPS[nextIdx]);
        sound.playClick();
      },
      onCollectAll: () => {
        let cur = this.village;
        let gold = 0;
        let elixir = 0;
        let darkElixir = 0;
        for (const b of cur.buildings) {
          if ((b.storedResource ?? 0) >= 1 && b.upgradingToLevel === undefined) {
            const res = collectBuildingResource(cur, b.id);
            cur = res.next;
            if (res.resourceType === 'gold') gold += res.collectedAmount;
            if (res.resourceType === 'elixir') elixir += res.collectedAmount;
            if (res.resourceType === 'dark_elixir') darkElixir += res.collectedAmount;
          }
        }
        if (gold > 0 || elixir > 0 || darkElixir > 0) {
          if (gold > 0) cur = recordMissionProgress(cur, 'collect_gold', gold);
          if (elixir > 0) cur = recordMissionProgress(cur, 'collect_elixir', elixir);
          if (darkElixir > 0) cur = recordMissionProgress(cur, 'collect_dark_elixir', darkElixir);
          this.village = syncTutorialProgress(cur);
          if (gold >= elixir) sound.playCollectGold();
          else sound.playCollectElixir();
          this.showToast(
            `已收矿 +${gold}金 +${elixir}水${darkElixir > 0 ? ` +${darkElixir}黑油` : ''}`
          );
          this.flushSave();
        } else {
          this.showToast('仓库已满或暂无可收集资源');
        }
      },
      onZoomDelta: (delta) => {
        this.camera.zoom = Math.max(0.55, Math.min(1.75, this.camera.zoom + delta));
      },
      onCenterCamera: () => {
        sound.playClick();
        this.camera = { x: 0, y: 0, zoom: this.getAdaptiveZoom('village') };
      },
      onSetShopCategory: (cat) => {
        sound.playClick();
        this.shopCategory = cat;
        this.shopPage = 0;
      },
      onSetShopPage: (page) => {
        sound.playClick();
        this.shopPage = Math.max(0, page);
      },
      onSelectShopBuilding: (type) => {
        sound.playClick();
        this.modal = 'none';
        this.selectedBuildingId = null;
        this.movingBuildingId = null;
        this.placingType = type;
      },
      onBatchUpgradeBuilding: (type) => {
        const res = batchUpgradeBuildingsByType(this.village, type, this.platform.nowMs());
        if (res.ok) {
          this.village = syncTutorialProgress(
            recordMissionProgress(res.next, 'upgrade_or_build', res.upgradedCount)
          );
          sound.playBuildPlace();
          this.showToast(`已一键升级 ${res.upgradedCount} 座${BUILDING_CATALOG[type].name}`);
          this.flushSave();
        } else {
          this.showToast(res.reason ?? '当前无可升级建筑');
        }
      },
      onCancelPlacementOrMove: () => {
        this.placingType = null;
        this.movingBuildingId = null;
      },
      onCollectBuilding: (id) => {
        const res = collectBuildingResource(this.village, id);
        if (res.collectedAmount > 0) {
          if (res.resourceType === 'gold') {
            this.village = recordMissionProgress(res.next, 'collect_gold', res.collectedAmount);
            sound.playCollectGold();
          } else if (res.resourceType === 'elixir') {
            this.village = recordMissionProgress(res.next, 'collect_elixir', res.collectedAmount);
            sound.playCollectElixir();
          } else {
            this.village = res.next;
            sound.playCollectElixir();
          }
          this.showToast(`收集 +${res.collectedAmount}`);
          this.flushSave();
        } else {
          this.showToast('仓库已满');
        }
      },
      onUpgradeBuilding: (id) => {
        const res = startUpgradeBuilding(this.village, id, this.platform.nowMs());
        if (res.ok) {
          this.village = recordMissionProgress(res.next, 'upgrade_or_build', 1);
          sound.playBuildPlace();
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onFinishWithGems: (id) => {
        const res = finishUpgradeWithGems(this.village, id, this.platform.nowMs());
        if (res.ok) {
          this.village = res.next;
          sound.playUpgradeComplete();
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onStartMoveBuilding: (id) => {
        this.movingBuildingId = id;
        this.selectedBuildingId = null;
      },
      onSetBarracksTab: (tab) => {
        sound.playClick();
        this.barracksTab = tab;
        this.barracksPage = 0;
      },
      onSetBarracksPage: (page) => {
        sound.playClick();
        this.barracksPage = Math.max(0, page);
      },
      onTrainTroop: (t) => {
        const res = trainTroop(this.village, t);
        if (res.ok) {
          this.village = recordMissionProgress(res.next, 'train_troops', 1);
          sound.playClick();
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onDismissTroop: (t) => {
        this.village = dismissTroop(this.village, t);
        sound.playClick();
        this.flushSave();
      },
      onBrewSpell: (s) => {
        const res = brewSpell(this.village, s);
        if (res.ok) {
          this.village = res.next;
          sound.playSpellCast(s === 'heal');
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onDismissSpell: (s) => {
        this.village = dismissSpell(this.village, s);
        sound.playClick();
        this.flushSave();
      },
      onRepeatTrainingQueue: () => {
        const res = repeatTrainingQueue(this.village);
        if (res.ok) {
          this.village = recordMissionProgress(res.next, 'train_troops', res.trainedTroopsCount);
          sound.playUpgradeComplete();
          this.showToast(
            `已按上局补兵：+${res.trainedTroopsCount} 兵 +${res.brewedSpellsCount} 法术`
          );
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onSetLabTab: (tab) => {
        sound.playClick();
        this.labTab = tab;
        this.labPage = 0;
      },
      onSetLabPage: (page) => {
        sound.playClick();
        this.labPage = Math.max(0, page);
      },
      onUpgradeTroop: (t) => {
        const res = upgradeTroop(this.village, t);
        if (res.ok) {
          this.village = res.next;
          sound.playUpgradeComplete();
          this.showToast(`${TROOP_CATALOG[t].name} 升级至 Lv.${res.newLevel}`);
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onUpgradeSpell: (s) => {
        const res = upgradeSpell(this.village, s);
        if (res.ok) {
          this.village = res.next;
          sound.playUpgradeComplete();
          this.showToast(`法术研究完成 · Lv.${res.newLevel}`);
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onSetHeroTab: (hero) => {
        sound.playClick();
        this.heroTab = hero;
      },
      onToggleHeroSleep: (hero) => {
        this.village =
          hero === 'barbarian_king'
            ? toggleHeroKingSleep(this.village)
            : toggleHeroQueenSleep(this.village);
        sound.playClick();
        this.flushSave();
      },
      onHealHeroWithGems: (hero) => {
        const now = this.platform.nowMs();
        const res =
          hero === 'barbarian_king'
            ? healHeroKingWithGems(this.village, now)
            : healHeroQueenWithGems(this.village, now);
        if (res.ok) {
          this.village = res.next;
          sound.playUpgradeComplete();
          this.showToast('英雄已立即唤醒就绪');
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onJoinAlliance: (name) => {
        this.village = joinSimulatedAlliance(this.village, name);
        this.recentDonations = [];
        sound.playClick();
        this.showToast(`已加入「${name}」`);
        this.flushSave();
      },
      onSetClanPreference: (pref) => {
        sound.playClick();
        this.clanPreference = pref;
      },
      onRequestReinforcements: () => {
        const now = this.platform.nowMs();
        const res = requestClanReinforcements(this.village, this.clanPreference, now);
        if (res.ok) {
          this.village = res.next;
          this.recentDonations = res.donations;
          const added = res.donations.reduce(
            (sum, d) => sum + TROOP_CATALOG[d.troopType].housingSpace * d.count,
            0
          );
          sound.playUpgradeComplete();
          this.showToast(`联盟增援已抵达 (+${added} 人口)`);
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onDismissReinforcement: (t) => {
        this.village = dismissClanReinforcement(this.village, t);
        sound.playClick();
        this.flushSave();
      },
      onClaimMission: (missionId) => {
        const res = claimDailyMissionReward(this.village, missionId);
        if (res.ok) {
          this.village = res.next;
          sound.playUpgradeComplete();
          this.showToast(`领取奖励 +${res.rewardAmount}`);
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onSetAttackTab: (tab) => {
        sound.playClick();
        this.attackTab = tab;
      },
      onSetCampaignPage: (page) => {
        sound.playClick();
        this.campaignPage = Math.max(0, page);
      },
      onSetTrialPage: (page) => {
        sound.playClick();
        this.trialPage = Math.max(0, page);
      },
      onSelectTrialBlessing: (blessing) => {
        sound.playClick();
        this.selectedTrialBlessing = blessing;
      },
      onSetNightRaidPage: (page) => {
        sound.playClick();
        this.nightRaidPage = Math.max(0, page);
      },
      onRerollOpponent: () => {
        sound.playClick();
        this.multiplayerSeed += 1;
      },
      onStartCampaign: (stageId) => {
        const stage = CAMPAIGN_STAGES.find((s) => s.id === stageId);
        if (!stage) return;
        this.launchBattle({
          targetName: stage.name,
          targetTH: stage.recommendedTH,
          isCampaign: true,
          campaignStageId: stage.id,
          rewardGold: stage.rewardGold,
          rewardElixir: stage.rewardElixir,
          buildings: stage.buildings,
        });
      },
      onStartTrial: (stage, blessing) => {
        this.launchBattle({
          targetName: `${stage.name} · ${stage.subtitle}`,
          targetTH: stage.recommendedTH,
          isCampaign: false,
          isTrial: true,
          trialStageId: stage.id,
          trialModifier: stage.modifierId,
          trialBlessing: blessing,
          rewardGold: stage.rewardGold,
          rewardElixir: stage.rewardElixir,
          buildings: stage.buildings,
        });
      },
      onUnlockUpgradeRelic: (relicId) => {
        const res = unlockOrUpgradeRelic(this.village, relicId);
        if (res.ok) {
          this.village = res.next;
          sound.playUpgradeComplete();
          this.showToast(`${WAR_RELIC_CATALOG[relicId].name} Lv.${res.newLevel} 已装备`);
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onEquipRelic: (relicId) => {
        const res = equipWarRelic(this.village, relicId);
        if (res.ok) {
          this.village = res.next;
          sound.playClick();
          this.showToast(`已装备：${WAR_RELIC_CATALOG[relicId].name}`);
          this.flushSave();
        } else {
          this.showToast(res.reason);
        }
      },
      onStartMultiplayer: () => {
        const opp = generateMultiplayerOpponent(this.village.townHallLevel, this.multiplayerSeed);
        this.launchBattle({
          targetName: opp.name,
          targetTH: opp.thLevel,
          isCampaign: false,
          rewardGold: opp.rewardGold,
          rewardElixir: opp.rewardElixir,
          rewardDarkElixir: opp.rewardDarkElixir,
          buildings: opp.buildings,
        });
      },
      onStartFriendlyChallenge: () => {
        this.launchBattle({
          targetName: '己方村庄 · 友谊演练',
          targetTH: this.village.townHallLevel,
          isCampaign: false,
          isFriendlyChallenge: true,
          rewardGold: 0,
          rewardElixir: 0,
          rewardDarkElixir: 0,
          buildings: this.village.buildings.map((b) => ({
            type: b.type,
            level: Math.max(1, b.level),
            gx: b.gx,
            gy: b.gy,
          })),
        });
      },
      onStartNightRaid: (stageId) => {
        const stage = NIGHT_RAID_STAGES.find((s) => s.id === stageId) ?? NIGHT_RAID_STAGES[0];
        sound.playHorn();
        this.pools = createVFXPools();
        this.replayPlayback = null;
        this.scoutingWarTarget = null;
        this.scoutBattleState = null;
        this.battle = createNightRaidBattle(this.village, stage.id);
        this.battleResultApplied = false;
        this.camera = { x: 0, y: 0, zoom: this.getAdaptiveZoom('battle') };
        this.modal = 'none';
        this.dockDrawer = 'none';
        this.selectedBuildingId = null;
        this.placingType = null;
        this.movingBuildingId = null;
        this.mode = 'battle';
        this.screen = 'playing';
        this.syncBgmTrack();
      },
      onSetClanWarTab: (tab) => {
        sound.playClick();
        this.clanWarTab = tab;
        this.clanWarPage = 0;
      },
      onSetClanWarPage: (page) => {
        sound.playClick();
        this.clanWarPage = Math.max(0, page);
      },
      onStartClanWar: () => {
        const now = this.platform.nowMs();
        const war = startClanWar(this.village, now);
        this.village = {
          ...this.village,
          clanWar: war,
        };
        this.clanWarTab = 'enemies';
        this.clanWarPage = 0;
        sound.playHorn();
        this.showToast(`匹配对手「${war.enemyClanName}」· 进入筹备侦察日`);
        this.flushSave();
      },
      onAdvanceClanWarToBattleDay: () => {
        this.village = advanceClanWarToBattleDay(this.village, this.platform.nowMs());
        sound.playHorn();
        this.showToast('部落对战已进入战斗日，发起掠夺赢取星数！');
        this.flushSave();
      },
      onSettleClanWarNow: () => {
        this.village = settleClanWarNow(this.village, this.platform.nowMs());
        sound.playFanfare();
        this.showToast('部落战已结算');
        this.flushSave();
      },
      onClaimClanWarReward: () => {
        const caps = getResourceCaps(this.village);
        const res = claimClanWarReward(this.village, caps);
        if (res.ok && res.payout) {
          this.village = res.next;
          sound.playUpgradeComplete();
          this.showToast(
            `领取部落战奖励 +${res.payout.gold}金 +${res.payout.elixir}水`
          );
          this.flushSave();
        } else if (res.reason) {
          this.showToast(res.reason);
        }
      },
      onScoutClanWarTarget: (participant) => {
        sound.playClick();
        this.pools = createVFXPools();
        this.scoutingWarTarget = participant;
        const synthetic = createBattleState({
          targetName: participant.name,
          targetTH: participant.thLevel,
          isCampaign: false,
          isClanWar: true,
          clanWarTargetId: participant.id,
          clanWarTargetRank: participant.rank,
          rewardGold: participant.warBonusGold,
          rewardElixir: participant.warBonusElixir,
          rewardDarkElixir: participant.warBonusDarkElixir,
          layout: participant.layout,
          playerVillage: this.village,
        });
        synthetic.selectedCard = null;
        this.scoutBattleState = synthetic;
        this.modal = 'none';
        this.dockDrawer = 'none';
        this.camera = { x: 0, y: 0, zoom: this.getAdaptiveZoom('battle') };
      },
      onExitClanWarScout: () => {
        sound.playClick();
        this.scoutingWarTarget = null;
        this.scoutBattleState = null;
        this.modal = 'clan_war';
        this.camera = { x: 0, y: 0, zoom: this.getAdaptiveZoom('village') };
      },
      onAttackClanWarTarget: (participant) => {
        this.launchBattle({
          targetName: `#${participant.rank} ${participant.name}`,
          targetTH: participant.thLevel,
          isCampaign: false,
          isClanWar: true,
          clanWarTargetId: participant.id,
          clanWarTargetRank: participant.rank,
          rewardGold: participant.warBonusGold,
          rewardElixir: participant.warBonusElixir,
          rewardDarkElixir: participant.warBonusDarkElixir,
          buildings: participant.layout,
        });
      },
      onWatchClanWarLogReplay: (log: ClanWarAttackLog) => {
        const replay = resolveClanWarAttackReplay(this.village, log);
        if (!replay) {
          this.showToast('未找到该场战报的录像数据');
          return;
        }
        this.startReplaySession(replay, 'clan_war');
      },
      onSetReplayPage: (page) => {
        sound.playClick();
        this.replayPage = Math.max(0, page);
      },
      onWatchReplay: (replay, returnModal) => {
        this.startReplaySession(replay, returnModal);
      },
      onDeleteReplay: (replayId) => {
        this.village = {
          ...this.village,
          battleReplays: deleteBattleReplay(this.village.battleReplays, replayId),
        };
        sound.playClick();
        this.flushSave();
      },
      onToggleReplayPause: () => {
        if (!this.replayPlayback || this.replayPlayback.finished) return;
        this.replayPlayback.paused = !this.replayPlayback.paused;
        sound.playClick();
      },
      onCycleReplaySpeed: () => {
        if (!this.replayPlayback) return;
        const cur = this.replayPlayback.speed;
        this.replayPlayback.speed = cur === 1 ? 2 : cur === 2 ? 4 : 1;
        sound.playClick();
      },
      onRestartReplay: () => {
        if (!this.replayPlayback) return;
        const speed = this.replayPlayback.speed;
        this.pools = createVFXPools();
        this.replayPlayback = createReplayPlayback(this.replayPlayback.replay, speed);
        sound.playClick();
      },
      onExitReplay: () => {
        sound.playClick();
        const ret = this.replayReturnModal;
        this.replayPlayback = null;
        this.replayReturnModal = 'none';
        this.mode = 'village';
        this.screen = 'playing';
        this.modal = ret;
        this.camera = { x: 0, y: 0, zoom: this.getAdaptiveZoom('village') };
        this.syncBgmTrack();
      },
      onSelectBattleCard: (card) => {
        if (!this.battle) return;
        if (card.kind === 'flare') {
          if ((this.battle.flareCooldownSec ?? 0) > 0) {
            this.showToast(`集火信号弹冷却中 (${Math.ceil(this.battle.flareCooldownSec ?? 0)}s)`);
            return;
          }
          this.battle.selectedCard =
            this.battle.selectedCard?.kind === 'flare' ? null : { kind: 'flare' };
          sound.playClick();
          return;
        }
        this.battle.selectedCard = card;
        sound.playClick();
      },
      onActivateHeroAbility: (hero) => {
        if (!this.battle) return;
        const res =
          hero === 'barbarian_king'
            ? activateHeroKingAbility(this.battle, this.pools)
            : activateHeroQueenAbility(this.battle, this.pools);
        if (!res.deployed && res.reason) {
          this.showToast(res.reason);
        }
      },
      onActivateWarCry: () => {
        if (!this.battle) return;
        const res = activateBattleWarCry(this.battle, this.pools);
        if (!res.deployed && res.reason) {
          this.showToast(res.reason);
        }
      },
      onToggleBattleSpeed: () => {
        sound.playClick();
        this.battleSpeed = this.battleSpeed === 1 ? 2 : 1;
      },
      onNightRaidSelectLightning: () => {
        const cfg = this.battle?.nightRaidConfig;
        if (!cfg) return;
        cfg.selectedTacticalSkill = cfg.selectedTacticalSkill === 'lightning' ? null : 'lightning';
        sound.playClick();
      },
      onNightRaidOverdrive: () => {
        if (!this.battle) return;
        if (!activateTowerOverdrive(this.battle, this.pools)) {
          this.showToast('防御超载冷却中');
        }
      },
      onNightRaidRepair: () => {
        if (!this.battle) return;
        if (!activateEmergencyRepair(this.battle, this.pools)) {
          this.showToast('紧急维修冷却中');
        }
      },
      onNightRaidMilitia: () => {
        if (!this.battle) return;
        if (!summonMilitiaGuards(this.battle, this.pools)) {
          this.showToast('召唤民兵冷却中');
        }
      },
      onEndBattleEarly: () => {
        if (!this.battle) return;
        if (this.battle.isNightRaid) {
          this.battle.phase = 'ended';
          finalizeNightRaidBattle(this.battle, false);
        } else {
          finalizeBattle(this.battle, true);
        }
        this.commitFinishedBattleResult();
        this.screen = 'gameover';
        if (
          this.battle?.isExpedition &&
          this.battle.result?.victory &&
          getNextExpeditionChallengeNode(this.village.expeditionState)
        ) {
          this.expeditionAutoAdvanceAtMs = this.lastPerf + 1600;
        }
        this.syncBgmTrack();
      },
      onContinueExpeditionBattle: () => {
        this.continueNextExpedition();
      },
      onReturnHomeFromBattle: () => {
        this.expeditionAutoAdvanceAtMs = null;
        this.commitFinishedBattleResult();
        const returnToWar = Boolean(this.battle?.isClanWar);
        const returnToExpedition = Boolean(this.battle?.isExpedition);
        this.battle = null;
        this.battleResultApplied = false;
        this.dockDrawer = 'none';
        this.camera = { x: 0, y: 0, zoom: this.getAdaptiveZoom('village') };
        this.mode = 'village';
        this.screen = 'playing';
        if (returnToExpedition) {
          this.modal = 'expedition';
        } else if (returnToWar) {
          this.modal = 'clan_war';
        }
        this.syncBgmTrack();
      },
      onSaveNow: () => {
        this.flushSave();
        sound.playClick();
        this.showToast('当前记录已保存至微信本地缓存');
      },
      onResetVillage: () => {
        clearVillageSave();
        this.village = ensureDailyMissions(createInitialVillage());
        this.hasSavedProgress = false;
        this.recentDonations = [];
        this.selectedBuildingId = null;
        this.placingType = null;
        this.movingBuildingId = null;
        this.expeditionCampNodeId = null;
        this.modal = 'none';
        this.dockDrawer = 'none';
        sound.playClick();
        this.showToast('村庄已重置为初始状态');
      },
      onStartExpeditionRun: () => {
        this.village = startExpeditionRun(this.village);
        this.expeditionCampNodeId = null;
        sound.playUpgradeComplete();
        this.showToast('地牢远征已开启，请选择第 1 层据点出征');
        this.flushSave();
      },
      onAbandonExpeditionRun: () => {
        this.village = abandonExpeditionRun(this.village);
        this.expeditionCampNodeId = null;
        sound.playClick();
        this.showToast('已撤退放弃当前远征');
        this.flushSave();
      },
      onSelectExpeditionBattle: (node) => {
        this.launchBattle({
          targetName: node.name,
          targetTH: node.targetTH,
          isCampaign: false,
          isExpedition: true,
          expeditionNodeId: node.id,
          expeditionNodeType: node.type,
          expeditionRewardDust: node.rewardDust,
          expeditionRewardEquipmentShards: node.rewardEquipmentShards,
          expeditionDifficultyMultiplier:
            node.difficultyMultiplier ??
            this.village.expeditionState?.difficultyMultiplier ??
            1,
          expeditionEliteTowerBuff: node.eliteTowerBuff,
          expeditionBossSpec: node.bossSpec,
          rewardGold: node.rewardGold,
          rewardElixir: node.rewardElixir,
          rewardDarkElixir: node.rewardDarkElixir,
          buildings: node.layout,
        });
      },
      onOpenExpeditionCamp: (nodeId) => {
        sound.playClick();
        this.expeditionCampNodeId = nodeId;
      },
      onRestAtExpeditionCamp: (nodeId, action) => {
        if (action !== 'pass' && (this.village.expeditionState?.rations ?? 0) <= 0) {
          this.showToast('远征军粮不足，请选择免费轻装休整前行');
          return;
        }
        const next = restAtExpeditionCamp(this.village, nodeId, action);
        if (next !== this.village) {
          this.village = next;
          this.expeditionCampNodeId = null;
          sound.playUpgradeComplete();
          this.showToast(
            action === 'heal'
              ? '英雄血量复苏，并补给 +1 疗伤药水'
              : action === 'recruit'
                ? '成功招募雇佣军并补给 +1 狂暴法术'
                : '已完成轻装休整，解锁下一层前进路线'
          );
          this.flushSave();
        }
      },
      onCommuneAtExpeditionAltar: (nodeId) => {
        const next = communeWithExpeditionAltar(this.village, nodeId);
        if (next !== this.village) {
          this.village = next;
          sound.playHeroDeploy();
          this.showToast('已完成祭坛感应，英雄复苏并获星尘');
          this.flushSave();
        }
      },
      onChooseExpeditionBlessing: (blessingId) => {
        this.village = chooseExpeditionBlessing(this.village, blessingId);
        sound.playUpgradeComplete();
        this.showToast(`获得祝福：${EXPEDITION_BLESSING_CATALOG[blessingId].name}`);
        this.flushSave();
      },
      onSkipExpeditionBlessing: () => {
        this.village = skipExpeditionBlessing(this.village);
        sound.playClick();
        this.flushSave();
      },
      onSetHeroEquipmentTab: (hero) => {
        sound.playClick();
        this.heroEquipmentTab = hero;
      },
      onSetHeroEquipmentSlot: (slot) => {
        sound.playClick();
        this.heroEquipmentSlot = slot;
      },
      onUnlockUpgradeHeroEquipment: (eqId) => {
        const check = canUnlockOrUpgradeEquipment(this.village, eqId);
        if (!check.can) {
          this.showToast(check.reason ?? '遗迹星尘不足');
          return;
        }
        this.village = unlockOrUpgradeEquipment(this.village, eqId);
        const lv = this.village.heroEquipment?.unlockedEquipment?.[eqId]?.level ?? 1;
        sound.playUpgradeComplete();
        this.showToast(`${HERO_EQUIPMENT_CATALOG[eqId].name} 晋升至 Lv.${lv}`);
        this.flushSave();
      },
      onUnlockUpgradeHeroEquipmentWithShards: (eqId) => {
        const check = canUnlockOrUpgradeWithShards(this.village, eqId);
        if (!check.can) {
          this.showToast(check.reason ?? '神装碎片不足');
          return;
        }
        this.village = unlockOrUpgradeWithShards(this.village, eqId);
        const lv = this.village.heroEquipment?.unlockedEquipment?.[eqId]?.level ?? 1;
        sound.playUpgradeComplete();
        this.showToast(`碎片锻造 ${HERO_EQUIPMENT_CATALOG[eqId].name} Lv.${lv}`);
        this.flushSave();
      },
      onEquipHeroEquipment: (hero, eqId) => {
        const next = equipHeroItem(this.village, hero, eqId);
        if (next !== this.village) {
          this.village = next;
          sound.playClick();
          this.showToast(`已穿戴 ${HERO_EQUIPMENT_CATALOG[eqId].name}`);
          this.flushSave();
        }
      },
      onUnequipHeroEquipment: (hero, slot) => {
        this.village = unequipHeroItem(this.village, hero, slot);
        sound.playClick();
        this.showToast('已卸下英雄神装');
        this.flushSave();
      },
      onActivateDualHeroSynergy: () => {
        if (!this.battle) return;
        const res = activateDualHeroSynergy(this.battle, this.pools);
        if (!res.activated && res.reason) {
          this.showToast(res.reason);
        }
      },
      onWechatLogin: () => {
        sound.playClick();
        void this.onlineClient.signInWithWechat(this.village).then((ok) => {
          if (ok) {
            this.showToast('微信联机登录成功，已同步本阵数据');
          } else {
            const err = this.onlineClient.getSnapshot().lastError;
            if (err) this.showToast(err);
          }
        });
      },
      onWechatLogout: () => {
        sound.playClick();
        void this.onlineClient.signOut().then(() => {
          this.showToast('已退出微信联机账号');
        });
      },
      onWechatSyncVillage: () => {
        sound.playClick();
        void this.onlineClient.syncVillageAndRefresh(this.village).then((ok) => {
          if (ok) this.showToast('已将最新村庄阵型同步至联机池');
        });
      },
      onWechatRefreshDirectory: () => {
        sound.playClick();
        void this.onlineClient.refreshDirectory().then(() => {
          this.showToast('已刷新在线玩家列表');
        });
      },
      onWechatEditCommanderName: () => {
        sound.playClick();
        const wxApi = (globalThis as unknown as { wx?: WxMiniGameGlobal }).wx;
        if (wxApi?.showModal) {
          const cur = this.onlineClient.getSnapshot().commanderName;
          wxApi.showModal({
            title: '设置联机指挥官昵称',
            content: cur,
            editable: true,
            placeholderText: '请输入指挥官昵称 (最多36字符)',
            success: (res) => {
              if (res.confirm && typeof res.content === 'string' && res.content.trim()) {
                this.onlineClient.setCommanderName(res.content);
                if (this.onlineClient.isSignedIn()) {
                  void this.onlineClient.syncVillageAndRefresh(this.village);
                }
                this.showToast(`已更新昵称：${res.content.trim().slice(0, 12)}`);
              }
            },
          });
        } else {
          this.showToast('请在微信真机/开发者工具中编辑昵称');
        }
      },
      onWechatEditServerUrl: () => {
        sound.playClick();
        const wxApi = (globalThis as unknown as { wx?: WxMiniGameGlobal }).wx;
        if (wxApi?.showModal) {
          const cur = this.onlineClient.getSnapshot().serverBaseUrl;
          wxApi.showModal({
            title: '设置联机服务器地址',
            content: cur,
            editable: true,
            placeholderText: '例如 https://your-domain.com',
            success: (res) => {
              if (res.confirm && typeof res.content === 'string') {
                const ok = this.onlineClient.setServerBaseUrl(res.content);
                this.showToast(ok ? '联机服务器地址已更新' : '服务器地址格式无效');
              }
            },
          });
        } else {
          this.showToast('请在微信开发者工具中配置服务器域名');
        }
      },
      onWechatEditSearchQuery: () => {
        sound.playClick();
        const wxApi = (globalThis as unknown as { wx?: WxMiniGameGlobal }).wx;
        if (wxApi?.showModal) {
          wxApi.showModal({
            title: '搜索在线指挥官或部落名',
            content: this.onlineSearchQuery,
            editable: true,
            placeholderText: '留空则清除筛选条件',
            success: (res) => {
              if (res.confirm) {
                this.onlineSearchQuery = (res.content ?? '').trim();
                this.onlinePage = 0;
              }
            },
          });
        } else {
          this.onlineSearchQuery = '';
          this.onlinePage = 0;
        }
      },
      onSetOnlineViewMode: (mode) => {
        sound.playClick();
        this.onlineViewMode = mode;
        this.onlinePage = 0;
      },
      onSetOnlinePage: (page) => {
        sound.playClick();
        this.onlinePage = Math.max(0, page);
      },
      onAttackOnlineRival: (rival) => {
        this.launchBattle({
          targetName: `${rival.commanderName}（${rival.clanName}）`,
          targetTH: rival.townHallLevel,
          isCampaign: false,
          isOnlinePvp: true,
          onlineTargetUid: rival.uid,
          rewardGold: rival.lootGoldPool,
          rewardElixir: rival.lootElixirPool,
          rewardDarkElixir: rival.lootDarkElixirPool,
          buildings: rival.buildings,
        });
      },
    };
  }
}
