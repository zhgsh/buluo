import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  Bookmark,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Info,
  Layers,
  ListFilter,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Swords,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  getTroopCombatDetails,
  SPELL_CATALOG,
  SPELL_ORDER,
  TROOP_CATALOG,
  TROOP_ORDER,
} from '../game/catalog';
import { DarkElixirIcon, ElixirIcon, SpellBadgeIcon } from '../game/svgIcons';
import { TroopSpriteThumb } from './TroopSpriteThumb';
import type {
  SpellType,
  TrainingQueueSnapshot,
  TroopType,
  VillageState,
} from '../game/types';
import {
  getResourceCaps,
  getTroopUpgradeInfo,
  getUsedSpellSpace,
  getUsedTroopSpace,
  hasTrainingQueueEntries,
  MAX_FAVORITE_ARMIES,
  repeatTrainingQueue,
  suggestFavoriteArmyName,
} from '../game/villageLogic';

interface BarracksModalProps {
  village: VillageState;
  onClose: () => void;
  onTrainTroop: (type: TroopType) => void;
  onDismissTroop: (type: TroopType) => void;
  onUpgradeTroop: (type: TroopType) => void;
  onBrewSpell: (type: SpellType) => void;
  onDismissSpell: (type: SpellType) => void;
  onRepeatLastQueue: () => void;
  onSaveFavoriteArmy: (name: string, composition?: TrainingQueueSnapshot) => void;
  onQueueFavoriteArmy: (favoriteId: string, mode?: 'top_up' | 'append') => void;
  onDeleteFavoriteArmy: (favoriteId: string) => void;
  onOpenLaboratory?: () => void;
}

function summarizeComposition(comp: {
  army?: Partial<Record<TroopType, number>>;
  spells?: Partial<Record<SpellType, number>>;
}) {
  const summaryItems: string[] = [];
  let troopSpace = 0;
  let spellSpace = 0;
  let elixirCost = 0;
  let darkElixirCost = 0;

  for (const tType of TROOP_ORDER) {
    const count = comp.army?.[tType] ?? 0;
    if (count > 0) {
      const def = TROOP_CATALOG[tType];
      summaryItems.push(`${def.name}×${count}`);
      troopSpace += def.housingSpace * count;
      if (def.trainResource === 'dark_elixir') {
        darkElixirCost += def.trainCostElixir * count;
      } else {
        elixirCost += def.trainCostElixir * count;
      }
    }
  }
  for (const sType of SPELL_ORDER) {
    const count = comp.spells?.[sType] ?? 0;
    if (count > 0) {
      const def = SPELL_CATALOG[sType];
      summaryItems.push(`${def.name}×${count}`);
      spellSpace += def.housingSpace * count;
      elixirCost += def.brewCostElixir * count;
    }
  }
  return { summaryItems, troopSpace, spellSpace, elixirCost, darkElixirCost };
}

const CLASSIC_TACTICAL_TEMPLATES: Array<{
  name: string;
  tagline: string;
  army: Partial<Record<TroopType, number>>;
  spells: Partial<Record<SpellType, number>>;
}> = [
  {
    name: '野蛮弓箭速推流 (Barch)',
    tagline: '极速成军 · 成本极低，专克外围资源矿',
    army: { barbarian: 14, archer: 16 },
    spells: {},
  },
  {
    name: '胖弓推进流 (Giant & Archers)',
    tagline: '重装肉盾顶前 · 弓手越墙后排持续破防',
    army: { giant: 3, archer: 12, barbarian: 6 },
    spells: { heal: 1 },
  },
  {
    name: '哥布林夜袭掠夺 (Goblin Raid)',
    tagline: '炸弹人瞬破防线 · 绿皮疾跑秒空储罐',
    army: { goblin: 18, wall_breaker: 3, barbarian: 6 },
    spells: {},
  },
  {
    name: '气球苍穹空袭 (Balloon Raid)',
    tagline: '空中越过城墙盲区 · 狂暴轰炸地面防御塔',
    army: { balloon: 4, archer: 8, barbarian: 4 },
    spells: { rage: 1 },
  },
];

const PRESET_QUICK_TAGS = ['胖弓推进流', '野蛮海速推', '天胖狂暴流', '哥布林劫掠', '气球空袭流'];

export const BarracksModal: React.FC<BarracksModalProps> = ({
  village,
  onClose,
  onTrainTroop,
  onDismissTroop,
  onUpgradeTroop,
  onBrewSpell,
  onDismissSpell,
  onRepeatLastQueue,
  onSaveFavoriteArmy,
  onQueueFavoriteArmy,
  onDeleteFavoriteArmy,
  onOpenLaboratory,
}) => {
  const [activeTab, setActiveTab] = useState<'train' | 'presets'>('train');
  const [favoriteNameInput, setFavoriteNameInput] = useState('');
  const [expandedTroops, setExpandedTroops] = useState<Partial<Record<TroopType, boolean>>>({});

  const toggleTroopDetails = (tType: TroopType) => {
    setExpandedTroops((prev) => ({ ...prev, [tType]: !prev[tType] }));
  };

  const caps = getResourceCaps(village);
  const usedTroops = getUsedTroopSpace(village.army);
  const usedSpells = getUsedSpellSpace(village.spells);
  const lastQueue = village.lastTrainingQueue;
  const hasSavedQueue = hasTrainingQueueEntries(lastQueue);
  const repeatPreview = hasSavedQueue ? repeatTrainingQueue(village, lastQueue) : null;
  const canRepeat = Boolean(repeatPreview?.ok);
  const hasCurrentArmyOrSpells = usedTroops > 0 || usedSpells > 0;
  const suggestedName = suggestFavoriteArmyName(village.army, village.spells);
  const favoriteArmies = village.favoriteArmies ?? [];

  const {
    summaryItems: queueSummaryItems,
    troopSpace: queueTroopSpace,
    spellSpace: queueSpellSpace,
    elixirCost: queueElixirCost,
    darkElixirCost: queueDarkElixirCost,
  } = lastQueue
    ? summarizeComposition(lastQueue)
    : { summaryItems: [], troopSpace: 0, spellSpace: 0, elixirCost: 0, darkElixirCost: 0 };

  const currentSummary = summarizeComposition({
    army: village.army,
    spells: village.spells,
  });

  const handleSaveCurrentFavorite = () => {
    const finalName = favoriteNameInput.trim() || suggestedName;
    onSaveFavoriteArmy(finalName);
    setFavoriteNameInput('');
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div
        role="dialog"
        aria-label="训练部队与部队组合预设"
        className="w-full max-w-3xl rounded-2xl bg-[#2a1c11] border-4 border-[#8b5e34] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header with Title & Tab Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-3.5 bg-[#1c120a] border-b-2 border-[#6e4723] gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 border border-amber-300 flex items-center justify-center text-amber-950 font-black shrink-0">
              <Swords className="w-5 h-5 text-amber-950" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-amber-100 flex items-center gap-2">
                训练军队
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-900/60 border border-amber-600/60 text-amber-300 font-bold">
                  TH {village.townHallLevel}
                </span>
              </h2>
              <div className="flex items-center gap-2.5 text-xs text-amber-300/85 mt-0.5 tabular-nums flex-wrap">
                <span>
                  军营人口：{usedTroops} / {caps.maxTroopSpace}
                </span>
                <span>·</span>
                <span>
                  法术容量：{usedSpells} / {caps.maxSpellSpace}
                </span>
                <span>·</span>
                <span className="flex items-center gap-1 font-bold text-fuchsia-300">
                  <ElixirIcon className="w-3.5 h-3.5" />
                  {Math.round(village.elixir).toLocaleString()}
                </span>
                {(caps.maxDarkElixir > 0 || (village.darkElixir ?? 0) > 0) && (
                  <>
                    <span>·</span>
                    <span className="flex items-center gap-1 font-bold text-purple-300">
                      <DarkElixirIcon className="w-3.5 h-3.5" />
                      {Math.round(village.darkElixir ?? 0).toLocaleString()}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
            {onOpenLaboratory && (
              <button
                type="button"
                onClick={onOpenLaboratory}
                className="clash-btn px-2.5 py-1.5 rounded-xl bg-sky-700/80 hover:bg-sky-600 border border-sky-400/70 text-sky-50 text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>科研实验室</span>
              </button>
            )}
            {/* Primary Tab Switcher */}
            <div className="flex items-center p-1 rounded-xl bg-[#140b05] border border-[#5c3a1d]">
              <button
                type="button"
                onClick={() => setActiveTab('train')}
                className={`clash-btn px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === 'train'
                    ? 'bg-amber-500 text-amber-950 border border-amber-300 shadow-md'
                    : 'text-amber-200/80 hover:text-amber-100'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                <span>军队训练</span>
              </button>

              <button
                type="button"
                data-testid="tab-presets-btn"
                onClick={() => setActiveTab('presets')}
                className={`clash-btn px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === 'presets'
                    ? 'bg-amber-500 text-amber-950 border border-amber-300 shadow-md'
                    : 'text-amber-200/80 hover:text-amber-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>部队组合预设</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums font-bold ${
                    activeTab === 'presets'
                      ? 'bg-amber-950 text-amber-200'
                      : 'bg-amber-900/60 text-amber-300'
                  }`}
                >
                  {favoriteArmies.length}
                </span>
              </button>
            </div>

            <button
              type="button"
              aria-label="关闭训练营"
              onClick={onClose}
              className="clash-btn w-9 h-9 rounded-xl bg-red-700 border border-red-950 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Scroll Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {activeTab === 'train' ? (
            <>
              {/* Presets Quick Bar (Always visible in training tab for rapid one-tap fill!) */}
              <div
                data-testid="presets-quick-bar"
                className="rounded-xl bg-[#1c120a]/92 border-2 border-[#7b5028] p-3.5 space-y-2.5 shadow-md"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs font-extrabold text-amber-100 tracking-wide">
                      部队组合预设快捷栏
                    </span>
                    <span className="text-[11px] text-amber-300/70">
                      已保存 {favoriteArmies.length}/{MAX_FAVORITE_ARMIES} 个预设
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('presets')}
                    className="text-xs font-extrabold text-amber-300 hover:text-amber-100 flex items-center gap-1 cursor-pointer"
                  >
                    <span>管理预设与配比</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {favoriteArmies.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {favoriteArmies.map((fav) => {
                      const stats = summarizeComposition(fav);
                      const preview = repeatTrainingQueue(village, {
                        army: fav.army,
                        spells: fav.spells,
                      });
                      const canFill = Boolean(preview.ok);

                      return (
                        <div
                          key={fav.id}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#2b1c11] border border-[#6e4723] hover:border-amber-500/80 transition-colors"
                        >
                          <span className="text-xs font-extrabold text-amber-100">
                            {fav.name}
                          </span>
                          <span className="text-[10px] text-amber-300/70 tabular-nums font-bold">
                            ({stats.troopSpace}人)
                          </span>
                          <button
                            type="button"
                            disabled={!canFill}
                            title={!preview.ok ? preview.reason : '一键填充该预设至训练队列'}
                            onClick={() => onQueueFavoriteArmy(fav.id, 'top_up')}
                            className={`clash-btn px-2.5 py-1 rounded-md text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                              canFill
                                ? 'bg-emerald-500 border border-emerald-950 text-emerald-950 hover:bg-emerald-400'
                                : 'bg-[#22170e] border border-[#422a15] text-amber-500/40 cursor-not-allowed'
                            }`}
                          >
                            <Zap className="w-3 h-3" />
                            <span>一键填充</span>
                          </button>
                        </div>
                      );
                    })}

                    {hasCurrentArmyOrSpells && (
                      <button
                        type="button"
                        onClick={handleSaveCurrentFavorite}
                        className="clash-btn px-2.5 py-1.5 rounded-lg bg-[#3a2717] border border-amber-600/80 text-amber-200 text-xs font-extrabold flex items-center gap-1 cursor-pointer hover:border-amber-400"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5 text-amber-400" />
                        <span>保存当前配比</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-200/80 bg-[#24170d] p-2.5 rounded-lg border border-[#4a2e16]">
                    <span>💡 尚未保存部队预设。您可以保存当前训练配比，或导入经典战术预设。</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('presets')}
                      className="clash-btn px-3 py-1 rounded-lg bg-amber-500 text-amber-950 font-extrabold text-xs shrink-0 cursor-pointer"
                    >
                      去选择战术预设
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Repeat Last Queue Banner */}
              <div className="rounded-xl bg-[#1c120a]/85 border-2 border-[#7b5028] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-amber-200 tracking-wide">
                      上次训练队列
                    </span>
                    {hasSavedQueue && (
                      <span className="text-[11px] text-amber-300/80 tabular-nums">
                        {queueTroopSpace > 0 ? `${queueTroopSpace} 人口` : ''}
                        {queueTroopSpace > 0 && queueSpellSpace > 0 ? ' · ' : ''}
                        {queueSpellSpace > 0 ? `${queueSpellSpace} 法术` : ''}
                        {' · 约 '}
                        {queueElixirCost} 水
                        {queueDarkElixirCost > 0 ? ` + ${queueDarkElixirCost} 黑油` : ''}
                      </span>
                    )}
                  </div>
                  {hasSavedQueue ? (
                    <p
                      data-testid="last-training-queue-summary"
                      className="text-xs font-bold text-amber-100/90 mt-1 break-words"
                    >
                      {queueSummaryItems.join(' · ')}
                      {repeatPreview && !repeatPreview.ok && (
                        <span className="ml-2 text-amber-400/80">
                          （{repeatPreview.reason}）
                        </span>
                      )}
                    </p>
                  ) : (
                    <p
                      data-testid="last-training-queue-summary"
                      className="text-xs text-amber-300/65 mt-1"
                    >
                      暂无上次训练记录（手动训练或出征后自动保存）
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!canRepeat}
                  onClick={onRepeatLastQueue}
                  className={`clash-btn shrink-0 h-9 sm:h-10 px-4 rounded-xl text-xs font-extrabold border-2 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    canRepeat
                      ? 'bg-emerald-500 border-emerald-950 text-emerald-950 hover:bg-emerald-400'
                      : 'bg-[#26190f] border-[#422a15] text-amber-500/50 cursor-not-allowed'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  一键重复上次训练队列
                </button>
              </div>

              {/* Troops Training */}
              <section>
                <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                  <h3 className="text-sm font-extrabold text-amber-200">
                    兵种训练（常规兵营 {caps.maxBarracksLevel} 级
                    {caps.maxDarkBarracksLevel > 0
                      ? ` · 暗黑训练营 ${caps.maxDarkBarracksLevel} 级`
                      : ''}
                    ）
                  </h3>
                  <span className="text-xs text-amber-300/80 font-bold tabular-nums">
                    出征人口：{usedTroops} / {caps.maxTroopSpace}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {TROOP_ORDER.map((tType) => {
                    const def = TROOP_CATALOG[tType];
                    const isDarkTroop = def.trainResource === 'dark_elixir';
                    const darkReq = def.darkBarracksLevelRequired ?? 1;
                    const count = village.army[tType] ?? 0;
                    const locked = isDarkTroop
                      ? caps.maxDarkBarracksLevel < darkReq
                      : caps.maxBarracksLevel < def.barracksLevelRequired;
                    const spaceFull = usedTroops + def.housingSpace > caps.maxTroopSpace;
                    const lowResource = isDarkTroop
                      ? (village.darkElixir ?? 0) < def.trainCostElixir
                      : village.elixir < def.trainCostElixir;
                    const currentLv = village.troopLevels?.[tType] ?? 1;
                    const upgradeInfo = getTroopUpgradeInfo(village, tType);
                    const combat = getTroopCombatDetails(tType, currentLv);
                    const isExpanded = Boolean(expandedTroops[tType]);

                    return (
                      <div
                        key={tType}
                        className={`rounded-xl border-2 p-3 flex flex-col justify-between transition-colors ${
                          locked
                            ? 'bg-[#1e130a]/75 border-[#452b15] opacity-75'
                            : isDarkTroop
                              ? 'bg-[#281b2e] border-[#6b3c85]'
                              : 'bg-[#3a2717] border-[#6e4723]'
                        }`}
                      >
                        <div>
                          <div className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-xl bg-[#1c120a] border border-[#6e4723] p-1 flex items-center justify-center shrink-0">
                              <TroopSpriteThumb
                                type={tType}
                                alt={def.name}
                                className="w-full h-full"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <h4 className="text-sm font-extrabold text-amber-100 truncate">
                                    {def.name}
                                  </h4>
                                  <span className="text-[11px] px-1.5 py-0.2 rounded-md bg-amber-950 border border-amber-600/70 text-amber-300 font-extrabold tabular-nums shrink-0">
                                    Lv.{currentLv}
                                  </span>
                                </div>
                                <span className="text-xs font-black text-amber-300 tabular-nums shrink-0">
                                  ×{count}
                                </span>
                              </div>
                              <p className="text-[11px] text-amber-200/80 mt-0.5 line-clamp-1">
                                {def.role}
                              </p>
                              <div className="flex items-center gap-3 text-xs text-amber-300/80 mt-1 tabular-nums">
                                <span
                                  className={`flex items-center gap-1 font-bold ${
                                    isDarkTroop ? 'text-purple-300' : 'text-fuchsia-300'
                                  }`}
                                >
                                  {isDarkTroop ? (
                                    <DarkElixirIcon className="w-3.5 h-3.5" />
                                  ) : (
                                    <ElixirIcon className="w-3.5 h-3.5" />
                                  )}
                                  {def.trainCostElixir}
                                </span>
                                <span>占用 {def.housingSpace} 人口</span>
                              </div>
                            </div>
                          </div>

                          {/* Expandable Combat Details */}
                          <div className="mt-2.5 pt-2 border-t border-[#54361b]">
                            <button
                              type="button"
                              onClick={() => toggleTroopDetails(tType)}
                              className="w-full flex items-center justify-between text-[11px] font-bold text-amber-300/85 hover:text-amber-100 cursor-pointer"
                            >
                              <span className="flex items-center gap-1">
                                <Info className="w-3 h-3 text-amber-400" />
                                战斗属性与目标
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>

                            {isExpanded && (
                              <div className="mt-2 text-[10px] space-y-1 bg-[#1c120a]/80 rounded-lg p-2 border border-[#4a2e16] text-amber-200/90">
                                <div className="flex justify-between">
                                  <span className="text-amber-400/85">攻击偏好</span>
                                  <span className="font-bold text-amber-100">
                                    {combat.targetPreference}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-amber-400/85">伤害类型</span>
                                  <span className="font-bold text-amber-100">
                                    {combat.damageType}（{combat.damageRadius}）
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-amber-400/85">射程 · 移速</span>
                                  <span className="font-bold text-amber-100">
                                    {combat.attackRange} · {combat.moveSpeed}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-amber-400/85">单次伤害</span>
                                  <span className="font-bold text-amber-100">
                                    {combat.damagePerHit} 伤 / {combat.attackSpeed}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Training and Upgrade Action Row */}
                        <div className="mt-3 pt-2.5 border-t border-[#54361b] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {count > 0 && (
                              <button
                                type="button"
                                aria-label={`遣散一个${def.name}`}
                                onClick={() => onDismissTroop(tType)}
                                className="clash-btn w-8 h-8 rounded-lg bg-red-800 border border-red-950 text-white flex items-center justify-center cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={locked || spaceFull || lowResource}
                              onClick={() => onTrainTroop(tType)}
                              className={`clash-btn px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer whitespace-nowrap ${
                                locked || spaceFull || lowResource
                                  ? 'bg-[#26190f] border-[#422a15] text-amber-500/50 cursor-not-allowed'
                                  : isDarkTroop
                                    ? 'bg-purple-500 border-purple-950 text-purple-950 hover:bg-purple-400'
                                    : 'bg-emerald-500 border-emerald-950 text-emerald-950 hover:bg-emerald-400'
                              }`}
                            >
                              {locked
                                ? isDarkTroop
                                  ? `需 ${darkReq} 级暗黑营`
                                  : `需 ${def.barracksLevelRequired} 级兵营`
                                : spaceFull
                                  ? '人口已满'
                                  : lowResource
                                    ? isDarkTroop
                                      ? '黑油不足'
                                      : '圣水不足'
                                    : '训练'}
                            </button>
                          </div>

                          {/* Troop Upgrade */}
                          {upgradeInfo && (
                            <>
                              {upgradeInfo.isMaxLevel ? (
                                <span className="text-[10px] text-amber-400/70 font-bold">
                                  已满级
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={!upgradeInfo.canUpgrade}
                                  title={
                                    !upgradeInfo.canUpgrade
                                      ? !upgradeInfo.meetsTownHall
                                        ? `需 ${upgradeInfo.requiredTownHall} 级大本营`
                                        : !upgradeInfo.meetsBarracks
                                          ? isDarkTroop
                                            ? `需 ${upgradeInfo.requiredBarracks} 级暗黑训练营`
                                            : `需 ${upgradeInfo.requiredBarracks} 级兵营`
                                          : upgradeInfo.costType === 'dark_elixir'
                                            ? '暗黑重油不足'
                                            : '圣水不足'
                                      : `升级到 Lv.${upgradeInfo.nextLevel}`
                                  }
                                  onClick={() => onUpgradeTroop(tType)}
                                  className={`clash-btn shrink-0 px-2 py-1 rounded-lg text-[10px] font-extrabold flex items-center gap-1 border tabular-nums cursor-pointer ${
                                    upgradeInfo.canUpgrade
                                      ? 'bg-amber-400 hover:bg-amber-300 border-amber-950 text-amber-950'
                                      : 'bg-[#22170e] border-[#422a15] text-amber-400/50 cursor-not-allowed'
                                  }`}
                                >
                                  <ArrowUpCircle className="w-3 h-3" />
                                  <span>升级</span>
                                  <span>
                                    · {upgradeInfo.elixirCost}
                                    {upgradeInfo.costType === 'dark_elixir' ? '黑油' : '水'}
                                  </span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Spells Brewing */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-extrabold text-amber-200">
                    法术工厂（
                    {caps.hasSpellFactory ? `最高 ${caps.maxSpellFactoryLevel} 级` : '需建造法术工厂'}
                    ）
                  </h3>
                  <span className="text-xs text-amber-300/80 font-bold tabular-nums">
                    法术容量：{usedSpells} / {caps.maxSpellSpace}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SPELL_ORDER.map((sType) => {
                    const def = SPELL_CATALOG[sType];
                    const count = village.spells[sType] ?? 0;
                    const sfReq = def.spellFactoryLevelRequired ?? 1;
                    const locked = !caps.hasSpellFactory || caps.maxSpellFactoryLevel < sfReq;
                    const spaceFull = usedSpells + def.housingSpace > caps.maxSpellSpace;
                    const lowElixir = village.elixir < def.brewCostElixir;
                    const spellLv = village.spellLevels?.[sType] ?? 1;

                    return (
                      <div
                        key={sType}
                        className={`rounded-xl border-2 p-3 flex items-center justify-between gap-3 ${
                          locked
                            ? 'bg-[#1e130a]/75 border-[#452b15] opacity-80'
                            : 'bg-[#3a2717] border-[#6e4723]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SpellBadgeIcon type={sType} className="w-11 h-11 shrink-0" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-extrabold text-amber-100">
                                {def.name}
                              </span>
                              <span className="text-[11px] px-1.5 py-0.2 rounded-md bg-fuchsia-950 border border-fuchsia-600/60 text-fuchsia-300 font-extrabold tabular-nums">
                                Lv.{spellLv}
                              </span>
                              <span className="text-xs font-extrabold text-fuchsia-300 tabular-nums">
                                ×{count}
                              </span>
                            </div>
                            <p className="text-[11px] text-amber-200/80 mt-0.5">{def.role}</p>
                            <div className="flex items-center gap-2 text-xs font-extrabold text-fuchsia-200 mt-1 tabular-nums">
                              <span className="flex items-center gap-1">
                                <ElixirIcon className="w-3.5 h-3.5" />
                                <span>{def.brewCostElixir}</span>
                              </span>
                              <span className="text-[11px] text-amber-300/75 font-bold">
                                · 占 {def.housingSpace} 格
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {count > 0 && (
                            <button
                              type="button"
                              aria-label={`移除一个${def.name}`}
                              onClick={() => onDismissSpell(sType)}
                              className="clash-btn w-8 h-8 rounded-lg bg-red-800 border border-red-950 text-white flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={locked || spaceFull || lowElixir}
                            onClick={() => onBrewSpell(sType)}
                            className={`clash-btn px-3.5 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer whitespace-nowrap ${
                              locked || spaceFull || lowElixir
                                ? 'bg-[#26190f] border-[#422a15] text-amber-500/50 cursor-not-allowed'
                                : 'bg-fuchsia-500 border-fuchsia-950 text-fuchsia-950 hover:bg-fuchsia-400'
                            }`}
                          >
                            {!caps.hasSpellFactory
                              ? '未建造'
                              : caps.maxSpellFactoryLevel < sfReq
                                ? `需 ${sfReq} 级厂`
                                : spaceFull
                                  ? '已满'
                                  : lowElixir
                                    ? '圣水不足'
                                    : '炼制'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            /* Dedicated Army Composition Presets Center (部队组合预设专区) */
            <div data-testid="favorite-armies-section" className="space-y-5">
              {/* Card 1: Current Army Ratio Preview & Save Form */}
              <section className="rounded-2xl bg-[#1c120a]/95 border-2 border-amber-600/80 p-4 sm:p-5 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#5c3a1d] pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/60 flex items-center justify-center text-amber-300">
                      <Bookmark className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-amber-100">
                        当前兵营部队配比
                      </h3>
                      <p className="text-[11px] text-amber-300/70">
                        将当前军营中的兵种配比保存为预设，战后随时一键自动补齐
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs tabular-nums">
                    <span className="font-extrabold text-amber-200">
                      总人口: {usedTroops} / {caps.maxTroopSpace}
                    </span>
                    <span className="text-amber-500">·</span>
                    <span className="font-extrabold text-fuchsia-300">
                      法术: {usedSpells} / {caps.maxSpellSpace}
                    </span>
                    <span className="text-amber-500">·</span>
                    <span className="font-extrabold text-amber-300">
                      造价: {currentSummary.elixirCost.toLocaleString()} 水
                    </span>
                  </div>
                </div>

                {/* Troop Chips */}
                {hasCurrentArmyOrSpells ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {TROOP_ORDER.map((tType) => {
                        const count = village.army[tType] ?? 0;
                        if (count <= 0) return null;
                        const def = TROOP_CATALOG[tType];
                        return (
                          <div
                            key={tType}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#2a1c11] border border-[#6e4723]"
                          >
                            <TroopSpriteThumb type={tType} alt={def.name} className="w-6 h-6" />
                            <span className="text-xs font-extrabold text-amber-100">
                              {def.name}
                            </span>
                            <span className="text-xs font-black text-amber-400 tabular-nums">
                              ×{count}
                            </span>
                          </div>
                        );
                      })}
                      {SPELL_ORDER.map((sType) => {
                        const count = village.spells[sType] ?? 0;
                        if (count <= 0) return null;
                        const def = SPELL_CATALOG[sType];
                        return (
                          <div
                            key={sType}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#2a1c11] border border-fuchsia-800/80"
                          >
                            <SpellBadgeIcon type={sType} className="w-5 h-5" />
                            <span className="text-xs font-extrabold text-fuchsia-200">
                              {def.name}
                            </span>
                            <span className="text-xs font-black text-fuchsia-400 tabular-nums">
                              ×{count}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Quick Name Tags */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <span className="text-[11px] font-bold text-amber-400/80">快捷命名：</span>
                      {PRESET_QUICK_TAGS.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setFavoriteNameInput(tag)}
                          className="px-2 py-0.5 rounded-md bg-[#2d1b0f] hover:bg-[#3d2616] border border-[#5c3a1d] text-[11px] font-bold text-amber-200/90 cursor-pointer"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>

                    {/* Save Input & Button */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <input
                        type="text"
                        maxLength={24}
                        value={favoriteNameInput}
                        onChange={(e) => setFavoriteNameInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveCurrentFavorite();
                          }
                        }}
                        placeholder={`预设名称（默认推荐：${suggestedName}）`}
                        aria-label="常用配兵方案名称"
                        className="h-10 flex-1 px-3.5 rounded-xl bg-[#120b06] border border-[#6e4723] text-xs font-bold text-amber-100 placeholder:text-amber-300/40 focus:outline-none focus:border-amber-400"
                      />

                      <button
                        type="button"
                        data-testid="save-favorite-army-btn"
                        onClick={handleSaveCurrentFavorite}
                        className="clash-btn h-10 px-5 rounded-xl text-xs font-extrabold bg-amber-500 border-2 border-amber-950 text-amber-950 hover:bg-amber-400 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
                      >
                        <BookmarkPlus className="w-4 h-4" />
                        <span>保存当前兵种配比为预设</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#24170d] border border-[#4d3219] p-4 text-center space-y-2">
                    <p className="text-xs text-amber-200/80 font-bold">
                      当前兵营中暂无驻扎部队。请先在「军队训练」标签中招募士兵，或直接在下方「经典战术预设」中一键导入并填充！
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('train')}
                      className="clash-btn px-4 py-1.5 rounded-xl bg-amber-500 text-amber-950 text-xs font-extrabold cursor-pointer"
                    >
                      前往训练士兵
                    </button>
                  </div>
                )}
              </section>

              {/* Card 2: My Presets List */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-amber-400" />
                    <h3 className="text-sm font-extrabold text-amber-100">
                      已保存的部队组合预设（{favoriteArmies.length}/{MAX_FAVORITE_ARMIES}）
                    </h3>
                  </div>
                  <span className="text-xs text-amber-300/70">
                    点击「一键填充」智能补满差额部队
                  </span>
                </div>

                {favoriteArmies.length === 0 ? (
                  <div className="rounded-2xl bg-[#1c120a]/80 border-2 border-dashed border-[#5c3a1d] p-6 text-center space-y-2">
                    <Layers className="w-8 h-8 text-amber-500/50 mx-auto" />
                    <p className="text-xs font-bold text-amber-200/80">
                      暂未保存任何部队组合预设
                    </p>
                    <p className="text-[11px] text-amber-300/60 max-w-sm mx-auto">
                      配兵预设可帮您快速记录惯用战术打法，战斗损耗后无需逐个点击训练，一键即可完全恢复满编！
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {favoriteArmies.map((fav) => {
                      const stats = summarizeComposition(fav);
                      const preview = repeatTrainingQueue(village, {
                        army: fav.army,
                        spells: fav.spells,
                      });
                      const canQueue = Boolean(preview.ok);

                      return (
                        <div
                          key={fav.id}
                          data-testid={`favorite-army-${fav.id}`}
                          className="rounded-2xl bg-[#24170d]/95 border-2 border-[#6e4723] hover:border-amber-600/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all shadow-md"
                        >
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="text-sm font-black text-amber-100">
                                {fav.name}
                              </span>
                              <div className="flex items-center gap-1.5 text-xs text-amber-300/80 font-bold tabular-nums">
                                <span className="px-2 py-0.5 rounded-md bg-[#180e07] border border-[#5c3a1d]">
                                  {stats.troopSpace} 人口
                                </span>
                                {stats.spellSpace > 0 && (
                                  <span className="px-2 py-0.5 rounded-md bg-[#180e07] border border-fuchsia-900/60 text-fuchsia-300">
                                    {stats.spellSpace} 法术
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded-md bg-[#180e07] border border-[#5c3a1d] text-amber-300">
                                  {stats.elixirCost.toLocaleString()} 圣水
                                </span>
                              </div>
                            </div>

                            {/* Troops and Spells Visual Icons */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              {TROOP_ORDER.map((tType) => {
                                const count = fav.army?.[tType] ?? 0;
                                if (count <= 0) return null;
                                const def = TROOP_CATALOG[tType];
                                return (
                                  <div
                                    key={tType}
                                    title={`${def.name} × ${count}`}
                                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#180e07] border border-[#5c3a1d]"
                                  >
                                    <TroopSpriteThumb
                                      type={tType}
                                      alt={def.name}
                                      className="w-5 h-5 shrink-0"
                                    />
                                    <span className="text-xs font-extrabold text-amber-200">
                                      {def.name}
                                    </span>
                                    <span className="text-xs font-black text-amber-400 tabular-nums">
                                      ×{count}
                                    </span>
                                  </div>
                                );
                              })}
                              {SPELL_ORDER.map((sType) => {
                                const count = fav.spells?.[sType] ?? 0;
                                if (count <= 0) return null;
                                const def = SPELL_CATALOG[sType];
                                return (
                                  <div
                                    key={sType}
                                    title={`${def.name} × ${count}`}
                                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#180e07] border border-fuchsia-900/70"
                                  >
                                    <SpellBadgeIcon type={sType} className="w-4 h-4 shrink-0" />
                                    <span className="text-xs font-extrabold text-fuchsia-200">
                                      {def.name}
                                    </span>
                                    <span className="text-xs font-black text-fuchsia-400 tabular-nums">
                                      ×{count}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            {hasCurrentArmyOrSpells && (
                              <button
                                type="button"
                                title="将该预设的内容更新覆盖为当前兵营部队"
                                onClick={() =>
                                  onSaveFavoriteArmy(fav.name, {
                                    army: village.army,
                                    spells: village.spells,
                                  })
                                }
                                className="clash-btn h-9 px-2.5 rounded-xl bg-[#2a1b10] border border-[#6e4723] hover:border-amber-400 text-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <span>覆盖更新</span>
                              </button>
                            )}

                            <button
                              type="button"
                              aria-label={`删除配兵方案 ${fav.name}`}
                              title="删除此预设"
                              onClick={() => onDeleteFavoriteArmy(fav.id)}
                              className="clash-btn w-9 h-9 rounded-xl bg-[#1c120a] border border-[#5c3a1d] text-amber-300/70 hover:text-red-300 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              disabled={!canQueue}
                              title={!preview.ok ? preview.reason : '智能补齐或填充至训练队列'}
                              onClick={() => onQueueFavoriteArmy(fav.id, 'top_up')}
                              className={`clash-btn h-9 px-4 rounded-xl text-xs font-extrabold border-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-md ${
                                canQueue
                                  ? 'bg-emerald-500 border-emerald-950 text-emerald-950 hover:bg-emerald-400'
                                  : 'bg-[#22170e] border-[#422a15] text-amber-500/40 cursor-not-allowed'
                              }`}
                            >
                              <Zap className="w-3.5 h-3.5" />
                              <span>一键填充队列</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Card 3: Classic Tactical Templates Library */}
              <section className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <h3 className="text-sm font-extrabold text-amber-100">
                      官方经典战术预设库
                    </h3>
                  </div>
                  <span className="text-[11px] text-amber-300/70">
                    可一键导入至您的专属配兵预设中
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CLASSIC_TACTICAL_TEMPLATES.map((tmpl) => {
                    const stats = summarizeComposition(tmpl);
                    const alreadySaved = favoriteArmies.some((f) => f.name === tmpl.name);

                    return (
                      <div
                        key={tmpl.name}
                        className="rounded-xl bg-[#24170d] border border-[#5c3a1d] p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs font-black text-amber-100 truncate">
                              {tmpl.name}
                            </h4>
                            <span className="text-[10px] font-bold text-amber-400 tabular-nums">
                              {stats.troopSpace} 人口
                              {stats.spellSpace > 0 ? ` · ${stats.spellSpace} 法术` : ''}
                            </span>
                          </div>
                          <p className="text-[11px] text-amber-200/75 mt-0.5">{tmpl.tagline}</p>
                          <p className="text-xs font-extrabold text-amber-300/90 mt-1.5">
                            {stats.summaryItems.join(' · ')}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#4a2e16]">
                          <span className="text-[11px] text-amber-300/70 font-bold tabular-nums">
                            造价约 {stats.elixirCost.toLocaleString()} 水
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onSaveFavoriteArmy(tmpl.name, {
                                army: tmpl.army,
                                spells: tmpl.spells,
                              })
                            }
                            className={`clash-btn px-3 py-1 rounded-lg text-xs font-extrabold flex items-center gap-1 cursor-pointer ${
                              alreadySaved
                                ? 'bg-[#332012] border border-amber-600/60 text-amber-300 hover:border-amber-400'
                                : 'bg-amber-500 border border-amber-950 text-amber-950 hover:bg-amber-400'
                            }`}
                          >
                            <BookmarkPlus className="w-3.5 h-3.5" />
                            <span>{alreadySaved ? '覆盖导入预设' : '导入为预设'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
