import React, { useState } from 'react';
import {
  X,
  Moon,
  ShieldAlert,
  Star,
  Swords,
  Sparkles,
  Zap,
  CheckCircle2,
  Lock,
  ChevronRight,
  ShieldCheck,
  Eye,
  Compass,
  Bomb,
  Users,
  Target,
  AlertTriangle,
} from 'lucide-react';
import { GemIcon, GoldIcon, ElixirIcon } from '../game/svgIcons';
import {
  NIGHT_RAID_STAGES,
  calculateVillageDefensePower,
  isEliteWave,
} from '../game/nightRaidLogic';
import type { NightRaidStage, VillageState } from '../game/types';

interface InvaderUnitMeta {
  name: string;
  category: string;
  badgeColor: string;
  roleDesc: string;
  tactics: string;
  iconText: string;
}

function getInvaderUnitDetails(type: string, eliteKind?: string): InvaderUnitMeta {
  if (type === 'goblin') {
    if (eliteKind === 'berserker') {
      return {
        name: '强盗/狂暴哥布林',
        category: '精英突击',
        badgeColor: 'border-fuchsia-500/60 bg-fuchsia-950/70 text-fuchsia-200',
        roleDesc: '无限狂暴 · 极高移速攻速撕裂防线',
        tactics: '建议开启【全塔过载】或释放【天降落雷】快速击杀',
        iconText: '⚡',
      };
    }
    if (eliteKind === 'grenadier') {
      return {
        name: '精英掷弹手',
        category: '精英爆破',
        badgeColor: 'border-amber-500/60 bg-amber-950/70 text-amber-200',
        roleDesc: '远程投掷 · 投掷高爆弹范围轰炸',
        tactics: '建议施展【召集守卫】召唤民兵近身围剿',
        iconText: '💥',
      };
    }
    return {
      name: '普通哥布林',
      category: '近战掠夺',
      badgeColor: 'border-emerald-500/60 bg-emerald-950/70 text-emerald-200',
      roleDesc: '数量密集 · 优先抢夺外围金矿圣水',
      tactics: '迫击炮与加农炮范围覆盖即可轻松抵挡',
      iconText: '👺',
    };
  }
  if (type === 'wall_breaker') {
    return {
      name: '炸弹人',
      category: '爆破攻坚',
      badgeColor: 'border-rose-500/60 bg-rose-950/70 text-rose-200',
      roleDesc: '自爆破阵 · 对城墙造成巨额毁灭伤害',
      tactics: '在开阔地带提前集火，避免内圈城墙被炸穿',
      iconText: '💣',
    };
  }
  if (type === 'giant') {
    return {
      name: '重装巨人',
      category: '前排肉盾',
      badgeColor: 'border-orange-500/60 bg-orange-950/70 text-orange-200',
      roleDesc: '超高生命值 · 优先强攻防御设施',
      tactics: '集聚箭塔与加农炮火力，注意大本营血量',
      iconText: '🛡️',
    };
  }
  if (type === 'archer') {
    return {
      name: '暗夜弓箭手',
      category: '远程齐射',
      badgeColor: 'border-sky-500/60 bg-sky-950/70 text-sky-200',
      roleDesc: '远程精准射击 · 掩护前排突破',
      tactics: '迫击炮远距离抛射压制，或落雷清理',
      iconText: '🏹',
    };
  }
  if (type === 'balloon') {
    return {
      name: '骷髅气球',
      category: '空中轰炸',
      badgeColor: 'border-purple-500/60 bg-purple-950/70 text-purple-200',
      roleDesc: '飞行兵种 · 越过城墙直扑防御',
      tactics: '依靠防空火箭与箭塔拦截对空目标',
      iconText: '🎈',
    };
  }
  return {
    name: '野蛮人',
    category: '前锋战士',
    badgeColor: 'border-indigo-500/60 bg-indigo-950/70 text-indigo-200',
    roleDesc: '均衡推进 · 强攻周围建筑',
    tactics: '常规城防即可稳定抵御',
    iconText: '⚔️',
  };
}

function formatSpawnEdge(edge: string): string {
  switch (edge) {
    case 'north':
      return '北方隘口';
    case 'south':
      return '南方开阔地';
    case 'west':
      return '西方外围';
    case 'east':
      return '东方高地';
    case 'all':
      return '四面八方合围';
    default:
      return '外围边缘';
  }
}

interface NightRaidModalProps {
  village: VillageState;
  onClose: () => void;
  onStartNightRaid: (stageId: number) => void;
}

export const NightRaidModal: React.FC<NightRaidModalProps> = ({
  village,
  onClose,
  onStartNightRaid,
}) => {
  const [selectedStageId, setSelectedStageId] = useState<number>(1);
  const [previewWaveIdx, setPreviewWaveIdx] = useState<number>(0);
  const defensePower = calculateVillageDefensePower(village);

  const selectedStage =
    NIGHT_RAID_STAGES.find((s) => s.id === selectedStageId) ?? NIGHT_RAID_STAGES[0];

  const totalWaves = selectedStage.waves.length;
  const safeWaveIdx = Math.min(Math.max(0, previewWaveIdx), totalWaves - 1);
  const activeWave = selectedStage.waves[safeWaveIdx] ?? selectedStage.waves[0];
  const isElite = isEliteWave(activeWave.waveNumber);
  const totalTroopsInWave = activeWave.groups.reduce((acc, g) => acc + g.count, 0);

  const clearedStages = new Set(village.clearedNightRaidStages ?? []);
  const starsMap = village.nightRaidStars ?? {};

  // Check if a stage is unlocked (stage 1 always unlocked, subsequent require previous cleared)
  const isStageUnlocked = (stage: NightRaidStage) => {
    if (stage.id === 1) return true;
    return clearedStages.has(stage.id - 1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="night-raid-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-[#14121d] border-2 border-indigo-900/60 shadow-[0_20px_60px_rgba(0,0,0,0.85)] text-indigo-50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-gradient-to-r from-indigo-950 via-[#1c1830] to-purple-950 border-b border-indigo-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center shadow-inner">
              <Moon className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="night-raid-title" className="text-xl sm:text-2xl font-black tracking-wide text-white">
                  哥布林夜袭指挥部
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 font-bold">
                  防守波次生存
                </span>
              </div>
              <p className="text-xs text-indigo-200/70 mt-0.5">
                夜幕已降，哥布林军团正从四面八方突袭村庄！布置防御工事，保卫大本营与宝藏！
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="关闭指挥部面板"
            onClick={onClose}
            className="clash-btn w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-indigo-200 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Village Defense Power Banner */}
        <div className="px-5 sm:px-6 py-2.5 bg-[#0f0d17] border-b border-indigo-900/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              <span className="text-indigo-200/75">村庄综合城防战力:</span>
              <span className="font-extrabold text-sky-300 tabular-nums">{defensePower}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span className="text-indigo-200/75">已获防守星数:</span>
              <span className="font-extrabold text-amber-300 tabular-nums">
                {Object.values(starsMap).reduce((a, b) => a + b, 0)} / {NIGHT_RAID_STAGES.length * 3}
              </span>
            </div>
          </div>
          <div className="text-[11px] text-indigo-300/60 font-medium">
            提示：升级加农炮、箭塔与城墙可显著提升城防抵御力
          </div>
        </div>

        {/* Body Split */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-indigo-900/40">
          {/* Left Column: Stage Selector Cards */}
          <div className="md:col-span-5 p-4 sm:p-5 flex flex-col gap-2.5 bg-[#120f1b]/60">
            <div className="text-xs font-black tracking-wider text-indigo-300 uppercase mb-1">
              夜袭关卡列表
            </div>

            {NIGHT_RAID_STAGES.map((stage) => {
              const unlocked = isStageUnlocked(stage);
              const isSelected = stage.id === selectedStageId;
              const stars = starsMap[stage.id] ?? 0;
              const isCleared = clearedStages.has(stage.id);

              return (
                <button
                  key={stage.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    setSelectedStageId(stage.id);
                    setPreviewWaveIdx(0);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer relative ${
                    isSelected
                      ? 'bg-gradient-to-r from-indigo-950/90 to-purple-950/80 border-indigo-400 shadow-[0_4px_16px_rgba(99,102,241,0.25)]'
                      : unlocked
                        ? 'bg-[#181424] hover:bg-[#1f1930] border-indigo-900/50 text-indigo-100'
                        : 'bg-[#14121a]/40 border-indigo-950/40 text-indigo-400/40 cursor-not-allowed opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-indigo-500 text-white'
                            : unlocked
                              ? 'bg-indigo-950/80 border border-indigo-700/50 text-indigo-300'
                              : 'bg-zinc-800 text-zinc-500'
                        }`}
                      >
                        {stage.id}
                      </span>
                      <div>
                        <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                          <span>{stage.name}</span>
                          {isCleared && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-indigo-300/70 font-medium">
                          共 {stage.waves.length} 波 · 推荐 {stage.recommendedTH} 级大本
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((starIdx) => (
                          <Star
                            key={starIdx}
                            className={`w-3.5 h-3.5 ${
                              starIdx <= stars
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-indigo-900 fill-indigo-950'
                            }`}
                          />
                        ))}
                      </div>
                    ) : (
                      <Lock className="w-4 h-4 text-indigo-900 shrink-0" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Stage Detail & Battle Commencement */}
          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between bg-[#14121d]">
            <div className="space-y-4">
              {/* Stage Overview */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-400">
                    关卡 {selectedStage.id} / {NIGHT_RAID_STAGES.length}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-amber-300 font-bold">
                    <span>难度推荐:</span>
                    <span className="text-white font-extrabold">{selectedStage.recommendedTH} 级大本营</span>
                  </div>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                  {selectedStage.name}
                </h3>
                <p className="text-xs sm:text-sm text-indigo-200/80 mt-1">
                  {selectedStage.subtitle}
                </p>
              </div>

              {/* 下波次敌情与兵种预览 (Next Wave Preview) */}
              <div className="rounded-2xl bg-[#181425] border border-indigo-900/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-900/40 pb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
                      <Eye className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-white flex items-center gap-1.5">
                        <span>下波次敌情预览</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 font-bold">
                          第 {activeWave.waveNumber} / {totalWaves} 波
                        </span>
                        {isElite && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-400/30 font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-rose-400" />
                            精英波次
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Wave Switcher Tabs */}
                  <div className="flex items-center gap-1 bg-[#100d1a] p-1 rounded-xl border border-indigo-950">
                    {selectedStage.waves.map((w, idx) => {
                      const isCurrentTab = idx === safeWaveIdx;
                      return (
                        <button
                          key={w.waveNumber}
                          type="button"
                          onClick={() => setPreviewWaveIdx(idx)}
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                            isCurrentTab
                              ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-sm'
                              : 'text-indigo-400 hover:text-indigo-200 hover:bg-white/5'
                          }`}
                        >
                          第{w.waveNumber}波
                          {idx === 0 && <span className="ml-1 text-[9px] text-amber-300">下波</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Wave Mission Header */}
                <div className="bg-[#120f1e] p-2.5 rounded-xl border border-indigo-950/80 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-indigo-100 font-extrabold">{activeWave.title}</div>
                    <div className="text-[11px] text-indigo-300/70">{activeWave.description}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-indigo-400 font-medium">总敌军兵力</div>
                    <div className="text-sm font-black text-amber-300 tabular-nums">
                      {totalTroopsInWave} <span className="text-[10px] text-indigo-300 font-normal">单位</span>
                    </div>
                  </div>
                </div>

                {/* Troop Composition Breakdown */}
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {activeWave.groups.map((g, idx) => {
                    const meta = getInvaderUnitDetails(g.type, g.eliteKind);
                    const spawnText = formatSpawnEdge(g.spawnEdge);
                    return (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-[#13101f] border border-indigo-900/40 hover:border-indigo-700/60 transition-colors flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-lg bg-indigo-950/80 border border-indigo-800/50 flex items-center justify-center text-base shrink-0 shadow-inner">
                            {meta.iconText}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-white text-xs">{meta.name}</span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${meta.badgeColor}`}>
                                {meta.category}
                              </span>
                            </div>
                            <div className="text-[11px] text-indigo-300/70 mt-0.5">
                              {meta.roleDesc}
                            </div>
                            <div className="text-[10px] text-sky-400/80 mt-0.5 flex items-center gap-1">
                              <span>💡 防守建议:</span>
                              <span>{meta.tactics}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end shrink-0 gap-1">
                          <span className="text-sm font-black text-amber-300 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 tabular-nums">
                            x{g.count}
                          </span>
                          <span className="text-[10px] text-indigo-400/80 font-medium">
                            {spawnText}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rewards Box */}
              <div className="rounded-2xl bg-gradient-to-r from-amber-950/40 via-purple-950/30 to-indigo-950/40 border border-amber-500/30 p-3.5">
                <div className="text-xs font-black text-amber-300 flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>防守胜利赏金 (首通额外赠送大量宝石)</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <GemIcon className="w-5 h-5" />
                    <div>
                      <div className="text-[10px] text-amber-200/70 font-semibold leading-tight">宝石宝箱</div>
                      <div className="text-sm font-black text-emerald-300 tabular-nums">+{selectedStage.rewardGems}</div>
                    </div>
                  </div>
                  <div className="w-px h-6 bg-white/10" />
                  <div className="flex items-center gap-1.5">
                    <GoldIcon className="w-5 h-5" />
                    <div>
                      <div className="text-[10px] text-amber-200/70 font-semibold leading-tight">金币</div>
                      <div className="text-sm font-black text-amber-300 tabular-nums">+{selectedStage.rewardGold}</div>
                    </div>
                  </div>
                  <div className="w-px h-6 bg-white/10" />
                  <div className="flex items-center gap-1.5">
                    <ElixirIcon className="w-5 h-5" />
                    <div>
                      <div className="text-[10px] text-amber-200/70 font-semibold leading-tight">圣水</div>
                      <div className="text-sm font-black text-fuchsia-300 tabular-nums">+{selectedStage.rewardElixir}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tactical Skills Preview */}
              <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-800/30 text-xs text-indigo-200/80 flex items-center gap-2">
                <Zap className="w-4 h-4 text-sky-400 shrink-0" />
                <span>
                  防守期间可施展<strong>天降落雷</strong>、<strong>全塔过载</strong>、<strong>紧急修缮</strong>与<strong>召集守卫</strong>等战术指挥技能！
                </span>
              </div>
            </div>

            {/* Launch Action */}
            <div className="mt-5 pt-4 border-t border-indigo-900/40 flex items-center justify-between gap-3">
              <div className="text-xs text-indigo-300/70">
                以当前村庄防御工事作为战场迎击
              </div>
              <button
                type="button"
                data-testid="start-night-raid-btn"
                onClick={() => onStartNightRaid(selectedStage.id)}
                className="clash-btn px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-600 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 border-2 border-indigo-300/80 shadow-[0_5px_0_#1e1b4b] text-white font-black text-base flex items-center gap-2 cursor-pointer transition-transform"
              >
                <Swords className="w-5 h-5 text-amber-300" />
                <span>迎击夜袭</span>
                <ChevronRight className="w-4 h-4 text-indigo-200" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
