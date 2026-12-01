import React, { useEffect, useRef, useState } from 'react';
import {
  Moon,
  Zap,
  Shield,
  Wrench,
  Users,
  AlertTriangle,
  Flag,
  Sparkles,
  Check,
  Clock,
  Timer,
  Swords,
  Crosshair,
} from 'lucide-react';
import type { BattleState } from '../game/types';
import { isEliteWave } from '../game/nightRaidLogic';

interface NightRaidHUDProps {
  battle: BattleState;
  onSurrender: () => void;
  onSelectTacticalSkill: (skill: 'lightning' | null) => void;
  onActivateOverdrive: () => void;
  onActivateRepair: () => void;
  onActivateMilitia: () => void;
}

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export const NightRaidHUD: React.FC<NightRaidHUDProps> = ({
  battle,
  onSurrender,
  onSelectTacticalSkill,
  onActivateOverdrive,
  onActivateRepair,
  onActivateMilitia,
}) => {
  const cfg = battle.nightRaidConfig;
  if (!cfg) return null;

  const th = battle.buildings.find((b) => b.type === 'town_hall');
  const thHp = th && !th.destroyed ? th.hp : 0;
  const thMaxHp = th ? th.maxHp : 1000;
  const thHpPercent = Math.max(0, Math.min(100, (thHp / thMaxHp) * 100));

  const livingInvaders = battle.troops.filter(
    (t) => !t.dead && !t.id.startsWith('militia_')
  ).length;
  const totalRemaining = livingInvaders + cfg.pendingSpawns.length;
  const isLightningSelected = cfg.selectedTacticalSkill === 'lightning';

  // Screen shake and flash effects state
  const [isShaking, setIsShaking] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);

  const triggerShakeAndFlash = () => {
    setIsShaking(true);
    setIsFlashing(true);
    window.setTimeout(() => setIsShaking(false), 400);
    window.setTimeout(() => setIsFlashing(false), 550);
  };

  // Wave transition tracking for smooth fade-in/fade-out UI banner
  const [transitionBanner, setTransitionBanner] = useState<{
    key: string;
    title: string;
    subtitle: string;
    type: 'wave_start' | 'wave_cleared';
  } | null>(null);

  const lastWaveRef = useRef<number>(cfg.currentWave);
  const lastStateRef = useRef<string>(cfg.waveState);

  useEffect(() => {
    if (cfg.currentWave !== lastWaveRef.current) {
      const isAdvancing = cfg.currentWave > lastWaveRef.current;
      lastWaveRef.current = cfg.currentWave;
      if (isAdvancing) {
        triggerShakeAndFlash();
        const isElite = isEliteWave(cfg.currentWave);
        setTransitionBanner({
          key: `wave_advance_${cfg.currentWave}_${Date.now()}`,
          title: isElite
            ? `⚠️ 第 ${cfg.currentWave} 波：精英哥布林狂潮来袭！`
            : `⚔️ 第 ${cfg.currentWave} 波 攻势开启！`,
          subtitle: isElite
            ? `高波次精英掷弹手与狂暴哥布林现身！防御工事全开迎敌！`
            : `哥布林突击部队正在合围，防御工事进入全面警戒！`,
          type: 'wave_start',
        });
      }
    } else if (cfg.waveState !== lastStateRef.current) {
      lastStateRef.current = cfg.waveState;
      if (cfg.waveState === 'countdown' && cfg.currentWave > 1) {
        setTransitionBanner({
          key: `wave_cleared_${cfg.currentWave - 1}_${Date.now()}`,
          title: `🛡️ 第 ${cfg.currentWave - 1} 波 防御成功！`,
          subtitle: `敌军溃退！下波攻势即将在 3 秒后突袭！`,
          type: 'wave_cleared',
        });
      }
    }
  }, [cfg.currentWave, cfg.waveState]);

  // Wave progress math
  const totalWaves = Math.max(1, cfg.totalWaves);
  const currentWave = Math.min(cfg.currentWave, totalWaves);
  const waveList = Array.from({ length: totalWaves }, (_, i) => i + 1);

  const waveTotalInvaders = Math.max(1, cfg.totalInvadersThisWave);
  const waveKilled = Math.min(waveTotalInvaders, cfg.invadersKilledThisWave);
  const waveKillPercent = Math.min(100, Math.round((waveKilled / waveTotalInvaders) * 100));

  return (
    <div
      className={`fixed inset-0 pointer-events-none z-30 flex flex-col justify-between p-3 sm:p-4 select-none ${
        isShaking ? 'night-raid-screen-shake' : ''
      }`}
    >
      {/* Dynamic light flash overlay */}
      {isFlashing && (
        <div className="absolute inset-0 pointer-events-none z-50 night-raid-flash-overlay bg-indigo-500/15" />
      )}
      {/* Top Header & Wave Progress Section */}
      <div className="pointer-events-auto flex flex-col gap-2 max-w-4xl mx-auto w-full">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between gap-2 w-full">
          {/* Left: Stage Title & Mode */}
          <div className="flex items-center gap-2.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl bg-[#0f0c1b]/90 backdrop-blur-md border border-indigo-500/40 shadow-[0_4px_16px_rgba(0,0,0,0.5)] text-white">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-400/30 flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="text-[10px] sm:text-[11px] font-bold text-indigo-300/80 leading-tight">
                {cfg.stageName}
              </div>
              <div className="text-xs sm:text-sm font-black text-white tracking-wide">
                夜袭波次生存
              </div>
            </div>
          </div>

          {/* Center: Town Hall HP Status */}
          <div className="flex-1 max-w-xs mx-1 sm:mx-2 px-3 py-1.5 sm:py-2 rounded-2xl bg-[#0f0c1b]/90 backdrop-blur-md border border-indigo-500/40 shadow-[0_4px_16px_rgba(0,0,0,0.5)] text-white">
            <div className="flex items-center justify-between text-xs font-extrabold mb-1">
              <span className="flex items-center gap-1 text-indigo-200">
                <Shield className="w-3.5 h-3.5 text-sky-400" />
                <span className="hidden sm:inline">大本营生命值</span>
                <span className="sm:hidden">大本营</span>
              </span>
              <span
                className={`tabular-nums font-black ${
                  thHpPercent < 25
                    ? 'text-red-400 animate-pulse'
                    : thHpPercent < 60
                      ? 'text-amber-300'
                      : 'text-emerald-300'
                }`}
              >
                {Math.ceil(thHpPercent)}%
              </span>
            </div>
            <div className="w-full h-2 sm:h-2.5 bg-black/50 rounded-full overflow-hidden p-0.5 border border-indigo-900/60">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  thHpPercent < 25
                    ? 'bg-gradient-to-r from-red-600 to-red-400'
                    : thHpPercent < 60
                      ? 'bg-gradient-to-r from-amber-600 to-amber-400'
                      : 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                }`}
                style={{ width: `${thHpPercent}%` }}
              />
            </div>
          </div>

          {/* Right: Remaining Invaders + Surrender button */}
          <div className="flex items-center gap-2">
            <div className="px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-2xl bg-[#0f0c1b]/90 backdrop-blur-md border border-purple-500/40 shadow-[0_4px_16px_rgba(0,0,0,0.5)] text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-purple-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-[10px] text-purple-300 font-bold">剩余敌军</div>
                <div className="text-xs sm:text-sm font-black text-amber-300 tabular-nums">
                  {totalRemaining}
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="surrender-night-raid-btn"
              onClick={onSurrender}
              className="clash-btn px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-2xl bg-red-950/75 hover:bg-red-900/90 border border-red-500/40 text-red-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Flag className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span className="hidden sm:inline">放弃防守</span>
            </button>
          </div>
        </div>

        {/* Dedicated Wave Progress Bar & Survival Time Indicator */}
        <div
          role="region"
          aria-label="波次生存进度与时间指示器"
          data-testid="wave-progress-indicator"
          className="w-full px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl bg-[#0d0918]/92 backdrop-blur-md border border-indigo-500/40 shadow-[0_8px_24px_rgba(0,0,0,0.6)] text-white flex flex-col gap-1.5"
        >
          {/* Top Info Strip: Wave title, state badge, and timers */}
          <div className="flex items-center justify-between text-xs font-extrabold">
            {/* Left: Wave Number & Status Badge */}
            <div className="flex items-center gap-2">
              <span className="text-white tracking-wide">
                波次进度：
                <span className="text-indigo-300 font-black tabular-nums">
                  第 {currentWave} / {totalWaves} 波
                </span>
              </span>

              {isEliteWave(currentWave) && (
                <span className="px-2 py-0.5 rounded-md bg-rose-500/25 border border-rose-400/60 text-rose-300 text-[11px] font-black flex items-center gap-1 animate-pulse">
                  <span>👑 精英波次</span>
                </span>
              )}

              {cfg.waveState === 'countdown' ? (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-black flex items-center gap-1 animate-pulse">
                  <Timer className="w-3 h-3 text-amber-400" />
                  <span>准备中 · {Math.max(1, Math.ceil(cfg.waveCountdownSec))}s 后突袭</span>
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-md bg-red-500/20 border border-red-400/50 text-red-300 text-[11px] font-black flex items-center gap-1 animate-pulse">
                  <Swords className="w-3 h-3 text-red-400" />
                  <span>敌军交锋中</span>
                </span>
              )}
            </div>

            {/* Right: Challenge Time Remaining & Invader Clearance Rate */}
            <div className="flex items-center gap-3 text-[11px] font-bold text-indigo-200/90">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>挑战剩余时间:</span>
                <span className="text-sky-300 font-black tabular-nums text-xs">
                  {formatTime(battle.timeRemainingSec)}
                </span>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 text-indigo-300/80">
                <span>本波清剿:</span>
                <span className="text-white font-extrabold tabular-nums">
                  {waveKilled}/{waveTotalInvaders} ({waveKillPercent}%)
                </span>
              </div>
            </div>
          </div>

          {/* Visual Segmented Wave Stepper Track */}
          <div className="relative flex items-center justify-between w-full pt-1 pb-0.5">
            {/* Background connecting rail */}
            <div className="absolute left-3 right-3 top-1/2 -translate-y-1/2 h-1.5 bg-indigo-950/80 rounded-full border border-indigo-900/60" />

            {/* Filled progress overlay on connecting rail */}
            <div
              className="absolute left-3 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-gradient-to-r from-emerald-500 via-indigo-500 to-purple-500 transition-all duration-300"
              style={{
                width: `${Math.max(
                  0,
                  Math.min(
                    100,
                    totalWaves > 1
                      ? ((currentWave - 1 + (cfg.waveState === 'fighting' ? waveKillPercent / 100 : 0)) /
                          (totalWaves - 1)) *
                          100
                      : 100
                  )
                )}%`,
              }}
            />

            {/* Individual Wave Nodes */}
            {waveList.map((wNum) => {
              const isPast = wNum < currentWave;
              const isCurrent = wNum === currentWave;
              const isFuture = wNum > currentWave;
              const isElite = isEliteWave(wNum);

              return (
                <div key={wNum} className="relative z-10 flex flex-col items-center">
                  {isElite && (
                    <span className="absolute -top-3.5 text-[10px] text-amber-400 font-black leading-none animate-bounce">
                      👑
                    </span>
                  )}
                  <div
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                      isPast
                        ? 'bg-gradient-to-b from-emerald-600 to-emerald-800 border-2 border-emerald-300 text-white shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                        : isCurrent
                          ? isElite
                            ? 'bg-gradient-to-b from-rose-600 via-purple-700 to-amber-750 border-2 border-amber-300 text-white wave-node-active scale-110 shadow-[0_0_15px_rgba(244,63,94,0.7)]'
                            : 'bg-gradient-to-b from-indigo-500 to-purple-700 border-2 border-indigo-200 text-white wave-node-active scale-110'
                          : isElite
                            ? 'bg-[#261020] border-2 border-rose-800/80 text-rose-300/70'
                            : 'bg-[#181326] border-2 border-indigo-900/80 text-indigo-400/50'
                    }`}
                  >
                    {isPast ? (
                      <Check className="w-3.5 h-3.5 text-emerald-100 stroke-[3]" />
                    ) : isCurrent ? (
                      <Swords className="w-3.5 h-3.5 text-amber-300 animate-spin-slow" />
                    ) : (
                      <span className="tabular-nums text-[11px]">{wNum}</span>
                    )}
                  </div>
                  <span
                    className={`mt-1 text-[10px] font-extrabold whitespace-nowrap leading-none ${
                      isCurrent
                        ? isElite
                          ? 'text-rose-300 font-black'
                          : 'text-amber-300'
                        : isPast
                          ? 'text-emerald-300/90'
                          : isElite
                            ? 'text-rose-400/70'
                            : 'text-indigo-400/50'
                    }`}
                  >
                    {isElite ? `波次 ${wNum} [精英]` : `波次 ${wNum}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Wave Transition Announcement Banner with Fade In & Out */}
      {transitionBanner ? (
        <div
          key={transitionBanner.key}
          className="pointer-events-none flex justify-center animate-wave-transition"
        >
          <div
            className={`px-6 py-3 rounded-2xl border-2 text-center backdrop-blur-md shadow-[0_12px_40px_rgba(0,0,0,0.8)] ${
              transitionBanner.type === 'wave_cleared'
                ? 'bg-gradient-to-r from-emerald-950/95 via-[#132d22]/95 to-emerald-950/95 border-emerald-400 text-emerald-100'
                : 'bg-gradient-to-r from-indigo-950/95 via-purple-950/95 to-indigo-950/95 border-indigo-400 text-white'
            }`}
          >
            <div className="text-base sm:text-xl font-black tracking-wider text-stroke-sm">
              {transitionBanner.title}
            </div>
            <div className="text-xs text-indigo-200/90 mt-0.5 font-bold">
              {transitionBanner.subtitle}
            </div>
          </div>
        </div>
      ) : cfg.bannerTimer > 0 ? (
        <div className="pointer-events-none flex justify-center animate-wave-transition">
          <div className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-950/95 via-purple-950/95 to-indigo-950/95 border-2 border-indigo-400 shadow-[0_10px_35px_rgba(99,102,241,0.5)] text-center">
            <div className="text-base sm:text-xl font-black text-white tracking-wider text-stroke-sm">
              {cfg.bannerText}
            </div>
            {cfg.waveState === 'countdown' && (
              <div className="text-xs text-indigo-300 mt-0.5 font-bold">
                倒计时: {Math.max(1, Math.ceil(cfg.waveCountdownSec))} 秒后突袭
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Overdrive Active Aura Status */}
      {cfg.overdriveActiveTimer > 0 && (
        <div className="pointer-events-none flex justify-center">
          <div className="px-4 py-1.5 rounded-xl bg-amber-500/25 border border-amber-400 text-amber-200 text-xs font-black flex items-center gap-1.5 animate-pulse">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>⚡ 全塔防御过载极速射击中！剩余 {(cfg.overdriveActiveTimer).toFixed(1)}s</span>
          </div>
        </div>
      )}

      {/* Bottom Tactical Defense Command Bar */}
      <div className="pointer-events-auto max-w-2xl mx-auto w-full">
        {/* Reticle instruction hint when lightning is armed */}
        {isLightningSelected && (
          <div className="mb-2 text-center animate-bounce">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-500/25 border border-sky-400 text-sky-100 text-xs font-black shadow-lg">
              <Crosshair className="w-4 h-4 text-sky-400 animate-spin-slow" />
              落雷已锁定：请点击战场任意网格区域实施雷击！(再次点击取消)
            </span>
          </div>
        )}

        <div className="p-2 sm:p-2.5 rounded-3xl bg-[#0f0c1b]/90 backdrop-blur-md border-2 border-indigo-700/60 shadow-[0_10px_40px_rgba(0,0,0,0.7)] grid grid-cols-4 gap-2">
          {/* Skill 1: Lightning Strike */}
          <button
            type="button"
            data-testid="skill-lightning-btn"
            disabled={cfg.skillLightningCooldown > 0}
            onClick={() => {
              triggerShakeAndFlash();
              onSelectTacticalSkill(isLightningSelected ? null : 'lightning');
            }}
            className={`relative clash-btn p-2 sm:p-2.5 rounded-2xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
              isLightningSelected
                ? 'bg-sky-600 border-sky-300 shadow-[0_0_15px_rgba(56,189,248,0.7)] text-white scale-105'
                : cfg.skillLightningCooldown > 0
                  ? 'bg-zinc-900/60 border-zinc-800 text-zinc-500 cursor-not-allowed'
                  : 'bg-gradient-to-b from-sky-700 to-sky-900 hover:from-sky-600 hover:to-sky-800 border-sky-400/60 text-white'
            }`}
          >
            <div className="relative">
              <Zap className="w-5 h-5 text-sky-200" />
              {cfg.skillLightningCooldown > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full font-black text-xs text-white tabular-nums">
                  {Math.ceil(cfg.skillLightningCooldown)}s
                </div>
              )}
            </div>
            <span className="text-[11px] sm:text-xs font-black mt-1 leading-tight whitespace-nowrap">
              天降落雷
            </span>
            <span className="text-[9px] text-sky-200/80 font-bold hidden sm:inline">
              范围轰击
            </span>
            <span className="absolute top-1 left-1.5 text-[9px] font-black text-sky-300/80">
              1
            </span>
          </button>

          {/* Skill 2: Tower Overdrive */}
          <button
            type="button"
            data-testid="skill-overdrive-btn"
            disabled={cfg.skillOverdriveCooldown > 0}
            onClick={() => {
              triggerShakeAndFlash();
              onActivateOverdrive();
            }}
            className={`relative clash-btn p-2 sm:p-2.5 rounded-2xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
              cfg.overdriveActiveTimer > 0
                ? 'bg-amber-500 border-amber-200 text-amber-950 shadow-[0_0_15px_rgba(245,158,11,0.7)] scale-105'
                : cfg.skillOverdriveCooldown > 0
                  ? 'bg-zinc-900/60 border-zinc-800 text-zinc-500 cursor-not-allowed'
                  : 'bg-gradient-to-b from-amber-600 to-amber-800 hover:from-amber-500 hover:to-amber-700 border-amber-400/60 text-white'
            }`}
          >
            <div className="relative">
              <Shield className="w-5 h-5 text-amber-200" />
              {cfg.skillOverdriveCooldown > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full font-black text-xs text-white tabular-nums">
                  {Math.ceil(cfg.skillOverdriveCooldown)}s
                </div>
              )}
            </div>
            <span className="text-[11px] sm:text-xs font-black mt-1 leading-tight whitespace-nowrap">
              全塔过载
            </span>
            <span className="text-[9px] text-amber-200/80 font-bold hidden sm:inline">
              攻速翻倍 6s
            </span>
            <span className="absolute top-1 left-1.5 text-[9px] font-black text-amber-300/80">
              2
            </span>
          </button>

          {/* Skill 3: Emergency Repair */}
          <button
            type="button"
            data-testid="skill-repair-btn"
            disabled={cfg.skillRepairCooldown > 0}
            onClick={() => {
              triggerShakeAndFlash();
              onActivateRepair();
            }}
            className={`relative clash-btn p-2 sm:p-2.5 rounded-2xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
              cfg.skillRepairCooldown > 0
                ? 'bg-zinc-900/60 border-zinc-800 text-zinc-500 cursor-not-allowed'
                : 'bg-gradient-to-b from-emerald-600 to-emerald-800 hover:from-emerald-500 hover:to-emerald-700 border-emerald-400/60 text-white'
            }`}
          >
            <div className="relative">
              <Wrench className="w-5 h-5 text-emerald-200" />
              {cfg.skillRepairCooldown > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full font-black text-xs text-white tabular-nums">
                  {Math.ceil(cfg.skillRepairCooldown)}s
                </div>
              )}
            </div>
            <span className="text-[11px] sm:text-xs font-black mt-1 leading-tight whitespace-nowrap">
              紧急修缮
            </span>
            <span className="text-[9px] text-emerald-200/80 font-bold hidden sm:inline">
              治疗城防
            </span>
            <span className="absolute top-1 left-1.5 text-[9px] font-black text-emerald-300/80">
              3
            </span>
          </button>

          {/* Skill 4: Summon Militia Guards */}
          <button
            type="button"
            data-testid="skill-militia-btn"
            disabled={cfg.skillMilitiaCooldown > 0}
            onClick={() => {
              triggerShakeAndFlash();
              onActivateMilitia();
            }}
            className={`relative clash-btn p-2 sm:p-2.5 rounded-2xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
              cfg.skillMilitiaCooldown > 0
                ? 'bg-zinc-900/60 border-zinc-800 text-zinc-500 cursor-not-allowed'
                : 'bg-gradient-to-b from-purple-700 to-purple-900 hover:from-purple-600 hover:to-purple-800 border-purple-400/60 text-white'
            }`}
          >
            <div className="relative">
              <Users className="w-5 h-5 text-purple-200" />
              {cfg.skillMilitiaCooldown > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full font-black text-xs text-white tabular-nums">
                  {Math.ceil(cfg.skillMilitiaCooldown)}s
                </div>
              )}
            </div>
            <span className="text-[11px] sm:text-xs font-black mt-1 leading-tight whitespace-nowrap">
              召集守卫
            </span>
            <span className="text-[9px] text-purple-200/80 font-bold hidden sm:inline">
              民兵拦截
            </span>
            <span className="absolute top-1 left-1.5 text-[9px] font-black text-purple-300/80">
              4
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
