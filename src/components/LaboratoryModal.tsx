import React, { useState } from 'react';
import { ArrowUpCircle, FlaskConical, Sparkles, Swords, X } from 'lucide-react';
import { SPELL_CATALOG, SPELL_ORDER, TROOP_CATALOG, TROOP_ORDER } from '../game/catalog';
import { DarkElixirIcon, ElixirIcon, SpellBadgeIcon } from '../game/svgIcons';
import type { SpellType, TroopType, VillageState } from '../game/types';
import {
  getResourceCaps,
  getRecommendedTroopUpgrade,
  getSpellUpgradeInfo,
  getTroopUpgradeInfo,
} from '../game/villageLogic';
import { TroopSpriteThumb } from './TroopSpriteThumb';
import { sound } from '../game/sound';

interface LaboratoryModalProps {
  village: VillageState;
  onClose: () => void;
  onUpgradeTroop: (type: TroopType) => void;
  onUpgradeSpell: (type: SpellType) => void;
}

export const LaboratoryModal: React.FC<LaboratoryModalProps> = ({
  village,
  onClose,
  onUpgradeTroop,
  onUpgradeSpell,
}) => {
  const [tab, setTab] = useState<'troops' | 'spells'>('troops');
  const [upgradeFx, setUpgradeFx] = useState<{
    troopType: TroopType;
    name: string;
    newLevel: number;
    hpGain: number;
    dpsGain: number;
  } | null>(null);
  const [activeSweepType, setActiveSweepType] = useState<TroopType | null>(null);
  const caps = getResourceCaps(village);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-label="科研实验室"
        data-testid="laboratory-modal"
        className="w-full max-w-3xl rounded-2xl bg-[#2a1c11] border-4 border-[#8b5e34] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 bg-gradient-to-r from-[#1c120a] via-[#13293d] to-[#1c120a] border-b-2 border-[#6e4723] gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-sky-400 to-blue-700 border-2 border-sky-950 flex items-center justify-center shadow-md shrink-0">
              <FlaskConical className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-amber-100 flex items-center gap-2">
                科研实验室
                <span className="text-xs px-2 py-0.5 rounded-md bg-sky-950/90 border border-sky-500/60 text-sky-200 font-bold tabular-nums">
                  {caps.hasLaboratory ? `Lv.${caps.laboratoryLevel}` : '未建造'}
                </span>
              </h2>
              <div className="flex items-center gap-3 text-xs text-amber-200/80 mt-0.5 tabular-nums">
                <span className="flex items-center gap-1 text-fuchsia-300 font-bold">
                  <ElixirIcon className="w-3.5 h-3.5" />
                  {Math.round(village.elixir).toLocaleString()}
                </span>
                <span>·</span>
                <span className="flex items-center gap-1 text-purple-300 font-bold">
                  <DarkElixirIcon className="w-3.5 h-3.5" />
                  {Math.round(village.darkElixir ?? 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <div className="flex items-center p-1 rounded-xl bg-[#140b05] border border-[#5c3a1d]">
              <button
                type="button"
                data-testid="lab-tab-troops"
                onClick={() => setTab('troops')}
                className={`clash-btn px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  tab === 'troops'
                    ? 'bg-sky-500 text-sky-950 border border-sky-200'
                    : 'text-amber-200/80 hover:text-white'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                <span>兵种研究 ({TROOP_ORDER.length})</span>
              </button>
              <button
                type="button"
                data-testid="lab-tab-spells"
                onClick={() => setTab('spells')}
                className={`clash-btn px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  tab === 'spells'
                    ? 'bg-fuchsia-500 text-fuchsia-950 border border-fuchsia-200'
                    : 'text-amber-200/80 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>法术研究 ({SPELL_ORDER.length})</span>
              </button>
            </div>

            <button
              type="button"
              aria-label="关闭实验室"
              onClick={onClose}
              className="clash-btn w-9 h-9 rounded-xl bg-red-700 border border-red-950 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {!caps.hasLaboratory && (
            <div className="rounded-xl bg-sky-950/50 border-2 border-sky-500/70 px-4 py-3 text-xs font-bold text-sky-100">
              提示：请先在「商店 → 军事建筑」建造科研实验室，即可开启全部法术与进阶科技研发！
            </div>
          )}

          {/* Upgrade Visual Effect Showcase Container */}
          {upgradeFx && (
            <div
              data-testid="lab-upgrade-fx-container"
              aria-live="polite"
              className="lab-upgrade-fx-burst rounded-2xl bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 border-2 border-amber-200 p-4 shadow-xl flex items-center justify-between text-amber-950 tabular-nums"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-950/20 border border-amber-950/40 flex items-center justify-center shrink-0">
                  <Sparkles className="w-6 h-6 text-amber-950 animate-bounce" />
                </div>
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-amber-900">
                    实验室科技突破成功
                  </div>
                  <div className="text-base font-extrabold">
                    {upgradeFx.name} 成功升级至 Lv.{upgradeFx.newLevel}
                  </div>
                  <div className="text-xs font-bold text-amber-950/80 mt-0.5">
                    战斗力大幅跃升：生命 +{upgradeFx.hpGain} · 秒伤 +{upgradeFx.dpsGain}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'troops' ? (
            <div className="space-y-4">
              {/* Recommended Research Spotlight Banner */}
              {(() => {
                const recommendedType = getRecommendedTroopUpgrade(village);
                if (!recommendedType) return null;
                const recDef = TROOP_CATALOG[recommendedType];
                const recInfo = getTroopUpgradeInfo(village, recommendedType);
                return (
                  <div
                    data-testid="lab-recommended-banner"
                    className="rounded-2xl bg-gradient-to-r from-sky-950 via-blue-900 to-indigo-950 border-2 border-sky-400 p-4 shadow-xl flex items-center justify-between text-white tabular-nums"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-sky-500/25 border border-sky-400/60 flex items-center justify-center shrink-0">
                        <Sparkles className="w-6 h-6 text-sky-300 animate-pulse" />
                      </div>
                      <div>
                        <div className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                          实验室 · 智能推荐研究
                        </div>
                        <div className="text-base font-extrabold text-amber-100">
                          推荐升级：{recDef.name}（Lv.{recInfo.currentLevel} → Lv.{recInfo.nextLevel}）
                        </div>
                        <div className="text-xs font-bold text-sky-200/80 mt-0.5">
                          契合当前 TH{village.townHallLevel} 大本营科技树与出战兵种使用频率，收益最高！
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {TROOP_ORDER.map((tType) => {
                const def = TROOP_CATALOG[tType];
                const info = getTroopUpgradeInfo(village, tType);
                const isDark = info.costType === 'dark_elixir';
                const isSweeping = activeSweepType === tType;
                const isRecommended = getRecommendedTroopUpgrade(village) === tType;

                return (
                  <div
                    key={tType}
                    data-testid={`lab-troop-${tType}`}
                    className={`relative overflow-hidden rounded-xl bg-[#3a2717] p-4 flex flex-col justify-between gap-3 border-2 ${
                      isRecommended
                        ? 'border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.45)] ring-2 ring-sky-400/50'
                        : 'border-[#6e4723]'
                    } ${isSweeping ? 'lab-card-sweep border-amber-400 shadow-lg' : ''}`}
                  >
                    {isRecommended && (
                      <div className="absolute top-0 right-0 bg-sky-500 text-sky-950 font-black text-[10px] px-2.5 py-0.5 rounded-bl-xl shadow-md uppercase tracking-wider">
                        ★ 推荐研究
                      </div>
                    )}
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[#1c120a] border border-[#6e4723] p-1 flex items-center justify-center shrink-0">
                        <TroopSpriteThumb
                          type={tType}
                          alt={def.name}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-extrabold text-amber-100">
                            {def.name}
                          </h3>
                          <span className="text-xs font-black px-2 py-0.5 rounded bg-[#1c120a] border border-amber-500/60 text-amber-300 tabular-nums">
                            Lv.{info.currentLevel}
                            {info.nextLevel ? ` → Lv.${info.nextLevel}` : ' (满)'}
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-200/75 mt-0.5">{def.role}</p>

                        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] font-bold bg-[#1c120a]/80 rounded-lg p-2 border border-[#4a2e16] tabular-nums">
                          <div>
                            <span className="text-amber-300/75">生命：</span>
                            <span className="text-amber-100">{info.currentStats.hp}</span>
                            {info.nextStats && (
                              <span className="text-emerald-400 ml-1">
                                (+{info.nextStats.hp - info.currentStats.hp})
                              </span>
                            )}
                          </div>
                          <div>
                            <span className="text-amber-300/75">秒伤：</span>
                            <span className="text-amber-100">{info.currentStats.dps}</span>
                            {info.nextStats && (
                              <span className="text-emerald-400 ml-1">
                                (+{info.nextStats.dps - info.currentStats.dps})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#5c3a1d]">
                      <div className="text-[11px] font-bold text-amber-300/80">
                        {info.blockReason ?? '条件已满足 · 可立即升级'}
                      </div>
                      {info.isMaxLevel ? (
                        <span className="text-xs font-extrabold text-emerald-300 px-3 py-1">
                          已满级
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!info.canUpgrade}
                          onClick={() => {
                            if (info.canUpgrade && info.nextLevel && info.nextStats) {
                              sound.playUpgradeComplete();
                              setUpgradeFx({
                                troopType: tType,
                                name: def.name,
                                newLevel: info.nextLevel,
                                hpGain: info.nextStats.hp - info.currentStats.hp,
                                dpsGain: info.nextStats.dps - info.currentStats.dps,
                              });
                              setActiveSweepType(tType);
                              window.setTimeout(() => setActiveSweepType(null), 700);
                              window.setTimeout(() => setUpgradeFx(null), 2500);
                            }
                            onUpgradeTroop(tType);
                          }}
                          className={`clash-btn px-3 py-1.5 rounded-lg text-xs font-extrabold border flex items-center gap-1.5 tabular-nums whitespace-nowrap ${
                            info.canUpgrade
                              ? 'bg-amber-400 hover:bg-amber-300 border-amber-950 text-amber-950 cursor-pointer'
                              : 'bg-[#22170e] border-[#422a15] text-amber-500/45 cursor-not-allowed'
                          }`}
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          <span>研究</span>
                          {isDark ? (
                            <DarkElixirIcon className="w-3.5 h-3.5" />
                          ) : (
                            <ElixirIcon className="w-3.5 h-3.5" />
                          )}
                          <span>{info.elixirCost.toLocaleString()}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {SPELL_ORDER.map((sType) => {
                const def = SPELL_CATALOG[sType];
                const info = getSpellUpgradeInfo(village, sType);

                return (
                  <div
                    key={sType}
                    data-testid={`lab-spell-${sType}`}
                    className="rounded-xl bg-[#3a2717] border-2 border-[#6e4723] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <SpellBadgeIcon type={sType} className="w-12 h-12 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-extrabold text-amber-100">
                            {def.name}
                          </h3>
                          <span className="text-xs font-black px-2 py-0.5 rounded bg-[#1c120a] border border-fuchsia-500/60 text-fuchsia-300 tabular-nums">
                            Lv.{info.currentLevel}
                            {info.nextLevel ? ` → Lv.${info.nextLevel}` : ' (满)'}
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-200/75 mt-0.5">{def.role}</p>

                        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] font-bold bg-[#1c120a]/80 rounded-lg p-2 border border-[#4a2e16] tabular-nums">
                          {info.currentStats.instantDamage ? (
                            <div>
                              <span className="text-sky-300/80">雷击伤害：</span>
                              <span className="text-sky-200">
                                {info.currentStats.instantDamage}
                              </span>
                              {info.nextStats?.instantDamage && (
                                <span className="text-emerald-400 ml-1">
                                  (+
                                  {info.nextStats.instantDamage -
                                    info.currentStats.instantDamage}
                                  )
                                </span>
                              )}
                            </div>
                          ) : info.currentStats.healPerSec ? (
                            <div>
                              <span className="text-amber-300/80">每秒治疗：</span>
                              <span className="text-amber-200">
                                {info.currentStats.healPerSec}
                              </span>
                              {info.nextStats?.healPerSec && (
                                <span className="text-emerald-400 ml-1">
                                  (+
                                  {info.nextStats.healPerSec -
                                    info.currentStats.healPerSec}
                                  )
                                </span>
                              )}
                            </div>
                          ) : info.currentStats.damageBoost ? (
                            <div>
                              <span className="text-fuchsia-300/80">伤害增幅：</span>
                              <span className="text-fuchsia-200">
                                ×{info.currentStats.damageBoost.toFixed(2)}
                              </span>
                            </div>
                          ) : (
                            <div>
                              <span className="text-cyan-300/80">生效时长：</span>
                              <span className="text-cyan-200">
                                {info.currentStats.durationSec.toFixed(1)}s
                              </span>
                              {info.nextStats && (
                                <span className="text-emerald-400 ml-1">
                                  (+
                                  {(
                                    info.nextStats.durationSec -
                                    info.currentStats.durationSec
                                  ).toFixed(1)}
                                  s)
                                </span>
                              )}
                            </div>
                          )}
                          <div>
                            <span className="text-amber-300/75">半径：</span>
                            <span className="text-amber-100">{def.radius} 格</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#5c3a1d]">
                      <div className="text-[11px] font-bold text-amber-300/80">
                        {info.blockReason ?? '法术研习已就绪'}
                      </div>
                      {info.isMaxLevel ? (
                        <span className="text-xs font-extrabold text-emerald-300 px-3 py-1">
                          已满级
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!info.canUpgrade}
                          onClick={() => onUpgradeSpell(sType)}
                          className={`clash-btn px-3 py-1.5 rounded-lg text-xs font-extrabold border flex items-center gap-1.5 tabular-nums whitespace-nowrap ${
                            info.canUpgrade
                              ? 'bg-fuchsia-500 hover:bg-fuchsia-400 border-fuchsia-950 text-fuchsia-950 cursor-pointer'
                              : 'bg-[#22170e] border-[#422a15] text-amber-500/45 cursor-not-allowed'
                          }`}
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          <span>升级</span>
                          <ElixirIcon className="w-3.5 h-3.5" />
                          <span>{info.elixirCost.toLocaleString()}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
