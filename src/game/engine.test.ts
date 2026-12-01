import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  createDomesticOnlineService,
  DomesticServiceError,
} from '../../server/domesticOnlineService';
import {
  normalizeWechatServerUrl,
  WechatOnlineClient,
} from '../wechat/wechatOnlineClient';
import {
  BUILDING_CATALOG,
  CAMPAIGN_STAGES,
  createInitialVillage,
  getBuildingLevelStats,
  getHeroKingStats,
  getHeroQueenStats,
  getMaxBuildingCount,
  getTroopCombatDetails,
  getTroopLevelStats,
  GRID_SIZE,
  isHiddenDefenseType,
  isTrapBuildingType,
  MAX_TROOP_LEVEL,
  TROOP_BATTLE_STAGES,
  TROOP_CATALOG,
} from './catalog';
import {
  NIGHT_RAID_STAGES,
  calculateVillageDefensePower,
  createNightRaidBattle,
  stepNightRaid,
  castTacticalLightning,
  activateTowerOverdrive,
  activateEmergencyRepair,
  summonMilitiaGuards,
  finalizeNightRaidBattle,
  applyNightRaidResultToVillage,
  isEliteWave,
  calculateWaveCadence,
  generateNightRaidWave,
  buildPendingSpawnsForWave,
  calculateTrapHazardScore,
  getWavePathfindingWeights,
  selectNightRaidInvaderTarget,
} from './nightRaidLogic';
import type { BattleTroop, NightRaidPendingSpawn, VillageState } from './types';
import {
  advanceClanWarToBattleDay,
  CLAN_WAR_MAX_PLAYER_ATTACKS,
  claimClanWarReward,
  getClanWarScoreSummary,
  getEnemyScoutSummary,
  getLatestLogForWarParticipant,
  recordClanWarPlayerAttack,
  resolveClanWarAttackReplay,
  settleClanWarNow,
  startClanWar,
  tickClanWarState,
} from './clanWarLogic';
import {
  GAMEPLAY_MODE_GUIDES,
  TUTORIAL_STEPS,
  claimTutorialStepReward,
  dismissTutorial,
  getHeroCompendiumEntries,
  getTutorialSummary,
  reopenTutorial,
  syncTutorialProgress,
} from './guideCatalog';
import { evaluateAttackStrategy } from './strategyLogic';
import {
  buildBattleChallengePayload,
  buildVillagePublishPayload,
  calculateVillageDefensePower as calculateOnlineDefensePower,
  filterAndSortOnlineVillages,
  parseRemoteVillageDoc,
  VILLAGE_PROFILE_LIMITS,
} from './onlineMatchmakingLogic';
import {
  canPlaceBuilding,
  createDefaultVillageCamera,
  gridToWorld,
  INITIAL_VILLAGE_CAMERA,
  resetVillageCamera,
  worldToGrid,
  worldToScreen,
} from './isoMath';
import {
  type EditModeState,
  applyEditLayoutToVillage,
  autoTileBuildingsInEdit,
  autoTileVillageLayout,
  batchUpgradeBuildingsByType,
  brewSpell,
  collectBuildingResource,
  createEditModeState,
  deleteFavoriteArmyComposition,
  getBatchUpgradePreviewByType,
  getBuildingProductionInfo,
  getBusyBuilderCount,
  getEditPlacedBuildings,
  getVillageMapSize,
  getHeroKingVillageStatus,
  getHeroQueenVillageStatus,
  getResourceCaps,
  getRecommendedTroopUpgrade,
  getSpellLevel,
  getSpellUpgradeInfo,
  getStashedBuildingGroups,
  getTroopLevel,
  getTroopUpgradeInfo,
  getUsedClanSpace,
  getUsedSpellSpace,
  getUsedTroopSpace,
  getVillageProductionRates,
  hasTrainingQueueEntries,
  healHeroKingWithGems,
  healHeroQueenWithGems,
  hideAllBuildingsInEdit,
  hideBuildingInEdit,
  isResourceNearCapacity,
  MAX_FAVORITE_ARMIES,
  placeOrMoveBuildingInEdit,
  queueFavoriteArmyComposition,
  repeatTrainingQueue,
  RESOURCE_STORAGE_WARNING_THRESHOLD,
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
} from './villageLogic';
import {
  CLAN_REQUEST_COOLDOWN_MS,
  createInitialClanChatMessages,
  createSimulatedAllianceReply,
  createSimulatedLayoutReply,
  createVillageLayoutShareEntry,
  dismissClanReinforcement,
  formatDonationChatEntries,
  getClanRequestCooldownState,
  joinSimulatedAlliance,
  requestClanReinforcements,
} from './clanLogic';
import {
  buildVillageThumbnailFilename,
  computeVillageLayoutStats,
  computeVillageThumbnailFraming,
  dataUrlToBlob,
  formatVillageLayoutSummary,
} from './villageThumbnailLogic';
import {
  activateBattleWarCry,
  activateHeroKingAbility,
  activateHeroQueenAbility,
  BATTLE_FLARE_COOLDOWN_SEC,
  BATTLE_FLARE_DURATION_SEC,
  BATTLE_FLARE_RADIUS,
  buildBattleDeploymentCards,
  calculateBattleStars,
  calculateDefenseShotDamage,
  CR_ELIXIR_REGEN_PER_SEC,
  CR_LEFT_BRIDGE_X,
  CR_MAX_ELIXIR,
  CR_OVERTIME_SEC,
  CR_RIGHT_BRIDGE_X,
  CR_START_ELIXIR,
  createBattleState,
  createVFXPools,
  DEFENSE_TROOP_DAMAGE_MULTIPLIERS,
  deployCardAt,
  finalizeBattle,
  getBattleTimeScale,
  getDefenseDamageMultiplier,
  isValidClashRoyaleDeployPoint,
  isValidDeployPoint,
  launchBattleFlare,
  playClashRoyaleCardAt,
  projectFloatingDamageTexts,
  selectClashRoyaleHandCard,
  selectTargetForTroop,
  stepBattle,
  TH_OVERLOAD_RADIUS,
  WAR_CRY_SHIELD_HP,
} from './battleLogic';
import {
  TRIAL_BLESSINGS,
  TRIAL_STAGES,
  WAR_RELIC_CATALOG,
  calculateBattleRelicShardReward,
  equipWarRelic,
  getEquippedRelic,
  unlockOrUpgradeRelic,
} from './warRelicsAndTrials';
import {
  EXPEDITION_BOSS_CATALOG,
  abandonExpeditionRun,
  applyExpeditionBattleResult,
  chooseExpeditionBlessing,
  communeWithExpeditionAltar,
  generateExpeditionMap,
  getExpeditionDifficultyMultiplier,
  getExpeditionDifficultyScaling,
  getExpeditionEliteTowerBuff,
  getExpeditionNodeDifficultyStats,
  getNextExpeditionChallengeNode,
  restAtExpeditionCamp,
  skipExpeditionBlessing,
  startExpeditionRun,
} from './expeditionLogic';
import {
  DUAL_HERO_SYNERGY_CHARGE_MAX,
  DUAL_HERO_SYNERGY_VFX_DURATION_SEC,
  DUAL_HERO_TIME_DILATION_MIN_SCALE,
  DUAL_HERO_TIME_DILATION_SEC,
  HERO_EQUIPMENT_CATALOG,
  activateDualHeroSynergy,
  canUnlockOrUpgradeEquipment,
  canUnlockOrUpgradeWithShards,
  equipHeroItem,
  getEquipmentMechanicParams,
  getEquipmentMechanicSummary,
  getHeroEquipmentListByHero,
  getHeroEquipmentPassives,
  unequipHeroItem,
  unlockOrUpgradeEquipment,
  unlockOrUpgradeWithShards,
} from './heroEquipmentLogic';
import {
  appendBattleReplay,
  buildReplayFromBattle,
  createReplayPlayback,
  deleteBattleReplay,
  MAX_SAVED_REPLAYS,
  seekReplayPlayback,
  stepReplayPlayback,
} from './replayLogic';
import {
  claimDailyCompletionChest,
  claimDailyMissionReward,
  ensureDailyMissions,
  generateDailyMissions,
  getClaimableMissionCount,
  getDailyCompletionChestReward,
  recordMissionProgress,
  rerollDailyMission,
} from './dailyMissions';
import {
  applyBattleResultToVillage,
  clearVillageSave,
  loadSavedVillage,
  saveVillageToStorage,
  type StorageLike,
} from './saveStorage';
import * as esbuild from 'esbuild';
import { resolveBgmTrack, sound } from './sound';
import {
  buildWechatMiniGame,
  createWechatZipBuffer,
  inspectWechatBundle,
} from '../../scripts/build-wechat.mjs';
import {
  getWechatPublishCredentials,
  maskAppId,
  uploadWechatMiniGame,
  WechatUploadError,
} from '../../scripts/upload-wechat.mjs';

test('isometric coordinate transforms round-trip accurately', () => {
  const samples = [
    { gx: 0, gy: 0 },
    { gx: 14, gy: 14 },
    { gx: 27.5, gy: 3.25 },
  ];
  for (const s of samples) {
    const w = gridToWorld(s.gx, s.gy);
    const back = worldToGrid(w.x, w.y);
    assert.ok(Math.abs(back.gx - s.gx) < 1e-6);
    assert.ok(Math.abs(back.gy - s.gy) < 1e-6);
  }
});

test('building placement rejects overlap and out-of-bounds', () => {
  const village = createInitialVillage();
  // Town hall sits at (12,12) size 4x4
  assert.equal(canPlaceBuilding(12, 12, 3, village.buildings), false);
  assert.equal(canPlaceBuilding(27, 27, 3, village.buildings), false);
  assert.equal(canPlaceBuilding(-1, 5, 2, village.buildings), false);
  // Open corner (2, 2) size 3x3
  assert.equal(canPlaceBuilding(2, 2, 3, village.buildings), true);
  // Boundary edge
  assert.equal(canPlaceBuilding(GRID_SIZE - 3, GRID_SIZE - 3, 3, village.buildings), true);
});

test('village resource production, collection, building and training work end-to-end', () => {
  const base = createInitialVillage();
  const futureMs = base.lastTickAt + 60_000; // +60s
  const { next: ticked } = tickVillage(base, futureMs);
  const mineBefore = base.buildings.find((b) => b.id === 'b_gm1')!;
  const mineAfter = ticked.buildings.find((b) => b.id === 'b_gm1')!;
  assert.ok((mineAfter.storedResource ?? 0) > (mineBefore.storedResource ?? 0));

  const collected = collectBuildingResource(ticked, 'b_gm1');
  assert.equal(collected.resourceType, 'gold');
  assert.ok(collected.collectedAmount > 0);
  assert.equal(collected.next.gold, ticked.gold + collected.collectedAmount);

  const built = startPlaceNewBuilding(collected.next, 'cannon', 2, 2, futureMs);
  assert.equal(built.ok, true);
  if (built.ok) {
    assert.ok(built.next.buildings.some((b) => b.type === 'cannon' && b.gx === 2 && b.gy === 2));
  }

  const caps = getResourceCaps(collected.next);
  assert.ok(caps.maxTroopSpace >= 30);
  const trained = trainTroop(collected.next, 'barbarian');
  assert.equal(trained.ok, true);
  if (trained.ok) {
    assert.equal(trained.next.army.barbarian, collected.next.army.barbarian + 1);
  }
});

test('battle star calculation follows Clash of Clans 3-star rules', () => {
  assert.equal(calculateBattleStars(49, false), 0);
  assert.equal(calculateBattleStars(50, false), 1);
  assert.equal(calculateBattleStars(30, true), 1);
  assert.equal(calculateBattleStars(65, true), 2);
  assert.equal(calculateBattleStars(100, true), 3);
});

test('battle troop targeting prioritizes favorite targets and deployment respects red zone', () => {
  const village = createInitialVillage();
  const battle = createBattleState({
    targetName: 'Test Camp',
    targetTH: 2,
    isCampaign: true,
    campaignStageId: 1,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: [
      { type: 'town_hall', level: 1, gx: 12, gy: 12 },
      { type: 'cannon', level: 1, gx: 17, gy: 12 },
      { type: 'gold_mine', level: 1, gx: 7, gy: 12 },
    ],
    playerVillage: village,
  });

  // Cannot deploy directly on top of Town Hall
  assert.equal(isValidDeployPoint(13, 13, battle.buildings), false);
  // Valid grass outside red zone
  assert.equal(isValidDeployPoint(1, 1, battle.buildings), true);

  // Deploy Giant -> should prioritize Cannon
  battle.selectedCard = { kind: 'troop', type: 'giant' };
  const dep = deployCardAt(battle, 1, 1);
  assert.equal(dep.deployed, true);
  const giant = battle.troops[0];
  const target = selectTargetForTroop(giant, battle.buildings);
  assert.equal(target?.type, 'cannon');

  // Step battle several ticks and verify simulation advances cleanly
  for (let i = 0; i < 20; i++) {
    stepBattle(battle, 0.05);
  }
  assert.equal(battle.phase, 'fighting');
  assert.ok(battle.elapsedSec > 0.5);
});

test('daily missions generate 3 deterministic tasks, track progress, claim rewards, and roll over dates', () => {
  const dateA = '2026-11-12';
  const dateB = '2026-11-13';
  const dm1 = generateDailyMissions(dateA);
  const dm2 = generateDailyMissions(dateA);
  assert.equal(dm1.missions.length, 3);
  assert.deepEqual(dm1, dm2);
  assert.equal(new Set(dm1.missions.map((m) => m.kind)).size, 3);

  let v = ensureDailyMissions(createInitialVillage(), dateA);
  assert.equal(getClaimableMissionCount(v), 0);

  // Progress one of the generated missions
  const firstMission = v.dailyMissions!.missions[0];
  const badClaim = claimDailyMissionReward(v, firstMission.id, dateA);
  assert.equal(badClaim.ok, false);

  v = recordMissionProgress(v, firstMission.kind, firstMission.target + 50, dateA);
  const updatedFirst = v.dailyMissions!.missions.find((m) => m.id === firstMission.id)!;
  assert.equal(updatedFirst.progress, firstMission.target);
  assert.equal(getClaimableMissionCount(v), 1);

  const goldBefore = v.gold;
  const elixirBefore = v.elixir;
  const gemsBefore = v.gems;
  const claimed = claimDailyMissionReward(v, firstMission.id, dateA);
  assert.equal(claimed.ok, true);
  if (claimed.ok) {
    v = claimed.next;
    assert.equal(getClaimableMissionCount(v), 0);
    if (firstMission.rewardType === 'gold') {
      assert.ok(v.gold >= goldBefore);
    } else if (firstMission.rewardType === 'elixir') {
      assert.ok(v.elixir >= elixirBefore);
    } else {
      assert.equal(v.gems, gemsBefore + firstMission.rewardAmount);
    }
    // Cannot double-claim
    const doubleClaim = claimDailyMissionReward(v, firstMission.id, dateA);
    assert.equal(doubleClaim.ok, false);
  }

  // Date rollover resets to 3 fresh missions for new date
  const rolled = ensureDailyMissions(v, dateB);
  assert.equal(rolled.dailyMissions?.dateKey, dateB);
  assert.equal(rolled.dailyMissions?.missions.length, 3);
  assert.ok(rolled.dailyMissions?.missions.every((m) => m.progress === 0 && !m.claimed));
});

test('decorative items in BUILDING_CATALOG cost gold, have no functional stats, and place instantly', () => {
  const decoTypes = ['flag', 'flower_bed', 'statue'] as const;
  for (const t of decoTypes) {
    const def = BUILDING_CATALOG[t];
    assert.ok(def, `missing decoration ${t}`);
    assert.equal(def.category, 'decoration');
    assert.equal(def.levels.length, 1);
    const lv1 = def.levels[0];
    assert.equal(lv1.costType, 'gold');
    assert.ok(lv1.cost > 0);
    assert.equal(lv1.hp, 0);
    assert.equal(lv1.buildTimeSec, 0);
    assert.equal(lv1.productionPerHour, undefined);
    assert.equal(lv1.storageCapacity, undefined);
    assert.equal(lv1.troopCapacity, undefined);
    assert.equal(lv1.spellCapacity, undefined);
    assert.equal(lv1.dps, undefined);
    assert.equal(lv1.damagePerShot, undefined);
    assert.equal(lv1.range, undefined);
  }

  const base = createInitialVillage();
  const capsBefore = getResourceCaps(base);
  const goldBefore = base.gold;
  const placed = startPlaceNewBuilding(base, 'flag', 2, 2, base.lastTickAt);
  assert.equal(placed.ok, true);
  if (placed.ok) {
    assert.equal(placed.next.gold, goldBefore - BUILDING_CATALOG.flag.levels[0].cost);
    assert.deepEqual(getResourceCaps(placed.next), capsBefore);
    const flag = placed.next.buildings.find((b) => b.id === placed.buildingId);
    assert.ok(flag);
    assert.equal(flag.level, 1);
    assert.equal(flag.upgradingToLevel, undefined);
  }
});

test('saveStorage persists village moves, upgrades, campaign stars, and catches up offline progress on reopen', () => {
  const mem = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };

  const fresh = loadSavedVillage(Date.now(), mockStorage);
  assert.equal(fresh.hasSave, false);
  const t0 = fresh.village.lastTickAt;

  // Place a decorative flag and win a campaign battle, then save before closing
  const placed = startPlaceNewBuilding(fresh.village, 'flag', 2, 2, t0);
  assert.equal(placed.ok, true);
  if (!placed.ok) return;

  const afterBattle = applyBattleResultToVillage(placed.next, {
    victory: true,
    stars: 3,
    destructionPercent: 100,
    townHallDestroyed: true,
    lootGold: 500,
    lootElixir: 400,
    trophyDelta: 24,
    troopsDeployed: { barbarian: 2 },
    spellsUsed: {},
    durationSec: 45,
    targetName: '第1关 · 哥布林前哨',
    campaignStageId: 1,
  });

  assert.equal(saveVillageToStorage(afterBattle, mockStorage), true);

  // Reopen 120s later: saved flag, gold/elixir/trophies, campaign stars, and offline mine gain persist
  const t1 = t0 + 120_000;
  const reloaded = loadSavedVillage(t1, mockStorage);
  assert.equal(reloaded.hasSave, true);
  assert.ok(reloaded.village.buildings.some((b) => b.type === 'flag' && b.gx === 2 && b.gy === 2));
  assert.equal(reloaded.village.campaignStars[1], 3);
  assert.equal(reloaded.village.trophies, afterBattle.trophies);
  assert.equal(reloaded.village.army.barbarian, fresh.village.army.barbarian - 2);
  const mineBefore = afterBattle.buildings.find((b) => b.id === 'b_gm1')!;
  const mineAfter = reloaded.village.buildings.find((b) => b.id === 'b_gm1')!;
  assert.ok((mineAfter.storedResource ?? 0) > (mineBefore.storedResource ?? 0));

  // Clear save resets hasSave back to false
  clearVillageSave(mockStorage);
  assert.equal(loadSavedVillage(t1, mockStorage).hasSave, false);
});

test('BGM track resolver and sound engine track/volume controls behave correctly', () => {
  assert.equal(resolveBgmTrack('title', 'village'), 'none');
  assert.equal(resolveBgmTrack('gameover', 'battle'), 'none');
  assert.equal(resolveBgmTrack('playing', 'village'), 'village');
  assert.equal(resolveBgmTrack('paused', 'village'), 'village');
  assert.equal(resolveBgmTrack('playing', 'battle'), 'battle');
  assert.equal(resolveBgmTrack('paused', 'battle'), 'battle');

  const prevVolume = sound.getBgmVolume();
  const prevTrack = sound.getBgmTrack();
  const prevMuted = sound.isMuted();

  sound.setBgmTrack('village');
  assert.equal(sound.getBgmTrack(), 'village');
  sound.setBgmTrack('battle');
  assert.equal(sound.getBgmTrack(), 'battle');
  sound.setBgmTrack('none');
  assert.equal(sound.getBgmTrack(), 'none');

  sound.setBgmVolume(1.5);
  assert.equal(sound.getBgmVolume(), 1);
  sound.setBgmVolume(-0.2);
  assert.equal(sound.getBgmVolume(), 0);
  sound.setBgmVolume(0.42);
  assert.equal(sound.getBgmVolume(), 0.42);

  sound.setMuted(true);
  assert.equal(sound.isMuted(), true);
  sound.setMuted(prevMuted);
  sound.setBgmVolume(prevVolume);
  sound.setBgmTrack(prevTrack);
});

test('floating damage numbers spawn in VFXPools when buildings and units take damage and expire cleanly', () => {
  const village = createInitialVillage();
  const pools = createVFXPools();
  const battle = createBattleState({
    targetName: 'Damage VFX Camp',
    targetTH: 2,
    isCampaign: true,
    campaignStageId: 1,
    rewardGold: 500,
    rewardElixir: 500,
    layout: [
      { type: 'town_hall', level: 1, gx: 12, gy: 12 },
      { type: 'cannon', level: 2, gx: 5, gy: 5 },
    ],
    playerVillage: village,
  });

  // Deploy Giant right next to Cannon so both cannon hits Giant and Giant hits Cannon
  battle.selectedCard = { kind: 'troop', type: 'giant' };
  const dep = deployCardAt(battle, 3.6, 5, pools);
  assert.equal(dep.deployed, true);

  let sawBuildingDamage = false;
  let sawTroopDamage = false;
  let sawYellowUnitDamage = false;
  let sawProjectedOverlayAboveTarget = false;
  let observedRisePx = 0;

  const cam = { x: 0, y: 0, zoom: 0.95 };
  const cannonCenterWorld = gridToWorld(6.5, 6.5);
  const cannonBaseScreenY = (cannonCenterWorld.y - cam.y) * cam.zoom + 900 / 2;

  for (let i = 0; i < 120; i++) {
    stepBattle(battle, 0.05, pools);
    for (const t of pools.texts) {
      if (!t.active) continue;
      if (t.kind === 'damage_building' && /^-\d+$/.test(t.text)) {
        sawBuildingDamage = true;
        if (t.color === '#fde047' || t.color === '#facc15') {
          sawYellowUnitDamage = true;
        }
      }
      if (t.kind === 'damage_troop' && /^-\d+$/.test(t.text)) {
        sawTroopDamage = true;
      }
      if (t.risePx > observedRisePx) {
        observedRisePx = t.risePx;
      }
    }

    const projected = projectFloatingDamageTexts(pools, 1440, 900, cam);
    for (const item of projected) {
      if (item.kind === 'damage_building' && item.screenY < cannonBaseScreenY) {
        sawProjectedOverlayAboveTarget = true;
      }
    }
  }

  assert.equal(sawBuildingDamage, true);
  assert.equal(sawYellowUnitDamage, true);
  assert.equal(sawProjectedOverlayAboveTarget, true);
  assert.equal(sawTroopDamage, true);
  assert.ok(observedRisePx > 0);
});

test('Clan Castle supports simulated alliance requests, cooldowns, battle reinforcement deployment (+15% stats), and save deduction', () => {
  let village = createInitialVillage();
  const caps = getResourceCaps(village);
  assert.equal(caps.hasClanCastle, true);
  assert.equal(caps.maxClanSpace, 10);
  assert.equal(getUsedClanSpace(village.clanReinforcements), 0);

  // Switch simulated alliance
  village = joinSimulatedAlliance(village, '北境圣盾盟');
  assert.equal(village.clanName, '北境圣盾盟');

  // Request balanced reinforcements at t0
  const t0 = village.lastTickAt;
  const req1 = requestClanReinforcements(village, 'balanced', t0);
  assert.equal(req1.ok, true);
  if (!req1.ok) return;
  village = req1.next;
  assert.equal(getUsedClanSpace(village.clanReinforcements), 10);
  assert.ok(req1.donations.length > 0);

  // Dismiss 1 troop to free space, then test cooldown blocking an immediate second request
  const firstType = req1.donations[0].troopType;
  village = dismissClanReinforcement(village, firstType);
  assert.ok(getUsedClanSpace(village.clanReinforcements) < 10);

  const cdHalf = getClanRequestCooldownState(village, t0 + 4000);
  assert.equal(cdHalf.active, true);
  assert.equal(cdHalf.remainingSec, 6);
  assert.equal(cdHalf.progressPercent, 40);

  const reqDuringCd = requestClanReinforcements(village, 'ranged', t0 + 1000);
  assert.equal(reqDuringCd.ok, false);

  // After cooldown expires, requesting again fills remaining space up to capacity
  const cdDone = getClanRequestCooldownState(village, t0 + CLAN_REQUEST_COOLDOWN_MS + 100);
  assert.equal(cdDone.active, false);
  assert.equal(cdDone.remainingSec, 0);
  assert.equal(cdDone.progressPercent, 100);
  const req2 = requestClanReinforcements(
    village,
    'ranged',
    t0 + CLAN_REQUEST_COOLDOWN_MS + 100
  );
  assert.equal(req2.ok, true);
  if (!req2.ok) return;
  village = req2.next;
  assert.equal(getUsedClanSpace(village.clanReinforcements), 10);

  // Enter battle and deploy a reinforcement troop
  const battle = createBattleState({
    targetName: 'Clan Reinforcement Test',
    targetTH: 2,
    isCampaign: true,
    campaignStageId: 1,
    rewardGold: 800,
    rewardElixir: 800,
    layout: [
      { type: 'town_hall', level: 1, gx: 12, gy: 12 },
      { type: 'gold_mine', level: 1, gx: 8, gy: 12 },
    ],
    playerVillage: village,
  });

  const availEntries = Object.entries(battle.availableReinforcements).filter(
    ([, c]) => (c ?? 0) > 0
  );
  assert.ok(availEntries.length > 0);
  const [reinfTypeKey, reinfCountBefore] = availEntries[0] as [keyof typeof TROOP_CATALOG, number];

  battle.selectedCard = { kind: 'reinforcement', type: reinfTypeKey };
  const dep = deployCardAt(battle, 1, 1);
  assert.equal(dep.deployed, true);
  assert.equal(battle.troops.length, 1);
  assert.equal(battle.troops[0].isReinforcement, true);
  assert.equal(
    battle.troops[0].maxHp,
    Math.round(TROOP_CATALOG[reinfTypeKey].hp * 1.15)
  );
  assert.equal(
    battle.availableReinforcements[reinfTypeKey] ?? 0,
    reinfCountBefore - 1
  );
  assert.equal(battle.reinforcementsDeployed[reinfTypeKey], 1);

  // Applying battle result deducts only deployed reinforcements from village garrison
  const afterBattle = applyBattleResultToVillage(village, {
    victory: true,
    stars: 3,
    destructionPercent: 100,
    townHallDestroyed: true,
    lootGold: 800,
    lootElixir: 800,
    trophyDelta: 20,
    troopsDeployed: {},
    reinforcementsDeployed: battle.reinforcementsDeployed,
    spellsUsed: {},
    durationSec: 30,
    targetName: 'Clan Reinforcement Test',
    campaignStageId: 1,
  });

  assert.equal(
    afterBattle.clanReinforcements?.[reinfTypeKey] ?? 0,
    reinfCountBefore - 1
  );

  // Verify ClanChat initial stream, donation formatting, and simulated member reply
  const initChat = createInitialClanChatMessages('北境圣盾盟', t0);
  assert.ok(initChat.some((m) => m.kind === 'system' && m.text.includes('北境圣盾盟')));
  assert.ok(initChat.some((m) => m.kind === 'donation' && m.troopType !== undefined));

  const donChat = formatDonationChatEntries(req1.donations, '北境圣盾盟', t0);
  assert.equal(donChat.length, req1.donations.length);
  assert.equal(donChat[0].kind, 'donation');
  assert.ok(donChat[0].text.includes('已捐赠'));

  const reply = createSimulatedAllianceReply('北境圣盾盟', '请求援军巨人', t0 + 500);
  assert.equal(reply.kind, 'chat');
  assert.ok(reply.text.length > 0);
});

test('WeChat Mini Game runtime supports wx storage adapter and touch-driven Village, Clan Castle, and Battle flows', () => {
  const noop = () => {};
  const mockCtx = new Proxy({} as Record<string, unknown>, {
    get: (_target, prop) => {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return () => ({ addColorStop: noop });
      }
      if (prop === 'measureText') {
        return () => ({ width: 48 });
      }
      return noop;
    },
  }) as unknown as CanvasRenderingContext2D;

  // Verify saveStorage falls back cleanly to wx.getStorageSync / setStorageSync / removeStorageSync
  const prevWx = (globalThis as unknown as { wx?: unknown }).wx;
  const wxMem = new Map<string, string>();
  (globalThis as unknown as { wx?: unknown }).wx = {
    getStorageSync: (k: string) => wxMem.get(k) ?? '',
    setStorageSync: (k: string, v: string) => {
      wxMem.set(k, v);
    },
    removeStorageSync: (k: string) => {
      wxMem.delete(k);
    },
  };

  try {
    const initial = loadSavedVillage(Date.now(), undefined);
    assert.equal(initial.hasSave, false);
    assert.equal(saveVillageToStorage(initial.village, undefined), true);
    assert.equal(loadSavedVillage(Date.now(), undefined).hasSave, true);
    clearVillageSave(undefined);
    assert.equal(loadSavedVillage(Date.now(), undefined).hasSave, false);

    // Bundle miniGameApp.ts with esbuild (handling .png asset imports cleanly) and run touch simulation
    const built = esbuild.buildSync({
      entryPoints: ['src/wechat/miniGameApp.ts'],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      loader: { '.png': 'text' },
    });
    const moduleObj = { exports: {} as { WechatMiniGameApp: typeof import('../wechat/miniGameApp').WechatMiniGameApp } };
    const fn = new Function('exports', 'require', 'module', built.outputFiles[0].text);
    fn(moduleObj.exports, () => ({}), moduleObj);
    const { WechatMiniGameApp } = moduleObj.exports;

    const now = 1_700_000_000_000;
    const app = new WechatMiniGameApp({
      width: 844,
      height: 390,
      dpr: 1,
      safeLeft: 0,
      safeRight: 0,
      safeTop: 0,
      safeBottom: 0,
      ctx: mockCtx,
      nowMs: () => now,
      nowPerf: () => 1000,
      scheduleFrame: () => 1,
      cancelFrame: noop,
    });

    // Render Title frame & tap start button
    app.stepAndRender(1016);
    assert.equal(app.getStateSummary().screen, 'title');
    app.handleTap(180, 255); // hits title_start button
    app.stepAndRender(1032);
    assert.equal(app.getStateSummary().screen, 'playing');
    assert.equal(app.getStateSummary().mode, 'village');

    // Open Clan Castle modal via consolidated Clan drawer on bottom dock & request reinforcements
    const clanHubBtn = app.getHitRegions().find((r) => r.id === 'dock_clan_hub')!;
    assert.ok(clanHubBtn, 'Expected dock_clan_hub hit region');
    app.handleTap(clanHubBtn.x + clanHubBtn.w / 2, clanHubBtn.y + clanHubBtn.h / 2);
    app.stepAndRender(1040);
    const clanCastleBtn = app.getHitRegions().find((r) => r.id === 'dock_clan')!;
    assert.ok(clanCastleBtn, 'Expected dock_clan hit region inside Clan drawer');
    app.handleTap(clanCastleBtn.x + clanCastleBtn.w / 2, clanCastleBtn.y + clanCastleBtn.h / 2);
    app.stepAndRender(1048);
    assert.equal(app.getStateSummary().modal, 'clan_castle');

    // Tap Request button inside Clan Castle modal
    app.handleTap(620, 276);
    app.stepAndRender(1064);
    assert.ok(Object.keys(app.getStateSummary().village.clanReinforcements ?? {}).length > 0);
    assert.ok(wxMem.size > 0);

    // Close modal -> open Attack modal -> start Stage 1 -> end battle cleanly
    app.handleTap(710, 48);
    app.stepAndRender(1080);
    assert.equal(app.getStateSummary().modal, 'none');

    app.handleTap(50, 355);
    app.stepAndRender(1096);
    assert.equal(app.getStateSummary().modal, 'attack');

    app.handleTap(660, 155);
    app.stepAndRender(1112);
    assert.equal(app.getStateSummary().mode, 'battle');
    assert.ok(app.getStateSummary().battle !== null);

    app.handleTap(780, 28);
    app.stepAndRender(1128);
    assert.equal(app.getStateSummary().screen, 'gameover');

    app.handleTap(844 / 2, 390 / 2 + 65); // battle_return_home
    app.stepAndRender(1144);
    assert.equal(app.getStateSummary().mode, 'village');
    assert.equal(app.getStateSummary().screen, 'playing');
  } finally {
    (globalThis as unknown as { wx?: unknown }).wx = prevWx;
  }
});

test('repeatTrainingQueue refills troops and spells within camp/elixir limits and saves post-battle queue', () => {
  const base = createInitialVillage();

  // Fails cleanly when no lastTrainingQueue exists
  assert.equal(hasTrainingQueueEntries(base.lastTrainingQueue), false);
  const emptyRes = repeatTrainingQueue(base, base.lastTrainingQueue);
  assert.equal(emptyRes.ok, false);

  // Give enough elixir, build Spell Factory, and clear initial army so we can test refill behavior
  const emptyArmy = {
    ...base.army,
    barbarian: 0,
    archer: 0,
    goblin: 0,
    giant: 0,
    wall_breaker: 0,
    wizard: 0,
    balloon: 0,
  };
  const withSpellFactory = {
    ...base,
    gold: 5000,
    elixir: 5000,
    army: emptyArmy,
    spells: { ...base.spells, heal: 0, rage: 0 },
    buildings: [
      ...base.buildings,
      {
        id: 'b_sf_test',
        type: 'spell_factory' as const,
        level: 1,
        gx: 3,
        gy: 3,
        storedResource: 0,
        lastCollectedAt: Date.now(),
      },
    ],
  };

  // Queue asks for 2 Barbarians (2), 8 Archers (8), 5 Giants (25) + 1 Heal Spell (2)
  // TROOP_ORDER trains 2 Barbarians + 8 Archers (10 space) + 4 Giants (20 space) = 30/30 cap
  const queueRes = repeatTrainingQueue(withSpellFactory, {
    army: { giant: 5, archer: 8, barbarian: 2 },
    spells: { heal: 1 },
  });
  assert.equal(queueRes.ok, true);
  if (queueRes.ok) {
    assert.equal(queueRes.next.army.barbarian, 2); // 2 space
    assert.equal(queueRes.next.army.archer, 8); // +8 space = 10
    assert.equal(queueRes.next.army.giant, 4); // +20 space = 30/30
    assert.equal(getUsedTroopSpace(queueRes.next.army), 30);
    assert.equal(queueRes.trainedTroopsCount, 14);
    assert.equal(queueRes.brewedSpellsCount, 1);
    assert.equal(queueRes.next.spells.heal, 1);
    assert.equal(getUsedSpellSpace(queueRes.next.spells), 1);
  }

  // Test oversized unit skipped in favor of smaller queued troop when limited space remains
  const tightVillage = {
    ...withSpellFactory,
    army: { ...emptyArmy, barbarian: 28 },
  };
  const tightRes = repeatTrainingQueue(tightVillage, {
    army: { giant: 1, archer: 2 },
    spells: {},
  });
  assert.equal(tightRes.ok, true);
  if (tightRes.ok) {
    assert.equal(tightRes.next.army.giant, 0);
    assert.equal(tightRes.next.army.archer, 2);
    assert.equal(getUsedTroopSpace(tightRes.next.army), 30);
  }

  // Applying a battle result automatically records deployed troops/spells as lastTrainingQueue
  const afterBattle = applyBattleResultToVillage(withSpellFactory, {
    victory: true,
    stars: 2,
    destructionPercent: 75,
    townHallDestroyed: true,
    lootGold: 300,
    lootElixir: 300,
    trophyDelta: 15,
    troopsDeployed: { barbarian: 6, archer: 4 },
    spellsUsed: { heal: 1 },
    durationSec: 40,
    targetName: 'Repeat Queue Raid',
    campaignStageId: 1,
  });
  assert.equal(hasTrainingQueueEntries(afterBattle.lastTrainingQueue), true);
  assert.equal(afterBattle.lastTrainingQueue?.army.barbarian, 6);
  assert.equal(afterBattle.lastTrainingQueue?.army.archer, 4);
  assert.equal(afterBattle.lastTrainingQueue?.spells.heal, 1);

  const postBattleRefill = repeatTrainingQueue(afterBattle);
  assert.equal(postBattleRefill.ok, true);
  if (postBattleRefill.ok) {
    assert.equal(postBattleRefill.trainedTroopsCount, 10);
    assert.equal(postBattleRefill.brewedSpellsCount, 1);
  }
});

test('getBuildingProductionInfo and getVillageProductionRates report hourly resource outputs accurately', () => {
  const village = createInitialVillage();
  const mine = village.buildings.find((b) => b.type === 'gold_mine');
  const collector = village.buildings.find((b) => b.type === 'elixir_collector');
  const townHall = village.buildings.find((b) => b.type === 'town_hall');
  assert.ok(mine && collector && townHall);

  // Non-producing building returns null
  assert.equal(getBuildingProductionInfo(townHall), null);

  const mineInfo = getBuildingProductionInfo(mine);
  assert.ok(mineInfo);
  assert.equal(mineInfo.resourceType, 'gold');
  assert.equal(mineInfo.resourceLabel, '金币');
  assert.equal(mineInfo.perHour, BUILDING_CATALOG.gold_mine.levels[mine.level - 1].productionPerHour);
  assert.equal(mineInfo.isPausedByUpgrade, false);

  const collectorInfo = getBuildingProductionInfo(collector);
  assert.ok(collectorInfo);
  assert.equal(collectorInfo.resourceType, 'elixir');
  assert.equal(collectorInfo.resourceLabel, '圣水');
  assert.equal(
    collectorInfo.perHour,
    BUILDING_CATALOG.elixir_collector.levels[collector.level - 1].productionPerHour
  );

  // Total village production rate matches active mines & collectors
  const totalsBefore = getVillageProductionRates(village);
  assert.equal(
    totalsBefore.goldPerHour,
    village.buildings
      .filter((b) => b.type === 'gold_mine')
      .reduce((acc, b) => acc + (BUILDING_CATALOG.gold_mine.levels[b.level - 1].productionPerHour ?? 0), 0)
  );
  assert.equal(
    totalsBefore.elixirPerHour,
    village.buildings
      .filter((b) => b.type === 'elixir_collector')
      .reduce((acc, b) => acc + (BUILDING_CATALOG.elixir_collector.levels[b.level - 1].productionPerHour ?? 0), 0)
  );

  // Upgrading mine pauses active production and previews target level rate
  const upgradingMine = {
    ...mine,
    upgradingToLevel: mine.level + 1,
    upgradeEndsAt: Date.now() + 5000,
    upgradeTotalSec: 5,
  };
  const upgradingInfo = getBuildingProductionInfo(upgradingMine);
  assert.ok(upgradingInfo);
  assert.equal(upgradingInfo.isPausedByUpgrade, true);
  assert.equal(upgradingInfo.perHour, 0);
  assert.equal(
    upgradingInfo.nextLevelPerHour,
    BUILDING_CATALOG.gold_mine.levels[mine.level].productionPerHour
  );
});

test('WeChat Mini Game build produces valid bundle within 4MB main package limit and valid zip archive', async () => {
  const bundle = await buildWechatMiniGame({ quiet: true });
  assert.equal(bundle.ready, true);
  assert.equal(bundle.withinMainLimit, true);
  assert.equal(bundle.deviceOrientation, 'landscape');
  assert.ok(bundle.spriteCount >= 24);

  const filePaths = new Set(bundle.files.map((f: { path: string }) => f.path));
  assert.ok(filePaths.has('game.js'));
  assert.ok(filePaths.has('game.json'));
  assert.ok(filePaths.has('project.config.json'));

  const inspected = inspectWechatBundle();
  assert.equal(inspected.ready, true);
  assert.equal(inspected.totalBytes, bundle.totalBytes);

  const zipBuf = await createWechatZipBuffer();
  assert.ok(zipBuf.byteLength > 10000);
  // Standard ZIP PK\x03\x04 magic signature
  assert.equal(zipBuf[0], 0x50);
  assert.equal(zipBuf[1], 0x4b);

  // Verify compiled game.js avoids unsupported ctx.roundRect calls
  const compiledJs = fs.readFileSync(path.join(bundle.outDir, 'game.js'), 'utf8');
  assert.equal(/\.roundRect\s*\(/.test(compiledJs), false, 'dist-wechat/game.js must not call ctx.roundRect');
});

test('WeChat Mini Game runtime supports Laboratory, Heroes, Night Raid, Clan Wars scouting & replays end-to-end', async () => {
  const esbuild = await import('esbuild');
  const noop = () => {};
  const mockCtx = new Proxy(
    {
      canvas: { width: 844, height: 390 },
      fillStyle: '#000',
      strokeStyle: '#000',
      lineWidth: 1,
      font: '12px sans-serif',
      textAlign: 'left',
      textBaseline: 'top',
      globalAlpha: 1,
      shadowBlur: 0,
      shadowColor: 'transparent',
    },
    {
      get(target, prop) {
        if (prop in target) {
          return target[prop as keyof typeof target];
        }
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
          return () => ({ addColorStop: noop });
        }
        if (prop === 'measureText') {
          return () => ({ width: 48 });
        }
        return noop;
      },
    }
  ) as unknown as CanvasRenderingContext2D;

  const prevWx = (globalThis as unknown as { wx?: unknown }).wx;
  const wxMem = new Map<string, string>();
  (globalThis as unknown as { wx?: unknown }).wx = {
    getStorageSync: (k: string) => wxMem.get(k) ?? '',
    setStorageSync: (k: string, v: string) => {
      wxMem.set(k, v);
    },
    removeStorageSync: (k: string) => {
      wxMem.delete(k);
    },
  };

  try {
    const built = esbuild.buildSync({
      entryPoints: ['src/wechat/miniGameApp.ts'],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      loader: { '.png': 'text' },
    });
    const moduleObj = { exports: {} as { WechatMiniGameApp: typeof import('../wechat/miniGameApp').WechatMiniGameApp } };
    const fn = new Function('exports', 'require', 'module', built.outputFiles[0].text);
    fn(moduleObj.exports, () => ({}), moduleObj);
    const { WechatMiniGameApp } = moduleObj.exports;

    const now = 1_700_000_000_000;
    let perf = 1000;
    const app = new WechatMiniGameApp({
      width: 844,
      height: 390,
      dpr: 1,
      safeLeft: 0,
      safeRight: 0,
      safeTop: 0,
      safeBottom: 0,
      ctx: mockCtx,
      nowMs: () => now,
      nowPerf: () => perf,
      scheduleFrame: () => 1,
      cancelFrame: noop,
    });

    const renderFrame = (dtMs = 16) => {
      perf += dtMs;
      app.stepAndRender(perf);
    };

    const tapHit = (idOrPrefix: string, exact = true) => {
      const region = app
        .getHitRegions()
        .find((r) => (exact ? r.id === idOrPrefix : r.id.startsWith(idOrPrefix)));
      assert.ok(region, `Expected hit region "${idOrPrefix}" to be rendered`);
      app.handleTap(region.x + region.w / 2, region.y + region.h / 2);
      renderFrame();
      return region;
    };

    renderFrame();
    assert.equal(app.getStateSummary().screen, 'title');
    tapHit('title_start');
    assert.equal(app.getStateSummary().screen, 'playing');

    // Laboratory prompt on TH1 jumps cleanly to Shop -> Army via Growth drawer
    tapHit('dock_growth');
    tapHit('top_lab');
    assert.equal(app.getStateSummary().modal, 'laboratory');
    tapHit('lab_goto_shop');
    assert.equal(app.getStateSummary().modal, 'shop');
    tapHit('modal_close');

    // Hero Altar & Replays via consolidated drawers
    tapHit('dock_growth');
    tapHit('top_heroes');
    assert.equal(app.getStateSummary().modal, 'hero_altar');
    tapHit('hero_tab_queen');
    tapHit('modal_close');

    tapHit('dock_more');
    tapHit('top_replays');
    assert.equal(app.getStateSummary().modal, 'replays');
    tapHit('modal_close');

    // Beginner Tutorial & Gameplay Compendium modal
    tapHit('dock_more');
    tapHit('top_guide');
    assert.equal(app.getStateSummary().modal, 'guide');
    tapHit('guide_tab_modes');
    tapHit('guide_pg_next');
    tapHit('guide_tab_troops');
    tapHit('guide_tab_catalog');
    tapHit('guide_tab_tutorial');
    tapHit('guide_toggle_banner');
    assert.equal(app.getStateSummary().village.tutorialProgress?.dismissed, true);
    tapHit('guide_toggle_banner');
    assert.equal(app.getStateSummary().village.tutorialProgress?.dismissed, false);
    tapHit('modal_close');

    // Shop pagination & category switching
    tapHit('dock_shop');
    assert.equal(app.getStateSummary().modal, 'shop');
    tapHit('shop_cat_defense');
    tapHit('shop_pg_next');
    tapHit('modal_close');

    // Night Raid flow + tactical skills + end battle
    tapHit('dock_more');
    tapHit('dock_night_raid');
    assert.equal(app.getStateSummary().modal, 'attack');
    tapHit('atk_nr_1');
    assert.equal(app.getStateSummary().mode, 'battle');
    assert.equal(app.getStateSummary().battle?.isNightRaid, true);
    tapHit('nr_sk_overdrive');
    tapHit('nr_sk_repair');
    tapHit('battle_end');
    assert.equal(app.getStateSummary().screen, 'gameover');
    tapHit('battle_return_home');
    assert.equal(app.getStateSummary().mode, 'village');

    // Clan War flow: Start -> Scout -> Exit Scout -> Battle Day -> Settle -> Watch Log Replay
    tapHit('dock_clan_hub');
    tapHit('dock_clan_war');
    assert.equal(app.getStateSummary().modal, 'clan_war');
    tapHit('cw_start');
    assert.equal(app.getStateSummary().village.clanWar?.phase, 'preparation');

    tapHit('cw_scout_', false);
    assert.equal(app.getStateSummary().modal, 'none');
    assert.ok(app.getStateSummary().scoutingWarTarget !== null);
    tapHit('cw_scout_exit');
    assert.equal(app.getStateSummary().scoutingWarTarget, null);
    assert.equal(app.getStateSummary().mode, 'village');
    assert.equal(app.getStateSummary().modal, 'clan_war');

    tapHit('cw_enter_battle');
    assert.equal(app.getStateSummary().village.clanWar?.phase, 'battle');

    tapHit('cw_settle_now');
    assert.equal(app.getStateSummary().village.clanWar?.phase, 'ended');

    tapHit('cw_tab_logs');
    tapHit('cw_log_rep_', false);
    assert.equal(app.getStateSummary().mode, 'battle');
    assert.ok(app.getStateSummary().replayPlayback !== null);

    // Step replay playback & test speed toggle + exit back to clan war modal
    tapHit('rep_speed');
    renderFrame(50);
    tapHit('rep_exit');
    assert.equal(app.getStateSummary().replayPlayback, null);
    assert.equal(app.getStateSummary().mode, 'village');
    assert.equal(app.getStateSummary().modal, 'clan_war');

    // Verify viewport resize + WeChat capsule button clearance keeps hud_settings clear of menu button
    tapHit('modal_close');
    app.updateViewport({
      width: 920,
      height: 430,
      dpr: 2,
      safeLeft: 44,
      safeRight: 44,
      safeTop: 0,
      safeBottom: 0,
      menuReserveRight: 112,
    });
    renderFrame();
    const settingsBtn = app.getHitRegions().find((r) => r.id === 'hud_settings');
    assert.ok(settingsBtn, 'hud_settings should be rendered');
    assert.ok(
      settingsBtn.x + settingsBtn.w <= 920 - 112,
      `Expected hud_settings right edge (${settingsBtn.x + settingsBtn.w}) <= ${920 - 112}`
    );
  } finally {
    (globalThis as unknown as { wx?: unknown }).wx = prevWx;
  }
});

test('WeChat spriteCache loads packaged PNGs via wx.createImage() with normalized relative paths even when window/document exist', async () => {
  const { createSpriteRegistry } = await import('./spriteCache');
  const prevWx = (globalThis as unknown as { wx?: unknown }).wx;
  const prevWin = (globalThis as unknown as { window?: unknown }).window;
  const prevDoc = (globalThis as unknown as { document?: unknown }).document;
  const requestedSrcs: string[] = [];

  (globalThis as unknown as { window?: unknown }).window = {};
  (globalThis as unknown as { document?: unknown }).document = {};
  (globalThis as unknown as { wx?: unknown }).wx = {
    createImage() {
      const img: {
        width: number;
        height: number;
        onload?: () => void;
        onerror?: () => void;
        src: string;
      } = {
        width: 0,
        height: 0,
        src: '',
      };
      return new Proxy(img, {
        set(target, prop, value) {
          (target as Record<string | symbol, unknown>)[prop] = value;
          if (prop === 'src' && typeof value === 'string') {
            requestedSrcs.push(value);
            queueMicrotask(() => {
              if (value === 'assets/sprites/bldg_town_hall.png') {
                target.width = 128;
                target.height = 128;
                target.onload?.();
              } else {
                target.onerror?.();
              }
            });
          }
          return true;
        },
      });
    },
  };

  try {
    const reg = createSpriteRegistry<'town_hall' | 'tesla'>('wx_test', {
      town_hall: './assets/sprites/bldg_town_hall.png',
      tesla: 'data:image/svg+xml;utf8,%3Csvg%3E%3C/svg%3E',
    });
    reg.preloadAll();
    await new Promise((r) => setTimeout(r, 25));

    const th = reg.getSprite('town_hall');
    assert.ok(th, 'Expected town_hall sprite to load via wx.createImage');
    assert.equal(th.width, 128);
    assert.equal(requestedSrcs[0], 'assets/sprites/bldg_town_hall.png');
    assert.equal(reg.getSprite('tesla'), null, 'SVG data URI must be skipped on wx.createImage');
    assert.equal(
      requestedSrcs.some((s) => s.startsWith('data:image/svg+xml')),
      false
    );
  } finally {
    (globalThis as unknown as { wx?: unknown }).wx = prevWx;
    (globalThis as unknown as { window?: unknown }).window = prevWin;
    (globalThis as unknown as { document?: unknown }).document = prevDoc;
  }
});

test('WeChat upload credential validator masks AppIDs and rejects missing or tourist credentials cleanly', async () => {
  assert.equal(maskAppId(''), '');
  assert.equal(maskAppId('touristappid'), 'touristappid');
  assert.equal(maskAppId('wx1234567890abcdef'), 'wx12****cdef');

  const emptyCreds = getWechatPublishCredentials({
    WECHAT_APPID: '',
    WECHAT_PRIVATE_KEY: '',
    WECHAT_PRIVATE_KEY_PATH: '',
  });
  assert.equal(emptyCreds.configured, false);
  assert.deepEqual(emptyCreds.missingFields, ['WECHAT_APPID', 'WECHAT_PRIVATE_KEY']);

  const touristCreds = getWechatPublishCredentials({
    WECHAT_APPID: 'touristappid',
    WECHAT_PRIVATE_KEY: '-----BEGIN RSA PRIVATE KEY-----\nABC\n-----END RSA PRIVATE KEY-----',
  });
  assert.equal(touristCreds.configured, false);
  assert.equal(touristCreds.validAppIdFormat, false);

  const validCreds = getWechatPublishCredentials({
    WECHAT_APPID: 'wx1234567890abcdef',
    WECHAT_PRIVATE_KEY: '-----BEGIN RSA PRIVATE KEY-----\\nABC\\n-----END RSA PRIVATE KEY-----',
  });
  assert.equal(validCreds.configured, true);
  assert.equal(validCreds.validAppIdFormat, true);
  assert.ok(validCreds.privateKey?.includes('\nABC\n'));

  await assert.rejects(
    () =>
      uploadWechatMiniGame({
        env: {
          WECHAT_APPID: '',
          WECHAT_PRIVATE_KEY: '',
          WECHAT_PRIVATE_KEY_PATH: '',
        },
      }),
    (err: unknown) =>
      err instanceof WechatUploadError &&
      err.code === 'MISSING_CREDENTIALS' &&
      Array.isArray(err.extra?.missingFields)
  );
});

test('Village Edit Mode hides all buildings, validates drag-drop placement, and preserves resource generation during editing', () => {
  const baseTime = 1_700_000_000_000;
  let village = createInitialVillage();
  village = {
    ...village,
    lastTickAt: baseTime,
  };

  const goldMineBefore = village.buildings.find((b) => b.type === 'gold_mine');
  assert.ok(goldMineBefore);
  const initialStored = goldMineBefore.storedResource ?? 0;

  // Enter Edit Mode and hide all buildings
  let editState = createEditModeState(village);
  assert.equal(getEditPlacedBuildings(editState).length, village.buildings.length);

  editState = hideAllBuildingsInEdit(editState);
  assert.equal(getEditPlacedBuildings(editState).length, 0);
  const stashedTotal = getStashedBuildingGroups(editState).reduce((s, g) => s + g.count, 0);
  assert.equal(stashedTotal, village.buildings.length);

  // Attempting to save while buildings remain hidden must be rejected cleanly
  const prematureSave = applyEditLayoutToVillage(village, editState);
  assert.equal(prematureSave.ok, false);

  // While all buildings are hidden in Edit Mode, resource generation keeps ticking uninterrupted
  const { next: tickedDuringEdit } = tickVillage(village, baseTime + 600_000); // +10 min
  const mineAfterTick = tickedDuringEdit.buildings.find((b) => b.id === goldMineBefore.id);
  assert.ok(mineAfterTick);
  assert.ok(
    (mineAfterTick.storedResource ?? 0) > initialStored,
    'Gold mine storedResource must continue accumulating while buildings are hidden in Edit Mode'
  );

  // Place all buildings sequentially at non-overlapping grid cells (pack row-by-row)
  let cursorX = 0;
  let cursorY = 0;
  let rowHeight = 0;

  for (const entry of [...editState.entries]) {
    const size = BUILDING_CATALOG[entry.type].size;
    if (cursorX + size > GRID_SIZE) {
      cursorX = 0;
      cursorY += rowHeight;
      rowHeight = 0;
    }
    const res = placeOrMoveBuildingInEdit(editState, entry.id, cursorX, cursorY);
    assert.equal(res.ok, true, `Should place ${entry.type} at (${cursorX}, ${cursorY})`);
    if (res.ok) {
      editState = res.next;
    }
    cursorX += size;
    rowHeight = Math.max(rowHeight, size);
  }

  // Test overlap rejection & hide single building round-trip
  const townHallEntry = editState.entries.find((e) => e.type === 'town_hall')!;
  const cannonEntry = editState.entries.find((e) => e.type === 'cannon')!;
  const overlapAttempt = placeOrMoveBuildingInEdit(
    editState,
    cannonEntry.id,
    townHallEntry.gx,
    townHallEntry.gy
  );
  assert.equal(overlapAttempt.ok, false);

  const singleHidden = hideBuildingInEdit(editState, cannonEntry.id);
  assert.equal(getEditPlacedBuildings(singleHidden).length, village.buildings.length - 1);
  const restored = restoreAllBuildingsInEdit(tickedDuringEdit);
  assert.equal(getEditPlacedBuildings(restored).length, village.buildings.length);

  // Save the newly arranged layout onto tickedDuringEdit
  const saved = applyEditLayoutToVillage(tickedDuringEdit, editState);
  assert.equal(saved.ok, true);
  if (saved.ok) {
    const movedMine = saved.next.buildings.find((b) => b.id === goldMineBefore.id);
    assert.ok(movedMine);
    // Position updated
    const editedMine = editState.entries.find((e) => e.id === goldMineBefore.id)!;
    assert.equal(movedMine.gx, editedMine.gx);
    assert.equal(movedMine.gy, editedMine.gy);
    // Resource generation state preserved 100%
    assert.equal(movedMine.storedResource, mineAfterTick.storedResource);
    assert.equal(saved.next.lastTickAt, tickedDuringEdit.lastTickAt);
  }
});

test('battle replay logs deployment coordinates and timestamps, persists with saveStorage, and reproduces outcome deterministically', () => {
  const baseVillage = createInitialVillage();
  const armedVillage = {
    ...baseVillage,
    army: {
      ...baseVillage.army,
      barbarian: 8,
      archer: 6,
      giant: 2,
    },
    clanReinforcements: { barbarian: 2 },
    spells: { ...baseVillage.spells, rage: 1, heal: 0 },
  };
  const livePools = createVFXPools();
  const battle = createBattleState({
    targetName: 'Replay Verification Base',
    targetTH: 3,
    isCampaign: false,
    rewardGold: 1200,
    rewardElixir: 900,
    layout: [
      { type: 'town_hall', level: 2, gx: 12, gy: 12 },
      { type: 'cannon', level: 2, gx: 10, gy: 12 },
      { type: 'gold_mine', level: 2, gx: 16, gy: 12 },
    ],
    playerVillage: armedVillage,
  });

  // Drop 1: Giant at t=0
  battle.selectedCard = { kind: 'troop', type: 'giant' };
  assert.equal(deployCardAt(battle, 7.5, 13.0, livePools).deployed, true);

  // Step 1.5s, then drop Barbarians + Reinforcement + Rage Spell
  for (let i = 0; i < 60; i++) stepBattle(battle, 0.025, livePools);
  battle.selectedCard = { kind: 'troop', type: 'barbarian' };
  assert.equal(deployCardAt(battle, 8.0, 12.0, livePools).deployed, true);
  assert.equal(deployCardAt(battle, 8.25, 13.5, livePools).deployed, true);

  for (let i = 0; i < 40; i++) stepBattle(battle, 0.025, livePools);
  battle.selectedCard = { kind: 'reinforcement', type: 'barbarian' };
  assert.equal(deployCardAt(battle, 8.5, 11.5, livePools).deployed, true);
  battle.selectedCard = { kind: 'spell', type: 'rage' };
  assert.equal(deployCardAt(battle, 10.5, 12.5, livePools).deployed, true);

  // Run combat to completion
  let guard = 0;
  while (battle.phase !== 'ended' && guard < 4000) {
    stepBattle(battle, 0.025, livePools);
    guard += 1;
  }
  assert.equal(battle.phase, 'ended');
  assert.ok(battle.result);

  // Verify interaction log captured every deployment accurately
  assert.equal(battle.replayEvents.length, 5);
  assert.equal(battle.replayEvents[0].kind, 'troop');
  assert.equal(battle.replayEvents[0].type, 'giant');
  assert.equal(battle.replayEvents[0].timeSec, 0);
  assert.equal(battle.replayEvents[0].gx, 7.5);
  assert.equal(battle.replayEvents[0].gy, 13);
  assert.equal(battle.replayEvents[3].kind, 'reinforcement');
  assert.equal(battle.replayEvents[4].kind, 'spell');
  assert.equal(battle.replayEvents[4].type, 'rage');
  assert.ok(battle.replayEvents[4].timeSec > battle.replayEvents[0].timeSec);

  const replay = buildReplayFromBattle(battle, 1_700_000_000_000);

  // Persist replay via saveStorage and verify reload + delete + cap enforcement
  const mem = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };

  const afterBattle = applyBattleResultToVillage(armedVillage, battle.result, undefined, replay);
  assert.equal(afterBattle.battleReplays?.length, 1);
  assert.equal(saveVillageToStorage(afterBattle, mockStorage), true);

  const reloaded = loadSavedVillage(armedVillage.lastTickAt + 5000, mockStorage);
  assert.equal(reloaded.village.battleReplays?.length, 1);
  const loadedReplay = reloaded.village.battleReplays![0];
  assert.equal(loadedReplay.events.length, 5);
  assert.equal(loadedReplay.targetName, 'Replay Verification Base');

  // Snapshot live village before playback to prove watching replay never mutates live village
  const goldBeforeWatch = reloaded.village.gold;
  const elixirBeforeWatch = reloaded.village.elixir;
  const armyBeforeWatch = { ...reloaded.village.army };

  // Reconstruct playback at 2x speed and simulate to finish
  const playback = createReplayPlayback(loadedReplay, 2);
  const replayPools = createVFXPools();
  let replaySteps = 0;
  while (!playback.finished && replaySteps < 4000) {
    stepReplayPlayback(playback, 0.025, replayPools);
    replaySteps += 1;
  }

  assert.equal(playback.finished, true);
  assert.equal(playback.cursor, loadedReplay.events.length);
  assert.equal(playback.battle.stars, battle.result.stars);
  assert.equal(playback.battle.destructionPercent, battle.result.destructionPercent);
  assert.equal(playback.battle.townHallDestroyed, battle.result.townHallDestroyed);
  assert.equal(playback.battle.lootGold, battle.result.lootGold);
  assert.equal(playback.battle.lootElixir, battle.result.lootElixir);
  assert.deepEqual(playback.battle.troopsDeployed, battle.result.troopsDeployed);
  assert.deepEqual(playback.battle.reinforcementsDeployed, battle.result.reinforcementsDeployed);
  assert.deepEqual(playback.battle.spellsUsed, battle.result.spellsUsed);

  // Timeline seek reproduces intermediate and final timestamps cleanly
  const midSeek = seekReplayPlayback(loadedReplay, 2.0, 4, true);
  assert.ok(midSeek.battle.elapsedSec >= 1.99);
  assert.ok(midSeek.cursor >= 3);
  assert.equal(midSeek.paused, true);
  assert.equal(midSeek.speed, 4);

  const endSeek = seekReplayPlayback(loadedReplay, loadedReplay.exactDurationSec + 5, 1, false);
  assert.equal(endSeek.finished, true);
  assert.equal(endSeek.battle.stars, battle.result.stars);

  // Confirm live village remains completely untouched
  assert.equal(reloaded.village.gold, goldBeforeWatch);
  assert.equal(reloaded.village.elixir, elixirBeforeWatch);
  assert.deepEqual(reloaded.village.army, armyBeforeWatch);

  // Verify bounded replay list & deletion
  let cappedList = afterBattle.battleReplays;
  for (let i = 0; i < MAX_SAVED_REPLAYS + 4; i++) {
    cappedList = appendBattleReplay(cappedList, {
      ...replay,
      id: `rep_extra_${i}`,
    });
  }
  assert.equal(cappedList.length, MAX_SAVED_REPLAYS);
  const afterDelete = deleteBattleReplay(afterBattle.battleReplays, replay.id);
  assert.equal(afterDelete.length, 0);
});

test('early-ended battle replay terminates at recorded stop timestamp matching original metrics', () => {
  const baseVillage = createInitialVillage();
  const battle = createBattleState({
    targetName: 'Early Retreat Base',
    targetTH: 2,
    isCampaign: true,
    campaignStageId: 1,
    rewardGold: 600,
    rewardElixir: 600,
    layout: [
      { type: 'town_hall', level: 2, gx: 12, gy: 12 },
      { type: 'gold_mine', level: 1, gx: 7, gy: 12 },
    ],
    playerVillage: baseVillage,
  });

  battle.selectedCard = { kind: 'troop', type: 'barbarian' };
  deployCardAt(battle, 5.5, 12.0);
  for (let i = 0; i < 40; i++) stepBattle(battle, 0.025); // +1.0s
  finalizeBattle(battle, true);

  const replay = buildReplayFromBattle(battle, 1_700_000_005_000);
  assert.equal(replay.endedEarly, true);

  const pb = createReplayPlayback(replay, 1);
  let steps = 0;
  while (!pb.finished && steps < 400) {
    stepReplayPlayback(pb, 0.025);
    steps += 1;
  }
  assert.equal(pb.finished, true);
  assert.ok(Math.abs(pb.battle.elapsedSec - replay.exactDurationSec) < 0.05);
  assert.equal(pb.battle.stars, replay.result.stars);
  assert.equal(pb.battle.destructionPercent, replay.result.destructionPercent);
});

test('evaluateAttackStrategy evaluates player army composition against target level and recommends effective troops', () => {
  const base = createInitialVillage();

  // Empty army returns unready
  const emptyVillage = {
    ...base,
    army: {
      ...base.army,
      barbarian: 0,
      archer: 0,
      giant: 0,
      goblin: 0,
      wall_breaker: 0,
      balloon: 0,
    },
  };
  const stage1 = CAMPAIGN_STAGES[0];
  const emptyEval = evaluateAttackStrategy(emptyVillage, {
    name: stage1.name,
    thLevel: stage1.recommendedTH,
    buildings: stage1.buildings,
  });
  assert.equal(emptyEval.readiness, 'unready');
  assert.equal(emptyEval.matchupScore, 0);
  assert.ok(emptyEval.recommendedTroops.length >= 3);

  // Initial TH2 army (8 Barbarian, 6 Archer, 2 Giant) vs Stage 1 (TH1, 0 Air Defense) -> favorable & Balloon top ground bypass
  const stage1Eval = evaluateAttackStrategy(base, {
    name: stage1.name,
    thLevel: stage1.recommendedTH,
    buildings: stage1.buildings,
  });
  assert.equal(stage1Eval.readiness, 'favorable');
  assert.ok(stage1Eval.matchupScore >= 72);
  const balloonRec1 = stage1Eval.recommendedTroops.find((r) => r.troopType === 'balloon')!;
  const wallBreakerRec1 = stage1Eval.recommendedTroops.find((r) => r.troopType === 'wall_breaker')!;
  assert.ok(balloonRec1.effectivenessScore > 85);
  assert.ok(wallBreakerRec1.effectivenessScore < 50);

  // Dense walled Stage 3 (wallBox >= 40 walls) -> Wall Breaker recommended heavily
  const stage3 = CAMPAIGN_STAGES[2];
  const stage3Eval = evaluateAttackStrategy(base, {
    name: stage3.name,
    thLevel: stage3.recommendedTH,
    buildings: stage3.buildings,
  });
  const wallBreakerRec3 = stage3Eval.recommendedTroops.find((r) => r.troopType === 'wall_breaker')!;
  assert.ok(wallBreakerRec3.effectivenessScore >= 85);
  assert.ok(stage3Eval.defenseSummary.wallCount >= 16);

  // TH2 initial army vs Stage 5 (TH5 with Mortar, Wizard Tower, Air Defense) -> risky matchup & warns about higher TH + missing tanks/spells if stripped
  const stage5 = CAMPAIGN_STAGES[4];
  const glassCannonArmy: VillageState = {
    ...base,
    army: {
      ...base.army,
      barbarian: 20,
      archer: 0,
      giant: 0,
      goblin: 10,
      wall_breaker: 0,
      balloon: 0,
    },
    spells: { ...base.spells, heal: 0, rage: 0 },
  };
  const stage5GlassEval = evaluateAttackStrategy(glassCannonArmy, {
    name: stage5.name,
    thLevel: stage5.recommendedTH,
    buildings: stage5.buildings,
  });
  assert.equal(stage5GlassEval.readiness, 'risky');
  assert.ok(stage5GlassEval.warnings.some((w) => w.includes('巨人') || w.includes('高于我方')));

  // Balanced Giant + Archer + Wall Breaker army improves matchup score significantly on Stage 3
  const balancedArmy: VillageState = {
    ...base,
    townHallLevel: 3,
    army: {
      ...base.army,
      barbarian: 4,
      archer: 10,
      giant: 3,
      goblin: 0,
      wall_breaker: 2,
      balloon: 0,
    },
    spells: { ...base.spells, heal: 1, rage: 1 },
  };
  const stage3BalancedEval = evaluateAttackStrategy(balancedArmy, {
    name: stage3.name,
    thLevel: stage3.recommendedTH,
    buildings: stage3.buildings,
  });
  assert.ok(stage3BalancedEval.matchupScore > stage3Eval.matchupScore);
});

test('Favorite Army Compositions save, persist, queue in one tap, enforce caps, and delete cleanly', () => {
  const base = createInitialVillage();

  // Reject blank name or empty army
  const blankNameRes = saveFavoriteArmyComposition(base, '   ');
  assert.equal(blankNameRes.ok, false);
  const emptyArmyRes = saveFavoriteArmyComposition(base, 'Empty', { army: {}, spells: {} });
  assert.equal(emptyArmyRes.ok, false);

  // Save 'Giant-Healer' preset cleanly
  const savedRes = saveFavoriteArmyComposition(
    { ...base, elixir: 5000 },
    'Giant-Healer',
    { army: { giant: 2, archer: 10, barbarian: 4 }, spells: { heal: 1 } },
    1_700_000_000_000
  );
  assert.equal(savedRes.ok, true);
  if (!savedRes.ok) return;

  assert.equal(savedRes.next.favoriteArmies?.length, 1);
  assert.equal(savedRes.favorite.name, 'Giant-Healer');

  // Persist through saveStorage
  const mem = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };
  assert.equal(saveVillageToStorage(savedRes.next, mockStorage), true);
  const reloaded = loadSavedVillage(savedRes.next.lastTickAt + 2000, mockStorage).village;
  assert.equal(reloaded.favoriteArmies?.length, 1);
  assert.equal(reloaded.favoriteArmies![0].name, 'Giant-Healer');

  // Clear current army/spells (simulating post-battle empty camp) and one-tap queue
  const postBattleEmpty: VillageState = {
    ...reloaded,
    elixir: 5000,
    army: {
      ...reloaded.army,
      barbarian: 0,
      archer: 0,
      giant: 0,
      goblin: 0,
      wall_breaker: 0,
      balloon: 0,
    },
    spells: { ...reloaded.spells, heal: 0, rage: 0 },
  };
  const queued = queueFavoriteArmyComposition(
    postBattleEmpty,
    reloaded.favoriteArmies![0].id
  );
  assert.equal(queued.ok, true);
  if (queued.ok) {
    assert.equal(queued.favorite.name, 'Giant-Healer');
    assert.equal(queued.next.army.giant, 2);
    assert.equal(queued.next.army.archer, 10);
    assert.equal(queued.next.army.barbarian, 4);
    assert.equal(queued.next.spells.heal, 1);
    assert.equal(queued.trainedTroopsCount, 16);
    assert.equal(queued.brewedSpellsCount, 1);
    assert.equal(getUsedTroopSpace(queued.next.army), 24);
  }

  // Replacing same name deduplicates cleanly, and max favorites cap holds at MAX_FAVORITE_ARMIES
  let multi = savedRes.next;
  for (let i = 0; i < MAX_FAVORITE_ARMIES + 3; i++) {
    const r = saveFavoriteArmyComposition(
      multi,
      `Preset-${i}`,
      { army: { barbarian: 5 }, spells: {} },
      1_700_000_001_000 + i
    );
    assert.equal(r.ok, true);
    if (r.ok) multi = r.next;
  }
  assert.equal(multi.favoriteArmies?.length, MAX_FAVORITE_ARMIES);

  // Delete favorite removes target entry
  const targetId = multi.favoriteArmies![0].id;
  const afterDelete = deleteFavoriteArmyComposition(multi, targetId);
  assert.equal(afterDelete.favoriteArmies?.length, MAX_FAVORITE_ARMIES - 1);
  assert.equal(afterDelete.favoriteArmies?.some((f) => f.id === targetId), false);
});

test('Village isometric thumbnail framing, layout stats, and clan chat sharing behave accurately', () => {
  const village = createInitialVillage();

  // Isometric 28x28 clearing diamond fits cleanly inside thumbnail framing with positive zoom
  const framing = computeVillageThumbnailFraming(800, 480);
  assert.equal(framing.width, 800);
  assert.equal(framing.height, 480);
  assert.ok(framing.camera.zoom > 0.3 && framing.camera.zoom < 1.0);
  assert.equal(framing.camera.x, 0);

  // Corner tiles must project inside the 800x480 thumbnail bounds
  const corners = [
    gridToWorld(0, 0),
    gridToWorld(GRID_SIZE, 0),
    gridToWorld(GRID_SIZE, GRID_SIZE),
    gridToWorld(0, GRID_SIZE),
  ];
  for (const w of corners) {
    const sx = (w.x - framing.camera.x) * framing.camera.zoom + framing.width / 2;
    const sy = (w.y - framing.camera.y) * framing.camera.zoom + framing.height / 2;
    assert.ok(sx >= 0 && sx <= framing.width, `corner sx=${sx} within [0, ${framing.width}]`);
    assert.ok(sy >= 0 && sy <= framing.height, `corner sy=${sy} within [0, ${framing.height}]`);
  }

  // Layout stats match initial village + reflect added walls/defenses
  const stats = computeVillageLayoutStats(village);
  assert.equal(stats.townHallLevel, village.townHallLevel);
  assert.equal(stats.totalBuildings, village.buildings.length);
  assert.ok(stats.defensesCount >= 2);
  assert.ok(stats.wallsCount >= 8);
  const summary = formatVillageLayoutSummary(stats);
  assert.ok(summary.includes(`大本营 Lv.${village.townHallLevel}`));
  assert.ok(buildVillageThumbnailFilename(village).endsWith('.png'));

  // Sharing layout thumbnail into clan chat attaches thumbnailDataUrl and triggers contextual feedback
  const fakeDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
  const blob = dataUrlToBlob(fakeDataUrl);
  assert.equal(blob.type, 'image/png');
  assert.equal(blob.size, 8);
  const shareEntry = createVillageLayoutShareEntry(
    village,
    fakeDataUrl,
    summary,
    '新摆的护本阵型，大家看看',
    1_700_000_005_000
  );
  assert.equal(shareEntry.isOwn, true);
  assert.equal(shareEntry.thumbnailDataUrl, fakeDataUrl);
  assert.equal(shareEntry.layoutSummary, summary);
  assert.equal(shareEntry.text, '新摆的护本阵型，大家看看');

  const reply = createSimulatedLayoutReply(village.clanName, village, 1_700_000_006_000);
  assert.equal(reply.kind, 'chat');
  assert.ok(reply.text.length > 10);
});

test('buildBattleDeploymentCards orders troops, reinforcements, and spells with accurate selection and depleted states', () => {
  const stage = CAMPAIGN_STAGES[0];
  const village = createInitialVillage();
  village.clanReinforcements = { balloon: 1 };
  const battle = createBattleState({
    targetName: stage.name,
    targetTH: stage.recommendedTH,
    isCampaign: true,
    campaignStageId: stage.id,
    rewardGold: stage.rewardGold,
    rewardElixir: stage.rewardElixir,
    layout: stage.buildings,
    playerVillage: village,
  });

  // Deplete archers after deploying one so the slot remains visible as depleted
  battle.availableTroops.archer = 0;
  battle.troopsDeployed.archer = 1;
  battle.selectedCard = { kind: 'spell', type: 'heal' };

  const cards = buildBattleDeploymentCards(battle);
  assert.deepEqual(
    cards.map(
      (c) =>
        `${c.card.kind}:${c.card.kind === 'hero' ? c.card.heroType : c.card.kind === 'flare' ? 'flare' : c.card.type}:${c.keyLabel}`
    ),
    [
      'troop:barbarian:1',
      'troop:archer:2',
      'troop:giant:3',
      'reinforcement:balloon:4',
      'spell:heal:5',
      'spell:rage:6',
    ]
  );

  const archerCard = cards.find((c) => c.card.kind === 'troop' && c.card.type === 'archer')!;
  assert.equal(archerCard.depleted, true);
  assert.equal(archerCard.count, 0);
  assert.equal(archerCard.isSelected, false);

  const reinforcementCard = cards.find((c) => c.card.kind === 'reinforcement')!;
  assert.equal(reinforcementCard.isReinforcement, true);
  assert.equal(reinforcementCard.count, 1);

  const healCard = cards.find((c) => c.card.kind === 'spell' && c.card.type === 'heal')!;
  assert.equal(healCard.isSelected, true);
  assert.equal(healCard.depleted, false);
});

test('Troop level display, upgrade eligibility, stat scaling, and battle/replay propagation work accurately', () => {
  const village = createInitialVillage();

  // Starter village has TH Lv.2, Barracks Lv.2, Elixir 1800 -> Barbarian can upgrade Lv.1 -> Lv.2
  assert.equal(getTroopLevel(village, 'barbarian'), 1);
  const barbInfo = getTroopUpgradeInfo(village, 'barbarian');
  assert.equal(barbInfo.unlocked, true);
  assert.equal(barbInfo.canUpgrade, true);
  assert.equal(barbInfo.currentStats.hp, TROOP_CATALOG.barbarian.hp);
  assert.equal(barbInfo.currentStats.dps, TROOP_CATALOG.barbarian.dps);

  // Locked troop (wall_breaker requires Barracks Lv.3) cannot upgrade
  const wbInfo = getTroopUpgradeInfo(village, 'wall_breaker');
  assert.equal(wbInfo.unlocked, false);
  assert.equal(wbInfo.canUpgrade, false);
  const lockedUpgrade = upgradeTroop(village, 'wall_breaker');
  assert.equal(lockedUpgrade.ok, false);

  // Giant (2300 elixir cost vs 1800 starting elixir) reports insufficient elixir
  const giantInfo = getTroopUpgradeInfo(village, 'giant');
  assert.equal(giantInfo.unlocked, true);
  assert.equal(giantInfo.canUpgrade, false);
  assert.equal(giantInfo.meetsElixir, false);

  // Upgrade Barbarian Lv.1 -> Lv.2
  const upgRes = upgradeTroop(village, 'barbarian');
  assert.equal(upgRes.ok, true);
  if (!upgRes.ok) return;
  assert.equal(upgRes.previousLevel, 1);
  assert.equal(upgRes.newLevel, 2);
  assert.equal(getTroopLevel(upgRes.next, 'barbarian'), 2);
  assert.equal(upgRes.next.elixir, village.elixir - barbInfo.elixirCost);
  assert.ok(upgRes.hpGain > 0);
  assert.ok(upgRes.dpsGain > 0);

  const lv2Stats = getTroopLevelStats('barbarian', 2);
  assert.equal(lv2Stats.hp, Math.round(TROOP_CATALOG.barbarian.hp * 1.2));
  assert.equal(lv2Stats.dps, Math.round(TROOP_CATALOG.barbarian.dps * 1.2));

  // Cannot upgrade Barbarian to Lv.3 while TH & Barracks are Lv.2
  const lv3Block = getTroopUpgradeInfo(upgRes.next, 'barbarian');
  assert.equal(lv3Block.canUpgrade, false);
  assert.equal(lv3Block.meetsTownHall, false);

  // Max level cap (15) prevents further upgrade
  const maxedVillage = {
    ...upgRes.next,
    townHallLevel: 15,
    elixir: 999999,
    troopLevels: { ...upgRes.next.troopLevels, barbarian: MAX_TROOP_LEVEL },
  };
  const maxInfo = getTroopUpgradeInfo(maxedVillage, 'barbarian');
  assert.equal(maxInfo.isMaxLevel, true);
  assert.equal(maxInfo.canUpgrade, false);
  assert.equal(upgradeTroop(maxedVillage, 'barbarian').ok, false);

  // Troop upgrades follow Town Hall level continuously (unlocked to Lv.6 at TH6)
  const th6Village = {
    ...upgRes.next,
    townHallLevel: 6,
    elixir: 99999,
    troopLevels: { ...upgRes.next.troopLevels, barbarian: 5 },
    buildings: [
      ...upgRes.next.buildings,
      { id: 'b_barracks_6', type: 'barracks' as const, gx: 2, gy: 2, x: 2, y: 2, level: 6 },
    ],
  };
  const th6Info = getTroopUpgradeInfo(th6Village, 'barbarian');
  assert.equal(th6Info.isMaxLevel, false);
  assert.equal(th6Info.nextLevel, 6);
  assert.equal(th6Info.meetsTownHall, true);
  assert.equal(th6Info.canUpgrade, true);

  // Recommended research identifies the best troop to upgrade based on TH and army usage
  const recTroop = getRecommendedTroopUpgrade(village);
  assert.ok(recTroop !== null);

  // Battle spawns upgraded Barbarian with Lv.2 HP & saves initialTroopLevels in replay
  const stage = CAMPAIGN_STAGES[0];
  const battle = createBattleState({
    targetName: stage.name,
    targetTH: stage.recommendedTH,
    isCampaign: true,
    campaignStageId: stage.id,
    rewardGold: stage.rewardGold,
    rewardElixir: stage.rewardElixir,
    layout: stage.buildings,
    playerVillage: upgRes.next,
  });
  battle.selectedCard = { kind: 'troop', type: 'barbarian' };
  const dep = deployCardAt(battle, 2, 2);
  assert.equal(dep.deployed, true);
  assert.equal(battle.troops[0].level, 2);
  assert.equal(battle.troops[0].maxHp, lv2Stats.hp);

  const replay = buildReplayFromBattle(battle, 1_700_000_010_000);
  assert.equal(replay.initialTroopLevels?.barbarian, 2);
  const playback = createReplayPlayback(replay, 1);
  assert.equal(playback.battle.troopLevels.barbarian, 2);

  // Detailed combat info reports damage type, splash radius, and target preference accurately
  const barbDetails = getTroopCombatDetails('barbarian', 2);
  assert.equal(barbDetails.damageType, '单体近战');
  assert.equal(barbDetails.damageRadius, '单体（无溅射）');
  assert.equal(barbDetails.targetPreference, '任意目标');
  assert.equal(barbDetails.damagePerHit, lv2Stats.damagePerHit);

  const archerDetails = getTroopCombatDetails('archer', 1);
  assert.equal(archerDetails.damageType, '单体远程');

  const giantDetails = getTroopCombatDetails('giant', 1);
  assert.equal(giantDetails.targetPreference, '防御建筑');

  const balloonDetails = getTroopCombatDetails('balloon', 1);
  assert.equal(balloonDetails.damageType, '范围溅射');
  assert.equal(balloonDetails.damageRadius, '1.3 格溅射');
  assert.equal(balloonDetails.unitDomain, '空中单位');
});

test('resetVillageCamera resets panned and zoomed coordinates to (0, 0) with initial zoom and re-centers Town Hall', () => {
  const cam = createDefaultVillageCamera();
  assert.deepEqual(cam, INITIAL_VILLAGE_CAMERA);
  assert.equal(cam.x, 0);
  assert.equal(cam.y, 0);
  assert.equal(cam.zoom, 1.05);

  // Simulate player panning far away and zooming out
  cam.x = 340;
  cam.y = -210;
  cam.zoom = 0.6;

  // Town Hall center at grid (14, 14) should be off-center while panned
  const thCenterWorld = gridToWorld(14, 14);
  const offCenterScreen = worldToScreen(thCenterWorld.x, thCenterWorld.y, 1440, 900, cam);
  assert.notEqual(Math.round(offCenterScreen.x), 720);
  assert.notEqual(Math.round(offCenterScreen.y), 450);

  // Resetting camera restores (0, 0) and initial zoom 1.05
  const resetResult = resetVillageCamera(cam);
  assert.equal(resetResult, cam);
  assert.equal(cam.x, 0);
  assert.equal(cam.y, 0);
  assert.equal(cam.zoom, 1.05);

  // Town Hall center projects directly to viewport center (720, 450)
  const centeredScreen = worldToScreen(thCenterWorld.x, thCenterWorld.y, 1440, 900, cam);
  assert.equal(centeredScreen.x, 720);
  assert.equal(centeredScreen.y, 450);
});

test('isResourceNearCapacity and storage capacity threshold trigger warnings at >=80% and clear below 80%', () => {
  assert.equal(RESOURCE_STORAGE_WARNING_THRESHOLD, 0.8);

  // Exact threshold boundary tests
  assert.equal(isResourceNearCapacity(3199, 4000), false);
  assert.equal(isResourceNearCapacity(3200, 4000), true);
  assert.equal(isResourceNearCapacity(3201, 4000), true);
  assert.equal(isResourceNearCapacity(4000, 4000), true);
  assert.equal(isResourceNearCapacity(0, 4000), false);
  assert.equal(isResourceNearCapacity(500, 0), false);

  // Initial village starts at 1800/4000 (45%), so near-capacity warning is false
  const village = createInitialVillage();
  const caps = getResourceCaps(village);
  assert.equal(caps.maxGold, 4000);
  assert.equal(caps.maxElixir, 4000);
  assert.equal(isResourceNearCapacity(village.gold, caps.maxGold), false);
  assert.equal(isResourceNearCapacity(village.elixir, caps.maxElixir), false);

  // When gold reaches or exceeds 80%, warning activates
  const goldWarnVillage = { ...village, gold: 3200 };
  assert.equal(isResourceNearCapacity(goldWarnVillage.gold, caps.maxGold), true);

  // When elixir reaches or exceeds 80%, warning activates
  const elixirWarnVillage = { ...village, elixir: 3500 };
  assert.equal(isResourceNearCapacity(elixirWarnVillage.elixir, caps.maxElixir), true);
});

test('Night Raid mode: stages configuration, village defense power calculation, and stage unlocking', () => {
  assert.equal(NIGHT_RAID_STAGES.length, 5);
  assert.equal(NIGHT_RAID_STAGES[0].name, '迷雾斥候');
  assert.equal(NIGHT_RAID_STAGES[0].waves.length, 3);
  assert.equal(NIGHT_RAID_STAGES[4].name, '哥布林军团之怒');
  assert.equal(NIGHT_RAID_STAGES[4].waves.length, 8);

  const village = createInitialVillage();
  const power = calculateVillageDefensePower(village);
  assert.ok(power > 300, `Initial village defense power should be > 300, got ${power}`);
});

test('Night Raid mode: battle initialization clones village defenses and sets up pending wave spawns', () => {
  const village = createInitialVillage();
  const battle = createNightRaidBattle(village, 1);

  assert.equal(battle.isNightRaid, true);
  assert.ok(battle.nightRaidConfig);
  assert.equal(battle.nightRaidConfig.stageId, 1);
  assert.equal(battle.nightRaidConfig.currentWave, 1);
  assert.equal(battle.nightRaidConfig.totalWaves, 3);
  assert.equal(battle.nightRaidConfig.waveState, 'countdown');
  assert.ok(battle.nightRaidConfig.pendingSpawns.length > 0);

  // Village defenses and walls should exist in battle.buildings
  const cannons = battle.buildings.filter((b) => b.type === 'cannon');
  const th = battle.buildings.find((b) => b.type === 'town_hall');
  assert.ok(cannons.length >= 1);
  assert.ok(th);
  assert.equal(th.destroyed, false);
});

test('Night Raid mode: wave countdown transitions to spawning and spawns invader troops', () => {
  const village = createInitialVillage();
  const pools = createVFXPools();
  const battle = createNightRaidBattle(village, 1);

  // Step through 3.5s countdown
  for (let i = 0; i < 70; i++) {
    stepNightRaid(battle, 0.05, pools);
  }

  assert.equal(battle.nightRaidConfig?.waveState, 'spawning');

  // Step through pending spawn delays (0.5s - 2.0s)
  for (let i = 0; i < 60; i++) {
    stepNightRaid(battle, 0.05, pools);
  }

  assert.ok(battle.troops.length > 0, 'Invader troops should have spawned into battle.troops');
  assert.equal(battle.troops[0].dead, false);
});

test('Night Raid mode: tactical skills (lightning, overdrive, repair, militia) function properly', () => {
  const village = createInitialVillage();
  const pools = createVFXPools();
  const battle = createNightRaidBattle(village, 1);

  // Force spawn an invader
  battle.troops.push({
    id: 'test_invader',
    type: 'goblin',
    x: 10,
    y: 10,
    hp: 80,
    maxHp: 80,
    isAir: false,
    targetId: null,
    attackCooldown: 0,
    walkPhase: 0,
    facingX: 0,
    facingY: 0,
    hitFlashTimer: 0,
    attackAnimTimer: 0,
    koTimer: 0,
    dead: false,
    rageTimer: 0,
    healTimer: 0,
  });

  // 1. Lightning strike
  const cast = castTacticalLightning(battle, 10, 10, pools);
  assert.equal(cast, true);
  assert.equal(battle.troops[0].dead, true);
  assert.ok((battle.nightRaidConfig?.skillLightningCooldown ?? 0) > 0);

  // Calling again while on cooldown returns false
  const castAgain = castTacticalLightning(battle, 10, 10, pools);
  assert.equal(castAgain, false);

  // 2. Tower overdrive
  const overdrive = activateTowerOverdrive(battle, pools);
  assert.equal(overdrive, true);
  assert.ok((battle.nightRaidConfig?.overdriveActiveTimer ?? 0) > 0);
  assert.ok((battle.nightRaidConfig?.skillOverdriveCooldown ?? 0) > 0);

  // 3. Emergency repair
  const th = battle.buildings.find((b) => b.type === 'town_hall')!;
  th.hp = 200; // damage it
  const repair = activateEmergencyRepair(battle, pools);
  assert.equal(repair, true);
  assert.ok(th.hp > 200);
  assert.ok((battle.nightRaidConfig?.skillRepairCooldown ?? 0) > 0);

  // 4. Summon militia
  const prevCount = battle.troops.length;
  const militia = summonMilitiaGuards(battle, pools);
  assert.equal(militia, true);
  assert.ok(battle.troops.length > prevCount, 'Militia troops should be added');
  assert.ok((battle.nightRaidConfig?.skillMilitiaCooldown ?? 0) > 0);
});

test('Night Raid mode: finalization and village reward persistence', () => {
  const village = createInitialVillage();
  const battle = createNightRaidBattle(village, 1);

  // Finalize as victory with full TH HP (3 stars)
  const res = finalizeNightRaidBattle(battle, true);
  assert.equal(res.victory, true);
  assert.equal(res.stars, 3);
  assert.ok(res.lootGold > 0);
  assert.ok(res.lootElixir > 0);

  // Apply to village
  const updated = applyNightRaidResultToVillage(village, 1, 3, 40, res.lootGold, res.lootElixir);
  assert.ok(updated.clearedNightRaidStages?.includes(1));
  assert.equal(updated.nightRaidStars?.[1], 3);
  assert.equal(updated.gems, village.gems + 40);
  assert.equal(updated.gold, village.gold + res.lootGold);
  assert.equal(updated.elixir, village.elixir + res.lootElixir);
});

test('Night Raid mode: wave progress calculation and stage progression state', () => {
  const village = createInitialVillage();
  const battle = createNightRaidBattle(village, 2); // 4 waves stage

  assert.equal(battle.nightRaidConfig?.totalWaves, 4);
  assert.equal(battle.nightRaidConfig?.currentWave, 1);
  assert.equal(battle.timeRemainingSec, 180);

  const mins = Math.floor(battle.timeRemainingSec / 60);
  const secs = battle.timeRemainingSec % 60;
  const formatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  assert.equal(formatted, '03:00');
});

test('Night Raid mode: wave generator, elite goblins (every 5 waves), and dynamic cadence scaling', () => {
  // 1. Verify isEliteWave identification
  assert.equal(isEliteWave(1), false);
  assert.equal(isEliteWave(2), false);
  assert.equal(isEliteWave(4), false);
  assert.equal(isEliteWave(5), true, 'Wave 5 must be recognized as elite wave');
  assert.equal(isEliteWave(8), true, 'Wave 8 boss wave recognized as elite wave');
  assert.equal(isEliteWave(10), true, 'Wave 10 must be recognized as elite wave');
  assert.equal(isEliteWave(15), true, 'Wave 15 must be recognized as elite wave');

  // 2. Verify calculateWaveCadence dynamic scaling
  const cadenceEarly = calculateWaveCadence(1, false);
  const cadenceHigh = calculateWaveCadence(8, false);
  const cadenceElite5 = calculateWaveCadence(5, true);

  // Stagger intervals should compress as wave number increases
  assert.ok(cadenceHigh.staggerSec < cadenceEarly.staggerSec, 'High waves should deploy with faster stagger');
  assert.ok(cadenceElite5.staggerSec < cadenceEarly.staggerSec, 'Elite waves should deploy with faster stagger');
  assert.ok(cadenceElite5.berserkerStaggerSec < cadenceElite5.staggerSec, 'Berserkers stagger even faster than base');
  assert.ok(cadenceElite5.grenadierStaggerSec > cadenceElite5.berserkerStaggerSec, 'Grenadiers hold back relative to berserkers');

  // Preparation countdown narrows under high pressure
  assert.ok(cadenceHigh.wavePreparationSec < cadenceEarly.wavePreparationSec, 'Preparation countdown should tighten in high waves');

  // 3. Test generateNightRaidWave procedural wave generation
  const nonEliteWave = generateNightRaidWave(1, 3, 2);
  assert.equal(nonEliteWave.waveNumber, 3);
  assert.equal(nonEliteWave.groups.some((g) => g.eliteKind === 'grenadier' || g.eliteKind === 'berserker'), false);

  const eliteWave5 = generateNightRaidWave(1, 5, 3);
  assert.equal(eliteWave5.waveNumber, 5);
  assert.ok(eliteWave5.title.includes('精英哥布林'), 'Wave 5 title must indicate elite goblin rush');
  const berserkerGroup = eliteWave5.groups.find((g) => g.eliteKind === 'berserker');
  const grenadierGroup = eliteWave5.groups.find((g) => g.eliteKind === 'grenadier');
  assert.ok(berserkerGroup, 'Wave 5 must include berserker goblins');
  assert.ok(grenadierGroup, 'Wave 5 must include grenadier goblins');
  assert.ok(berserkerGroup!.count >= 6);
  assert.ok(grenadierGroup!.count >= 3);

  // 4. Test buildPendingSpawnsForWave with dynamic stagger
  const spawns = buildPendingSpawnsForWave(eliteWave5);
  assert.ok(spawns.length > 0);
  const berserkerSpawns = spawns.filter((s) => s.eliteKind === 'berserker');
  const grenadierSpawns = spawns.filter((s) => s.eliteKind === 'grenadier');
  assert.ok(berserkerSpawns.length > 0);
  assert.ok(grenadierSpawns.length > 0);

  // Spawns within same berserker group are staggered dynamically
  if (berserkerSpawns.length >= 2) {
    const diff = berserkerSpawns[1].spawnDelaySec - berserkerSpawns[0].spawnDelaySec;
    assert.ok(diff > 0 && diff < 0.15, `Berserker stagger (${diff}) should be rapid`);
  }
});

test('Night Raid mode: Elite goblin units combat behavior (grenadier bomb splash & berserker rage rush)', () => {
  const village = createInitialVillage();
  const battle = createNightRaidBattle(village, 3);
  const pools = createVFXPools();

  // Create an elite grenadier and berserker pending spawn directly to test spawn and combat
  const pendingGrenadier: NightRaidPendingSpawn = {
    type: 'goblin',
    level: 2,
    gx: 12,
    gy: 12,
    spawnDelaySec: 0,
    eliteKind: 'grenadier',
  };
  const pendingBerserker: NightRaidPendingSpawn = {
    type: 'goblin',
    level: 2,
    gx: 14,
    gy: 14,
    spawnDelaySec: 0,
    eliteKind: 'berserker',
  };

  battle.nightRaidConfig!.pendingSpawns = [pendingGrenadier, pendingBerserker];
  battle.nightRaidConfig!.waveState = 'spawning';

  // Step state machine to spawn
  stepNightRaid(battle, 0.1, pools);

  assert.equal(battle.troops.length, 2);
  const grenadier = battle.troops.find((t) => t.eliteKind === 'grenadier')!;
  const berserker = battle.troops.find((t) => t.eliteKind === 'berserker')!;

  assert.ok(grenadier, 'Grenadier should spawn');
  assert.ok(berserker, 'Berserker should spawn');

  // Verify stat modifications
  const normalStats = getTroopLevelStats('goblin', 2);
  assert.ok(grenadier.maxHp > normalStats.hp * 2.0, 'Grenadier should have boosted HP');
  assert.ok(berserker.maxHp > normalStats.hp * 1.8, 'Berserker should have boosted HP');
  assert.ok(berserker.rageTimer > 100, 'Berserker should have permanent rage');

  // Berserker retains rage over time in stepNightRaid
  stepNightRaid(battle, 0.2, pools);
  assert.ok(berserker.rageTimer > 50, 'Berserker rage should not expire');
});

test('Town Hall upgrades beyond level 5 continuously with scaled storage caps and procedural stats', () => {
  // Test catalog levels up to 15
  const th6Stats = getBuildingLevelStats('town_hall', 6);
  assert.ok(th6Stats);
  assert.equal(th6Stats.level, 6);
  assert.equal(th6Stats.thRequired, 5);
  assert.ok(th6Stats.hp > 2200);
  assert.ok(th6Stats.cost > 12000);
  assert.ok(th6Stats.storageCapacity! >= 10000);

  const th15Stats = getBuildingLevelStats('town_hall', 15);
  assert.ok(th15Stats);
  assert.equal(th15Stats.level, 15);
  assert.equal(th15Stats.thRequired, 14);

  // Test procedural extrapolation beyond catalog level 15 (e.g. level 16, 20)
  const th16Stats = getBuildingLevelStats('town_hall', 16);
  assert.ok(th16Stats);
  assert.equal(th16Stats.level, 16);
  assert.equal(th16Stats.thRequired, 15); // Upgrading to 16 only requires TH 15!
  assert.ok(th16Stats.hp > th15Stats.hp);
  assert.ok(th16Stats.cost > th15Stats.cost);
  assert.ok(th16Stats.storageCapacity! > th15Stats.storageCapacity!);

  // Test getMaxBuildingCount scaling for higher TH levels
  assert.equal(getMaxBuildingCount('town_hall', 8), 1);
  assert.equal(getMaxBuildingCount('town_hall', 20), 1);
  assert.ok(getMaxBuildingCount('wall', 6) >= 125);
  assert.ok(getMaxBuildingCount('wall', 10) >= 225);
  assert.ok(getMaxBuildingCount('wall', 18) > 350);
  assert.ok(getMaxBuildingCount('gold_storage', 8) >= 4);

  // Test village logic: Town Hall 5 upgrading to Town Hall 6
  const base = createInitialVillage();
  const thBuilding = base.buildings.find((b) => b.type === 'town_hall')!;
  const th5Village: VillageState = {
    ...base,
    townHallLevel: 5,
    gold: 50000,
    elixir: 50000,
    buildersTotal: 2,
    buildings: base.buildings.map((b) =>
      b.id === thBuilding.id ? { ...b, level: 5 } : b
    ),
  };

  const upgradeRes = startUpgradeBuilding(th5Village, thBuilding.id, 1000);
  assert.equal(upgradeRes.ok, true);
  if (upgradeRes.ok) {
    const updatedTH = upgradeRes.next.buildings.find((b) => b.id === thBuilding.id)!;
    assert.equal(updatedTH.upgradingToLevel, 6);
    assert.equal(upgradeRes.next.gold, 50000 - th6Stats.cost);

    // Complete upgrade
    const finishRes = tickVillage(upgradeRes.next, 1000 + (th6Stats.buildTimeSec + 1) * 1000);
    assert.equal(finishRes.next.townHallLevel, 6);
    const finishedTH = finishRes.next.buildings.find((b) => b.id === thBuilding.id)!;
    assert.equal(finishedTH.level, 6);
    assert.equal(finishedTH.upgradingToLevel, undefined);
  }
});

test('Army Composition Presets: save current troop ratio, smart top-up fill into queue, and overwrite updates', () => {
  const base = createInitialVillage();
  const villageWithArmy: VillageState = {
    ...base,
    elixir: 10000,
    army: {
      ...base.army,
      barbarian: 8,
      archer: 6,
      giant: 2,
      goblin: 0,
      wall_breaker: 0,
      balloon: 0,
    },
    spells: {
      ...base.spells,
      heal: 1,
      rage: 0,
    },
  };

  // 1. Save current army composition as preset
  const saveRes = saveFavoriteArmyComposition(
    villageWithArmy,
    '战术先锋队',
    undefined,
    1_700_000_000_000
  );
  assert.equal(saveRes.ok, true);
  if (!saveRes.ok) return;

  const presetId = saveRes.favorite.id;
  assert.equal(saveRes.favorite.name, '战术先锋队');
  assert.equal(saveRes.favorite.army?.barbarian, 8);
  assert.equal(saveRes.favorite.army?.giant, 2);
  assert.equal(saveRes.favorite.spells?.heal, 1);

  // 2. Simulate combat loss: only 4 barbarians and 0 giants returned
  const postCombatVillage: VillageState = {
    ...saveRes.next,
    elixir: 10000,
    army: {
      ...saveRes.next.army,
      barbarian: 4,
      archer: 0,
      giant: 0,
      goblin: 0,
      wall_breaker: 0,
      balloon: 0,
    },
    spells: { ...saveRes.next.spells, heal: 0, rage: 0 },
  };

  // 3. One-tap smart fill to top up missing units
  const topUpRes = queueFavoriteArmyComposition(postCombatVillage, presetId, 'top_up');
  assert.equal(topUpRes.ok, true);
  if (topUpRes.ok) {
    // Should top up 4 barbarians (to reach 8), 6 archers, 2 giants, 1 heal spell
    assert.equal(topUpRes.next.army.barbarian, 8);
    assert.equal(topUpRes.next.army.archer, 6);
    assert.equal(topUpRes.next.army.giant, 2);
    assert.equal(topUpRes.next.spells.heal, 1);
    assert.equal(topUpRes.trainedTroopsCount, 12); // 4 barbs + 6 archers + 2 giants
    assert.equal(topUpRes.brewedSpellsCount, 1);
  }

  // 4. Calling top-up again when army already satisfies the preset gives clean refusal
  const alreadyFullRes = queueFavoriteArmyComposition(topUpRes.ok ? topUpRes.next : postCombatVillage, presetId, 'top_up');
  assert.equal(alreadyFullRes.ok, false);
  if (!alreadyFullRes.ok) {
    assert.ok(alreadyFullRes.reason.includes('达到该预设配比'));
  }

  // 5. Overwrite/update existing preset with a new ratio
  const modifiedArmy: VillageState = {
    ...villageWithArmy,
    favoriteArmies: saveRes.next.favoriteArmies,
    army: { ...villageWithArmy.army, barbarian: 15, archer: 15, giant: 0, goblin: 0, wall_breaker: 0, balloon: 0 },
    spells: { ...villageWithArmy.spells, heal: 0, rage: 0 },
  };
  const overwriteRes = saveFavoriteArmyComposition(
    modifiedArmy,
    '战术先锋队',
    undefined,
    1_700_000_002_000
  );
  assert.equal(overwriteRes.ok, true);
  if (overwriteRes.ok) {
    assert.equal(overwriteRes.next.favoriteArmies?.length, 1);
    const updated = overwriteRes.next.favoriteArmies![0];
    assert.equal(updated.army?.barbarian, 15);
    assert.equal(updated.army?.archer, 15);
    assert.equal(updated.army?.giant, undefined);
  }
});

test('Night Raid mode: stepBattle loop does not prematurely end wave 1 on zero deployment reserves, and advances to wave 2 upon clearing invaders', () => {
  const village = createInitialVillage();
  const battle = createNightRaidBattle(village, 1);

  // During the first 1.0 second (well past the 0.55s endBeatTimer threshold), battle must NOT end
  for (let i = 0; i < 20; i++) {
    stepNightRaid(battle, 0.05);
    stepBattle(battle, 0.05);
  }
  assert.equal(battle.phase, 'fighting', 'Battle must remain in fighting phase during wave 1 countdown');
  assert.equal(battle.nightRaidConfig?.currentWave, 1);

  // Step through remaining countdown into spawning and fighting
  while (battle.nightRaidConfig?.waveState !== 'fighting') {
    stepNightRaid(battle, 0.05);
    stepBattle(battle, 0.05);
  }
  assert.ok(battle.troops.length > 0, 'Wave 1 invaders should have spawned');

  // Defeat all wave 1 invaders
  for (const tr of battle.troops) {
    tr.hp = 0;
    tr.dead = true;
  }

  // Step through wave clearing logic
  stepNightRaid(battle, 0.05);
  stepBattle(battle, 0.05);

  assert.equal(battle.phase, 'fighting', 'Battle should still be ongoing');
  assert.equal(battle.nightRaidConfig?.currentWave, 2, 'Should have progressed to wave 2');
  assert.equal(battle.nightRaidConfig?.waveState, 'countdown', 'Wave 2 should be in countdown');
});

test('Night Raid dynamic pathfinding: wave 1 scouts prioritize outer perimeter resources while high waves prioritize defenses and avoid traps', () => {
  // 1. Pathfinding weights inspection
  const w1Weights = getWavePathfindingWeights(1, 'goblin');
  assert.ok(w1Weights.resourceWeight < w1Weights.defenseWeight, 'Wave 1 scouts should prefer resources over defenses');
  assert.ok(w1Weights.townHallWeight >= 2.5, 'Wave 1 scouts should penalize Town Hall to prevent suicide rushes');
  assert.ok(w1Weights.trapAvoidanceWeight <= 0.1, 'Wave 1 scouts have minimal trap avoidance');

  const w5Weights = getWavePathfindingWeights(5, 'goblin');
  assert.ok(w5Weights.defenseWeight < w5Weights.resourceWeight, 'Wave 5 should heavily prioritize defenses');
  assert.ok(w5Weights.trapAvoidanceWeight >= 0.8, 'Wave 5 should actively avoid defensive trap kill-zones');

  // Elite grenadier and berserker specialization
  const grenadierWeights = getWavePathfindingWeights(5, 'goblin', 'grenadier');
  assert.ok(grenadierWeights.trapAvoidanceWeight >= 1.0, 'Grenadiers should maintain high caution and distance');
  const berserkerWeights = getWavePathfindingWeights(5, 'goblin', 'berserker');
  assert.ok(berserkerWeights.defenseWeight <= 0.25, 'Berserkers should blitz rush defenses');

  // 2. Trap hazard score calculation
  const village = createInitialVillage();
  const battle = createNightRaidBattle(village, 1);
  // Add a mortar and a wizard tower to test hazard scoring
  battle.buildings.push({
    id: 'test_mortar',
    type: 'mortar',
    level: 2,
    gx: 14,
    gy: 14,
    size: 3,
    hp: 400,
    maxHp: 400,
    destroyed: false,
    lootGold: 0,
    lootElixir: 0,
    attackCooldown: 1.0,
    turretAngle: 0,
    hitFlashTimer: 0,
    fireRecoilTimer: 0,
    windupTimer: 0,
  });

  const hazardInMortarZone = calculateTrapHazardScore(14 + 6, 14, battle.buildings);
  const hazardOutside = calculateTrapHazardScore(0, 0, battle.buildings);
  assert.ok(hazardInMortarZone > hazardOutside, 'Hazard inside mortar range should be higher than outside');

  // 3. Target selection: Wave 1 goblin picks outer resource collector
  const w1Goblin: BattleTroop = {
    id: 'test_g1',
    type: 'goblin',
    x: 0,
    y: 12,
    hp: 30,
    maxHp: 30,
    isAir: false,
    targetId: null,
    attackCooldown: 0,
    walkPhase: 0,
    facingX: 0,
    facingY: 0,
    hitFlashTimer: 0,
    attackAnimTimer: 0,
    koTimer: 0,
    dead: false,
    rageTimer: 0,
    healTimer: 0,
    level: 1,
    waveNumber: 1,
  };
  const targetW1 = selectNightRaidInvaderTarget(w1Goblin, battle);
  assert.ok(targetW1);
  assert.notEqual(targetW1?.type, 'town_hall', 'Wave 1 goblin should not target Town Hall when outer resources exist');

  // High wave goblin (Wave 5) targeting near defenses
  const w5Goblin: BattleTroop = {
    ...w1Goblin,
    id: 'test_g5',
    x: 9,
    y: 7,
    waveNumber: 5,
  };
  const targetW5 = selectNightRaidInvaderTarget(w5Goblin, battle);
  assert.ok(targetW5);
});

test('Night Raid battle loop: accurate per-wave kill tracking and zero premature wave clears during active deployment', () => {
  const village = createInitialVillage();
  const battle = createNightRaidBattle(village, 1);
  const cfg = battle.nightRaidConfig!;

  // Fast-forward countdown into spawning
  while (cfg.waveState === 'countdown') {
    stepNightRaid(battle, 0.1);
  }
  assert.equal(cfg.waveState, 'spawning');

  // While spawning, kill count should only reflect actual dead troops, not unspawned troops
  assert.equal(cfg.invadersKilledThisWave, 0, 'No troops should be counted as killed before any are dead');

  // Let 1 troop spawn
  while (battle.troops.length === 0) {
    stepNightRaid(battle, 0.05);
  }
  assert.equal(cfg.invadersKilledThisWave, 0);

  // Kill that 1 troop while others are still pending
  battle.troops[0].hp = 0;
  battle.troops[0].dead = true;
  stepNightRaid(battle, 0.02);

  // Wave should NOT clear because pendingSpawns are still waiting!
  assert.notEqual(cfg.waveState, 'cleared');
  assert.equal(cfg.currentWave, 1, 'Should not advance wave until all troops are spawned and dead');
  assert.equal(cfg.invadersKilledThisWave, 1, 'Exactly 1 killed should be recorded');
});

test('Barbarian King Hero Altar: TH4 unlock, 3x3 placement, hero stats scaling, and guard/sleep toggle', () => {
  // 1. TH1-TH3 cannot build Barbarian King Altar; TH4+ unlocks 1 altar
  assert.equal(getMaxBuildingCount('barbarian_king_altar', 3), 0);
  assert.equal(getMaxBuildingCount('barbarian_king_altar', 4), 1);

  // 2. Hero stats scale with level, and Iron Fist ability upgrades every 5 levels
  const lv1 = getHeroKingStats(1);
  const lv5 = getHeroKingStats(5);
  const lv6 = getHeroKingStats(6);
  assert.equal(lv1.abilityLevel, 1);
  assert.equal(lv1.abilitySummonCount, 4);
  assert.ok(lv5.hp > lv1.hp && lv5.dps > lv1.dps);
  assert.equal(lv6.abilityLevel, 2);
  assert.equal(lv6.abilitySummonCount, 6);
  assert.ok(lv6.abilityDamageBoost > lv1.abilityDamageBoost);

  // 3. Place altar at TH4 village & verify status + sleep toggle
  const base = createInitialVillage();
  const th4Village: VillageState = {
    ...base,
    townHallLevel: 4,
    elixir: 20000,
    buildings: base.buildings.map((b) => (b.type === 'town_hall' ? { ...b, level: 4 } : b)),
  };

  // Placing before TH4 fails
  const th1Place = startPlaceNewBuilding({ ...base, elixir: 20000 }, 'barbarian_king_altar', 1, 1, 1000);
  assert.equal(th1Place.ok, false);

  const placeRes = startPlaceNewBuilding(th4Village, 'barbarian_king_altar', 1, 1, 1000);
  assert.equal(placeRes.ok, true);
  if (!placeRes.ok) return;

  // Finish building construction
  const buildTimeSec = BUILDING_CATALOG.barbarian_king_altar.levels[0].buildTimeSec;
  const builtRes = tickVillage(placeRes.next, 1000 + (buildTimeSec + 1) * 1000);
  const status = getHeroKingVillageStatus(builtRes.next, 1000 + (buildTimeSec + 1) * 1000);
  assert.equal(status.hasAltar, true);
  assert.equal(status.level, 1);
  assert.equal(status.canDeploy, true);
  assert.equal(status.isSleeping, false);

  const sleepingVillage = toggleHeroKingSleep(builtRes.next);
  const sleepingStatus = getHeroKingVillageStatus(sleepingVillage);
  assert.equal(sleepingStatus.isSleeping, true);
});

test('Barbarian King Hero combat: zero housing space deploy, Iron Fist heal/rage/summon, and replay determinism', () => {
  const base = createInitialVillage();
  const villageWithKing: VillageState = {
    ...base,
    townHallLevel: 5,
    army: { ...base.army, barbarian: 0, archer: 0, giant: 0, goblin: 0, wall_breaker: 0, balloon: 0 },
    spells: { ...base.spells, heal: 0, rage: 0 },
    buildings: [
      ...base.buildings,
      { id: 'bk_altar_1', type: 'barbarian_king_altar', level: 3, gx: 1, gy: 1 },
    ],
  };

  const pools = createVFXPools();
  const battle = createBattleState({
    targetName: 'Hero Trial Base',
    targetTH: 3,
    isCampaign: false,
    rewardGold: 1500,
    rewardElixir: 1500,
    layout: [
      { type: 'town_hall', level: 2, gx: 12, gy: 12 },
      { type: 'cannon', level: 2, gx: 10, gy: 12 },
      { type: 'gold_mine', level: 2, gx: 15, gy: 12 },
    ],
    playerVillage: villageWithKing,
  });

  // Hero should be detected and auto-selected even with zero housing troops
  assert.equal(battle.hasHeroKing, true);
  assert.equal(battle.heroKingLevel, 3);
  assert.deepEqual(battle.selectedCard, { kind: 'hero', heroType: 'barbarian_king' });

  const preCards = buildBattleDeploymentCards(battle);
  assert.equal(preCards[0]?.isHero, true);
  assert.equal(preCards[0]?.keyLabel, 'H');

  // Deploy Barbarian King at valid perimeter point
  const deployRes = deployCardAt(battle, 7.5, 12.5, pools);
  assert.equal(deployRes.deployed, true);
  assert.equal(battle.heroKingDeployed, true);
  assert.equal(battle.heroKingAbilityAvailable, true);

  const king = battle.troops.find((t) => t.isHero && t.heroKind === 'barbarian_king');
  assert.ok(king);
  const expectedStats = getHeroKingStats(3);
  assert.equal(king.maxHp, expectedStats.hp);

  // Card slot should now swap to Iron Fist ability
  const activeCards = buildBattleDeploymentCards(battle);
  assert.equal(activeCards[0]?.isHeroAbility, true);
  assert.equal(activeCards[0]?.keyLabel, '★');

  // Step combat briefly and injure King to test Iron Fist heal
  for (let i = 0; i < 20; i++) stepBattle(battle, 0.05, pools);
  king.hp = Math.max(100, king.maxHp - expectedStats.abilityHealHp - 200);
  const hpBeforeAbility = king.hp;

  const abilityRes = activateHeroKingAbility(battle, pools);
  assert.equal(abilityRes.deployed, true);
  assert.equal(battle.heroKingAbilityUsed, true);
  assert.equal(battle.heroKingAbilityAvailable, false);
  assert.equal(king.hp, hpBeforeAbility + expectedStats.abilityHealHp);
  assert.equal(king.rageTimer, expectedStats.abilityDurationSec);

  // Verify summoned Vanguard Barbarians
  const minions = battle.troops.filter((t) => t.id.startsWith('king_minion_'));
  assert.equal(minions.length, expectedStats.abilitySummonCount);

  // Activating twice in one battle must be rejected cleanly
  const secondAbility = activateHeroKingAbility(battle, pools);
  assert.equal(secondAbility.deployed, false);

  // Finish battle & verify replay playback logs hero and hero_ability events
  let guard = 0;
  while (battle.phase !== 'ended' && guard < 3000) {
    stepBattle(battle, 0.025, pools);
    guard += 1;
  }
  assert.equal(battle.phase, 'ended');
  assert.equal(battle.result?.heroKingDeployed, true);
  assert.ok(battle.replayEvents.some((e) => e.kind === 'hero' && e.type === 'barbarian_king'));
  assert.ok(battle.replayEvents.some((e) => e.kind === 'hero_ability' && e.type === 'barbarian_king'));

  const replay = buildReplayFromBattle(battle, 1_700_000_010_000);
  const pb = createReplayPlayback(replay, 2);
  let rGuard = 0;
  while (!pb.finished && rGuard < 3000) {
    stepReplayPlayback(pb, 0.025);
    rGuard += 1;
  }
  assert.equal(pb.finished, true);
  assert.equal(pb.battle.heroKingDeployed, true);
  assert.equal(pb.battle.heroKingAbilityUsed, true);
});

test('Barbarian King Hero post-battle recovery: proportional recovery timer and gem instant wake-up', () => {
  const base = createInitialVillage();
  const villageWithKing: VillageState = {
    ...base,
    townHallLevel: 5,
    gems: 50,
    buildings: [
      ...base.buildings,
      { id: 'bk_altar_1', type: 'barbarian_king_altar', level: 2, gx: 1, gy: 1 },
    ],
  };

  // Apply battle result where King took 50% damage
  const afterBattle = applyBattleResultToVillage(villageWithKing, {
    victory: true,
    stars: 3,
    destructionPercent: 100,
    townHallDestroyed: true,
    lootGold: 500,
    lootElixir: 500,
    trophyDelta: 20,
    troopsDeployed: {},
    reinforcementsDeployed: {},
    spellsUsed: {},
    durationSec: 45,
    targetName: 'Hero Recovery Test',
    heroKingDeployed: true,
    heroKingRemainingHpPercent: 50,
  });

  assert.ok(afterBattle.barbarianKing);
  assert.equal(afterBattle.barbarianKing.hpPercent, 50);
  assert.ok((afterBattle.barbarianKing.recoveringUntilMs ?? 0) > Date.now());

  const recoveringStatus = getHeroKingVillageStatus(afterBattle, Date.now());
  assert.equal(recoveringStatus.isRecovering, true);
  assert.equal(recoveringStatus.canDeploy, false);
  assert.ok(recoveringStatus.remainingRecoverySec > 0);

  // While recovering, King should NOT be available in battle
  const battleWhileRecovering = createBattleState({
    targetName: 'Test Base',
    targetTH: 2,
    isCampaign: false,
    rewardGold: 500,
    rewardElixir: 500,
    layout: [{ type: 'town_hall', level: 1, gx: 12, gy: 12 }],
    playerVillage: afterBattle,
  });
  assert.equal(battleWhileRecovering.hasHeroKing, false);

  // Wake up King instantly with gems
  const wakeRes = healHeroKingWithGems(afterBattle, Date.now());
  assert.equal(wakeRes.ok, true);
  if (wakeRes.ok) {
    assert.ok(wakeRes.gemsSpent >= 1);
    assert.equal(wakeRes.next.gems, 50 - wakeRes.gemsSpent);
    const readyStatus = getHeroKingVillageStatus(wakeRes.next, Date.now());
    assert.equal(readyStatus.isRecovering, false);
    assert.equal(readyStatus.canDeploy, true);
    assert.equal(readyStatus.hpPercent, 100);
  }
});


test('Traps and Hidden Tesla: concealed deploy zones, trigger detonation, Tesla reveal, and 100% exclusion', () => {
  assert.equal(isTrapBuildingType('bomb'), true);
  assert.equal(isTrapBuildingType('spring_trap'), true);
  assert.equal(isTrapBuildingType('air_bomb'), true);
  assert.equal(isTrapBuildingType('giant_bomb'), true);
  assert.equal(isHiddenDefenseType('hidden_tesla'), true);

  const base = createInitialVillage();
  const attacker: VillageState = {
    ...base,
    townHallLevel: 5,
    army: { ...base.army, barbarian: 8, archer: 0, giant: 0, goblin: 0, wall_breaker: 0, balloon: 2 },
    spells: { ...base.spells, heal: 0, rage: 0 },
  };

  const pools = createVFXPools();
  const battle = createBattleState({
    targetName: 'Trap & Tesla Lab',
    targetTH: 5,
    isCampaign: false,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: [
      { type: 'gold_mine', level: 1, gx: 3, gy: 15 },
      { type: 'bomb', level: 1, gx: 9, gy: 9 },
      { type: 'air_bomb', level: 1, gx: 15, gy: 12 },
      { type: 'hidden_tesla', level: 1, gx: 17, gy: 17 },
    ],
    playerVillage: attacker,
  });

  // Concealed traps and unrevealed Hidden Tesla must NOT block deployment near them
  assert.equal(isValidDeployPoint(9.5, 9.5, battle.buildings), true);
  assert.equal(isValidDeployPoint(17.5, 17.5, battle.buildings), true);

  // Hidden Tesla starts unrevealed
  const tesla = battle.buildings.find((b) => b.type === 'hidden_tesla');
  assert.ok(tesla);
  assert.equal(tesla.revealed, false);

  // Deploy Barbarian right on the concealed bomb at (9,9) -> detonates!
  battle.selectedCard = { kind: 'troop', type: 'barbarian' };
  const dep = deployCardAt(battle, 9.5, 9.5, pools);
  assert.equal(dep.deployed, true);

  // Step briefly so bomb trigger runs and damages barbarian
  for (let i = 0; i < 6; i++) stepBattle(battle, 0.05, pools);
  const bomb = battle.buildings.find((b) => b.type === 'bomb');
  assert.ok(bomb?.triggered);
  assert.equal(tesla.revealed, false);

  // Deploy balloon near (17, 17) so proximity reveals Hidden Tesla
  battle.selectedCard = { kind: 'troop', type: 'balloon' };
  deployCardAt(battle, 15.5, 17.5, pools);
  for (let i = 0; i < 12; i++) stepBattle(battle, 0.05, pools);
  assert.equal(tesla.revealed, true);

  // Destroy non-trap buildings (gold_mine + revealed tesla) -> reaches 100% even if air_bomb untouched
  const goldMine = battle.buildings.find((b) => b.type === 'gold_mine')!;
  goldMine.destroyed = true;
  goldMine.hp = 0;
  tesla.destroyed = true;
  tesla.hp = 0;
  for (let i = 0; i < 15; i++) stepBattle(battle, 0.05, pools);
  assert.equal(battle.destructionPercent, 100);
  assert.equal(battle.phase, 'ended');
});

test('Friendly Challenge: zero army/spell/loot/trophy/hero penalty and awake defending heroes', () => {
  const base = createInitialVillage();
  const th5Village: VillageState = {
    ...base,
    townHallLevel: 5,
    trophies: 320,
    gold: 2000,
    elixir: 2000,
    darkElixir: 150,
    army: { ...base.army, barbarian: 5, archer: 4, giant: 0, goblin: 0, wall_breaker: 0, balloon: 0 },
    spells: { ...base.spells, heal: 1, rage: 0 },
    barbarianKing: { level: 2, hpPercent: 100, isSleeping: false },
    archerQueen: { level: 1, hpPercent: 100, isSleeping: false },
    buildings: [
      ...base.buildings.map((b) => (b.type === 'town_hall' ? { ...b, level: 5 } : b)),
      { id: 'bk_1', type: 'barbarian_king_altar', level: 2, gx: 4, gy: 4 },
      { id: 'aq_1', type: 'archer_queen_altar', level: 1, gx: 16, gy: 4 },
    ],
  };

  const pools = createVFXPools();
  const fcBattle = createBattleState({
    targetName: '本村阵型友谊战',
    targetTH: 5,
    isCampaign: false,
    isFriendlyChallenge: true,
    rewardGold: 0,
    rewardElixir: 0,
    layout: th5Village.buildings.map((b) => ({ type: b.type, level: b.level, gx: b.gx, gy: b.gy })),
    playerVillage: th5Village,
  });

  assert.equal(fcBattle.isFriendlyChallenge, true);
  // Awake King & Queen should spawn on defense team!
  const defendingHeroes = fcBattle.troops.filter((t) => t.defendingTeam && t.isHero);
  assert.equal(defendingHeroes.length, 2);

  // Deploy troops and spells in friendly challenge
  fcBattle.selectedCard = { kind: 'troop', type: 'barbarian' };
  deployCardAt(fcBattle, 1.5, 1.5, pools);
  fcBattle.selectedCard = { kind: 'spell', type: 'heal' };
  deployCardAt(fcBattle, 2.5, 2.5, pools);
  finalizeBattle(fcBattle);

  assert.equal(fcBattle.result?.isFriendlyChallenge, true);
  assert.equal(fcBattle.result?.trophyDelta, 0);

  // Applying Friendly Challenge result MUST preserve all army, spells, loot, trophies, and hero HP
  const afterVillage = applyBattleResultToVillage(th5Village, fcBattle.result!);
  assert.equal(afterVillage.army.barbarian, 5);
  assert.equal(afterVillage.spells.heal, 1);
  assert.equal(afterVillage.trophies, 320);
  assert.equal(afterVillage.gold, 2000);
  assert.equal(afterVillage.barbarianKing?.recoveringUntilMs, undefined);
});

test('Dark Elixir economy and Dark Troops: drill production, hog rider wall-jump, valkyrie 360 cleave', () => {
  const base = createInitialVillage();
  const th5DarkVillage: VillageState = {
    ...base,
    townHallLevel: 5,
    gold: 50000,
    elixir: 50000,
    darkElixir: 200,
    buildings: [
      ...base.buildings.map((b) => (b.type === 'town_hall' ? { ...b, level: 5 } : b)),
      { id: 'de_store', type: 'dark_elixir_storage', level: 1, gx: 1, gy: 1 },
      { id: 'de_drill', type: 'dark_elixir_drill', level: 1, gx: 1, gy: 5, storedResource: 0 },
      { id: 'dark_barr', type: 'dark_barracks', level: 3, gx: 1, gy: 9 },
    ],
  };

  const caps = getResourceCaps(th5DarkVillage);
  assert.ok(caps.maxDarkElixir >= 2500);
  assert.equal(caps.maxDarkBarracksLevel, 3);

  // Tick drill and collect Dark Elixir
  const ticked = tickVillage(th5DarkVillage, th5DarkVillage.lastTickAt + 3600 * 1000);
  const drill = ticked.next.buildings.find((b) => b.id === 'de_drill')!;
  assert.ok((drill.storedResource ?? 0) >= 10);
  const collected = collectBuildingResource(ticked.next, 'de_drill');
  assert.equal(collected.resourceType, 'dark_elixir');
  assert.ok(collected.next.darkElixir! > 200);

  // Train dark troops (costs Dark Elixir, not regular Elixir)
  const trainHog = trainTroop(collected.next, 'hog_rider');
  assert.equal(trainHog.ok, true);
  if (!trainHog.ok) return;
  assert.equal(trainHog.next.elixir, collected.next.elixir);
  assert.equal(
    trainHog.next.darkElixir,
    collected.next.darkElixir! - TROOP_CATALOG.hog_rider.trainCostElixir
  );

  // Test Hog Rider wall-leaping & Valkyrie 360° cleave in battle
  const darkArmyVillage: VillageState = {
    ...trainHog.next,
    army: {
      ...trainHog.next.army,
      barbarian: 0,
      archer: 0,
      giant: 0,
      goblin: 0,
      wall_breaker: 0,
      balloon: 0,
      hog_rider: 1,
      valkyrie: 1,
      minion: 1,
    },
  };
  const pools = createVFXPools();
  const battle = createBattleState({
    targetName: 'Dark Troop Arena',
    targetTH: 5,
    isCampaign: false,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: [
      { type: 'wall', level: 2, gx: 10, gy: 12 },
      { type: 'cannon', level: 1, gx: 12, gy: 15 },
      { type: 'gold_mine', level: 1, gx: 10, gy: 6 },
      { type: 'elixir_collector', level: 1, gx: 10, gy: 9 },
    ],
    playerVillage: darkArmyVillage,
  });

  // Hog Rider ignores wall in selectTargetForTroop & goes directly to cannon
  battle.selectedCard = { kind: 'troop', type: 'hog_rider' };
  deployCardAt(battle, 7.5, 14.5, pools);
  const hog = battle.troops.find((t) => t.type === 'hog_rider')!;
  const hogTarget = selectTargetForTroop(hog, battle.buildings);
  assert.equal(hogTarget?.type, 'cannon');

  // Valkyrie damages both adjacent 3x3 resource collectors simultaneously with 360 cleave
  battle.selectedCard = { kind: 'troop', type: 'valkyrie' };
  const valkDep = deployCardAt(battle, 8.8, 9.0, pools);
  assert.equal(valkDep.deployed, true);
  for (let i = 0; i < 60; i++) stepBattle(battle, 0.05, pools);
  const gm = battle.buildings.find((b) => b.type === 'gold_mine')!;
  const ec = battle.buildings.find((b) => b.type === 'elixir_collector')!;
  assert.ok(gm.hp < gm.maxHp && ec.hp < ec.maxHp);
});

test('Archer Queen Hero system: TH5 unlock, Royal Cloak invisibility/heal/summon, and replay determinism', () => {
  assert.equal(getMaxBuildingCount('archer_queen_altar', 4), 0);
  assert.equal(getMaxBuildingCount('archer_queen_altar', 5), 1);

  const q1 = getHeroQueenStats(1);
  const q6 = getHeroQueenStats(6);
  assert.equal(q1.abilityLevel, 1);
  assert.equal(q6.abilityLevel, 2);
  assert.ok(q6.abilitySummonCount > q1.abilitySummonCount);

  const base = createInitialVillage();
  const queenVillage: VillageState = {
    ...base,
    townHallLevel: 5,
    gems: 50,
    army: {
      ...base.army,
      barbarian: 0,
      archer: 0,
      giant: 0,
      goblin: 0,
      wall_breaker: 0,
      balloon: 0,
    },
    spells: { ...base.spells, heal: 0, rage: 0 },
    buildings: [
      ...base.buildings.map((b) => (b.type === 'town_hall' ? { ...b, level: 5 } : b)),
      { id: 'aq_altar_1', type: 'archer_queen_altar', level: 2, gx: 1, gy: 1 },
    ],
  };

  const queenStatus = getHeroQueenVillageStatus(queenVillage);
  assert.equal(queenStatus.hasAltar, true);
  assert.equal(queenStatus.canDeploy, true);

  const sleepingVillage = toggleHeroQueenSleep(queenVillage);
  assert.equal(getHeroQueenVillageStatus(sleepingVillage).isSleeping, true);

  const pools = createVFXPools();
  const battle = createBattleState({
    targetName: 'Queen Trial Base',
    targetTH: 4,
    isCampaign: false,
    rewardGold: 1200,
    rewardElixir: 1200,
    layout: [
      { type: 'town_hall', level: 2, gx: 12, gy: 12 },
      { type: 'cannon', level: 2, gx: 10, gy: 12 },
    ],
    playerVillage: queenVillage,
  });

  assert.equal(battle.hasHeroQueen, true);
  assert.deepEqual(battle.selectedCard, { kind: 'hero', heroType: 'archer_queen' });

  const deployRes = deployCardAt(battle, 7.0, 12.5, pools);
  assert.equal(deployRes.deployed, true);
  assert.equal(battle.heroQueenDeployed, true);

  const queen = battle.troops.find((t) => t.isHero && t.heroKind === 'archer_queen')!;
  assert.ok(queen);
  const stats = getHeroQueenStats(2);
  queen.hp = Math.max(80, queen.maxHp - stats.abilityHealHp - 150);
  const hpBefore = queen.hp;

  const cloakRes = activateHeroQueenAbility(battle, pools);
  assert.equal(cloakRes.deployed, true);
  assert.equal(battle.heroQueenAbilityUsed, true);
  assert.equal(queen.hp, hpBefore + stats.abilityHealHp);
  assert.ok((queen.cloakTimer ?? 0) >= stats.abilityCloakDurationSec);

  const queenGuards = battle.troops.filter((t) => t.id.startsWith('queen_minion_'));
  assert.equal(queenGuards.length, stats.abilitySummonCount);

  // Replay verification for Archer Queen + Royal Cloak
  let guard = 0;
  while (battle.phase !== 'ended' && guard < 3000) {
    stepBattle(battle, 0.025, pools);
    guard += 1;
  }
  assert.equal(battle.result?.heroQueenDeployed, true);
  const replay = buildReplayFromBattle(battle, 1_700_000_020_000);
  const pb = createReplayPlayback(replay, 2);
  let rGuard = 0;
  while (!pb.finished && rGuard < 3000) {
    stepReplayPlayback(pb, 0.025);
    rGuard += 1;
  }
  assert.equal(pb.battle.heroQueenDeployed, true);
  assert.equal(pb.battle.heroQueenAbilityUsed, true);

  // Gem wake-up test
  const damagedVillage = applyBattleResultToVillage(queenVillage, {
    ...battle.result!,
    heroQueenDeployed: true,
    heroQueenRemainingHpPercent: 40,
  });
  assert.equal(getHeroQueenVillageStatus(damagedVillage, Date.now()).isRecovering, true);
  const healRes = healHeroQueenWithGems(damagedVillage, Date.now());
  assert.equal(healRes.ok, true);
});

test('Extended Spells and Laboratory: Lightning stun, Jump wall-bypass, Freeze defense lock, and spell research', () => {
  const base = createInitialVillage();
  const labVillage: VillageState = {
    ...base,
    townHallLevel: 5,
    elixir: 40000,
    buildings: [
      ...base.buildings.map((b) => (b.type === 'town_hall' ? { ...b, level: 5 } : b)),
      { id: 'sf_1', type: 'spell_factory', level: 3, gx: 1, gy: 1 },
    ],
  };

  // Spell upgrade MUST require Laboratory
  const withoutLab = upgradeSpell(labVillage, 'lightning');
  assert.equal(withoutLab.ok, false);

  const withLab: VillageState = {
    ...labVillage,
    buildings: [
      ...labVillage.buildings,
      { id: 'lab_1', type: 'laboratory', level: 2, gx: 1, gy: 5 },
    ],
  };
  const spellInfo = getSpellUpgradeInfo(withLab, 'lightning');
  assert.ok(spellInfo && spellInfo.canUpgrade);
  const upgraded = upgradeSpell(withLab, 'lightning');
  assert.equal(upgraded.ok, true);
  if (!upgraded.ok) return;
  assert.equal(getSpellLevel(upgraded.next, 'lightning'), 2);

  // Brew Lightning, Jump, Freeze and deploy in battle
  let v = upgraded.next;
  v = (brewSpell(v, 'lightning') as { ok: true; next: VillageState }).next;
  v = (brewSpell(v, 'jump') as { ok: true; next: VillageState }).next;
  v = (brewSpell(v, 'freeze') as { ok: true; next: VillageState }).next;
  v = {
    ...v,
    army: {
      ...base.army,
      barbarian: 1,
      archer: 0,
      giant: 0,
      goblin: 0,
      wall_breaker: 0,
      balloon: 0,
    },
  };

  const pools = createVFXPools();
  const battle = createBattleState({
    targetName: 'Spell Lab Base',
    targetTH: 5,
    isCampaign: false,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: [
      { type: 'wall', level: 2, gx: 10, gy: 12 },
      { type: 'cannon', level: 2, gx: 12, gy: 12 },
      { type: 'archer_tower', level: 2, gx: 14, gy: 12 },
    ],
    playerVillage: v,
  });

  // Cast Lightning on Cannon -> instant damage + stunTimer
  const cannon = battle.buildings.find((b) => b.type === 'cannon')!;
  battle.selectedCard = { kind: 'spell', type: 'lightning' };
  const strike = deployCardAt(battle, 12.5, 12.5, pools);
  assert.equal(strike.deployed, true);
  assert.ok(cannon.hp < cannon.maxHp);
  assert.ok((cannon.stunTimer ?? 0) > 0);

  // Cast Freeze on Archer Tower -> frozenTimer applied
  const at = battle.buildings.find((b) => b.type === 'archer_tower')!;
  battle.selectedCard = { kind: 'spell', type: 'freeze' };
  deployCardAt(battle, 14.5, 12.5, pools);
  assert.ok((at.frozenTimer ?? 0) > 0);

  // Deploy Barbarian + Jump Spell over wall -> Barbarian acquires jumpTimer and bypasses wall
  battle.selectedCard = { kind: 'troop', type: 'barbarian' };
  deployCardAt(battle, 8.5, 12.5, pools);
  battle.selectedCard = { kind: 'spell', type: 'jump' };
  deployCardAt(battle, 9.5, 12.5, pools);
  stepBattle(battle, 0.05, pools);
  const barb = battle.troops.find((t) => t.type === 'barbarian')!;
  assert.ok((barb.jumpTimer ?? 0) > 0);
  const barbTarget = selectTargetForTroop(barb, battle.buildings);
  assert.notEqual(barbTarget?.type, 'wall');
});

test('Clan Wars: matchmaking, Prep Day scouting hides traps, Battle Day enforces 2 attacks & delta stars', () => {
  const base = createInitialVillage();
  const th5Village: VillageState = {
    ...base,
    townHallLevel: 5,
    buildings: base.buildings.map((b) => (b.type === 'town_hall' ? { ...b, level: 5 } : b)),
  };

  const t0 = 1_700_100_000_000;
  const war = startClanWar(th5Village, t0, 1);
  assert.equal(war.phase, 'preparation');
  assert.equal(war.allies.length, 5);
  assert.equal(war.enemies.length, 5);
  assert.equal(war.attacksRemaining, CLAN_WAR_MAX_PLAYER_ATTACKS);
  assert.equal(war.maxAttacks, 2);

  // Prep Day scouting strips traps and hidden_tesla from enemy #1 layout
  const topEnemy = war.enemies[0];
  assert.ok(
    topEnemy.layout.some((item) => item.type === 'hidden_tesla' || isTrapBuildingType(item.type)),
    'Top TH5+ enemy war base should include hidden traps/tesla'
  );
  const scout = getEnemyScoutSummary(topEnemy, war.enemyClanName);
  assert.equal(
    scout.scoutableLayout.some((item) => isTrapBuildingType(item.type) || isHiddenDefenseType(item.type)),
    false,
    'Prep Day scout summary must conceal traps and Hidden Tesla'
  );
  assert.ok(scout.defenseCounts.cannon >= 2);

  // Player cannot record war attack during preparation phase
  const blockedPrep = recordClanWarPlayerAttack(
    { ...th5Village, clanWar: war },
    topEnemy.id,
    3,
    100,
    t0 + 1000
  );
  assert.equal(blockedPrep.clanWar?.attacksRemaining, 2);
  assert.equal(blockedPrep.clanWar?.enemies[0].bestStars, 0);

  // Advance to Battle Day
  const battleDayVillage = advanceClanWarToBattleDay({ ...th5Village, clanWar: war }, t0 + 5000);
  assert.equal(battleDayVillage.clanWar?.phase, 'battle');

  // Launch a real-time Clan War Battle & ensure trophyDelta === 0 and Replay preserves isClanWar
  const pools = createVFXPools();
  const warBattle = createBattleState({
    targetName: `${war.enemyClanName} · #${topEnemy.rank} ${topEnemy.name}`,
    targetTH: topEnemy.thLevel,
    isCampaign: false,
    isClanWar: true,
    clanWarTargetId: topEnemy.id,
    clanWarTargetRank: topEnemy.rank,
    rewardGold: 1500,
    rewardElixir: 1500,
    layout: topEnemy.layout,
    playerVillage: battleDayVillage,
  });
  assert.equal(warBattle.isClanWar, true);
  assert.equal(warBattle.clanWarTargetId, topEnemy.id);
  const warRes = finalizeBattle(warBattle, true);
  assert.equal(warRes.isClanWar, true);
  assert.equal(warRes.trophyDelta, 0);
  const warReplay = buildReplayFromBattle(warBattle, t0 + 6000);
  assert.equal(warReplay.isClanWar, true);
  assert.equal(warReplay.clanWarTargetRank, topEnemy.rank);

  // Attack #1 via applyBattleResultToVillage: 2 stars 75% on #1 enemy
  const afterAttack1 = applyBattleResultToVillage(battleDayVillage, {
    ...warRes,
    stars: 2,
    destructionPercent: 75,
    lootGold: 600,
    lootElixir: 500,
  });
  assert.equal(afterAttack1.clanWar?.attacksRemaining, 1);
  assert.equal(afterAttack1.clanWar?.enemies[0].bestStars, 2);
  assert.equal(afterAttack1.clanWar?.enemies[0].bestDestructionPercent, 75);

  // Attack #2 re-attacking same target with 3 stars 100% -> adds only +1 net star (max 3), consumes 2nd attack
  const afterAttack2 = applyBattleResultToVillage(afterAttack1, {
    ...warRes,
    stars: 3,
    destructionPercent: 100,
    lootGold: 400,
    lootElixir: 400,
  });
  assert.equal(afterAttack2.clanWar?.attacksRemaining, 0);
  assert.equal(afterAttack2.clanWar?.enemies[0].bestStars, 3);
  assert.equal(afterAttack2.clanWar?.enemies[0].bestDestructionPercent, 100);

  // Attempting a 3rd attack is blocked
  const afterBlocked3rd = recordClanWarPlayerAttack(
    afterAttack2,
    war.enemies[1].id,
    3,
    100,
    t0 + 12000
  );
  assert.equal(afterBlocked3rd.clanWar?.attacksRemaining, 0);
  assert.equal(afterBlocked3rd.clanWar?.enemies[1].bestStars, 0);
});

test('Clan Wars: total star scoring, destruction tie-breaker, timer phase advance, and reward payout', () => {
  const base = createInitialVillage();
  const t0 = 1_700_200_000_000;
  const war = startClanWar(base, t0, 2);
  const prepVillage: VillageState = { ...base, clanWar: war };

  // Automatic time progression transitions prep -> battle -> ended
  const autoBattle = tickClanWarState(prepVillage, war.prepEndsAtMs + 1000);
  assert.equal(autoBattle.clanWar?.phase, 'battle');

  // Construct exact star tie with higher ourDestruction -> victory via tie-breaker
  const tiedWar = {
    ...autoBattle.clanWar!,
    allies: autoBattle.clanWar!.allies.map((a, idx) => ({
      ...a,
      bestStars: idx < 2 ? 3 : 0,
      bestDestructionPercent: idx < 2 ? 80 : 0,
    })),
    enemies: autoBattle.clanWar!.enemies.map((e, idx) => ({
      ...e,
      bestStars: idx < 2 ? 3 : 0,
      bestDestructionPercent: idx < 2 ? 95 : 0,
    })),
    earnedBonusGold: 2000,
    earnedBonusElixir: 1800,
    attacksRemaining: 0,
    aiStepCursor: 99,
  };
  const tieSummary = getClanWarScoreSummary(tiedWar);
  assert.equal(tieSummary.ourStars, 6);
  assert.equal(tieSummary.enemyStars, 6);
  assert.equal(tieSummary.leadingSide, 'victory');

  const settled = settleClanWarNow({ ...autoBattle, clanWar: tiedWar }, t0 + 300_000);
  assert.equal(settled.clanWar?.phase, 'ended');
  assert.equal(settled.clanWar?.outcome, 'victory');

  const caps = getResourceCaps(settled);
  const claimed = claimClanWarReward(settled, caps);
  assert.equal(claimed.ok, true);
  assert.equal(claimed.payout?.outcome, 'victory');
  assert.equal(claimed.payout?.gold, 2000);
  assert.equal(claimed.payout?.elixir, 1800);
  assert.equal(claimed.next.clanWar?.rewardClaimed, true);
  assert.equal(claimed.next.clanWarStats?.wins, 1);
  assert.equal(claimed.next.clanWarStats?.totalStars, 6);

  // Double-claim prevented
  const duplicateClaim = claimClanWarReward(claimed.next, caps);
  assert.equal(duplicateClaim.ok, false);
});

test('Clan Wars: finished battle log links exact player replay and synthesizes playable clanmate/enemy replays', () => {
  const base = createInitialVillage();
  const t0 = 1_700_300_000_000;
  const war = startClanWar(base, t0, 1);
  const battleDayVillage = advanceClanWarToBattleDay({ ...base, clanWar: war }, t0 + 1000);
  const targetEnemy = battleDayVillage.clanWar!.enemies[0];

  const pools = createVFXPools();
  const warBattle = createBattleState({
    targetName: `${war.enemyClanName} · #${targetEnemy.rank} ${targetEnemy.name}`,
    targetTH: targetEnemy.thLevel,
    isCampaign: false,
    isClanWar: true,
    clanWarTargetId: targetEnemy.id,
    clanWarTargetRank: targetEnemy.rank,
    rewardGold: 1200,
    rewardElixir: 1200,
    layout: targetEnemy.layout,
    playerVillage: battleDayVillage,
  });

  // Deploy 1 troop and finish battle to record a real BattleReplay
  warBattle.selectedCard = { kind: 'troop', type: 'barbarian' };
  const deployRes = deployCardAt(warBattle, 2.0, 12.0, pools);
  assert.equal(deployRes.deployed, true);
  stepBattle(warBattle, 0.2, pools);
  const warResult = finalizeBattle(warBattle, true);
  const recordedReplay = buildReplayFromBattle(warBattle, t0 + 2000);

  const updatedVillage = applyBattleResultToVillage(
    battleDayVillage,
    warResult,
    undefined,
    recordedReplay
  );
  const latestEnemyLog = getLatestLogForWarParticipant(
    updatedVillage.clanWar!,
    targetEnemy.id,
    'ally',
    targetEnemy.rank
  );
  assert.ok(latestEnemyLog);
  assert.equal(latestEnemyLog.replayId, recordedReplay.id);
  assert.equal(latestEnemyLog.defenderId, targetEnemy.id);

  // Resolving player attack log returns the exact recorded BattleReplay
  const resolvedPlayerReplay = resolveClanWarAttackReplay(updatedVillage, latestEnemyLog);
  assert.ok(resolvedPlayerReplay);
  assert.equal(resolvedPlayerReplay.id, recordedReplay.id);

  // Settle war so enemy/ally AI skirmish logs are also populated, then resolve an AI log replay
  const settledVillage = settleClanWarNow(updatedVillage, t0 + 250_000);
  const aiEnemyLog = settledVillage.clanWar!.logs.find((l) => l.side === 'enemy');
  assert.ok(aiEnemyLog, 'Expected at least one AI enemy attack log after settling war');
  assert.equal(aiEnemyLog.replayId, undefined);

  const resolvedAiReplay = resolveClanWarAttackReplay(settledVillage, aiEnemyLog);
  assert.ok(resolvedAiReplay);
  assert.equal(resolvedAiReplay.isClanWar, true);
  assert.ok(resolvedAiReplay.events.length > 0, 'Simulated clan war replay should have deployment events');

  // Verify createReplayPlayback & stepReplayPlayback play it cleanly
  const playback = createReplayPlayback(resolvedAiReplay, 4);
  let guard = 0;
  while (!playback.finished && guard < 1500) {
    stepReplayPlayback(playback, 0.05);
    guard += 1;
  }
  assert.equal(playback.finished, true);
});

test('Beginner Tutorial & Gameplay Compendium: step completion, reward claims, banner toggle, and persistence', () => {
  const initial = createInitialVillage();
  const initialSummary = getTutorialSummary(initial);
  assert.equal(initialSummary.totalCount, TUTORIAL_STEPS.length);
  assert.equal(initialSummary.completedCount, 0);
  assert.equal(initialSummary.showBanner, true);
  assert.equal(initialSummary.activeStep?.id, 'collect_resource');

  // Cannot claim uncompleted step
  const earlyClaim = claimTutorialStepReward(initial, 'collect_resource');
  assert.equal(earlyClaim.ok, false);

  // Collecting gold, placing a building, training troops, clearing stage 1, and receiving clan reinforcements triggers all 5 steps
  const collected: VillageState = {
    ...initial,
    gold: initial.gold + 200,
    buildings: [
      ...initial.buildings,
      { id: 'b_extra', type: 'cannon', level: 1, gx: 4, gy: 4 },
    ],
    clearedCampaignStages: [1],
    clanReinforcements: { barbarian: 2 },
    army: { ...initial.army, barbarian: 20 },
  };

  const synced = syncTutorialProgress(collected);
  const syncedSummary = getTutorialSummary(synced);
  assert.equal(syncedSummary.completedCount, 5);
  assert.equal(syncedSummary.claimableStep?.id, 'collect_resource');

  // Claim all 5 rewards sequentially and check payout + auto-dismiss when all claimed
  let cur = synced;
  const startGold = cur.gold;
  const startElixir = cur.elixir;
  const startGems = cur.gems;
  for (const step of TUTORIAL_STEPS) {
    const res = claimTutorialStepReward(cur, step.id);
    assert.equal(res.ok, true, `Expected step ${step.id} reward claim to succeed`);
    if (res.ok) {
      cur = res.next;
    }
  }
  assert.equal(cur.gold, startGold + 150);
  assert.equal(cur.elixir, startElixir + 350);
  assert.equal(cur.gems, startGems + 35);
  assert.equal(getTutorialSummary(cur).allDone, true);
  assert.equal(getTutorialSummary(cur).showBanner, false);

  // Duplicate claim is rejected
  const dup = claimTutorialStepReward(cur, 'collect_resource');
  assert.equal(dup.ok, false);

  // Dismiss & reopen tutorial banner + saveStorage persistence round-trip
  const dismissed = dismissTutorial(initial);
  assert.equal(dismissed.tutorialProgress?.dismissed, true);
  assert.equal(getTutorialSummary(dismissed).showBanner, false);
  const reopened = reopenTutorial(dismissed);
  assert.equal(reopened.tutorialProgress?.dismissed, false);

  const mem = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };
  assert.equal(saveVillageToStorage(cur, mockStorage), true);
  const reloaded = loadSavedVillage(cur.lastTickAt + 2000, mockStorage);
  assert.equal(reloaded.village.tutorialProgress?.claimedIds.length, 5);
  assert.equal(reloaded.village.tutorialProgress?.dismissed, true);

  // Gameplay Compendium guides & heroes entries populated cleanly
  assert.equal(GAMEPLAY_MODE_GUIDES.length, 9);
  const heroes = getHeroCompendiumEntries(initial);
  assert.equal(heroes.length, 2);
  assert.equal(heroes[0].abilityName, '铁拳出击');
  assert.equal(heroes[1].abilityName, '皇家披风');
});

test('Target Flare redirects troops within radius, enforces cooldown, heals with Healing Totem, and replays deterministically', () => {
  let village = createInitialVillage();
  village = {
    ...village,
    relicShards: 30,
    unlockedRelics: { vanguard_horn: 1, healing_totem: 2 },
    equippedRelic: 'healing_totem',
    army: { ...village.army, barbarian: 6, archer: 4 },
  };
  const stage = CAMPAIGN_STAGES[0];
  const battle = createBattleState({
    targetName: stage.name,
    targetTH: stage.recommendedTH,
    isCampaign: true,
    campaignStageId: stage.id,
    rewardGold: stage.rewardGold,
    rewardElixir: stage.rewardElixir,
    layout: stage.buildings,
    playerVillage: village,
  });

  // Deploy barbarians near (3, 12)
  battle.selectedCard = { kind: 'troop', type: 'barbarian' };
  const dep1 = deployCardAt(battle, 3, 12);
  const dep2 = deployCardAt(battle, 3.2, 12.2);
  assert.equal(dep1.deployed, true);
  assert.equal(dep2.deployed, true);
  for (let i = 0; i < 6; i++) stepBattle(battle, 0.05);

  // Hurt first barbarian to verify Healing Totem pulse on flare
  const b0 = battle.troops[0];
  b0.hp = Math.max(10, b0.hp - 120);
  const injuredHp = b0.hp;

  // Target Town Hall specifically via flare
  const th = battle.buildings.find((b) => b.type === 'town_hall')!;
  const tx = th.gx + th.size / 2;
  const ty = th.gy + th.size / 2;

  const flareRes = launchBattleFlare(battle, tx, ty);
  assert.equal(flareRes.deployed, true);
  assert.ok(battle.activeFlare !== null);
  assert.equal(battle.activeFlare!.targetBuildingId, th.id);
  assert.equal(battle.flareCooldownSec, BATTLE_FLARE_COOLDOWN_SEC);
  assert.equal(battle.activeFlare!.remainingSec, BATTLE_FLARE_DURATION_SEC);
  assert.equal(b0.targetId, th.id);

  // Troops within 7 tiles of flare get Healing Totem Lv.2 (+180)
  const distToFlare = Math.hypot(b0.x - battle.activeFlare!.x, b0.y - battle.activeFlare!.y);
  if (distToFlare <= 7.0) {
    assert.ok(b0.hp > injuredHp);
  }
  assert.ok(BATTLE_FLARE_RADIUS >= 11);

  // Cooldown rejects immediate second flare
  const secondFlare = launchBattleFlare(battle, tx, ty);
  assert.equal(secondFlare.deployed, false);

  // Step forward, verify flare expires & cooldown ticks down
  for (let i = 0; i < 140; i++) stepBattle(battle, 0.05); // +7.0s
  assert.equal(battle.activeFlare, null);
  assert.ok((battle.flareCooldownSec ?? 0) < BATTLE_FLARE_COOLDOWN_SEC);

  const ended = finalizeBattle(battle, true);
  const replay = buildReplayFromBattle(battle, 1_700_000_000_000);
  assert.ok(replay.events.some((ev) => ev.kind === 'flare'));

  const playback = createReplayPlayback(replay, 1);
  while (!playback.finished) {
    stepReplayPlayback(playback, 0.1);
  }
  assert.equal(playback.battle.stars, ended.stars);
  assert.equal(playback.battle.destructionPercent, ended.destructionPercent);
});

test('War Relics unlock/upgrade/equip and combat passives (Vanguard Horn, Titan Aegis, Storm Core, Plunder Compass, Night Raid shards)', () => {
  let v = createInitialVillage();
  assert.equal(v.relicShards, 15);
  assert.equal(getEquippedRelic(v).id, 'vanguard_horn');
  assert.equal(getEquippedRelic(v).level, 1);

  // Unlock Titan Aegis (cost 12 shards -> 3 remaining)
  const unlockAegis = unlockOrUpgradeRelic(v, 'titan_aegis');
  assert.equal(unlockAegis.ok, true);
  if (!unlockAegis.ok) return;
  v = unlockAegis.next;
  assert.equal(v.relicShards, 3);
  assert.equal(v.equippedRelic, 'titan_aegis');
  assert.equal(WAR_RELIC_CATALOG.titan_aegis.upgradeCosts[0], 12);

  // Insufficient shards rejected
  const failUpgrade = unlockOrUpgradeRelic(v, 'titan_aegis');
  assert.equal(failUpgrade.ok, false);

  // Equip back Vanguard Horn
  const eqRes = equipWarRelic(v, 'vanguard_horn');
  assert.equal(eqRes.ok, true);
  if (!eqRes.ok) return;
  v = eqRes.next;
  assert.equal(v.equippedRelic, 'vanguard_horn');

  // Test Vanguard Horn charges (3 enraged troops at Lv.1)
  v = { ...v, army: { ...v.army, barbarian: 5, giant: 2 } };
  const stage = CAMPAIGN_STAGES[0];
  const hornBattle = createBattleState({
    targetName: stage.name,
    targetTH: stage.recommendedTH,
    isCampaign: true,
    campaignStageId: stage.id,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: stage.buildings,
    playerVillage: v,
  });
  hornBattle.selectedCard = { kind: 'troop', type: 'barbarian' };
  for (let i = 0; i < 4; i++) {
    deployCardAt(hornBattle, 2 + i * 0.4, 12);
  }
  assert.equal(hornBattle.troops[0].rageTimer > 0, true);
  assert.equal(hornBattle.troops[2].rageTimer > 0, true);
  assert.equal(hornBattle.troops[3].rageTimer, 0);

  // Test Titan Aegis shieldHp on Giant & Plunder Compass loot multiplier
  v = { ...v, unlockedRelics: { ...v.unlockedRelics, titan_aegis: 2, plunder_compass: 2 }, equippedRelic: 'titan_aegis' };
  const aegisBattle = createBattleState({
    targetName: stage.name,
    targetTH: stage.recommendedTH,
    isCampaign: true,
    campaignStageId: stage.id,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: stage.buildings,
    playerVillage: v,
  });
  aegisBattle.selectedCard = { kind: 'troop', type: 'giant' };
  deployCardAt(aegisBattle, 2, 12);
  assert.equal(aegisBattle.troops[0].shieldHp, 360);

  // Plunder Compass loot boost
  v = { ...v, equippedRelic: 'plunder_compass' };
  const compassBattle = createBattleState({
    targetName: stage.name,
    targetTH: stage.recommendedTH,
    isCampaign: true,
    campaignStageId: stage.id,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: stage.buildings,
    playerVillage: v,
  });
  compassBattle.stars = 2;
  compassBattle.lootGold = 500;
  compassBattle.lootElixir = 400;
  const compassResult = finalizeBattle(compassBattle, true);
  assert.equal(compassResult.lootGold, 650); // +30% at Lv.2
  assert.equal(compassResult.lootElixir, 520);
  assert.ok((compassResult.rewardRelicShards ?? 0) > 0);

  // Night Raid victory grants +5 relicShards
  const shardsBeforeNR = v.relicShards ?? 0;
  const nrUpdated = applyNightRaidResultToVillage(v, 1, 2, 20, 400, 400);
  assert.equal(nrUpdated.relicShards, shardsBeforeNR + 5);
});

test('Trial Challenges apply mutators, 3-choose-1 Blessings, zero army/hero loss, and persist shards & stars', () => {
  assert.equal(TRIAL_STAGES.length, 5);
  assert.equal(TRIAL_BLESSINGS.length, 3);

  let v = createInitialVillage();
  v = {
    ...v,
    trophies: 250,
    army: { ...v.army, barbarian: 8, archer: 6, giant: 1 },
    spells: { ...v.spells, heal: 1, rage: 0, lightning: 0, jump: 0, freeze: 0 },
  };

  // Stage 1: wind_rush (+1 heal spell) + arcane_surge (+1 rage, +1 freeze)
  const trial1 = TRIAL_STAGES[0];
  const bWind = createBattleState({
    targetName: trial1.name,
    targetTH: trial1.recommendedTH,
    isCampaign: false,
    isTrial: true,
    trialStageId: trial1.id,
    trialModifier: trial1.modifierId,
    trialBlessing: 'arcane_surge',
    rewardGold: trial1.rewardGold,
    rewardElixir: trial1.rewardElixir,
    layout: trial1.buildings,
    playerVillage: v,
  });
  assert.equal(bWind.availableSpells.heal, 2);
  assert.equal(bWind.availableSpells.rage, 1);
  assert.equal(bWind.availableSpells.freeze, 1);

  // Stage 3: iron_fortress (+80% wall HP) + steel_bulwark (+25% troop HP)
  const trial3 = TRIAL_STAGES[2];
  const normalWallBattle = createBattleState({
    targetName: 'ref',
    targetTH: trial3.recommendedTH,
    isCampaign: false,
    rewardGold: 0,
    rewardElixir: 0,
    layout: trial3.buildings,
    playerVillage: v,
  });
  const ironBattle = createBattleState({
    targetName: trial3.name,
    targetTH: trial3.recommendedTH,
    isCampaign: false,
    isTrial: true,
    trialStageId: trial3.id,
    trialModifier: trial3.modifierId,
    trialBlessing: 'steel_bulwark',
    rewardGold: trial3.rewardGold,
    rewardElixir: trial3.rewardElixir,
    layout: trial3.buildings,
    playerVillage: v,
  });
  const refWall = normalWallBattle.buildings.find((b) => b.type === 'wall')!;
  const ironWall = ironBattle.buildings.find((b) => b.type === 'wall')!;
  assert.equal(ironWall.maxHp, Math.round(refWall.maxHp * 1.8));
  ironBattle.selectedCard = { kind: 'troop', type: 'barbarian' };
  deployCardAt(ironBattle, 2, 12);
  assert.equal(
    ironBattle.troops[0].maxHp,
    Math.round(getTroopLevelStats('barbarian', 1).hp * 1.25)
  );

  // Stage 5: boss_citadel spawns defending King & Queen
  const trial5 = TRIAL_STAGES[4];
  const bossBattle = createBattleState({
    targetName: trial5.name,
    targetTH: trial5.recommendedTH,
    isCampaign: false,
    isTrial: true,
    trialStageId: trial5.id,
    trialModifier: trial5.modifierId,
    trialBlessing: 'swift_deploy',
    rewardGold: trial5.rewardGold,
    rewardElixir: trial5.rewardElixir,
    layout: trial5.buildings,
    playerVillage: v,
  });
  assert.equal(
    bossBattle.troops.filter((t) => t.defendingTeam && t.isHero).length,
    2
  );

  // Zero army/spell/trophy loss + shard & star persistence
  bWind.troopsDeployed = { barbarian: 5, archer: 3 };
  bWind.spellsUsed = { heal: 1, rage: 1 };
  bWind.stars = 3;
  bWind.destructionPercent = 100;
  bWind.lootGold = 1200;
  bWind.lootElixir = 1100;
  const trialResult = finalizeBattle(bWind, true);
  assert.equal(trialResult.trophyDelta, 0);
  assert.equal(trialResult.rewardRelicShards, trial1.rewardRelicShards);

  const afterTrial = applyBattleResultToVillage(v, trialResult);
  assert.equal(afterTrial.army.barbarian, 8);
  assert.equal(afterTrial.army.archer, 6);
  assert.equal(afterTrial.spells.heal, 1);
  assert.equal(afterTrial.trophies, 250);
  assert.equal(afterTrial.trialStars?.[1], 3);
  assert.ok(afterTrial.clearedTrialStages?.includes(1));
  assert.equal(afterTrial.relicShards, 15 + trial1.rewardRelicShards);

  // Repeat clear yields smaller repeat shard payout
  assert.equal(
    calculateBattleRelicShardReward({
      victory: true,
      stars: 3,
      isTrial: true,
      trialStageId: 1,
      previouslyClearedTrial: true,
    }),
    6
  );

  // Persistence round-trip preserves relics & trial progress
  const mem = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, val) => {
      mem.set(k, val);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };
  saveVillageToStorage(afterTrial, mockStorage);
  const reloaded = loadSavedVillage(afterTrial.lastTickAt + 1000, mockStorage).village;
  assert.equal(reloaded.relicShards, afterTrial.relicShards);
  assert.equal(reloaded.trialStars?.[1], 3);
  assert.ok(reloaded.clearedTrialStages?.includes(1));
});

test('WechatMiniGameApp supports War Relics workshop, Trial Challenges with Blessings, and Target Flare deployment', () => {
  const wxMem = new Map<string, string>();
  const prevWx = (globalThis as unknown as { wx?: unknown }).wx;
  (globalThis as unknown as { wx?: unknown }).wx = {
    getStorageSync: (k: string) => wxMem.get(k) ?? '',
    setStorageSync: (k: string, v: string) => {
      wxMem.set(k, v);
    },
    removeStorageSync: (k: string) => {
      wxMem.delete(k);
    },
  };

  try {
    const noop = () => {};
    const baseMockCtx: Record<string, unknown> = {
      measureText: (s: string) => ({ width: s.length * 8 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      getLineDash: () => [],
    };
    const mockCtx = new Proxy(baseMockCtx, {
      get(target, prop: string) {
        if (prop in target) return target[prop];
        return noop;
      },
    }) as unknown as CanvasRenderingContext2D;

    const built = esbuild.buildSync({
      entryPoints: ['src/wechat/miniGameApp.ts'],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      loader: { '.png': 'text' },
    });
    const moduleObj = {
      exports: {} as { WechatMiniGameApp: typeof import('../wechat/miniGameApp').WechatMiniGameApp },
    };
    const fn = new Function('exports', 'require', 'module', built.outputFiles[0].text);
    fn(moduleObj.exports, () => ({}), moduleObj);
    const { WechatMiniGameApp } = moduleObj.exports;

    const app = new WechatMiniGameApp({
      width: 844,
      height: 390,
      dpr: 1,
      safeLeft: 0,
      safeRight: 0,
      safeTop: 0,
      safeBottom: 0,
      ctx: mockCtx,
      nowMs: () => 1_700_000_000_000,
      nowPerf: () => 1000,
      scheduleFrame: () => 1,
      cancelFrame: noop,
    });

    const tapRegion = (id: string) => {
      const region = app.getHitRegions().find((r) => r.id === id);
      assert.ok(region, `Expected hit region ${id}`);
      app.handleTap(region.x + region.w / 2, region.y + region.h / 2);
    };

    app.stepAndRender(1016);
    tapRegion('title_start');
    app.stepAndRender(1032);
    assert.equal(app.getStateSummary().mode, 'village');

    // Open War Relics workshop via Growth drawer & unlock Titan Aegis (cost 12 from initial 15 shards)
    tapRegion('dock_growth');
    app.stepAndRender(1040);
    tapRegion('top_relics');
    app.stepAndRender(1048);
    assert.equal(app.getStateSummary().modal, 'relics');

    tapRegion('relic_upg_titan_aegis');
    app.stepAndRender(1064);
    assert.equal(app.getStateSummary().village.equippedRelic, 'titan_aegis');
    assert.equal(app.getStateSummary().village.relicShards, 3);

    tapRegion('modal_close');
    app.stepAndRender(1080);

    // Open Attack -> Trial tab -> select arcane_surge -> launch Trial Stage 1
    tapRegion('dock_attack');
    app.stepAndRender(1096);
    tapRegion('atk_tab_trial');
    app.stepAndRender(1112);
    tapRegion('atk_bless_arcane_surge');
    app.stepAndRender(1128);
    tapRegion('atk_trial_1');
    app.stepAndRender(1144);

    const battle = app.getStateSummary().battle;
    assert.equal(app.getStateSummary().mode, 'battle');
    assert.ok(battle !== null);
    assert.equal(battle.isTrial, true);
    assert.equal(battle.trialBlessing, 'arcane_surge');
    assert.equal(battle.equippedRelicId, 'titan_aegis');

    // Select Target Flare card and tap battlefield center to launch flare
    tapRegion('bcard_flare');
    app.stepAndRender(1160);
    assert.equal(app.getStateSummary().battle?.selectedCard?.kind, 'flare');
    app.handleTap(422, 195);
    app.stepAndRender(1176);
    assert.ok(app.getStateSummary().battle?.activeFlare !== null);

    // End battle early & return home cleanly
    tapRegion('battle_end');
    app.stepAndRender(1192);
    assert.equal(app.getStateSummary().screen, 'gameover');
    tapRegion('battle_return_home');
    app.stepAndRender(1208);
    assert.equal(app.getStateSummary().mode, 'village');
  } finally {
    (globalThis as unknown as { wx?: unknown }).wx = prevWx;
  }
});

test('WechatMiniGameApp adapts Village HUD, modals, and Battle HUD cleanly across compact, notch, flagship, and tablet screens', () => {
  const wxMem = new Map<string, string>();
  const prevWx = (globalThis as unknown as { wx?: unknown }).wx;
  (globalThis as unknown as { wx?: unknown }).wx = {
    getStorageSync: (k: string) => wxMem.get(k) ?? '',
    setStorageSync: (k: string, v: string) => {
      wxMem.set(k, v);
    },
    removeStorageSync: (k: string) => {
      wxMem.delete(k);
    },
  };

  try {
    const noop = () => {};
    const baseMockCtx: Record<string, unknown> = {
      measureText: (s: string) => ({ width: s.length * 7 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      getLineDash: () => [],
    };
    const mockCtx = new Proxy(baseMockCtx, {
      get(target, prop: string) {
        if (prop in target) return target[prop];
        return noop;
      },
    }) as unknown as CanvasRenderingContext2D;

    const built = esbuild.buildSync({
      entryPoints: ['src/wechat/miniGameApp.ts'],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      loader: { '.png': 'text' },
    });
    const moduleObj = {
      exports: {} as { WechatMiniGameApp: typeof import('../wechat/miniGameApp').WechatMiniGameApp },
    };
    const fn = new Function('exports', 'require', 'module', built.outputFiles[0].text);
    fn(moduleObj.exports, () => ({}), moduleObj);
    const { WechatMiniGameApp } = moduleObj.exports;

    const profiles = [
      {
        name: 'Compact SE (568x320)',
        width: 568,
        height: 320,
        dpr: 2,
        safeLeft: 0,
        safeRight: 0,
        safeTop: 0,
        safeBottom: 0,
        menuReserveRight: 108,
      },
      {
        name: 'Notch iPhone (812x375)',
        width: 812,
        height: 375,
        dpr: 2,
        safeLeft: 47,
        safeRight: 47,
        safeTop: 0,
        safeBottom: 21,
        menuReserveRight: 112,
      },
      {
        name: 'Wide Flagship (932x430)',
        width: 932,
        height: 430,
        dpr: 2,
        safeLeft: 59,
        safeRight: 59,
        safeTop: 0,
        safeBottom: 21,
        menuReserveRight: 120,
      },
      {
        name: 'Tablet Landscape (1024x768)',
        width: 1024,
        height: 768,
        dpr: 2,
        safeLeft: 0,
        safeRight: 0,
        safeTop: 24,
        safeBottom: 20,
        menuReserveRight: 110,
      },
    ];

    const assertNoOverlap = (
      rects: Array<{ id: string; x: number; y: number; w: number; h: number }>,
      label: string
    ) => {
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i];
          const b = rects[j];
          const overlapX = a.x < b.x + b.w - 0.5 && a.x + a.w > b.x + 0.5;
          const overlapY = a.y < b.y + b.h - 0.5 && a.y + a.h > b.y + 0.5;
          assert.equal(
            overlapX && overlapY,
            false,
            `${label}: "${a.id}" overlapped "${b.id}"`
          );
        }
      }
    };

    const assertInSafeBox = (
      r: { id: string; x: number; y: number; w: number; h: number },
      vp: (typeof profiles)[number],
      maxRight: number,
      label: string
    ) => {
      assert.ok(r.x >= vp.safeLeft - 0.5, `${label} ${r.id} x=${r.x} < safeLeft=${vp.safeLeft}`);
      assert.ok(r.x + r.w <= maxRight + 0.5, `${label} ${r.id} right=${r.x + r.w} > ${maxRight}`);
      assert.ok(r.y >= vp.safeTop - 0.5, `${label} ${r.id} y=${r.y} < safeTop=${vp.safeTop}`);
      assert.ok(
        r.y + r.h <= vp.height - vp.safeBottom + 0.5,
        `${label} ${r.id} bottom=${r.y + r.h} > ${vp.height - vp.safeBottom}`
      );
    };

    const app = new WechatMiniGameApp({
      ...profiles[0],
      ctx: mockCtx,
      nowMs: () => 1_700_000_000_000,
      nowPerf: () => 1000,
      scheduleFrame: () => 1,
      cancelFrame: noop,
    });

    app.stepAndRender(1016);
    const startBtn = app.getHitRegions().find((r) => r.id === 'title_start');
    assert.ok(startBtn);
    app.handleTap(startBtn.x + startBtn.w / 2, startBtn.y + startBtn.h / 2);

    let tick = 1032;
    const dockIds = [
      'dock_attack',
      'dock_barracks',
      'dock_clan_hub',
      'dock_growth',
      'dock_missions',
      'dock_more',
      'dock_collect',
      'dock_shop',
    ];
    const cameraRailIds = ['dock_zoom_in', 'dock_zoom_out', 'dock_center'];
    const drawerGroups: Array<{ trigger: string; items: string[] }> = [
      { trigger: 'dock_clan_hub', items: ['dock_clan', 'dock_clan_war'] },
      { trigger: 'dock_growth', items: ['top_lab', 'top_heroes', 'top_relics'] },
      { trigger: 'dock_more', items: ['top_guide', 'top_replays', 'dock_night_raid'] },
    ];

    for (const vp of profiles) {
      app.updateViewport(vp);
      tick += 16;
      app.stepAndRender(tick);
      const hits = app.getHitRegions();
      const capsuleLimit = vp.width - vp.menuReserveRight;
      const safeRightEdge = vp.width - vp.safeRight;

      const topControls = ['hud_mute', 'hud_settings'].map((id) => {
        const reg = hits.find((h) => h.id === id);
        assert.ok(reg, `${vp.name}: expected ${id} to render`);
        assertInSafeBox(reg, vp, capsuleLimit, vp.name);
        return reg;
      });
      assertNoOverlap(topControls, `${vp.name} top controls`);

      const dockControls = dockIds.map((id) => {
        const reg = hits.find((h) => h.id === id);
        assert.ok(reg, `${vp.name}: expected ${id} to render`);
        assertInSafeBox(reg, vp, safeRightEdge, vp.name);
        return reg;
      });
      assertNoOverlap(dockControls, `${vp.name} bottom dock`);
      for (let i = 1; i < dockControls.length; i++) {
        assert.ok(
          dockControls[i - 1].x < dockControls[i].x,
          `${vp.name}: expected ${dockControls[i - 1].id} to sit left of ${dockControls[i].id}`
        );
      }

      const railControls = cameraRailIds.map((id) => {
        const reg = hits.find((h) => h.id === id);
        assert.ok(reg, `${vp.name}: expected ${id} to render`);
        assertInSafeBox(reg, vp, safeRightEdge, vp.name);
        return reg;
      });
      assertNoOverlap([...dockControls, ...railControls], `${vp.name} dock + camera rail`);

      // Verify consolidated popover drawers open cleanly within safe bounds and close via backdrop
      for (const group of drawerGroups) {
        const trig = app.getHitRegions().find((h) => h.id === group.trigger)!;
        assert.ok(trig, `${vp.name}: missing drawer trigger ${group.trigger}`);
        app.handleTap(trig.x + trig.w / 2, trig.y + trig.h / 2);
        tick += 16;
        app.stepAndRender(tick);

        const dHits = app.getHitRegions();
        const backdrop = dHits.find((h) => h.id === 'drawer_backdrop');
        assert.ok(backdrop, `${vp.name} ${group.trigger}: expected drawer_backdrop`);
        const drawerRects = group.items.map((id) => {
          const r = dHits.find((h) => h.id === id);
          assert.ok(r, `${vp.name} ${group.trigger}: expected drawer item ${id}`);
          assertInSafeBox(r, vp, safeRightEdge, `${vp.name} ${group.trigger}`);
          return r;
        });
        assertNoOverlap([...drawerRects, ...dockControls, ...railControls], `${vp.name} ${group.trigger} popover`);

        // Close drawer via tapping empty top-center area (hits drawer_backdrop)
        app.handleTap(vp.safeLeft + 4, vp.height / 2);
        tick += 16;
        app.stepAndRender(tick);
        assert.equal(
          app.getHitRegions().some((h) => h.id === 'drawer_backdrop'),
          false,
          `${vp.name} ${group.trigger}: drawer_backdrop should close on outside tap`
        );
      }

      // Verify modals stay strictly inside safe bounds (from direct dock, drawer, and top system capsule)
      const modalChecks: Array<{ triggerId: string; drawerTrigger?: string }> = [
        { triggerId: 'dock_shop' },
        { triggerId: 'top_relics', drawerTrigger: 'dock_growth' },
        { triggerId: 'hud_settings' },
      ];
      for (const mc of modalChecks) {
        if (mc.drawerTrigger) {
          const dTrig = app.getHitRegions().find((h) => h.id === mc.drawerTrigger)!;
          app.handleTap(dTrig.x + dTrig.w / 2, dTrig.y + dTrig.h / 2);
          tick += 16;
          app.stepAndRender(tick);
        }
        const trig = app.getHitRegions().find((h) => h.id === mc.triggerId)!;
        app.handleTap(trig.x + trig.w / 2, trig.y + trig.h / 2);
        tick += 16;
        app.stepAndRender(tick);

        const mHits = app.getHitRegions();
        const modalBox = mHits.find((h) => h.id === 'modal_body_guard');
        assert.ok(modalBox, `${vp.name} ${mc.triggerId} modal_body_guard missing`);
        assertInSafeBox(modalBox, vp, safeRightEdge, `${vp.name} ${mc.triggerId}`);

        const closeBtn = mHits.find((h) => h.id === 'modal_close')!;
        assert.ok(closeBtn);
        assertInSafeBox(closeBtn, vp, safeRightEdge, `${vp.name} ${mc.triggerId}`);
        app.handleTap(closeBtn.x + closeBtn.w / 2, closeBtn.y + closeBtn.h / 2);
        tick += 16;
        app.stepAndRender(tick);
      }
    }

    // Also verify Battle HUD card dock & battle_end across all profiles
    const atkTrigger = app.getHitRegions().find((h) => h.id === 'dock_attack')!;
    app.handleTap(atkTrigger.x + atkTrigger.w / 2, atkTrigger.y + atkTrigger.h / 2);
    tick += 16;
    app.stepAndRender(tick);
    const trialTab = app.getHitRegions().find((h) => h.id === 'atk_tab_trial')!;
    app.handleTap(trialTab.x + trialTab.w / 2, trialTab.y + trialTab.h / 2);
    tick += 16;
    app.stepAndRender(tick);
    const trialStart = app.getHitRegions().find((h) => h.id === 'atk_trial_1')!;
    app.handleTap(trialStart.x + trialStart.w / 2, trialStart.y + trialStart.h / 2);

    for (const vp of profiles) {
      app.updateViewport(vp);
      tick += 16;
      app.stepAndRender(tick);
      const bHits = app.getHitRegions();
      const endBtn = bHits.find((h) => h.id === 'battle_end');
      assert.ok(endBtn, `${vp.name}: battle_end missing`);
      assertInSafeBox(endBtn, vp, vp.width - vp.menuReserveRight, `${vp.name} battle`);

      const cards = bHits.filter((h) => h.id.startsWith('bcard_'));
      assert.ok(cards.length >= 2, `${vp.name}: expected deployment cards`);
      for (const c of cards) {
        assertInSafeBox(c, vp, vp.width - vp.safeRight, `${vp.name} battle card`);
      }
      assertNoOverlap(cards, `${vp.name} battle cards`);

      const spdBtn = bHits.find((h) => h.id === 'battle_speed');
      assert.ok(spdBtn, `${vp.name}: battle_speed missing`);
      assertInSafeBox(spdBtn, vp, vp.width - vp.menuReserveRight, `${vp.name} battle_speed`);
      assertNoOverlap([spdBtn, endBtn], `${vp.name} speed vs end`);
      assert.ok(bHits.some((h) => h.id === 'bcard_warcry'), `${vp.name}: bcard_warcry missing`);
    }
  } finally {
    (globalThis as unknown as { wx?: unknown }).wx = prevWx;
  }
});

test('Enemy garrison deploys on perimeter breach and engages attackers in bidirectional duels', () => {
  let v = createInitialVillage();
  v = {
    ...v,
    army: { ...v.army, barbarian: 8, archer: 6, valkyrie: 2, giant: 0 },
    troopLevels: { ...v.troopLevels, barbarian: 3, archer: 3, valkyrie: 2 },
  };
  const stage2 = CAMPAIGN_STAGES[1];
  const battle = createBattleState({
    targetName: stage2.name,
    targetTH: stage2.recommendedTH,
    isCampaign: true,
    campaignStageId: stage2.id,
    rewardGold: stage2.rewardGold,
    rewardElixir: stage2.rewardElixir,
    layout: stage2.buildings,
    playerVillage: v,
  });

  assert.ok((battle.enemyGarrison?.length ?? 0) >= 3);
  assert.ok(battle.enemyGarrisonAnchor !== undefined);
  assert.equal(battle.enemyGarrisonReleased, false);

  const anchor = battle.enemyGarrisonAnchor!;
  // Find a valid deployment point near perimeter/garrison anchor
  let spawnPt = { gx: 0, gy: 0 };
  let bestDist = Infinity;
  for (let gx = -1; gx <= GRID_SIZE + 1; gx += 0.5) {
    for (let gy = -1; gy <= GRID_SIZE + 1; gy += 0.5) {
      if (!isValidDeployPoint(gx, gy, battle.buildings)) continue;
      const d = Math.hypot(gx - anchor.gx, gy - anchor.gy);
      if (d < bestDist) {
        bestDist = d;
        spawnPt = { gx, gy };
      }
    }
  }

  battle.selectedCard = { kind: 'troop', type: 'valkyrie' };
  const dep = deployCardAt(battle, spawnPt.gx, spawnPt.gy);
  assert.equal(dep.deployed, true);
  battle.selectedCard = { kind: 'troop', type: 'barbarian' };
  for (let i = 0; i < 6; i++) deployCardAt(battle, spawnPt.gx, spawnPt.gy);
  battle.selectedCard = { kind: 'troop', type: 'archer' };
  for (let i = 0; i < 4; i++) deployCardAt(battle, spawnPt.gx, spawnPt.gy);

  // Step until garrison is released by breach or destruction
  for (let i = 0; i < 200 && !battle.enemyGarrisonReleased; i++) {
    stepBattle(battle, 0.05);
  }
  assert.equal(battle.enemyGarrisonReleased, true);
  const spawnedDefenders = battle.troops.filter((t) => t.id.startsWith('def_cc_'));
  assert.equal(spawnedDefenders.length, battle.enemyGarrison!.length);

  // Step combat forward until defenders and attackers exchange blows
  let sawDefenderDamaged = false;
  let sawAttackerDamaged = false;
  let sawDefenderKilled = false;
  for (let i = 0; i < 400; i++) {
    stepBattle(battle, 0.05);
    const defs = battle.troops.filter((t) => t.id.startsWith('def_cc_'));
    const atks = battle.troops.filter((t) => !t.defendingTeam);
    if (defs.some((d) => d.hp < d.maxHp)) sawDefenderDamaged = true;
    if (atks.some((a) => a.hp < a.maxHp)) sawAttackerDamaged = true;
    if (defs.every((d) => d.dead)) {
      sawDefenderKilled = true;
      break;
    }
    if (battle.phase === 'ended') break;
  }

  assert.equal(sawDefenderDamaged, true);
  assert.equal(sawAttackerDamaged, true);
  assert.equal(sawDefenderKilled, true);
  assert.ok((battle.momentum ?? 0) > 0);
});

test('Town Hall core overload activates at <= 50% HP and boosts nearby defense fire rate', () => {
  const v = createInitialVillage();
  const layout: VillageState['buildings'] = [
    { id: 'th', type: 'town_hall', level: 3, gx: 10, gy: 10 },
    { id: 'c_near', type: 'cannon', level: 2, gx: 6, gy: 10 },
    { id: 'c_far', type: 'cannon', level: 2, gx: 0, gy: 0 },
    { id: 'gm1', type: 'gold_mine', level: 1, gx: 15, gy: 10 },
    { id: 'gm2', type: 'gold_mine', level: 1, gx: 15, gy: 14 },
    { id: 'ec1', type: 'elixir_collector', level: 1, gx: 10, gy: 15 },
  ];
  const battle = createBattleState({
    targetName: 'Core Base',
    targetTH: 3,
    isCampaign: false,
    rewardGold: 500,
    rewardElixir: 500,
    layout,
    playerVillage: v,
  });

  battle.phase = 'fighting';
  battle.selectedCard = { kind: 'troop', type: 'barbarian' };
  const nearTh = battle.buildings.find((b) => b.type === 'town_hall')!;
  const nearCannon = battle.buildings.find((b) => b.type === 'cannon' && b.gx === 6)!;
  const farCannon = battle.buildings.find((b) => b.type === 'cannon' && b.gx === 0)!;

  // Verify distance assumptions
  const thCx = nearTh.gx + nearTh.size / 2;
  const thCy = nearTh.gy + nearTh.size / 2;
  const cNearDist = Math.hypot(nearCannon.gx + nearCannon.size / 2 - thCx, nearCannon.gy + nearCannon.size / 2 - thCy);
  const cFarDist = Math.hypot(farCannon.gx + farCannon.size / 2 - thCx, farCannon.gy + farCannon.size / 2 - thCy);
  assert.ok(cNearDist <= TH_OVERLOAD_RADIUS);
  assert.ok(cFarDist > TH_OVERLOAD_RADIUS);

  // Pre-set TH HP just above 50% and drop an attacker beside it
  nearTh.hp = Math.floor(nearTh.maxHp * 0.51) + 5;
  battle.troops.push(
    {
      id: 'atk_th',
      type: 'barbarian',
      x: nearTh.gx - 0.3,
      y: nearTh.gy + 1.5,
      hp: 5000,
      maxHp: 5000,
      isAir: false,
      targetId: nearTh.id,
      attackCooldown: 0,
      walkPhase: 0,
      facingX: 1,
      facingY: 0,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      level: 3,
    },
    {
      id: 'atk_far',
      type: 'giant',
      x: 3.5,
      y: 1.5,
      hp: 5000,
      maxHp: 5000,
      isAir: false,
      targetId: farCannon.id,
      attackCooldown: 5,
      walkPhase: 0,
      facingX: -1,
      facingY: 0,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 0,
      healTimer: 0,
      level: 1,
    }
  );

  for (let i = 0; i < 400 && !battle.thOverloadTriggered; i++) {
    stepBattle(battle, 0.05);
  }
  assert.equal(battle.thOverloadTriggered, true);
  assert.ok((battle.defenseOverdriveTimer ?? 0) > 0);
  assert.ok(battle.combatBanner?.text.includes('超载'));

  // Let cannons wind up and fire once under overdrive
  nearCannon.attackCooldown = 0;
  nearCannon.windupTimer = 0.01;
  farCannon.attackCooldown = 0;
  farCannon.windupTimer = 0.01;
  stepBattle(battle, 0.05);

  const cannonBaseCd = BUILDING_CATALOG.cannon.levels[1].attackSpeed ?? 0.8;
  assert.ok(nearCannon.attackCooldown < cannonBaseCd * 0.8);
  assert.ok(Math.abs(farCannon.attackCooldown - cannonBaseCd) < 0.02);
});

test('Combo momentum charges War Cry, buffs & shields troops, and replays deterministically', () => {
  let v = createInitialVillage();
  v = {
    ...v,
    army: { ...v.army, barbarian: 12, archer: 8, giant: 0 },
    troopLevels: { ...v.troopLevels, barbarian: 2, archer: 2 },
  };
  const layout: VillageState['buildings'] = [
    { id: 'th', type: 'town_hall', level: 2, gx: 11, gy: 11 },
    { id: 'gm1', type: 'gold_mine', level: 1, gx: 6, gy: 6 },
    { id: 'gm2', type: 'gold_mine', level: 1, gx: 6, gy: 10 },
    { id: 'ec1', type: 'elixir_collector', level: 1, gx: 6, gy: 14 },
    { id: 'ec2', type: 'elixir_collector', level: 1, gx: 10, gy: 6 },
    { id: 'ec3', type: 'elixir_collector', level: 1, gx: 14, gy: 6 },
    { id: 'can1', type: 'cannon', level: 1, gx: 16, gy: 16 },
    { id: 'at1', type: 'archer_tower', level: 1, gx: 16, gy: 11 },
    { id: 'bh1', type: 'builders_hut', level: 1, gx: 16, gy: 6 },
    { id: 'gs1', type: 'gold_storage', level: 1, gx: 11, gy: 16 },
  ];

  const battle = createBattleState({
    targetName: 'Momentum Base',
    targetTH: 2,
    isCampaign: false,
    rewardGold: 400,
    rewardElixir: 400,
    layout,
    playerVillage: v,
  });

  // Should reject War Cry below 100 momentum
  const failCry = activateBattleWarCry(battle);
  assert.equal(failCry.deployed, false);

  battle.selectedCard = { kind: 'troop', type: 'barbarian' };
  for (let i = 0; i < 4; i++) deployCardAt(battle, 4, 6);
  for (let i = 0; i < 4; i++) deployCardAt(battle, 4, 10);
  for (let i = 0; i < 4; i++) deployCardAt(battle, 10, 4);
  battle.selectedCard = { kind: 'troop', type: 'archer' };
  for (let i = 0; i < 4; i++) deployCardAt(battle, 4, 14);
  for (let i = 0; i < 4; i++) deployCardAt(battle, 14, 4);

  let cried = false;
  for (let i = 0; i < 800 && battle.phase !== 'ended'; i++) {
    stepBattle(battle, 0.05);
    if (!cried && (battle.momentum ?? 0) >= 100) {
      const cryRes = activateBattleWarCry(battle);
      assert.equal(cryRes.deployed, true);
      cried = true;
      assert.equal(battle.momentum, 0);
      const aliveAtks = battle.troops.filter((t) => !t.dead && !t.defendingTeam);
      assert.ok(aliveAtks.length > 0);
      assert.ok(aliveAtks.every((t) => (t.warCryTimer ?? 0) > 0 && (t.shieldHp ?? 0) >= WAR_CRY_SHIELD_HP));
    }
  }

  assert.equal(cried, true);
  assert.ok((battle.maxCombo ?? 0) >= 2);
  assert.ok(battle.replayEvents.some((ev) => ev.kind === 'warcry'));

  finalizeBattle(battle, true);
  const replay = buildReplayFromBattle(battle);
  const playback = createReplayPlayback(replay, 2);
  for (let i = 0; i < 1200 && playback.battle.phase !== 'ended'; i++) {
    stepReplayPlayback(playback, 0.05);
  }

  assert.equal(playback.battle.stars, battle.stars);
  assert.equal(playback.battle.destructionPercent, battle.destructionPercent);
  assert.ok(playback.battle.replayEvents.some((ev) => ev.kind === 'warcry'));
});

test('WechatMiniGameApp supports 1x/2x battle speed, War Cry trigger, and hold-to-deploy gesture', () => {
  const wxMem = new Map<string, string>();
  const prevWx = (globalThis as unknown as { wx?: unknown }).wx;
  (globalThis as unknown as { wx?: unknown }).wx = {
    getStorageSync: (k: string) => wxMem.get(k) ?? '',
    setStorageSync: (k: string, v: string) => {
      wxMem.set(k, v);
    },
    removeStorageSync: (k: string) => {
      wxMem.delete(k);
    },
  };

  try {
    const noop = () => {};
    const baseMockCtx: Record<string, unknown> = {
      measureText: (s: string) => ({ width: s.length * 8 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      getLineDash: () => [],
    };
    const mockCtx = new Proxy(baseMockCtx, {
      get(target, prop: string) {
        if (prop in target) return target[prop];
        return noop;
      },
    }) as unknown as CanvasRenderingContext2D;

    const built = esbuild.buildSync({
      entryPoints: ['src/wechat/miniGameApp.ts'],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      loader: { '.png': 'text' },
    });
    const moduleObj = {
      exports: {} as { WechatMiniGameApp: typeof import('../wechat/miniGameApp').WechatMiniGameApp },
    };
    const fn = new Function('exports', 'require', 'module', built.outputFiles[0].text);
    fn(moduleObj.exports, () => ({}), moduleObj);
    const { WechatMiniGameApp } = moduleObj.exports;

    const app = new WechatMiniGameApp({
      width: 844,
      height: 390,
      dpr: 1,
      safeLeft: 0,
      safeRight: 0,
      safeTop: 0,
      safeBottom: 0,
      ctx: mockCtx,
      nowMs: () => 1_700_000_000_000,
      nowPerf: () => 1000,
      scheduleFrame: () => 1,
      cancelFrame: noop,
    });

    const tapRegion = (id: string) => {
      const region = app.getHitRegions().find((r) => r.id === id);
      assert.ok(region, `Expected hit region ${id}`);
      app.handleTap(region.x + region.w / 2, region.y + region.h / 2);
    };

    let t = 1016;
    app.stepAndRender(t);
    tapRegion('title_start');
    t += 16;
    app.stepAndRender(t);

    tapRegion('dock_attack');
    t += 16;
    app.stepAndRender(t);
    tapRegion('atk_tab_trial');
    t += 16;
    app.stepAndRender(t);
    tapRegion('atk_trial_1');
    t += 16;
    app.stepAndRender(t);

    assert.equal(app.getStateSummary().mode, 'battle');

    // Toggle 1x -> 2x speed and verify simulation advances faster per frame
    tapRegion('battle_speed');
    t += 16;
    app.stepAndRender(t);
    const beforeElapsed = app.getStateSummary().battle!.elapsedSec;
    // Start fighting with a flare tap on the right edge first or deploy via hold gesture
    // Hold-to-deploy on outer edge (top-left grass outside buildings)
    app.handleTouchStart([{ id: 1, x: 110, y: 185 }]);
    for (let i = 0; i < 16; i++) {
      t += 45;
      app.stepAndRender(t);
    }
    app.handleTouchEnd([{ id: 1, x: 110, y: 185 }]);

    const afterHoldBattle = app.getStateSummary().battle!;
    const totalDeployed = Object.values(afterHoldBattle.troopsDeployed).reduce((a, b) => a + b, 0);
    assert.ok(totalDeployed >= 2, `Expected hold-to-deploy to spawn >= 2 troops, got ${totalDeployed}`);
    assert.ok(afterHoldBattle.elapsedSec > beforeElapsed);

    // Charge War Cry momentum to 100 and trigger via bcard_warcry
    afterHoldBattle.momentum = 100;
    t += 16;
    app.stepAndRender(t);
    tapRegion('bcard_warcry');
    t += 16;
    app.stepAndRender(t);
    assert.equal(app.getStateSummary().battle!.momentum, 0);
    assert.ok(app.getStateSummary().battle!.replayEvents.some((ev) => ev.kind === 'warcry'));
  } finally {
    (globalThis as unknown as { wx?: unknown }).wx = prevWx;
  }
});

test('Roguelike Expedition: linear 6-floor progression without blessing/branch choices, troop carryover, defeat retry vs wipeout, and Boss victory', () => {
  // Start with empty village army to verify starter pack + initial selectedCard
  let v = createInitialVillage();
  v = {
    ...v,
    army: { barbarian: 0, archer: 0, giant: 0, goblin: 0, wall_breaker: 0, balloon: 0, minion: 0, hog_rider: 0, valkyrie: 0 },
    spells: { heal: 1, rage: 1, lightning: 0, jump: 0, freeze: 0 },
  };
  v = startExpeditionRun(v, 101);
  assert.ok(v.expeditionState);
  assert.equal(v.expeditionState.floorOrder.length, 6);
  for (const floorIds of v.expeditionState.floorOrder) {
    assert.equal(floorIds.length, 1, 'Each floor should have a single direct combat node without path branches');
  }
  assert.equal(v.expeditionState.expeditionArmy.barbarian, 20);
  assert.equal(v.expeditionState.expeditionArmy.archer, 15);
  assert.equal(v.expeditionState.expeditionArmy.giant, 4);
  assert.equal(v.expeditionState.nodes['node_0_0'].available, true);
  assert.equal(v.expeditionState.nodes['node_1_0'].available, false);

  // Launch Floor 1 expedition battle
  const node0 = v.expeditionState.nodes['node_0_0'];
  const battle = createBattleState({
    targetName: node0.name,
    targetTH: node0.targetTH,
    isCampaign: false,
    rewardGold: node0.rewardGold,
    rewardElixir: node0.rewardElixir,
    rewardDarkElixir: node0.rewardDarkElixir,
    layout: node0.layout,
    playerVillage: v,
    isExpedition: true,
    expeditionNodeId: node0.id,
    expeditionRewardDust: node0.rewardDust,
  });

  // Starter troops must be auto-selected even when village army was empty
  assert.deepEqual(battle.selectedCard, { kind: 'troop', type: 'barbarian' });
  assert.equal(battle.availableTroops.barbarian, 20);

  // Deploy 5 barbarians and 1 heal spell; let all 5 deployed barbarians survive
  battle.selectedCard = { kind: 'troop', type: 'barbarian' };
  for (let i = 0; i < 5; i++) {
    const dep = deployCardAt(battle, 1 + i, 2);
    assert.equal(dep.deployed, true);
  }
  battle.selectedCard = { kind: 'spell', type: 'heal' };
  const spDep = deployCardAt(battle, 10, 10);
  assert.equal(spDep.deployed, true);

  // Destroy all buildings to win Floor 1
  for (const b of battle.buildings) {
    b.hp = 0;
    b.destroyed = true;
  }
  battle.stars = 3;
  battle.destructionPercent = 100;
  battle.townHallDestroyed = true;

  const res = finalizeBattle(battle);
  assert.equal(res.victory, true);
  assert.equal(res.trophyDelta, 0);
  assert.equal(res.rewardDust, node0.rewardDust);
  assert.equal(res.expeditionSurvivingTroops?.barbarian, 20);
  assert.equal(res.expeditionSurvivingSpells?.heal, 0);

  v = applyExpeditionBattleResult(v, res);
  assert.equal(v.expeditionDust, node0.rewardDust);
  assert.equal(v.expeditionState!.expeditionArmy.barbarian, 20);
  assert.equal(v.expeditionState!.totalFloorsCleared, 1);
  assert.equal(v.expeditionState!.currentFloor, 1);
  assert.equal(v.expeditionState!.nodes['node_0_0'].cleared, true);
  assert.equal(v.expeditionState!.nodes['node_0_0'].available, false);
  assert.equal(v.expeditionState!.nodes['node_1_0'].available, true);
  assert.equal(v.expeditionState!.pendingBlessingChoices, undefined, 'No blessing selection modal should trigger');
  assert.equal(getNextExpeditionChallengeNode(v.expeditionState)?.id, 'node_1_0');

  // Clear floors 2 and 3 linearly
  for (const nodeId of ['node_1_0', 'node_2_0']) {
    const n = v.expeditionState!.nodes[nodeId];
    v = applyExpeditionBattleResult(v, {
      victory: true,
      stars: 3,
      destructionPercent: 100,
      townHallDestroyed: true,
      lootGold: n.rewardGold,
      lootElixir: n.rewardElixir,
      trophyDelta: 0,
      troopsDeployed: { barbarian: 4 },
      spellsUsed: {},
      durationSec: 22,
      targetName: n.name,
      isExpedition: true,
      expeditionNodeId: n.id,
      rewardDust: n.rewardDust,
      expeditionSurvivingTroops: { ...v.expeditionState!.expeditionArmy },
      expeditionSurvivingSpells: { ...v.expeditionState!.expeditionSpells },
    });
    assert.equal(v.expeditionState!.pendingBlessingChoices, undefined);
  }
  assert.equal(getNextExpeditionChallengeNode(v.expeditionState)?.id, 'node_3_0');

  // Defeat with remaining troops keeps node available for retry
  const f4Node = v.expeditionState!.nodes['node_3_0'];
  const retryRes = {
    victory: false,
    stars: 0,
    destructionPercent: 25,
    townHallDestroyed: false,
    lootGold: 0,
    lootElixir: 0,
    trophyDelta: 0,
    troopsDeployed: { barbarian: 2 },
    spellsUsed: {},
    durationSec: 20,
    targetName: f4Node.name,
    isExpedition: true,
    expeditionNodeId: f4Node.id,
    expeditionSurvivingTroops: { ...v.expeditionState!.expeditionArmy, barbarian: 18 },
    expeditionSurvivingSpells: { ...v.expeditionState!.expeditionSpells },
  };
  v = applyExpeditionBattleResult(v, retryRes);
  assert.equal(v.expeditionState!.failed, false);
  assert.equal(v.expeditionState!.nodes['node_3_0'].available, true, 'Defeat with surviving troops allows retry');

  // Wipeout defeat (0 troops & no usable hero) marks failed = true
  const wipeoutRes = {
    ...retryRes,
    expeditionSurvivingTroops: { barbarian: 0, archer: 0, giant: 0, goblin: 0, wall_breaker: 0, balloon: 0, minion: 0, hog_rider: 0, valkyrie: 0 },
    heroKingDeployed: true,
    heroKingRemainingHpPercent: 0,
    heroQueenDeployed: true,
    heroQueenRemainingHpPercent: 0,
  };
  const failedV = applyExpeditionBattleResult(v, wipeoutRes);
  assert.equal(failedV.expeditionState!.failed, true);

  // Clear Floor 4, Floor 5, and Floor 6 Boss
  for (const nodeId of ['node_3_0', 'node_4_0', 'node_5_0']) {
    const n = v.expeditionState!.nodes[nodeId];
    assert.equal(n.available, true);
    v = applyExpeditionBattleResult(v, {
      victory: true,
      stars: 3,
      destructionPercent: 100,
      townHallDestroyed: true,
      lootGold: n.rewardGold,
      lootElixir: n.rewardElixir,
      trophyDelta: 0,
      troopsDeployed: { barbarian: 5 },
      spellsUsed: {},
      durationSec: 40,
      targetName: n.name,
      isExpedition: true,
      expeditionNodeId: n.id,
      rewardDust: n.rewardDust,
      expeditionSurvivingTroops: { ...v.expeditionState!.expeditionArmy },
      expeditionSurvivingSpells: { ...v.expeditionState!.expeditionSpells },
    });
  }
  assert.equal(v.expeditionState!.completed, true);
  assert.equal(v.expeditionState!.pendingBlessingChoices, undefined);
  assert.equal(getNextExpeditionChallengeNode(v.expeditionState), null);

  v = abandonExpeditionRun(v);
  assert.equal(v.expeditionState, undefined);
});

test('Hero Equipment Workshop & Dual Hero Synergy: craft/upgrade/equip passives, synergy activation, and deterministic replay', () => {
  let v = createInitialVillage();
  v = {
    ...v,
    expeditionDust: 200,
    buildings: [
      ...v.buildings,
      { id: 'b_king_altar_1', type: 'barbarian_king_altar', gx: 6, gy: 6, level: 2 },
      { id: 'b_queen_altar_1', type: 'archer_queen_altar', gx: 20, gy: 6, level: 2 },
    ],
  };

  // Unlock Rage Cleaver (60 dust) and Shadow Crossbow (60 dust) -> auto-equipped
  const checkCleaver = canUnlockOrUpgradeEquipment(v, 'rage_cleaver');
  assert.equal(checkCleaver.can, true);
  assert.equal(checkCleaver.cost, HERO_EQUIPMENT_CATALOG.rage_cleaver.craftCostDust);

  v = unlockOrUpgradeEquipment(v, 'rage_cleaver');
  v = unlockOrUpgradeEquipment(v, 'shadow_crossbow');
  assert.equal(v.expeditionDust, 80);
  assert.equal(v.heroEquipment?.equippedKing?.weapon, 'rage_cleaver');
  assert.equal(v.heroEquipment?.equippedQueen?.weapon, 'shadow_crossbow');

  // Upgrade Rage Cleaver to Lv.2 (cost 40 dust)
  v = unlockOrUpgradeEquipment(v, 'rage_cleaver');
  assert.equal(v.heroEquipment?.unlockedEquipment.rage_cleaver?.level, 2);
  assert.equal(v.expeditionDust, 40);

  const kingPassives = getHeroEquipmentPassives(v.heroEquipment, 'barbarian_king');
  assert.equal(kingPassives.hasRageCleaver, true);
  assert.equal(kingPassives.cleaverLevel, 2);
  assert.ok(kingPassives.dpsMult > 1.25);

  // Unequip and re-equip works
  v = unequipHeroItem(v, 'barbarian_king', 'weapon');
  assert.equal(v.heroEquipment?.equippedKing?.weapon, undefined);
  v = equipHeroItem(v, 'barbarian_king', 'rage_cleaver');
  assert.equal(v.heroEquipment?.equippedKing?.weapon, 'rage_cleaver');

  // Spawn battle with both King & Queen and activate Dual Hero Synergy
  const stage = CAMPAIGN_STAGES[0];
  const battle = createBattleState({
    targetName: stage.name,
    targetTH: stage.recommendedTH,
    isCampaign: true,
    campaignStageId: stage.id,
    rewardGold: stage.rewardGold,
    rewardElixir: stage.rewardElixir,
    layout: stage.buildings,
    playerVillage: v,
  });

  battle.selectedCard = { kind: 'hero', heroType: 'barbarian_king' };
  assert.equal(deployCardAt(battle, 2, 2).deployed, true);
  battle.selectedCard = { kind: 'hero', heroType: 'archer_queen' };
  assert.equal(deployCardAt(battle, 4, 2).deployed, true);

  battle.dualHeroSynergyCharge = DUAL_HERO_SYNERGY_CHARGE_MAX;
  const pools = createVFXPools();
  const syn = activateDualHeroSynergy(battle, pools);
  assert.equal(syn.activated, true);
  assert.equal(battle.dualHeroSynergyCharge, 0);
  assert.equal(battle.dualHeroSynergyUsedCount, 1);
  assert.ok((battle.dualHeroSynergyActiveTimer ?? 0) > 0);
  assert.ok(battle.replayEvents.some((ev) => ev.kind === 'dual_synergy'));

  // Verify deterministic replay executes dual_synergy cleanly
  const replay = buildReplayFromBattle(battle, 1_700_000_020_000);
  const playback = createReplayPlayback(replay, 1);
  const pbPools = createVFXPools();
  while (!playback.finished && playback.cursor < replay.events.length) {
    stepReplayPlayback(playback, 0.25, pbPools);
  }
  assert.equal(playback.battle.dualHeroSynergyUsedCount, 1);
});

test('WechatMiniGameApp: opens Expedition from more drawer, launches Floor 1 battle, and returns to expedition map', () => {
  const storage = new Map<string, string>();
  const prevWx = (globalThis as unknown as { wx?: unknown }).wx;
  const noop = () => {};
  const mockCtx = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'measureText') return (txt: string) => ({ width: (txt?.length ?? 0) * 7 });
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
          return () => ({ addColorStop: noop });
        }
        return noop;
      },
      set() {
        return true;
      },
    }
  ) as unknown as CanvasRenderingContext2D;

  (globalThis as unknown as { wx: unknown }).wx = {
    getStorageSync: (k: string) => storage.get(k) ?? '',
    setStorageSync: (k: string, val: string) => storage.set(k, val),
    removeStorageSync: (k: string) => storage.delete(k),
  };

  try {
    const built = esbuild.buildSync({
      entryPoints: ['src/wechat/miniGameApp.ts'],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      loader: { '.png': 'text' },
    });
    const moduleObj = {
      exports: {} as { WechatMiniGameApp: typeof import('../wechat/miniGameApp').WechatMiniGameApp },
    };
    const fn = new Function('exports', 'require', 'module', built.outputFiles[0].text);
    fn(moduleObj.exports, () => ({}), moduleObj);
    const { WechatMiniGameApp } = moduleObj.exports;

    const app = new WechatMiniGameApp({
      width: 844,
      height: 390,
      dpr: 1,
      safeLeft: 0,
      safeRight: 0,
      safeTop: 0,
      safeBottom: 0,
      ctx: mockCtx,
      nowMs: () => 1_700_000_000_000,
      nowPerf: () => 1000,
      scheduleFrame: () => 1,
      cancelFrame: noop,
    });

    const tapRegion = (id: string) => {
      const region = app.getHitRegions().find((r) => r.id === id);
      assert.ok(region, `Expected hit region ${id}`);
      app.handleTap(region.x + region.w / 2, region.y + region.h / 2);
    };

    let t = 1016;
    app.stepAndRender(t);
    tapRegion('title_start');
    t += 16;
    app.stepAndRender(t);

    // Open "更多" drawer -> "地牢远征"
    tapRegion('dock_more');
    t += 16;
    app.stepAndRender(t);
    tapRegion('dock_expedition');
    t += 16;
    app.stepAndRender(t);
    assert.equal(app.getStateSummary().modal, 'expedition');

    // Start expedition run -> enter Floor 1 node_0_0
    tapRegion('exp_start_run');
    t += 16;
    app.stepAndRender(t);
    assert.ok(app.getStateSummary().village.expeditionState);

    tapRegion('exp_node_node_0_0');
    t += 16;
    app.stepAndRender(t);
    assert.equal(app.getStateSummary().mode, 'battle');
    assert.equal(app.getStateSummary().battle?.isExpedition, true);
    assert.equal(app.getStateSummary().battle?.expeditionNodeId, 'node_0_0');

    // Win battle via end early after 3 stars
    const b = app.getStateSummary().battle!;
    for (const bld of b.buildings) {
      bld.hp = 0;
      bld.destroyed = true;
    }
    b.stars = 3;
    b.destructionPercent = 100;
    b.townHallDestroyed = true;
    tapRegion('battle_end');
    t += 16;
    app.stepAndRender(t);
    assert.equal(app.getStateSummary().screen, 'gameover');

    // Immediate jump button launches Floor 2 battle directly without blessing/path selection
    tapRegion('battle_next_expedition');
    t += 16;
    app.stepAndRender(t);
    assert.equal(app.getStateSummary().mode, 'battle');
    assert.equal(app.getStateSummary().screen, 'playing');
    assert.equal(app.getStateSummary().battle?.expeditionNodeId, 'node_1_0');

    // Win Floor 2 and verify automatic jump after 1.6s without needing any user tap
    const b2 = app.getStateSummary().battle!;
    for (const bld of b2.buildings) {
      bld.hp = 0;
      bld.destroyed = true;
    }
    b2.stars = 3;
    b2.destructionPercent = 100;
    b2.townHallDestroyed = true;
    tapRegion('battle_end');
    t += 16;
    app.stepAndRender(t);
    assert.equal(app.getStateSummary().screen, 'gameover');

    t += 1700;
    app.stepAndRender(t);
    assert.equal(app.getStateSummary().mode, 'battle');
    assert.equal(app.getStateSummary().screen, 'playing');
    assert.equal(app.getStateSummary().battle?.expeditionNodeId, 'node_2_0');
  } finally {
    (globalThis as unknown as { wx?: unknown }).wx = prevWx;
  }
});

test('ExpeditionModal & BattleResultModal: renders linear 6-floor progression without blessings and shows auto-next jump UI', () => {
  const built = esbuild.buildSync({
    entryPoints: ['src/components/ExpeditionModal.tsx'],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react'],
    loader: { '.png': 'text' },
  });
  const builtResultModal = esbuild.buildSync({
    entryPoints: ['src/components/BattleResultModal.tsx'],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react'],
    loader: { '.png': 'text' },
  });
  const nodeRequire = createRequire(import.meta.url);
  const moduleObj = {
    exports: {} as {
      ExpeditionModal: typeof import('../components/ExpeditionModal').ExpeditionModal;
      buildExpeditionTopologyLayout: typeof import('../components/ExpeditionModal').buildExpeditionTopologyLayout;
      drawExpeditionTopologyCanvas: typeof import('../components/ExpeditionModal').drawExpeditionTopologyCanvas;
      TOPOLOGY_CANVAS_WIDTH: number;
      TOPOLOGY_CANVAS_HEIGHT: number;
    },
  };
  const fn = new Function('exports', 'require', 'module', built.outputFiles[0].text);
  fn(moduleObj.exports, nodeRequire, moduleObj);
  const {
    ExpeditionModal,
    buildExpeditionTopologyLayout,
    drawExpeditionTopologyCanvas,
    TOPOLOGY_CANVAS_WIDTH,
    TOPOLOGY_CANVAS_HEIGHT,
  } = moduleObj.exports;

  const resultModObj = {
    exports: {} as {
      BattleResultModal: typeof import('../components/BattleResultModal').BattleResultModal;
    },
  };
  new Function('exports', 'require', 'module', builtResultModal.outputFiles[0].text)(
    resultModObj.exports,
    nodeRequire,
    resultModObj
  );
  const { BattleResultModal } = resultModObj.exports;

  let v = startExpeditionRun(createInitialVillage(), 42);
  const noop = () => {};

  const renderModalHtml = (villageState: VillageState) =>
    renderToStaticMarkup(
      React.createElement(ExpeditionModal, {
        village: villageState,
        onClose: noop,
        onStartRun: noop,
        onAbandonRun: noop,
        onSelectNodeBattle: noop,
        onRestAtCamp: noop,
        onCommuneAtAltar: noop,
        onChooseBlessing: noop,
        onSkipBlessing: noop,
        onOpenEquipmentModal: noop,
      })
    );

  // Initial Floor 1 view highlights node_0_0 and shows Floor 1 start CTA + Canvas topology layer
  const initialHtml = renderModalHtml(v);
  assert.ok(initialHtml.includes('data-testid="expedition-node-node_0_0"'));
  assert.ok(initialHtml.includes('data-testid="expedition-topology-canvas"'));
  assert.ok(initialHtml.includes('挑战第 1 层'));
  assert.ok(!initialHtml.includes('data-testid="blessing-choice-modal"'));

  // Complete Floor 1 node battle
  const node0 = v.expeditionState!.nodes['node_0_0'];
  const f1Result = {
    victory: true,
    stars: 3,
    destructionPercent: 100,
    townHallDestroyed: true,
    lootGold: node0.rewardGold,
    lootElixir: node0.rewardElixir,
    trophyDelta: 0,
    troopsDeployed: { barbarian: 4 },
    spellsUsed: {},
    durationSec: 25,
    targetName: node0.name,
    isExpedition: true,
    expeditionNodeId: node0.id,
    rewardDust: node0.rewardDust,
    expeditionSurvivingTroops: { ...v.expeditionState!.expeditionArmy },
    expeditionSurvivingSpells: { ...v.expeditionState!.expeditionSpells },
  };
  v = applyExpeditionBattleResult(v, f1Result);

  // BattleResultModal renders auto-next banner & immediate challenge CTA
  const nextNode = getNextExpeditionChallengeNode(v.expeditionState)!;
  assert.equal(nextNode.id, 'node_1_0');
  const resultHtml = renderToStaticMarkup(
    React.createElement(BattleResultModal, {
      result: f1Result,
      onReturnHome: noop,
      nextExpeditionNodeName: nextNode.name,
      onContinueNextExpedition: noop,
    })
  );
  assert.ok(resultHtml.includes('data-testid="expedition-auto-next-banner"'));
  assert.ok(resultHtml.includes('data-testid="expedition-auto-next-btn"'));
  assert.ok(resultHtml.includes('立即挑战下一层'));

  // ExpeditionModal never shows blessing modal and highlights node_1_0 path cleanly
  const afterBattleHtml = renderModalHtml(v);
  assert.ok(!afterBattleHtml.includes('data-testid="blessing-choice-modal"'));
  assert.ok(afterBattleHtml.includes('data-testid="continue-next-floor-btn"'));
  assert.ok(afterBattleHtml.includes('继续下一层'));
  assert.ok(afterBattleHtml.includes('第 2 层可挑战路径已高亮解锁'));
  assert.ok(afterBattleHtml.includes('刚通关'));
  assert.ok(
    afterBattleHtml.includes(
      'data-testid="expedition-edge-node_0_0-node_1_0" data-path-highlighted="true" data-path-focused="true"'
    )
  );

  // Verify Canvas topology model & drawing calls annotate explored & challengeable nodes
  const layout = buildExpeditionTopologyLayout(
    v.expeditionState!,
    TOPOLOGY_CANVAS_WIDTH,
    TOPOLOGY_CANVAS_HEIGHT,
    'node_1_0'
  );
  const f1Node = layout.nodes.find((n) => n.id === 'node_0_0')!;
  const f2Battle = layout.nodes.find((n) => n.id === 'node_1_0')!;
  const f3Battle = layout.nodes.find((n) => n.id === 'node_2_0')!;
  assert.equal(f1Node.annotation, '已探索·战斗');
  assert.equal(f2Battle.annotation, '待挑战·战斗');
  assert.equal(f3Battle.annotation, '未解锁·战斗');

  const drawnTexts: string[] = [];
  let bezierCount = 0;
  const mockCanvasCtx = new Proxy(
    {
      measureText: (txt: string) => ({ width: txt.length * 7 }),
      bezierCurveTo: () => {
        bezierCount += 1;
      },
      fillText: (txt: string) => {
        drawnTexts.push(txt);
      },
    },
    {
      get(target, prop: string) {
        if (prop in target) return target[prop as keyof typeof target];
        return () => {};
      },
      set() {
        return true;
      },
    }
  ) as unknown as CanvasRenderingContext2D;

  drawExpeditionTopologyCanvas(
    mockCanvasCtx,
    TOPOLOGY_CANVAS_WIDTH,
    TOPOLOGY_CANVAS_HEIGHT,
    v.expeditionState!,
    'node_1_0'
  );
  assert.ok(bezierCount > 0, 'Expected Canvas topology layer to draw Bezier paths');
  assert.ok(drawnTexts.includes('已探索·战斗'));
  assert.ok(drawnTexts.includes('待挑战·战斗'));
  assert.ok(drawnTexts.includes('未解锁·战斗'));

  // Verify difficulty briefing bar renders in active run and pre-run preview shows escalating tiers
  assert.ok(initialHtml.includes('data-testid="expedition-difficulty-briefing"'));
  assert.ok(afterBattleHtml.includes('data-testid="expedition-difficulty-briefing"'));
  assert.ok(afterBattleHtml.includes('防御战力'));

  const idleVillage = { ...createInitialVillage(), expeditionState: undefined };
  const previewHtml = renderModalHtml(idleVillage);
  assert.ok(previewHtml.includes('轻哨 · 2防'));
  assert.ok(previewHtml.includes('魔王要塞 · 13防'));
});

test('Expedition: building difficulty escalates monotonically across floors, layouts are distinct per floor & seed, and zero grid overlaps across all orientations', () => {
  const village = { ...createInitialVillage(), townHallLevel: 5 };

  // Validate all 8 dihedral symmetries / seeds for zero overlaps and strict monotonic escalation
  const mapsBySeed = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => generateExpeditionMap(village, seed));

  for (const { nodes, floorOrder } of mapsBySeed) {
    const floorEntries = floorOrder.map((ids) => {
      const node = nodes[ids[0]];
      return { node, stats: getExpeditionNodeDifficultyStats(node) };
    });

    // Zero overlaps & strict bounds check
    for (const { node } of floorEntries) {
      const occupied = new Map<string, string>();
      for (const item of node.layout) {
        const size = BUILDING_CATALOG[item.type].size;
        assert.ok(
          item.gx >= 0 &&
            item.gy >= 0 &&
            item.gx + size <= GRID_SIZE &&
            item.gy + size <= GRID_SIZE,
          `${node.id} building ${item.type} at (${item.gx},${item.gy}) size ${size} out of bounds`
        );
        for (let dx = 0; dx < size; dx++) {
          for (let dy = 0; dy < size; dy++) {
            const key = `${item.gx + dx},${item.gy + dy}`;
            const prev = occupied.get(key);
            assert.equal(
              prev,
              undefined,
              `${node.id} overlap at (${key}) between ${prev} and ${item.type}`
            );
            occupied.set(key, `${item.type}@(${item.gx},${item.gy})`);
          }
        }
      }
    }

    // Strict floor-to-floor monotonic escalation in TH, defense count, wall count, and powerScore
    for (let i = 1; i < floorEntries.length; i++) {
      const prev = floorEntries[i - 1];
      const curr = floorEntries[i];
      assert.ok(curr.node.targetTH > prev.node.targetTH);
      assert.ok(curr.stats.defenseCount > prev.stats.defenseCount);
      assert.ok(curr.stats.wallCount > prev.stats.wallCount);
      assert.ok(curr.stats.powerScore > prev.stats.powerScore);
    }

    // Distinct serialized geometry between every pair of floors in the same run
    const signatures = floorEntries.map((e) =>
      e.node.layout.map((b) => `${b.type}:${b.gx},${b.gy}`).sort().join('|')
    );
    assert.equal(new Set(signatures).size, 6, 'Every floor layout in a run must be distinct');
  }

  // Different seeds must produce different layouts for the same floor
  const f1SigSeed1 = mapsBySeed[0].nodes['node_0_0'].layout
    .map((b) => `${b.type}:${b.gx},${b.gy}`)
    .sort()
    .join('|');
  const f1SigSeed2 = mapsBySeed[1].nodes['node_0_0'].layout
    .map((b) => `${b.type}:${b.gx},${b.gy}`)
    .sort()
    .join('|');
  assert.notEqual(f1SigSeed1, f1SigSeed2, 'Different runs should generate varied floor maps');
});

test('Expedition Difficulty Multiplier: escalates after each node clear, scales tower damage, building HP, traps, and resource rewards, and renders in ExpeditionModal', () => {
  let v = startExpeditionRun(createInitialVillage(), 17);
  assert.equal(v.expeditionState?.difficultyMultiplier, 1);

  const f2Base = { ...v.expeditionState!.nodes['node_1_0'] };
  const f3Base = { ...v.expeditionState!.nodes['node_2_0'] };

  // Clear Floor 1 -> multiplier increases from 1.00 to 1.22
  const node0 = v.expeditionState!.nodes['node_0_0'];
  v = applyExpeditionBattleResult(v, {
    victory: true,
    stars: 3,
    destructionPercent: 100,
    townHallDestroyed: true,
    lootGold: node0.rewardGold,
    lootElixir: node0.rewardElixir,
    trophyDelta: 0,
    troopsDeployed: { barbarian: 4 },
    spellsUsed: {},
    durationSec: 20,
    targetName: node0.name,
    isExpedition: true,
    expeditionNodeId: node0.id,
    rewardDust: node0.rewardDust,
    expeditionSurvivingTroops: { ...v.expeditionState!.expeditionArmy },
    expeditionSurvivingSpells: { ...v.expeditionState!.expeditionSpells },
  });

  const expectedM1 = getExpeditionDifficultyMultiplier(1);
  assert.equal(expectedM1, 1.22);
  assert.equal(v.expeditionState?.difficultyMultiplier, expectedM1);

  const f2After1 = v.expeditionState!.nodes['node_1_0'];
  assert.equal(f2After1.difficultyMultiplier, expectedM1);
  assert.equal(f2After1.rewardGold, Math.round(f2Base.rewardGold * expectedM1));
  assert.equal(f2After1.rewardElixir, Math.round(f2Base.rewardElixir * expectedM1));
  assert.equal(f2After1.rewardDust, Math.round(f2Base.rewardDust * expectedM1));

  // Clear Floor 2 -> multiplier increases further to 1.44
  v = applyExpeditionBattleResult(v, {
    victory: true,
    stars: 3,
    destructionPercent: 100,
    townHallDestroyed: true,
    lootGold: f2After1.rewardGold,
    lootElixir: f2After1.rewardElixir,
    trophyDelta: 0,
    troopsDeployed: { barbarian: 4 },
    spellsUsed: {},
    durationSec: 22,
    targetName: f2After1.name,
    isExpedition: true,
    expeditionNodeId: f2After1.id,
    rewardDust: f2After1.rewardDust,
    expeditionSurvivingTroops: { ...v.expeditionState!.expeditionArmy },
    expeditionSurvivingSpells: { ...v.expeditionState!.expeditionSpells },
  });

  const expectedM2 = getExpeditionDifficultyMultiplier(2);
  assert.equal(expectedM2, 1.44);
  assert.equal(v.expeditionState?.difficultyMultiplier, expectedM2);
  const f3After2 = v.expeditionState!.nodes['node_2_0'];
  assert.equal(f3After2.difficultyMultiplier, expectedM2);
  assert.equal(f3After2.rewardGold, Math.round(f3Base.rewardGold * expectedM2));
  assert.equal(f3After2.rewardElixir, Math.round(f3Base.rewardElixir * expectedM2));
  assert.equal(f3After2.rewardDust, Math.round(f3Base.rewardDust * expectedM2));

  // Verify battleLogic scales building HP and defense tower shot damage cleanly by expeditionDifficultyMultiplier
  const testLayout = [
    { type: 'town_hall' as const, level: 3, gx: 12, gy: 12 },
    { type: 'cannon' as const, level: 3, gx: 10, gy: 10 },
    { type: 'bomb' as const, level: 1, gx: 6, gy: 10 },
  ];
  const baseBattle = createBattleState({
    targetName: '测试哨点 1.00x',
    targetTH: 3,
    isCampaign: false,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: testLayout,
    playerVillage: v,
    isExpedition: true,
    expeditionNodeId: 'node_0_0',
    expeditionDifficultyMultiplier: 1.0,
  });
  const scaledMult = 1.74;
  const scaledBattle = createBattleState({
    targetName: '测试哨点 1.74x',
    targetTH: 3,
    isCampaign: false,
    rewardGold: 1740,
    rewardElixir: 1740,
    layout: testLayout,
    playerVillage: v,
    isExpedition: true,
    expeditionNodeId: 'node_2_0',
    expeditionDifficultyMultiplier: scaledMult,
  });

  const baseTh = baseBattle.buildings.find((b) => b.type === 'town_hall')!;
  const scaledTh = scaledBattle.buildings.find((b) => b.type === 'town_hall')!;
  assert.equal(scaledTh.maxHp, Math.round(baseTh.maxHp * scaledMult));
  assert.equal(scaledTh.hp, Math.round(baseTh.hp * scaledMult));

  // Deploy a giant near the cannon in both battles and step until the cannon fires a projectile
  baseBattle.selectedCard = { kind: 'troop', type: 'giant' };
  scaledBattle.selectedCard = { kind: 'troop', type: 'giant' };
  deployCardAt(baseBattle, 6, 10);
  deployCardAt(scaledBattle, 6, 10);

  let baseShotDamage = 0;
  let scaledShotDamage = 0;
  for (let i = 0; i < 40; i++) {
    stepBattle(baseBattle, 0.05);
    stepBattle(scaledBattle, 0.05);
    if (!baseShotDamage) {
      const p = baseBattle.projectiles.find((pr) => pr.kind === 'cannonball');
      if (p) baseShotDamage = p.damage;
    }
    if (!scaledShotDamage) {
      const p = scaledBattle.projectiles.find((pr) => pr.kind === 'cannonball');
      if (p) scaledShotDamage = p.damage;
    }
    if (baseShotDamage && scaledShotDamage) break;
  }
  assert.ok(baseShotDamage > 0, 'Expected base cannon to fire a projectile');
  assert.equal(
    scaledShotDamage,
    Math.round(baseShotDamage * scaledMult),
    'Defense tower projectile damage must scale by Difficulty Multiplier'
  );

  // Verify ExpeditionModal displays current Difficulty Multiplier & percentage bonuses
  const built = esbuild.buildSync({
    entryPoints: ['src/components/ExpeditionModal.tsx'],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react'],
    loader: { '.png': 'text' },
  });
  const nodeRequire = createRequire(import.meta.url);
  const modalObj = {
    exports: {} as {
      ExpeditionModal: typeof import('../components/ExpeditionModal').ExpeditionModal;
    },
  };
  new Function('exports', 'require', 'module', built.outputFiles[0].text)(
    modalObj.exports,
    nodeRequire,
    modalObj
  );
  const { ExpeditionModal } = modalObj.exports;
  const scalingInfo = getExpeditionDifficultyScaling(expectedM2);
  const html = renderToStaticMarkup(
    React.createElement(ExpeditionModal, {
      village: v,
      onClose: () => {},
      onStartRun: () => {},
      onAbandonRun: () => {},
      onSelectNodeBattle: () => {},
      onRestAtCamp: () => {},
      onCommuneAtAltar: () => {},
      onChooseBlessing: () => {},
      onSkipBlessing: () => {},
      onOpenEquipmentModal: () => {},
    })
  );
  assert.ok(html.includes('data-testid="expedition-difficulty-multiplier"'));
  assert.ok(html.includes(`当前难度系数 ${expectedM2.toFixed(2)}×`));
  assert.ok(html.includes(`防御塔伤害 +${scalingInfo.bonusPercent}%`));
  assert.ok(html.includes(`建筑生命 +${scalingInfo.bonusPercent}%`));
  assert.ok(html.includes(`资源收益 +${scalingInfo.bonusPercent}%`));
  assert.ok(html.includes(`data-difficulty-multiplier="${expectedM2.toFixed(2)}"`));
});

test('Expedition Elite Guard & Dungeon Boss: elite nodes buff defense towers, boss spawns with unique active skill and drops special equipment shards forgeable into hero equipment', () => {
  const baseVillage = startExpeditionRun(createInitialVillage(), 21);
  const exp = baseVillage.expeditionState!;

  // Verify Floor 4 & 5 are Elite Guard nodes with tower buffs, and Floor 6 is Dungeon Boss with BossSpec + equipment shards
  const eliteNode3 = exp.nodes['node_3_0'];
  const eliteNode4 = exp.nodes['node_4_0'];
  const bossNode = exp.nodes['node_5_0'];

  assert.equal(eliteNode3.type, 'elite');
  assert.ok(eliteNode3.eliteTowerBuff);
  assert.equal(eliteNode3.eliteTowerBuff!.damageBonusPercent, 25);
  assert.equal(eliteNode3.eliteTowerBuff!.hpBonusPercent, 30);
  assert.equal(eliteNode3.eliteTowerBuff!.attackSpeedBonusPercent, 15);

  assert.equal(eliteNode4.type, 'elite');
  assert.ok(eliteNode4.eliteTowerBuff);
  assert.ok(eliteNode4.eliteTowerBuff!.damageBonusPercent > eliteNode3.eliteTowerBuff!.damageBonusPercent);

  assert.equal(bossNode.type, 'boss');
  assert.ok(bossNode.bossSpec);
  assert.ok((bossNode.rewardEquipmentShards ?? 0) >= 3);

  // 1. Verify Elite Guard tower buffs in battleLogic (tower HP, shot damage, attack speed)
  const testLayout = [
    { type: 'town_hall' as const, level: 5, gx: 12, gy: 12 },
    { type: 'cannon' as const, level: 4, gx: 10, gy: 10 },
  ];
  const normalBattle = createBattleState({
    targetName: '普通测试节点',
    targetTH: 5,
    isCampaign: false,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: testLayout,
    playerVillage: baseVillage,
    isExpedition: true,
    expeditionNodeId: 'node_2_0',
    expeditionNodeType: 'battle',
    expeditionDifficultyMultiplier: 1.0,
  });
  const eliteBuff = getExpeditionEliteTowerBuff(3);
  const eliteBattle = createBattleState({
    targetName: '精英守卫测试节点',
    targetTH: 5,
    isCampaign: false,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: testLayout,
    playerVillage: baseVillage,
    isExpedition: true,
    expeditionNodeId: 'node_3_0',
    expeditionNodeType: 'elite',
    expeditionDifficultyMultiplier: 1.0,
    expeditionEliteTowerBuff: eliteBuff,
  });

  const normalCannon = normalBattle.buildings.find((b) => b.type === 'cannon')!;
  const eliteCannon = eliteBattle.buildings.find((b) => b.type === 'cannon')!;
  assert.equal(
    eliteCannon.maxHp,
    Math.round(normalCannon.maxHp * (1 + eliteBuff.hpBonusPercent / 100)),
    'Elite Guard must boost defense tower maxHp'
  );

  normalBattle.selectedCard = { kind: 'troop', type: 'giant' };
  eliteBattle.selectedCard = { kind: 'troop', type: 'giant' };
  deployCardAt(normalBattle, 6, 10);
  deployCardAt(eliteBattle, 6, 10);

  let normalDamage = 0;
  let eliteDamage = 0;
  for (let i = 0; i < 40; i++) {
    stepBattle(normalBattle, 0.05);
    stepBattle(eliteBattle, 0.05);
    if (!normalDamage) {
      const p = normalBattle.projectiles.find((pr) => pr.kind === 'cannonball');
      if (p) normalDamage = p.damage;
    }
    if (!eliteDamage) {
      const p = eliteBattle.projectiles.find((pr) => pr.kind === 'cannonball');
      if (p) eliteDamage = p.damage;
    }
    if (normalDamage && eliteDamage) break;
  }
  assert.ok(normalDamage > 0);
  assert.equal(
    eliteDamage,
    Math.round(normalDamage * (1 + eliteBuff.damageBonusPercent / 100)),
    'Elite Guard must boost defense tower projectile damage'
  );
  assert.ok(
    eliteCannon.attackCooldown < normalCannon.attackCooldown,
    'Elite Guard must accelerate defense tower fire cadence'
  );

  // 2. Verify Expedition Boss spawning, unique skill execution across boss variants, and shard rewards
  for (const bossId of ['abyssal_overlord', 'crimson_archmage', 'iron_colossus'] as const) {
    const spec = EXPEDITION_BOSS_CATALOG[bossId];
    const bossBattle = createBattleState({
      targetName: `首领测试 · ${spec.name}`,
      targetTH: 6,
      isCampaign: false,
      rewardGold: 5000,
      rewardElixir: 5000,
      layout: testLayout,
      playerVillage: baseVillage,
      isExpedition: true,
      expeditionNodeId: 'node_5_0',
      expeditionNodeType: 'boss',
      expeditionRewardDust: 45,
      expeditionRewardEquipmentShards: 4,
      expeditionDifficultyMultiplier: 1.0,
      expeditionBossSpec: spec,
    });

    const spawnedBoss = bossBattle.troops.find((t) => t.isExpeditionBoss && t.defendingTeam);
    assert.ok(spawnedBoss, `Expected ${bossId} to spawn as defending Expedition Boss`);
    assert.equal(spawnedBoss!.bossId, bossId);
    assert.equal(spawnedBoss!.bossSkillName, spec.skillName);

    // Deploy attackers in valid outer deployment zone so battle transitions to fighting and Boss triggers its unique active skill
    bossBattle.selectedCard = { kind: 'troop', type: 'giant' };
    const dep1 = deployCardAt(bossBattle, 2, 12);
    const dep2 = deployCardAt(bossBattle, 2, 14);
    const dep3 = deployCardAt(bossBattle, 2, 10);
    assert.equal(dep1.deployed, true, 'Expected Giant deployment in valid outer zone to succeed');
    assert.equal(dep2.deployed, true);
    assert.equal(dep3.deployed, true);

    const initialDefenders = bossBattle.troops.filter((t) => t.defendingTeam).length;
    const initialCooldown = spawnedBoss!.bossSkillCooldown ?? 0;
    let skillTriggered = false;

    for (let step = 0; step < 200; step++) {
      const prevCd = spawnedBoss!.bossSkillCooldown ?? 0;
      stepBattle(bossBattle, 0.05);
      const currCd = spawnedBoss!.bossSkillCooldown ?? 0;
      if (currCd > prevCd + 1.0) {
        skillTriggered = true;
        break;
      }
    }
    assert.ok(
      skillTriggered && initialCooldown > 0,
      `Expected ${spec.name} to trigger unique skill「${spec.skillName}」`
    );

    if (bossId === 'abyssal_overlord') {
      assert.ok((spawnedBoss!.shieldHp ?? 0) > 0, 'Abyssal Overlord skill should grant Boss shield');
    } else if (bossId === 'crimson_archmage') {
      const hasFrozenAttacker = bossBattle.troops.some(
        (t) => !t.defendingTeam && (t.frozenTimer ?? 0) > 0
      );
      assert.ok(hasFrozenAttacker, 'Crimson Archmage meteor should chill/freeze attackers');
    } else if (bossId === 'iron_colossus') {
      const newDefenders = bossBattle.troops.filter((t) => t.defendingTeam).length;
      assert.ok(newDefenders > initialDefenders, 'Iron Colossus should summon defending guards');
    }

    // Force victory and verify finalizeBattle attaches rewardEquipmentShards
    for (const b of bossBattle.buildings) {
      b.hp = 0;
      b.destroyed = true;
    }
    stepBattle(bossBattle, 0.05);
    finalizeBattle(bossBattle, false);
    assert.equal(bossBattle.result?.victory, true);
    assert.equal(bossBattle.result?.rewardEquipmentShards, 4);
  }

  // 3. Verify applyExpeditionBattleResult credits Boss special shards to village & expeditionState, and shard crafting works
  let progVillage = startExpeditionRun(createInitialVillage(), 21);
  for (let f = 0; f < 5; f++) {
    const node = progVillage.expeditionState!.nodes[`node_${f}_0`];
    progVillage = applyExpeditionBattleResult(progVillage, {
      victory: true,
      stars: 3,
      destructionPercent: 100,
      townHallDestroyed: true,
      lootGold: node.rewardGold,
      lootElixir: node.rewardElixir,
      trophyDelta: 0,
      troopsDeployed: { barbarian: 2 },
      spellsUsed: {},
      durationSec: 20,
      targetName: node.name,
      isExpedition: true,
      expeditionNodeId: node.id,
      rewardDust: node.rewardDust,
      expeditionSurvivingTroops: { ...progVillage.expeditionState!.expeditionArmy },
      expeditionSurvivingSpells: { ...progVillage.expeditionState!.expeditionSpells },
    });
  }

  const unlockedBossNode = progVillage.expeditionState!.nodes['node_5_0'];
  assert.equal(unlockedBossNode.available, true);
  assert.equal(unlockedBossNode.type, 'boss');
  const expectedBossShards = unlockedBossNode.rewardEquipmentShards ?? 3;
  assert.ok(expectedBossShards >= 3);

  const afterBossVictory = applyExpeditionBattleResult(progVillage, {
    victory: true,
    stars: 3,
    destructionPercent: 100,
    townHallDestroyed: true,
    lootGold: unlockedBossNode.rewardGold,
    lootElixir: unlockedBossNode.rewardElixir,
    trophyDelta: 0,
    troopsDeployed: { barbarian: 2 },
    spellsUsed: {},
    durationSec: 25,
    targetName: unlockedBossNode.name,
    isExpedition: true,
    expeditionNodeId: unlockedBossNode.id,
    rewardDust: unlockedBossNode.rewardDust,
    rewardEquipmentShards: expectedBossShards,
    expeditionSurvivingTroops: { ...progVillage.expeditionState!.expeditionArmy },
    expeditionSurvivingSpells: { ...progVillage.expeditionState!.expeditionSpells },
  });

  assert.equal(afterBossVictory.expeditionState?.completed, true);
  assert.equal(afterBossVictory.heroEquipmentShards, expectedBossShards);
  assert.equal(afterBossVictory.expeditionState?.totalEquipmentShardsEarned, expectedBossShards);

  const shardCraftCheck = canUnlockOrUpgradeWithShards(
    { ...afterBossVictory, expeditionDust: 0 },
    'rage_cleaver'
  );
  assert.equal(shardCraftCheck.can, true);
  assert.equal(shardCraftCheck.shardsCost, 3);
  assert.equal(shardCraftCheck.dustCost, 0);

  const craftedWithShards = unlockOrUpgradeWithShards(
    { ...afterBossVictory, expeditionDust: 0 },
    'rage_cleaver'
  );
  assert.equal(craftedWithShards.heroEquipment?.unlockedEquipment?.rage_cleaver?.level, 1);
  assert.equal(
    craftedWithShards.heroEquipmentShards,
    expectedBossShards - shardCraftCheck.shardsCost
  );
});

test('ExpeditionModal, BattleResultModal & HeroEquipmentModal render Elite Guard buffs, Dungeon Boss skill intel, and special equipment shards', () => {
  const nodeRequire = createRequire(import.meta.url);
  const compileComponent = <T,>(entry: string): T => {
    const built = esbuild.buildSync({
      entryPoints: [entry],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react'],
      loader: { '.png': 'text' },
    });
    const mod = { exports: {} as T };
    new Function('exports', 'require', 'module', built.outputFiles[0].text)(
      mod.exports,
      nodeRequire,
      mod
    );
    return mod.exports;
  };

  const {
    ExpeditionModal,
    buildExpeditionTopologyLayout,
  } = compileComponent<{
    ExpeditionModal: typeof import('../components/ExpeditionModal').ExpeditionModal;
    buildExpeditionTopologyLayout: typeof import('../components/ExpeditionModal').buildExpeditionTopologyLayout;
  }>('src/components/ExpeditionModal.tsx');
  const { BattleResultModal } = compileComponent<{
    BattleResultModal: typeof import('../components/BattleResultModal').BattleResultModal;
  }>('src/components/BattleResultModal.tsx');
  const { HeroEquipmentModal } = compileComponent<{
    HeroEquipmentModal: typeof import('../components/HeroEquipmentModal').HeroEquipmentModal;
  }>('src/components/HeroEquipmentModal.tsx');

  let v = startExpeditionRun(createInitialVillage(), 33);

  // Verify Canvas topology annotations label Elite & Boss floors distinctly
  const topo = buildExpeditionTopologyLayout(v.expeditionState!);
  assert.equal(topo.nodes.find((n) => n.id === 'node_3_0')?.annotation, '未解锁·精英守卫');
  assert.equal(topo.nodes.find((n) => n.id === 'node_5_0')?.annotation, '未解锁·地牢首领');

  const clearFloor = (village: VillageState, floorIdx: number) => {
    const node = village.expeditionState!.nodes[`node_${floorIdx}_0`];
    return applyExpeditionBattleResult(village, {
      victory: true,
      stars: 3,
      destructionPercent: 100,
      townHallDestroyed: true,
      lootGold: node.rewardGold,
      lootElixir: node.rewardElixir,
      trophyDelta: 0,
      troopsDeployed: { barbarian: 2 },
      spellsUsed: {},
      durationSec: 20,
      targetName: node.name,
      isExpedition: true,
      expeditionNodeId: node.id,
      rewardDust: node.rewardDust,
      expeditionSurvivingTroops: { ...village.expeditionState!.expeditionArmy },
      expeditionSurvivingSpells: { ...village.expeditionState!.expeditionSpells },
    });
  };

  // Advance to Floor 4 (Elite Guard)
  v = clearFloor(v, 0);
  v = clearFloor(v, 1);
  v = clearFloor(v, 2);

  const renderExp = (village: VillageState) =>
    renderToStaticMarkup(
      React.createElement(ExpeditionModal, {
        village,
        onClose: () => {},
        onStartRun: () => {},
        onAbandonRun: () => {},
        onSelectNodeBattle: () => {},
        onRestAtCamp: () => {},
        onCommuneAtAltar: () => {},
        onChooseBlessing: () => {},
        onSkipBlessing: () => {},
        onOpenEquipmentModal: () => {},
      })
    );

  const eliteHtml = renderExp(v);
  assert.ok(eliteHtml.includes('data-testid="expedition-elite-buff"'));
  assert.ok(eliteHtml.includes('精英守卫强化'));
  assert.ok(eliteHtml.includes('守卫塔伤害 +25%'));

  // Advance to Floor 6 (Dungeon Boss)
  v = clearFloor(v, 3);
  v = clearFloor(v, 4);

  const bossHtml = renderExp(v);
  const bossNode = v.expeditionState!.nodes['node_5_0'];
  assert.ok(bossHtml.includes('data-testid="expedition-boss-intel"'));
  assert.ok(bossHtml.includes(bossNode.bossSpec!.name));
  assert.ok(bossHtml.includes(bossNode.bossSpec!.skillName));
  assert.ok(bossHtml.includes('特殊神装碎片'));

  // Verify BattleResultModal shows special equipment shards on Boss victory
  const resultHtml = renderToStaticMarkup(
    React.createElement(BattleResultModal, {
      result: {
        victory: true,
        stars: 3,
        destructionPercent: 100,
        townHallDestroyed: true,
        lootGold: 12000,
        lootElixir: 12000,
        trophyDelta: 0,
        troopsDeployed: { barbarian: 4 },
        spellsUsed: {},
        durationSec: 45,
        targetName: bossNode.name,
        isExpedition: true,
        expeditionNodeId: bossNode.id,
        rewardDust: 95,
        rewardEquipmentShards: 7,
      },
      onReturnHome: () => {},
    })
  );
  assert.ok(resultHtml.includes('data-testid="battle-result-equipment-shards"'));
  assert.ok(resultHtml.includes('+7'));

  // Verify HeroEquipmentModal displays 神装碎片 badge & shard forge button
  const eqHtml = renderToStaticMarkup(
    React.createElement(HeroEquipmentModal, {
      village: { ...v, heroEquipmentShards: 5, expeditionDust: 0 },
      onClose: () => {},
      onUnlockOrUpgrade: () => {},
      onUnlockOrUpgradeWithShards: () => {},
      onEquip: () => {},
      onUnequip: () => {},
    })
  );
  assert.ok(eqHtml.includes('data-testid="hero-equipment-shards"'));
  assert.ok(eqHtml.includes('神装碎片: 5'));
  assert.ok(eqHtml.includes('data-testid="shard-upgrade-equipment-btn-rage_cleaver"'));
});

test('Online Matchmaking logic enforces blueprint bounds, filters/sorts rivals, and propagates PvP battle flags', () => {
  const v = createInitialVillage();
  v.townHallLevel = 6;
  v.trophies = 680;
  v.clanName = '极光联军';

  // Payload sanitization matches firebase-blueprint.json limits
  const payload = buildVillagePublishPayload({
    uid: 'player_uid_01',
    commanderName: '  超长指挥官名称_1234567890_abcdefghijklmnopqrstuvwxyz  ',
    village: v,
    isMatchmakingOpen: true,
    winsCount: 4,
    defensesCount: 2,
  });
  assert.equal(payload.uid, 'player_uid_01');
  assert.ok(payload.commanderName.length <= VILLAGE_PROFILE_LIMITS.commanderNameMaxLen);
  assert.equal(payload.townHallLevel, 6);
  assert.equal(payload.trophies, 680);
  assert.equal(payload.buildingCount, payload.buildings.length);
  assert.ok(payload.buildings.length >= 1 && payload.buildings.length <= 260);
  assert.equal(payload.defensePower, calculateOnlineDefensePower(v));
  assert.equal(payload.isMatchmakingOpen, true);

  // Reject self-attack challenge
  assert.throws(() =>
    buildBattleChallengePayload({
      attackerUid: 'player_uid_01',
      attackerName: 'Commander',
      attackerTH: 6,
      defenderUid: 'player_uid_01',
      defenderName: 'Self',
      defenderTH: 6,
      stars: 3,
      destructionPercent: 100,
      trophyDelta: 30,
      lootGold: 5000,
      lootElixir: 4000,
      durationSec: 60,
    })
  );

  // Clamp battle challenge stats to rules boundaries
  const challenge = buildBattleChallengePayload({
    attackerUid: 'player_uid_01',
    attackerName: 'Commander',
    attackerTH: 6,
    defenderUid: 'rival_uid_02',
    defenderName: 'RivalTwo',
    defenderTH: 7,
    stars: 9,
    destructionPercent: 140,
    trophyDelta: 88,
    lootGold: -20,
    lootElixir: 4200,
    durationSec: 999,
  });
  assert.equal(challenge.stars, 3);
  assert.equal(challenge.destructionPercent, 100);
  assert.equal(challenge.trophyDelta, 50);
  assert.equal(challenge.lootGold, 0);
  assert.equal(challenge.durationSec, 600);
  assert.equal(challenge.status, 'recorded');

  // Parse remote docs with online heartbeat window
  const now = 1_750_000_000_000;
  const parsedOnline = parseRemoteVillageDoc(
    'rival_uid_02',
    {
      uid: 'rival_uid_02',
      commanderName: '铁血战神',
      clanName: '炎爪氏族',
      townHallLevel: 6,
      trophies: 740,
      defensePower: 5200,
      lootGoldPool: 12000,
      lootElixirPool: 11000,
      lootDarkElixirPool: 350,
      buildings: [{ type: 'town_hall', level: 6, gx: 12, gy: 12 }],
      isMatchmakingOpen: true,
      isOnline: true,
      winsCount: 8,
      defensesCount: 3,
      lastActiveAt: now - 30_000,
    },
    now
  );
  const parsedOffline = parseRemoteVillageDoc(
    'rival_uid_03',
    {
      uid: 'rival_uid_03',
      commanderName: '银月守望',
      clanName: '极光联军',
      townHallLevel: 9,
      trophies: 1200,
      defensePower: 9400,
      lootGoldPool: 25000,
      lootElixirPool: 22000,
      lootDarkElixirPool: 800,
      buildings: [{ type: 'town_hall', level: 9, gx: 12, gy: 12 }],
      isMatchmakingOpen: true,
      isOnline: true,
      winsCount: 14,
      defensesCount: 5,
      lastActiveAt: now - 600_000,
    },
    now
  );
  const parsedSelf = parseRemoteVillageDoc(
    'player_uid_01',
    {
      uid: 'player_uid_01',
      commanderName: '我方',
      clanName: '极光联军',
      townHallLevel: 6,
      trophies: 680,
      defensePower: 4800,
      lootGoldPool: 9000,
      lootElixirPool: 9000,
      lootDarkElixirPool: 200,
      buildings: [{ type: 'town_hall', level: 6, gx: 12, gy: 12 }],
      isMatchmakingOpen: true,
      isOnline: true,
      lastActiveAt: now - 10_000,
    },
    now
  );
  assert.ok(parsedOnline && parsedOnline.isOnlineNow === true);
  assert.ok(parsedOffline && parsedOffline.isOnlineNow === false);
  assert.ok(parsedSelf);

  const all = [parsedOffline, parsedOnline, parsedSelf];
  const onlineList = filterAndSortOnlineVillages(
    all,
    { queryText: '', onlineOnly: true, thFilter: 'all', playerTH: 6, sortBy: 'online_first' },
    'player_uid_01'
  );
  assert.equal(onlineList.length, 1);
  assert.equal(onlineList[0].uid, 'rival_uid_02');

  const searchClan = filterAndSortOnlineVillages(
    all,
    { queryText: '极光', onlineOnly: false, thFilter: 'all', playerTH: 6, sortBy: 'trophies_desc' },
    'player_uid_01'
  );
  assert.equal(searchClan.length, 1);
  assert.equal(searchClan[0].uid, 'rival_uid_03');

  // Battle state & result preserve online PvP target metadata
  const pvpBattle = createBattleState({
    targetName: '铁血战神（炎爪氏族）',
    targetTH: 6,
    isCampaign: false,
    isOnlinePvp: true,
    onlineTargetUid: 'rival_uid_02',
    rewardGold: 12000,
    rewardElixir: 11000,
    rewardDarkElixir: 350,
    layout: parsedOnline.buildings,
    playerVillage: v,
  });
  const pvpResult = finalizeBattle(pvpBattle, false);
  assert.equal(pvpResult.isOnlinePvp, true);
  assert.equal(pvpResult.onlineTargetUid, 'rival_uid_02');
});

test('AttackSelectorModal, BattleResultModal & VillageHUD render Online Matchmaking UI cleanly', () => {
  const v = createInitialVillage();
  const nodeRequire = createRequire(import.meta.url);
  const compileComponent = <T,>(entry: string): T => {
    const built = esbuild.buildSync({
      entryPoints: [entry],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react', 'firebase', 'firebase/*'],
      loader: { '.png': 'text' },
    });
    const mod = { exports: {} as T };
    new Function('exports', 'require', 'module', built.outputFiles[0].text)(
      mod.exports,
      nodeRequire,
      mod
    );
    return mod.exports;
  };

  const { AttackSelectorModal } = compileComponent<{
    AttackSelectorModal: typeof import('../components/AttackSelectorModal').AttackSelectorModal;
  }>('src/components/AttackSelectorModal.tsx');
  const attackHtml = renderToStaticMarkup(
    React.createElement(AttackSelectorModal, {
      village: v,
      initialTab: 'multiplayer',
      onClose: () => {},
      onStartCampaign: () => {},
      onStartMultiplayer: () => {},
    })
  );
  assert.ok(attackHtml.includes('data-testid="tab-multiplayer-btn"'));
  assert.ok(attackHtml.includes('联网匹配对战'));
  assert.ok(attackHtml.includes('data-testid="auth-tab-domestic"'));
  assert.ok(attackHtml.includes('data-testid="auth-tab-firebase"'));
  assert.ok(attackHtml.includes('data-testid="domestic-submit-btn"'));
  assert.ok(attackHtml.includes('data-testid="domestic-guest-signin-btn"'));
  assert.ok(attackHtml.includes('data-testid="wechat-web-signin-btn"'));

  const { BattleResultModal } = compileComponent<{
    BattleResultModal: typeof import('../components/BattleResultModal').BattleResultModal;
  }>('src/components/BattleResultModal.tsx');
  const resHtml = renderToStaticMarkup(
    React.createElement(BattleResultModal, {
      result: {
        victory: true,
        stars: 2,
        destructionPercent: 78,
        townHallDestroyed: true,
        lootGold: 9500,
        lootElixir: 8200,
        trophyDelta: 24,
        troopsDeployed: { barbarian: 5 },
        spellsUsed: {},
        durationSec: 52,
        targetName: '铁血战神',
        isOnlinePvp: true,
        onlineTargetUid: 'rival_uid_02',
      },
      onReturnHome: () => {},
    })
  );
  assert.ok(resHtml.includes('data-testid="battle-result-online-pvp-badge"'));

  const { VillageHUD } = compileComponent<{
    VillageHUD: typeof import('../components/VillageHUD').VillageHUD;
  }>('src/components/VillageHUD.tsx');
  const hudHtml = renderToStaticMarkup(
    React.createElement(VillageHUD, {
      village: v,
      nowMs: Date.now(),
      muted: false,
      selectedBuilding: null,
      placingType: null,
      movingBuildingId: null,
      toastMessage: null,
      claimableMissions: 0,
      clanChatOpen: false,
      unreadClanMessages: 0,
      onlineSignedIn: true,
      onlineUnreadDefenses: 2,
      onToggleMute: () => {},
      onOpenSettings: () => {},
      onPause: () => {},
      onZoom: () => {},
      onCenterView: () => {},
      onOpenShop: () => {},
      onOpenBarracks: () => {},
      onOpenLaboratory: () => {},
      onOpenClanCastle: () => {},
      onOpenHeroAltar: () => {},
      onToggleClanChat: () => {},
      onOpenMissions: () => {},
      onOpenReplays: () => {},
      onOpenAttack: () => {},
      onOpenOnlineMatchmaking: () => {},
      onOpenClanWar: () => {},
      onOpenFriendlyChallenge: () => {},
      onOpenNightRaid: () => {},
      onOpenRelics: () => {},
      onOpenExpedition: () => {},
      onOpenHeroEquipment: () => {},
      onCollectAll: () => {},
      onCollectBuilding: () => {},
      onUpgradeBuilding: () => {},
      onFinishWithGems: () => {},
      onStartMoveBuilding: () => {},
      onEnterEditMode: () => {},
      onGenerateThumbnail: () => {},
      onOpenGuide: () => {},
      onExecuteTutorialAction: () => {},
      onClaimTutorialReward: () => {},
      onDismissTutorialBanner: () => {},
      onCancelPlacementOrMove: () => {},
      onDeselect: () => {},
    })
  );
  assert.ok(hudHtml.includes('data-testid="hud-online-matchmaking-btn"'));
  assert.ok(hudHtml.includes('已联网'));
  assert.ok(hudHtml.includes('+2'));
});

test('Domestic China & WeChat Mini Game auth + shared PvP matchmaking pool work end-to-end', async () => {
  const storePath = path.join(
    os.tmpdir(),
    `clash-domestic-test-${Date.now()}-${Math.random().toString(36).slice(2)}.json`
  );
  let calledWxUrl = '';
  try {
    const service = createDomesticOnlineService({
      storeFilePath: storePath,
      sessionSecret: 'test-session-secret-key-for-unit-test-only',
      env: {
        WECHAT_APPID: 'wx1234567890abcdef',
        WECHAT_SECRET: 'mock_wechat_secret_value',
        WECHAT_DEV_LOGIN: 'true',
      },
      fetchFn: (async (url: string | URL | Request) => {
        calledWxUrl = String(url);
        return new Response(
          JSON.stringify({
            openid: 'oUpF8uMuAJO_M2pxb1Q9zNjWeS6o',
            session_key: 'super_sensitive_session_key_never_expose',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch,
    });

    // 1. Register & login mainland China Web account
    const cnReg = await service.registerDomesticUser({
      username: '长安铁骑',
      password: 'password123',
      commanderName: '盛唐统帅',
    });
    assert.ok(cnReg.user.uid.startsWith('cn_'));
    assert.equal(cnReg.user.provider, 'domestic_password');
    assert.equal(cnReg.user.commanderName, '盛唐统帅');
    assert.ok(service.verifyBearerToken(`Bearer ${cnReg.token}`));

    await assert.rejects(
      () => service.registerDomesticUser({ username: '长安铁骑', password: 'password123' }),
      (err: unknown) => err instanceof DomesticServiceError && err.code === 'USERNAME_TAKEN'
    );
    await assert.rejects(
      () => service.loginDomesticUser({ username: '长安铁骑', password: 'wrongpass' }),
      (err: unknown) => err instanceof DomesticServiceError && err.code === 'INVALID_CREDENTIALS'
    );
    const cnLogin = await service.loginDomesticUser({
      username: '长安铁骑',
      password: 'password123',
    });
    assert.equal(cnLogin.user.uid, cnReg.user.uid);

    // 2. Domestic guest quick login
    const guest = await service.loginDomesticGuest({ commanderName: '国服试玩兵' });
    assert.ok(guest.user.uid.startsWith('cng_'));
    assert.equal(guest.user.provider, 'domestic_guest');

    // 3. WeChat Mini Game login (official jscode2session exchange)
    const wxOfficial = await service.loginWechatMiniGame({
      code: 'wx_code_real_01',
      commanderName: '微信战神',
    });
    assert.ok(calledWxUrl.includes('https://api.weixin.qq.com/sns/jscode2session'));
    assert.ok(wxOfficial.user.uid.startsWith('wx_'));
    assert.equal(wxOfficial.user.wechatMode, 'official');
    assert.ok(!JSON.stringify(wxOfficial).includes('super_sensitive_session_key_never_expose'));

    // Deterministic UID on repeat wx.login for same OpenID
    const wxRepeat = await service.loginWechatMiniGame({ code: 'wx_code_real_02' });
    assert.equal(wxRepeat.user.uid, wxOfficial.user.uid);

    // Sandbox tourist code works safely without calling WeChat API
    const wxSandbox = await service.loginWechatMiniGame({
      code: 'wx_tourist_mock_code',
      sandboxDeviceId: 'sim_dev_001',
    });
    assert.ok(wxSandbox.user.uid.startsWith('wxdev_'));
    assert.equal(wxSandbox.user.wechatMode, 'sandbox');

    // 4. Shared village sync & cross-platform matchmaking between China Web & WeChat Mini Game
    const cnVillage = createInitialVillage();
    cnVillage.townHallLevel = 6;
    cnVillage.trophies = 850;
    service.syncVillage(cnReg.user.uid, {
      commanderName: '盛唐统帅',
      village: cnVillage,
      isMatchmakingOpen: true,
    });

    const wxVillage = createInitialVillage();
    wxVillage.townHallLevel = 7;
    wxVillage.trophies = 1120;
    service.syncVillage(wxOfficial.user.uid, {
      commanderName: '微信战神',
      village: wxVillage,
      isMatchmakingOpen: true,
    });

    const dir = service.listOnlineVillages(cnReg.user.uid);
    assert.equal(dir.villages.length, 2);
    assert.ok(dir.villages.some((v) => v.uid === wxOfficial.user.uid));

    // Self-attack rejected; valid cross-platform challenge recorded for both attacker & defender
    assert.throws(
      () =>
        service.recordBattleChallenge(cnReg.user.uid, {
          defenderUid: cnReg.user.uid,
          stars: 3,
          destructionPercent: 100,
          trophyDelta: 30,
          lootGold: 5000,
          lootElixir: 5000,
          durationSec: 40,
        }),
      /Cannot record PvP battle challenge against self/
    );

    const rec = service.recordBattleChallenge(cnReg.user.uid, {
      attackerName: '盛唐统帅',
      attackerTH: 6,
      defenderUid: wxOfficial.user.uid,
      defenderName: '微信战神',
      defenderTH: 7,
      stars: 2,
      destructionPercent: 74,
      trophyDelta: 22,
      lootGold: 9200,
      lootElixir: 8400,
      lootDarkElixir: 180,
      durationSec: 65,
    });
    assert.equal(rec.stars, 2);
    const wxLogs = service.listPlayerChallenges(wxOfficial.user.uid);
    assert.equal(wxLogs.defenses.length, 1);
    assert.equal(wxLogs.defenses[0].attackerUid, cnReg.user.uid);

    // 5. WechatOnlineClient integrates seamlessly with domestic service via transport
    assert.equal(normalizeWechatServerUrl('https://game.example.com///'), 'https://game.example.com');
    assert.equal(normalizeWechatServerUrl('javascript:alert(1)'), null);

    let clientAuthHeader = '';
    const wxClient = new WechatOnlineClient({
      serverBaseUrl: 'https://game.example.com',
      transport: {
        wxLogin: async () => 'wx_tourist_client_code',
        requestJson: async <T>({
          url,
          method,
          data,
          token,
        }: {
          url: string;
          method: 'GET' | 'POST';
          data?: Record<string, unknown>;
          token?: string | null;
        }): Promise<T> => {
          if (token) clientAuthHeader = `Bearer ${token}`;
          const pathname = new URL(url).pathname;
          if (pathname === '/api/auth/wechat' && method === 'POST') {
            return { ok: true, ...(await service.loginWechatMiniGame(data as { code: string })) } as T;
          }
          const verified = service.verifyBearerToken(token ? `Bearer ${token}` : undefined);
          if (!verified) throw new Error('Unauthorized');
          if (pathname === '/api/online/villages/sync' && method === 'POST') {
            return { ok: true, profile: service.syncVillage(verified.uid, data as Record<string, unknown>) } as T;
          }
          if (pathname === '/api/online/villages' && method === 'GET') {
            return { ok: true, ...service.listOnlineVillages(verified.uid) } as T;
          }
          if (pathname === '/api/online/challenges/me' && method === 'GET') {
            return { ok: true, ...service.listPlayerChallenges(verified.uid) } as T;
          }
          if (pathname === '/api/online/challenges' && method === 'POST') {
            return { ok: true, challenge: service.recordBattleChallenge(verified.uid, data as Record<string, unknown>) } as T;
          }
          if (pathname === '/api/auth/logout' && method === 'POST') {
            service.logoutUser(verified.uid);
            return { ok: true } as T;
          }
          throw new Error(`Unhandled route ${pathname}`);
        },
      },
    });

    const loggedIn = await wxClient.signInWithWechat(wxVillage);
    assert.equal(loggedIn, true);
    assert.ok(clientAuthHeader.startsWith('Bearer '));
    const snap = wxClient.getSnapshot();
    assert.equal(snap.status, 'signed_in');
    assert.ok(snap.villages.some((v) => v.uid === cnReg.user.uid));

    await wxClient.recordPvpResult({
      village: wxVillage,
      defenderUid: cnReg.user.uid,
      defenderName: '盛唐统帅',
      defenderTH: 6,
      stars: 3,
      destructionPercent: 100,
      trophyDelta: 30,
      lootGold: 7000,
      lootElixir: 7000,
      lootDarkElixir: 0,
      durationSec: 50,
      victory: true,
    });
    assert.equal(wxClient.getSnapshot().attacks.length, 1);

    await wxClient.signOut();
    assert.equal(wxClient.isSignedIn(), false);
  } finally {
    if (fs.existsSync(storePath)) {
      fs.rmSync(storePath, { force: true });
    }
  }
});

test('Village Edit Mode: autoTileBuildingsInEdit evenly tiles all buildings with zero overlap, invokes placeOrMoveBuildingInEdit, and dynamically computes bounds & zoom', () => {
  const village = createInitialVillage();
  const editState = createEditModeState(village);
  assert.ok(editState.entries.length > 0);

  // Intentionally simulate overlapping/cluttered entries in edit mode
  const clutteredState: EditModeState = {
    ...editState,
    entries: editState.entries.map((e, idx) => ({
      ...e,
      gx: 12 + (idx % 2),
      gy: 12 + (idx % 2),
      placed: true,
    })),
  };

  // Run autoTileBuildingsInEdit
  const tileResult = autoTileBuildingsInEdit(clutteredState);
  assert.equal(tileResult.ok, true);
  assert.equal(tileResult.placedCount, clutteredState.entries.length);
  assert.equal(tileResult.totalCount, clutteredState.entries.length);

  // Validate zero overlap across all placed buildings
  const placed = getEditPlacedBuildings(tileResult.next);
  for (let i = 0; i < placed.length; i++) {
    const a = placed[i];
    const sizeA = BUILDING_CATALOG[a.type].size;
    // Must be in bounds
    assert.ok(a.gx >= 0 && a.gy >= 0);
    assert.ok(a.gx + sizeA <= GRID_SIZE);
    assert.ok(a.gy + sizeA <= GRID_SIZE);

    // canPlaceBuilding must succeed when ignoring itself
    assert.equal(canPlaceBuilding(a.gx, a.gy, sizeA, placed, a.id), true);

    for (let j = i + 1; j < placed.length; j++) {
      const b = placed[j];
      const sizeB = BUILDING_CATALOG[b.type].size;
      const overlapX = a.gx < b.gx + sizeB && a.gx + sizeA > b.gx;
      const overlapY = a.gy < b.gy + sizeB && a.gy + sizeA > b.gy;
      assert.equal(
        overlapX && overlapY,
        false,
        `Building ${a.type} (${a.gx},${a.gy}) overlaps with ${b.type} (${b.gx},${b.gy})`
      );
    }
  }

  // Check bounds and zoom
  assert.ok(tileResult.bounds.spanX > 0);
  assert.ok(tileResult.bounds.spanY > 0);
  assert.ok(tileResult.recommendedZoom >= 0.75 && tileResult.recommendedZoom <= 1.25);
  assert.ok(tileResult.message.includes('已自动平铺所有'));

  // Ensure applyEditLayoutToVillage succeeds with the tiled layout
  const applyRes = applyEditLayoutToVillage(village, tileResult.next);
  assert.equal(applyRes.ok, true);
  if (applyRes.ok) {
    assert.equal(applyRes.next.buildings.length, village.buildings.length);
  }
});

test('Shop batch upgrade: getBatchUpgradePreviewByType & batchUpgradeBuildingsByType upgrade same-type buildings lowest-level-first within resource and builder limits', () => {
  const now = 1_700_000_000_000;
  const base = createInitialVillage();

  // Case 1: not yet built
  const missingPreview = getBatchUpgradePreviewByType(base, 'mortar');
  assert.equal(missingPreview.upgradeableCount, 0);
  assert.equal(missingPreview.blockedReason, '尚未建造');

  // Case 2: non-upgradeable decoration
  const decoVillage: VillageState = {
    ...base,
    buildings: [
      ...base.buildings,
      { id: 'flag_1', type: 'flag', level: 1, gx: 2, gy: 2 },
    ],
  };
  assert.equal(getBatchUpgradePreviewByType(decoVillage, 'flag').blockedReason, '不可升级');

  const cannonLv2Cost = getBuildingLevelStats('cannon', 2)!.cost;
  const wallLv2Cost = getBuildingLevelStats('wall', 2)!.cost;

  // Case 3: multiple cannons at different levels, limited by gold & builders
  const cannonVillage: VillageState = {
    ...base,
    townHallLevel: 5,
    buildersTotal: 2,
    gold: cannonLv2Cost * 2 + 1000,
    buildings: [
      ...base.buildings.filter((b) => b.type !== 'cannon'),
      { id: 'c_high', type: 'cannon', level: 2, gx: 4, gy: 4 },
      { id: 'c_low_1', type: 'cannon', level: 1, gx: 8, gy: 4 },
      { id: 'c_low_2', type: 'cannon', level: 1, gx: 12, gy: 4 },
    ],
  };

  // Both Lv.1 cannons upgrade within buildersTotal=2; 3rd (c_high) is blocked by builder limit
  const preview = getBatchUpgradePreviewByType(cannonVillage, 'cannon');
  assert.equal(preview.upgradeableCount, 2);
  assert.equal(preview.totalGoldCost, cannonLv2Cost * 2);

  const batchRes = batchUpgradeBuildingsByType(cannonVillage, 'cannon', now);
  assert.equal(batchRes.ok, true);
  assert.equal(batchRes.upgradedCount, 2);
  assert.equal(batchRes.totalGoldSpent, cannonLv2Cost * 2);
  assert.equal(batchRes.next.gold, 1000);
  assert.deepEqual(batchRes.upgradedIds.sort(), ['c_low_1', 'c_low_2']);
  assert.equal(getBusyBuilderCount(batchRes.next), 2);

  // Subsequent preview with 0 free builders should report 无空闲工人
  const afterPreview = getBatchUpgradePreviewByType(batchRes.next, 'cannon');
  assert.equal(afterPreview.upgradeableCount, 0);
  assert.equal(afterPreview.blockedReason, '无空闲工人');

  // Case 4: Instant upgrades (walls) bypass builder limit and upgrade as many as gold allows
  const wallGold = wallLv2Cost * 2 + Math.max(1, Math.floor(wallLv2Cost / 2));
  const wallVillage: VillageState = {
    ...batchRes.next,
    gold: wallGold,
    buildings: [
      ...batchRes.next.buildings.filter((b) => b.type !== 'wall'),
      { id: 'w_1', type: 'wall', level: 1, gx: 0, gy: 0 },
      { id: 'w_2', type: 'wall', level: 1, gx: 1, gy: 0 },
      { id: 'w_3', type: 'wall', level: 1, gx: 2, gy: 0 },
    ],
  };
  const wallRes = batchUpgradeBuildingsByType(wallVillage, 'wall', now);
  assert.equal(wallRes.ok, true);
  assert.equal(wallRes.upgradedCount, 2);
  assert.equal(wallRes.totalGoldSpent, wallLv2Cost * 2);
  assert.equal(wallRes.next.gold, wallGold - wallLv2Cost * 2);
  const upgradedWalls = wallRes.next.buildings.filter((b) => b.type === 'wall' && b.level === 2);
  assert.equal(upgradedWalls.length, 2);
});

test('Dynamic map expansion: autoTileVillageLayout expands mapSize beyond 28x28 when building count grows and guarantees >=1 tile clearance for non-wall buildings', () => {
  const base = createInitialVillage();
  const denseBuildings: VillageState['buildings'] = [
    { id: 'th', type: 'town_hall', level: 8, gx: 12, gy: 12 },
  ];

  // Add 34 non-wall 3x3/2x2 buildings all piled on top of each other + 36 walls
  for (let i = 0; i < 16; i++) {
    denseBuildings.push({ id: `can_${i}`, type: 'cannon', level: 3, gx: 10, gy: 10 });
  }
  for (let i = 0; i < 12; i++) {
    denseBuildings.push({ id: `arch_${i}`, type: 'archer_tower', level: 3, gx: 10, gy: 10 });
  }
  for (let i = 0; i < 6; i++) {
    denseBuildings.push({ id: `mine_${i}`, type: 'gold_mine', level: 4, gx: 11, gy: 11 });
  }
  for (let i = 0; i < 36; i++) {
    denseBuildings.push({ id: `wall_${i}`, type: 'wall', level: 2, gx: 9, gy: 9 });
  }

  const denseVillage: VillageState = {
    ...base,
    townHallLevel: 8,
    buildings: denseBuildings,
  };

  const { nextVillage, result } = autoTileVillageLayout(denseVillage);
  assert.equal(result.ok, true);
  assert.equal(result.placedCount, denseBuildings.length);
  assert.ok(result.mapSize > GRID_SIZE, `Expected mapSize > ${GRID_SIZE}, got ${result.mapSize}`);
  assert.equal(result.expanded, true);
  assert.equal(getVillageMapSize(nextVillage), result.mapSize);
  assert.ok(result.message.includes(`${result.mapSize}×${result.mapSize}`));

  // Verify zero overlaps and >= 1 tile gap around every non-wall building
  const placed = nextVillage.buildings;
  for (let i = 0; i < placed.length; i++) {
    const a = placed[i];
    const sizeA = BUILDING_CATALOG[a.type].size;
    assert.ok(a.gx >= 0 && a.gy >= 0);
    assert.ok(a.gx + sizeA <= result.mapSize);
    assert.ok(a.gy + sizeA <= result.mapSize);

    for (let j = i + 1; j < placed.length; j++) {
      const b = placed[j];
      const sizeB = BUILDING_CATALOG[b.type].size;
      const margin = a.type === 'wall' && b.type === 'wall' ? 0 : 1;
      const overlapX = a.gx - margin < b.gx + sizeB && a.gx + sizeA + margin > b.gx;
      const overlapY = a.gy - margin < b.gy + sizeB && a.gy + sizeA + margin > b.gy;
      assert.equal(
        overlapX && overlapY,
        false,
        `Buildings ${a.id} (${a.gx},${a.gy}) and ${b.id} (${b.gx},${b.gy}) violate margin=${margin}`
      );
    }
  }
});

test('ShopModal & VillageHUD render batch upgrade button and visible one-click adjust button', () => {
  const nodeRequire = createRequire(import.meta.url);
  const compileComponent = <T,>(entry: string): T => {
    const built = esbuild.buildSync({
      entryPoints: [entry],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react', 'firebase', 'firebase/*'],
      loader: { '.png': 'text' },
    });
    const mod = { exports: {} as T };
    new Function('exports', 'require', 'module', built.outputFiles[0].text)(
      mod.exports,
      nodeRequire,
      mod
    );
    return mod.exports;
  };

  const village: VillageState = {
    ...createInitialVillage(),
    townHallLevel: 5,
    gold: 5000,
    buildings: [
      ...createInitialVillage().buildings,
      { id: 'can_extra_1', type: 'cannon', level: 1, gx: 4, gy: 4 },
      { id: 'can_extra_2', type: 'cannon', level: 1, gx: 8, gy: 4 },
    ],
  };

  const { ShopModal } = compileComponent<{
    ShopModal: typeof import('../components/ShopModal').ShopModal;
  }>('src/components/ShopModal.tsx');

  const shopHtml = renderToStaticMarkup(
    React.createElement(ShopModal, {
      village,
      onClose: () => {},
      onSelectBuilding: () => {},
      onBatchUpgradeBuilding: () => {},
    })
  );
  assert.ok(shopHtml.includes('shop-batch-upgrade-cannon'));
  assert.ok(shopHtml.includes('一键升级'));

  const { VillageHUD } = compileComponent<{
    VillageHUD: typeof import('../components/VillageHUD').VillageHUD;
  }>('src/components/VillageHUD.tsx');

  const hudHtml = renderToStaticMarkup(
    React.createElement(VillageHUD, {
      village,
      nowMs: Date.now(),
      muted: false,
      selectedBuilding: null,
      placingType: null,
      movingBuildingId: null,
      toastMessage: null,
      claimableMissions: 0,
      clanChatOpen: false,
      unreadClanMessages: 0,
      onToggleMute: () => {},
      onOpenSettings: () => {},
      onPause: () => {},
      onZoom: () => {},
      onCenterView: () => {},
      onOpenShop: () => {},
      onOpenBarracks: () => {},
      onOpenLaboratory: () => {},
      onOpenClanCastle: () => {},
      onOpenHeroAltar: () => {},
      onToggleClanChat: () => {},
      onOpenMissions: () => {},
      onOpenReplays: () => {},
      onOpenAttack: () => {},
      onOpenClanWar: () => {},
      onOpenFriendlyChallenge: () => {},
      onOpenNightRaid: () => {},
      onOpenRelics: () => {},
      onOpenExpedition: () => {},
      onOpenHeroEquipment: () => {},
      onCollectAll: () => {},
      onCollectBuilding: () => {},
      onUpgradeBuilding: () => {},
      onFinishWithGems: () => {},
      onStartMoveBuilding: () => {},
      onEnterEditMode: () => {},
      onAutoTileLayout: () => {},
      onGenerateThumbnail: () => {},
      onOpenGuide: () => {},
      onExecuteTutorialAction: () => {},
      onClaimTutorialReward: () => {},
      onDismissTutorialBanner: () => {},
      onCancelPlacementOrMove: () => {},
      onDeselect: () => {},
    })
  );
  assert.ok(hudHtml.includes('hud-auto-tile-btn'));
  assert.ok(hudHtml.includes('一键微调'));
});

test('Mechanic-first Legendary Hero Equipment: zero stat bloat, level-scaled mechanics, combat triggers & deterministic replay', () => {
  // 1. Verify all 4 pure-mechanic Legendary items add 0% HP/DPS/DR and scale mechanics per level
  const pureLegendaries = [
    'earthshaker_hammer',
    'phoenix_heart_plate',
    'ricochet_prism_bow',
    'mirror_veil_cloak',
  ] as const;

  for (const id of pureLegendaries) {
    const def = HERO_EQUIPMENT_CATALOG[id];
    assert.equal(def.rarity, 'legendary');
    assert.equal(def.isMechanicFocused, true);
    assert.equal(def.baseHpBonusPercent, 0);
    assert.equal(def.baseDpsBonusPercent, 0);
    const lv1Summary = getEquipmentMechanicSummary(id, 1);
    const lv5Summary = getEquipmentMechanicSummary(id, 5);
    assert.ok(lv1Summary.next);
    assert.notEqual(lv1Summary.current, lv5Summary.current);
  }

  let v: VillageState = {
    ...createInitialVillage(),
    expeditionDust: 1000,
    buildings: [
      ...createInitialVillage().buildings,
      { id: 'b_king_altar_mech', type: 'barbarian_king_altar', gx: 6, gy: 6, level: 3 },
      { id: 'b_queen_altar_mech', type: 'archer_queen_altar', gx: 20, gy: 6, level: 3 },
    ],
  };

  for (const id of pureLegendaries) {
    v = unlockOrUpgradeEquipment(v, id);
    v = unlockOrUpgradeEquipment(v, id);
    v = unlockOrUpgradeEquipment(v, id); // Lv.3
  }
  v = equipHeroItem(v, 'barbarian_king', 'earthshaker_hammer');
  v = equipHeroItem(v, 'barbarian_king', 'phoenix_heart_plate');
  v = equipHeroItem(v, 'archer_queen', 'ricochet_prism_bow');
  v = equipHeroItem(v, 'archer_queen', 'mirror_veil_cloak');

  const kingPassives = getHeroEquipmentPassives(v.heroEquipment, 'barbarian_king');
  const queenPassives = getHeroEquipmentPassives(v.heroEquipment, 'archer_queen');
  assert.equal(kingPassives.hpMult, 1.0);
  assert.equal(kingPassives.dpsMult, 1.0);
  assert.equal(kingPassives.hasEarthshakerHammer, true);
  assert.equal(kingPassives.hasPhoenixHeart, true);
  assert.equal(queenPassives.hpMult, 1.0);
  assert.equal(queenPassives.dpsMult, 1.0);
  assert.equal(queenPassives.hasRicochetPrism, true);
  assert.equal(queenPassives.hasMirrorVeil, true);

  // 2. Combat test: Earthshaker Leap wall-crush + stun, Phoenix Death Defiance + invuln + taunt,
  //    Ricochet Prism Bounce + Piercing Beam trap disarm, Mirror Veil Clones + Phase Evade
  const testLayout = [
    { type: 'town_hall' as const, level: 7, gx: 12, gy: 11 },
    { type: 'wall' as const, level: 2, gx: 10, gy: 12 },
    { type: 'wall' as const, level: 2, gx: 10, gy: 13 },
    { type: 'cannon' as const, level: 5, gx: 11, gy: 12 },
    { type: 'archer_tower' as const, level: 5, gx: 13, gy: 9 },
    { type: 'wizard_tower' as const, level: 6, gx: 13, gy: 14 },
    { type: 'mortar' as const, level: 5, gx: 15, gy: 13 },
    { type: 'gold_storage' as const, level: 6, gx: 16, gy: 9 },
    { type: 'elixir_storage' as const, level: 6, gx: 17, gy: 12 },
    { type: 'bomb' as const, level: 2, gx: 15, gy: 12 },
  ];

  const battle = createBattleState({
    targetName: '机制传奇试炼阵',
    targetTH: 7,
    isCampaign: false,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: testLayout,
    playerVillage: v,
  });

  // Deploy Queen first at (8, 12.5) aligned with cannon (11,12) and bomb (15,12)
  battle.selectedCard = { kind: 'hero', heroType: 'archer_queen' };
  assert.equal(deployCardAt(battle, 8, 12.5).deployed, true);
  const queen = battle.troops.find((t) => t.isHero && t.heroKind === 'archer_queen')!;
  assert.ok(queen);

  // Trigger Queen ability -> spawns Mirror Clones instead of generic archers
  const queenAb = activateHeroQueenAbility(battle);
  assert.equal(queenAb.deployed, true);
  const mirrorClones = battle.troops.filter((t) => t.isMirrorClone && !t.dead);
  const expectedClones = getEquipmentMechanicParams('mirror_veil_cloak', 3)!.abilityCloneCount;
  assert.equal(mirrorClones.length, expectedClones, 'Mirror Veil should summon scaled mirror clones');

  // Step combat forward so Queen & clones fire ricochet arrows and Queen's 4th shot piercing beam
  for (let i = 0; i < 95; i++) {
    stepBattle(battle, 0.05);
  }
  assert.equal(battle.phase, 'fighting', 'Battle should still be active during Queen volley');
  assert.equal(queen.dead, false, 'Queen should still be alive');
  assert.ok((queen.heroAttackCount ?? 0) >= 4, 'Queen should reach piercing beam cadence');
  const bombTrap = battle.buildings.find((b) => b.type === 'bomb')!;
  assert.ok(
    battle.destructionPercent > 0 || bombTrap.destroyed,
    'Ricochet and beam attacks should damage structures or disarm traps'
  );

  // Trigger Queen damage -> Mirror Veil Phase Evade activates cloak & decoy
  queen.phaseEvadeCooldown = 0;
  queen.cloakTimer = 0;
  const clonesBeforeEvade = battle.troops.filter((t) => t.isMirrorClone).length;
  battle.projectiles.push({
    id: 'test_queen_evade_hit',
    kind: 'arrow',
    startX: 13,
    startY: 9,
    x: queen.x,
    y: queen.y,
    targetX: queen.x,
    targetY: queen.y,
    targetEntityId: queen.id,
    targetIsTroop: true,
    progress: 0.99,
    duration: 0.1,
    arcHeight: 0.2,
    damage: 100,
    splashRadius: 0,
    hitsAir: false,
    hitsGround: true,
  });
  stepBattle(battle, 0.05);
  assert.ok((queen.cloakTimer ?? 0) > 0, 'Mirror Veil Phase Evade should cloak Queen on hit');
  assert.ok(
    battle.troops.filter((t) => t.isMirrorClone).length > clonesBeforeEvade,
    'Phase Evade should drop a decoy clone'
  );

  // Deploy King in fresh battle at (6, 12.5) facing blocking wall at x=10 and intact defenses
  const kingBattle = createBattleState({
    targetName: '蛮王传奇试炼阵',
    targetTH: 7,
    isCampaign: false,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: testLayout,
    playerVillage: v,
  });
  kingBattle.selectedCard = { kind: 'hero', heroType: 'barbarian_king' };
  assert.equal(deployCardAt(kingBattle, 6, 12.5).deployed, true);
  const king = kingBattle.troops.find((t) => t.isHero && t.heroKind === 'barbarian_king')!;
  assert.ok(king);

  // Activate Earthshaker Hammer Leap ability -> leaps over wall, crushes blocking wall, stuns cannon
  const kingAb = activateHeroKingAbility(kingBattle);
  assert.equal(kingAb.deployed, true);
  assert.ok(king.x > 8, 'King should leap toward the core defense');
  const cannon = kingBattle.buildings.find((b) => b.type === 'cannon')!;
  assert.ok(
    cannon.destroyed || (cannon.stunTimer ?? 0) > 0,
    'Earthshaker leap should stun or smash nearby defense'
  );
  const crushedWall = kingBattle.buildings.find((b) => b.type === 'wall' && b.gx === 10 && b.gy === 12)!;
  assert.equal(crushedWall.destroyed, true, 'Earthshaker leap should crush blocking wall along path');

  // Simulate lethal hit on King -> triggers Phoenix Heart Plate Death Defiance + invuln + taunt
  king.hp = 10;
  cannon.stunTimer = 0;
  kingBattle.projectiles.push({
    id: 'test_lethal_cannonball',
    kind: 'cannonball',
    startX: 11,
    startY: 12,
    x: king.x,
    y: king.y,
    targetX: king.x,
    targetY: king.y,
    targetEntityId: king.id,
    targetIsTroop: true,
    progress: 0.99,
    duration: 0.1,
    arcHeight: 0.2,
    damage: 5000,
    splashRadius: 0,
    hitsAir: false,
    hitsGround: true,
  });
  stepBattle(kingBattle, 0.05);
  assert.equal(king.dead, false, 'Phoenix Heart Plate must prevent first lethal death');
  assert.equal(king.phoenixReviveUsed, true);
  assert.ok((king.invulnTimer ?? 0) > 1.5, 'Phoenix revive should grant invulnerability');
  assert.ok(king.hp > 100, 'Phoenix revive should restore % max HP');
  const anyTaunted = kingBattle.buildings.some((b) => !b.destroyed && b.tauntedTargetId === king.id);
  assert.equal(anyTaunted, true, 'Phoenix revive should taunt nearby defenses');

  // Verify subsequent hit during invuln deals 0 damage
  const hpBeforeInvulnHit = king.hp;
  kingBattle.projectiles.push({
    id: 'test_invuln_block',
    kind: 'cannonball',
    startX: 11,
    startY: 12,
    x: king.x,
    y: king.y,
    targetX: king.x,
    targetY: king.y,
    targetEntityId: king.id,
    targetIsTroop: true,
    progress: 0.99,
    duration: 0.1,
    arcHeight: 0.2,
    damage: 2500,
    splashRadius: 0,
    hitsAir: false,
    hitsGround: true,
  });
  stepBattle(kingBattle, 0.05);
  assert.equal(king.hp, hpBeforeInvulnHit, 'Invulnerability timer must block incoming damage');

  // 3. Deterministic Replay (natural combat only) preserves heroEquipment & reproduces exact mechanic outcome
  const replayBattle = createBattleState({
    targetName: '回放验证试炼阵',
    targetTH: 7,
    isCampaign: false,
    rewardGold: 1000,
    rewardElixir: 1000,
    layout: testLayout,
    playerVillage: v,
  });
  replayBattle.selectedCard = { kind: 'hero', heroType: 'barbarian_king' };
  assert.equal(deployCardAt(replayBattle, 6, 12.5).deployed, true);
  replayBattle.selectedCard = { kind: 'hero', heroType: 'archer_queen' };
  assert.equal(deployCardAt(replayBattle, 8, 9).deployed, true);
  for (let i = 0; i < 30; i++) stepBattle(replayBattle, 0.025);
  assert.equal(activateHeroKingAbility(replayBattle).deployed, true);
  assert.equal(activateHeroQueenAbility(replayBattle).deployed, true);
  for (let i = 0; i < 240; i++) stepBattle(replayBattle, 0.025);
  finalizeBattle(replayBattle, true);

  const replay = buildReplayFromBattle(replayBattle, 1_700_000_090_000);
  assert.equal(replay.heroEquipment?.equippedKing?.weapon, 'earthshaker_hammer');
  assert.equal(replay.heroEquipment?.equippedQueen?.armor, 'mirror_veil_cloak');
  const playback = createReplayPlayback(replay, 1);
  while (!playback.finished) {
    stepReplayPlayback(playback, 0.05);
  }
  assert.equal(
    playback.battle.destructionPercent,
    replayBattle.destructionPercent,
    'Replay with pure-mechanic Legendary Equipment must match destruction deterministically'
  );
  assert.equal(playback.battle.stars, replayBattle.stars);

  // 4. UI renders all 4 equipment items per hero + zero-stat-bloat mechanic labels
  assert.equal(getHeroEquipmentListByHero('barbarian_king').length, 4);
  assert.equal(getHeroEquipmentListByHero('archer_queen').length, 4);
  const nodeRequire = createRequire(import.meta.url);
  const built = esbuild.buildSync({
    entryPoints: ['src/components/HeroEquipmentModal.tsx'],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react', 'firebase', 'firebase/*'],
    loader: { '.png': 'text' },
  });
  const mod = {
    exports: {} as {
      HeroEquipmentModal: typeof import('../components/HeroEquipmentModal').HeroEquipmentModal;
    },
  };
  new Function('exports', 'require', 'module', built.outputFiles[0].text)(
    mod.exports,
    nodeRequire,
    mod
  );
  const eqModalHtml = renderToStaticMarkup(
    React.createElement(mod.exports.HeroEquipmentModal, {
      village: v,
      onClose: () => {},
      onUnlockOrUpgrade: () => {},
      onEquip: () => {},
      onUnequip: () => {},
    })
  );
  assert.ok(eqModalHtml.includes('equipment-card-earthshaker_hammer'));
  assert.ok(eqModalHtml.includes('equipment-card-phoenix_heart_plate'));
  assert.ok(eqModalHtml.includes('纯机制传奇'));
  assert.ok(eqModalHtml.includes('机制主导，无数值膨胀'));
});

test('Dual Hero Synergy ("王权风暴") triggers time-dilation curve, 4-stage full-screen VFX sequence, canvas render & replay parity', () => {
  let v = createInitialVillage();
  v = {
    ...v,
    townHallLevel: 9,
    buildings: [
      ...v.buildings,
      { id: 'b_king_altar_1', type: 'barbarian_king_altar', gx: 18, gy: 4, level: 5 },
      { id: 'b_queen_altar_1', type: 'archer_queen_altar', gx: 20, gy: 6, level: 5 },
    ],
  };

  const stage = CAMPAIGN_STAGES[0];
  const battle = createBattleState({
    targetName: stage.name,
    targetTH: stage.recommendedTH,
    isCampaign: true,
    campaignStageId: stage.id,
    rewardGold: stage.rewardGold,
    rewardElixir: stage.rewardElixir,
    layout: stage.buildings,
    playerVillage: v,
  });

  // Normal time scale before activation
  assert.equal(getBattleTimeScale(battle), 1.0);

  battle.selectedCard = { kind: 'hero', heroType: 'barbarian_king' };
  assert.equal(deployCardAt(battle, 2, 2).deployed, true);
  battle.selectedCard = { kind: 'hero', heroType: 'archer_queen' };
  assert.equal(deployCardAt(battle, 4, 2).deployed, true);

  // Advance slightly so heroes settle, then trigger Wangquan Storm
  for (let i = 0; i < 10; i++) stepBattle(battle, 0.025);
  const elapsedBeforeSynergy = battle.elapsedSec;

  battle.dualHeroSynergyCharge = DUAL_HERO_SYNERGY_CHARGE_MAX;
  const pools = createVFXPools();
  const syn = activateDualHeroSynergy(battle, pools);
  assert.equal(syn.activated, true);

  // Stage 1 immediately populated hitstop, time dilation, synergy VFX timer & screen particles
  assert.ok(battle.hitstopTimer >= 0.08);
  assert.equal(battle.timeDilationTimer, DUAL_HERO_TIME_DILATION_SEC);
  assert.equal(battle.synergyVfxTimer, DUAL_HERO_SYNERGY_VFX_DURATION_SEC);
  assert.equal(battle.synergyVfxStageTriggered, 1);
  assert.ok(battle.synergyVfxAnchor);
  assert.ok(
    pools.screenParticles.filter((sp) => sp.active).length >= 60,
    'Stage 1 should emit radial streaks and prism shards across viewport'
  );

  // During hitstop, combat timescale is 0
  assert.equal(getBattleTimeScale(battle), 0);
  stepBattle(battle, 0.05, pools);
  stepBattle(battle, 0.05, pools);
  assert.equal(battle.hitstopTimer, 0);

  // Immediately after hitstop, time dilation slows combat to DUAL_HERO_TIME_DILATION_MIN_SCALE
  const slowScale = getBattleTimeScale(battle);
  assert.equal(slowScale, DUAL_HERO_TIME_DILATION_MIN_SCALE);

  // Step through 0.30s real time -> Stage 2 fires, combat elapsed advances slowed
  for (let i = 0; i < 6; i++) {
    stepBattle(battle, 0.05, pools);
  }
  assert.ok((battle.synergyVfxStageTriggered ?? 0) >= 2);
  const combatAdvanceDuringSlowMo = battle.elapsedSec - elapsedBeforeSynergy;
  assert.ok(
    combatAdvanceDuringSlowMo < 0.25,
    `Combat time should be dilated (<0.25s for 0.30s+ real time), got ${combatAdvanceDuringSlowMo}`
  );

  // Step halfway through ease-out window (~0.45s more -> ~0.75s total) -> Stage 3 fires & scale eases upward
  for (let i = 0; i < 9; i++) {
    stepBattle(battle, 0.05, pools);
  }
  assert.ok((battle.synergyVfxStageTriggered ?? 0) >= 3);
  const midEaseScale = getBattleTimeScale(battle);
  assert.ok(
    midEaseScale > DUAL_HERO_TIME_DILATION_MIN_SCALE && midEaseScale <= 1.0,
    `Time scale should ease back toward 1.0, got ${midEaseScale}`
  );

  // Step past 1.25s total -> Stage 4 fires & timeScale returns cleanly to 1.0
  for (let i = 0; i < 12; i++) {
    stepBattle(battle, 0.05, pools);
  }
  assert.equal(battle.synergyVfxStageTriggered, 4);
  assert.equal(battle.timeDilationTimer, 0);
  assert.equal(getBattleTimeScale(battle), 1.0);

  // Render on mock Canvas2D context during active VFX without errors & verify callout text is drawn
  const drawnTexts: string[] = [];
  const noop = () => {};
  const mockCtx = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'measureText') return (txt: string) => ({ width: (txt?.length ?? 0) * 7 });
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
          return () => ({ addColorStop: noop });
        }
        if (prop === 'fillText' || prop === 'strokeText') {
          return (text: string) => {
            drawnTexts.push(String(text));
          };
        }
        return noop;
      },
      set() {
        return true;
      },
    }
  ) as unknown as CanvasRenderingContext2D;

  const nodeRequire = createRequire(import.meta.url);
  const builtRenderer = esbuild.buildSync({
    entryPoints: ['src/game/canvasRenderer.ts'],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    loader: { '.png': 'text' },
  });
  const rendererMod = {
    exports: {} as {
      renderBattleCanvas: typeof import('./canvasRenderer').renderBattleCanvas;
    },
  };
  new Function('exports', 'require', 'module', builtRenderer.outputFiles[0].text)(
    rendererMod.exports,
    nodeRequire,
    rendererMod
  );

  // Render a peak-ribbon snapshot on mock Canvas2D without mutating live battle timers
  rendererMod.exports.renderBattleCanvas(
    mockCtx,
    1280,
    720,
    { x: 0, y: 0, zoom: 1 },
    {
      ...battle,
      synergyVfxTimer: DUAL_HERO_SYNERGY_VFX_DURATION_SEC * 0.78,
      timeDilationTimer: DUAL_HERO_TIME_DILATION_SEC * 0.6,
    },
    pools,
    1000,
    null
  );
  assert.ok(
    drawnTexts.some((t) => t.includes('王权风暴')),
    'renderBattleCanvas should render the 王权风暴 full-screen ribbon overlay'
  );

  // Step remaining VFX duration so all screenParticles decay cleanly back to inactive
  for (let i = 0; i < 60; i++) {
    stepBattle(battle, 0.05, pools);
  }
  assert.equal(battle.synergyVfxTimer, 0);
  assert.equal(
    pools.screenParticles.filter((sp) => sp.active).length,
    0,
    'All screen-space particles must decay cleanly back to inactive'
  );

  // Verify deterministic replay parity with time dilation & synergy VFX
  finalizeBattle(battle, true);
  const replay = buildReplayFromBattle(battle, 1_700_000_120_000);
  const playback = createReplayPlayback(replay, 1);
  const pbPools = createVFXPools();
  while (!playback.finished) {
    stepReplayPlayback(playback, 0.025, pbPools);
  }
  assert.equal(playback.battle.dualHeroSynergyUsedCount, 1);
  assert.equal(playback.battle.destructionPercent, battle.destructionPercent);
  assert.equal(playback.battle.stars, battle.stars);
});

test('Clash Royale dual-bridge Troop Battle Mode mirrors towers, cycles 8-card elixir deck, steers via bridges, resolves 3-crown & overtime, preserves home army, and replays deterministically', () => {
  // 1. Verify all 5 stages have 2 Princess Towers, zero walls/traps, and createBattleState builds symmetrical non-overlapping 2-sided arenas
  const baseCheckVillage = createInitialVillage();
  for (const s of TROOP_BATTLE_STAGES) {
    assert.ok(s.defenses.length >= 2, `Stage ${s.id} should have 2 Princess Towers + turrets`);
    assert.equal(
      s.defenses.some((d) => d.type === 'wall' || isTrapBuildingType(d.type)),
      false,
      `Stage ${s.id} should remain wall-free and trap-free`
    );
    assert.equal(
      s.defenses.filter((d) => d.type === 'archer_tower').length >= 2,
      true,
      `Stage ${s.id} must define 2 Red Princess Towers`
    );
    const stageArena = createBattleState({
      targetName: s.name,
      targetTH: s.recommendedTH,
      isCampaign: false,
      rewardGold: s.rewardGold,
      rewardElixir: s.rewardElixir,
      layout: s.defenses,
      playerVillage: baseCheckVillage,
      isTroopBattleMode: true,
      troopBattleStageId: s.id,
      troopBattleArmy: s.enemyArmy,
    });
    assert.equal(stageArena.buildings.filter((b) => b.isKingTower && !b.friendlyTeam).length, 1);
    assert.equal(stageArena.buildings.filter((b) => b.isKingTower && b.friendlyTeam).length, 1);
    assert.equal(stageArena.buildings.filter((b) => b.isPrincessTower && !b.friendlyTeam).length, 2);
    assert.equal(stageArena.buildings.filter((b) => b.isPrincessTower && b.friendlyTeam).length, 2);
    for (let i = 0; i < stageArena.buildings.length; i++) {
      for (let j = i + 1; j < stageArena.buildings.length; j++) {
        const a = stageArena.buildings[i];
        const b = stageArena.buildings[j];
        const overlaps =
          a.gx < b.gx + b.size &&
          a.gx + a.size > b.gx &&
          a.gy < b.gy + b.size &&
          a.gy + a.size > b.gy;
        assert.equal(overlaps, false, `Stage ${s.id} buildings ${a.id} and ${b.id} overlap`);
      }
    }
  }

  const stage = TROOP_BATTLE_STAGES[0];
  const baseVillage = createInitialVillage();
  const emptyArmyVillage: VillageState = {
    ...baseVillage,
    townHallLevel: 5,
    gold: 1000,
    elixir: 1000,
    relicShards: 10,
    troopLevels: {
      ...baseVillage.troopLevels,
      barbarian: 4,
      archer: 4,
      giant: 4,
      valkyrie: 3,
      hog_rider: 3,
      balloon: 3,
    },
    army: {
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
    spells: {
      heal: 0,
      rage: 0,
      lightning: 0,
      jump: 0,
      freeze: 0,
    },
  };

  const pools = createVFXPools();
  const battle = createBattleState({
    targetName: `${stage.name} · 皇室双桥对战`,
    targetTH: stage.recommendedTH,
    isCampaign: false,
    rewardGold: stage.rewardGold,
    rewardElixir: stage.rewardElixir,
    layout: stage.defenses,
    playerVillage: emptyArmyVillage,
    isTroopBattleMode: true,
    troopBattleStageId: stage.id,
    troopBattleArmy: stage.enemyArmy,
    troopBattleHeroKingLevel: stage.enemyHeroKingLevel,
    troopBattleHeroQueenLevel: stage.enemyHeroQueenLevel,
  });

  // 2. Symmetrical Blue & Red arena buildings (stage.defenses + auto-injected King Tower, mirrored) & 8-card CR deck even with empty village army
  assert.equal(battle.isTroopBattleMode, true);
  assert.equal(battle.troopBattleStageId, stage.id);
  const expectedNorthCount =
    stage.defenses.length + (stage.defenses.some((d) => d.type === 'town_hall') ? 0 : 1);
  assert.equal(battle.buildings.length, expectedNorthCount * 2);
  const redBuildings = battle.buildings.filter((b) => !b.friendlyTeam);
  const blueBuildings = battle.buildings.filter((b) => b.friendlyTeam);
  assert.equal(redBuildings.length, expectedNorthCount);
  assert.equal(blueBuildings.length, expectedNorthCount);
  assert.equal(redBuildings.filter((b) => b.isKingTower).length, 1);
  assert.equal(blueBuildings.filter((b) => b.isKingTower).length, 1);
  assert.equal(redBuildings.filter((b) => b.isPrincessTower).length, 2);
  assert.equal(blueBuildings.filter((b) => b.isPrincessTower).length, 2);

  assert.equal(battle.crPlayerElixir, CR_START_ELIXIR);
  assert.equal(battle.crEnemyElixir, CR_START_ELIXIR);
  assert.equal(battle.crMaxElixir, CR_MAX_ELIXIR);
  assert.equal(battle.crHand?.length, 4);
  assert.ok(battle.crNextCard);
  assert.equal(battle.crDeckQueue?.length, 3);
  assert.equal(battle.crPlayerCrowns, 0);
  assert.equal(battle.crEnemyCrowns, 0);

  // 3. Deployment validation: South allowed, River blocked, North blocked initially for troops, Spells allowed anywhere
  const troopCard = battle.crHand!.find((c) => c.kind === 'troop')!;
  assert.equal(isValidClashRoyaleDeployPoint(battle, troopCard, 7.5, 17.5), true);
  assert.equal(isValidClashRoyaleDeployPoint(battle, troopCard, 7.5, 14), false); // River
  assert.equal(isValidClashRoyaleDeployPoint(battle, troopCard, 6, 10), false); // Locked Red half
  assert.equal(
    isValidClashRoyaleDeployPoint(battle, { id: 'sp', kind: 'spell', type: 'heal', cost: 3 }, 6, 7),
    true
  );

  // 4. Play hand card 0 on Left South lane -> deducts Elixir, cycles deck, spawns friendly troop, logs handIndex
  const hand0Before = battle.crHand![0];
  const nextBefore = battle.crNextCard!;
  assert.equal(selectClashRoyaleHandCard(battle, 0), true);
  const playRes = deployCardAt(battle, CR_LEFT_BRIDGE_X, 18.0, pools);
  assert.equal(playRes.deployed, true);
  assert.equal(
    Math.abs((battle.crPlayerElixir ?? 0) - (CR_START_ELIXIR - hand0Before.cost)) < 0.001,
    true
  );
  assert.equal(battle.crHand![0].id, nextBefore.id);
  assert.equal(battle.replayEvents.length, 1);
  assert.equal(battle.replayEvents[0].handIndex, 0);

  // 5. Simulate elixir regeneration, AI opponent deployments, and bridge pathfinding
  for (let i = 0; i < 120; i++) {
    stepBattle(battle, 0.05, pools);
  }
  assert.ok(
    battle.troops.some((t) => t.defendingTeam),
    'Enemy AI should spend CR Elixir to deploy Red troops'
  );

  // Check bridge funneling: ground troop far on left bank across river moves toward Left Bridge X first
  const testWalker = battle.troops.find(
    (t) => !t.dead && !t.defendingTeam && !t.isAir && t.type !== 'hog_rider'
  );
  if (testWalker) {
    testWalker.x = 3.0;
    testWalker.y = 17.5;
    stepBattle(battle, 0.2, pools);
    // Should still stay outside unbridged water channel or steer toward CR_LEFT_BRIDGE_X (7.5)
    assert.ok(testWalker.x >= 3.0, 'Ground walker should steer east toward left bridge');
  }

  // 6. Test 2x Double Elixir rate when <= 60s
  battle.crPlayerElixir = 2.0;
  battle.timeRemainingSec = 55;
  for (let i = 0; i < 20; i++) stepBattle(battle, 0.05, pools);
  assert.equal(battle.crDoubleElixir, true);
  assert.ok(
    (battle.crPlayerElixir ?? 0) >= 2.0 + CR_ELIXIR_REGEN_PER_SEC * 1.9,
    'Double elixir should regenerate at ~2x rate in final 60s'
  );

  // 7. Destroying Red Left Princess Tower grants +1 Crown & unlocks North Left Pocket
  const redLeftPrincess = battle.buildings.find(
    (b) => !b.friendlyTeam && b.isPrincessTower && b.crLane === 'left'
  )!;
  redLeftPrincess.hp = 1;
  battle.crPlayerElixir = 10;
  const spellIdx = battle.crHand!.findIndex(
    (c) => c.kind === 'spell' && c.type === 'lightning'
  );
  if (spellIdx >= 0) {
    playClashRoyaleCardAt(
      battle,
      spellIdx,
      redLeftPrincess.gx + redLeftPrincess.size / 2,
      redLeftPrincess.gy + redLeftPrincess.size / 2,
      pools
    );
  } else {
    battle.troops.push({
      id: 'test_finisher',
      type: 'barbarian',
      level: 5,
      x: redLeftPrincess.gx + 1,
      y: redLeftPrincess.gy + redLeftPrincess.size + 0.3,
      hp: 9999,
      maxHp: 9999,
      isAir: false,
      targetId: redLeftPrincess.id,
      attackCooldown: 0,
      walkPhase: 0,
      facingX: 0,
      facingY: -1,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      koTimer: 0,
      dead: false,
      rageTimer: 10,
      healTimer: 0,
      jumpTimer: 0,
    });
    for (let i = 0; i < 25; i++) stepBattle(battle, 0.05, pools);
  }
  assert.equal(redLeftPrincess.destroyed, true);
  assert.ok((battle.crPlayerCrowns ?? 0) >= 1, 'Destroying Red Princess Tower awards at least 1 crown');
  assert.equal(
    isValidClashRoyaleDeployPoint(battle, troopCard, 6.0, 10.5),
    true,
    'Falling Red Left Princess Tower unlocks North Left deployment pocket'
  );
  assert.equal(
    isValidClashRoyaleDeployPoint(battle, troopCard, 20.5, 10.5),
    false,
    'North Right pocket remains locked while Red Right Princess Tower stands'
  );

  // 8. Destroying Red King Tower awards instant 3 Crowns and ends battle with Victory
  const redKing = battle.buildings.find((b) => !b.friendlyTeam && b.isKingTower)!;
  redKing.hp = 1;
  battle.troops.push({
    id: 'test_king_slayer',
    type: 'barbarian',
    level: 5,
    x: redKing.gx + redKing.size / 2,
    y: redKing.gy + redKing.size + 0.3,
    hp: 9999,
    maxHp: 9999,
    isAir: false,
    targetId: redKing.id,
    attackCooldown: 0,
    walkPhase: 0,
    facingX: 0,
    facingY: -1,
    hitFlashTimer: 0,
    attackAnimTimer: 0,
    koTimer: 0,
    dead: false,
    rageTimer: 10,
    healTimer: 0,
    jumpTimer: 0,
  });
  let endGuard = 0;
  while (battle.phase !== 'ended' && endGuard < 120) {
    stepBattle(battle, 0.05, pools);
    endGuard += 1;
  }
  assert.equal(battle.phase, 'ended');
  assert.equal(battle.crPlayerCrowns, 3);
  assert.equal(battle.stars, 3);
  assert.ok(battle.result);
  assert.equal(battle.result.victory, true);
  assert.equal(battle.result.crPlayerCrowns, 3);
  assert.equal(battle.result.isTroopBattleMode, true);

  // 9. Sudden Death Overtime trigger & Draw check on an isolated duel state
  const otBattle = createBattleState({
    targetName: `${stage.name} · 加时赛校验`,
    targetTH: stage.recommendedTH,
    isCampaign: false,
    rewardGold: stage.rewardGold,
    rewardElixir: stage.rewardElixir,
    layout: stage.defenses,
    playerVillage: emptyArmyVillage,
    isTroopBattleMode: true,
    troopBattleStageId: stage.id,
    troopBattleArmy: stage.enemyArmy,
  });
  otBattle.timeRemainingSec = 0.05;
  stepBattle(otBattle, 0.1, pools);
  assert.equal(otBattle.phase, 'fighting', 'Tied crowns at 0s must enter Sudden Death Overtime');
  assert.equal(otBattle.crOvertime, true);
  assert.ok(otBattle.timeRemainingSec >= CR_OVERTIME_SEC - 0.2);

  // Run overtime clock down with completely symmetrical full HP towers -> ends in Draw!
  otBattle.timeRemainingSec = 0.05;
  for (let i = 0; i < 15; i++) stepBattle(otBattle, 0.05, pools);
  assert.equal(otBattle.phase, 'ended');
  assert.equal(otBattle.result?.crDraw, true);
  assert.equal(otBattle.result?.victory, false);

  // 10. Verify zero home army/spell loss & replay recording/playback parity
  const cleanBattle = createBattleState({
    targetName: `${stage.name} · 皇室双桥对战`,
    targetTH: stage.recommendedTH,
    isCampaign: false,
    rewardGold: stage.rewardGold,
    rewardElixir: stage.rewardElixir,
    layout: stage.defenses,
    playerVillage: emptyArmyVillage,
    isTroopBattleMode: true,
    troopBattleStageId: stage.id,
    troopBattleArmy: stage.enemyArmy,
  });
  cleanBattle.crPlayerElixir = 10;
  playClashRoyaleCardAt(cleanBattle, 0, CR_LEFT_BRIDGE_X, 18.0, pools);
  playClashRoyaleCardAt(cleanBattle, 1, CR_RIGHT_BRIDGE_X, 18.0, pools);
  for (let i = 0; i < 80; i++) stepBattle(cleanBattle, 0.05, pools);
  const finalClean = finalizeBattle(cleanBattle, true);
  const replay = buildReplayFromBattle(cleanBattle, 1_700_000_200_000);
  assert.equal(replay.isTroopBattleMode, true);
  assert.equal(replay.crDeck?.length, 8);
  assert.equal(replay.events.length, 2);

  const afterVillage = applyBattleResultToVillage(emptyArmyVillage, battle.result!, undefined, replay);
  assert.deepEqual(afterVillage.army, emptyArmyVillage.army, 'CR Troop Battle must not consume village troops');
  assert.deepEqual(afterVillage.spells, emptyArmyVillage.spells, 'CR Troop Battle must not consume village spells');
  assert.ok(afterVillage.gold > emptyArmyVillage.gold);
  assert.ok(afterVillage.elixir > emptyArmyVillage.elixir);
  assert.equal(afterVillage.relicShards, (emptyArmyVillage.relicShards ?? 0) + stage.rewardRelicShards);
  assert.ok((afterVillage.clearedTroopBattleStages ?? []).includes(stage.id));
  assert.equal((afterVillage.troopBattleStars ?? {})[stage.id], 3);

  const playback = createReplayPlayback(replay, 1);
  const pbPools = createVFXPools();
  let pbGuard = 0;
  while (!playback.finished && pbGuard < 6000) {
    stepReplayPlayback(playback, 0.025, pbPools);
    pbGuard += 1;
  }
  assert.equal(playback.finished, true);
  assert.equal(playback.battle.crPlayerCrowns, finalClean.crPlayerCrowns);
  assert.equal(playback.battle.crEnemyCrowns, finalClean.crEnemyCrowns);
  assert.equal(playback.battle.destructionPercent, finalClean.destructionPercent);

  // 11. Verify AttackSelectorModal, BattleHUD, and BattleResultModal render Clash Royale UI cleanly
  const nodeRequire = createRequire(import.meta.url);
  const compileComponent = <T,>(entry: string): T => {
    const built = esbuild.buildSync({
      entryPoints: [entry],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react', 'firebase', 'firebase/*'],
      loader: { '.png': 'text' },
    });
    const mod = { exports: {} as T };
    new Function('exports', 'require', 'module', built.outputFiles[0].text)(
      mod.exports,
      nodeRequire,
      mod
    );
    return mod.exports;
  };

  const { AttackSelectorModal } = compileComponent<{
    AttackSelectorModal: typeof import('../components/AttackSelectorModal').AttackSelectorModal;
  }>('src/components/AttackSelectorModal.tsx');
  const attackHtml = renderToStaticMarkup(
    React.createElement(AttackSelectorModal, {
      village: emptyArmyVillage,
      initialTab: 'troop_battle',
      onClose: () => {},
      onStartCampaign: () => {},
      onStartMultiplayer: () => {},
      onStartTroopBattle: () => {},
    })
  );
  assert.ok(attackHtml.includes('data-testid="tab-troop-battle-btn"'));
  assert.ok(attackHtml.includes('data-testid="troop-battle-panel"'));
  assert.ok(attackHtml.includes('皇室双桥对战'));
  assert.ok(!attackHtml.includes('data-testid="start-troop-battle-1" disabled=""'));

  const { BattleHUD } = compileComponent<{
    BattleHUD: typeof import('../components/BattleHUD').BattleHUD;
  }>('src/components/BattleHUD.tsx');
  const hudHtml = renderToStaticMarkup(
    React.createElement(BattleHUD, {
      battle: cleanBattle,
      muted: false,
      toastMessage: null,
      battleSpeed: 1,
      onToggleBattleSpeed: () => {},
      onSelectCard: () => {},
      onSelectCrHandIndex: () => {},
      onActivateHeroAbility: () => {},
      onActivateDualHeroSynergy: () => {},
      onActivateWarCry: () => {},
      onEndBattle: () => {},
      onToggleMute: () => {},
      onOpenSettings: () => {},
      onPause: () => {},
    })
  );
  assert.ok(hudHtml.includes('data-testid="cr-crown-scoreboard"'));
  assert.ok(hudHtml.includes('data-testid="cr-battle-dock"'));
  assert.ok(hudHtml.includes('data-testid="cr-elixir-bar"'));
  assert.ok(hudHtml.includes('data-testid="cr-hand-card-0"'));
  assert.ok(hudHtml.includes('data-testid="cr-next-card"'));

  const { BattleResultModal } = compileComponent<{
    BattleResultModal: typeof import('../components/BattleResultModal').BattleResultModal;
  }>('src/components/BattleResultModal.tsx');
  const resultHtml = renderToStaticMarkup(
    React.createElement(BattleResultModal, {
      result: battle.result!,
      onReturnHome: () => {},
    })
  );
  assert.ok(resultHtml.includes('data-testid="cr-result-metrics"'));
  assert.ok(resultHtml.includes('皇冠比分'));
  assert.ok(resultHtml.includes('皇室凯旋'));
});

test('Defense buildings apply troop-type counter multipliers (Cannon/ArcherTower/Mortar/Wizard/AirDefense) in two-sided battles', () => {
  // 1. Verify counter matrix metadata & helper outputs
  assert.equal(DEFENSE_TROOP_DAMAGE_MULTIPLIERS.cannon?.giant, 1.35);
  assert.equal(DEFENSE_TROOP_DAMAGE_MULTIPLIERS.cannon?.hog_rider, 1.3);
  assert.equal(DEFENSE_TROOP_DAMAGE_MULTIPLIERS.archer_tower?.minion, 1.35);
  assert.equal(DEFENSE_TROOP_DAMAGE_MULTIPLIERS.mortar?.barbarian, 1.4);
  assert.equal(DEFENSE_TROOP_DAMAGE_MULTIPLIERS.mortar?.giant, 0.85);
  assert.equal(DEFENSE_TROOP_DAMAGE_MULTIPLIERS.air_defense?.balloon, 1.45);

  assert.deepEqual(getDefenseDamageMultiplier('cannon', { type: 'giant', isHero: false }), {
    multiplier: 1.35,
    relation: 'advantage',
  });
  assert.deepEqual(getDefenseDamageMultiplier('mortar', { type: 'giant', isHero: false }), {
    multiplier: 0.85,
    relation: 'resistance',
  });
  assert.deepEqual(getDefenseDamageMultiplier('cannon', { type: 'barbarian', isHero: true }), {
    multiplier: 1.0,
    relation: 'neutral',
  });
  assert.equal(calculateDefenseShotDamage(100, 'cannon', { type: 'giant', isHero: false }), 135);
  assert.equal(calculateDefenseShotDamage(100, 'archer_tower', { type: 'balloon', isHero: false }), 125);
  assert.equal(calculateDefenseShotDamage(100, 'mortar', { type: 'barbarian', isHero: false }), 140);
  assert.equal(calculateDefenseShotDamage(100, 'mortar', { type: 'giant', isHero: false }), 85);

  // 2. Verify live two-sided Clash Royale combat fires projectiles carrying sourceBuildingType & applies per-target multipliers
  const stage = TROOP_BATTLE_STAGES[1]; // Includes archer_tower, cannon, and mortar
  const village = createInitialVillage();
  const battle = createBattleState({
    targetName: `${stage.name} · 克制检验`,
    targetTH: stage.recommendedTH,
    isCampaign: false,
    rewardGold: stage.rewardGold,
    rewardElixir: stage.rewardElixir,
    layout: stage.defenses,
    playerVillage: village,
    isTroopBattleMode: true,
    troopBattleStageId: stage.id,
    troopBattleArmy: stage.enemyArmy,
  });

  // Pause AI interference and isolate one Cannon + one Mortar impact test
  battle.crEnemyAiCooldown = 999;

  // Test Cannon single-target counter bonus (+35% vs Giant vs neutral Barbarian)
  const giant: BattleTroop = {
    id: 'cnt_giant',
    type: 'giant',
    level: 1,
    x: 8.5,
    y: 7.0,
    hp: 1000,
    maxHp: 1000,
    isAir: false,
    targetId: null,
    attackCooldown: 99,
    walkPhase: 0,
    facingX: 0,
    facingY: -1,
    hitFlashTimer: 0,
    attackAnimTimer: 0,
    koTimer: 0,
    dead: false,
    rageTimer: 0,
    healTimer: 0,
  };
  const barb: BattleTroop = {
    id: 'cnt_barb',
    type: 'barbarian',
    level: 1,
    x: 8.8,
    y: 7.0,
    hp: 1000,
    maxHp: 1000,
    isAir: false,
    targetId: null,
    attackCooldown: 99,
    walkPhase: 0,
    facingX: 0,
    facingY: -1,
    hitFlashTimer: 0,
    attackAnimTimer: 0,
    koTimer: 0,
    dead: false,
    rageTimer: 0,
    healTimer: 0,
  };
  battle.troops.push(giant, barb);

  battle.projectiles.push(
    {
      id: 'test_cannon_giant',
      kind: 'cannonball',
      startX: 9.5,
      startY: 3.5,
      x: 9.5,
      y: 3.5,
      targetX: giant.x,
      targetY: giant.y,
      targetEntityId: giant.id,
      targetIsTroop: true,
      progress: 0.99,
      duration: 0.25,
      arcHeight: 0.4,
      damage: 100,
      splashRadius: 0,
      hitsAir: false,
      hitsGround: true,
      sourceFriendlyTeam: false,
      sourceBuildingType: 'cannon',
    },
    {
      id: 'test_cannon_barb',
      kind: 'cannonball',
      startX: 9.5,
      startY: 3.5,
      x: 9.5,
      y: 3.5,
      targetX: barb.x,
      targetY: barb.y,
      targetEntityId: barb.id,
      targetIsTroop: true,
      progress: 0.99,
      duration: 0.25,
      arcHeight: 0.4,
      damage: 100,
      splashRadius: 0,
      hitsAir: false,
      hitsGround: true,
      sourceFriendlyTeam: false,
      sourceBuildingType: 'cannon',
    }
  );
  // Keep enemy buildings from auto-firing during this exact frame check
  for (const b of battle.buildings) b.attackCooldown = 99;
  stepBattle(battle, 0.05);

  assert.equal(1000 - giant.hp, 135, 'Cannon should deal 135 damage (+35%) to Giant');
  assert.equal(1000 - barb.hp, 100, 'Cannon should deal neutral 100 damage to Barbarian');

  // Test Mortar splash hitting Giant & Barbarian simultaneously with per-troop multipliers
  giant.hp = 1000;
  barb.hp = 1000;
  battle.projectiles.push({
    id: 'test_mortar_splash',
    kind: 'mortar',
    startX: 13.5,
    startY: 7.5,
    x: 8.65,
    y: 7.0,
    targetX: 8.65,
    targetY: 7.0,
    targetEntityId: barb.id,
    targetIsTroop: true,
    progress: 0.99,
    duration: 0.9,
    arcHeight: 4.5,
    damage: 100,
    splashRadius: 2.0,
    hitsAir: false,
    hitsGround: true,
    sourceFriendlyTeam: false,
    sourceBuildingType: 'mortar',
  });
  stepBattle(battle, 0.05);

  assert.equal(1000 - barb.hp, 140, 'Mortar splash should deal 140 damage (+40%) to Barbarian');
  assert.equal(1000 - giant.hp, 85, 'Mortar splash should deal 85 damage (-15%) to Giant');

  // Test Archer Tower vs Minion aerial counter (+35%)
  const minion: BattleTroop = {
    id: 'cnt_minion',
    type: 'minion',
    level: 1,
    x: 7.5,
    y: 8.0,
    hp: 500,
    maxHp: 500,
    isAir: true,
    targetId: null,
    attackCooldown: 99,
    walkPhase: 0,
    facingX: 0,
    facingY: -1,
    hitFlashTimer: 0,
    attackAnimTimer: 0,
    koTimer: 0,
    dead: false,
    rageTimer: 0,
    healTimer: 0,
  };
  battle.troops.push(minion);
  battle.projectiles.push({
    id: 'test_archer_minion',
    kind: 'arrow',
    startX: 7.5,
    startY: 7.5,
    x: 7.5,
    y: 7.5,
    targetX: minion.x,
    targetY: minion.y,
    targetEntityId: minion.id,
    targetIsTroop: true,
    progress: 0.99,
    duration: 0.2,
    arcHeight: 0.9,
    damage: 100,
    splashRadius: 0,
    hitsAir: true,
    hitsGround: true,
    sourceFriendlyTeam: false,
    sourceBuildingType: 'archer_tower',
  });
  stepBattle(battle, 0.05);

  assert.equal(500 - minion.hp, 135, 'Archer Tower should deal 135 damage (+35%) to Minion');

  // 3. Verify natural turret auto-fire attaches sourceBuildingType
  const redCannon = battle.buildings.find((b) => !b.friendlyTeam && b.type === 'cannon')!;
  giant.x = redCannon.gx + redCannon.size / 2;
  giant.y = redCannon.gy + redCannon.size + 1.2;
  giant.hp = 1000;
  barb.hp = 0;
  barb.dead = true;
  minion.hp = 0;
  minion.dead = true;
  redCannon.attackCooldown = 0;
  redCannon.windupTimer = 0;
  let firedSourceType: string | undefined;
  for (let i = 0; i < 12; i++) {
    stepBattle(battle, 0.05);
    const cannonProj = battle.projectiles.find((p) => p.sourceBuildingType === 'cannon');
    if (cannonProj) {
      firedSourceType = cannonProj.sourceBuildingType;
      break;
    }
  }
  assert.equal(firedSourceType, 'cannon', 'Auto-fired Cannon projectile should carry sourceBuildingType');
});

test('Daily missions scale dynamically across Town Hall levels, support rerolls, and reward daily completion milestone chest', () => {
  const dateKey = '2026-11-20';

  // 1. Town Hall 1 vs Town Hall 7 missions scaling
  const dmTH1 = generateDailyMissions(dateKey, 1);
  const dmTH7 = generateDailyMissions(dateKey, 7);

  assert.equal(dmTH1.missions.length, 3);
  assert.equal(dmTH7.missions.length, 4);

  const collectTH1 = dmTH1.missions.find((m) => m.kind === 'collect_gold');
  const collectTH7 = dmTH7.missions.find((m) => m.kind === 'collect_gold');
  if (collectTH1 && collectTH7) {
    assert.ok(collectTH7.target > collectTH1.target, 'TH7 collect target should exceed TH1');
  }

  // TH7 missions should include high-tier rewards or relic shards
  assert.ok(
    dmTH7.missions.some((m) => (m.rewardRelicShards ?? 0) > 0 || m.tier === 'elite' || m.tier === 'master'),
    'TH7 missions should have high-tier or relic shards rewards'
  );

  // 2. Village integration with ensureDailyMissions
  let v = createInitialVillage();
  v.townHallLevel = 1;
  v = ensureDailyMissions(v, dateKey);
  assert.equal(v.dailyMissions?.townHallLevel, 1);
  assert.equal(v.dailyMissions?.rerollsLeft, 1);
  assert.equal(v.dailyMissions?.allClaimedBonusClaimed, false);

  // 3. Test reroll functionality
  const missionToReroll = v.dailyMissions!.missions[1];
  const oldTitle = missionToReroll.title;
  const oldKind = missionToReroll.kind;

  const rerollRes = rerollDailyMission(v, missionToReroll.id, dateKey);
  assert.equal(rerollRes.ok, true);
  if (rerollRes.ok) {
    v = rerollRes.next;
    assert.equal(v.dailyMissions?.rerollsLeft, 0);
    const rerolledMission = v.dailyMissions!.missions[1];
    assert.notEqual(rerolledMission.kind, oldKind, 'Rerolled mission kind should differ from previous kind');
    // Attempting to reroll again when rerollsLeft is 0 fails
    const failReroll = rerollDailyMission(v, rerolledMission.id, dateKey);
    assert.equal(failReroll.ok, false);
  }

  // 4. Milestone grand completion chest: cannot claim prematurely
  const prematureChest = claimDailyCompletionChest(v, dateKey);
  assert.equal(prematureChest.ok, false, 'Chest should not be claimable before all missions completed');

  // Complete and claim all 3 missions
  for (const m of v.dailyMissions!.missions) {
    v = recordMissionProgress(v, m.kind, m.target, dateKey);
    const claimRes = claimDailyMissionReward(v, m.id, dateKey);
    assert.equal(claimRes.ok, true);
    if (claimRes.ok) {
      v = claimRes.next;
    }
  }

  assert.ok(v.dailyMissions!.missions.every((m) => m.claimed));
  // Notification bubble should indicate chest is ready
  assert.equal(getClaimableMissionCount(v), 1);

  // 5. Claim milestone chest
  const chestRewards = getDailyCompletionChestReward(v.townHallLevel);
  const goldBefore = v.gold;
  const gemsBefore = v.gems;
  const chestRes = claimDailyCompletionChest(v, dateKey);
  assert.equal(chestRes.ok, true);
  if (chestRes.ok) {
    v = chestRes.next;
    assert.equal(v.dailyMissions?.allClaimedBonusClaimed, true);
    assert.equal(v.gems, gemsBefore + chestRewards.bonusGems);
    assert.ok(v.gold >= goldBefore);
    assert.equal(getClaimableMissionCount(v), 0);

    // Cannot double-claim chest
    const doubleChest = claimDailyCompletionChest(v, dateKey);
    assert.equal(doubleChest.ok, false);
  }
});








