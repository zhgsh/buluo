import React from 'react';
import {
  Check,
  ClipboardList,
  Crown,
  Gift,
  RotateCw,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { getDailyCompletionChestReward } from '../game/dailyMissions';
import { DarkElixirIcon, ElixirIcon, GemIcon, GoldIcon } from '../game/svgIcons';
import type {
  DailyMission,
  DailyMissionCategory,
  DailyMissionKind,
  DailyMissionsState,
  DailyMissionTier,
  VillageState,
} from '../game/types';

interface DailyMissionsModalProps {
  village?: VillageState;
  dailyMissions: DailyMissionsState;
  onClose: () => void;
  onClaim: (missionId: string) => void;
  onReroll?: (missionId: string) => void;
  onClaimChest?: () => void;
  onNavigateToTask?: (kind: DailyMissionKind) => void;
}

const TIER_LABELS: Record<DailyMissionTier, { label: string; badge: string }> = {
  novice: {
    label: '初级',
    badge: 'bg-emerald-950/80 border-emerald-600/60 text-emerald-300',
  },
  advanced: {
    label: '进阶',
    badge: 'bg-sky-950/80 border-sky-600/60 text-sky-300',
  },
  elite: {
    label: '精英',
    badge: 'bg-purple-950/80 border-purple-600/60 text-purple-300',
  },
  master: {
    label: '大师',
    badge: 'bg-amber-950/80 border-amber-500/70 text-amber-300',
  },
};

const CATEGORY_META: Record<
  DailyMissionCategory,
  { label: string; icon: React.ReactNode; color: string }
> = {
  village: {
    label: '村庄发展',
    icon: <Sparkles className="w-3.5 h-3.5 text-amber-400" />,
    color: 'text-amber-300',
  },
  military: {
    label: '整军备战',
    icon: <Swords className="w-3.5 h-3.5 text-rose-400" />,
    color: 'text-rose-300',
  },
  combat: {
    label: '征伐战功',
    icon: <Crown className="w-3.5 h-3.5 text-yellow-400" />,
    color: 'text-yellow-300',
  },
  special: {
    label: '特色玩法',
    icon: <Sparkles className="w-3.5 h-3.5 text-purple-400" />,
    color: 'text-purple-300',
  },
};

export const DailyMissionsModal: React.FC<DailyMissionsModalProps> = ({
  village,
  dailyMissions,
  onClose,
  onClaim,
  onReroll,
  onClaimChest,
  onNavigateToTask,
}) => {
  const townHallLevel = dailyMissions.townHallLevel ?? village?.townHallLevel ?? 1;
  const completedCount = dailyMissions.missions.filter(
    (m) => m.progress >= m.target
  ).length;
  const claimedCount = dailyMissions.missions.filter((m) => m.claimed).length;
  const allMissionsClaimed =
    dailyMissions.missions.length > 0 &&
    dailyMissions.missions.every((m) => m.claimed);
  const chestClaimed = Boolean(dailyMissions.allClaimedBonusClaimed);
  const chestRewards = getDailyCompletionChestReward(townHallLevel);
  const rerollsLeft = dailyMissions.rerollsLeft ?? 1;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label="每日任务"
        className="w-full max-w-xl rounded-2xl bg-[#23170e] border-4 border-[#7c4f26] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#170e08] border-b-2 border-[#5c3a1d] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 border-2 border-amber-950 flex items-center justify-center text-amber-950 shadow-md shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-amber-100 tracking-wide">
                  每日任务
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-950/80 border border-amber-600/60 text-[11px] font-black text-amber-300 tabular-nums">
                  {townHallLevel} 本专属 · {dailyMissions.missions.length} 项
                </span>
              </div>
              <p className="text-xs text-amber-200/80 mt-0.5 truncate">
                今日进度 {completedCount}/{dailyMissions.missions.length} · 剩余免费换一换 {rerollsLeft} 次
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="关闭每日任务"
            onClick={onClose}
            className="clash-btn w-9 h-9 rounded-xl bg-red-700/90 hover:bg-red-600 border border-red-950 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scroll Content */}
        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1">
          {/* Daily Completion Grand Chest Banner */}
          <div
            className={`rounded-xl border-2 p-3.5 sm:p-4 transition-all ${
              allMissionsClaimed && !chestClaimed
                ? 'bg-gradient-to-r from-[#3b2711] via-[#4d3215] to-[#3b2711] border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.35)]'
                : chestClaimed
                  ? 'bg-[#1c120a] border-[#4d3119] opacity-85'
                  : 'bg-[#1a1109] border-[#4d3119]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center border-2 shrink-0 ${
                    allMissionsClaimed && !chestClaimed
                      ? 'bg-gradient-to-b from-amber-400 to-amber-600 border-amber-200 text-amber-950 animate-bounce'
                      : chestClaimed
                        ? 'bg-[#291a10] border-[#55331c] text-emerald-400'
                        : 'bg-[#291a10] border-[#55331c] text-amber-400/70'
                  }`}
                >
                  <Gift className="w-6 h-6" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-amber-100">
                      全勤活跃宝箱
                    </span>
                    <span className="text-xs font-black text-amber-300 tabular-nums">
                      ({claimedCount}/{dailyMissions.missions.length})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
                    <span className="flex items-center gap-0.5 text-amber-300">
                      <GoldIcon className="w-3.5 h-3.5" />
                      +{chestRewards.bonusGold.toLocaleString()}
                    </span>
                    <span className="flex items-center gap-0.5 text-fuchsia-300">
                      <ElixirIcon className="w-3.5 h-3.5" />
                      +{chestRewards.bonusElixir.toLocaleString()}
                    </span>
                    <span className="flex items-center gap-0.5 text-emerald-300">
                      <GemIcon className="w-3.5 h-3.5" />
                      +{chestRewards.bonusGems}
                    </span>
                    {chestRewards.bonusShards > 0 && (
                      <span className="text-purple-300 font-extrabold">
                        ✦ +{chestRewards.bonusShards} 圣徽
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Chest Action */}
              <div className="shrink-0 flex sm:justify-end">
                {chestClaimed ? (
                  <span className="px-3 py-1.5 rounded-lg bg-[#140c06] border border-emerald-600/50 text-emerald-400 text-xs font-black inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    今日全勤已领
                  </span>
                ) : allMissionsClaimed ? (
                  <button
                    type="button"
                    onClick={onClaimChest}
                    className="clash-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-black border-2 bg-gradient-to-b from-amber-400 to-amber-600 border-amber-950 text-amber-950 shadow-md cursor-pointer animate-pulse whitespace-nowrap"
                  >
                    开启全勤宝箱
                  </button>
                ) : (
                  <span className="text-xs font-bold text-amber-400/60 bg-black/30 px-3 py-1.5 rounded-lg border border-[#4a2e17] whitespace-nowrap">
                    完成全部任务解锁
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Mission Cards */}
          <div className="space-y-3">
            {dailyMissions.missions.map((mission: DailyMission) => {
              const pct = Math.min(100, Math.round((mission.progress / mission.target) * 100));
              const isComplete = mission.progress >= mission.target;
              const cat = mission.category ? CATEGORY_META[mission.category] : null;
              const tier = mission.tier ? TIER_LABELS[mission.tier] : null;

              return (
                <div
                  key={mission.id}
                  className={`rounded-xl border-2 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-all ${
                    mission.claimed
                      ? 'bg-[#1a1109]/90 border-[#3d2411] opacity-75'
                      : isComplete
                        ? 'bg-[#311f11] border-emerald-500/70 shadow-sm'
                        : 'bg-[#2a1a0e] border-[#55341a] hover:border-amber-600/60'
                  }`}
                >
                  {/* Left: Info & Progress Bar */}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {cat && (
                          <span className="flex items-center gap-1 text-[11px] font-black text-amber-300/90 bg-black/40 px-2 py-0.5 rounded border border-[#55341a]">
                            {cat.icon}
                            {cat.label}
                          </span>
                        )}
                        {tier && (
                          <span
                            className={`px-1.5 py-0.2 rounded border text-[10px] font-black tabular-nums ${tier.badge}`}
                          >
                            {tier.label}
                          </span>
                        )}
                        <h3 className="text-sm sm:text-base font-black text-amber-100 truncate">
                          {mission.title}
                        </h3>
                      </div>

                      <span className="text-xs font-black text-amber-300 tabular-nums shrink-0">
                        {mission.progress.toLocaleString()} / {mission.target.toLocaleString()}
                      </span>
                    </div>

                    <p className="text-xs text-amber-200/75 leading-snug">
                      {mission.description}
                    </p>

                    {/* Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-[#120a05] border border-[#4d3018] overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          mission.claimed
                            ? 'bg-emerald-600'
                            : isComplete
                              ? 'bg-gradient-to-r from-emerald-400 to-emerald-500'
                              : 'bg-gradient-to-r from-amber-500 to-amber-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Right: Rewards & Action Buttons */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2.5 shrink-0 sm:min-w-[125px] pt-1 sm:pt-0 border-t sm:border-t-0 border-[#3d2411]">
                    {/* Reward Badge */}
                    <div className="flex flex-col items-start sm:items-end gap-0.5 tabular-nums">
                      <div className="flex items-center gap-1 text-xs font-black">
                        {mission.rewardType === 'gold' ? (
                          <GoldIcon className="w-4 h-4" />
                        ) : mission.rewardType === 'elixir' ? (
                          <ElixirIcon className="w-4 h-4" />
                        ) : mission.rewardType === 'dark_elixir' ? (
                          <DarkElixirIcon className="w-4 h-4" />
                        ) : (
                          <GemIcon className="w-4 h-4" />
                        )}
                        <span
                          className={
                            mission.rewardType === 'gold'
                              ? 'text-amber-200'
                              : mission.rewardType === 'elixir'
                                ? 'text-fuchsia-200'
                                : mission.rewardType === 'dark_elixir'
                                  ? 'text-slate-200 font-extrabold'
                                  : 'text-emerald-300'
                          }
                        >
                          +{mission.rewardAmount.toLocaleString()}
                        </span>
                      </div>
                      {Boolean(mission.rewardRelicShards) && (
                        <span className="text-[10px] font-extrabold text-purple-300">
                          ✦ +{mission.rewardRelicShards} 圣徽
                        </span>
                      )}
                    </div>

                    {/* Action Button */}
                    <div className="flex items-center gap-1.5">
                      {!mission.claimed && !isComplete && onReroll && rerollsLeft > 0 && (
                        <button
                          type="button"
                          title={`免费换一个任务（剩余 ${rerollsLeft} 次）`}
                          onClick={() => onReroll(mission.id)}
                          className="px-2 py-1.5 rounded-lg bg-black/40 hover:bg-black/60 border border-[#5c3a1d] text-amber-300 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <RotateCw className="w-3 h-3" />
                          <span className="hidden sm:inline">换一换</span>
                        </button>
                      )}

                      {mission.claimed ? (
                        <span className="px-3 py-1.5 rounded-lg bg-[#140c06] border border-[#4d3018] text-emerald-400 text-xs font-black inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          已领取
                        </span>
                      ) : isComplete ? (
                        <button
                          type="button"
                          onClick={() => onClaim(mission.id)}
                          className="clash-btn px-4 py-1.5 rounded-xl text-xs font-black border-2 cursor-pointer whitespace-nowrap transition-transform active:scale-95 bg-gradient-to-b from-emerald-400 to-emerald-600 border-emerald-950 text-emerald-950 shadow-[0_3px_0_#064e3b]"
                        >
                          领取奖励
                        </button>
                      ) : onNavigateToTask ? (
                        <button
                          type="button"
                          onClick={() => onNavigateToTask(mission.kind)}
                          className="clash-btn px-3.5 py-1.5 rounded-xl text-xs font-black border border-amber-500/70 bg-gradient-to-b from-amber-600/80 to-amber-800/90 hover:from-amber-500 hover:to-amber-700 text-amber-100 cursor-pointer whitespace-nowrap transition-transform active:scale-95"
                        >
                          前往完成
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="clash-btn px-4 py-1.5 rounded-xl text-xs font-black border-2 bg-[#26190f] border-[#422a15] text-amber-500/40 cursor-not-allowed whitespace-nowrap"
                        >
                          进行中
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer Note */}
          <div className="pt-2 text-center text-[11px] text-amber-300/65 font-medium">
            💡 大本营升至 4 本解锁第 4 个日常悬赏与全勤圣徽；6 本起每日免费换一换增至 2 次，7 本解锁黑油与英雄悬赏！
          </div>
        </div>
      </div>
    </div>
  );
};
