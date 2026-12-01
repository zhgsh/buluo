/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AttackSelectorModal } from './components/AttackSelectorModal';
import { BarracksModal } from './components/BarracksModal';
import { BattleHUD } from './components/BattleHUD';
import { BattleReplayHUD } from './components/BattleReplayHUD';
import { BattleResultModal } from './components/BattleResultModal';
import { ClanCastleModal } from './components/ClanCastleModal';
import { ClanChat } from './components/ClanChat';
import { DailyMissionsModal } from './components/DailyMissionsModal';
import { PauseModal } from './components/PauseModal';
import { ReplayListModal } from './components/ReplayListModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { VillageEditBar } from './components/VillageEditBar';
import { VillageHUD } from './components/VillageHUD';
import { VillageThumbnailModal } from './components/VillageThumbnailModal';
import { WechatPublishModal } from './components/WechatPublishModal';
import { NightRaidModal } from './components/NightRaidModal';
import { NightRaidHUD } from './components/NightRaidHUD';
import { NightRaidResultModal } from './components/NightRaidResultModal';
import { HeroAltarModal } from './components/HeroAltarModal';
import { LaboratoryModal } from './components/LaboratoryModal';
import { ClanWarModal } from './components/ClanWarModal';
import { GuideCompendiumModal, type GuideTab } from './components/GuideCompendiumModal';
import { WarRelicsModal } from './components/WarRelicsModal';
import { ExpeditionModal } from './components/ExpeditionModal';
import { useFirebaseMatchmaking } from './components/FirebaseMatchmakingContext';
import { HeroEquipmentModal } from './components/HeroEquipmentModal';
import {
  EXPEDITION_BLESSING_CATALOG,
  startExpeditionRun,
  applyExpeditionBattleResult,
  chooseExpeditionBlessing,
  skipExpeditionBlessing,
  restAtExpeditionCamp,
  communeWithExpeditionAltar,
  abandonExpeditionRun,
  getNextExpeditionChallengeNode,
} from './game/expeditionLogic';
import {
  HERO_EQUIPMENT_CATALOG,
  canUnlockOrUpgradeEquipment,
  canUnlockOrUpgradeWithShards,
  unlockOrUpgradeEquipment,
  unlockOrUpgradeWithShards,
  equipHeroItem,
  unequipHeroItem,
  activateDualHeroSynergy,
} from './game/heroEquipmentLogic';
import {
  advanceClanWarToBattleDay,
  claimClanWarReward,
  resolveClanWarAttackReplay,
  settleClanWarNow,
  startClanWar,
  tickClanWarState,
} from './game/clanWarLogic';
import {
  createNightRaidBattle,
  stepNightRaid,
  castTacticalLightning,
  activateTowerOverdrive,
  activateEmergencyRepair,
  summonMilitiaGuards,
  finalizeNightRaidBattle,
  applyNightRaidResultToVillage,
} from './game/nightRaidLogic';
import {
  type GeneratedVillageThumbnail,
  generateVillageThumbnailDataUrl,
} from './game/villageThumbnailRenderer';
import {
  buildReplayFromBattle,
  createReplayPlayback,
  deleteBattleReplay,
  seekReplayPlayback,
  stepReplayPlayback,
  type ReplayPlaybackState,
} from './game/replayLogic';
import {
  activateBattleWarCry,
  activateHeroKingAbility,
  activateHeroQueenAbility,
  createVFXPools,
  createBattleState,
  deployCardAt,
  finalizeBattle,
  type FloatingDamageOverlayItem,
  projectFloatingDamageTexts,
  selectClashRoyaleHandCard,
  stepBattle,
} from './game/battleLogic';
import { renderBattleCanvas, renderVillageCanvas } from './game/canvasRenderer';
import {
  BUILDING_CATALOG,
  GRID_SIZE,
  SPELL_CATALOG,
  SPELL_ORDER,
  TROOP_CATALOG,
  TROOP_ORDER,
  createInitialVillage,
} from './game/catalog';
import {
  CameraState,
  TILE_H,
  TILE_W,
  distanceToBuildingEdge,
  getVillageCenterWorld,
  resetVillageCamera,
  screenToWorld,
  worldToGrid,
} from './game/isoMath';
import { resolveBgmTrack, sound } from './game/sound';
import {
  claimTutorialStepReward,
  dismissTutorial,
  formatRewardLabel,
  reopenTutorial,
  syncTutorialProgress,
  type TutorialActionTarget,
} from './game/guideCatalog';
import type {
  BattleReplay,
  BattleState,
  BuildingType,
  CampaignStage,
  ClanWarAttackLog,
  ClanWarParticipant,
  ExpeditionBossSpec,
  ExpeditionEliteTowerBuff,
  ExpeditionNodeType,
  GameScreenState,
  HeroType,
  PlayMode,
  SpellType,
  TrainingQueueSnapshot,
  TrialBlessingId,
  TrialModifierId,
  TrialStage,
  TroopBattleStage,
  TroopType,
  TutorialStepId,
  VillageState,
  WarRelicId,
} from './game/types';
import {
  WAR_RELIC_CATALOG,
  equipWarRelic,
  unlockOrUpgradeRelic,
} from './game/warRelicsAndTrials';
import {
  type EditModeState,
  applyEditLayoutToVillage,
  autoTileBuildingsInEdit,
  autoTileVillageLayout,
  batchUpgradeBuildingsByType,
  brewSpell,
  cloneTrainingQueue,
  collectBuildingResource,
  createEditModeState,
  deleteFavoriteArmyComposition,
  dismissSpell,
  dismissTroop,
  finishUpgradeWithGems,
  healHeroKingWithGems,
  healHeroQueenWithGems,
  getResourceCaps,
  getVillageMapSize,
  hideAllBuildingsInEdit,
  hideBuildingInEdit,
  moveBuilding,
  placeOrMoveBuildingInEdit,
  queueFavoriteArmyComposition,
  repeatTrainingQueue,
  restoreAllBuildingsInEdit,
  saveFavoriteArmyComposition,
  startPlaceNewBuilding,
  startUpgradeBuilding,
  tickVillage,
  toggleHeroKingSleep,
  toggleHeroQueenSleep,
  trainTroop,
  upgradeSpell,
  upgradeTroop,
} from './game/villageLogic';

import {
  claimDailyCompletionChest,
  claimDailyMissionReward,
  ensureDailyMissions,
  getClaimableMissionCount,
  recordBattleMissions,
  recordMissionProgress,
  rerollDailyMission,
} from './game/dailyMissions';
import {
  type ClanChatEntry,
  type ClanDonationEvent,
  type ReinforcementPreference,
  createInitialClanChatMessages,
  createSimulatedAllianceReply,
  createSimulatedLayoutReply,
  createVillageLayoutShareEntry,
  dismissClanReinforcement,
  formatDonationChatEntries,
  joinSimulatedAlliance,
  requestClanReinforcements,
} from './game/clanLogic';
import {
  applyBattleResultToVillage,
  clearVillageSave,
  loadSavedVillage,
  saveVillageToStorage,
} from './game/saveStorage';

export default function App() {
  const initialLoad = useRef(loadSavedVillage());
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [screen, setScreen] = useState<GameScreenState>(autostart ? 'playing' : 'title');
  const [mode, setMode] = useState<PlayMode>('village');
  const [village, setVillage] = useState<VillageState>(initialLoad.current.village);
  const {
    isSignedIn: onlineSignedIn,
    authChannel,
    authProviderLabel,
    commanderName,
    unreadDefenseCount,
    recordPvpResult,
  } = useFirebaseMatchmaking();
  const isWechatLinked = onlineSignedIn && (authChannel === 'domestic' || Boolean(authProviderLabel?.includes('微信')));
  const [hasSavedProgress, setHasSavedProgress] = useState<boolean>(initialLoad.current.hasSave);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [muted, setMuted] = useState<boolean>(() => sound.isMuted());
  const [bgmVolume, setBgmVolume] = useState<number>(() => sound.getBgmVolume());

  // Modals & Village interaction states
  const [shopOpen, setShopOpen] = useState(false);
  const [barracksOpen, setBarracksOpen] = useState(false);
  const [clanCastleOpen, setClanCastleOpen] = useState(false);
  const [clanChatOpen, setClanChatOpen] = useState(false);
  const [clanChatMessages, setClanChatMessages] = useState<ClanChatEntry[]>(() =>
    createInitialClanChatMessages(initialLoad.current.village.clanName)
  );
  const [unreadClanMessages, setUnreadClanMessages] = useState<number>(2);
  const [recentDonations, setRecentDonations] = useState<ClanDonationEvent[]>([]);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [replaysOpen, setReplaysOpen] = useState(false);
  const [attackOpen, setAttackOpen] = useState(false);
  const [attackInitialTab, setAttackInitialTab] = useState<'campaign' | 'multiplayer' | 'friendly' | 'trial' | 'troop_battle'>('campaign');
  const [nightRaidModalOpen, setNightRaidModalOpen] = useState(false);
  const [heroAltarModalOpen, setHeroAltarModalOpen] = useState(false);
  const [heroAltarInitialHero, setHeroAltarInitialHero] = useState<HeroType>('barbarian_king');
  const [laboratoryOpen, setLaboratoryOpen] = useState(false);
  const [clanWarOpen, setClanWarOpen] = useState(false);
  const [relicsOpen, setRelicsOpen] = useState(false);
  const [expeditionModalOpen, setExpeditionModalOpen] = useState(false);
  const [heroEquipmentModalOpen, setHeroEquipmentModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wechatPublishOpen, setWechatPublishOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideInitialTab, setGuideInitialTab] = useState<GuideTab>('tutorial');
  const [thumbnailPreview, setThumbnailPreview] = useState<GeneratedVillageThumbnail | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [placingType, setPlacingType] = useState<BuildingType | null>(null);
  const [movingBuildingId, setMovingBuildingId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState<EditModeState | null>(null);
  const [editDraggingId, setEditDraggingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Battle & Replay snapshots for React HUD
  const [battleHudSnapshot, setBattleHudSnapshot] = useState<BattleState | null>(null);
  const [replayHudSnapshot, setReplayHudSnapshot] = useState<ReplayPlaybackState | null>(null);
  const [replayReturnTarget, setReplayReturnTarget] = useState<'village' | 'clanWar'>('village');
  const [lastRecordedReplay, setLastRecordedReplay] = useState<BattleReplay | null>(null);
  const [battleSpeed, setBattleSpeed] = useState<1 | 2>(1);
  const [showFloatingDamage, setShowFloatingDamage] = useState<boolean>(true);
  const [floatingDamageItems, setFloatingDamageItems] = useState<FloatingDamageOverlayItem[]>([]);

  // Mutable simulation refs for 60fps Canvas loop
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const screenRef = useRef<GameScreenState>(screen);
  const modeRef = useRef<PlayMode>(mode);
  const villageRef = useRef<VillageState>(village);
  const battleRef = useRef<BattleState | null>(null);
  const replayPlaybackRef = useRef<ReplayPlaybackState | null>(null);
  const battleResultAppliedRef = useRef<boolean>(false);
  const skipNextAutoSaveRef = useRef<boolean>(false);
  const poolsRef = useRef(createVFXPools());
  const showFloatingDamageRef = useRef<boolean>(showFloatingDamage);
  const hadFloatingDamagesRef = useRef<boolean>(false);
  const barracksSessionQueueRef = useRef<TrainingQueueSnapshot>({ army: {}, spells: {} });
  const cameraRef = useRef<CameraState>({ x: 0, y: 0, zoom: 1.05 });
  const keysHeldRef = useRef<Set<string>>(new Set());
  const hoverGridRef = useRef<{ gx: number; gy: number } | null>(null);
  const selectedBuildingIdRef = useRef<string | null>(selectedBuildingId);
  const placingTypeRef = useRef<BuildingType | null>(placingType);
  const movingBuildingIdRef = useRef<string | null>(movingBuildingId);
  const editModeRef = useRef<EditModeState | null>(editMode);
  const editDraggingIdRef = useRef<string | null>(editDraggingId);
  const editDragRef = useRef<{
    active: boolean;
    buildingId: string;
    fromTray: boolean;
    type: BuildingType;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const clanChatOpenRef = useRef<boolean>(clanChatOpen);
  const clanReplyTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const battleSpeedRef = useRef<1 | 2>(battleSpeed);
  const holdDeployRef = useRef<{
    active: boolean;
    elapsedSec: number;
    firedCount: number;
  }>({ active: false, elapsedSec: 0, firedCount: 0 });
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
  });

  useEffect(() => {
    battleSpeedRef.current = battleSpeed;
  }, [battleSpeed]);

  // Sync refs
  useEffect(() => {
    screenRef.current = screen;
    document.body.dataset.state = screen;
  }, [screen]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    villageRef.current = village;
  }, [village]);

  useEffect(() => {
    showFloatingDamageRef.current = showFloatingDamage;
  }, [showFloatingDamage]);

  useEffect(() => {
    clanChatOpenRef.current = clanChatOpen;
    if (clanChatOpen) {
      setUnreadClanMessages(0);
    }
  }, [clanChatOpen]);

  useEffect(() => {
    return () => {
      if (clanReplyTimerRef.current !== null) {
        window.clearTimeout(clanReplyTimerRef.current);
      }
    };
  }, []);

  // Switch looping BGM track based on current game state (Village vs Battle)
  useEffect(() => {
    sound.setBgmTrack(resolveBgmTrack(screen, mode));
  }, [screen, mode]);

  // Unlock Web Audio on user interaction and pause/resume BGM on tab visibility change
  useEffect(() => {
    const onUnlock = () => {
      sound.unlockAudio();
    };
    const onVisibility = () => {
      sound.setPageHidden(document.visibilityState === 'hidden');
    };
    window.addEventListener('pointerdown', onUnlock, { passive: true });
    window.addEventListener('keydown', onUnlock, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', onUnlock);
      window.removeEventListener('keydown', onUnlock);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const commitFinishedBattleResult = useCallback(() => {
    if (replayPlaybackRef.current) return;
    const battle = battleRef.current;
    if (!battle?.result || battleResultAppliedRef.current) return;
    battleResultAppliedRef.current = true;

    if (battle.isNightRaid && battle.nightRaidConfig) {
      const cfg = battle.nightRaidConfig;
      const updated = applyNightRaidResultToVillage(
        villageRef.current,
        cfg.stageId,
        battle.result.stars,
        cfg.rewardGems,
        battle.result.lootGold,
        battle.result.lootElixir
      );
      villageRef.current = updated;
      setVillage(updated);
      saveVillageToStorage(updated);
      setHasSavedProgress(true);
      return;
    }

    if (battle.isExpedition) {
      const updated = applyExpeditionBattleResult(villageRef.current, battle.result);
      const withMissions = recordBattleMissions(updated, battle.result);
      villageRef.current = withMissions;
      setVillage(withMissions);
      saveVillageToStorage(withMissions);
      setHasSavedProgress(true);
      return;
    }

    const replay = buildReplayFromBattle(battle, Date.now());
    setLastRecordedReplay(replay);
    const updated = syncTutorialProgress(
      applyBattleResultToVillage(villageRef.current, battle.result, undefined, replay)
    );
    villageRef.current = updated;
    setVillage(updated);
    saveVillageToStorage(updated);
    setHasSavedProgress(true);
    if (battle.result.isOnlinePvp && battle.result.onlineTargetUid) {
      void recordPvpResult({
        village: updated,
        result: battle.result,
        targetTH: battle.targetTH,
      });
    }
  }, [recordPvpResult]);

  const flushSaveNow = useCallback(() => {
    if (battleRef.current?.result && !battleResultAppliedRef.current) {
      commitFinishedBattleResult();
      return;
    }
    if (modeRef.current === 'village') {
      const { next: ticked } = tickVillage(villageRef.current, Date.now());
      const synced = ensureDailyMissions(ticked);
      villageRef.current = synced;
      saveVillageToStorage(synced);
    } else {
      saveVillageToStorage(villageRef.current);
    }
    setHasSavedProgress(true);
  }, [commitFinishedBattleResult]);

  // Persist complete village state whenever any field changes (buildings, moves, upgrades, stars, missions, resources)
  const lastSavedJsonRef = useRef<string>('');
  useEffect(() => {
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      lastSavedJsonRef.current = '';
      return;
    }
    const serialized = JSON.stringify(village);
    if (serialized !== lastSavedJsonRef.current) {
      lastSavedJsonRef.current = serialized;
      if (saveVillageToStorage(village)) {
        setHasSavedProgress(true);
      }
    }
  }, [village]);

  // Flush save synchronously when browser tab/window closes, hides, or navigates away
  useEffect(() => {
    const onBeforeUnload = () => {
      flushSaveNow();
    };
    const onPageHide = () => {
      flushSaveNow();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSaveNow();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [flushSaveNow]);

  useEffect(() => {
    selectedBuildingIdRef.current = selectedBuildingId;
  }, [selectedBuildingId]);

  useEffect(() => {
    placingTypeRef.current = placingType;
  }, [placingType]);

  useEffect(() => {
    movingBuildingIdRef.current = movingBuildingId;
  }, [movingBuildingId]);

  useEffect(() => {
    editModeRef.current = editMode;
  }, [editMode]);

  useEffect(() => {
    editDraggingIdRef.current = editDraggingId;
  }, [editDraggingId]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  const syncBattleSnapshot = useCallback(() => {
    if (battleRef.current) {
      setBattleHudSnapshot({
        ...battleRef.current,
        availableTroops: { ...battleRef.current.availableTroops },
        availableReinforcements: { ...battleRef.current.availableReinforcements },
        availableSpells: { ...battleRef.current.availableSpells },
        troopsDeployed: { ...battleRef.current.troopsDeployed },
        reinforcementsDeployed: { ...battleRef.current.reinforcementsDeployed },
        spellsUsed: { ...battleRef.current.spellsUsed },
      });
    } else {
      setBattleHudSnapshot(null);
    }
  }, []);

  const syncReplaySnapshot = useCallback(() => {
    const pb = replayPlaybackRef.current;
    if (pb) {
      setReplayHudSnapshot({
        ...pb,
        battle: {
          ...pb.battle,
          availableTroops: { ...pb.battle.availableTroops },
          availableReinforcements: { ...pb.battle.availableReinforcements },
          availableSpells: { ...pb.battle.availableSpells },
          troopsDeployed: { ...pb.battle.troopsDeployed },
          reinforcementsDeployed: { ...pb.battle.reinforcementsDeployed },
          spellsUsed: { ...pb.battle.spellsUsed },
        },
      });
    } else {
      setReplayHudSnapshot(null);
    }
  }, []);

  const handleStartFromTitle = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    cameraRef.current = { x: 0, y: 0, zoom: 1.05 };
    keysHeldRef.current.clear();
    setScreen('playing');
    setMode('village');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    sound.unlockAudio();
    const m = sound.toggleMute();
    setMuted(m);
  }, []);

  const handleChangeBgmVolume = useCallback((volume: number) => {
    sound.unlockAudio();
    sound.setBgmVolume(volume);
    setBgmVolume(sound.getBgmVolume());
  }, []);

  const handlePauseToggle = useCallback(() => {
    if (wechatPublishOpen) {
      setWechatPublishOpen(false);
      return;
    }
    if (screenRef.current === 'title' || screenRef.current === 'gameover') return;
    if (settingsOpen) {
      setSettingsOpen(false);
      return;
    }
    if (thumbnailPreview) {
      setThumbnailPreview(null);
      return;
    }
    if (shopOpen) {
      setShopOpen(false);
      return;
    }
    if (barracksOpen) {
      setBarracksOpen(false);
      return;
    }
    if (clanCastleOpen) {
      setClanCastleOpen(false);
      return;
    }
    if (clanChatOpen) {
      setClanChatOpen(false);
      return;
    }
    if (missionsOpen) {
      setMissionsOpen(false);
      return;
    }
    if (replaysOpen) {
      setReplaysOpen(false);
      return;
    }
    if (attackOpen) {
      setAttackOpen(false);
      return;
    }
    if (nightRaidModalOpen) {
      setNightRaidModalOpen(false);
      return;
    }
    if (heroAltarModalOpen) {
      setHeroAltarModalOpen(false);
      return;
    }
    if (laboratoryOpen) {
      setLaboratoryOpen(false);
      return;
    }
    if (clanWarOpen) {
      setClanWarOpen(false);
      return;
    }
    if (relicsOpen) {
      setRelicsOpen(false);
      return;
    }
    if (guideOpen) {
      setGuideOpen(false);
      return;
    }
    if (placingTypeRef.current || movingBuildingIdRef.current) {
      setPlacingType(null);
      setMovingBuildingId(null);
      return;
    }
    if (editModeRef.current) {
      if (editModeRef.current.activeTrayType || editModeRef.current.selectedId) {
        setEditMode((prev) =>
          prev ? { ...prev, activeTrayType: null, selectedId: null } : null
        );
        return;
      }
      editDragRef.current = null;
      setEditDraggingId(null);
      setEditMode(null);
      return;
    }
    setScreen((prev) => (prev === 'paused' ? 'playing' : 'paused'));
  }, [
    wechatPublishOpen,
    settingsOpen,
    thumbnailPreview,
    shopOpen,
    barracksOpen,
    clanCastleOpen,
    clanChatOpen,
    missionsOpen,
    replaysOpen,
    attackOpen,
    nightRaidModalOpen,
    heroAltarModalOpen,
    laboratoryOpen,
    clanWarOpen,
    relicsOpen,
    guideOpen,
  ]);

  // Global keyboard shortcuts & focus-loss hygiene
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isTextInput =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable);

      if (isTextInput) {
        if (e.key === 'Escape') {
          e.preventDefault();
          (e.target as HTMLElement).blur();
          if (clanChatOpenRef.current) setClanChatOpen(false);
        }
        return;
      }

      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keysHeldRef.current.add(k);
      }

      if (e.key === 'Escape' && wechatPublishOpen) {
        e.preventDefault();
        setWechatPublishOpen(false);
        return;
      }

      if (e.key === ' ' && screenRef.current === 'playing' && modeRef.current === 'battle' && replayPlaybackRef.current) {
        e.preventDefault();
        if (replayPlaybackRef.current.finished) {
          poolsRef.current = createVFXPools();
          replayPlaybackRef.current = createReplayPlayback(
            replayPlaybackRef.current.replay,
            replayPlaybackRef.current.speed
          );
        } else {
          replayPlaybackRef.current.paused = !replayPlaybackRef.current.paused;
        }
        syncReplaySnapshot();
        return;
      }

      if (e.key === 'Escape' || k === 'p') {
        if (screenRef.current === 'playing' || screenRef.current === 'paused') {
          e.preventDefault();
          handlePauseToggle();
        }
      } else if (k === 'm') {
        handleToggleMute();
      } else if (
        k === 'h' &&
        screenRef.current === 'playing' &&
        modeRef.current === 'battle' &&
        !replayPlaybackRef.current &&
        battleRef.current &&
        !battleRef.current.isNightRaid &&
        battleRef.current.hasHeroKing
      ) {
        if (!battleRef.current.heroKingDeployed) {
          battleRef.current.selectedCard = { kind: 'hero', heroType: 'barbarian_king' };
          syncBattleSnapshot();
        } else if (!battleRef.current.heroKingAbilityUsed) {
          const res = activateHeroKingAbility(battleRef.current, poolsRef.current);
          if (!res.deployed && res.reason) {
            showToast(res.reason);
          }
          syncBattleSnapshot();
        }
      } else if (
        k === 'j' &&
        screenRef.current === 'playing' &&
        modeRef.current === 'battle' &&
        !replayPlaybackRef.current &&
        battleRef.current &&
        !battleRef.current.isNightRaid &&
        battleRef.current.hasHeroQueen
      ) {
        if (!battleRef.current.heroQueenDeployed) {
          battleRef.current.selectedCard = { kind: 'hero', heroType: 'archer_queen' };
          syncBattleSnapshot();
        } else if (!battleRef.current.heroQueenAbilityUsed) {
          const res = activateHeroQueenAbility(battleRef.current, poolsRef.current);
          if (!res.deployed && res.reason) {
            showToast(res.reason);
          }
          syncBattleSnapshot();
        }
      } else if (
        k === 'f' &&
        screenRef.current === 'playing' &&
        modeRef.current === 'battle' &&
        !replayPlaybackRef.current &&
        battleRef.current &&
        !battleRef.current.isNightRaid
      ) {
        if ((battleRef.current.flareCooldownSec ?? 0) > 0) {
          showToast(`集火信号弹冷却中 (${Math.ceil(battleRef.current.flareCooldownSec ?? 0)}s)`);
        } else {
          battleRef.current.selectedCard =
            battleRef.current.selectedCard?.kind === 'flare' ? null : { kind: 'flare' };
          syncBattleSnapshot();
        }
      } else if (
        k === 'g' &&
        screenRef.current === 'playing' &&
        modeRef.current === 'battle' &&
        !replayPlaybackRef.current &&
        battleRef.current &&
        !battleRef.current.isNightRaid
      ) {
        const res = activateBattleWarCry(battleRef.current, poolsRef.current);
        if (!res.deployed && res.reason) {
          showToast(res.reason);
        }
        syncBattleSnapshot();
      } else if (
        k === 'y' &&
        screenRef.current === 'playing' &&
        modeRef.current === 'battle' &&
        !replayPlaybackRef.current &&
        battleRef.current &&
        !battleRef.current.isNightRaid
      ) {
        const res = activateDualHeroSynergy(battleRef.current, poolsRef.current);
        if (!res.activated && res.reason) {
          showToast(res.reason);
        }
        syncBattleSnapshot();
      } else if (
        screenRef.current === 'playing' &&
        modeRef.current === 'battle' &&
        !replayPlaybackRef.current &&
        battleRef.current &&
        /^[1-9]$/.test(e.key)
      ) {
        if (battleRef.current.isNightRaid && battleRef.current.nightRaidConfig) {
          if (e.key === '1') {
            battleRef.current.nightRaidConfig.selectedTacticalSkill =
              battleRef.current.nightRaidConfig.selectedTacticalSkill === 'lightning' ? null : 'lightning';
            syncBattleSnapshot();
          } else if (e.key === '2') {
            activateTowerOverdrive(battleRef.current, poolsRef.current);
            syncBattleSnapshot();
          } else if (e.key === '3') {
            activateEmergencyRepair(battleRef.current, poolsRef.current);
            syncBattleSnapshot();
          } else if (e.key === '4') {
            summonMilitiaGuards(battleRef.current, poolsRef.current);
            syncBattleSnapshot();
          }
          return;
        }

        if (battleRef.current.isTroopBattleMode) {
          if (/^[1-4]$/.test(e.key)) {
            if (selectClashRoyaleHandCard(battleRef.current, Number(e.key) - 1)) {
              syncBattleSnapshot();
            }
          }
          return;
        }

        const idx = Number(e.key) - 1;
        const cards: NonNullable<BattleState['selectedCard']>[] = [];
        for (const t of TROOP_ORDER) {
          if ((battleRef.current.availableTroops[t] ?? 0) > 0 || (battleRef.current.troopsDeployed[t] ?? 0) > 0) {
            cards.push({ kind: 'troop', type: t });
          }
        }
        for (const t of TROOP_ORDER) {
          if (
            (battleRef.current.availableReinforcements[t] ?? 0) > 0 ||
            (battleRef.current.reinforcementsDeployed[t] ?? 0) > 0
          ) {
            cards.push({ kind: 'reinforcement', type: t });
          }
        }
        for (const s of SPELL_ORDER) {
          if ((battleRef.current.availableSpells[s] ?? 0) > 0 || (battleRef.current.spellsUsed[s] ?? 0) > 0) {
            cards.push({ kind: 'spell', type: s });
          }
        }
        const chosen = cards[idx];
        if (chosen) {
          battleRef.current.selectedCard = chosen;
          syncBattleSnapshot();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.key.toLowerCase());
    };

    const clearInputs = () => {
      keysHeldRef.current.clear();
      dragStateRef.current.active = false;
      holdDeployRef.current.active = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [handlePauseToggle, handleToggleMute, showToast, syncBattleSnapshot, syncReplaySnapshot]);

  // Main 60fps simulation + Canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, rect.width);
      height = Math.max(240, rect.height);
      const maxDpr = navigator.webdriver ? 1 : 1.5;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let rafId = 0;
    let timeoutId: number | null = null;
    let cancelled = false;
    let lastTime = performance.now();
    let hudAccumulator = 0;
    let replayHudAccumulator = 0;

    const loop = (nowPerf: number) => {
      if (cancelled) return;
      const frameStart = performance.now();
      const rawDt = (nowPerf - lastTime) / 1000;
      lastTime = nowPerf;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      const nowEpoch = Date.now();

      // Title screen slow scenic camera orbit (shifted left so village frames on right 2/3)
      if (screenRef.current === 'title') {
        const t = nowPerf * 0.00025;
        cameraRef.current.x = Math.sin(t) * 65 - 165;
        cameraRef.current.y = Math.cos(t * 0.8) * 45 + 15;
        cameraRef.current.zoom = 1.04;
      } else if (screenRef.current === 'playing') {
        // WASD / Arrow smooth camera pan
        const panSpeed = 380 / cameraRef.current.zoom;
        let dx = 0;
        let dy = 0;
        if (keysHeldRef.current.has('a') || keysHeldRef.current.has('arrowleft')) dx -= 1;
        if (keysHeldRef.current.has('d') || keysHeldRef.current.has('arrowright')) dx += 1;
        if (keysHeldRef.current.has('w') || keysHeldRef.current.has('arrowup')) dy -= 1;
        if (keysHeldRef.current.has('s') || keysHeldRef.current.has('arrowdown')) dy += 1;
        if (dx !== 0 || dy !== 0) {
          const activeMs =
            modeRef.current === 'village'
              ? Math.max(GRID_SIZE, getVillageMapSize(villageRef.current), editModeRef.current?.mapSize ?? GRID_SIZE)
              : GRID_SIZE;
          const center = getVillageCenterWorld(activeMs);
          const halfX = Math.max(560, (activeMs * TILE_W) / 2 + 120);
          const halfY = Math.max(340, (activeMs * TILE_H) / 2 + 140);
          cameraRef.current.x = Math.max(
            center.x - halfX,
            Math.min(center.x + halfX, cameraRef.current.x + dx * panSpeed * dt)
          );
          cameraRef.current.y = Math.max(
            center.y - halfY,
            Math.min(center.y + halfY, cameraRef.current.y + dy * panSpeed * dt)
          );
        }

        // Advance simulation
        if (modeRef.current === 'battle' && replayPlaybackRef.current) {
          const pb = replayPlaybackRef.current;
          const prevFinished = pb.finished;
          const prevStars = pb.battle.stars;
          const prevPct = pb.battle.destructionPercent;
          const prevCursor = pb.cursor;
          stepReplayPlayback(pb, dt, poolsRef.current);
          replayHudAccumulator += dt;
          if (
            pb.finished !== prevFinished ||
            pb.battle.stars !== prevStars ||
            pb.battle.destructionPercent !== prevPct ||
            pb.cursor !== prevCursor ||
            replayHudAccumulator >= 0.12
          ) {
            replayHudAccumulator = 0;
            syncReplaySnapshot();
          }
        } else if (modeRef.current === 'battle' && battleRef.current) {
          // Hold-to-deploy continuous troop/reinforcement placement when holding stationary on canvas
          const hold = holdDeployRef.current;
          const card = battleRef.current.selectedCard;
          if (
            hold.active &&
            !dragStateRef.current.moved &&
            hoverGridRef.current &&
            !battleRef.current.isNightRaid &&
            !battleRef.current.isTroopBattleMode &&
            card &&
            (card.kind === 'troop' || card.kind === 'reinforcement')
          ) {
            hold.elapsedSec += dt;
            const threshold = hold.firedCount === 0 ? 0.24 : 0.13;
            if (hold.elapsedSec >= threshold) {
              hold.elapsedSec = 0;
              const dep = deployCardAt(
                battleRef.current,
                hoverGridRef.current.gx,
                hoverGridRef.current.gy,
                poolsRef.current
              );
              if (dep.deployed) {
                hold.firedCount += 1;
                syncBattleSnapshot();
              } else {
                hold.active = false;
              }
            }
          }

          const prevPhase = battleRef.current.phase;
          const prevStars = battleRef.current.stars;
          const prevPct = battleRef.current.destructionPercent;
          const prevBanner = battleRef.current.combatBanner?.text ?? null;
          const prevGarrison = Boolean(battleRef.current.enemyGarrisonReleased);
          const prevOverload = Boolean(battleRef.current.thOverloadTriggered);
          const prevMom = Math.floor(battleRef.current.momentum ?? 0);
          const prevCrElixirTenths = battleRef.current.isTroopBattleMode
            ? Math.floor((battleRef.current.crPlayerElixir ?? 0) * 10)
            : 0;
          const prevCrPlayerCrowns = battleRef.current.crPlayerCrowns ?? 0;
          const prevCrEnemyCrowns = battleRef.current.crEnemyCrowns ?? 0;
          const prevCrOvertime = Boolean(battleRef.current.crOvertime);
          const prevCrDoubleElixir = Boolean(battleRef.current.crDoubleElixir);

          const speedSteps = battleRef.current.isNightRaid ? 1 : battleSpeedRef.current;
          for (let s = 0; s < speedSteps; s++) {
            if (battleRef.current.phase === 'ended') break;
            if (battleRef.current.isNightRaid) {
              stepNightRaid(battleRef.current, dt, poolsRef.current);
            }
            stepBattle(battleRef.current, dt, poolsRef.current);
          }

          if (battleRef.current.phase === 'ended' && prevPhase !== 'ended') {
            commitFinishedBattleResult();
            setScreen('gameover');
            syncBattleSnapshot();
          } else if (
            battleRef.current.stars !== prevStars ||
            battleRef.current.destructionPercent !== prevPct ||
            (battleRef.current.combatBanner?.text ?? null) !== prevBanner ||
            Boolean(battleRef.current.enemyGarrisonReleased) !== prevGarrison ||
            Boolean(battleRef.current.thOverloadTriggered) !== prevOverload ||
            Math.floor(battleRef.current.momentum ?? 0) !== prevMom ||
            (battleRef.current.isTroopBattleMode &&
              (Math.floor((battleRef.current.crPlayerElixir ?? 0) * 10) !== prevCrElixirTenths ||
                (battleRef.current.crPlayerCrowns ?? 0) !== prevCrPlayerCrowns ||
                (battleRef.current.crEnemyCrowns ?? 0) !== prevCrEnemyCrowns ||
                Boolean(battleRef.current.crOvertime) !== prevCrOvertime ||
                Boolean(battleRef.current.crDoubleElixir) !== prevCrDoubleElixir)) ||
            battleRef.current.isNightRaid
          ) {
            syncBattleSnapshot();
          }
        }
      }

      // Periodic React HUD refresh (1Hz for village clocks, discrete-second for battle)
      hudAccumulator += dt;
      if (hudAccumulator >= 1.0) {
        hudAccumulator = 0;
        if (screenRef.current === 'playing') {
          if (modeRef.current === 'village') {
            const { next: ticked, completedUpgrades } = tickVillage(villageRef.current, nowEpoch);
            const next = ensureDailyMissions(ticked);
            villageRef.current = next;
            setVillage(next);
            setNowMs(nowEpoch);
            if (completedUpgrades.length > 0) {
              sound.playUpgradeComplete();
              const first = completedUpgrades[0];
              showToast(`${BUILDING_CATALOG[first.type].name} 升级至 Lv.${first.level} 完成！`);
            }
          } else if (modeRef.current === 'battle' && !replayPlaybackRef.current && battleRef.current) {
            syncBattleSnapshot();
          }
        }
      }

      // Render active scene
      if (modeRef.current === 'battle' && replayPlaybackRef.current && screenRef.current !== 'title') {
        if (hadFloatingDamagesRef.current) {
          hadFloatingDamagesRef.current = false;
          setFloatingDamageItems([]);
        }
        renderBattleCanvas(
          ctx,
          width,
          height,
          cameraRef.current,
          replayPlaybackRef.current.battle,
          poolsRef.current,
          nowEpoch,
          null
        );
      } else if (modeRef.current === 'battle' && battleRef.current && screenRef.current !== 'title') {
        const projected = showFloatingDamageRef.current
          ? projectFloatingDamageTexts(poolsRef.current, width, height, cameraRef.current)
          : [];
        if (projected.length > 0 || hadFloatingDamagesRef.current) {
          hadFloatingDamagesRef.current = projected.length > 0;
          setFloatingDamageItems(projected);
        }
        renderBattleCanvas(
          ctx,
          width,
          height,
          cameraRef.current,
          battleRef.current,
          poolsRef.current,
          nowEpoch,
          hoverGridRef.current,
          { hideDamageTexts: true }
        );
      } else {
        if (hadFloatingDamagesRef.current) {
          hadFloatingDamagesRef.current = false;
          setFloatingDamageItems([]);
        }
        renderVillageCanvas(
          ctx,
          width,
          height,
          cameraRef.current,
          villageRef.current,
          nowEpoch,
          {
            selectedBuildingId:
              screenRef.current === 'title' ? null : selectedBuildingIdRef.current,
            placingType: placingTypeRef.current,
            movingBuildingId: movingBuildingIdRef.current,
            hoverGrid: hoverGridRef.current,
            editMode:
              screenRef.current !== 'title' && editModeRef.current
                ? {
                    state: editModeRef.current,
                    draggingId: editDraggingIdRef.current,
                  }
                : null,
          }
        );
      }

      const frameCostMs = performance.now() - frameStart;
      if (navigator.webdriver) {
        timeoutId = window.setTimeout(() => {
          if (!cancelled) rafId = requestAnimationFrame(loop);
        }, 120);
      } else if (frameCostMs > 12) {
        timeoutId = window.setTimeout(() => {
          if (!cancelled) rafId = requestAnimationFrame(loop);
        }, 16);
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      ro.disconnect();
    };
  }, [commitFinishedBattleResult, showToast, syncBattleSnapshot, syncReplaySnapshot]);

  // Pointer helpers
  const clientToGrid = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const w = screenToWorld(sx, sy, rect.width, rect.height, cameraRef.current);
    return worldToGrid(w.x, w.y);
  }, []);

  const finalizeEditDrag = useCallback(
    (clientX: number, clientY: number) => {
      const drag = editDragRef.current;
      if (!drag?.active) return;
      editDragRef.current = null;
      setEditDraggingId(null);

      const curEdit = editModeRef.current;
      if (!curEdit) return;

      const trayEl = document.querySelector('[data-testid="edit-mode-tray"]');
      const trayRect = trayEl?.getBoundingClientRect();
      const droppedOnTray = Boolean(
        trayRect &&
          clientX >= trayRect.left &&
          clientX <= trayRect.right &&
          clientY >= trayRect.top &&
          clientY <= trayRect.bottom
      );

      if (drag.fromTray) {
        if (!drag.moved || droppedOnTray) {
          setEditMode((prev) =>
            prev ? { ...prev, activeTrayType: drag.type, selectedId: null } : null
          );
          return;
        }
        const grid = clientToGrid(clientX, clientY);
        if (!grid) return;
        const size = BUILDING_CATALOG[drag.type].size;
        const gx = Math.floor(grid.gx - size / 2 + 0.5);
        const gy = Math.floor(grid.gy - size / 2 + 0.5);
        const res = placeOrMoveBuildingInEdit(curEdit, drag.buildingId, gx, gy);
        if (res.ok) {
          setEditMode(res.next);
          sound.playBuildPlace();
        } else {
          showToast(res.reason);
        }
        return;
      }

      // Dragged an already-placed building on the canvas
      if (!drag.moved) {
        sound.playClick();
        setEditMode((prev) =>
          prev
            ? {
                ...prev,
                selectedId: prev.selectedId === drag.buildingId ? null : drag.buildingId,
                activeTrayType: null,
              }
            : null
        );
        return;
      }

      if (droppedOnTray) {
        sound.playClick();
        setEditMode(hideBuildingInEdit(curEdit, drag.buildingId));
        showToast('已将建筑暂时收起至待放置栏');
        return;
      }

      const grid = clientToGrid(clientX, clientY);
      if (!grid) return;
      const size = BUILDING_CATALOG[drag.type].size;
      const gx = Math.floor(grid.gx - size / 2 + 0.5);
      const gy = Math.floor(grid.gy - size / 2 + 0.5);
      const res = placeOrMoveBuildingInEdit(curEdit, drag.buildingId, gx, gy);
      if (res.ok) {
        setEditMode(res.next);
        sound.playBuildPlace();
      } else {
        showToast(res.reason);
      }
    },
    [clientToGrid, showToast]
  );

  // Global drag tracking when dragging a building in Edit Mode (from grid or tray)
  const isEditModeActive = Boolean(editMode);
  useEffect(() => {
    if (!isEditModeActive) return;

    const onWindowPointerMove = (e: PointerEvent) => {
      const drag = editDragRef.current;
      if (!drag?.active) return;
      hoverGridRef.current = clientToGrid(e.clientX, e.clientY);
      if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 5) {
        drag.moved = true;
        setEditDraggingId(drag.buildingId);
      }
    };

    const onWindowPointerUp = (e: PointerEvent) => {
      if (editDragRef.current?.active) {
        finalizeEditDrag(e.clientX, e.clientY);
      }
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
    };
  }, [clientToGrid, finalizeEditDrag, isEditModeActive]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'playing') return;

    // In Village Edit Mode, pressing on a placed building starts immediate drag-and-drop
    if (mode === 'village' && editModeRef.current) {
      const grid = clientToGrid(e.clientX, e.clientY);
      if (grid) {
        const sorted = editModeRef.current.entries
          .filter((entry) => entry.placed)
          .sort(
            (a, b) =>
              b.gx +
              b.gy +
              BUILDING_CATALOG[b.type].size -
              (a.gx + a.gy + BUILDING_CATALOG[a.type].size)
          );
        const hit =
          sorted.find((entry) => {
            const s = BUILDING_CATALOG[entry.type].size;
            return (
              grid.gx >= entry.gx &&
              grid.gx <= entry.gx + s &&
              grid.gy >= entry.gy &&
              grid.gy <= entry.gy + s
            );
          }) ??
          sorted.find((entry) => {
            const s = BUILDING_CATALOG[entry.type].size;
            const tol = s <= 2 ? 0.5 : 0.25;
            return distanceToBuildingEdge(grid.gx, grid.gy, entry.gx, entry.gy, s) <= tol;
          });
        if (hit) {
          editDragRef.current = {
            active: true,
            buildingId: hit.id,
            fromTray: false,
            type: hit.type,
            startX: e.clientX,
            startY: e.clientY,
            moved: false,
          };
          return;
        }
      }
    }

    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      camStartX: cameraRef.current.x,
      camStartY: cameraRef.current.y,
    };
    const gridDown = clientToGrid(e.clientX, e.clientY);
    if (gridDown) hoverGridRef.current = gridDown;
    holdDeployRef.current = {
      active:
        mode === 'battle' &&
        !replayPlaybackRef.current &&
        Boolean(battleRef.current && !battleRef.current.isNightRaid),
      elapsedSec: 0,
      firedCount: 0,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const grid = clientToGrid(e.clientX, e.clientY);
    hoverGridRef.current = grid;

    if (editDragRef.current?.active) return;

    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    if (Math.hypot(dx, dy) > 6) {
      dragStateRef.current.moved = true;
      holdDeployRef.current.active = false;
      const activeMs =
        modeRef.current === 'village'
          ? Math.max(GRID_SIZE, getVillageMapSize(villageRef.current), editModeRef.current?.mapSize ?? GRID_SIZE)
          : GRID_SIZE;
      const center = getVillageCenterWorld(activeMs);
      const halfX = Math.max(560, (activeMs * TILE_W) / 2 + 120);
      const halfY = Math.max(340, (activeMs * TILE_H) / 2 + 140);
      cameraRef.current.x = Math.max(
        center.x - halfX,
        Math.min(center.x + halfX, dragStateRef.current.camStartX - dx / cameraRef.current.zoom)
      );
      cameraRef.current.y = Math.max(
        center.y - halfY,
        Math.min(center.y + halfY, dragStateRef.current.camStartY - dy / cameraRef.current.zoom)
      );
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const heldFired = holdDeployRef.current.firedCount;
    holdDeployRef.current.active = false;
    holdDeployRef.current.firedCount = 0;

    if (editDragRef.current?.active) {
      dragStateRef.current.active = false;
      finalizeEditDrag(e.clientX, e.clientY);
      return;
    }

    const wasMoved = dragStateRef.current.moved;
    dragStateRef.current.active = false;
    if (wasMoved || screen !== 'playing') return;

    const grid = clientToGrid(e.clientX, e.clientY);
    if (!grid) return;

    if (mode === 'battle' && replayPlaybackRef.current) {
      return;
    }

    if (mode === 'battle' && battleRef.current) {
      if (heldFired > 0) return;
      if (battleRef.current.isNightRaid) {
        if (battleRef.current.nightRaidConfig?.selectedTacticalSkill === 'lightning') {
          castTacticalLightning(battleRef.current, grid.gx, grid.gy, poolsRef.current);
          syncBattleSnapshot();
          return;
        }
      }
      const res = deployCardAt(battleRef.current, grid.gx, grid.gy, poolsRef.current);
      if (!res.deployed && res.reason) {
        showToast(res.reason);
      }
      syncBattleSnapshot();
      return;
    }

    // Edit Mode tap-to-place from tray or tap-to-move selected building
    if (editModeRef.current) {
      const curEdit = editModeRef.current;
      if (curEdit.activeTrayType) {
        const nextStashed = curEdit.entries.find(
          (entry) => !entry.placed && entry.type === curEdit.activeTrayType
        );
        if (nextStashed) {
          const size = BUILDING_CATALOG[nextStashed.type].size;
          const gx = Math.floor(grid.gx - size / 2 + 0.5);
          const gy = Math.floor(grid.gy - size / 2 + 0.5);
          const res = placeOrMoveBuildingInEdit(curEdit, nextStashed.id, gx, gy);
          if (res.ok) {
            setEditMode(res.next);
            sound.playBuildPlace();
          } else {
            showToast(res.reason);
          }
        }
        return;
      }

      if (curEdit.selectedId) {
        const sel = curEdit.entries.find(
          (entry) => entry.placed && entry.id === curEdit.selectedId
        );
        if (sel) {
          const size = BUILDING_CATALOG[sel.type].size;
          const gx = Math.floor(grid.gx - size / 2 + 0.5);
          const gy = Math.floor(grid.gy - size / 2 + 0.5);
          const res = placeOrMoveBuildingInEdit(curEdit, sel.id, gx, gy);
          if (res.ok) {
            setEditMode(res.next);
            sound.playBuildPlace();
          } else {
            showToast(res.reason);
          }
        }
        return;
      }

      setEditMode((prev) => (prev ? { ...prev, selectedId: null } : null));
      return;
    }

    // Village mode click
    const nowEpoch = Date.now();
    if (placingType) {
      const size = BUILDING_CATALOG[placingType].size;
      const gx = Math.floor(grid.gx - size / 2 + 0.5);
      const gy = Math.floor(grid.gy - size / 2 + 0.5);
      const res = startPlaceNewBuilding(villageRef.current, placingType, gx, gy, nowEpoch);
      if (res.ok) {
        const nextWithMission = recordMissionProgress(res.next, 'upgrade_or_build', 1);
        villageRef.current = nextWithMission;
        setVillage(nextWithMission);
        setSelectedBuildingId(res.buildingId);
        // Keep placing walls continuously for smooth CoC wall building!
        if (placingType !== 'wall') {
          setPlacingType(null);
        }
        sound.playBuildPlace();
      } else {
        showToast(res.reason);
      }
      return;
    }

    if (movingBuildingId) {
      const b = villageRef.current.buildings.find((x) => x.id === movingBuildingId);
      if (b) {
        const size = BUILDING_CATALOG[b.type].size;
        const gx = Math.floor(grid.gx - size / 2 + 0.5);
        const gy = Math.floor(grid.gy - size / 2 + 0.5);
        const res = moveBuilding(villageRef.current, movingBuildingId, gx, gy);
        if (res.ok) {
          villageRef.current = res.next;
          setVillage(res.next);
          setMovingBuildingId(null);
          sound.playBuildPlace();
        } else {
          showToast(res.reason);
        }
      }
      return;
    }

    // Hit test buildings (front-most first by gx + gy)
    const sorted = [...villageRef.current.buildings].sort(
      (a, b) =>
        b.gx +
        b.gy +
        BUILDING_CATALOG[b.type].size -
        (a.gx + a.gy + BUILDING_CATALOG[a.type].size)
    );
    const hit =
      sorted.find((b) => {
        const s = BUILDING_CATALOG[b.type].size;
        return grid.gx >= b.gx && grid.gx <= b.gx + s && grid.gy >= b.gy && grid.gy <= b.gy + s;
      }) ??
      sorted.find((b) => {
        const s = BUILDING_CATALOG[b.type].size;
        const tol = s <= 2 ? 0.55 : 0.3;
        return distanceToBuildingEdge(grid.gx, grid.gy, b.gx, b.gy, s) <= tol;
      });

    if (hit) {
      // Quick collect if clicking a ready mine/collector/drill
      const readyThreshold = hit.type === 'dark_elixir_drill' ? 1 : 12;
      if (
        (hit.type === 'gold_mine' ||
          hit.type === 'elixir_collector' ||
          hit.type === 'dark_elixir_drill') &&
        (hit.storedResource ?? 0) >= readyThreshold &&
        hit.upgradingToLevel === undefined
      ) {
        const col = collectBuildingResource(villageRef.current, hit.id);
        if (col.collectedAmount > 0) {
          let nextWithMission = col.next;
          if (col.resourceType === 'gold') {
            nextWithMission = recordMissionProgress(nextWithMission, 'collect_gold', col.collectedAmount);
          } else if (col.resourceType === 'elixir') {
            nextWithMission = recordMissionProgress(nextWithMission, 'collect_elixir', col.collectedAmount);
          } else if (col.resourceType === 'dark_elixir') {
            nextWithMission = recordMissionProgress(nextWithMission, 'collect_dark_elixir', col.collectedAmount);
          }
          villageRef.current = nextWithMission;
          setVillage(nextWithMission);
          if (col.resourceType === 'gold') sound.playCollectGold();
          else sound.playCollectElixir();
          const resLabel =
            col.resourceType === 'gold'
              ? '金币'
              : col.resourceType === 'elixir'
                ? '圣水'
                : '暗黑重油';
          showToast(`收集 +${col.collectedAmount} ${resLabel}`);
          setSelectedBuildingId(hit.id);
          return;
        }
      }
      sound.playClick();
      setSelectedBuildingId(hit.id);
    } else {
      setSelectedBuildingId(null);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const activeMs =
      modeRef.current === 'village'
        ? Math.max(GRID_SIZE, getVillageMapSize(villageRef.current), editModeRef.current?.mapSize ?? GRID_SIZE)
        : GRID_SIZE;
    const minZoom = activeMs <= GRID_SIZE ? 0.55 : Math.max(0.28, Number(((GRID_SIZE / activeMs) * 0.65).toFixed(2)));
    cameraRef.current.zoom = Math.max(minZoom, Math.min(1.75, cameraRef.current.zoom + delta));
  };

  // Village action handlers
  const handleCollectAll = () => {
    let current = villageRef.current;
    let totalGold = 0;
    let totalElixir = 0;
    let totalDarkElixir = 0;
    for (const b of current.buildings) {
      if ((b.storedResource ?? 0) >= 1 && b.upgradingToLevel === undefined) {
        const res = collectBuildingResource(current, b.id);
        current = res.next;
        if (res.resourceType === 'gold') totalGold += res.collectedAmount;
        if (res.resourceType === 'elixir') totalElixir += res.collectedAmount;
        if (res.resourceType === 'dark_elixir') totalDarkElixir += res.collectedAmount;
      }
    }
    if (totalGold > 0 || totalElixir > 0 || totalDarkElixir > 0) {
      if (totalGold > 0) {
        current = recordMissionProgress(current, 'collect_gold', totalGold);
      }
      if (totalElixir > 0) {
        current = recordMissionProgress(current, 'collect_elixir', totalElixir);
      }
      if (totalDarkElixir > 0) {
        current = recordMissionProgress(current, 'collect_dark_elixir', totalDarkElixir);
      }
      current = syncTutorialProgress(current);
      villageRef.current = current;
      setVillage(current);
      if (totalGold >= totalElixir) sound.playCollectGold();
      else sound.playCollectElixir();
      const parts = [];
      if (totalGold > 0) parts.push(`+${totalGold} 金币`);
      if (totalElixir > 0) parts.push(`+${totalElixir} 圣水`);
      if (totalDarkElixir > 0) parts.push(`+${totalDarkElixir} 暗黑重油`);
      showToast(`已收集 ${parts.join(' · ')}`);
    } else {
      showToast('仓库已满或暂无可收集资源');
    }
  };

  const handleCollectBuilding = (id: string) => {
    const res = collectBuildingResource(villageRef.current, id);
    if (res.collectedAmount > 0) {
      let nextWithMission = res.next;
      if (res.resourceType === 'gold') {
        nextWithMission = recordMissionProgress(nextWithMission, 'collect_gold', res.collectedAmount);
      } else if (res.resourceType === 'elixir') {
        nextWithMission = recordMissionProgress(nextWithMission, 'collect_elixir', res.collectedAmount);
      } else if (res.resourceType === 'dark_elixir') {
        nextWithMission = recordMissionProgress(nextWithMission, 'collect_dark_elixir', res.collectedAmount);
      }
      villageRef.current = nextWithMission;
      setVillage(nextWithMission);
      if (res.resourceType === 'gold') sound.playCollectGold();
      else sound.playCollectElixir();
      const resLabel =
        res.resourceType === 'gold'
          ? '金币'
          : res.resourceType === 'elixir'
            ? '圣水'
            : '暗黑重油';
      showToast(`收集 +${res.collectedAmount} ${resLabel}`);
    } else {
      showToast('仓库已满，请升级对应储罐或容器');
    }
  };

  const handleUpgradeBuilding = (id: string) => {
    const res = startUpgradeBuilding(villageRef.current, id, Date.now());
    if (res.ok) {
      const nextWithMission = syncTutorialProgress(
        recordMissionProgress(res.next, 'upgrade_or_build', 1)
      );
      villageRef.current = nextWithMission;
      setVillage(nextWithMission);
      sound.playBuildPlace();
    } else {
      showToast(res.reason);
    }
  };

  const handleBatchUpgradeBuilding = (type: BuildingType) => {
    const res = batchUpgradeBuildingsByType(villageRef.current, type, Date.now());
    if (res.ok) {
      const nextWithMission = syncTutorialProgress(
        recordMissionProgress(res.next, 'upgrade_or_build', res.upgradedCount)
      );
      villageRef.current = nextWithMission;
      setVillage(nextWithMission);
      sound.playBuildPlace();
      const spentParts: string[] = [];
      if (res.totalGoldSpent > 0) spentParts.push(`${res.totalGoldSpent} 金币`);
      if (res.totalElixirSpent > 0) spentParts.push(`${res.totalElixirSpent} 圣水`);
      if (res.totalDarkElixirSpent > 0) spentParts.push(`${res.totalDarkElixirSpent} 黑油`);
      if (res.totalGemsSpent > 0) spentParts.push(`${res.totalGemsSpent} 宝石`);
      const spentSummary = spentParts.length > 0 ? `（消耗 ${spentParts.join(' · ')}）` : '';
      showToast(`已一键升级 ${res.upgradedCount} 座${BUILDING_CATALOG[type].name}${spentSummary}`);
    } else {
      showToast(res.reason ?? '当前无可升级建筑');
    }
  };

  const handleFinishWithGems = (id: string) => {
    const res = finishUpgradeWithGems(villageRef.current, id, Date.now());
    if (res.ok) {
      villageRef.current = res.next;
      setVillage(res.next);
      sound.playUpgradeComplete();
    } else {
      showToast(res.reason);
    }
  };

  // Start Campaign, Multiplayer, Friendly Challenge, Trial, or Clan War Battle
  const launchBattle = (params: {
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
    isExpedition?: boolean;
    expeditionNodeId?: string;
    expeditionNodeType?: ExpeditionNodeType;
    expeditionRewardDust?: number;
    expeditionRewardEquipmentShards?: number;
    expeditionDifficultyMultiplier?: number;
    expeditionEliteTowerBuff?: ExpeditionEliteTowerBuff;
    expeditionBossSpec?: ExpeditionBossSpec;
    isSymmetricClashArena?: boolean;
    isTroopBattleMode?: boolean;
    troopBattleStageId?: number;
    troopBattleArmy?: Array<{ type: TroopType; level: number; count: number }>;
    troopBattleHeroKingLevel?: number;
    troopBattleHeroQueenLevel?: number;
    buildings: Array<{ type: BuildingType; level: number; gx: number; gy: number }>;
  }) => {
    sound.unlockAudio();
    sound.playClick();
    poolsRef.current = createVFXPools();
    replayPlaybackRef.current = null;
    setReplayHudSnapshot(null);
    setLastRecordedReplay(null);
    const bState = createBattleState({
      targetName: params.targetName,
      targetTH: params.targetTH,
      isCampaign: params.isCampaign,
      campaignStageId: params.campaignStageId,
      rewardGold: params.rewardGold,
      rewardElixir: params.rewardElixir,
      rewardDarkElixir: params.rewardDarkElixir,
      isFriendlyChallenge: params.isFriendlyChallenge,
      isClanWar: params.isClanWar,
      clanWarTargetId: params.clanWarTargetId,
      clanWarTargetRank: params.clanWarTargetRank,
      isOnlinePvp: params.isOnlinePvp,
      onlineTargetUid: params.onlineTargetUid,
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
      isSymmetricClashArena: params.isSymmetricClashArena,
      isTroopBattleMode: params.isTroopBattleMode,
      troopBattleStageId: params.troopBattleStageId,
      troopBattleArmy: params.troopBattleArmy,
      troopBattleHeroKingLevel: params.troopBattleHeroKingLevel,
      troopBattleHeroQueenLevel: params.troopBattleHeroQueenLevel,
      layout: params.buildings,
      playerVillage: villageRef.current,
    });
    battleRef.current = bState;
    battleResultAppliedRef.current = false;
    cameraRef.current = { x: 0, y: 0, zoom: 0.95 };
    setAttackOpen(false);
    setExpeditionModalOpen(false);
    setHeroEquipmentModalOpen(false);
    setNightRaidModalOpen(false);
    setHeroAltarModalOpen(false);
    setLaboratoryOpen(false);
    setClanWarOpen(false);
    setRelicsOpen(false);
    setReplaysOpen(false);
    setClanCastleOpen(false);
    setClanChatOpen(false);
    setMissionsOpen(false);
    setSettingsOpen(false);
    setWechatPublishOpen(false);
    setGuideOpen(false);
    setSelectedBuildingId(null);
    setPlacingType(null);
    setMovingBuildingId(null);
    setEditMode(null);
    setEditDraggingId(null);
    editDragRef.current = null;
    setMode('battle');
    setScreen('playing');
    syncBattleSnapshot();
  };

  const handleStartTrialStage = (stage: TrialStage, blessingId: TrialBlessingId) => {
    launchBattle({
      targetName: `${stage.name} · ${stage.subtitle}`,
      targetTH: stage.recommendedTH,
      isCampaign: false,
      isTrial: true,
      trialStageId: stage.id,
      trialModifier: stage.modifierId,
      trialBlessing: blessingId,
      rewardGold: stage.rewardGold,
      rewardElixir: stage.rewardElixir,
      buildings: stage.buildings,
    });
  };

  const handleStartClashArena = (stage: CampaignStage) => {
    launchBattle({
      targetName: `${stage.name} · 部队对战演武场`,
      targetTH: stage.recommendedTH,
      isCampaign: true,
      campaignStageId: stage.id,
      rewardGold: stage.rewardGold,
      rewardElixir: stage.rewardElixir,
      buildings: stage.buildings,
      isSymmetricClashArena: true,
    });
  };

  const handleStartTroopBattle = (stage: TroopBattleStage) => {
    launchBattle({
      targetName: `${stage.name} · 皇室双桥对战`,
      targetTH: stage.recommendedTH,
      isCampaign: false,
      rewardGold: stage.rewardGold,
      rewardElixir: stage.rewardElixir,
      buildings: stage.defenses,
      isTroopBattleMode: true,
      troopBattleStageId: stage.id,
      troopBattleArmy: stage.enemyArmy,
      troopBattleHeroKingLevel: stage.enemyHeroKingLevel,
      troopBattleHeroQueenLevel: stage.enemyHeroQueenLevel,
    });
  };

  const handleUnlockOrUpgradeRelic = (relicId: WarRelicId) => {
    const res = unlockOrUpgradeRelic(villageRef.current, relicId);
    if (res.ok) {
      villageRef.current = res.next;
      setVillage(res.next);
      sound.playUpgradeComplete();
      showToast(
        `${WAR_RELIC_CATALOG[relicId].name} 已晋升至 Lv.${res.newLevel} 并装备！`
      );
    } else {
      showToast(res.reason);
    }
  };

  const handleEquipRelic = (relicId: WarRelicId) => {
    const res = equipWarRelic(villageRef.current, relicId);
    if (res.ok) {
      villageRef.current = res.next;
      setVillage(res.next);
      sound.playClick();
      showToast(`已装备战魂圣物：${WAR_RELIC_CATALOG[relicId].name}`);
    } else {
      showToast(res.reason);
    }
  };

  const handleStartFriendlyChallenge = () => {
    const v = recordMissionProgress(villageRef.current, 'friendly_challenge', 1);
    villageRef.current = v;
    setVillage(v);
    launchBattle({
      targetName: '本村阵型友谊战',
      targetTH: v.townHallLevel,
      isCampaign: false,
      rewardGold: 0,
      rewardElixir: 0,
      rewardDarkElixir: 0,
      isFriendlyChallenge: true,
      buildings: v.buildings.map((b) => ({
        type: b.type,
        level: Math.max(1, b.level),
        gx: b.gx,
        gy: b.gy,
      })),
    });
  };

  const handleOpenClanWar = () => {
    sound.playClick();
    const now = Date.now();
    const synced = tickClanWarState(villageRef.current, now);
    if (synced !== villageRef.current) {
      villageRef.current = synced;
      setVillage(synced);
    }
    setNowMs(now);
    setClanWarOpen(true);
  };

  const handleStartClanWar = () => {
    const now = Date.now();
    const nextWar = startClanWar(villageRef.current, now);
    const nextVillage: VillageState = {
      ...villageRef.current,
      clanWar: nextWar,
    };
    villageRef.current = nextVillage;
    setVillage(nextVillage);
    setNowMs(now);
    sound.playUpgradeComplete();
    showToast(`已匹配敌对部落「${nextWar.enemyClanName}」，筹备日侦察开启！`);
  };

  const handleAdvanceWarToBattleDay = () => {
    const now = Date.now();
    const nextVillage = advanceClanWarToBattleDay(villageRef.current, now);
    villageRef.current = nextVillage;
    setVillage(nextVillage);
    setNowMs(now);
    sound.playHeroDeploy();
    showToast('战斗日全面打响！你拥有 2 次实时掠夺进攻机会');
  };

  const handleAttackWarTarget = (target: ClanWarParticipant) => {
    const war = villageRef.current.clanWar;
    if (!war || war.phase !== 'battle') {
      showToast('仅可在战斗日发起部落战进攻');
      return;
    }
    if (war.attacksRemaining <= 0) {
      showToast('本次部落战 2 次进攻次数已用尽');
      return;
    }
    launchBattle({
      targetName: `${war.enemyClanName} · #${target.rank} ${target.name}`,
      targetTH: target.thLevel,
      isCampaign: false,
      isClanWar: true,
      clanWarTargetId: target.id,
      clanWarTargetRank: target.rank,
      rewardGold: Math.round(target.warBonusGold * 0.65),
      rewardElixir: Math.round(target.warBonusElixir * 0.65),
      rewardDarkElixir: Math.round(target.warBonusDarkElixir * 0.65),
      buildings: target.layout,
    });
  };

  const handleSettleClanWar = () => {
    const now = Date.now();
    const nextVillage = settleClanWarNow(villageRef.current, now);
    villageRef.current = nextVillage;
    setVillage(nextVillage);
    setNowMs(now);
    const outcome = nextVillage.clanWar?.outcome;
    if (outcome === 'victory') sound.playVictory();
    else sound.playClick();
    showToast(
      outcome === 'victory'
        ? '部落战胜利结算！可立即领取战争战利品'
        : outcome === 'draw'
          ? '双方战平！可领取战争参与奖励'
          : '战争已结算，可领取保底战利品'
    );
  };

  const handleClaimClanWarReward = () => {
    const caps = getResourceCaps(villageRef.current);
    const res = claimClanWarReward(villageRef.current, caps);
    if (!res.ok || !res.payout) {
      showToast(res.reason ?? '暂时无法领取奖励');
      return;
    }
    villageRef.current = res.next;
    setVillage(res.next);
    sound.playCollectGold();
    showToast(
      `战争奖励入库：+${res.payout.gold} 金币 · +${res.payout.elixir} 圣水${
        res.payout.darkElixir > 0 ? ` · +${res.payout.darkElixir} 黑油` : ''
      }`
    );
  };

  const handleStartNightRaid = (stageId: number) => {
    sound.unlockAudio();
    sound.playClick();
    poolsRef.current = createVFXPools();
    replayPlaybackRef.current = null;
    setReplayHudSnapshot(null);
    setLastRecordedReplay(null);
    const bState = createNightRaidBattle(villageRef.current, stageId);
    battleRef.current = bState;
    battleResultAppliedRef.current = false;
    cameraRef.current = { x: 0, y: 0, zoom: 0.95 };
    setNightRaidModalOpen(false);
    setAttackOpen(false);
    setRelicsOpen(false);
    setNightRaidModalOpen(false);
    setHeroAltarModalOpen(false);
    setReplaysOpen(false);
    setClanCastleOpen(false);
    setClanChatOpen(false);
    setMissionsOpen(false);
    setSettingsOpen(false);
    setWechatPublishOpen(false);
    setSelectedBuildingId(null);
    setPlacingType(null);
    setMovingBuildingId(null);
    setEditMode(null);
    setEditDraggingId(null);
    editDragRef.current = null;
    setMode('battle');
    setScreen('playing');
    syncBattleSnapshot();
  };

  const startWatchReplay = useCallback(
    (replay: BattleReplay, returnTarget: 'village' | 'clanWar' = 'village') => {
      sound.unlockAudio();
      sound.playClick();
      poolsRef.current = createVFXPools();
      battleRef.current = null;
      battleResultAppliedRef.current = false;
      setBattleHudSnapshot(null);
      setReplayReturnTarget(returnTarget);
      const playback = createReplayPlayback(replay, 1);
      replayPlaybackRef.current = playback;
      cameraRef.current = { x: 0, y: 0, zoom: 0.95 };
      setReplaysOpen(false);
      setAttackOpen(false);
      setNightRaidModalOpen(false);
      setHeroAltarModalOpen(false);
      setLaboratoryOpen(false);
      setClanWarOpen(false);
      setRelicsOpen(false);
      setClanCastleOpen(false);
      setClanChatOpen(false);
      setMissionsOpen(false);
      setSettingsOpen(false);
      setWechatPublishOpen(false);
      setSelectedBuildingId(null);
      setPlacingType(null);
      setMovingBuildingId(null);
      setEditMode(null);
      setEditDraggingId(null);
      editDragRef.current = null;
      setMode('battle');
      setScreen('playing');
      syncReplaySnapshot();
    },
    [syncReplaySnapshot]
  );

  const exitReplayToVillage = useCallback(() => {
    sound.playClick();
    replayPlaybackRef.current = null;
    setReplayHudSnapshot(null);
    cameraRef.current = { x: 0, y: 0, zoom: 1.05 };
    setMode('village');
    setScreen('playing');
    if (replayReturnTarget === 'clanWar') {
      setClanWarOpen(true);
    }
    setReplayReturnTarget('village');
  }, [replayReturnTarget]);

  const handleWatchClanWarReplay = useCallback(
    (log: ClanWarAttackLog) => {
      const replay = resolveClanWarAttackReplay(villageRef.current, log);
      if (!replay) {
        showToast('未能加载该场部落战的战报录像');
        return;
      }
      startWatchReplay(replay, 'clanWar');
    },
    [showToast, startWatchReplay]
  );

  const appendClanChatEntries = useCallback((entries: ClanChatEntry[], notifyUnread = true) => {
    if (entries.length === 0) return;
    setClanChatMessages((prev) => [...prev.slice(-40), ...entries]);
    if (notifyUnread && !clanChatOpenRef.current) {
      setUnreadClanMessages((prev) => prev + entries.length);
    }
  }, []);

  const handleRequestClanReinforcements = useCallback(
    (preference: ReinforcementPreference) => {
      const now = Date.now();
      const res = requestClanReinforcements(villageRef.current, preference, now);
      setNowMs(now);
      if (res.ok) {
        villageRef.current = res.next;
        setVillage(res.next);
        setRecentDonations(res.donations);
        const withMission = recordMissionProgress(villageRef.current, 'clan_cooperation', 1);
        villageRef.current = withMission;
        setVillage(withMission);
        const donationEntries = formatDonationChatEntries(
          res.donations,
          res.next.clanName,
          now
        );
        appendClanChatEntries(donationEntries);
        const addedSpace = res.donations.reduce(
          (sum, d) => sum + TROOP_CATALOG[d.troopType].housingSpace * d.count,
          0
        );
        sound.playUpgradeComplete();
        showToast(`联盟增援已抵达！共进驻 +${addedSpace} 人口精锐部队`);
      } else {
        showToast(res.reason);
      }
    },
    [appendClanChatEntries, showToast]
  );

  const handleSendClanMessage = useCallback(
    (text: string) => {
      const now = Date.now();
      const ownMsg: ClanChatEntry = {
        id: `own_${now}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'chat',
        senderName: '我（部落首领）',
        text,
        timestampMs: now,
        isOwn: true,
      };
      appendClanChatEntries([ownMsg], false);
      const withMission = recordMissionProgress(villageRef.current, 'clan_cooperation', 1);
      villageRef.current = withMission;
      setVillage(withMission);
      sound.playClick();

      if (clanReplyTimerRef.current !== null) {
        window.clearTimeout(clanReplyTimerRef.current);
      }
      const allianceSnapshot = villageRef.current.clanName;
      clanReplyTimerRef.current = window.setTimeout(() => {
        const reply = createSimulatedAllianceReply(allianceSnapshot, text, Date.now());
        appendClanChatEntries([reply], true);
      }, 650);
    },
    [appendClanChatEntries]
  );

  const handleGenerateVillageThumbnail = useCallback(() => {
    try {
      const generated = generateVillageThumbnailDataUrl(villageRef.current, {
        nowMs: Date.now(),
      });
      setThumbnailPreview(generated);
      sound.playClick();
    } catch {
      showToast('生成村庄缩略图失败，请稍后重试');
    }
  }, [showToast]);

  const handleShareThumbnailToClan = useCallback(
    (note: string) => {
      if (!thumbnailPreview) return;
      const now = Date.now();
      const entry = createVillageLayoutShareEntry(
        villageRef.current,
        thumbnailPreview.dataUrl,
        thumbnailPreview.summary,
        note,
        now
      );
      appendClanChatEntries([entry], false);
      setThumbnailPreview(null);
      setClanChatOpen(true);
      setUnreadClanMessages(0);
      sound.playUpgradeComplete();
      showToast('已将村庄等距缩略图分享至部落聊天');

      if (clanReplyTimerRef.current !== null) {
        window.clearTimeout(clanReplyTimerRef.current);
      }
      const villageSnapshot = villageRef.current;
      clanReplyTimerRef.current = window.setTimeout(() => {
        const reply = createSimulatedLayoutReply(
          villageSnapshot.clanName,
          villageSnapshot,
          Date.now()
        );
        appendClanChatEntries([reply], true);
      }, 750);
    },
    [appendClanChatEntries, showToast, thumbnailPreview]
  );

  const handleEndBattleEarly = () => {
    if (!battleRef.current) return;
    if (battleRef.current.isNightRaid) {
      finalizeNightRaidBattle(battleRef.current, false);
    } else {
      finalizeBattle(battleRef.current, true);
    }
    commitFinishedBattleResult();
    setScreen('gameover');
    syncBattleSnapshot();
  };

  const handleReturnHomeFromBattle = () => {
    const wasExpedition = Boolean(battleRef.current?.isExpedition);
    commitFinishedBattleResult();

    battleRef.current = null;
    battleResultAppliedRef.current = false;
    setBattleHudSnapshot(null);
    setLastRecordedReplay(null);
    cameraRef.current = { x: 0, y: 0, zoom: 1.05 };
    setMode('village');
    setScreen('playing');

    if (wasExpedition) {
      setExpeditionModalOpen(true);
    }
  };

  const handleContinueNextExpedition = useCallback(() => {
    commitFinishedBattleResult();
    const nextNode = getNextExpeditionChallengeNode(villageRef.current.expeditionState);
    if (!nextNode) {
      battleRef.current = null;
      battleResultAppliedRef.current = false;
      setBattleHudSnapshot(null);
      setLastRecordedReplay(null);
      cameraRef.current = { x: 0, y: 0, zoom: 1.05 };
      setMode('village');
      setScreen('playing');
      setExpeditionModalOpen(true);
      return;
    }
    launchBattle({
      targetName: nextNode.name,
      targetTH: nextNode.targetTH,
      isCampaign: false,
      rewardGold: nextNode.rewardGold,
      rewardElixir: nextNode.rewardElixir,
      rewardDarkElixir: nextNode.rewardDarkElixir,
      buildings: nextNode.layout,
      isExpedition: true,
      expeditionNodeId: nextNode.id,
      expeditionNodeType: nextNode.type,
      expeditionRewardDust: nextNode.rewardDust,
      expeditionRewardEquipmentShards: nextNode.rewardEquipmentShards,
      expeditionDifficultyMultiplier:
        nextNode.difficultyMultiplier ??
        villageRef.current.expeditionState?.difficultyMultiplier ??
        1,
      expeditionEliteTowerBuff: nextNode.eliteTowerBuff,
      expeditionBossSpec: nextNode.bossSpec,
    });
  }, [commitFinishedBattleResult]);

  const handleOpenGuide = useCallback((tab: GuideTab = 'tutorial') => {
    sound.playClick();
    const synced = syncTutorialProgress(villageRef.current);
    if (synced !== villageRef.current) {
      villageRef.current = synced;
      setVillage(synced);
    }
    setGuideInitialTab(tab);
    setGuideOpen(true);
  }, []);

  const handleClaimTutorialReward = useCallback(
    (stepId: TutorialStepId) => {
      const res = claimTutorialStepReward(villageRef.current, stepId);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      villageRef.current = res.next;
      setVillage(res.next);
      if (res.step.rewardType === 'gold') sound.playCollectGold();
      else if (res.step.rewardType === 'elixir') sound.playCollectElixir();
      else sound.playUpgradeComplete();
      showToast(
        `完成新手引导「${res.step.title}」：获得 ${formatRewardLabel(
          res.step.rewardType,
          res.step.rewardAmount
        )}`
      );
    },
    [showToast]
  );

  const handleToggleTutorialBanner = useCallback(
    (show: boolean) => {
      sound.playClick();
      const next = show
        ? reopenTutorial(villageRef.current)
        : dismissTutorial(villageRef.current);
      villageRef.current = next;
      setVillage(next);
      showToast(show ? '已恢复顶部新手引导条' : '已暂隐顶部引导条，可随时在「图鉴」重新开启');
    },
    [showToast]
  );

  const handleExecuteTutorialAction = useCallback(
    (target: TutorialActionTarget) => {
      sound.playClick();
      setGuideOpen(false);
      switch (target) {
        case 'collect_all':
          handleCollectAll();
          break;
        case 'open_shop':
          setShopOpen(true);
          break;
        case 'open_barracks':
          barracksSessionQueueRef.current = { army: {}, spells: {} };
          setBarracksOpen(true);
          break;
        case 'open_attack':
          setAttackInitialTab('campaign');
          setAttackOpen(true);
          break;
        case 'open_clan_castle':
          setClanCastleOpen(true);
          break;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const selectedBuilding =
    village.buildings.find((b) => b.id === selectedBuildingId) ?? null;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#1c2e16]">
      {/* Isolated Canvas Container (never unmounted) */}
      <div
        ref={containerRef}
        data-testid="game-viewport"
        className="absolute inset-0 w-full h-full"
      >
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={() => {
            dragStateRef.current.active = false;
            holdDeployRef.current.active = false;
            hoverGridRef.current = null;
          }}
          onWheel={handleWheel}
          className="block w-full h-full cursor-grab active:cursor-grabbing touch-none"
        />
      </div>

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          onStart={handleStartFromTitle}
          onOpenWechatPublish={() => {
            sound.unlockAudio();
            sound.playClick();
            setWechatPublishOpen(true);
          }}
          isPublishOpen={wechatPublishOpen}
          hasSavedProgress={hasSavedProgress}
          isWechatLinked={isWechatLinked}
          wechatNickname={commanderName}
        />
      )}

      {/* Home Village HUD (hidden while Village Edit Mode is open) */}
      {screen !== 'title' && mode === 'village' && !editMode && (
        <VillageHUD
          village={village}
          nowMs={nowMs}
          muted={muted}
          selectedBuilding={selectedBuilding}
          placingType={placingType}
          movingBuildingId={movingBuildingId}
          toastMessage={toastMessage}
          claimableMissions={getClaimableMissionCount(village)}
          clanChatOpen={clanChatOpen}
          unreadClanMessages={unreadClanMessages}
          onToggleMute={handleToggleMute}
          onOpenSettings={() => {
            sound.unlockAudio();
            sound.playClick();
            setSettingsOpen(true);
          }}
          onPause={() => setScreen('paused')}
          onZoom={(delta) => {
            const activeMs = getVillageMapSize(villageRef.current);
            const minZoom = activeMs <= GRID_SIZE ? 0.55 : Math.max(0.28, Number(((GRID_SIZE / activeMs) * 0.65).toFixed(2)));
            cameraRef.current.zoom = Math.max(
              minZoom,
              Math.min(1.75, cameraRef.current.zoom + delta)
            );
          }}
          onCenterView={() => {
            sound.playClick();
            const activeMs = getVillageMapSize(villageRef.current);
            if (activeMs <= GRID_SIZE) {
              resetVillageCamera(cameraRef.current);
            } else {
              const center = getVillageCenterWorld(activeMs);
              cameraRef.current.x = center.x;
              cameraRef.current.y = center.y;
              cameraRef.current.zoom = Math.max(0.42, Number(((GRID_SIZE / activeMs) * 1.05).toFixed(2)));
            }
            showToast('已重置视野至村庄中心');
          }}
          onOpenShop={() => {
            sound.playClick();
            setShopOpen(true);
          }}
          onOpenBarracks={() => {
            sound.playClick();
            barracksSessionQueueRef.current = { army: {}, spells: {} };
            setBarracksOpen(true);
          }}
          onOpenLaboratory={() => {
            sound.playClick();
            setLaboratoryOpen(true);
          }}
          onOpenClanCastle={() => {
            sound.playClick();
            setClanCastleOpen(true);
          }}
          onOpenHeroAltar={(heroType = 'barbarian_king') => {
            sound.playClick();
            setHeroAltarInitialHero(heroType);
            setHeroAltarModalOpen(true);
          }}
          onToggleClanChat={() => {
            sound.playClick();
            setClanChatOpen((prev) => !prev);
          }}
          onOpenMissions={() => {
            sound.playClick();
            setMissionsOpen(true);
          }}
          onOpenReplays={() => {
            sound.playClick();
            setReplaysOpen(true);
          }}
          onOpenAttack={() => {
            sound.playClick();
            setAttackInitialTab('campaign');
            setAttackOpen(true);
          }}
          onOpenOnlineMatchmaking={() => {
            sound.playClick();
            setAttackInitialTab('multiplayer');
            setAttackOpen(true);
          }}
          onlineSignedIn={onlineSignedIn}
          onlineUnreadDefenses={unreadDefenseCount}
          onOpenClanWar={handleOpenClanWar}
          onOpenFriendlyChallenge={() => {
            sound.playClick();
            setAttackInitialTab('friendly');
            setAttackOpen(true);
          }}
          onOpenNightRaid={() => {
            sound.playClick();
            setNightRaidModalOpen(true);
          }}
          onOpenRelics={() => {
            sound.playClick();
            setRelicsOpen(true);
          }}
          onOpenExpedition={() => {
            sound.playClick();
            setExpeditionModalOpen(true);
          }}
          onOpenHeroEquipment={() => {
            sound.playClick();
            setHeroEquipmentModalOpen(true);
          }}
          onCollectAll={handleCollectAll}
          onCollectBuilding={handleCollectBuilding}
          onUpgradeBuilding={handleUpgradeBuilding}
          onFinishWithGems={handleFinishWithGems}
          onStartMoveBuilding={(id) => {
            setMovingBuildingId(id);
            setSelectedBuildingId(null);
          }}
          onEnterEditMode={() => {
            sound.playClick();
            setShopOpen(false);
            setBarracksOpen(false);
            setLaboratoryOpen(false);
            setClanWarOpen(false);
            setRelicsOpen(false);
            setClanCastleOpen(false);
            setHeroAltarModalOpen(false);
            setClanChatOpen(false);
            setMissionsOpen(false);
            setReplaysOpen(false);
            setAttackOpen(false);
            setNightRaidModalOpen(false);
            setSettingsOpen(false);
            setGuideOpen(false);
            setSelectedBuildingId(null);
            setPlacingType(null);
            setMovingBuildingId(null);
            setEditDraggingId(null);
            editDragRef.current = null;
            setEditMode(createEditModeState(villageRef.current));
          }}
          onAutoTileLayout={() => {
            sound.unlockAudio();
            sound.playClick();
            const { nextVillage, result } = autoTileVillageLayout(villageRef.current);
            villageRef.current = nextVillage;
            setVillage(nextVillage);
            setSelectedBuildingId(null);
            setPlacingType(null);
            setMovingBuildingId(null);
            setEditDraggingId(null);
            editDragRef.current = null;
            cameraRef.current.x = result.centerWorld.x;
            cameraRef.current.y = result.centerWorld.y;
            cameraRef.current.zoom = result.recommendedZoom;
            sound.playUpgradeComplete();
            showToast(result.message);
          }}
          onGenerateThumbnail={handleGenerateVillageThumbnail}
          onOpenGuide={handleOpenGuide}
          onExecuteTutorialAction={handleExecuteTutorialAction}
          onClaimTutorialReward={handleClaimTutorialReward}
          onDismissTutorialBanner={() => handleToggleTutorialBanner(false)}
          onCancelPlacementOrMove={() => {
            setPlacingType(null);
            setMovingBuildingId(null);
          }}
          onDeselect={() => setSelectedBuildingId(null)}
        />
      )}

      {/* Village Edit Mode Overlay */}
      {screen !== 'title' && mode === 'village' && editMode && (
        <VillageEditBar
          village={village}
          editState={editMode}
          draggingId={editDraggingId}
          toastMessage={toastMessage}
          onHideAll={() => {
            sound.playClick();
            setEditDraggingId(null);
            editDragRef.current = null;
            setEditMode((prev) => (prev ? hideAllBuildingsInEdit(prev) : null));
            showToast('已暂时隐藏全部建筑，请从下方栏位拖拽放置到网格');
          }}
          onHideSelected={(id) => {
            sound.playClick();
            setEditMode((prev) => (prev ? hideBuildingInEdit(prev, id) : null));
          }}
          onRestoreOriginal={() => {
            sound.playClick();
            setEditDraggingId(null);
            editDragRef.current = null;
            setEditMode(restoreAllBuildingsInEdit(villageRef.current));
            showToast('已还原为编辑前的村庄阵型');
          }}
          onAutoTileAll={() => {
            if (!editModeRef.current) return;
            const res = autoTileBuildingsInEdit(editModeRef.current);
            setEditMode(res.next);
            setEditDraggingId(null);
            editDragRef.current = null;
            cameraRef.current.x = res.centerWorld.x;
            cameraRef.current.y = res.centerWorld.y;
            cameraRef.current.zoom = res.recommendedZoom;
            sound.playUpgradeComplete();
            showToast(res.message);
          }}
          onCancel={() => {
            sound.playClick();
            setEditDraggingId(null);
            editDragRef.current = null;
            setEditMode(null);
          }}
          onSave={() => {
            if (!editModeRef.current) return;
            const res = applyEditLayoutToVillage(villageRef.current, editModeRef.current);
            if (!res.ok) {
              showToast(res.reason);
              return;
            }
            villageRef.current = res.next;
            setVillage(res.next);
            setEditDraggingId(null);
            editDragRef.current = null;
            setEditMode(null);
            sound.playUpgradeComplete();
            showToast('村庄阵型已保存，资源生产状态未受影响');
          }}
          onSelectTrayType={(type) => {
            sound.playClick();
            setEditMode((prev) =>
              prev ? { ...prev, activeTrayType: type, selectedId: null } : null
            );
          }}
          onStartTrayDrag={(buildingId, type, e) => {
            editDragRef.current = {
              active: true,
              buildingId,
              fromTray: true,
              type,
              startX: e.clientX,
              startY: e.clientY,
              moved: false,
            };
            setEditMode((prev) =>
              prev ? { ...prev, activeTrayType: type, selectedId: null } : null
            );
          }}
          onClearSelection={() =>
            setEditMode((prev) => (prev ? { ...prev, selectedId: null } : null))
          }
          onZoom={(delta) => {
            const activeMs = Math.max(
              GRID_SIZE,
              getVillageMapSize(villageRef.current),
              editModeRef.current?.mapSize ?? GRID_SIZE
            );
            const minZoom = activeMs <= GRID_SIZE ? 0.55 : Math.max(0.28, Number(((GRID_SIZE / activeMs) * 0.65).toFixed(2)));
            cameraRef.current.zoom = Math.max(
              minZoom,
              Math.min(1.75, cameraRef.current.zoom + delta)
            );
          }}
        />
      )}

      {/* Active Battle Replay HUD */}
      {screen !== 'title' && mode === 'battle' && replayHudSnapshot && (
        <BattleReplayHUD
          playback={replayHudSnapshot}
          muted={muted}
          toastMessage={toastMessage}
          onTogglePlayPause={() => {
            if (!replayPlaybackRef.current) return;
            replayPlaybackRef.current.paused = !replayPlaybackRef.current.paused;
            sound.playClick();
            syncReplaySnapshot();
          }}
          onChangeSpeed={(spd) => {
            if (!replayPlaybackRef.current) return;
            replayPlaybackRef.current.speed = spd;
            sound.playClick();
            syncReplaySnapshot();
          }}
          onRestart={() => {
            if (!replayPlaybackRef.current) return;
            poolsRef.current = createVFXPools();
            replayPlaybackRef.current = createReplayPlayback(
              replayPlaybackRef.current.replay,
              replayPlaybackRef.current.speed
            );
            sound.playClick();
            syncReplaySnapshot();
          }}
          onSeek={(targetSec) => {
            if (!replayPlaybackRef.current) return;
            poolsRef.current = createVFXPools();
            replayPlaybackRef.current = seekReplayPlayback(
              replayPlaybackRef.current.replay,
              targetSec,
              replayPlaybackRef.current.speed,
              replayPlaybackRef.current.paused,
              poolsRef.current
            );
            syncReplaySnapshot();
          }}
          onExitReplay={exitReplayToVillage}
          exitLabel={replayReturnTarget === 'clanWar' ? '返回部落战' : '返回村庄'}
          onToggleMute={handleToggleMute}
          onOpenSettings={() => {
            sound.unlockAudio();
            sound.playClick();
            setSettingsOpen(true);
          }}
        />
      )}

      {/* Active Battle HUD */}
      {screen !== 'title' && mode === 'battle' && !replayHudSnapshot && battleHudSnapshot && (
        battleHudSnapshot.isNightRaid ? (
          <NightRaidHUD
            battle={battleHudSnapshot}
            onSurrender={handleEndBattleEarly}
            onSelectTacticalSkill={(skill) => {
              if (battleRef.current?.nightRaidConfig) {
                battleRef.current.nightRaidConfig.selectedTacticalSkill = skill;
                syncBattleSnapshot();
              }
            }}
            onActivateOverdrive={() => {
              if (battleRef.current) {
                activateTowerOverdrive(battleRef.current, poolsRef.current);
                syncBattleSnapshot();
              }
            }}
            onActivateRepair={() => {
              if (battleRef.current) {
                activateEmergencyRepair(battleRef.current, poolsRef.current);
                syncBattleSnapshot();
              }
            }}
            onActivateMilitia={() => {
              if (battleRef.current) {
                summonMilitiaGuards(battleRef.current, poolsRef.current);
                syncBattleSnapshot();
              }
            }}
          />
        ) : (
          <BattleHUD
            battle={battleHudSnapshot}
            muted={muted}
            toastMessage={toastMessage}
            battleSpeed={battleSpeed}
            floatingDamages={floatingDamageItems}
            showFloatingDamage={showFloatingDamage}
            onToggleBattleSpeed={() => {
              sound.playClick();
              setBattleSpeed((prev) => (prev === 1 ? 2 : 1));
            }}
            onActivateWarCry={() => {
              if (!battleRef.current) return;
              const res = activateBattleWarCry(battleRef.current, poolsRef.current);
              if (!res.deployed && res.reason) {
                showToast(res.reason);
              }
              syncBattleSnapshot();
            }}
            onToggleFloatingDamage={() => {
              sound.playClick();
              setShowFloatingDamage((prev) => {
                const next = !prev;
                if (!next) {
                  hadFloatingDamagesRef.current = false;
                  setFloatingDamageItems([]);
                }
                return next;
              });
            }}
            onSelectCard={(card) => {
              if (battleRef.current) {
                battleRef.current.selectedCard = card;
                syncBattleSnapshot();
              }
            }}
            onSelectCrHandIndex={(handIndex) => {
              if (battleRef.current && selectClashRoyaleHandCard(battleRef.current, handIndex)) {
                syncBattleSnapshot();
              }
            }}
            onActivateHeroAbility={(heroType) => {
              if (battleRef.current) {
                const res =
                  heroType === 'archer_queen'
                    ? activateHeroQueenAbility(battleRef.current, poolsRef.current)
                    : activateHeroKingAbility(battleRef.current, poolsRef.current);
                if (!res.deployed && res.reason) {
                  showToast(res.reason);
                }
                syncBattleSnapshot();
              }
            }}
            onActivateDualHeroSynergy={() => {
              if (!battleRef.current) return;
              const res = activateDualHeroSynergy(battleRef.current, poolsRef.current);
              if (!res.activated && res.reason) {
                showToast(res.reason);
              }
              syncBattleSnapshot();
            }}
            onEndBattle={handleEndBattleEarly}
            onToggleMute={handleToggleMute}
            onOpenSettings={() => {
              sound.unlockAudio();
              sound.playClick();
              setSettingsOpen(true);
            }}
            onPause={() => setScreen('paused')}
          />
        )
      )}

      {/* Shop Modal */}
      {shopOpen && mode === 'village' && (
        <ShopModal
          village={village}
          onClose={() => setShopOpen(false)}
          onSelectBuilding={(type) => {
            sound.playClick();
            setShopOpen(false);
            setSelectedBuildingId(null);
            setMovingBuildingId(null);
            setPlacingType(type);
          }}
          onBatchUpgradeBuilding={handleBatchUpgradeBuilding}
        />
      )}

      {/* Barracks Modal */}
      {barracksOpen && mode === 'village' && (
        <BarracksModal
          village={village}
          onClose={() => {
            barracksSessionQueueRef.current = { army: {}, spells: {} };
            setBarracksOpen(false);
          }}
          onTrainTroop={(tType: TroopType) => {
            const res = trainTroop(villageRef.current, tType);
            if (res.ok) {
              barracksSessionQueueRef.current = {
                ...barracksSessionQueueRef.current,
                army: {
                  ...barracksSessionQueueRef.current.army,
                  [tType]: (barracksSessionQueueRef.current.army[tType] ?? 0) + 1,
                },
              };
              const nextWithMission = recordMissionProgress(
                {
                  ...res.next,
                  lastTrainingQueue: cloneTrainingQueue(barracksSessionQueueRef.current),
                },
                'train_troops',
                1
              );
              villageRef.current = nextWithMission;
              setVillage(nextWithMission);
              sound.playClick();
            } else {
              showToast(res.reason);
            }
          }}
          onDismissTroop={(tType: TroopType) => {
            const next = dismissTroop(villageRef.current, tType);
            villageRef.current = next;
            setVillage(next);
            sound.playClick();
          }}
          onUpgradeTroop={(tType: TroopType) => {
            const res = upgradeTroop(villageRef.current, tType);
            if (res.ok) {
              villageRef.current = res.next;
              setVillage(res.next);
              sound.playUpgradeComplete();
              showToast(
                `${TROOP_CATALOG[tType].name} 升级至 Lv.${res.newLevel}（HP +${res.hpGain} · 秒伤 +${res.dpsGain}）`
              );
            } else {
              showToast(res.reason);
            }
          }}
          onBrewSpell={(sType: SpellType) => {
            const res = brewSpell(villageRef.current, sType);
            if (res.ok) {
              barracksSessionQueueRef.current = {
                ...barracksSessionQueueRef.current,
                spells: {
                  ...barracksSessionQueueRef.current.spells,
                  [sType]: (barracksSessionQueueRef.current.spells[sType] ?? 0) + 1,
                },
              };
              const nextVillage: VillageState = {
                ...res.next,
                lastTrainingQueue: cloneTrainingQueue(barracksSessionQueueRef.current),
              };
              villageRef.current = nextVillage;
              setVillage(nextVillage);
              sound.playSpellCast(sType === 'heal');
            } else {
              showToast(res.reason);
            }
          }}
          onDismissSpell={(sType: SpellType) => {
            const next = dismissSpell(villageRef.current, sType);
            villageRef.current = next;
            setVillage(next);
            sound.playClick();
          }}
          onRepeatLastQueue={() => {
            const res = repeatTrainingQueue(
              villageRef.current,
              villageRef.current.lastTrainingQueue
            );
            if (res.ok) {
              let nextVillage = res.next;
              if (res.trainedTroopsCount > 0) {
                nextVillage = recordMissionProgress(
                  nextVillage,
                  'train_troops',
                  res.trainedTroopsCount
                );
              }
              villageRef.current = nextVillage;
              setVillage(nextVillage);
              sound.playUpgradeComplete();
              const parts: string[] = [];
              if (res.trainedTroopsCount > 0) parts.push(`+${res.trainedTroopsCount} 士兵`);
              if (res.brewedSpellsCount > 0) parts.push(`+${res.brewedSpellsCount} 法术`);
              showToast(`已一键重复训练：${parts.join('、')}`);
            } else {
              showToast(res.reason);
            }
          }}
          onSaveFavoriteArmy={(name, composition) => {
            const source = composition ?? {
              army: villageRef.current.army,
              spells: villageRef.current.spells,
            };
            const res = saveFavoriteArmyComposition(
              villageRef.current,
              name,
              source,
              Date.now()
            );
            if (res.ok) {
              villageRef.current = res.next;
              setVillage(res.next);
              sound.playClick();
              showToast(`已保存常用配兵「${res.favorite.name}」`);
            } else {
              showToast(res.reason);
            }
          }}
          onQueueFavoriteArmy={(favoriteId, mode = 'top_up') => {
            const res = queueFavoriteArmyComposition(villageRef.current, favoriteId, mode);
            if (res.ok) {
              let nextVillage = res.next;
              if (res.trainedTroopsCount > 0) {
                nextVillage = recordMissionProgress(
                  nextVillage,
                  'train_troops',
                  res.trainedTroopsCount
                );
              }
              villageRef.current = nextVillage;
              setVillage(nextVillage);
              sound.playUpgradeComplete();
              const parts: string[] = [];
              if (res.trainedTroopsCount > 0) parts.push(`+${res.trainedTroopsCount} 士兵`);
              if (res.brewedSpellsCount > 0) parts.push(`+${res.brewedSpellsCount} 法术`);
              showToast(`已将预设「${res.favorite.name}」填充至队列：${parts.join('、')}`);
            } else {
              showToast(res.reason);
            }
          }}
          onDeleteFavoriteArmy={(favoriteId) => {
            const next = deleteFavoriteArmyComposition(villageRef.current, favoriteId);
            villageRef.current = next;
            setVillage(next);
            sound.playClick();
            showToast('已删除常用配兵方案');
          }}
          onOpenLaboratory={() => {
            sound.playClick();
            setBarracksOpen(false);
            setLaboratoryOpen(true);
          }}
        />
      )}

      {/* Laboratory Modal */}
      {laboratoryOpen && mode === 'village' && (
        <LaboratoryModal
          village={village}
          onClose={() => setLaboratoryOpen(false)}
          onUpgradeTroop={(tType: TroopType) => {
            const res = upgradeTroop(villageRef.current, tType);
            if (res.ok) {
              villageRef.current = res.next;
              setVillage(res.next);
              sound.playUpgradeComplete();
              showToast(
                `${TROOP_CATALOG[tType].name} 升级至 Lv.${res.newLevel}（HP +${res.hpGain} · 秒伤 +${res.dpsGain}）`
              );
            } else {
              showToast(res.reason);
            }
          }}
          onUpgradeSpell={(sType: SpellType) => {
            const res = upgradeSpell(villageRef.current, sType);
            if (res.ok) {
              villageRef.current = res.next;
              setVillage(res.next);
              sound.playUpgradeComplete();
              showToast(`${SPELL_CATALOG[sType].name} 研究升级至 Lv.${res.newLevel}`);
            } else {
              showToast(res.reason);
            }
          }}
        />
      )}

      {/* Floating Clan Chat Overlay */}
      {screen !== 'title' && mode === 'village' && clanChatOpen && (
        <ClanChat
          village={village}
          nowMs={nowMs}
          messages={clanChatMessages}
          onClose={() => setClanChatOpen(false)}
          onSendMessage={handleSendClanMessage}
          onQuickRequestReinforcements={() => handleRequestClanReinforcements('balanced')}
          onOpenClanCastle={() => {
            sound.playClick();
            setClanCastleOpen(true);
          }}
        />
      )}

      {/* Clan Castle Modal */}
      {clanCastleOpen && mode === 'village' && (
        <ClanCastleModal
          village={village}
          nowMs={nowMs}
          recentDonations={recentDonations}
          onClose={() => setClanCastleOpen(false)}
          onJoinAlliance={(allianceName) => {
            if (clanReplyTimerRef.current !== null) {
              window.clearTimeout(clanReplyTimerRef.current);
              clanReplyTimerRef.current = null;
            }
            const next = joinSimulatedAlliance(villageRef.current, allianceName);
            villageRef.current = next;
            setVillage(next);
            setRecentDonations([]);
            setClanChatMessages(createInitialClanChatMessages(allianceName, Date.now()));
            if (!clanChatOpenRef.current) setUnreadClanMessages(2);
            sound.playClick();
            showToast(`已加入联盟「${allianceName}」`);
          }}
          onRequestReinforcements={handleRequestClanReinforcements}
          onDismissReinforcement={(tType) => {
            const next = dismissClanReinforcement(villageRef.current, tType);
            villageRef.current = next;
            setVillage(next);
            sound.playClick();
          }}
          onOpenShop={() => setShopOpen(true)}
          onOpenClanWar={handleOpenClanWar}
        />
      )}

      {/* Clan Wars Modal */}
      {clanWarOpen && mode === 'village' && (
        <ClanWarModal
          village={village}
          nowMs={nowMs}
          onClose={() => setClanWarOpen(false)}
          onStartWar={handleStartClanWar}
          onAdvanceToBattleDay={handleAdvanceWarToBattleDay}
          onAttackTarget={handleAttackWarTarget}
          onWatchReplay={handleWatchClanWarReplay}
          onSettleWarNow={handleSettleClanWar}
          onClaimReward={handleClaimClanWarReward}
          onOpenBarracks={() => {
            sound.playClick();
            barracksSessionQueueRef.current = { army: {}, spells: {} };
            setBarracksOpen(true);
          }}
        />
      )}

      {/* Attack Selector Modal */}
      {attackOpen && mode === 'village' && (
        <AttackSelectorModal
          village={village}
          initialTab={attackInitialTab}
          onClose={() => setAttackOpen(false)}
          onStartCampaign={(stage: CampaignStage) =>
            launchBattle({
              targetName: stage.name,
              targetTH: stage.recommendedTH,
              isCampaign: true,
              campaignStageId: stage.id,
              rewardGold: stage.rewardGold,
              rewardElixir: stage.rewardElixir,
              buildings: stage.buildings,
            })
          }
          onStartMultiplayer={(opp) =>
            launchBattle({
              targetName: opp.name,
              targetTH: opp.thLevel,
              isCampaign: false,
              isOnlinePvp: opp.isOnlinePvp,
              onlineTargetUid: opp.onlineTargetUid,
              rewardGold: opp.rewardGold,
              rewardElixir: opp.rewardElixir,
              rewardDarkElixir: opp.rewardDarkElixir,
              buildings: opp.buildings,
            })
          }
          onStartFriendlyChallenge={handleStartFriendlyChallenge}
          onStartTrial={handleStartTrialStage}
          onStartTroopBattle={handleStartTroopBattle}
        />
      )}

      {/* War Relics Modal */}
      {relicsOpen && mode === 'village' && (
        <WarRelicsModal
          village={village}
          onClose={() => setRelicsOpen(false)}
          onEquip={handleEquipRelic}
          onUnlockOrUpgrade={handleUnlockOrUpgradeRelic}
        />
      )}

      {/* Night Raid Defense Mode Modal */}
      {nightRaidModalOpen && mode === 'village' && (
        <NightRaidModal
          village={village}
          onClose={() => setNightRaidModalOpen(false)}
          onStartNightRaid={(stageId) => handleStartNightRaid(stageId)}
        />
      )}

      {/* Roguelike Expedition Modal */}
      {expeditionModalOpen && mode === 'village' && (
        <ExpeditionModal
          village={village}
          onClose={() => setExpeditionModalOpen(false)}
          onStartRun={() => {
            const next = startExpeditionRun(villageRef.current);
            villageRef.current = next;
            setVillage(next);
            saveVillageToStorage(next);
            sound.playUpgradeComplete();
            showToast('6 层递进地牢远征已开启，通关后自动直通下一层！');
          }}
          onAbandonRun={() => {
            const next = abandonExpeditionRun(villageRef.current);
            villageRef.current = next;
            setVillage(next);
            saveVillageToStorage(next);
            sound.playClick();
            showToast('已撤退放弃当前远征');
          }}
          onSelectNodeBattle={(node) => {
            setExpeditionModalOpen(false);
            launchBattle({
              targetName: node.name,
              targetTH: node.targetTH,
              isCampaign: false,
              rewardGold: node.rewardGold,
              rewardElixir: node.rewardElixir,
              rewardDarkElixir: node.rewardDarkElixir,
              buildings: node.layout,
              isExpedition: true,
              expeditionNodeId: node.id,
              expeditionNodeType: node.type,
              expeditionRewardDust: node.rewardDust,
              expeditionRewardEquipmentShards: node.rewardEquipmentShards,
              expeditionDifficultyMultiplier:
                node.difficultyMultiplier ??
                villageRef.current.expeditionState?.difficultyMultiplier ??
                1,
              expeditionEliteTowerBuff: node.eliteTowerBuff,
              expeditionBossSpec: node.bossSpec,
            });
          }}
          onRestAtCamp={(nodeId, action) => {
            if (action !== 'pass' && (villageRef.current.expeditionState?.rations ?? 0) <= 0) {
              showToast('远征军粮不足，可选择免费轻装休整前行');
              return;
            }
            const next = restAtExpeditionCamp(villageRef.current, nodeId, action);
            if (next !== villageRef.current) {
              villageRef.current = next;
              setVillage(next);
              saveVillageToStorage(next);
              sound.playUpgradeComplete();
              showToast(
                action === 'heal'
                  ? '已在补给营地救治英雄并补充 +1 疗伤药水！'
                  : action === 'recruit'
                    ? '已招募雇佣军并补充 +1 狂暴法术！'
                    : '已完成轻装休整，解锁下一层前进路线！'
              );
            } else {
              showToast('当前营地节点不可操作');
            }
          }}
          onCommuneAtAltar={(nodeId) => {
            const next = communeWithExpeditionAltar(villageRef.current, nodeId);
            if (next !== villageRef.current) {
              villageRef.current = next;
              setVillage(next);
              saveVillageToStorage(next);
              sound.playHeroDeploy();
              showToast('已完成远征祭坛感应，英雄生命复苏并获遗迹星尘！');
            } else {
              showToast('当前祭坛节点不可操作');
            }
          }}
          onChooseBlessing={(blessingId) => {
            const next = chooseExpeditionBlessing(villageRef.current, blessingId);
            villageRef.current = next;
            setVillage(next);
            saveVillageToStorage(next);
            sound.playUpgradeComplete();
            showToast(`已成功选择远征祝福：${EXPEDITION_BLESSING_CATALOG[blessingId].name}`);
          }}
          onSkipBlessing={() => {
            const next = skipExpeditionBlessing(villageRef.current);
            villageRef.current = next;
            setVillage(next);
            saveVillageToStorage(next);
            sound.playClick();
            showToast('已跳过本轮祝福选择');
          }}
          onOpenEquipmentModal={() => {
            setExpeditionModalOpen(false);
            setHeroEquipmentModalOpen(true);
          }}
        />
      )}

      {/* Hero Equipment Workshop Modal */}
      {heroEquipmentModalOpen && mode === 'village' && (
        <HeroEquipmentModal
          village={village}
          onClose={() => setHeroEquipmentModalOpen(false)}
          onUnlockOrUpgrade={(equipmentId) => {
            const check = canUnlockOrUpgradeEquipment(villageRef.current, equipmentId);
            if (!check.can) {
              showToast(check.reason ?? '当前无法锻造或强化该神装');
              return;
            }
            const next = unlockOrUpgradeEquipment(villageRef.current, equipmentId);
            const newLevel = next.heroEquipment?.unlockedEquipment?.[equipmentId]?.level ?? 1;
            villageRef.current = next;
            setVillage(next);
            saveVillageToStorage(next);
            sound.playUpgradeComplete();
            showToast(`英雄神装「${HERO_EQUIPMENT_CATALOG[equipmentId].name}」晋升至 Lv.${newLevel}！`);
          }}
          onUnlockOrUpgradeWithShards={(equipmentId) => {
            const check = canUnlockOrUpgradeWithShards(villageRef.current, equipmentId);
            if (!check.can) {
              showToast(check.reason ?? '神装碎片不足');
              return;
            }
            const next = unlockOrUpgradeWithShards(villageRef.current, equipmentId);
            const newLevel = next.heroEquipment?.unlockedEquipment?.[equipmentId]?.level ?? 1;
            villageRef.current = next;
            setVillage(next);
            saveVillageToStorage(next);
            sound.playUpgradeComplete();
            showToast(
              `消耗神装碎片锻造「${HERO_EQUIPMENT_CATALOG[equipmentId].name}」Lv.${newLevel}！`
            );
          }}
          onEquip={(heroType, equipmentId) => {
            const next = equipHeroItem(villageRef.current, heroType, equipmentId);
            if (next !== villageRef.current) {
              villageRef.current = next;
              setVillage(next);
              saveVillageToStorage(next);
              sound.playClick();
              showToast(`已装备「${HERO_EQUIPMENT_CATALOG[equipmentId].name}」`);
            } else {
              showToast('无法装备该英雄神装');
            }
          }}
          onUnequip={(heroType, slot) => {
            const next = unequipHeroItem(villageRef.current, heroType, slot);
            villageRef.current = next;
            setVillage(next);
            saveVillageToStorage(next);
            sound.playClick();
            showToast('已卸下英雄装备');
          }}
          onOpenExpeditionModal={() => {
            setHeroEquipmentModalOpen(false);
            setExpeditionModalOpen(true);
          }}
        />
      )}

      {/* Hero Altar Modal (Barbarian King & Archer Queen) */}
      {heroAltarModalOpen && mode === 'village' && (
        <HeroAltarModal
          village={village}
          nowMs={nowMs}
          initialHero={heroAltarInitialHero}
          onClose={() => setHeroAltarModalOpen(false)}
          onHealKingWithGems={() => {
            const res = healHeroKingWithGems(villageRef.current, Date.now());
            if (res.ok) {
              villageRef.current = res.next;
              setVillage(res.next);
              sound.playHeroDeploy();
              showToast(`野蛮人之王已满血唤醒！（消耗 ${res.gemsSpent} 宝石）`);
            } else {
              showToast(res.reason);
            }
          }}
          onToggleKingSleep={() => {
            const next = toggleHeroKingSleep(villageRef.current);
            villageRef.current = next;
            setVillage(next);
            sound.playClick();
            showToast(
              next.barbarianKing?.isSleeping
                ? '野蛮人之王已切换为【休眠待命】'
                : '野蛮人之王已切换为【守护村庄】'
            );
          }}
          onHealQueenWithGems={() => {
            const res = healHeroQueenWithGems(villageRef.current, Date.now());
            if (res.ok) {
              villageRef.current = res.next;
              setVillage(res.next);
              sound.playHeroDeploy();
              showToast(`弓箭女皇已满血唤醒！（消耗 ${res.gemsSpent} 宝石）`);
            } else {
              showToast(res.reason);
            }
          }}
          onToggleQueenSleep={() => {
            const next = toggleHeroQueenSleep(villageRef.current);
            villageRef.current = next;
            setVillage(next);
            sound.playClick();
            showToast(
              next.archerQueen?.isSleeping
                ? '弓箭女皇已切换为【休眠待命】'
                : '弓箭女皇已切换为【守护村庄】'
            );
          }}
          onUpgradeAltar={handleUpgradeBuilding}
          onFinishUpgradeWithGems={handleFinishWithGems}
        />
      )}

      {/* Daily Missions Modal */}
      {missionsOpen && mode === 'village' && (
        <DailyMissionsModal
          village={village}
          dailyMissions={ensureDailyMissions(village).dailyMissions!}
          onClose={() => setMissionsOpen(false)}
          onClaim={(missionId) => {
            const res = claimDailyMissionReward(villageRef.current, missionId);
            if (res.ok) {
              villageRef.current = res.next;
              setVillage(res.next);
              saveVillageToStorage(res.next);
              if (res.rewardType === 'gold') sound.playCollectGold();
              else if (res.rewardType === 'elixir') sound.playCollectElixir();
              else sound.playUpgradeComplete();
              const label =
                res.rewardType === 'gold'
                  ? '金币'
                  : res.rewardType === 'elixir'
                    ? '圣水'
                    : res.rewardType === 'dark_elixir'
                      ? '暗黑重油'
                      : '宝石';
              const shardPart = res.rewardRelicShards ? ` · +${res.rewardRelicShards} 圣徽` : '';
              showToast(`领取任务奖励：+${res.rewardAmount.toLocaleString()} ${label}${shardPart}`);
            } else {
              showToast(res.reason);
            }
          }}
          onReroll={(missionId) => {
            const res = rerollDailyMission(villageRef.current, missionId);
            if (res.ok) {
              villageRef.current = res.next;
              setVillage(res.next);
              saveVillageToStorage(res.next);
              sound.playClick();
              showToast(`已更换新任务：「${res.newMission.title}」`);
            } else {
              showToast(res.reason);
            }
          }}
          onClaimChest={() => {
            const res = claimDailyCompletionChest(villageRef.current);
            if (res.ok) {
              villageRef.current = res.next;
              setVillage(res.next);
              saveVillageToStorage(res.next);
              sound.playUpgradeComplete();
              const shardPart = res.bonusShards > 0 ? ` · +${res.bonusShards} 圣徽` : '';
              showToast(
                `🎉 成功领取全勤大宝箱：+${res.bonusGems} 宝石 · +${res.bonusGold.toLocaleString()} 金币 · +${res.bonusElixir.toLocaleString()} 圣水${shardPart}`
              );
            } else {
              showToast(res.reason);
            }
          }}
        />
      )}

      {/* Battle Replays List Modal */}
      {replaysOpen && mode === 'village' && (
        <ReplayListModal
          replays={village.battleReplays ?? []}
          onClose={() => setReplaysOpen(false)}
          onWatchReplay={(replay) => startWatchReplay(replay)}
          onDeleteReplay={(replayId) => {
            const next: VillageState = {
              ...villageRef.current,
              battleReplays: deleteBattleReplay(villageRef.current.battleReplays, replayId),
            };
            villageRef.current = next;
            setVillage(next);
            sound.playClick();
            showToast('已删除该条战报录像');
          }}
        />
      )}

      {/* Battle Result Modal */}
      {screen === 'gameover' &&
        mode === 'battle' &&
        !replayHudSnapshot &&
        battleHudSnapshot?.result && (
          battleHudSnapshot.isNightRaid ? (
            <NightRaidResultModal
              battle={battleHudSnapshot}
              result={battleHudSnapshot.result}
              onReturnToVillage={handleReturnHomeFromBattle}
              onRetry={() => {
                if (battleHudSnapshot.nightRaidConfig) {
                  handleStartNightRaid(battleHudSnapshot.nightRaidConfig.stageId);
                }
              }}
            />
          ) : (
            <BattleResultModal
              result={battleHudSnapshot.result}
              onReturnHome={handleReturnHomeFromBattle}
              onWatchReplay={
                lastRecordedReplay ? () => startWatchReplay(lastRecordedReplay) : undefined
              }
              nextExpeditionNodeName={
                battleHudSnapshot.isExpedition
                  ? getNextExpeditionChallengeNode(village.expeditionState)?.name
                  : undefined
              }
              onContinueNextExpedition={
                battleHudSnapshot.isExpedition ? handleContinueNextExpedition : undefined
              }
            />
          )
        )}

      {/* Village Isometric Thumbnail Preview & Share Modal */}
      {thumbnailPreview && mode === 'village' && (
        <VillageThumbnailModal
          village={village}
          thumbnail={thumbnailPreview}
          onRegenerate={handleGenerateVillageThumbnail}
          onSavedLocal={(filename) => {
            sound.playClick();
            showToast(`已保存缩略图「${filename}」到本地`);
          }}
          onShareToClan={handleShareThumbnailToClan}
          onClose={() => setThumbnailPreview(null)}
        />
      )}

      {/* Settings Modal */}
      {settingsOpen && screen !== 'title' && (
        <SettingsModal
          muted={muted}
          bgmVolume={bgmVolume}
          activeTrack={resolveBgmTrack(screen, mode)}
          onToggleMute={handleToggleMute}
          onChangeBgmVolume={handleChangeBgmVolume}
          onOpenWechatPublish={() => {
            sound.playClick();
            setSettingsOpen(false);
            setWechatPublishOpen(true);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* WeChat Mini Game One-Click Publish Modal */}
      {wechatPublishOpen && (
        <WechatPublishModal
          onClose={() => setWechatPublishOpen(false)}
          onNotify={showToast}
        />
      )}

      {/* Beginner Tutorial & Gameplay Compendium Modal */}
      {guideOpen && mode === 'village' && (
        <GuideCompendiumModal
          key={guideInitialTab}
          village={village}
          initialTab={guideInitialTab}
          onClose={() => setGuideOpen(false)}
          onExecuteTutorialAction={handleExecuteTutorialAction}
          onClaimTutorialReward={handleClaimTutorialReward}
          onToggleTutorialBanner={handleToggleTutorialBanner}
        />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          mode={mode}
          muted={muted}
          bgmVolume={bgmVolume}
          onToggleMute={handleToggleMute}
          onChangeBgmVolume={handleChangeBgmVolume}
          onResume={() => setScreen('playing')}
          onSaveNow={() => {
            flushSaveNow();
            sound.playClick();
            showToast('当前记录已保存至本地存档');
          }}
          onResetVillage={() => {
            const fresh = ensureDailyMissions(createInitialVillage());
            skipNextAutoSaveRef.current = true;
            clearVillageSave();
            villageRef.current = fresh;
            setVillage(fresh);
            setHasSavedProgress(false);
            setSelectedBuildingId(null);
            setPlacingType(null);
            setMovingBuildingId(null);
            setEditMode(null);
            setEditDraggingId(null);
            editDragRef.current = null;
            setClanCastleOpen(false);
            setHeroAltarModalOpen(false);
            setExpeditionModalOpen(false);
            setHeroEquipmentModalOpen(false);
            setClanChatOpen(false);
            setClanChatMessages(createInitialClanChatMessages(fresh.clanName));
            setUnreadClanMessages(2);
            setRecentDonations([]);
            setMissionsOpen(false);
            setReplaysOpen(false);
            setRelicsOpen(false);
            setSettingsOpen(false);
            setGuideOpen(false);
            setScreen('playing');
            showToast('村庄已重置为初始状态');
          }}
          onQuitToTitle={() => {
            flushSaveNow();
            battleRef.current = null;
            replayPlaybackRef.current = null;
            battleResultAppliedRef.current = false;
            setBattleHudSnapshot(null);
            setReplayHudSnapshot(null);
            setLastRecordedReplay(null);
            setEditMode(null);
            setEditDraggingId(null);
            editDragRef.current = null;
            setClanCastleOpen(false);
            setHeroAltarModalOpen(false);
            setExpeditionModalOpen(false);
            setHeroEquipmentModalOpen(false);
            setClanWarOpen(false);
            setRelicsOpen(false);
            setClanChatOpen(false);
            setReplaysOpen(false);
            setSettingsOpen(false);
            setGuideOpen(false);
            setMode('village');
            setScreen('title');
          }}
        />
      )}
    </main>
  );
}
