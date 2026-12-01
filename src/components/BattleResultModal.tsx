import React, { useEffect, useRef, useState } from 'react';
import { Film } from 'lucide-react';
import { TROOP_CATALOG } from '../game/catalog';
import { DarkElixirIcon, ElixirIcon, GoldIcon, StarIcon } from '../game/svgIcons';
import type { BattleResult, TroopType } from '../game/types';

interface BattleResultModalProps {
  result: BattleResult;
  onReturnHome: () => void;
  onWatchReplay?: () => void;
  nextExpeditionNodeName?: string;
  onContinueNextExpedition?: () => void;
}

export const BattleResultModal: React.FC<BattleResultModalProps> = ({
  result,
  onReturnHome,
  onWatchReplay,
  nextExpeditionNodeName,
  onContinueNextExpedition,
}) => {
  const canAutoNextExpedition = Boolean(
    result.isExpedition &&
      result.victory &&
      nextExpeditionNodeName &&
      onContinueNextExpedition
  );
  const [countdownMs, setCountdownMs] = useState<number>(1500);
  const actionTakenRef = useRef(false);
  const continueRef = useRef(onContinueNextExpedition);
  continueRef.current = onContinueNextExpedition;

  useEffect(() => {
    if (!canAutoNextExpedition) return;
    actionTakenRef.current = false;
    setCountdownMs(1500);
    const interval = window.setInterval(() => {
      setCountdownMs((prev) => Math.max(0, prev - 100));
    }, 100);
    const timer = window.setTimeout(() => {
      if (!actionTakenRef.current && continueRef.current) {
        actionTakenRef.current = true;
        continueRef.current();
      }
    }, 1500);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timer);
    };
  }, [canAutoNextExpedition, nextExpeditionNodeName]);

  const handleImmediateNextExpedition = () => {
    if (!continueRef.current || actionTakenRef.current) return;
    actionTakenRef.current = true;
    continueRef.current();
  };

  const handleSafeReturnHome = () => {
    actionTakenRef.current = true;
    onReturnHome();
  };
  const deployedEntries = Object.entries(result.troopsDeployed).filter(
    ([, count]) => (count ?? 0) > 0
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-label={result.victory ? '战斗胜利' : '战斗结束'}
        className="w-full max-w-md rounded-2xl bg-[#2a1c11] border-4 border-amber-500 shadow-2xl overflow-hidden text-center"
      >
        <div
          className={`px-6 py-5 border-b-2 ${
            result.crDraw
              ? 'bg-gradient-to-b from-slate-600 to-slate-800 border-slate-950'
              : result.victory
                ? 'bg-gradient-to-b from-amber-500 to-amber-700 border-amber-950'
                : 'bg-gradient-to-b from-red-700 to-red-900 border-red-950'
          }`}
        >
          <div className="flex items-center justify-center gap-2 mb-2">
            {[1, 2, 3].map((s) => (
              <StarIcon
                key={s}
                filled={result.stars >= s}
                className={s === 2 ? 'w-11 h-11 -mt-2' : 'w-9 h-9'}
              />
            ))}
          </div>
          <h2 className="text-2xl font-extrabold text-white text-stroke-dark">
            {result.isTroopBattleMode
              ? result.crDraw
                ? '势均力敌 · 平局！'
                : result.victory
                  ? '皇室凯旋 · 对决胜利！'
                  : '惜败退守'
              : result.victory
                ? '大获全胜！'
                : '进攻失利'}
          </h2>
          <p className="text-xs font-bold text-amber-100 mt-1 tabular-nums">
            {result.targetName} · 用时 {result.durationSec}s
          </p>
          {result.isFriendlyChallenge && (
            <div className="inline-block mt-2 px-2.5 py-0.5 rounded-md bg-emerald-950/75 border border-emerald-300/60 text-[11px] font-extrabold text-emerald-200">
              友谊战阵型自测 · 兵力/法术/英雄零损耗
            </div>
          )}
          {result.isTrial && (
            <div className="inline-block mt-2 px-2.5 py-0.5 rounded-md bg-purple-950/80 border border-purple-300/60 text-[11px] font-extrabold text-purple-200">
              天启试炼 · 兵力/法术/英雄零损耗
            </div>
          )}
          {result.isClanWar && (
            <div className="inline-block mt-2 px-2.5 py-0.5 rounded-md bg-red-950/80 border border-amber-300/60 text-[11px] font-extrabold text-amber-200">
              部落对战 · 战星已计入 #{result.clanWarTargetRank ?? 1} 号敌方据点
            </div>
          )}
          {result.isExpedition && (
            <div className="inline-block mt-2 px-2.5 py-0.5 rounded-md bg-indigo-950/85 border border-indigo-300/60 text-[11px] font-extrabold text-indigo-200">
              肉鸽地牢远征 · 战损与生还兵力跨层继承
            </div>
          )}
          {result.isOnlinePvp && (
            <div
              data-testid="battle-result-online-pvp-badge"
              className="inline-block mt-2 px-2.5 py-0.5 rounded-md bg-sky-950/85 border border-sky-300/60 text-[11px] font-extrabold text-sky-200"
            >
              联网真人对战 · 战绩与奖杯已同步至云端竞技榜
            </div>
          )}
        </div>

        <div className="p-6 space-y-4">
          {/* Core Metrics */}
          {result.isTroopBattleMode ? (
            <div className="grid grid-cols-2 gap-3 tabular-nums" data-testid="cr-result-metrics">
              <div className="rounded-xl bg-[#1c120a] border border-[#5c3a1d] p-3">
                <div className="text-[11px] text-amber-300/80">皇冠比分</div>
                <div className="text-base font-black mt-0.5 flex items-center justify-center gap-1.5">
                  <span className="text-sky-300">蓝方 👑 {result.crPlayerCrowns ?? 0}</span>
                  <span className="text-amber-300/60">:</span>
                  <span className="text-rose-300">{result.crEnemyCrowns ?? 0} 👑 红方</span>
                </div>
              </div>
              <div className="rounded-xl bg-[#1c120a] border border-[#5c3a1d] p-3">
                <div className="text-[11px] text-amber-300/80">红方建筑摧毁率</div>
                <div className="text-lg font-extrabold text-amber-100 mt-0.5">
                  {result.destructionPercent}%
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div className="rounded-xl bg-[#1c120a] border border-[#5c3a1d] p-3">
                <div className="text-[11px] text-amber-300/80">摧毁度</div>
                <div className="text-lg font-extrabold text-amber-100 mt-0.5">
                  {result.destructionPercent}%
                </div>
              </div>
              <div className="rounded-xl bg-[#1c120a] border border-[#5c3a1d] p-3">
                <div className="text-[11px] text-amber-300/80">大本营</div>
                <div
                  className={`text-sm font-extrabold mt-1 ${
                    result.destructionPercent >= 100 || result.townHallDestroyed
                      ? 'text-emerald-400'
                      : 'text-amber-400/70'
                  }`}
                >
                  {result.townHallDestroyed ? '已摧毁' : '未摧毁'}
                </div>
              </div>
            </div>
          )}

          {/* Loot Earned */}
          {result.isFriendlyChallenge ? (
            <div className="rounded-xl bg-[#1c2b22] border border-emerald-600/60 p-3 text-xs font-bold text-emerald-200">
              本次为本村友谊战防守测试，未消耗圣水/黑油兵力，可随时调整陷阱与特斯拉位置再战！
            </div>
          ) : (
            <div className="space-y-2.5">
              {(!result.isTroopBattleMode ||
                result.lootGold > 0 ||
                result.lootElixir > 0 ||
                (result.rewardRelicShards ?? 0) > 0) && (
                <div className="rounded-xl bg-[#3a2717] border-2 border-[#6e4723] p-3.5 flex items-center justify-around tabular-nums">
                  <div className="flex items-center gap-2">
                    <GoldIcon className="w-6 h-6" />
                    <div className="text-left">
                      <div className="text-[10px] text-amber-300/80">
                        {result.isTroopBattleMode ? '胜场金币' : '掠夺金币'}
                      </div>
                      <div className="text-base font-extrabold text-amber-200">
                        +{result.lootGold}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ElixirIcon className="w-6 h-6" />
                    <div className="text-left">
                      <div className="text-[10px] text-fuchsia-300/80">
                        {result.isTroopBattleMode ? '胜场圣水' : '掠夺圣水'}
                      </div>
                      <div className="text-base font-extrabold text-fuchsia-200">
                        +{result.lootElixir}
                      </div>
                    </div>
                  </div>
                  {(result.lootDarkElixir ?? 0) > 0 && (
                    <div className="flex items-center gap-2">
                      <DarkElixirIcon className="w-6 h-6" />
                      <div className="text-left">
                        <div className="text-[10px] text-purple-300/80">暗黑重油</div>
                        <div className="text-base font-extrabold text-purple-200">
                          +{result.lootDarkElixir}
                        </div>
                      </div>
                    </div>
                  )}
                  {(result.rewardRelicShards ?? 0) > 0 && (
                    <div className="text-left">
                      <div className="text-[10px] text-amber-300/80">荣耀圣徽</div>
                      <div className="text-base font-extrabold text-amber-300">
                        +{result.rewardRelicShards}
                      </div>
                    </div>
                  )}
                  {(result.rewardDust ?? 0) > 0 && (
                    <div className="text-left">
                      <div className="text-[10px] text-indigo-300/85">遗迹星尘</div>
                      <div className="text-base font-extrabold text-indigo-300">
                        +{result.rewardDust}
                      </div>
                    </div>
                  )}
                  {(result.rewardEquipmentShards ?? 0) > 0 && (
                    <div data-testid="battle-result-equipment-shards" className="text-left">
                      <div className="text-[10px] text-rose-300/90">特殊神装碎片</div>
                      <div className="text-base font-extrabold text-rose-300">
                        +{result.rewardEquipmentShards}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {result.isTroopBattleMode && (
                <div className="rounded-xl bg-[#2e1d10] border border-amber-600/70 p-2.5 text-xs font-bold text-amber-200">
                  ⚔️ 皇室双桥对战采用独立 8 卡圣水牌组，未损耗主村庄常备兵力与法术！
                </div>
              )}
            </div>
          )}

          {/* Troops & Hero Deployed Summary */}
          {(deployedEntries.length > 0 || result.heroKingDeployed || result.heroQueenDeployed) && (
            <div className="space-y-1 text-xs text-amber-200/80">
              {result.heroKingDeployed && (
                <div className="font-bold text-amber-300 tabular-nums">
                  野蛮人之王出战 ·{' '}
                  {result.isFriendlyChallenge ||
                  result.isTrial ||
                  (result.heroKingRemainingHpPercent ?? 0) >= 100
                    ? '满血凯旋（无需休整）'
                    : `剩余生命 ${result.heroKingRemainingHpPercent ?? 0}%（返村后自动休整）`}
                </div>
              )}
              {result.heroQueenDeployed && (
                <div className="font-bold text-purple-300 tabular-nums">
                  弓箭女皇出战 ·{' '}
                  {result.isFriendlyChallenge ||
                  result.isTrial ||
                  (result.heroQueenRemainingHpPercent ?? 0) >= 100
                    ? '满血凯旋（无需休整）'
                    : `剩余生命 ${result.heroQueenRemainingHpPercent ?? 0}%（返村后自动休整）`}
                </div>
              )}
              {deployedEntries.length > 0 && (
                <div>
                  出战部队：
                  {deployedEntries
                    .map(([k, v]) => `${TROOP_CATALOG[k as TroopType].name} ×${v}`)
                    .join(' · ')}
                </div>
              )}
            </div>
          )}

          {canAutoNextExpedition && (
            <div
              data-testid="expedition-auto-next-banner"
              className="rounded-xl bg-emerald-950/70 border border-emerald-500/60 px-3.5 py-2.5 text-xs font-bold text-emerald-200 tabular-nums"
            >
              已击破当前防线！{(countdownMs / 1000).toFixed(1)}s 后自动跳转下一挑战：{nextExpeditionNodeName}
            </div>
          )}

          <div className="flex items-center gap-2.5">
            {onWatchReplay && (
              <button
                type="button"
                onClick={() => {
                  actionTakenRef.current = true;
                  onWatchReplay();
                }}
                className="clash-btn flex-1 py-3 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 border-2 border-amber-950 shadow-[0_4px_0_#451a03] text-amber-950 font-extrabold text-sm flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Film className="w-4 h-4" />
                观看回放
              </button>
            )}
            {canAutoNextExpedition ? (
              <>
                <button
                  type="button"
                  data-testid="expedition-return-overview-btn"
                  onClick={handleSafeReturnHome}
                  className="px-4 py-3 rounded-xl bg-[#1c120a] hover:bg-[#2a1b0e] border border-[#6e4723] text-amber-200 font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer"
                >
                  返回总览
                </button>
                <button
                  type="button"
                  data-testid="expedition-auto-next-btn"
                  data-start="true"
                  onClick={handleImmediateNextExpedition}
                  className="clash-btn flex-1 py-3 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-emerald-950 shadow-[0_4px_0_#064e3b] text-emerald-950 font-extrabold text-base whitespace-nowrap cursor-pointer"
                >
                  立即挑战下一层
                </button>
              </>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={handleSafeReturnHome}
                className="clash-btn flex-1 py-3 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-emerald-950 shadow-[0_4px_0_#064e3b] text-emerald-950 font-extrabold text-base whitespace-nowrap cursor-pointer"
              >
                {result.isExpedition ? '返回远征总览' : '返回村庄'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
