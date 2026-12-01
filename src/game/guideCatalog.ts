import {
  BUILDING_CATALOG,
  getHeroKingStats,
  getHeroQueenStats,
} from './catalog';
import type {
  BuildingType,
  HeroType,
  ResourceType,
  TutorialProgressState,
  TutorialStepId,
  VillageState,
} from './types';
import { getUsedClanSpace, getUsedTroopSpace } from './villageLogic';

export type TutorialActionTarget =
  | 'collect_all'
  | 'open_shop'
  | 'open_barracks'
  | 'open_attack'
  | 'open_clan_castle';

export interface TutorialStepDef {
  id: TutorialStepId;
  order: number;
  title: string;
  summary: string;
  hint: string;
  actionLabel: string;
  actionTarget: TutorialActionTarget;
  rewardType: ResourceType;
  rewardAmount: number;
}

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 'collect_resource',
    order: 1,
    title: '收集村内资源',
    summary: '点击发光的金矿/圣水收集器，或点击右下角「收矿」将资源存入仓库。',
    hint: '金矿与圣水收集器会持续自动产矿，仓库达 80% 时会有溢出提醒。',
    actionLabel: '一键收矿',
    actionTarget: 'collect_all',
    rewardType: 'gold',
    rewardAmount: 150,
  },
  {
    id: 'build_or_upgrade',
    order: 2,
    title: '建造或升级设施',
    summary: '打开「商店」建造一座新防御/资源设施，或选中大本营与建筑发起升级。',
    hint: '建筑工人空闲时即可建造或升级；升级大本营可解锁更多兵种、陷阱与英雄。',
    actionLabel: '打开商店',
    actionTarget: 'open_shop',
    rewardType: 'elixir',
    rewardAmount: 150,
  },
  {
    id: 'train_army',
    order: 3,
    title: '招募与编组部队',
    summary: '打开「练兵」消耗圣水训练野蛮人、弓箭手或巨人，填满军营迎战。',
    hint: '2 级大本营可解锁更多法术与兵种；出征后可用「一键重训」快速补兵。',
    actionLabel: '前往练兵',
    actionTarget: 'open_barracks',
    rewardType: 'elixir',
    rewardAmount: 200,
  },
  {
    id: 'first_attack',
    order: 4,
    title: '发起首次掠夺战役',
    summary: '点击左下角「进攻」，挑战哥布林战役第 1 关或联机匹配，摧毁敌方大本营。',
    hint: '战中选中兵种后点击绿色可部署边缘即可投兵；摧毁 50% 或大本营各得 1★。',
    actionLabel: '前往进攻',
    actionTarget: 'open_attack',
    rewardType: 'gems',
    rewardAmount: 15,
  },
  {
    id: 'explore_advanced',
    order: 5,
    title: '加入部落开启进阶玩法',
    summary: '前往「城堡」加入模拟部落并请求援军，或在 3/4/5 本解锁科研、英雄与部落战。',
    hint: '加入部落后可参加 5v5 部落战，与盟友侦察敌阵、切磋友谊战并观看战报回放。',
    actionLabel: '部落城堡',
    actionTarget: 'open_clan_castle',
    rewardType: 'gems',
    rewardAmount: 20,
  },
];

export function evaluateTutorialStepCompletion(
  village: VillageState,
  stepId: TutorialStepId
): boolean {
  const existing = village.tutorialProgress?.completedIds ?? [];
  if (existing.includes(stepId)) return true;

  switch (stepId) {
    case 'collect_resource': {
      const hasCollectMission = (village.dailyMissions?.missions ?? []).some(
        (m) => (m.kind === 'collect_gold' || m.kind === 'collect_elixir') && m.progress > 0
      );
      return hasCollectMission || village.gold >= 1950 || village.elixir >= 1950;
    }
    case 'build_or_upgrade': {
      const hasUpgradeMission = (village.dailyMissions?.missions ?? []).some(
        (m) => m.kind === 'upgrade_or_build' && m.progress > 0
      );
      const hasUpgrading = village.buildings.some((b) => b.upgradingToLevel !== undefined);
      const hasLv3 = village.buildings.some((b) => b.level >= 3);
      return hasUpgradeMission || hasUpgrading || hasLv3 || village.buildings.length > 21;
    }
    case 'train_army': {
      const used = getUsedTroopSpace(village.army);
      const hasTrainedMission = (village.dailyMissions?.missions ?? []).some(
        (m) => m.kind === 'train_troops' && m.progress > 0
      );
      return used >= 25 || hasTrainedMission || (village.battleReplays?.length ?? 0) > 0;
    }
    case 'first_attack': {
      return (
        village.clearedCampaignStages.length > 0 ||
        (village.clearedNightRaidStages?.length ?? 0) > 0 ||
        (village.battleReplays?.length ?? 0) > 0 ||
        village.trophies !== 120
      );
    }
    case 'explore_advanced': {
      return (
        getUsedClanSpace(village.clanReinforcements) > 0 ||
        village.townHallLevel >= 3 ||
        Boolean(village.clanWar) ||
        Boolean(village.barbarianKing)
      );
    }
  }
}

export function normalizeTutorialProgress(
  raw?: TutorialProgressState
): TutorialProgressState {
  return {
    completedIds: Array.isArray(raw?.completedIds) ? [...raw.completedIds] : [],
    claimedIds: Array.isArray(raw?.claimedIds) ? [...raw.claimedIds] : [],
    dismissed: Boolean(raw?.dismissed),
  };
}

export function syncTutorialProgress(village: VillageState): VillageState {
  const cur = normalizeTutorialProgress(village.tutorialProgress);
  const completedSet = new Set<TutorialStepId>(cur.completedIds);
  let changed = !village.tutorialProgress;

  for (const step of TUTORIAL_STEPS) {
    if (!completedSet.has(step.id) && evaluateTutorialStepCompletion(village, step.id)) {
      completedSet.add(step.id);
      changed = true;
    }
  }

  if (!changed) return village;
  return {
    ...village,
    tutorialProgress: {
      completedIds: Array.from(completedSet),
      claimedIds: cur.claimedIds,
      dismissed: cur.dismissed,
    },
  };
}

export function markTutorialStepCompleted(
  village: VillageState,
  stepId: TutorialStepId
): VillageState {
  const cur = normalizeTutorialProgress(village.tutorialProgress);
  if (cur.completedIds.includes(stepId)) return village;
  return {
    ...village,
    tutorialProgress: {
      ...cur,
      completedIds: [...cur.completedIds, stepId],
    },
  };
}

export function claimTutorialStepReward(
  village: VillageState,
  stepId: TutorialStepId
): { ok: true; next: VillageState; step: TutorialStepDef } | { ok: false; reason: string } {
  const step = TUTORIAL_STEPS.find((s) => s.id === stepId);
  if (!step) return { ok: false, reason: '未找到该引导步骤' };

  const synced = syncTutorialProgress(village);
  const cur = normalizeTutorialProgress(synced.tutorialProgress);
  if (!cur.completedIds.includes(stepId)) {
    return { ok: false, reason: `请先完成「${step.title}」后再领取奖励` };
  }
  if (cur.claimedIds.includes(stepId)) {
    return { ok: false, reason: '该引导步骤奖励已领取' };
  }

  const nextClaimed = [...cur.claimedIds, stepId];
  const allClaimed = TUTORIAL_STEPS.every((s) => nextClaimed.includes(s.id));

  let nextGold = synced.gold;
  let nextElixir = synced.elixir;
  let nextDarkElixir = synced.darkElixir ?? 0;
  let nextGems = synced.gems;

  if (step.rewardType === 'gold') nextGold += step.rewardAmount;
  else if (step.rewardType === 'elixir') nextElixir += step.rewardAmount;
  else if (step.rewardType === 'dark_elixir') nextDarkElixir += step.rewardAmount;
  else nextGems += step.rewardAmount;

  return {
    ok: true,
    step,
    next: {
      ...synced,
      gold: nextGold,
      elixir: nextElixir,
      darkElixir: nextDarkElixir,
      gems: nextGems,
      tutorialProgress: {
        completedIds: cur.completedIds,
        claimedIds: nextClaimed,
        dismissed: allClaimed ? true : cur.dismissed,
      },
    },
  };
}

export function dismissTutorial(village: VillageState): VillageState {
  const cur = normalizeTutorialProgress(village.tutorialProgress);
  return {
    ...village,
    tutorialProgress: {
      ...cur,
      dismissed: true,
    },
  };
}

export function reopenTutorial(village: VillageState): VillageState {
  const cur = normalizeTutorialProgress(village.tutorialProgress);
  return {
    ...village,
    tutorialProgress: {
      ...cur,
      dismissed: false,
    },
  };
}

export function getTutorialSummary(village: VillageState) {
  const synced = syncTutorialProgress(village);
  const prog = normalizeTutorialProgress(synced.tutorialProgress);
  const completedCount = prog.completedIds.length;
  const claimedCount = prog.claimedIds.length;
  const totalCount = TUTORIAL_STEPS.length;
  const claimableStep =
    TUTORIAL_STEPS.find(
      (s) => prog.completedIds.includes(s.id) && !prog.claimedIds.includes(s.id)
    ) ?? null;
  const nextPendingStep =
    TUTORIAL_STEPS.find((s) => !prog.completedIds.includes(s.id)) ?? null;
  const activeStep = claimableStep ?? nextPendingStep;
  const allDone = claimedCount >= totalCount;
  const showBanner = !prog.dismissed && !allDone && activeStep !== null;

  return {
    progress: prog,
    completedCount,
    claimedCount,
    totalCount,
    claimableStep,
    nextPendingStep,
    activeStep,
    allDone,
    showBanner,
  };
}

export interface GameplayModeGuide {
  id: string;
  title: string;
  unlockRequirement: string;
  summary: string;
  mechanics: string[];
  proTip: string;
}

export const GAMEPLAY_MODE_GUIDES: GameplayModeGuide[] = [
  {
    id: 'village_build',
    title: '村庄建设与编辑阵型',
    unlockRequirement: '1 级大本营起全阶段可用',
    summary: '合理布局防御与仓库，通过「编辑阵型」一键收起重构，并导出村庄快照分享到联盟。',
    mechanics: [
      '矿产存储超过储量 80% 时会触发溢出警示，建议及时建造或科研消耗。',
      '城墙可连续放置，有效拖延地面部队并为迫击炮、法师塔争取输出时间。',
      '进入「编辑阵型」移动或收起建筑时，矿产生产与升级倒计时不受任何影响。',
    ],
    proTip: '将防空火箭与迫击炮护在核心圈，金矿/圣水收集器放在外围吸收火力。',
  },
  {
    id: 'raid_campaign',
    title: '掠夺战与哥布林战役',
    unlockRequirement: '1 级大本营起可用（9 关战役 + 无限联机对手）',
    summary: '投放兵种与法术摧毁敌方基地，依据摧毁度与大本营判定 0~3 星胜负并夺取战利品。',
    mechanics: [
      '得星规则：摧毁率 ≥50% 得 1★，摧毁敌方大本营得 1★，100% 全灭得第 3★。',
      '战后可在兵营使用「一键重训」或保存最多套常用配兵方案，极速补兵再战。',
      '每场进攻自动归档到「战报」中心，支持 1x/2x/4x 倍速拖动进度条精确复盘。',
    ],
    proTip: '先放 2 个巨人顶住加农炮火力，再由后排弓箭手与炸弹人切入墙内。',
  },
  {
    id: 'heroes',
    title: '双英雄与战中大招',
    unlockRequirement: 'TH4 解锁野蛮人之王 · TH5 解锁弓箭手女王',
    summary: '英雄不占兵营人口，可切换守卫村庄或休眠休息，并在战中手动释放专属爆发大招。',
    mechanics: [
      '野蛮人之王「铁拳出击」：回复生命、开启狂暴光环并召唤一批野蛮人协同冲锋。',
      '弓箭手女王「皇家披风」：短暂隐身规避防御锁定、大幅提升伤害并召唤弓箭手。',
      '英雄阵亡或受伤后按损耗比例自动恢复，也可用少量宝石一键秒醒。',
    ],
    proTip: '英雄入场后不要立刻交大招，留到接敌残血或逼近敌方大本营时开启收益最大。',
  },
  {
    id: 'lab_dark_elixir',
    title: '科研实验室与暗黑重油',
    unlockRequirement: 'TH3 解锁实验室 · TH5 解锁暗黑重油与暗黑训练营',
    summary: '永久提升兵种与法术等级，同时采集神秘的暗黑重油解锁跳墙野猪与旋风女武神。',
    mechanics: [
      '实验室升级直接提升兵种生命、秒伤及法术威力，且在战斗与回放中全额生效。',
      '暗黑重油钻井每小时持续产油，亦可通过联机掠夺与部落战奖励快速累积。',
      '暗黑兵种包括：空中突袭亡灵、无视城墙的野猪骑士、360° 旋风斩瓦基丽武神。',
    ],
    proTip: '优先升级巨人与弓箭手，配合 4 级大本解锁的狂暴法术能显著提高推平率。',
  },
  {
    id: 'traps_hidden',
    title: '陷阱体系与隐形特斯拉',
    unlockRequirement: 'TH2 起陆续解锁各类隐蔽陷阱 · TH4 解锁电塔',
    summary: '所有陷阱在敌方战前侦察与进攻部署阶段完全隐形，只有敌军踏入触发圈才会现身。',
    mechanics: [
      '炸弹 / 巨型炸弹：对进入范围的地面集群造成爆发范围伤害，克制野蛮人海与炸弹人。',
      '隐形弹簧：瞬间将最多 15 人口单位弹飞秒杀，专门克制巨人与野猪骑士。',
      '空中炸弹与隐形特斯拉电塔：电塔平时潜伏地下，近身触发后高频电击单体目标。',
    ],
    proTip: '在两座防御塔中间留出 1 格空隙放置隐形弹簧，巨人走位必踩！',
  },
  {
    id: 'night_raid',
    title: '暗夜来袭波次防守',
    unlockRequirement: '2 级大本营解锁全 5 夜挑战与无尽波次考验',
    summary: '逆转攻防视角！在月夜下用自己的村庄阵型抵御成群哥布林突袭，配合 4 大战术技能守家。',
    mechanics: [
      '开局及波次间隙可查看下波来袭兵种预告，高波次还会刷新炸弹手与狂暴酋长等精英单位。',
      '⚡战术雷电：选中后点击战场任意位置劈落雷电重创并眩晕敌军；🔥防御超载：全防塔大幅提速。',
      '🛠紧急维修：为受损建筑与大本回血；🛡召唤民兵：在基地周边召唤守卫小队迎击。',
    ],
    proTip: '波次开打前预留超载冷却，等精英哥布林接敌再同时开超载+雷电清场。',
  },
  {
    id: 'clan_war',
    title: '5v5 部落战与战报回放',
    unlockRequirement: '2 级大本营且拥有部落城堡即可发起匹配',
    summary: '匹配 5v5 敌对部落展开筹备侦察与战斗日较量，每名成员拥有 2 次实战掠夺机会。',
    mechanics: [
      '筹备日：可免费点击敌方任意阵地「侦察阵型」（隐形陷阱处于隐藏状态），提前规划配兵。',
      '战斗日：对同一对手重复进攻只计最高星数差值，总星数高者胜，平星比拼总摧毁率。',
      '战况日志中的所有攻防记录均可直接点击「观看回放」，完整重现我方或盟友/敌方的进攻过程。',
    ],
    proTip: '优先挑把握拿下 3 星的同本或低一本目标稳拿净增星数，避免浪费宝贵的 2 次进攻权。',
  },
  {
    id: 'clan_friendly',
    title: '部落城堡、聊天与友谊自测',
    unlockRequirement: '修复/建造部落城堡后解锁全功能',
    summary: '加入模拟部落与盟友互动，实时请求援军协防与出战，并随时对自家阵型发起零损耗演练。',
    mechanics: [
      '在部落城堡可按「均衡 / 肉盾 / 空军 / 高爆发」偏好向盟友求援，援军随战上阵或自动守家。',
      '盟友频道支持发布村庄阵型分享，盟友还会针对你的防御分布给出改进建议。',
      '「友谊战自测」零消耗士兵、零消耗法术、不影响英雄恢复，是检验新阵型的最佳试金石。',
    ],
    proTip: '每次用「编辑阵型」改完家后，立刻点一次「自测友谊战」实战测试火力盲区！',
  },
  {
    id: 'relics_trials_flare',
    title: '集火信号弹、战魂圣物与天启试炼',
    unlockRequirement: '开局即自带 1 级先锋号角圣物，2 级大本营可挑战全系列试炼',
    summary: '三大战术进阶维度：战中随时调度兵锋、战前锻造专属战魂圣物、零兵损征战秘境试炼赢取荣耀圣徽。',
    mechanics: [
      '集火信号弹（快捷键 F）：每隔 14 秒可对战场发射一枚信号弹，强行牵引 11 格内我方单位转火指定目标并提速 +25%。',
      '战魂圣物：在主城「圣物」工坊用荣耀圣徽解锁与升级 5 大圣物（开局狂暴、前排护盾、天雷追击、信号治疗、掠夺增幅），每场战斗仅可装备 1 件生效。',
      '天启试炼：共 5 关高策略词缀秘境（风行、重金库、铁壁、雷暴、双王座），战前可 3 选 1 秘境赐福，零兵损零掉杯即可刷取大量圣徽与资源。',
    ],
    proTip: '搭配「生命图腾」圣物后，在部队半血时投下集火信号弹，既能绕开外围废墟直扑大本，又能瞬间触发群疗抬血！',
  },
];

export interface HeroGuideEntry {
  type: HeroType;
  name: string;
  unlockTH: number;
  abilityName: string;
  abilitySummary: string;
  statsSummary: string;
}

export function getHeroCompendiumEntries(village: VillageState): HeroGuideEntry[] {
  const kingLv = village.barbarianKing?.level ?? 1;
  const queenLv = village.archerQueen?.level ?? 1;
  const kingStats = getHeroKingStats(kingLv);
  const queenStats = getHeroQueenStats(queenLv);

  return [
    {
      type: 'barbarian_king',
      name: '野蛮人之王',
      unlockTH: 4,
      abilityName: '铁拳出击',
      abilitySummary: `战中开启立即回复 ${kingStats.abilityHealHp} HP、获得攻速移速狂暴并召唤 ${kingStats.abilitySummonCount} 名野蛮人冲锋。`,
      statsSummary: `当前 Lv.${kingStats.level} · HP ${kingStats.hp} · 秒伤 ${kingStats.dps} · 近战肉盾核心`,
    },
    {
      type: 'archer_queen',
      name: '弓箭手女王',
      unlockTH: 5,
      abilityName: '皇家披风',
      abilitySummary: `战中开启隐身 ${queenStats.abilityCloakDurationSec} 秒摆脱防御锁定、回复 ${queenStats.abilityHealHp} HP 并召唤 ${queenStats.abilitySummonCount} 名弓箭手。`,
      statsSummary: `当前 Lv.${queenStats.level} · HP ${queenStats.hp} · 秒伤 ${queenStats.dps} · 射程 4.6 格`,
    },
  ];
}

export function formatFavoriteTargetLabel(
  fav: 'any' | 'defense' | 'resource' | 'wall',
  mult?: number
): string {
  const suffix = mult && mult > 1 ? `（×${mult} 伤害）` : '';
  switch (fav) {
    case 'defense':
      return `优先防御建筑${suffix}`;
    case 'resource':
      return `优先资源设施${suffix}`;
    case 'wall':
      return `优先城墙${suffix}`;
    default:
      return '任意最近目标';
  }
}

export function getBuildingMinTH(type: BuildingType): number {
  const def = BUILDING_CATALOG[type];
  return def.levels[0]?.thRequired ?? 1;
}

export function formatRewardLabel(type: ResourceType, amount: number): string {
  if (type === 'gold') return `${amount} 金币`;
  if (type === 'elixir') return `${amount} 圣水`;
  if (type === 'dark_elixir') return `${amount} 黑油`;
  return `${amount} 宝石`;
}
