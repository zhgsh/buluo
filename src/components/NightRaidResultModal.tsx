import React from 'react';
import {
  Star,
  Trophy,
  ShieldAlert,
  RotateCcw,
  Home,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react';
import { GemIcon, GoldIcon, ElixirIcon } from '../game/svgIcons';
import type { BattleResult, BattleState } from '../game/types';

interface NightRaidResultModalProps {
  battle: BattleState;
  result: BattleResult;
  onReturnToVillage: () => void;
  onRetry: () => void;
}

export const NightRaidResultModal: React.FC<NightRaidResultModalProps> = ({
  battle,
  result,
  onReturnToVillage,
  onRetry,
}) => {
  const cfg = battle.nightRaidConfig;
  const isVictory = result.victory;
  const stars = result.stars;

  const th = battle.buildings.find((b) => b.type === 'town_hall');
  const thHp = th && !th.destroyed ? th.hp : 0;
  const thMaxHp = th ? th.maxHp : 1000;
  const thHpPercent = Math.max(0, Math.min(100, Math.round((thHp / thMaxHp) * 100)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="night-raid-result-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-[#14121e] border-2 border-indigo-700/60 shadow-[0_20px_60px_rgba(0,0,0,0.9)] text-white overflow-hidden p-6 text-center">
        {/* Glow Header */}
        <div className="relative flex flex-col items-center">
          <div
            className={`w-16 h-16 rounded-3xl flex items-center justify-center border-2 shadow-lg mb-3 ${
              isVictory
                ? 'bg-gradient-to-b from-indigo-500 to-purple-700 border-indigo-300 text-amber-300 shadow-[0_0_30px_rgba(99,102,241,0.5)]'
                : 'bg-gradient-to-b from-zinc-800 to-red-950 border-red-500/50 text-red-400'
            }`}
          >
            {isVictory ? (
              <Trophy className="w-9 h-9" />
            ) : (
              <ShieldAlert className="w-9 h-9" />
            )}
          </div>

          <h2
            id="night-raid-result-title"
            className="text-2xl sm:text-3xl font-black tracking-wide text-white text-stroke-sm"
          >
            {isVictory ? '🎉 防守大捷！' : '防线沦陷'}
          </h2>
          <p className="text-xs text-indigo-200/80 mt-1">
            {cfg ? cfg.stageName : '哥布林夜袭'} · {isVictory ? '成功粉碎敌军攻势！' : '大本营遭攻陷'}
          </p>
        </div>

        {/* Stars Celebration */}
        <div className="flex justify-center items-center gap-3 my-5">
          {[1, 2, 3].map((s) => {
            const earned = s <= stars;
            return (
              <div
                key={s}
                className={`relative transition-all duration-500 ${
                  earned ? 'scale-110 drop-shadow-[0_0_12px_rgba(234,179,8,0.7)]' : 'opacity-30 scale-95'
                }`}
              >
                <Star
                  className={`w-12 h-12 ${
                    earned ? 'text-amber-400 fill-amber-400' : 'text-zinc-600 fill-zinc-800'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Star conditions breakdown */}
        <div className="text-[11px] text-indigo-300/80 mb-4 space-y-1">
          <div className="flex items-center justify-center gap-1.5">
            {stars >= 1 ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-zinc-500" />
            )}
            <span>大本营保全未失守</span>
          </div>
          <div className="flex items-center justify-center gap-1.5">
            {stars >= 2 ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-zinc-500" />
            )}
            <span>大本营生命值保持在 50% 以上</span>
          </div>
          <div className="flex items-center justify-center gap-1.5">
            {stars >= 3 ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-zinc-500" />
            )}
            <span>大本营生命值保持在 80% 以上并肃清全波</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-[#0e0c17] border border-indigo-900/60 mb-5 text-xs text-left">
          <div>
            <div className="text-[10px] text-indigo-400 font-bold">防守波次</div>
            <div className="text-sm font-black text-white tabular-nums">
              {isVictory
                ? `全通 (${cfg?.totalWaves}/${cfg?.totalWaves} 波)`
                : `第 ${cfg?.currentWave ?? 1}/${cfg?.totalWaves ?? 1} 波`}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-indigo-400 font-bold">大本营残余</div>
            <div
              className={`text-sm font-black tabular-nums ${
                thHpPercent > 50 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {thHpPercent}%
            </div>
          </div>
        </div>

        {/* Rewards Box */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-950/60 via-purple-950/60 to-indigo-950/60 border border-indigo-500/30 mb-5 text-left">
          <div className="text-xs font-black text-amber-300 flex items-center gap-1.5 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>获得防守赏金</span>
          </div>
          <div className="flex items-center justify-around gap-2">
            {cfg && (
              <div className="flex items-center gap-1.5">
                <GemIcon className="w-5 h-5" />
                <div>
                  <div className="text-[9px] text-indigo-300 font-semibold">宝石</div>
                  <div className="text-sm font-black text-emerald-300 tabular-nums">
                    +{isVictory ? cfg.rewardGems : Math.floor(cfg.rewardGems * 0.15)}
                  </div>
                </div>
              </div>
            )}
            <div className="w-px h-6 bg-white/10" />
            <div className="flex items-center gap-1.5">
              <GoldIcon className="w-5 h-5" />
              <div>
                <div className="text-[9px] text-indigo-300 font-semibold">金币</div>
                <div className="text-sm font-black text-amber-300 tabular-nums">
                  +{result.lootGold}
                </div>
              </div>
            </div>
            <div className="w-px h-6 bg-white/10" />
            <div className="flex items-center gap-1.5">
              <ElixirIcon className="w-5 h-5" />
              <div>
                <div className="text-[9px] text-indigo-300 font-semibold">圣水</div>
                <div className="text-sm font-black text-fuchsia-300 tabular-nums">
                  +{result.lootElixir}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="night-raid-retry-btn"
            onClick={onRetry}
            className="clash-btn flex-1 py-3 rounded-2xl bg-[#211d33] hover:bg-[#2c2644] border-2 border-indigo-800 text-indigo-200 text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>再次迎击</span>
          </button>

          <button
            type="button"
            data-testid="night-raid-return-btn"
            onClick={onReturnToVillage}
            className="clash-btn flex-1 py-3 rounded-2xl bg-gradient-to-b from-indigo-500 to-purple-700 hover:from-indigo-400 hover:to-purple-600 border-2 border-indigo-300 shadow-[0_4px_0_#1e1b4b] text-white text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer transition-transform"
          >
            <Home className="w-4 h-4" />
            <span>返回村庄</span>
          </button>
        </div>
      </div>
    </div>
  );
};
