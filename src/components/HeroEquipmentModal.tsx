import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Crown,
  Sparkles,
  Swords,
  Shield,
  X,
  Zap,
} from 'lucide-react';
import {
  canUnlockOrUpgradeEquipment,
  canUnlockOrUpgradeWithShards,
  getEquipmentDef,
  getEquipmentMechanicSummary,
  getHeroEquipmentListByHero,
  getHeroEquipmentPassives,
  getHeroEquipmentState,
} from '../game/heroEquipmentLogic';
import type { HeroEquipmentId, HeroType, VillageState } from '../game/types';

interface HeroEquipmentModalProps {
  village: VillageState;
  onClose: () => void;
  onUnlockOrUpgrade: (eqId: HeroEquipmentId) => void;
  onUnlockOrUpgradeWithShards?: (eqId: HeroEquipmentId) => void;
  onEquip: (heroType: HeroType, eqId: HeroEquipmentId) => void;
  onUnequip: (heroType: HeroType, slot: 'weapon' | 'armor') => void;
  onOpenExpeditionModal?: () => void;
}

export const HeroEquipmentModal: React.FC<HeroEquipmentModalProps> = ({
  village,
  onClose,
  onUnlockOrUpgrade,
  onUnlockOrUpgradeWithShards,
  onEquip,
  onUnequip,
  onOpenExpeditionModal,
}) => {
  const [activeTab, setActiveTab] = useState<HeroType>('barbarian_king');
  const [slotFilter, setSlotFilter] = useState<'all' | 'weapon' | 'armor'>('all');

  const dust = village.expeditionDust ?? 0;
  const equipmentShards = village.heroEquipmentShards ?? 0;
  const eqState = getHeroEquipmentState(village);
  const passives = getHeroEquipmentPassives(eqState, activeTab);

  const allHeroEquipment = getHeroEquipmentListByHero(activeTab);
  const filteredEquipment =
    slotFilter === 'all'
      ? allHeroEquipment
      : allHeroEquipment.filter((item) => item.slot === slotFilter);

  const equipped =
    activeTab === 'barbarian_king' ? eqState.equippedKing : eqState.equippedQueen;

  const equippedWeaponName = equipped?.weapon ? getEquipmentDef(equipped.weapon).name : '未装配';
  const equippedArmorName = equipped?.armor ? getEquipmentDef(equipped.armor).name : '未装配';

  return (
    <div
      data-testid="hero-equipment-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#1c1209] border border-[#8b5e34] shadow-[0_16px_48px_rgba(0,0,0,0.85)] text-amber-100 overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-[#27180c] border-b border-[#8b5e34]/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-amber-500 to-amber-700 border border-amber-300/80 shadow-md flex items-center justify-center text-amber-950 font-black shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-amber-300/85">
                <h2 className="text-lg font-black text-amber-100 tracking-wide truncate">
                  英雄专属神装工坊
                </h2>
                <span aria-hidden="true">·</span>
                <span className="text-amber-400 font-bold whitespace-nowrap shrink-0">
                  传奇机制流派
                </span>
              </div>
              <p className="text-xs text-amber-200/75 truncate">
                新增零堆数值的纯机制传奇装备，强化等级直接跃升技能机制上限
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              data-testid="hero-equipment-shards"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a0b12] border border-rose-500/50 text-xs font-bold text-rose-200 tabular-nums whitespace-nowrap shrink-0"
            >
              <Crown className="w-3.5 h-3.5 text-rose-400" />
              <span>神装碎片: {equipmentShards}</span>
            </div>

            <div
              data-testid="hero-equipment-dust"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#120a05] border border-amber-600/50 text-xs font-bold text-amber-300 tabular-nums whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>遗迹星尘: {dust}</span>
            </div>

            <button
              type="button"
              aria-label="关闭英雄神装界面"
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-[#2a1a0e] hover:bg-[#3d2715] border border-[#6b4522] text-amber-200 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hero Selector & Slot Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#523318] bg-[#1a0f07] px-5 pt-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="hero-tab-king"
              onClick={() => setActiveTab('barbarian_king')}
              className={`px-4 py-2.5 text-sm font-extrabold flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'barbarian_king'
                  ? 'border-amber-400 text-amber-200 bg-[#2b170c]/60'
                  : 'border-transparent text-amber-300/60 hover:text-amber-200'
              }`}
            >
              <Crown className="w-4 h-4 text-amber-400" />
              <span>野蛮人之王</span>
            </button>

            <button
              type="button"
              data-testid="hero-tab-queen"
              onClick={() => setActiveTab('archer_queen')}
              className={`px-4 py-2.5 text-sm font-extrabold flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'archer_queen'
                  ? 'border-purple-400 text-purple-200 bg-[#2b170c]/60'
                  : 'border-transparent text-amber-300/60 hover:text-amber-200'
              }`}
            >
              <Zap className="w-4 h-4 text-purple-400" />
              <span>弓箭女皇</span>
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#120a05] border border-[#4a2d15] mb-1.5">
            {(
              [
                { id: 'all', label: '全部槽位' },
                { id: 'weapon', label: '主手武器' },
                { id: 'armor', label: '护甲斗篷' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                data-testid={`slot-filter-${f.id}`}
                onClick={() => setSlotFilter(f.id)}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  slotFilter === f.id
                    ? 'bg-amber-500 text-amber-950'
                    : 'text-amber-200/70 hover:text-amber-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Current Loadout Summary Strip */}
          <div className="px-4 py-3 rounded-xl bg-[#25170b] border border-[#5c3c1e] grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div>
              <div className="text-[11px] text-amber-300/75 font-semibold">当前主手 / 防具</div>
              <div className="text-xs font-black text-amber-100 mt-0.5 truncate">
                {equippedWeaponName} · {equippedArmorName}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-amber-300/75 font-semibold">基础生命增幅</div>
              <div className="text-base font-black text-emerald-400 tabular-nums">
                +{Math.round((passives.hpMult - 1) * 100)}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-amber-300/75 font-semibold">基础伤害增幅</div>
              <div className="text-base font-black text-amber-300 tabular-nums">
                +{Math.round((passives.dpsMult - 1) * 100)}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-amber-300/75 font-semibold">固定减伤</div>
              <div className="text-base font-black text-sky-400 tabular-nums">
                +{Math.round(passives.damageReduction * 100)}%
              </div>
            </div>
          </div>

          {/* Equipment Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEquipment.map((def) => {
              const eqId = def.id;
              const unlockedInfo = eqState.unlockedEquipment[eqId];
              const isUnlocked = Boolean(unlockedInfo && unlockedInfo.level > 0);
              const currentLevel = unlockedInfo?.level ?? 0;
              const isEquipped =
                def.slot === 'weapon'
                  ? equipped?.weapon === eqId
                  : equipped?.armor === eqId;

              const upgradeCheck = canUnlockOrUpgradeEquipment(village, eqId);
              const shardUpgradeCheck = canUnlockOrUpgradeWithShards(village, eqId);
              const mechSummary = getEquipmentMechanicSummary(eqId, Math.max(1, currentLevel));
              const rarityText = def.rarity === 'legendary' ? '传奇' : '史诗';
              const slotText = def.slot === 'weapon' ? '武器' : '防具';

              return (
                <div
                  key={eqId}
                  data-testid={`equipment-card-${eqId}`}
                  className={`p-4 rounded-xl border flex flex-col justify-between transition-colors ${
                    isEquipped
                      ? 'bg-[#2f1b0d] border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.18)]'
                      : def.isMechanicFocused
                        ? 'bg-[#23150b] border-amber-700/70'
                        : isUnlocked
                          ? 'bg-[#21140a] border-[#5c3c1e]'
                          : 'bg-[#170e07] border-[#3b2310]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${
                            isEquipped
                              ? 'bg-amber-950 border-amber-400 text-amber-300'
                              : def.isMechanicFocused
                                ? 'bg-[#2b1808] border-orange-400/70 text-orange-300'
                                : 'bg-[#180d06] border-[#5c3a1d] text-amber-400'
                          }`}
                        >
                          {def.slot === 'weapon' ? (
                            <Swords className="w-5 h-5" />
                          ) : (
                            <Shield className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-base font-black text-amber-100 truncate">
                            {def.name}
                          </h4>
                          <div className="text-xs text-amber-300/80 flex items-center gap-1.5 flex-wrap tabular-nums">
                            <span>
                              {rarityText}
                              {slotText}
                            </span>
                            {def.isMechanicFocused && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-orange-300 font-bold">
                                  {def.mechanicStyleLabel ?? '纯机制传奇'}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-400 font-bold">
                              {isUnlocked ? `Lv.${currentLevel}/${def.maxLevel}` : '未打造'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isEquipped && (
                        <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1 whitespace-nowrap shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          已穿戴
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-amber-200/75 leading-relaxed">{def.description}</p>

                    {/* Mechanic Details (Separated cleanly without nested bordered cards) */}
                    <div className="pt-2.5 border-t border-[#4b2f17] space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-black text-yellow-300">
                          核心机制 · {def.perkTitle}
                        </span>
                        {def.mechanicTags && def.mechanicTags.length > 0 && (
                          <span className="text-[11px] text-amber-300/70 whitespace-nowrap">
                            {def.mechanicTags.join(' / ')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-amber-100/90 leading-relaxed">
                        {def.perkDescription}
                      </p>

                      {/* Level Scaling Readout */}
                      <div className="text-[11px] text-amber-200/85 tabular-nums pt-1 space-y-0.5">
                        <div>
                          <span className="text-amber-400 font-bold">
                            {isUnlocked ? `当前 Lv.${currentLevel}：` : '初始 Lv.1：'}
                          </span>
                          <span>{mechSummary.current}</span>
                        </div>
                        {mechSummary.next && (
                          <div className="text-sky-300/90">
                            <span className="font-bold">
                              升至 Lv.{Math.max(1, currentLevel) + 1}：
                            </span>
                            <span>{mechSummary.next}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Attribute line: explicitly contrast zero-stat-bloat vs stat-hybrid */}
                    <div className="text-[11px] font-bold flex items-center gap-3 tabular-nums">
                      {def.isMechanicFocused ? (
                        <span className="text-orange-300">
                          基础面板：HP +0% · 伤害 +0%（机制主导，无数值膨胀）
                        </span>
                      ) : (
                        <>
                          <span className="text-emerald-300/90">
                            基础生命 +{def.baseHpBonusPercent}%
                          </span>
                          <span className="text-amber-300/90">
                            基础攻击 +{def.baseDpsBonusPercent}%
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t border-[#4b2f17] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid={`upgrade-equipment-btn-${eqId}`}
                        disabled={!upgradeCheck.can}
                        onClick={() => onUnlockOrUpgrade(eqId)}
                        className={`px-3.5 py-2 rounded-lg border text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums ${
                          upgradeCheck.can
                            ? 'bg-gradient-to-b from-amber-400 to-amber-600 border-amber-950 text-amber-950 shadow-sm cursor-pointer'
                            : 'bg-[#1e130a] border-[#38210e] text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5" />
                        <span>
                          {currentLevel === 0
                            ? `打造 (${upgradeCheck.cost} 星尘)`
                            : currentLevel >= def.maxLevel
                              ? '已满级'
                              : `强化 (${upgradeCheck.cost} 星尘)`}
                        </span>
                      </button>

                      {equipmentShards > 0 && currentLevel < def.maxLevel && onUnlockOrUpgradeWithShards && (
                        <button
                          type="button"
                          data-testid={`shard-upgrade-equipment-btn-${eqId}`}
                          disabled={!shardUpgradeCheck.can}
                          onClick={() => onUnlockOrUpgradeWithShards(eqId)}
                          className={`px-3 py-2 rounded-lg border text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums ${
                            shardUpgradeCheck.can
                              ? 'bg-gradient-to-b from-rose-500 to-rose-700 border-rose-300/70 text-white shadow-sm cursor-pointer'
                              : 'bg-[#1e130a] border-[#38210e] text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          <Crown className="w-3.5 h-3.5" />
                          <span>
                            {currentLevel === 0 ? '碎片打造' : '碎片强化'} ({shardUpgradeCheck.shardsCost}片
                            {shardUpgradeCheck.dustCost > 0 ? `+${shardUpgradeCheck.dustCost}尘` : ''})
                          </span>
                        </button>
                      )}
                    </div>

                    {isUnlocked && (
                      <button
                        type="button"
                        data-testid={`equip-toggle-btn-${eqId}`}
                        onClick={() => {
                          if (isEquipped) {
                            onUnequip(activeTab, def.slot);
                          } else {
                            onEquip(activeTab, eqId);
                          }
                        }}
                        className={`px-4 py-2 rounded-lg border text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                          isEquipped
                            ? 'bg-red-950/80 hover:bg-red-900 border-red-700 text-red-200'
                            : 'bg-emerald-950/80 hover:bg-emerald-900 border-emerald-600 text-emerald-200'
                        }`}
                      >
                        {isEquipped ? '卸下' : '装配'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Synergy & Expedition Link Footer */}
          <div className="pt-3 border-t border-[#4b2f17] flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5 text-xs text-amber-300/80">
              <div className="font-black text-amber-200">流派联动提示</div>
              <p>
                幻镜分身斗篷召唤的女皇分身可继承折光棱镜弓的弹射与极寒效果；震地破城锤可助蛮王跨墙直取核心防线。
              </p>
            </div>
            {onOpenExpeditionModal && (
              <button
                type="button"
                onClick={onOpenExpeditionModal}
                className="px-4 py-2 rounded-lg bg-gradient-to-b from-indigo-500 to-purple-700 border border-indigo-300/70 text-white text-xs font-black whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                前往地牢远征
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
