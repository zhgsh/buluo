import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Hammer,
  Search,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { getBuildingSprite } from '../game/buildingAssets';
import {
  BUILDING_CATALOG,
  BUILDING_ORDER,
  SPELL_CATALOG,
  SPELL_ORDER,
  TROOP_CATALOG,
  TROOP_ORDER,
  getBuildingLevelStats,
  getMaxBuildingCount,
  getTroopLevelStats,
} from '../game/catalog';
import {
  GAMEPLAY_MODE_GUIDES,
  TUTORIAL_STEPS,
  formatFavoriteTargetLabel,
  formatRewardLabel,
  getBuildingMinTH,
  getHeroCompendiumEntries,
  getTutorialSummary,
  type TutorialActionTarget,
} from '../game/guideCatalog';
import { getTroopSprite } from '../game/troopAssets';
import type { BuildingCategory, TutorialStepId, VillageState } from '../game/types';
import {
  getResourceCaps,
  getSpellLevel,
  getTroopLevel,
} from '../game/villageLogic';

export type GuideTab = 'tutorial' | 'modes' | 'troops' | 'spells' | 'buildings';

interface GuideCompendiumModalProps {
  village: VillageState;
  initialTab?: GuideTab;
  onClose: () => void;
  onExecuteTutorialAction: (target: TutorialActionTarget) => void;
  onClaimTutorialReward: (stepId: TutorialStepId) => void;
  onToggleTutorialBanner: (show: boolean) => void;
}

const BUILDING_CATEGORY_FILTERS: Array<{
  id: 'all' | BuildingCategory;
  label: string;
}> = [
  { id: 'all', label: '全部建筑' },
  { id: 'resource', label: '资源生产' },
  { id: 'army', label: '军事与科研' },
  { id: 'defense', label: '城防塔楼' },
  { id: 'trap', label: '隐形陷阱' },
  { id: 'decoration', label: '装饰' },
];

export const GuideCompendiumModal: React.FC<GuideCompendiumModalProps> = ({
  village,
  initialTab = 'tutorial',
  onClose,
  onExecuteTutorialAction,
  onClaimTutorialReward,
  onToggleTutorialBanner,
}) => {
  const [activeTab, setActiveTab] = useState<GuideTab>(initialTab);
  const [buildingFilter, setBuildingFilter] = useState<'all' | BuildingCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const tutorialSummary = useMemo(() => getTutorialSummary(village), [village]);
  const heroes = useMemo(() => getHeroCompendiumEntries(village), [village]);
  const caps = useMemo(() => getResourceCaps(village), [village]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredBuildings = useMemo(() => {
    return BUILDING_ORDER.filter((type) => {
      const def = BUILDING_CATALOG[type];
      if (buildingFilter !== 'all' && def.category !== buildingFilter) {
        return false;
      }
      if (normalizedQuery) {
        return (
          def.name.toLowerCase().includes(normalizedQuery) ||
          def.description.toLowerCase().includes(normalizedQuery)
        );
      }
      return true;
    });
  }, [buildingFilter, normalizedQuery]);

  const filteredModes = useMemo(() => {
    if (!normalizedQuery) return GAMEPLAY_MODE_GUIDES;
    return GAMEPLAY_MODE_GUIDES.filter(
      (g) =>
        g.title.toLowerCase().includes(normalizedQuery) ||
        g.summary.toLowerCase().includes(normalizedQuery) ||
        g.mechanics.some((m) => m.toLowerCase().includes(normalizedQuery))
    );
  }, [normalizedQuery]);

  const tabs: Array<{ id: GuideTab; label: string }> = [
    {
      id: 'tutorial',
      label: `新手引导 (${tutorialSummary.claimedCount}/${tutorialSummary.totalCount})`,
    },
    { id: 'modes', label: `玩法百科 (${GAMEPLAY_MODE_GUIDES.length})` },
    { id: 'troops', label: `兵种与英雄 (${TROOP_ORDER.length + heroes.length})` },
    { id: 'spells', label: `法术图鉴 (${SPELL_ORDER.length})` },
    { id: 'buildings', label: `建筑陷阱 (${BUILDING_ORDER.length})` },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="新手引导与玩法图鉴"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#2a1c11] border-2 border-[#8b5e34] shadow-[0_14px_40px_rgba(0,0,0,0.65)] text-amber-50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-[#1c120a] border-b border-[#5c3a1d] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-amber-100 truncate">
                部落新手引导与玩法图鉴
              </h2>
              <p className="text-xs text-amber-200/75 truncate">
                大本营 Lv.{village.townHallLevel} · 新手进度 {tutorialSummary.completedCount}/
                {tutorialSummary.totalCount} · 随时查阅全兵种、法术、防御与模式规则
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-guide-modal-btn"
            aria-label="关闭图鉴"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#3a2717] hover:bg-[#4e341f] border border-[#7c5329] text-amber-200 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs & Optional Search */}
        <div className="px-5 py-3 bg-[#21150b] border-b border-[#4a311b] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`guide-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-500 text-amber-950 shadow-sm'
                      : 'bg-[#322114] text-amber-200/85 hover:bg-[#422c1b] hover:text-amber-50 border border-[#5c3a1d]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {(activeTab === 'modes' || activeTab === 'buildings') && (
            <div className="relative w-full sm:w-52 shrink-0">
              <Search className="w-3.5 h-3.5 text-amber-300/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="筛选词条..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#140c06] border border-[#5c3a1d] text-xs text-amber-100 placeholder:text-amber-300/40 focus:outline-none focus:border-amber-400"
              />
            </div>
          )}
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === 'tutorial' && (
            <div className="space-y-4">
              {/* Advisor Banner */}
              <div className="rounded-xl bg-gradient-to-r from-[#2e1d11] via-[#24170d] to-[#1c120a] border-2 border-amber-600/60 p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 border-2 border-amber-950 flex items-center justify-center text-amber-950 text-base font-black shadow shrink-0">
                  蕾娜
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-amber-200">新手导师 · 蕾娜的成长寄语</div>
                  <p className="text-xs text-amber-100/80 mt-0.5">
                    欢迎来到部落冲突！跟随下方五步新手引导逐步熟悉收矿、造建筑、练兵与进攻，每次完成即可领取丰厚资源与宝石奖励！
                  </p>
                </div>
              </div>

              {/* Progress Overview */}
              <div className="rounded-xl bg-[#1c120a] border border-[#5c3a1d] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-200">
                    <span>酋长启程五步曲</span>
                    <span className="tabular-nums text-amber-300">
                      已完成 {tutorialSummary.completedCount} / {tutorialSummary.totalCount} · 已领奖{' '}
                      {tutorialSummary.claimedCount} / {tutorialSummary.totalCount}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#120b05] overflow-hidden border border-[#4a311b]">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-200"
                      style={{
                        width: `${Math.round(
                          (tutorialSummary.completedCount / tutorialSummary.totalCount) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleTutorialBanner(Boolean(tutorialSummary.progress.dismissed))}
                  className="px-3.5 py-2 rounded-lg bg-[#322114] hover:bg-[#462f1d] border border-[#7c5329] text-xs font-bold text-amber-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {tutorialSummary.progress.dismissed ? '显示顶部引导条' : '暂隐顶部引导条'}
                </button>
              </div>

              {/* Step Cards */}
              <div className="space-y-3">
                {TUTORIAL_STEPS.map((step) => {
                  const completed = tutorialSummary.progress.completedIds.includes(step.id);
                  const claimed = tutorialSummary.progress.claimedIds.includes(step.id);
                  return (
                    <div
                      key={step.id}
                      data-testid={`tutorial-step-${step.id}`}
                      className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                        claimed
                          ? 'bg-[#1a130b]/70 border-[#4a311b] opacity-80'
                          : completed
                            ? 'bg-emerald-950/35 border-emerald-500/60'
                            : 'bg-[#22160c] border-[#6e4723]'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-mono font-bold text-amber-400 tabular-nums shrink-0">
                            0{step.order}
                          </span>
                          <h3 className="text-sm font-extrabold text-amber-50 truncate">
                            {step.title}
                          </h3>
                          <span className="text-xs font-semibold text-amber-300/80 whitespace-nowrap shrink-0">
                            · 奖励 {formatRewardLabel(step.rewardType, step.rewardAmount)}
                          </span>
                        </div>
                        <p className="text-xs text-amber-100/85 leading-relaxed">{step.summary}</p>
                        <p className="text-[11px] text-amber-200/60 leading-relaxed">{step.hint}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {claimed ? (
                          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#140c06] border border-[#4a311b] text-xs font-bold text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            已完成领奖
                          </div>
                        ) : completed ? (
                          <button
                            type="button"
                            data-testid={`claim-tutorial-${step.id}`}
                            onClick={() => onClaimTutorialReward(step.id)}
                            className="clash-btn px-4 py-2 rounded-lg bg-gradient-to-b from-emerald-400 to-emerald-600 border border-emerald-950 text-emerald-950 text-xs font-extrabold whitespace-nowrap cursor-pointer"
                          >
                            领取奖励
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid={`go-tutorial-${step.id}`}
                            onClick={() => onExecuteTutorialAction(step.actionTarget)}
                            className="clash-btn px-4 py-2 rounded-lg bg-gradient-to-b from-amber-400 to-amber-600 border border-amber-950 text-amber-950 text-xs font-extrabold whitespace-nowrap cursor-pointer"
                          >
                            {step.actionLabel}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'modes' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredModes.length === 0 ? (
                <div className="col-span-full text-center py-12 text-xs text-amber-200/60">
                  未找到匹配的玩法说明，请更换关键词再试。
                </div>
              ) : (
                filteredModes.map((guide, idx) => (
                  <div
                    key={guide.id}
                    className="rounded-xl bg-[#22160c] border border-[#5c3a1d] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-amber-100">
                          0{idx + 1}. {guide.title}
                        </h3>
                      </div>
                      <div className="text-[11px] font-semibold text-amber-300/80">
                        {guide.unlockRequirement}
                      </div>
                      <p className="text-xs text-amber-100/85 leading-relaxed">{guide.summary}</p>
                      <ul className="space-y-1 text-[11px] text-amber-200/75 leading-relaxed list-disc pl-4">
                        {guide.mechanics.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="pt-2.5 border-t border-[#4a311b] text-[11px] text-emerald-300/90 leading-relaxed">
                      实战技巧：{guide.proTip}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'troops' && (
            <div className="space-y-5">
              {/* Heroes Section */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                  <Crown className="w-4 h-4" />
                  <span>英雄单位（不占兵营人口 · 战中可手动触发大招）</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {heroes.map((hero) => {
                    const unlocked = village.townHallLevel >= hero.unlockTH;
                    return (
                      <div
                        key={hero.type}
                        className="rounded-xl bg-[#1f140b] border border-amber-500/45 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-extrabold text-amber-100">{hero.name}</h3>
                          <span className="text-[11px] font-bold text-amber-300/90 tabular-nums">
                            {unlocked ? '已达到解锁本数' : `需大本营 Lv.${hero.unlockTH}`}
                          </span>
                        </div>
                        <div className="text-xs text-amber-200/80 tabular-nums">
                          {hero.statsSummary}
                        </div>
                        <div className="text-xs text-emerald-200/90 leading-relaxed">
                          大招【{hero.abilityName}】：{hero.abilitySummary}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Troops Section */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                  <Swords className="w-4 h-4" />
                  <span>全部兵种（共 {TROOP_ORDER.length} 种 · 显示你当前的科研实时属性）</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {TROOP_ORDER.map((tType) => {
                    const def = TROOP_CATALOG[tType];
                    const lv = getTroopLevel(village, tType);
                    const stats = getTroopLevelStats(tType, lv);
                    const sprite = getTroopSprite(tType);
                    const isDark = def.trainResource === 'dark_elixir';
                    const unlocked = isDark
                      ? caps.maxDarkBarracksLevel >= (def.darkBarracksLevelRequired ?? 1)
                      : caps.maxBarracksLevel >= def.barracksLevelRequired;

                    return (
                      <div
                        key={tType}
                        className="rounded-xl bg-[#22160c] border border-[#5c3a1d] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg bg-[#140c06] border border-[#4a311b] flex items-center justify-center shrink-0 overflow-hidden">
                            {sprite ? (
                              <img
                                src={sprite.dataUrl}
                                alt={def.name}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 object-contain"
                              />
                            ) : (
                              <span
                                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-white"
                                style={{ backgroundColor: def.color }}
                              >
                                {def.name.slice(0, 1)}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-extrabold text-amber-100 truncate">
                                {def.name}
                              </span>
                              <span className="text-[11px] font-bold text-sky-300 tabular-nums shrink-0">
                                Lv.{lv}
                              </span>
                            </div>
                            <div className="text-[11px] text-amber-300/75 truncate">
                              {def.housingSpace} 人口 · {def.isAir ? '空中单位' : '地面单位'} ·{' '}
                              {unlocked
                                ? '已解锁'
                                : isDark
                                  ? `暗黑营 Lv.${def.darkBarracksLevelRequired ?? 1}`
                                  : `兵营 Lv.${def.barracksLevelRequired}`}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-amber-100/80 leading-relaxed">{def.role}</p>

                        <div className="pt-2 border-t border-[#4a311b] text-[11px] text-amber-200/80 tabular-nums space-y-0.5">
                          <div>
                            生命 {stats.hp} · 秒伤 {stats.dps} · 射程 {def.range}
                          </div>
                          <div className="text-amber-300/75">
                            目标：{formatFavoriteTargetLabel(def.favoriteTarget, def.favoriteMultiplier)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'spells' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                <Flame className="w-4 h-4" />
                <span>战术法术图鉴（法术工厂 Lv.{caps.maxSpellFactoryLevel || 0}）</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {SPELL_ORDER.map((sType) => {
                  const def = SPELL_CATALOG[sType];
                  const lv = getSpellLevel(village, sType);
                  const reqLv = def.spellFactoryLevelRequired ?? 1;
                  const unlocked = caps.maxSpellFactoryLevel >= reqLv;
                  return (
                    <div
                      key={sType}
                      className="rounded-xl bg-[#22160c] border border-[#5c3a1d] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-8 h-8 rounded-lg border border-white/20 flex items-center justify-center shrink-0"
                            style={{ backgroundColor: def.color }}
                          >
                            <Sparkles className="w-4 h-4 text-white" />
                          </span>
                          <div>
                            <h3 className="text-sm font-extrabold text-amber-100">{def.name}</h3>
                            <div className="text-[11px] text-amber-300/75 tabular-nums">
                              当前 Lv.{lv} · 占 {def.housingSpace} 法术格 · 半径 {def.radius} 格
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-amber-200/80 whitespace-nowrap">
                          {unlocked ? '可配制' : `法术工厂 Lv.${reqLv}`}
                        </span>
                      </div>

                      <p className="text-xs text-amber-100/85 leading-relaxed">{def.role}</p>

                      <div className="pt-2 border-t border-[#4a311b] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-amber-200/75 tabular-nums">
                        <span>持续 {def.durationSec}s</span>
                        <span>·</span>
                        <span>配制消耗 {def.brewCostElixir} 圣水</span>
                        {def.healPerSec ? (
                          <>
                            <span>·</span>
                            <span>每秒治疗 {def.healPerSec}</span>
                          </>
                        ) : null}
                        {def.instantDamage ? (
                          <>
                            <span>·</span>
                            <span>雷击伤害 {def.instantDamage}</span>
                          </>
                        ) : null}
                        {def.freezeDurationSec ? (
                          <>
                            <span>·</span>
                            <span>冰冻控制 {def.freezeDurationSec}s</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'buildings' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {BUILDING_CATEGORY_FILTERS.map((f) => {
                  const active = buildingFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBuildingFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-sky-600 text-white'
                          : 'bg-[#1c120a] text-amber-200/80 hover:bg-[#322114] border border-[#5c3a1d]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredBuildings.map((bType) => {
                  const def = BUILDING_CATALOG[bType];
                  const lv1 = getBuildingLevelStats(bType, 1);
                  const minTH = getBuildingMinTH(bType);
                  const maxAtCurTH = getMaxBuildingCount(bType, village.townHallLevel);
                  const sprite = getBuildingSprite(bType);

                  return (
                    <div
                      key={bType}
                      className="rounded-xl bg-[#22160c] border border-[#5c3a1d] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg bg-[#140c06] border border-[#4a311b] flex items-center justify-center shrink-0 overflow-hidden">
                          {sprite ? (
                            <img
                              src={sprite.dataUrl}
                              alt={def.name}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 object-contain"
                            />
                          ) : def.category === 'defense' || def.isTrap ? (
                            <Shield className="w-5 h-5 text-amber-300" />
                          ) : (
                            <Hammer className="w-5 h-5 text-amber-300" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-amber-100 truncate">
                              {def.name}
                            </span>
                            <span className="text-[11px] font-bold text-amber-300/80 tabular-nums shrink-0">
                              {def.size}×{def.size}
                            </span>
                          </div>
                          <div className="text-[11px] text-amber-300/75 tabular-nums">
                            TH{minTH} 解锁 · 本本上限 {maxAtCurTH} 座
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-amber-100/80 leading-relaxed">
                        {def.description}
                      </p>

                      {lv1 && (
                        <div className="pt-2 border-t border-[#4a311b] text-[11px] text-amber-200/80 tabular-nums">
                          {def.isTrap
                            ? `触发半径 ${def.triggerRange ?? 1.5} · ${
                                lv1.trapSpringCapacity
                                  ? `弹飞人口 ${lv1.trapSpringCapacity}`
                                  : `爆炸伤害 ${lv1.trapDamage ?? 0}`
                              }`
                            : lv1.dps
                              ? `Lv.1 生命 ${lv1.hp} · 秒伤 ${lv1.dps} · 射程 ${lv1.range ?? 0}`
                              : `Lv.1 生命 ${lv1.hp} · 最高可升至 Lv.${def.levels.length}`}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#1c120a] border-t border-[#5c3a1d] flex items-center justify-between gap-3 shrink-0 text-xs text-amber-200/70">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-amber-400 shrink-0" />
            <span>可在顶部或工具栏点击「图鉴」随时开启本面板查阅</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-amber-950 font-extrabold cursor-pointer transition-colors"
          >
            回到村庄
          </button>
        </div>
      </div>
    </div>
  );
};
