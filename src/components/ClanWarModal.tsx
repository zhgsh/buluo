import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Eye,
  FastForward,
  Flag,
  Play,
  Shield,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { getAllianceByName } from '../game/clanLogic';
import {
  computeClanWarRewardPayout,
  getClanWarScoreSummary,
  getEnemyScoutSummary,
  getLatestLogForWarParticipant,
} from '../game/clanWarLogic';
import { DarkElixirIcon, ElixirIcon, GoldIcon, StarIcon } from '../game/svgIcons';
import type { ClanWarAttackLog, ClanWarParticipant, VillageState } from '../game/types';
import { getUsedTroopSpace, getResourceCaps } from '../game/villageLogic';
import { generateVillageThumbnailDataUrl } from '../game/villageThumbnailRenderer';

interface ClanWarModalProps {
  village: VillageState;
  nowMs: number;
  onClose: () => void;
  onStartWar: () => void;
  onAdvanceToBattleDay: () => void;
  onAttackTarget: (target: ClanWarParticipant) => void;
  onWatchReplay: (log: ClanWarAttackLog) => void;
  onSettleWarNow: () => void;
  onClaimReward: () => void;
  onOpenBarracks: () => void;
}

type WarTab = 'enemies' | 'allies' | 'logs';

function formatWarTimer(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export const ClanWarModal: React.FC<ClanWarModalProps> = ({
  village,
  nowMs,
  onClose,
  onStartWar,
  onAdvanceToBattleDay,
  onAttackTarget,
  onWatchReplay,
  onSettleWarNow,
  onClaimReward,
  onOpenBarracks,
}) => {
  const war = village.clanWar;
  const alliance = getAllianceByName(village.clanName);
  const caps = getResourceCaps(village);
  const usedTroops = getUsedTroopSpace(village.army);
  const warStats = village.clanWarStats ?? { wins: 0, losses: 0, draws: 0, totalStars: 0 };

  const [activeTab, setActiveTab] = useState<WarTab>('enemies');
  const [selectedEnemyId, setSelectedEnemyId] = useState<string | null>(
    war?.enemies[0]?.id ?? null
  );
  const [liveNowMs, setLiveNowMs] = useState<number>(() => Math.max(nowMs, Date.now()));

  useEffect(() => {
    setLiveNowMs(Math.max(nowMs, Date.now()));
  }, [nowMs]);

  useEffect(() => {
    if (!war || war.phase === 'ended') return;
    const id = window.setInterval(() => {
      setLiveNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, [war?.warId, war?.phase]);

  useEffect(() => {
    if (!war) {
      setSelectedEnemyId(null);
      return;
    }
    if (!selectedEnemyId || !war.enemies.some((e) => e.id === selectedEnemyId)) {
      setSelectedEnemyId(war.enemies[0]?.id ?? null);
    }
  }, [war, selectedEnemyId]);

  const selectedEnemy = useMemo(() => {
    if (!war) return null;
    return war.enemies.find((e) => e.id === selectedEnemyId) ?? war.enemies[0] ?? null;
  }, [war, selectedEnemyId]);

  const scoutSummary = useMemo(() => {
    if (!war || !selectedEnemy) return null;
    return getEnemyScoutSummary(selectedEnemy, war.enemyClanName);
  }, [war, selectedEnemy]);

  const scoutPreviewDataUrl = useMemo(() => {
    if (!scoutSummary) return null;
    try {
      const rendered = generateVillageThumbnailDataUrl(scoutSummary.syntheticVillage, {
        width: 580,
        height: 320,
        nowMs,
      });
      return rendered.dataUrl;
    } catch {
      return null;
    }
  }, [scoutSummary, nowMs]);

  const scoreSummary = war ? getClanWarScoreSummary(war) : null;
  const payoutPreview = war && war.phase === 'ended' ? computeClanWarRewardPayout(war) : null;
  const selectedEnemyLatestLog =
    war && selectedEnemy
      ? getLatestLogForWarParticipant(war, selectedEnemy.id, 'ally', selectedEnemy.rank)
      : null;

  const remainingPhaseMs = war
    ? war.phase === 'preparation'
      ? Math.max(0, war.prepEndsAtMs - liveNowMs)
      : war.phase === 'battle'
        ? Math.max(0, war.battleEndsAtMs - liveNowMs)
        : 0
    : 0;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div
        role="dialog"
        aria-label="部落对战指挥中心"
        data-testid="clan-war-modal"
        className="w-full max-w-5xl rounded-2xl bg-[#24170d] border-4 border-[#8b5e34] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#170e07] border-b-2 border-[#6e4723]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-red-600 to-red-800 border-2 border-amber-400/70 flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5 text-amber-200" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-amber-100 truncate">
                部落对战 · 5v5 阵营会战
              </h2>
              <p className="text-xs text-amber-300/80 tabular-nums truncate">
                {alliance.name} · 战绩 {warStats.wins}胜 {warStats.draws}平 {warStats.losses}负 · 累计战星 {warStats.totalStars}⭐
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="关闭部落对战"
            onClick={onClose}
            className="clash-btn w-9 h-9 rounded-xl bg-red-700 border border-red-950 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {!war || !scoreSummary ? (
          /* Lobby / Matchmaking View */
          <div className="p-6 overflow-y-auto space-y-5">
            <div className="rounded-2xl bg-gradient-to-br from-[#352112] via-[#28180c] to-[#1a1008] border-2 border-amber-600/60 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-xl">
                <div className="text-xs font-extrabold text-amber-400 tracking-wider">
                  CLAN WARS · 荣誉与战利品之战
                </div>
                <h3 className="text-2xl font-extrabold text-amber-50">
                  集结「{alliance.name}」，迎战敌对部落！
                </h3>
                <p className="text-xs sm:text-sm text-amber-200/85 leading-relaxed">
                  系统将为你匹配实力相近的 5 人敌方部落。在<span className="text-amber-300 font-bold">筹备日</span>侦察所有对手村庄阵型并整备部队，进入<span className="text-red-300 font-bold">战斗日</span>后每位首领可发起 <span className="text-white font-extrabold">2 次</span> 实时掠夺进攻，最终根据双方总战星（同星比较平均摧毁率）决定胜负与丰厚战争奖励。
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-amber-300/90 tabular-nums">
                  <span>我方大本营：Lv.{village.townHallLevel}</span>
                  <span>·</span>
                  <span>当前军力：{usedTroops}/{caps.maxTroopSpace}</span>
                  <span>·</span>
                  <span>参战规模：5 vs 5</span>
                </div>
              </div>

              <div className="flex flex-col items-stretch sm:items-end gap-2.5 shrink-0 w-full md:w-auto">
                <button
                  type="button"
                  data-testid="start-clan-war-btn"
                  onClick={onStartWar}
                  className="clash-btn px-6 py-3.5 rounded-2xl bg-gradient-to-b from-red-500 to-red-700 border-2 border-red-950 shadow-[0_5px_0_#450a0a] text-white font-extrabold text-base flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Swords className="w-5 h-5 text-amber-200 shrink-0" />
                  <span>发起部落对战匹配</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBarracks();
                  }}
                  className="clash-btn px-4 py-2 rounded-xl bg-[#3a2717] border border-[#7c5329] text-amber-200 text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  前往兵营配兵 ({usedTroops}/{caps.maxTroopSpace})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#1b1109] border border-[#5c3a1d] p-4 space-y-1.5">
                <div className="text-sm font-extrabold text-sky-300 flex items-center gap-1.5">
                  <Eye className="w-4 h-4 shrink-0" />
                  1. 筹备日侦察
                </div>
                <p className="text-xs text-amber-200/75 leading-relaxed">
                  筹备期间可逐一查看 1~5 号敌方据点的防御建筑与城墙布局（隐藏陷阱与特斯拉保密），提前定制配兵方案。
                </p>
              </div>
              <div className="rounded-xl bg-[#1b1109] border border-[#5c3a1d] p-4 space-y-1.5">
                <div className="text-sm font-extrabold text-red-300 flex items-center gap-1.5">
                  <Swords className="w-4 h-4 shrink-0" />
                  2. 战斗日双次进攻
                </div>
                <p className="text-xs text-amber-200/75 leading-relaxed">
                  战斗日拥有 2 次实时掠夺进攻机会，每次都可实时抢夺资源并争取 3 星完美摧毁，重复攻打仅计入最高星数增量。
                </p>
              </div>
              <div className="rounded-xl bg-[#1b1109] border border-[#5c3a1d] p-4 space-y-1.5">
                <div className="text-sm font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 shrink-0" />
                  3. 总星决胜与战利品
                </div>
                <p className="text-xs text-amber-200/75 leading-relaxed">
                  战斗日结束时对比总战星与平均摧毁率。胜利可全额领取积累的战争金/水/黑油额外奖励，平局 60%、惜败 35%。
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Active War View */
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* War Scoreboard Banner */}
            <div className="px-4 sm:px-6 py-3 bg-[#1c120a] border-b-2 border-[#5c3a1d] grid grid-cols-1 md:grid-cols-3 items-center gap-3">
              {/* Ally Score */}
              <div className="flex items-center justify-between md:justify-start gap-3">
                <div>
                  <div className="text-xs font-extrabold text-sky-300">{war.allyClanName}（我方）</div>
                  <div className="text-xs text-amber-200/75 tabular-nums mt-0.5">
                    平均摧毁度 {scoreSummary.ourDestruction}%
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2a1c11] border border-sky-500/50 tabular-nums">
                  <StarIcon filled className="w-5 h-5" />
                  <span data-testid="war-our-stars" className="text-lg font-black text-amber-100">
                    {scoreSummary.ourStars}
                  </span>
                  <span className="text-xs text-amber-300/70">/ {scoreSummary.maxStars}</span>
                </div>
              </div>

              {/* Center Phase & Countdown */}
              <div className="flex flex-col items-center text-center">
                <div
                  data-testid="war-phase-label"
                  className={`text-xs font-black tracking-wide whitespace-nowrap ${
                    war.phase === 'preparation'
                      ? 'text-sky-300'
                      : war.phase === 'battle'
                        ? 'text-red-400'
                        : scoreSummary.leadingSide === 'victory'
                          ? 'text-emerald-400'
                          : scoreSummary.leadingSide === 'defeat'
                            ? 'text-red-400'
                            : 'text-amber-300'
                  }`}
                >
                  {war.phase === 'preparation'
                    ? `筹备日中 · 距离开战 ${formatWarTimer(remainingPhaseMs)}`
                    : war.phase === 'battle'
                      ? `战斗日激战中 · 剩余 ${formatWarTimer(remainingPhaseMs)}`
                      : scoreSummary.leadingSide === 'victory'
                        ? '部落战大获全胜！'
                        : scoreSummary.leadingSide === 'defeat'
                          ? '部落战遗憾惜败'
                          : '势均力敌 · 部落战平局'}
                </div>
                <div className="text-[11px] font-bold text-amber-200/85 tabular-nums mt-0.5">
                  {war.phase === 'battle'
                    ? `剩余进攻次数：${war.attacksRemaining} / ${war.maxAttacks} · 已积累奖励 ${war.earnedBonusGold} 金`
                    : war.phase === 'preparation'
                      ? `战斗日解锁 ${war.maxAttacks} 次进攻 · 当前可侦察全部敌阵`
                      : `最终比分 ${scoreSummary.ourStars}⭐ : ${scoreSummary.enemyStars}⭐（${scoreSummary.ourDestruction}% vs ${scoreSummary.enemyDestruction}%）`}
                </div>
              </div>

              {/* Enemy Score */}
              <div className="flex items-center justify-between md:justify-end gap-3">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2a1c11] border border-red-500/50 tabular-nums md:order-2">
                  <StarIcon filled className="w-5 h-5" />
                  <span data-testid="war-enemy-stars" className="text-lg font-black text-amber-100">
                    {scoreSummary.enemyStars}
                  </span>
                  <span className="text-xs text-amber-300/70">/ {scoreSummary.maxStars}</span>
                </div>
                <div className="md:text-right md:order-1">
                  <div className="text-xs font-extrabold text-red-300">{war.enemyClanName}（敌方）</div>
                  <div className="text-xs text-amber-200/75 tabular-nums mt-0.5">
                    平均摧毁度 {scoreSummary.enemyDestruction}%
                  </div>
                </div>
              </div>
            </div>

            {/* Phase Action Bar + Tabs */}
            <div className="px-4 sm:px-6 py-2.5 bg-[#20140b] border-b border-[#5c3a1d] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="war-tab-enemies"
                  onClick={() => setActiveTab('enemies')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer border ${
                    activeTab === 'enemies'
                      ? 'bg-amber-500 border-amber-300 text-amber-950'
                      : 'bg-[#2c1c0f] border-[#6e4723] text-amber-200 hover:border-amber-500'
                  }`}
                >
                  敌方阵地 ({war.enemies.length})
                </button>
                <button
                  type="button"
                  data-testid="war-tab-allies"
                  onClick={() => setActiveTab('allies')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer border ${
                    activeTab === 'allies'
                      ? 'bg-sky-500 border-sky-300 text-sky-950'
                      : 'bg-[#2c1c0f] border-[#6e4723] text-amber-200 hover:border-sky-400'
                  }`}
                >
                  我方防线 ({war.allies.length})
                </button>
                <button
                  type="button"
                  data-testid="war-tab-logs"
                  onClick={() => setActiveTab('logs')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer border ${
                    activeTab === 'logs'
                      ? 'bg-emerald-500 border-emerald-300 text-emerald-950'
                      : 'bg-[#2c1c0f] border-[#6e4723] text-amber-200 hover:border-emerald-400'
                  }`}
                >
                  战况日志 ({war.logs.length})
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {war.phase === 'preparation' && (
                  <button
                    type="button"
                    data-testid="advance-to-battle-day-btn"
                    onClick={onAdvanceToBattleDay}
                    className="clash-btn px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 border border-amber-950 text-amber-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    <span>结束筹备 · 立即进入战斗日</span>
                  </button>
                )}

                {war.phase === 'battle' && (
                  <button
                    type="button"
                    data-testid="settle-clan-war-btn"
                    onClick={onSettleWarNow}
                    className="clash-btn px-3.5 py-1.5 rounded-xl bg-[#3a2717] hover:bg-[#4c3420] border border-amber-500/70 text-amber-100 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5 text-amber-300" />
                    <span>{war.attacksRemaining === 0 ? '双方交锋完毕 · 立即结算胜负' : '提前结算本次部落战'}</span>
                  </button>
                )}

                {war.phase === 'ended' && !war.rewardClaimed && payoutPreview && (
                  <button
                    type="button"
                    data-testid="claim-clan-war-reward-btn"
                    onClick={onClaimReward}
                    className="clash-btn px-4 py-1.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 border border-emerald-950 text-emerald-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                  >
                    <Award className="w-4 h-4" />
                    <span>领取战争奖励 (+{payoutPreview.gold} 金 / +{payoutPreview.elixir} 水)</span>
                  </button>
                )}

                {war.phase === 'ended' && war.rewardClaimed && (
                  <>
                    <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1 whitespace-nowrap">
                      <CheckCircle2 className="w-4 h-4" />
                      战利品已入库
                    </span>
                    <button
                      type="button"
                      data-testid="start-new-clan-war-btn"
                      onClick={onStartWar}
                      className="clash-btn px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-red-500 to-red-700 border border-red-950 text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>开启新一轮部落战</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Tab Content Area */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
              {activeTab === 'enemies' && selectedEnemy && scoutSummary && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Left: 5 Enemy Bases List */}
                  <div className="lg:col-span-5 space-y-2">
                    {war.enemies.map((enemy) => {
                      const isSel = enemy.id === selectedEnemy.id;
                      return (
                        <button
                          key={enemy.id}
                          type="button"
                          data-testid={`war-enemy-slot-${enemy.rank}`}
                          onClick={() => setSelectedEnemyId(enemy.id)}
                          className={`w-full text-left rounded-xl p-3 border-2 transition cursor-pointer flex items-center justify-between gap-2 ${
                            isSel
                              ? 'bg-[#3b2716] border-amber-400'
                              : 'bg-[#1a1008]/90 border-[#5c3a1d] hover:border-amber-600/70'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-[#2a1c11] border border-red-500/60 flex items-center justify-center font-black text-amber-200 text-xs tabular-nums shrink-0">
                              #{enemy.rank}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-extrabold text-amber-100 truncate">
                                {enemy.name}
                              </div>
                              <div className="text-[11px] text-amber-300/80 tabular-nums">
                                {enemy.thLevel}本 · 战力 {enemy.defensePower} · 被攻 {enemy.attackCount} 次
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col items-end shrink-0">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((s) => (
                                <StarIcon
                                  key={s}
                                  filled={enemy.bestStars >= s}
                                  className="w-4 h-4"
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-bold text-amber-200/85 tabular-nums mt-0.5">
                              {enemy.bestDestructionPercent}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right: Opponent Base Layout Scout & Attack Panel */}
                  <div className="lg:col-span-7 rounded-2xl bg-[#1a1008] border-2 border-[#6e4723] p-4 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-red-300">
                          #{selectedEnemy.rank} 号敌方据点 · {selectedEnemy.role}
                        </div>
                        <h3 className="text-lg font-extrabold text-amber-50">
                          {selectedEnemy.name}（{selectedEnemy.thLevel} 级大本营）
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                        <span className="flex items-center gap-1 text-amber-300">
                          <GoldIcon className="w-3.5 h-3.5" />
                          {selectedEnemy.warBonusGold}
                        </span>
                        <span className="flex items-center gap-1 text-fuchsia-300">
                          <ElixirIcon className="w-3.5 h-3.5" />
                          {selectedEnemy.warBonusElixir}
                        </span>
                        {selectedEnemy.warBonusDarkElixir > 0 && (
                          <span className="flex items-center gap-1 text-purple-300">
                            <DarkElixirIcon className="w-3.5 h-3.5" />
                            {selectedEnemy.warBonusDarkElixir}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Opponent Isometric Village Layout Preview */}
                    <div
                      data-testid="war-enemy-scout-preview"
                      className="rounded-xl overflow-hidden border-2 border-[#5c3a1d] bg-[#120b05] relative"
                    >
                      {scoutPreviewDataUrl ? (
                        <img
                          src={scoutPreviewDataUrl}
                          alt={`${selectedEnemy.name} 村庄阵型侦察图`}
                          className="w-full h-52 sm:h-60 object-cover block"
                        />
                      ) : (
                        <div className="w-full h-52 flex flex-col items-center justify-center text-xs text-amber-200/75 p-4 text-center">
                          <div>敌方 {selectedEnemy.thLevel} 级大本营阵型</div>
                          <div className="mt-1 tabular-nums">
                            可见建筑 {scoutSummary.totalVisibleBuildings} 座
                          </div>
                        </div>
                      )}
                      <div className="px-3 py-1.5 bg-[#170e07]/95 border-t border-[#4b3019] flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-200/90 tabular-nums">
                        <span>
                          侦察情报：加农炮×{scoutSummary.defenseCounts.cannon} · 箭塔×
                          {scoutSummary.defenseCounts.archer_tower} · 迫击炮×
                          {scoutSummary.defenseCounts.mortar} · 防空×
                          {scoutSummary.defenseCounts.air_defense} · 法师塔×
                          {scoutSummary.defenseCounts.wizard_tower} · 城墙×
                          {scoutSummary.defenseCounts.wall}
                        </span>
                        <span className="text-amber-400/90 font-bold">
                          陷阱/电塔已隐蔽
                        </span>
                      </div>
                    </div>

                    {/* Best Attack Info & Launch Button */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <div className="text-xs text-amber-200/85 tabular-nums space-y-0.5">
                        <div>
                          当前战果：{selectedEnemy.bestStars} 星 · 最高摧毁{' '}
                          {selectedEnemy.bestDestructionPercent}%
                          {selectedEnemy.bestAttackerName
                            ? `（${selectedEnemy.bestAttackerName}）`
                            : '（尚无人攻克）'}
                        </div>
                        <div className="text-amber-300/80">
                          当前出战兵力：{usedTroops}/{caps.maxTroopSpace}
                          {usedTroops === 0 ? '（请先训练部队再出击）' : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {selectedEnemyLatestLog && (
                          <button
                            type="button"
                            data-testid="watch-selected-enemy-replay-btn"
                            onClick={() => onWatchReplay(selectedEnemyLatestLog)}
                            className="clash-btn px-3.5 py-2.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 border-2 border-amber-950 shadow-[0_3px_0_#451a03] text-amber-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                            <span>观看回放</span>
                          </button>
                        )}
                        {war.phase === 'preparation' ? (
                          <button
                            type="button"
                            disabled
                            className="px-4 py-2.5 rounded-xl bg-[#2a1c11] border border-[#5c3a1d] text-amber-300/60 text-xs font-extrabold whitespace-nowrap cursor-not-allowed"
                          >
                            筹备日侦察中 · 战斗日可进攻
                          </button>
                        ) : war.phase === 'battle' ? (
                          <button
                            type="button"
                            data-testid="launch-clan-war-attack-btn"
                            disabled={war.attacksRemaining <= 0 || usedTroops === 0}
                            onClick={() => onAttackTarget(selectedEnemy)}
                            className={`clash-btn px-5 py-2.5 rounded-xl border-2 text-sm font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer tabular-nums ${
                              war.attacksRemaining <= 0 || usedTroops === 0
                                ? 'bg-[#2a1c11] border-[#4b3019] text-amber-300/50 cursor-not-allowed'
                                : 'bg-gradient-to-b from-red-500 to-red-700 border-red-950 text-white shadow-[0_4px_0_#450a0a]'
                            }`}
                          >
                            <Swords className="w-4 h-4 shrink-0" />
                            <span>
                              {war.attacksRemaining <= 0
                                ? '2 次进攻已用完'
                                : usedTroops === 0
                                  ? '需先训练部队'
                                  : `发起实时掠夺进攻 (${war.attacksRemaining}/2)`}
                            </span>
                          </button>
                        ) : (
                          <div className="px-3.5 py-2 rounded-xl bg-[#2a1c11] border border-[#5c3a1d] text-xs font-extrabold text-amber-300">
                            战争已结束
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'allies' && (
                <div className="space-y-2.5">
                  <div className="text-xs text-amber-200/80 mb-2">
                    敌方部落在战斗日会持续冲击我方防线，升级本村防御与城墙可有效减少被拿星数。
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {war.allies.map((ally) => {
                      const allyLatestLog = getLatestLogForWarParticipant(
                        war,
                        ally.id,
                        'enemy',
                        ally.rank
                      );
                      return (
                        <div
                          key={ally.id}
                          className={`rounded-xl p-3.5 border-2 flex items-center justify-between gap-3 ${
                            ally.isPlayer
                              ? 'bg-[#2c2112] border-sky-400/70'
                              : 'bg-[#1a1008] border-[#5c3a1d]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-[#2a1c11] border border-sky-500/60 flex items-center justify-center font-black text-sky-200 text-xs tabular-nums shrink-0">
                              #{ally.rank}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-extrabold text-amber-100 truncate flex items-center gap-1.5">
                                <Shield className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                                <span>{ally.name}</span>
                              </div>
                              <div className="text-[11px] text-amber-300/80 tabular-nums">
                                {ally.role} · {ally.thLevel}本 · 防御评分 {ally.defensePower}
                              </div>
                              <div className="text-[11px] text-amber-200/70 mt-0.5">
                                {ally.bestAttackerName
                                  ? `被 ${ally.bestAttackerName} 攻破 ${ally.bestStars} 星`
                                  : '防线完好 · 尚未失守'}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((s) => (
                                <StarIcon
                                  key={s}
                                  filled={ally.bestStars >= s}
                                  className="w-4 h-4"
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-bold text-red-300/90 tabular-nums">
                              失守 {ally.bestDestructionPercent}%
                            </span>
                            {allyLatestLog && (
                              <button
                                type="button"
                                data-testid={`watch-ally-replay-${ally.rank}`}
                                onClick={() => onWatchReplay(allyLatestLog)}
                                className="clash-btn px-2.5 py-1 rounded-lg bg-gradient-to-b from-amber-400 to-amber-600 border border-amber-950 text-amber-950 text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                              >
                                <Play className="w-3 h-3 fill-current shrink-0" />
                                <span>观看回放</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'logs' && (
                <div className="space-y-2">
                  {war.logs.length === 0 ? (
                    <div className="py-10 text-center rounded-xl bg-[#1a1008] border border-dashed border-[#5c3a1d] text-xs text-amber-200/70">
                      <Users className="w-8 h-8 text-amber-500/50 mx-auto mb-2" />
                      暂无交锋记录。进入战斗日后，双方部落的每次进攻战报都会实时记录在此。
                    </div>
                  ) : (
                    war.logs.map((log) => (
                      <div
                        key={log.id}
                        data-testid={`war-log-row-${log.id}`}
                        className="rounded-xl bg-[#1a1008] border border-[#5c3a1d] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-2 py-0.5 rounded font-extrabold text-[11px] shrink-0 ${
                              log.side === 'ally'
                                ? 'bg-sky-900/80 text-sky-200'
                                : 'bg-red-900/80 text-red-200'
                            }`}
                          >
                            {log.side === 'ally' ? '我方进攻' : '敌方反击'}
                          </span>
                          <span className="font-bold text-amber-100 truncate">
                            {log.attackerName} ➔ #{log.defenderRank} {log.defenderName}
                          </span>
                          <span className="text-[11px] text-amber-300/70 whitespace-nowrap hidden sm:inline">
                            · {log.replayId ? '实战录像' : '战报推演'}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 tabular-nums">
                          <span className="flex items-center gap-0.5">
                            {[1, 2, 3].map((s) => (
                              <StarIcon key={s} filled={log.stars >= s} className="w-3.5 h-3.5" />
                            ))}
                          </span>
                          <span className="font-bold text-amber-200">{log.destructionPercent}%</span>
                          {log.starsGained > 0 && (
                            <span className="font-extrabold text-emerald-300">
                              +{log.starsGained} 净星
                            </span>
                          )}
                          <button
                            type="button"
                            data-testid={`watch-war-log-${log.id}`}
                            onClick={() => onWatchReplay(log)}
                            className="clash-btn px-3 py-1 rounded-lg bg-gradient-to-b from-amber-400 to-amber-600 border border-amber-950 text-amber-950 text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current shrink-0" />
                            <span>观看回放</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
