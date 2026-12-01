import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Crown,
  Globe,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  BUILDING_CATALOG,
  CAMPAIGN_STAGES,
  TROOP_BATTLE_STAGES,
  TROOP_CATALOG,
  generateMultiplayerOpponent,
  isHiddenDefenseType,
  isTrapBuildingType,
} from '../game/catalog';
import {
  evaluateAttackStrategy,
  type StrategyReadiness,
} from '../game/strategyLogic';
import { ElixirIcon, GoldIcon, StarIcon } from '../game/svgIcons';
import type {
  BuildingType,
  CampaignStage,
  OnlineVillageProfile,
  TrialBlessingId,
  TrialStage,
  TroopBattleStage,
  VillageState,
} from '../game/types';
import {
  getHeroKingVillageStatus,
  getHeroQueenVillageStatus,
  getUsedTroopSpace,
} from '../game/villageLogic';
import {
  getEquippedRelic,
  TRIAL_BLESSINGS,
  TRIAL_STAGES,
} from '../game/warRelicsAndTrials';
import {
  OnlineMatchmakingPanel,
  type MultiplayerLaunchPayload,
} from './OnlineMatchmakingPanel';
import { TroopSpriteThumb } from './TroopSpriteThumb';

type AttackTab = 'campaign' | 'multiplayer' | 'friendly' | 'trial' | 'troop_battle';

interface AttackSelectorModalProps {
  village: VillageState;
  initialTab?: 'campaign' | 'multiplayer' | 'friendly' | 'trial' | 'clash_arena' | 'troop_battle';
  onClose: () => void;
  onStartCampaign: (stage: CampaignStage) => void;
  onStartMultiplayer: (opponent: MultiplayerLaunchPayload) => void;
  onStartFriendlyChallenge?: () => void;
  onStartTrial?: (stage: TrialStage, blessingId: TrialBlessingId) => void;
  onStartClashArena?: (stage: CampaignStage) => void;
  onStartTroopBattle?: (stage: TroopBattleStage) => void;
}

const READINESS_STYLES: Record<
  StrategyReadiness,
  { border: string; badge: string; text: string; bg: string }
> = {
  favorable: {
    border: 'border-emerald-600/70',
    badge: 'text-emerald-300 bg-emerald-950/60 border-emerald-600/50',
    text: 'text-emerald-200',
    bg: 'bg-[#142317]/85',
  },
  balanced: {
    border: 'border-amber-500/70',
    badge: 'text-amber-300 bg-amber-950/60 border-amber-600/50',
    text: 'text-amber-100',
    bg: 'bg-[#22180d]/85',
  },
  risky: {
    border: 'border-orange-500/75',
    badge: 'text-orange-300 bg-orange-950/60 border-orange-600/50',
    text: 'text-orange-100',
    bg: 'bg-[#26150b]/85',
  },
  unready: {
    border: 'border-red-600/75',
    badge: 'text-red-300 bg-red-950/60 border-red-600/50',
    text: 'text-red-100',
    bg: 'bg-[#261010]/85',
  },
};

export const AttackSelectorModal: React.FC<AttackSelectorModalProps> = ({
  village,
  initialTab = 'campaign',
  onClose,
  onStartCampaign,
  onStartMultiplayer,
  onStartFriendlyChallenge,
  onStartTrial,
  onStartTroopBattle,
}) => {
  // Map legacy clash_arena to modern troop_battle seamlessly
  const resolvedInitialTab: AttackTab =
    initialTab === 'clash_arena' ? 'troop_battle' : initialTab;
  const [tab, setTab] = useState<AttackTab>(resolvedInitialTab);

  const [seedOffset, setSeedOffset] = useState(0);
  const [showStrategyDetail, setShowStrategyDetail] = useState(false);

  const [selectedStageId, setSelectedStageId] = useState<number>(() => {
    const nextStage = CAMPAIGN_STAGES.find((s) => (village.campaignStars[s.id] ?? 0) < 3);
    return nextStage?.id ?? CAMPAIGN_STAGES[0].id;
  });
  const [selectedTrialId, setSelectedTrialId] = useState<number>(() => {
    const nextTrial = TRIAL_STAGES.find((s) => !(village.clearedTrialStages ?? []).includes(s.id));
    return nextTrial?.id ?? TRIAL_STAGES[0].id;
  });
  const [selectedTroopBattleId, setSelectedTroopBattleId] = useState<number>(() => {
    const nextTb = TROOP_BATTLE_STAGES.find((s) => ((village.troopBattleStars ?? {})[s.id] ?? 0) < 3);
    return nextTb?.id ?? TROOP_BATTLE_STAGES[0].id;
  });
  const [selectedBlessing, setSelectedBlessing] = useState<TrialBlessingId>('swift_deploy');
  const [selectedOnlineRival, setSelectedOnlineRival] = useState<OnlineVillageProfile | null>(null);

  const equippedRelic = getEquippedRelic(village);

  const opponent = useMemo(
    () => generateMultiplayerOpponent(village.townHallLevel, seedOffset),
    [village.townHallLevel, seedOffset]
  );

  const selectedStage =
    CAMPAIGN_STAGES.find((s) => s.id === selectedStageId) ?? CAMPAIGN_STAGES[0];
  const selectedTrial =
    TRIAL_STAGES.find((s) => s.id === selectedTrialId) ?? TRIAL_STAGES[0];

  const activeTarget = useMemo(
    () =>
      tab === 'campaign'
        ? {
            name: selectedStage.name,
            thLevel: selectedStage.recommendedTH,
            buildings: selectedStage.buildings,
          }
        : tab === 'trial'
          ? {
              name: selectedTrial.name,
              thLevel: selectedTrial.recommendedTH,
              buildings: selectedTrial.buildings,
            }
          : tab === 'friendly'
            ? {
                name: '我的村庄（阵型自测）',
                thLevel: village.townHallLevel,
                buildings: village.buildings.map((b) => ({
                  type: b.type,
                  level: Math.max(1, b.level),
                  gx: b.gx,
                  gy: b.gy,
                })),
              }
            : selectedOnlineRival
              ? {
                  name: `${selectedOnlineRival.commanderName}（${selectedOnlineRival.clanName}）`,
                  thLevel: selectedOnlineRival.townHallLevel,
                  buildings: selectedOnlineRival.buildings,
                }
              : {
                  name: opponent.name,
                  thLevel: opponent.thLevel,
                  buildings: opponent.buildings,
                },
    [tab, selectedStage, selectedTrial, selectedOnlineRival, opponent, village.townHallLevel, village.buildings]
  );

  const strategy = useMemo(
    () => evaluateAttackStrategy(village, activeTarget),
    [village, activeTarget]
  );

  const kingStatus = getHeroKingVillageStatus(village);
  const queenStatus = getHeroQueenVillageStatus(village);
  const trapCount = village.buildings.filter((b) => isTrapBuildingType(b.type)).length;
  const teslaCount = village.buildings.filter((b) => isHiddenDefenseType(b.type)).length;

  const troopSpace = getUsedTroopSpace(village.army);
  const hasArmy = troopSpace > 0;
  const readinessStyle = READINESS_STYLES[strategy.readiness];

  const defenseItems: string[] = [`${strategy.targetTH}本`];
  if (strategy.defenseSummary.cannonCount > 0) {
    defenseItems.push(`加农炮×${strategy.defenseSummary.cannonCount}`);
  }
  if (strategy.defenseSummary.archerTowerCount > 0) {
    defenseItems.push(`箭塔×${strategy.defenseSummary.archerTowerCount}`);
  }
  if (strategy.defenseSummary.mortarCount > 0) {
    defenseItems.push(`迫击炮×${strategy.defenseSummary.mortarCount}`);
  }
  if (strategy.defenseSummary.airDefenseCount > 0) {
    defenseItems.push(`防空×${strategy.defenseSummary.airDefenseCount}`);
  }
  if (strategy.defenseSummary.wizardTowerCount > 0) {
    defenseItems.push(`法师塔×${strategy.defenseSummary.wizardTowerCount}`);
  }
  if (strategy.defenseSummary.wallCount > 0) {
    defenseItems.push(`城墙×${strategy.defenseSummary.wallCount}`);
  }

  // Header Subtitle tailored to active game mode
  const renderHeaderSubtitle = () => {
    if (tab === 'troop_battle') {
      return (
        <span className="text-rose-300 font-bold">
          皇室双桥模式 · 8 张手牌 10 费圣水 · 独立卡组无需消耗村庄兵力
        </span>
      );
    }
    if (tab === 'friendly') {
      return (
        <span className="text-sky-300 font-bold">
          阵型自测靶场 · 复制村庄防御实测 · 零兵损零奖杯扣除
        </span>
      );
    }
    if (tab === 'trial') {
      return (
        <span className="text-purple-300 font-bold">
          天启试炼秘境 · 3 选 1 战前赐福 · 圣物：{equippedRelic.def.name} Lv.{equippedRelic.level}
        </span>
      );
    }
    return (
      <span className="tabular-nums">
        出征兵力：{troopSpace}/{strategy.armySummary.maxSpace} 人口
        {strategy.armySummary.reinforcementSpace > 0 &&
          ` · 援军 ${strategy.armySummary.reinforcementSpace}`}
        {` · 圣物：${equippedRelic.def.name} Lv.${equippedRelic.level}`}
        {!hasArmy && (
          <span className="text-amber-400 font-semibold ml-2">
            (兵营暂无部队，请先训练)
          </span>
        )}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label="选择进攻目标"
        className="w-full max-w-3xl rounded-2xl bg-[#23170e] border-4 border-[#7c4f26] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#170e08] border-b-2 border-[#5c3a1d] shrink-0">
          <div className="min-w-0 pr-3">
            <h2 className="text-xl font-black text-amber-100 tracking-wide flex items-center gap-2">
              <Swords className="w-5 h-5 text-amber-400 shrink-0" />
              发起进攻
            </h2>
            <p className="text-xs text-amber-200/80 mt-0.5 truncate">
              {renderHeaderSubtitle()}
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭进攻选择"
            onClick={onClose}
            className="clash-btn w-9 h-9 rounded-xl bg-red-700/90 hover:bg-red-600 border border-red-950 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Segmented Mode Tabs */}
        <div className="px-5 pt-3 pb-1 shrink-0 bg-[#1b120a] border-b border-[#442b15]">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
            <button
              type="button"
              onClick={() => setTab('campaign')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                tab === 'campaign'
                  ? 'bg-gradient-to-b from-amber-600 to-amber-700 border-amber-400 text-white shadow-md'
                  : 'bg-[#150d07] border-[#3d2512] text-amber-200/70 hover:text-amber-100 hover:bg-[#25160c]'
              }`}
            >
              <Swords className="w-3.5 h-3.5 shrink-0" />
              哥布林战役
            </button>

            <button
              type="button"
              data-testid="tab-multiplayer-btn"
              onClick={() => setTab('multiplayer')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                tab === 'multiplayer'
                  ? 'bg-gradient-to-b from-blue-600 to-blue-700 border-blue-400 text-white shadow-md'
                  : 'bg-[#150d07] border-[#3d2512] text-amber-200/70 hover:text-amber-100 hover:bg-[#25160c]'
              }`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              联网匹配对战
            </button>

            {onStartTrial && (
              <button
                type="button"
                data-testid="tab-trial-btn"
                onClick={() => setTab('trial')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                  tab === 'trial'
                    ? 'bg-gradient-to-b from-purple-600 to-purple-700 border-purple-400 text-white shadow-md'
                    : 'bg-[#150d07] border-[#3d2512] text-purple-200/70 hover:text-purple-100 hover:bg-[#25160c]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                天启试炼
              </button>
            )}

            {onStartFriendlyChallenge && (
              <button
                type="button"
                data-testid="tab-friendly-challenge-btn"
                onClick={() => setTab('friendly')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                  tab === 'friendly'
                    ? 'bg-gradient-to-b from-sky-600 to-sky-700 border-sky-400 text-white shadow-md'
                    : 'bg-[#150d07] border-[#3d2512] text-sky-200/70 hover:text-sky-100 hover:bg-[#25160c]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                阵型自测
              </button>
            )}

            {onStartTroopBattle && (
              <button
                type="button"
                data-testid="tab-troop-battle-btn"
                onClick={() => setTab('troop_battle')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                  tab === 'troop_battle'
                    ? 'bg-gradient-to-b from-rose-600 to-rose-700 border-rose-400 text-white shadow-md'
                    : 'bg-[#150d07] border-[#3d2512] text-rose-300/80 hover:text-rose-100 hover:bg-[#25160c]'
                }`}
              >
                <Crown className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                皇室双桥对战
              </button>
            )}
          </div>
        </div>

        {/* Modal Scroll Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1">
          {/* Streamlined Attack Strategy Panel (hidden in pure troop_battle mode) */}
          {tab !== 'troop_battle' && (
            <section
              data-testid="attack-strategy-panel"
              aria-label="进攻战术建议"
              className={`rounded-xl border ${readinessStyle.border} ${readinessStyle.bg} p-3 transition-all space-y-2.5`}
            >
              {/* Compact Top Summary Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Crosshair className={`w-4 h-4 shrink-0 ${readinessStyle.text}`} />
                  <span className="text-xs font-black text-amber-100">
                    战术侦察 · {strategy.targetName}
                  </span>
                  <span className="text-[11px] font-bold text-amber-300/80 tabular-nums">
                    ({defenseItems.join(' · ')})
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    data-testid="strategy-readiness"
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-lg border text-xs font-black tabular-nums ${readinessStyle.badge}`}
                  >
                    {strategy.readiness === 'favorable' ? (
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{strategy.readinessLabel}</span>
                    {strategy.readiness !== 'unready' && (
                      <span className="opacity-80">· {strategy.matchupScore}分</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowStrategyDetail((prev) => !prev)}
                    className="flex items-center gap-1 text-[11px] font-bold text-amber-300/80 hover:text-amber-100 px-1.5 py-0.5 rounded bg-black/30 border border-[#5c3a1d]/60 cursor-pointer"
                  >
                    {showStrategyDetail ? (
                      <>
                        <span>收起分析</span>
                        <ChevronUp className="w-3 h-3" />
                      </>
                    ) : (
                      <>
                        <span>详细分析</span>
                        <ChevronDown className="w-3 h-3" />
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Action Tip Bar */}
              <div className="flex items-center gap-1.5 text-xs text-amber-200/90 font-medium bg-black/25 px-2.5 py-1.5 rounded-lg border border-amber-900/30">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span data-testid="strategy-action-tip" className="truncate">
                  {strategy.actionTip}
                </span>
              </div>

              {/* Compact 3-Troop Recommendation Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {strategy.recommendedTroops.slice(0, 3).map((rec, idx) => {
                  const totalHeld = rec.ownedCount + rec.reinforcementCount;
                  return (
                    <div
                      key={rec.troopType}
                      data-testid={`strategy-rec-${rec.troopType}`}
                      className="rounded-lg bg-[#140c07]/90 border border-[#4d3119] p-2 flex items-center gap-2"
                    >
                      <TroopSpriteThumb
                        type={rec.troopType}
                        alt={rec.name}
                        className="w-7 h-7 shrink-0 rounded"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black text-amber-100 truncate">
                            {idx + 1}. {rec.name}
                          </span>
                          <span className="text-[10px] font-black text-emerald-400 tabular-nums shrink-0">
                            {rec.effectivenessScore}%
                          </span>
                        </div>
                        <div className="text-[10px] text-amber-300/75 truncate mt-0.5">
                          {totalHeld > 0 ? (
                            <span className="text-emerald-300 font-bold">已备 {totalHeld} 名</span>
                          ) : rec.unlocked ? (
                            <span>未携带 · 兵营可训</span>
                          ) : (
                            <span>需 {rec.barracksRequired} 级兵营</span>
                          )}
                        </div>
                        {showStrategyDetail && (
                          <p className="text-[10px] text-amber-200/60 leading-tight mt-1 border-t border-[#3d2512] pt-1">
                            {rec.reason}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Extra warnings shown only when detail expanded */}
              {showStrategyDetail && strategy.warnings.length > 1 && (
                <div className="text-[11px] text-amber-300/75 bg-black/20 p-2 rounded border border-amber-900/40">
                  <span className="font-bold text-amber-200">阵型警示：</span>
                  {strategy.warnings.slice(1).join('；')}
                </div>
              )}
            </section>
          )}

          {/* Tab 1: Campaign Stages */}
          {tab === 'campaign' ? (
            <div className="space-y-2.5">
              {CAMPAIGN_STAGES.map((stage) => {
                const stars = village.campaignStars[stage.id] ?? 0;
                const isSelected = stage.id === selectedStage.id;
                return (
                  <div
                    key={stage.id}
                    data-testid={`campaign-stage-${stage.id}`}
                    onClick={() => setSelectedStageId(stage.id)}
                    className={`rounded-xl border-2 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#3b2414] border-amber-400 shadow-md ring-1 ring-amber-400/30'
                        : 'bg-[#2a1a0e] border-[#55341a] hover:border-amber-600/70 hover:bg-[#321f11]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-black/40 border border-[#5c3a1d] text-[11px] font-black text-amber-300 tabular-nums">
                          第 {stage.id} 关
                        </span>
                        <h3 className="text-sm sm:text-base font-black text-amber-100 truncate">
                          {stage.name}
                        </h3>
                        <span className="text-[11px] font-bold text-amber-300/75 tabular-nums">
                          推荐 {stage.recommendedTH} 本
                        </span>
                      </div>
                      <p className="text-xs text-amber-200/70 line-clamp-1">{stage.subtitle}</p>
                      <div className="flex items-center gap-3.5 pt-0.5 text-xs font-black tabular-nums">
                        <span className="flex items-center gap-1 text-amber-300">
                          <GoldIcon className="w-3.5 h-3.5" />
                          {stage.rewardGold.toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1 text-fuchsia-300">
                          <ElixirIcon className="w-3.5 h-3.5" />
                          {stage.rewardElixir.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#4a2e17]">
                      <div className="flex items-center gap-0.5" aria-label={`已获得 ${stars} 星`}>
                        {[1, 2, 3].map((s) => (
                          <StarIcon key={s} filled={stars >= s} className="w-4 h-4 sm:w-5 sm:h-5" />
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={!hasArmy}
                        onClick={(e) => {
                          e.stopPropagation();
                          onStartCampaign(stage);
                        }}
                        className={`clash-btn h-9 px-4 rounded-xl text-xs sm:text-sm font-black border flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-transform active:scale-95 ${
                          hasArmy
                            ? 'bg-gradient-to-b from-red-500 to-red-700 border-red-950 text-white shadow-md'
                            : 'bg-[#26190f] border-[#422a15] text-amber-500/40 cursor-not-allowed'
                        }`}
                      >
                        <Swords className="w-3.5 h-3.5" />
                        进攻
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : tab === 'trial' && onStartTrial ? (
            /* Tab 2: Trial Stages */
            <div className="space-y-3.5">
              {/* 3-Choose-1 Trial Blessing Selector */}
              <div className="rounded-xl bg-[#191122] border-2 border-purple-500/50 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-purple-200">
                    战前秘境赐福（3 选 1 免费生效 · 零损耗）
                  </span>
                  <span className="text-[11px] font-bold text-amber-300 tabular-nums">
                    荣耀圣徽：{village.relicShards ?? 15}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {TRIAL_BLESSINGS.map((blessing) => {
                    const active = selectedBlessing === blessing.id;
                    return (
                      <button
                        key={blessing.id}
                        type="button"
                        data-testid={`trial-blessing-${blessing.id}`}
                        onClick={() => setSelectedBlessing(blessing.id)}
                        className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#311c47] border-amber-400 shadow-sm'
                            : 'bg-[#130b1b] border-[#402859] hover:border-purple-400/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-xs font-black text-amber-100">
                          <span>{blessing.name}</span>
                          <span style={{ color: blessing.accentColor }}>{blessing.tagline}</span>
                        </div>
                        <p className="text-[10px] text-purple-100/75 mt-1 leading-snug line-clamp-2">
                          {blessing.summary}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Trial Stage Cards */}
              <div className="space-y-2.5">
                {TRIAL_STAGES.map((stage) => {
                  const stars = (village.trialStars ?? {})[stage.id] ?? 0;
                  const cleared = (village.clearedTrialStages ?? []).includes(stage.id);
                  const isSelected = stage.id === selectedTrial.id;
                  return (
                    <div
                      key={stage.id}
                      data-testid={`trial-stage-${stage.id}`}
                      onClick={() => setSelectedTrialId(stage.id)}
                      className={`rounded-xl border-2 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[#301b40] border-purple-300 shadow-md'
                          : 'bg-[#221430] border-[#4c2d66] hover:border-purple-400 hover:bg-[#2a193b]'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm sm:text-base font-black text-amber-100 truncate">
                            {stage.name}
                          </h3>
                          <span className="text-[11px] font-bold text-purple-200 tabular-nums">
                            推荐 {stage.recommendedTH} 本 · 词缀【{stage.modifierTitle}】
                          </span>
                        </div>
                        <p className="text-xs text-purple-100/70 line-clamp-1">{stage.modifierSummary}</p>
                        <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs font-black tabular-nums">
                          <span className="flex items-center gap-1 text-amber-300">
                            <GoldIcon className="w-3.5 h-3.5" />
                            {stage.rewardGold.toLocaleString()}
                          </span>
                          <span className="flex items-center gap-1 text-fuchsia-300">
                            <ElixirIcon className="w-3.5 h-3.5" />
                            {stage.rewardElixir.toLocaleString()}
                          </span>
                          <span className="text-purple-300 font-bold">
                            {cleared ? '复刷 +4~6 圣徽' : `首通 +${stage.rewardRelicShards} 圣徽`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#3d2354]">
                        <div className="flex items-center gap-0.5" aria-label={`试炼星级 ${stars}`}>
                          {[1, 2, 3].map((s) => (
                            <StarIcon key={s} filled={stars >= s} className="w-4 h-4 sm:w-5 sm:h-5" />
                          ))}
                        </div>
                        <button
                          type="button"
                          data-testid={`start-trial-${stage.id}`}
                          disabled={!hasArmy}
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartTrial(stage, selectedBlessing);
                          }}
                          className={`clash-btn h-9 px-4 rounded-xl text-xs sm:text-sm font-black border flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-transform active:scale-95 ${
                            hasArmy
                              ? 'bg-gradient-to-b from-purple-500 to-purple-700 border-purple-950 text-white shadow-md'
                              : 'bg-[#26190f] border-[#422a15] text-amber-500/40 cursor-not-allowed'
                          }`}
                        >
                          <Swords className="w-3.5 h-3.5" />
                          挑战试炼
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : tab === 'friendly' && onStartFriendlyChallenge ? (
            /* Tab 3: Friendly Challenge */
            <div
              data-testid="friendly-challenge-card"
              className="rounded-2xl bg-gradient-to-br from-[#122336] to-[#141724] border-2 border-sky-500/60 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-black text-sky-400 tracking-wider">
                    FRIENDLY CHALLENGE · 阵型演练靶场
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-white mt-0.5">
                    挑战自身村庄阵型
                  </h3>
                  <p className="text-xs text-sky-100/75 mt-1 leading-relaxed max-w-xl">
                    复制您当前村庄的完整建筑、防御设施、陷阱与电塔。防守英雄也会上阵交战，用于测试自身阵型抗推能力！
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs font-black whitespace-nowrap">
                  零损耗 · 零掉杯
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 tabular-nums">
                <div className="rounded-xl bg-[#0b1624] border border-sky-800/50 p-3">
                  <div className="text-[11px] text-sky-300/80">隐蔽防线</div>
                  <div className="text-sm font-black text-white mt-0.5">
                    陷阱 ×{trapCount} · 电塔 ×{teslaCount}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0b1624] border border-sky-800/50 p-3">
                  <div className="text-[11px] text-sky-300/80">驻守英雄</div>
                  <div className="text-xs font-black text-amber-200 mt-0.5 truncate">
                    {kingStatus.hasAltar && !kingStatus.isSleeping
                      ? `蛮王 Lv.${kingStatus.level}`
                      : '蛮王未驻防'}
                    {' · '}
                    {queenStatus.hasAltar && !queenStatus.isSleeping
                      ? `女皇 Lv.${queenStatus.level}`
                      : '女皇未驻防'}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0b1624] border border-sky-800/50 p-3">
                  <div className="text-[11px] text-sky-300/80">结算保障</div>
                  <div className="text-xs font-black text-emerald-300 mt-0.5">
                    部队/法术/英雄战斗无损
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  data-testid="start-friendly-challenge-btn"
                  disabled={!hasArmy}
                  onClick={onStartFriendlyChallenge}
                  className={`clash-btn px-5 py-2.5 rounded-xl text-sm font-black border flex items-center gap-2 whitespace-nowrap cursor-pointer transition-transform active:scale-95 ${
                    hasArmy
                      ? 'bg-gradient-to-b from-sky-500 to-sky-700 border-sky-950 text-white shadow-md'
                      : 'bg-[#26190f] border-[#422a15] text-amber-500/40 cursor-not-allowed'
                  }`}
                >
                  <Swords className="w-4 h-4" />
                  开始阵型自测
                </button>
              </div>
            </div>
          ) : tab === 'troop_battle' && onStartTroopBattle ? (
            /* Tab 4: Troop Battle (Clash Royale Style Dual-Bridge Arena) */
            <div className="space-y-3.5" data-testid="troop-battle-panel">
              {/* Compact Royale Intro Banner */}
              <div className="rounded-xl bg-gradient-to-r from-[#2c1015] via-[#200d11] to-[#150a0d] border border-rose-500/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="text-sm font-black text-rose-200">
                      皇室双桥对战 · 两岸防塔兵种对推
                    </span>
                  </div>
                  <p className="text-xs text-rose-100/75 leading-relaxed">
                    10点圣水实时回复（加时双倍），4张手牌循环出兵过桥。摧毁公主塔+1冠，摧毁国王塔3冠全胜！
                  </p>
                </div>
                <span className="self-start sm:self-center px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-black whitespace-nowrap shrink-0">
                  独立卡组 · 零损免训练
                </span>
              </div>

              {/* Stage Cards */}
              <div className="space-y-3">
                {TROOP_BATTLE_STAGES.map((stage) => {
                  const stars = (village.troopBattleStars ?? {})[stage.id] ?? 0;
                  const cleared = (village.clearedTroopBattleStages ?? []).includes(stage.id);
                  const isSelected = stage.id === selectedTroopBattleId;
                  const defenseGroups = Object.values(
                    stage.defenses.reduce<Record<string, { type: BuildingType; level: number; count: number }>>(
                      (acc, d) => {
                        const key = `${d.type}_${d.level}`;
                        if (!acc[key]) {
                          acc[key] = { type: d.type, level: d.level, count: 0 };
                        }
                        acc[key].count += 1;
                        return acc;
                      },
                      {}
                    )
                  );
                  return (
                    <div
                      key={stage.id}
                      data-testid={`troop-battle-stage-${stage.id}`}
                      onClick={() => setSelectedTroopBattleId(stage.id)}
                      className={`rounded-xl border-2 p-3.5 sm:p-4 flex flex-col gap-2.5 cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[#35181e] border-rose-400 shadow-md'
                          : 'bg-[#221014] border-[#55272f] hover:border-rose-500/70 hover:bg-[#2b1419]'
                      }`}
                    >
                      {/* Top Row: Stage Name, Subtitle, Star & Launch Button */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-black/40 border border-rose-900/60 text-[11px] font-black text-rose-300 tabular-nums">
                              关卡 {stage.id}
                            </span>
                            <h3 className="text-sm sm:text-base font-black text-amber-100 truncate">
                              {stage.name}
                            </h3>
                            <span className="text-[11px] font-bold text-rose-200/80 tabular-nums">
                              推荐 {stage.recommendedTH} 本 · 阵地防塔 ×{stage.defenses.length}
                            </span>
                            {cleared && (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-700/30 border border-emerald-400/40 text-[10px] font-bold text-emerald-200">
                                已通关
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-amber-200/70 line-clamp-1">{stage.subtitle}</p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-[#3d1c23]">
                          <div className="flex items-center gap-0.5" aria-label={`已获得 ${stars} 星`}>
                            {[1, 2, 3].map((s) => (
                              <StarIcon key={s} filled={stars >= s} className="w-4 h-4 sm:w-5 sm:h-5" />
                            ))}
                          </div>
                          <button
                            type="button"
                            data-testid={`start-troop-battle-${stage.id}`}
                            disabled={false}
                            onClick={(e) => {
                              e.stopPropagation();
                              onStartTroopBattle(stage);
                            }}
                            className="clash-btn h-9 px-4 rounded-xl text-xs sm:text-sm font-black border flex items-center gap-1.5 whitespace-nowrap cursor-pointer bg-gradient-to-b from-rose-500 to-rose-700 border-rose-950 text-white shadow-md transition-transform active:scale-95"
                          >
                            <Swords className="w-3.5 h-3.5" />
                            双桥对推
                          </button>
                        </div>
                      </div>

                      {/* Bottom Row: Enemy Deck Chips, Defense Chips & Rewards */}
                      <div className="flex flex-col gap-2 pt-2 border-t border-[#3d1c23]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {stage.enemyArmy.map((item) => (
                            <div
                              key={`${item.type}_${item.level}`}
                              className="flex items-center gap-1 rounded bg-[#13090b] border border-rose-900/50 px-1.5 py-0.5 text-[11px] font-bold text-amber-100 tabular-nums"
                              title={`${TROOP_CATALOG[item.type].name} Lv.${item.level}`}
                            >
                              <TroopSpriteThumb
                                type={item.type}
                                alt={TROOP_CATALOG[item.type].name}
                                className="w-4 h-4 shrink-0 rounded"
                              />
                              <span>{TROOP_CATALOG[item.type].name}</span>
                              <span className="text-rose-300">Lv.{item.level}</span>
                              <span className="text-amber-300">×{item.count}</span>
                            </div>
                          ))}
                          {stage.enemyHeroKingLevel && (
                            <span className="rounded bg-amber-950/60 border border-amber-600/50 px-1.5 py-0.5 text-[11px] font-black text-amber-200 tabular-nums">
                              👑 蛮王 Lv.{stage.enemyHeroKingLevel}
                            </span>
                          )}
                          {stage.enemyHeroQueenLevel && (
                            <span className="rounded bg-fuchsia-950/60 border border-fuchsia-600/50 px-1.5 py-0.5 text-[11px] font-black text-fuchsia-200 tabular-nums">
                              🏹 女皇 Lv.{stage.enemyHeroQueenLevel}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div className="flex flex-wrap items-center gap-1">
                            {defenseGroups.map((dg) => (
                              <span
                                key={`${dg.type}_${dg.level}`}
                                className="rounded bg-[#1a0e08] border border-amber-800/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-200/90 tabular-nums"
                              >
                                {BUILDING_CATALOG[dg.type].name} Lv.{dg.level} ×{dg.count}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center gap-3 text-xs font-black tabular-nums">
                            <span className="flex items-center gap-1 text-amber-300">
                              <GoldIcon className="w-3.5 h-3.5" />
                              {stage.rewardGold.toLocaleString()}
                            </span>
                            <span className="flex items-center gap-1 text-fuchsia-300">
                              <ElixirIcon className="w-3.5 h-3.5" />
                              {stage.rewardElixir.toLocaleString()}
                            </span>
                            <span className="text-purple-300 font-bold">
                              ✦ 圣徽 +{stage.rewardRelicShards}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Tab 5: Online Matchmaking */
            <OnlineMatchmakingPanel
              village={village}
              hasArmy={hasArmy}
              offlineFallbackOpponent={opponent}
              onRefreshOfflineFallback={() => setSeedOffset((s) => s + 1)}
              selectedOnlineUid={selectedOnlineRival?.uid ?? null}
              onSelectOnlineRival={setSelectedOnlineRival}
              onLaunchBattle={onStartMultiplayer}
            />
          )}
        </div>
      </div>
    </div>
  );
};
