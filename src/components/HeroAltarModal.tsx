import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Crosshair,
  Crown,
  Flame,
  Heart,
  Moon,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  getBuildingLevelStats,
  getHeroKingStats,
  getHeroQueenStats,
} from '../game/catalog';
import { DarkElixirIcon, ElixirIcon, GemIcon } from '../game/svgIcons';
import {
  HERO_ABILITY_SVG,
  HERO_KING_SVG,
  HERO_QUEEN_ABILITY_SVG,
  HERO_QUEEN_SVG,
} from '../game/troopAssets';
import type { HeroType, VillageState } from '../game/types';
import {
  getHeroKingVillageStatus,
  getHeroQueenVillageStatus,
} from '../game/villageLogic';

interface HeroAltarModalProps {
  village: VillageState;
  nowMs: number;
  initialHero?: HeroType;
  onClose: () => void;
  onHealKingWithGems: () => void;
  onToggleKingSleep: () => void;
  onHealQueenWithGems: () => void;
  onToggleQueenSleep: () => void;
  onUpgradeAltar: (buildingId: string) => void;
  onFinishUpgradeWithGems: (buildingId: string) => void;
}

function formatDurationSec(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}分${rem < 10 ? '0' : ''}${rem}秒` : `${rem}秒`;
}

export const HeroAltarModal: React.FC<HeroAltarModalProps> = ({
  village,
  nowMs,
  initialHero = 'barbarian_king',
  onClose,
  onHealKingWithGems,
  onToggleKingSleep,
  onHealQueenWithGems,
  onToggleQueenSleep,
  onUpgradeAltar,
  onFinishUpgradeWithGems,
}) => {
  const kingStatus = getHeroKingVillageStatus(village, nowMs);
  const queenStatus = getHeroQueenVillageStatus(village, nowMs);

  const [selectedHero, setSelectedHero] = useState<HeroType>(() => {
    if (initialHero === 'archer_queen' && queenStatus.hasAltar) return 'archer_queen';
    if (kingStatus.hasAltar) return 'barbarian_king';
    if (queenStatus.hasAltar) return 'archer_queen';
    return initialHero;
  });

  const activeHero: HeroType =
    selectedHero === 'archer_queen' && queenStatus.hasAltar
      ? 'archer_queen'
      : kingStatus.hasAltar
        ? 'barbarian_king'
        : 'archer_queen';

  const isQueen = activeHero === 'archer_queen';
  const status = isQueen ? queenStatus : kingStatus;
  const altar = status.altarBuilding;

  if (!status.hasAltar || !altar) {
    return null;
  }

  const nextLvStats = getBuildingLevelStats(altar.type, altar.level + 1);
  const nextHeroStats = nextLvStats
    ? isQueen
      ? getHeroQueenStats(altar.level + 1)
      : getHeroKingStats(altar.level + 1)
    : null;

  const remUpgradeSec =
    status.isUpgrading && altar.upgradeEndsAt
      ? Math.max(0, Math.ceil((altar.upgradeEndsAt - nowMs) / 1000))
      : 0;
  const finishUpgradeGems = Math.max(1, Math.ceil(remUpgradeSec / 4));
  const wakeUpGems = Math.max(1, Math.min(15, Math.ceil(status.remainingRecoverySec / 30)));

  const thLocked = nextLvStats ? nextLvStats.thRequired > village.townHallLevel : false;
  const isDarkUpgrade = nextLvStats?.costType === 'dark_elixir';
  const canAffordUpgrade = nextLvStats
    ? isDarkUpgrade
      ? (village.darkElixir ?? 0) >= nextLvStats.cost
      : village.elixir >= nextLvStats.cost
    : false;

  const currentHpValue = Math.round((status.stats.hp * status.hpPercent) / 100);
  const onHeal = isQueen ? onHealQueenWithGems : onHealKingWithGems;
  const onToggleSleep = isQueen ? onToggleQueenSleep : onToggleKingSleep;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-label={isQueen ? '弓箭女皇祭坛' : '野蛮人之王祭坛'}
        data-testid="hero-altar-modal"
        className="w-full max-w-2xl rounded-2xl bg-[#2a1c11] border-4 border-[#8b5e34] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b-2 border-[#6e4723] ${
            isQueen
              ? 'bg-gradient-to-r from-[#1c120a] via-[#341446] to-[#1c120a]'
              : 'bg-gradient-to-r from-[#1c120a] via-[#34200e] to-[#1c120a]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center shadow-md shrink-0 ${
                isQueen
                  ? 'bg-gradient-to-b from-fuchsia-400 to-purple-800 border-purple-950'
                  : 'bg-gradient-to-b from-amber-400 to-amber-700 border-amber-950'
              }`}
            >
              <Crown className={`w-6 h-6 ${isQueen ? 'text-white' : 'text-amber-950'}`} />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-amber-100 flex items-center gap-2">
                {isQueen ? '弓箭女皇' : '野蛮人之王'}
                <span
                  className={`text-sm font-black tabular-nums ${
                    isQueen ? 'text-fuchsia-300' : 'text-amber-400'
                  }`}
                >
                  Lv.{status.level}
                </span>
              </h2>
              <p className="text-xs text-amber-200/75 mt-0.5">
                {status.isUpgrading
                  ? `祭坛升级至 Lv.${altar.upgradingToLevel} 中 · 剩余 ${formatDurationSec(remUpgradeSec)}`
                  : status.isRecovering
                    ? `战斗负伤休整中 · 剩余 ${formatDurationSec(status.remainingRecoverySec)}`
                    : status.isSleeping
                      ? '休眠待命模式 · 不参与村庄防守，随时可随军出战'
                      : isQueen
                        ? '远程女皇就绪 · 5 格强力弩箭射程与皇家披风潜行突袭'
                        : '王牌英雄就绪 · 守护村庄并在进攻时作为先锋出战'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="关闭英雄祭坛"
            onClick={onClose}
            className="clash-btn w-10 h-10 rounded-xl bg-red-700 border border-red-950 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hero Switcher Tabs when both altars exist */}
        {kingStatus.hasAltar && queenStatus.hasAltar && (
          <div className="px-6 pt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedHero('barbarian_king')}
              className={`clash-btn px-3.5 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
                !isQueen
                  ? 'bg-amber-500 border-amber-950 text-amber-950'
                  : 'bg-[#1c120a] border-[#5c3a1d] text-amber-200'
              }`}
            >
              野蛮人之王 Lv.{kingStatus.level}
            </button>
            <button
              type="button"
              onClick={() => setSelectedHero('archer_queen')}
              className={`clash-btn px-3.5 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
                isQueen
                  ? 'bg-fuchsia-500 border-fuchsia-950 text-fuchsia-950'
                  : 'bg-[#1c120a] border-[#5c3a1d] text-fuchsia-200'
              }`}
            >
              弓箭女皇 Lv.{queenStatus.level}
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Hero Showcase & Health Bar */}
          <div className="rounded-xl bg-[#1c120a] border-2 border-[#5c3a1d] p-4 flex flex-col sm:flex-row items-center gap-5">
            <div
              className={`relative w-24 h-24 rounded-2xl border-2 p-2 flex items-center justify-center shrink-0 shadow-inner ${
                isQueen
                  ? 'bg-gradient-to-b from-purple-700/80 to-[#1f0a2b] border-fuchsia-400/80'
                  : 'bg-gradient-to-b from-amber-700/80 to-[#241509] border-amber-500/80'
              }`}
            >
              <img
                src={isQueen ? HERO_QUEEN_SVG : HERO_KING_SVG}
                alt={isQueen ? '弓箭女皇' : '野蛮人之王'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain select-none"
              />
            </div>

            <div className="flex-1 w-full space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-extrabold text-amber-100">
                  <Heart className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>英雄生命状态</span>
                </div>
                <span className="text-sm font-black tabular-nums text-amber-200">
                  {currentHpValue} / {status.stats.hp} ({status.hpPercent}%)
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-[#0f0905] border border-[#5c3a1d] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    status.isRecovering
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                      : isQueen
                        ? 'bg-gradient-to-r from-fuchsia-500 to-purple-400'
                        : 'bg-gradient-to-r from-emerald-500 to-lime-400'
                  }`}
                  style={{ width: `${Math.max(4, status.hpPercent)}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200/80">
                <span>
                  {status.isRecovering
                    ? `正在恢复体力 · 预计 ${formatDurationSec(status.remainingRecoverySec)} 后满血`
                    : status.isUpgrading
                      ? '祭坛改造施工中，完工后即可出战'
                      : '占用部队空间：0 · 不消耗人口'}
                </span>

                {status.isRecovering && (
                  <button
                    type="button"
                    data-testid="hero-wake-gems-btn"
                    onClick={onHeal}
                    className="clash-btn px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-950 text-emerald-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer tabular-nums"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>立即唤醒</span>
                    <GemIcon className="w-3.5 h-3.5" />
                    <span>{wakeUpGems}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Core Attributes Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
            <div className="rounded-xl bg-[#3a2717] border border-[#6e4723] p-3">
              <div className="text-[11px] font-bold text-amber-300/80 flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 text-rose-400" />
                <span>最大生命</span>
              </div>
              <div className="text-base font-extrabold text-amber-50 mt-1">
                {status.stats.hp.toLocaleString()}
                {nextHeroStats && (
                  <span className="text-xs font-bold text-emerald-400 ml-1.5">
                    +{nextHeroStats.hp - status.stats.hp}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#3a2717] border border-[#6e4723] p-3">
              <div className="text-[11px] font-bold text-amber-300/80 flex items-center gap-1">
                <Swords className="w-3.5 h-3.5 text-amber-400" />
                <span>每秒伤害</span>
              </div>
              <div className="text-base font-extrabold text-amber-50 mt-1">
                {status.stats.dps}
                {nextHeroStats && (
                  <span className="text-xs font-bold text-emerald-400 ml-1.5">
                    +{nextHeroStats.dps - status.stats.dps}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#3a2717] border border-[#6e4723] p-3">
              <div className="text-[11px] font-bold text-amber-300/80 flex items-center gap-1">
                {isQueen ? (
                  <Crosshair className="w-3.5 h-3.5 text-fuchsia-400" />
                ) : (
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                )}
                <span>{isQueen ? '单发弩箭' : '单次挥砍'}</span>
              </div>
              <div className="text-base font-extrabold text-amber-50 mt-1">
                {status.stats.damagePerHit}
                <span className="text-[11px] font-semibold text-amber-300/75 ml-1">
                  / {status.stats.attackSpeed}s
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#3a2717] border border-[#6e4723] p-3">
              <div className="text-[11px] font-bold text-amber-300/80 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-sky-400" />
                <span>{isQueen ? '射程 / 移速' : '移动速度'}</span>
              </div>
              <div className="text-base font-extrabold text-amber-50 mt-1">
                {isQueen
                  ? `${queenStatus.stats.range} 格 · ${status.stats.moveSpeed}`
                  : `${status.stats.moveSpeed} 格/秒`}
              </div>
            </div>
          </div>

          {/* Signature Hero Ability */}
          <div
            className={`rounded-xl border-2 p-4 flex items-start gap-4 ${
              isQueen
                ? 'bg-gradient-to-br from-[#2d1240] to-[#1a0b24] border-fuchsia-500/70'
                : 'bg-gradient-to-br from-[#3a2410] to-[#24160a] border-amber-500/70'
            }`}
          >
            <div
              className={`w-16 h-16 rounded-xl bg-[#1c120a] border-2 p-1.5 flex items-center justify-center shrink-0 ${
                isQueen ? 'border-fuchsia-400/80' : 'border-amber-400/80'
              }`}
            >
              <img
                src={isQueen ? HERO_QUEEN_ABILITY_SVG : HERO_ABILITY_SVG}
                alt={isQueen ? '皇家披风' : '铁拳出击'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain select-none"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className={`text-base font-extrabold ${
                    isQueen ? 'text-fuchsia-300' : 'text-yellow-300'
                  }`}
                >
                  {isQueen ? '专属技能：皇家披风' : '专属技能：铁拳出击'}
                </h3>
                <span className="text-xs font-extrabold text-amber-300 tabular-nums">
                  技能等级 {status.stats.abilityLevel} · 每5级英雄强化
                </span>
              </div>
              <p className="text-xs text-amber-100/85 mt-1 leading-relaxed">
                {isQueen
                  ? '在战斗中点击女皇卡牌（或按快捷键 J）立即触发：瞬间进入潜行隐身（免疫防御锁定）、恢复大量生命、暴增攻击伤害并召唤弓箭手协同齐射！'
                  : '在战斗中点击英雄卡牌（或按快捷键 H）立即触发：瞬间回复生命并进入狂暴状态，同时召唤精锐野蛮人近卫协同冲锋。'}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-amber-200 tabular-nums">
                <span>回复生命 +{status.stats.abilityHealHp}</span>
                <span aria-hidden="true" className="text-amber-500/60">·</span>
                <span>伤害倍率 ×{status.stats.abilityDamageBoost.toFixed(1)}</span>
                <span aria-hidden="true" className="text-amber-500/60">·</span>
                {isQueen ? (
                  <>
                    <span>隐身持续 {queenStatus.stats.abilityCloakDurationSec}s</span>
                    <span aria-hidden="true" className="text-amber-500/60">·</span>
                    <span>召唤弓手 ×{status.stats.abilitySummonCount}</span>
                  </>
                ) : (
                  <>
                    <span>移速倍率 ×{kingStatus.stats.abilitySpeedBoost.toFixed(2)}</span>
                    <span aria-hidden="true" className="text-amber-500/60">·</span>
                    <span>召唤近卫 ×{status.stats.abilitySummonCount}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="px-6 py-4 bg-[#1c120a] border-t-2 border-[#6e4723] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            data-testid="hero-sleep-toggle-btn"
            onClick={onToggleSleep}
            className={`clash-btn px-4 py-2.5 rounded-xl border-2 text-xs font-extrabold flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              status.isSleeping
                ? 'bg-slate-700 border-slate-900 text-sky-100'
                : 'bg-indigo-700 border-indigo-950 text-white'
            }`}
          >
            {status.isSleeping ? (
              <>
                <Moon className="w-4 h-4 text-sky-300" />
                <span>当前：休眠模式（点击切换守护）</span>
              </>
            ) : (
              <>
                <Shield className="w-4 h-4 text-amber-300" />
                <span>当前：守护村庄（点击切换休眠）</span>
              </>
            )}
          </button>

          {status.isUpgrading ? (
            <button
              type="button"
              onClick={() => onFinishUpgradeWithGems(altar.id)}
              className="clash-btn px-5 py-2.5 rounded-xl bg-emerald-500 border-2 border-emerald-950 text-emerald-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer tabular-nums whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>立即完成升级</span>
              <GemIcon className="w-4 h-4" />
              <span>{finishUpgradeGems}</span>
            </button>
          ) : nextLvStats ? (
            <button
              type="button"
              data-testid="hero-upgrade-btn"
              disabled={thLocked || !canAffordUpgrade}
              onClick={() => onUpgradeAltar(altar.id)}
              className={`clash-btn px-5 py-2.5 rounded-xl border-2 text-xs font-extrabold flex items-center gap-2 tabular-nums whitespace-nowrap ${
                thLocked || !canAffordUpgrade
                  ? 'bg-[#26190f] border-[#422a15] text-amber-500/50 cursor-not-allowed'
                  : 'bg-amber-500 border-amber-950 text-amber-950 cursor-pointer'
              }`}
            >
              <ArrowUpCircle className="w-4 h-4" />
              <span>
                {thLocked
                  ? `需大本营 ${nextLvStats.thRequired} 级`
                  : `升级至 Lv.${altar.level + 1}`}
              </span>
              {isDarkUpgrade ? (
                <DarkElixirIcon className="w-4 h-4" />
              ) : (
                <ElixirIcon className="w-4 h-4" />
              )}
              <span>{nextLvStats.cost.toLocaleString()}</span>
              <span className="opacity-75">({nextLvStats.buildTimeSec}s)</span>
            </button>
          ) : (
            <div className="text-xs font-extrabold text-amber-300 px-3 py-2">
              已升至当前版本最高英雄等级
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
