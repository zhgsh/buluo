import React from 'react';
import { Check, Compass, Flame, HeartPulse, Shield, Sparkles, X, Zap } from 'lucide-react';
import type { VillageState, WarRelicId } from '../game/types';
import {
  getEquippedRelic,
  getRelicLevel,
  getRelicNextCost,
  WAR_RELIC_CATALOG,
  WAR_RELIC_ORDER,
} from '../game/warRelicsAndTrials';

interface WarRelicsModalProps {
  village: VillageState;
  onClose: () => void;
  onUnlockOrUpgrade: (relicId: WarRelicId) => void;
  onEquip: (relicId: WarRelicId) => void;
}

function RelicIcon({ id, className }: { id: WarRelicId; className?: string }) {
  switch (id) {
    case 'vanguard_horn':
      return <Flame className={className} />;
    case 'titan_aegis':
      return <Shield className={className} />;
    case 'storm_core':
      return <Zap className={className} />;
    case 'healing_totem':
      return <HeartPulse className={className} />;
    case 'plunder_compass':
      return <Compass className={className} />;
  }
}

export const WarRelicsModal: React.FC<WarRelicsModalProps> = ({
  village,
  onClose,
  onUnlockOrUpgrade,
  onEquip,
}) => {
  const shards = village.relicShards ?? 15;
  const equipped = getEquippedRelic(village);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
      <div
        role="dialog"
        aria-label="战魂圣物工坊"
        data-testid="war-relics-modal"
        className="w-full max-w-3xl rounded-2xl bg-[#2a1c11] border-4 border-[#8b5e34] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#1c120a] border-b-2 border-[#6e4723] shrink-0">
          <div>
            <h2 className="text-xl font-extrabold text-amber-100">战魂圣物工坊</h2>
            <p className="text-xs text-amber-300/85 mt-0.5 tabular-nums">
              当前装备：{equipped.def.name} Lv.{equipped.level} · 荣耀圣徽余额：
              <span className="text-amber-200 font-extrabold ml-1">{shards}</span>
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭战魂圣物"
            onClick={onClose}
            className="clash-btn w-10 h-10 rounded-xl bg-red-700 border border-red-950 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-3 overflow-y-auto">
          <div className="rounded-xl bg-[#1a1109] border border-[#5c3a1d] px-4 py-2.5 text-xs text-amber-200/85 flex flex-wrap items-center justify-between gap-2">
            <span>
              每次进攻、夜袭或天启试炼胜利均可获得「荣耀圣徽」，用于解锁或强化圣物（每场出战同时生效 1 件）。
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {WAR_RELIC_ORDER.map((id) => {
              const def = WAR_RELIC_CATALOG[id];
              const lv = getRelicLevel(village, id);
              const isUnlocked = lv > 0;
              const isEquipped = equipped.id === id;
              const nextCost = getRelicNextCost(village, id);
              const canAfford = nextCost !== null && shards >= nextCost;
              const activeDesc =
                def.levelDescriptions[Math.max(0, Math.min(2, (lv > 0 ? lv : 1) - 1))];
              const nextDesc =
                lv > 0 && lv < def.maxLevel
                  ? def.levelDescriptions[lv]
                  : null;

              return (
                <div
                  key={id}
                  data-testid={`relic-card-${id}`}
                  className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isEquipped
                      ? 'bg-[#3d2917] border-amber-400'
                      : isUnlocked
                        ? 'bg-[#332112] border-[#6e4723]'
                        : 'bg-[#21150c] border-[#4b3019]'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className="w-12 h-12 rounded-xl border-2 flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'rgba(20, 12, 6, 0.85)',
                        borderColor: isUnlocked ? def.accentColor : '#5c3a1d',
                        color: isUnlocked ? def.accentColor : '#8c6b48',
                      }}
                    >
                      <RelicIcon id={id} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-amber-100">
                        <span>{def.name}</span>
                        <span className="text-xs font-bold text-amber-300/85 tabular-nums">
                          {isUnlocked ? `Lv.${lv}/${def.maxLevel}` : '未解锁'}
                        </span>
                        <span className="text-xs font-normal text-amber-200/75">
                          · {def.tagline}
                        </span>
                        {isEquipped && (
                          <span className="text-xs font-extrabold text-emerald-300">
                            · 已装备生效
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-amber-100/90 leading-relaxed">{activeDesc}</p>
                      {nextDesc && (
                        <p className="text-[11px] text-amber-300/75 leading-relaxed">
                          下一级 Lv.{lv + 1}：{nextDesc}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isUnlocked && !isEquipped && (
                      <button
                        type="button"
                        data-testid={`relic-equip-${id}`}
                        onClick={() => onEquip(id)}
                        className="clash-btn h-10 px-4 rounded-xl bg-[#1c120a] hover:bg-[#2c1c0f] border-2 border-amber-400/80 text-amber-200 text-xs font-extrabold whitespace-nowrap cursor-pointer"
                      >
                        装备出战
                      </button>
                    )}
                    {isEquipped && (
                      <span className="h-10 px-3 rounded-xl bg-emerald-950/70 border border-emerald-500/60 text-emerald-300 text-xs font-extrabold flex items-center gap-1 whitespace-nowrap">
                        <Check className="w-4 h-4" />
                        出战中
                      </span>
                    )}
                    {nextCost !== null ? (
                      <button
                        type="button"
                        data-testid={`relic-upgrade-${id}`}
                        disabled={!canAfford}
                        onClick={() => onUnlockOrUpgrade(id)}
                        className={`clash-btn h-10 px-4 rounded-xl border-2 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap tabular-nums ${
                          canAfford
                            ? 'bg-gradient-to-b from-amber-400 to-amber-600 border-amber-950 text-amber-950 cursor-pointer'
                            : 'bg-[#1a1008] border-[#422a15] text-amber-500/45 cursor-not-allowed'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isUnlocked ? '强化' : '解锁'} · {nextCost} 圣徽</span>
                      </button>
                    ) : (
                      <span className="h-10 px-3 rounded-xl bg-[#1c120a] border border-[#5c3a1d] text-amber-300/80 text-xs font-extrabold flex items-center whitespace-nowrap">
                        已满级
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
