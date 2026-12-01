import React, { useEffect } from 'react';
import {
  Crosshair,
  FastForward,
  Flag,
  Flame,
  Megaphone,
  Pause,
  Settings,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  buildBattleDeploymentCards,
  type FloatingDamageOverlayItem,
} from '../game/battleLogic';
import { SPELL_CATALOG, TROOP_CATALOG } from '../game/catalog';
import { DarkElixirIcon, ElixirIcon, GoldIcon, StarIcon } from '../game/svgIcons';
import {
  getBattleCardSpriteMapping,
  preloadSpellSprites,
  preloadTroopSprites,
} from '../game/troopAssets';
import type { BattleState, HeroType } from '../game/types';
import {
  getTrialBlessingById,
  getTrialStageById,
  WAR_RELIC_CATALOG,
} from '../game/warRelicsAndTrials';
import { SpellSpriteThumb } from './SpellSpriteThumb';
import { TroopSpriteThumb } from './TroopSpriteThumb';

interface BattleHUDProps {
  battle: BattleState;
  muted: boolean;
  toastMessage: string | null;
  battleSpeed?: 1 | 2;
  floatingDamages?: FloatingDamageOverlayItem[];
  showFloatingDamage?: boolean;
  onToggleFloatingDamage?: () => void;
  onToggleBattleSpeed?: () => void;
  onActivateWarCry?: () => void;
  onSelectCard: (card: BattleState['selectedCard']) => void;
  onSelectCrHandIndex?: (handIndex: number) => void;
  onActivateHeroAbility?: (heroType: HeroType) => void;
  onActivateDualHeroSynergy?: () => void;
  onEndBattle: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onPause: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export const BattleHUD: React.FC<BattleHUDProps> = ({
  battle,
  muted,
  toastMessage,
  battleSpeed = 1,
  floatingDamages = [],
  showFloatingDamage = true,
  onToggleFloatingDamage,
  onToggleBattleSpeed,
  onActivateWarCry,
  onSelectCard,
  onSelectCrHandIndex,
  onActivateHeroAbility,
  onActivateDualHeroSynergy,
  onEndBattle,
  onToggleMute,
  onOpenSettings,
  onPause,
}) => {
  useEffect(() => {
    preloadTroopSprites();
    preloadSpellSprites();
  }, []);

  const availableCards = buildBattleDeploymentCards(battle);
  const momentum = Math.max(0, Math.min(100, Math.floor(battle.momentum ?? 0)));
  const warCryReady = momentum >= 100 && battle.phase !== 'ended';
  const comboCount = battle.comboCount ?? 0;
  const hasGarrison = (battle.enemyGarrison?.length ?? 0) > 0;
  const aliveDefenders = battle.troops.filter(
    (t) => !t.dead && t.defendingTeam && !t.id.startsWith('militia_')
  ).length;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Real-time Floating Damage Numbers Layer */}
      {showFloatingDamage && (
        <div
          data-testid="battle-floating-damage-layer"
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        >
          {floatingDamages.map((item) => (
            <span
              key={item.id}
              data-testid="floating-damage-item"
              data-kind={item.kind}
              style={{
                left: `${item.screenX}px`,
                top: `${item.screenY}px`,
                opacity: item.alpha,
                color: item.color,
                transform: `translate(-50%, -50%) scale(${item.scale})`,
                textShadow:
                  '0 2px 0 #140c06, -1.5px -1.5px 0 #140c06, 1.5px -1.5px 0 #140c06, -1.5px 1.5px 0 #140c06, 1.5px 1.5px 0 #140c06, 0 0 10px rgba(250, 204, 21, 0.6)',
              }}
              className="absolute font-black text-base tracking-tight tabular-nums whitespace-nowrap select-none will-change-transform"
            >
              {item.text}
            </span>
          ))}
        </div>
      )}

      {/* Top Row: Target & Timer | Stars & Destruction | Loot & Controls */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        {/* Top-Left: Target Name & Clock */}
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#2a1c11]/92 border-2 border-[#7c5329] shadow-[0_4px_0_#140c06]">
          <div className="leading-tight">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-extrabold text-amber-200">{battle.targetName}</span>
              {battle.isFriendlyChallenge && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-900/90 border border-emerald-500/60 text-emerald-200 font-extrabold whitespace-nowrap">
                  友谊战自测 · 零损耗
                </span>
              )}
              {battle.isClanWar && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-red-900/90 border border-amber-400/60 text-amber-200 font-extrabold whitespace-nowrap">
                  部落对战 · #{battle.clanWarTargetRank ?? 1}号据点
                </span>
              )}
              {battle.isTrial && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-900/90 border border-purple-400/60 text-purple-200 font-extrabold whitespace-nowrap">
                  天启试炼 · 零损
                </span>
              )}
              {battle.isExpedition && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-900/90 border border-indigo-400/60 text-indigo-200 font-extrabold whitespace-nowrap">
                  肉鸽远征 · 战损继承
                </span>
              )}
              {battle.isTroopBattleMode && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-900/90 border border-rose-400/60 text-rose-100 font-extrabold whitespace-nowrap">
                  ⚔️ 皇室双桥对战 · 零损耗
                </span>
              )}
            </div>
            <div className="text-[11px] font-bold text-amber-300/80 tabular-nums">
              {battle.isTroopBattleMode
                ? battle.crOvertime
                  ? `突然死亡加时 ${formatClock(battle.timeRemainingSec)}`
                  : `对决剩余 ${formatClock(battle.timeRemainingSec)}`
                : battle.phase === 'scouting'
                  ? `侦察准备 ${Math.ceil(battle.scoutTimeSec)}s`
                  : `战斗剩余 ${formatClock(battle.timeRemainingSec)}`}
              {battle.equippedRelicId &&
                ` · 圣物：${WAR_RELIC_CATALOG[battle.equippedRelicId].name} Lv.${battle.equippedRelicLevel ?? 1}`}
              {battle.isTrial &&
                ` · 词缀：${getTrialStageById(battle.trialStageId)?.modifierTitle ?? ''}${
                  battle.trialBlessing ? ` · 赐福：${getTrialBlessingById(battle.trialBlessing)?.name}` : ''
                }`}
              {battle.isTroopBattleMode && ' · 双岸过桥对推'}
            </div>
          </div>
        </div>

        {/* Top-Center: Crown Scoreboard (CR Mode) or Destruction % & 3 Stars */}
        {battle.isTroopBattleMode ? (
          <div
            data-testid="cr-crown-scoreboard"
            className={`flex flex-col items-center px-4 py-1.5 rounded-2xl border-2 shadow-[0_4px_0_#140c06] ${
              battle.crOvertime
                ? 'bg-[#36111c]/95 border-rose-400'
                : 'bg-[#2a1c11]/92 border-amber-500'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm sm:text-base font-black tabular-nums">
              <span className="text-sky-300">蓝方 👑 {battle.crPlayerCrowns ?? 0}</span>
              <span className="text-amber-300/70">:</span>
              <span className="text-rose-300">{battle.crEnemyCrowns ?? 0} 👑 红方</span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              {battle.crOvertime && (
                <span
                  data-testid="cr-overtime-badge"
                  className="px-1.5 py-0.2 rounded bg-rose-600/85 text-white text-[10px] font-black animate-pulse"
                >
                  ⚡ 突然死亡加时赛
                </span>
              )}
              {battle.crDoubleElixir && (
                <span
                  data-testid="cr-double-elixir-badge"
                  className="px-1.5 py-0.2 rounded bg-fuchsia-700/85 text-fuchsia-100 text-[10px] font-black"
                >
                  💧 2× 双倍圣水
                </span>
              )}
              {!battle.crOvertime && !battle.crDoubleElixir && (
                <span className="text-[10px] font-bold text-amber-200/80 tabular-nums">
                  破公主塔 +1 冠 · 破国王塔 3 冠胜
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center px-5 py-2 rounded-2xl bg-[#2a1c11]/92 border-2 border-amber-600 shadow-[0_4px_0_#140c06]">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((s) => (
                <StarIcon key={s} filled={battle.stars >= s} className="w-6 h-6" />
              ))}
            </div>
            <div className="text-base font-extrabold text-amber-100 tabular-nums mt-0.5">
              摧毁度 {battle.destructionPercent}%
            </div>
          </div>
        )}

        {/* Top-Right: Looted Gold/Elixir/Dark + End Battle + Audio/Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#2a1c11]/92 border-2 border-[#7c5329] shadow-[0_4px_0_#140c06] tabular-nums">
            <span className="flex items-center gap-1 text-sm font-extrabold text-amber-200">
              <GoldIcon className="w-4 h-4" />
              {battle.lootGold}
            </span>
            <span className="flex items-center gap-1 text-sm font-extrabold text-fuchsia-200">
              <ElixirIcon className="w-4 h-4" />
              {battle.lootElixir}
            </span>
            {((battle.totalLootDarkElixir ?? 0) > 0 || (battle.lootDarkElixir ?? 0) > 0) && (
              <span className="flex items-center gap-1 text-sm font-extrabold text-purple-200">
                <DarkElixirIcon className="w-4 h-4" />
                {battle.lootDarkElixir ?? 0}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onEndBattle();
            }}
            className="clash-btn px-3.5 py-2 rounded-xl bg-red-700 border-2 border-red-950 shadow-[0_4px_0_#450a0a] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Flag className="w-4 h-4" />
            结束战斗
          </button>

          <div
            aria-label="战斗系统控制"
            className="flex items-center gap-0.5 p-1 rounded-xl bg-[#2a1c11]/92 border-2 border-[#7c5329] shadow-[0_4px_0_#140c06]"
          >
            {onToggleBattleSpeed && (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="battle-speed-toggle-btn"
                  aria-pressed={battleSpeed === 2}
                  aria-label={`切换战斗倍速，当前 ${battleSpeed} 倍速`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleBattleSpeed();
                  }}
                  className={`h-8 px-2.5 rounded-lg text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap tabular-nums transition-colors ${
                    battleSpeed === 2
                      ? 'bg-amber-400 text-amber-950'
                      : 'hover:bg-white/10 text-amber-100'
                  }`}
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>{battleSpeed}×</span>
                </button>
                <div className="w-px h-5 bg-amber-200/15" aria-hidden="true" />
              </>
            )}

            {onToggleFloatingDamage && (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="toggle-damage-numbers-btn"
                  aria-pressed={showFloatingDamage}
                  aria-label={showFloatingDamage ? '关闭实时伤害数字' : '开启实时伤害数字'}
                  title={showFloatingDamage ? '伤害飘字：开' : '伤害飘字：关'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleFloatingDamage();
                  }}
                  className={`h-8 px-2 rounded-lg text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    showFloatingDamage
                      ? 'bg-amber-500/20 text-yellow-300'
                      : 'hover:bg-white/10 text-amber-200/60'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>飘字</span>
                </button>
                <div className="w-px h-5 bg-amber-200/15" aria-hidden="true" />
              </>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? '取消静音' : '静音'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-8 h-8 rounded-lg hover:bg-white/10 text-amber-100 flex items-center justify-center cursor-pointer transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <div className="w-px h-5 bg-amber-200/15" aria-hidden="true" />

            <button
              type="button"
              tabIndex={-1}
              aria-label="打开设置"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              className="w-8 h-8 rounded-lg hover:bg-white/10 text-amber-100 flex items-center justify-center cursor-pointer transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>

            <div className="w-px h-5 bg-amber-200/15" aria-hidden="true" />

            <button
              type="button"
              tabIndex={-1}
              aria-label="暂停战斗"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-8 h-8 rounded-lg hover:bg-white/10 text-amber-100 flex items-center justify-center cursor-pointer transition-colors"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Combat Status Strip & Banners */}
      <div className="relative z-10 flex flex-col items-center gap-1.5 pointer-events-none">
        {(hasGarrison || (battle.defenseOverdriveTimer ?? 0) > 0 || comboCount >= 2) && (
          <div className="flex items-center gap-2 flex-wrap justify-center">
            {hasGarrison && (
              <div
                data-testid="battle-garrison-status"
                className={`px-3 py-1 rounded-lg border text-[11px] font-extrabold flex items-center gap-1.5 shadow-md ${
                  !battle.enemyGarrisonReleased
                    ? 'bg-[#2a1c11]/92 border-amber-600/80 text-amber-200'
                    : aliveDefenders > 0
                      ? 'bg-red-950/92 border-red-500 text-red-100'
                      : 'bg-emerald-950/90 border-emerald-500/80 text-emerald-200'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {!battle.enemyGarrisonReleased
                    ? `守军埋伏 (${battle.enemyGarrison?.length ?? 0}队)`
                    : aliveDefenders > 0
                      ? `守军交战中 · 余 ${aliveDefenders}`
                      : '敌方守军已肃清'}
                </span>
              </div>
            )}

            {(battle.defenseOverdriveTimer ?? 0) > 0 && (
              <div className="px-3 py-1 rounded-lg bg-orange-950/95 border border-orange-400 text-orange-100 text-[11px] font-extrabold flex items-center gap-1 shadow-md tabular-nums">
                <Flame className="w-3.5 h-3.5 text-orange-300 shrink-0" />
                <span>核心超载 {Math.ceil(battle.defenseOverdriveTimer ?? 0)}s</span>
              </div>
            )}

            {comboCount >= 2 && (
              <div
                data-testid="battle-combo-badge"
                className="px-3 py-1 rounded-lg bg-amber-950/95 border border-yellow-400 text-yellow-200 text-[11px] font-black tabular-nums shadow-md"
              >
                🔥 连破 ×{comboCount}
              </div>
            )}
          </div>
        )}

        {battle.combatBanner && (
          <div
            data-testid="battle-combat-banner"
            className={`px-4 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-black shadow-lg ${
              battle.combatBanner.tone === 'warning'
                ? 'bg-red-950/95 border-orange-400 text-orange-100'
                : battle.combatBanner.tone === 'surge'
                  ? 'bg-amber-950/95 border-yellow-300 text-yellow-100'
                  : battle.combatBanner.tone === 'gold'
                    ? 'bg-[#2a1c11]/95 border-amber-400 text-amber-200'
                    : 'bg-purple-950/95 border-fuchsia-400 text-fuchsia-100'
            }`}
          >
            {battle.combatBanner.text}
          </div>
        )}

        {toastMessage && (
          <div className="px-5 py-2 rounded-xl bg-[#1c130b]/95 border-2 border-red-500 text-amber-100 text-sm font-bold shadow-lg">
            {toastMessage}
          </div>
        )}
      </div>

      {/* Bottom Deployment Dock */}
      {battle.isTroopBattleMode ? (
        (() => {
          const elixir = battle.crPlayerElixir ?? 0;
          const maxElixir = battle.crMaxElixir ?? 10;
          const hand = battle.crHand ?? [];
          const nextCard = battle.crNextCard ?? null;
          const selectedIdx = battle.crSelectedHandIndex ?? 0;
          const activeCard = hand[selectedIdx] ?? null;

          const kingAliveOnField =
            battle.heroKingDeployed &&
            !battle.heroKingAbilityUsed &&
            battle.troops.some(
              (t) => !t.dead && t.isHero && !t.defendingTeam && t.heroKind === 'barbarian_king'
            );
          const queenAliveOnField =
            battle.heroQueenDeployed &&
            !battle.heroQueenAbilityUsed &&
            battle.troops.some(
              (t) => !t.dead && t.isHero && !t.defendingTeam && t.heroKind === 'archer_queen'
            );

          const renderCrCardMeta = (card: NonNullable<typeof activeCard>) => {
            if (card.kind === 'hero') {
              return {
                name: card.heroType === 'archer_queen' ? '弓箭女皇' : '野蛮人之王',
                role: card.heroType === 'archer_queen' ? '远程英雄，可点蓝方区域出战' : '重装英雄，可点蓝方区域出战',
                selectedCard: { kind: 'hero' as const, heroType: card.heroType },
              };
            }
            if (card.kind === 'spell') {
              return {
                name: SPELL_CATALOG[card.type].name,
                role: `${SPELL_CATALOG[card.type].role}（点击战场任意位置释放）`,
                selectedCard: { kind: 'spell' as const, type: card.type },
              };
            }
            const tInfo = TROOP_CATALOG[card.type];
            return {
              name: card.spawnCount > 1 ? `${tInfo.name}×${card.spawnCount}` : tInfo.name,
              role:
                card.type === 'hog_rider'
                  ? '跃河突击 · 可跳过河道直取防御塔（点蓝方草地部署）'
                  : card.type === 'balloon' || card.type === 'minion'
                    ? '空中单位 · 可飞跃河道作战（点蓝方草地部署）'
                    : `${tInfo.role}（点击蓝方半场或破塔推进区过桥突击）`,
              selectedCard: { kind: 'troop' as const, type: card.type },
            };
          };

          const activeMeta = activeCard ? renderCrCardMeta(activeCard) : null;

          return (
            <div className="relative z-10 flex flex-col items-center gap-2" data-testid="cr-battle-dock">
              {activeCard && activeMeta && (
                <div className="px-3.5 py-1 rounded-lg bg-[#1c130b]/92 border border-fuchsia-500/50 text-[11px] font-bold text-amber-200">
                  已选 [{selectedIdx + 1}] {activeMeta.name}（💧 {activeCard.cost} 圣水）· {activeMeta.role}
                </div>
              )}

              <div className="pointer-events-auto flex flex-col gap-2 px-3.5 py-2.5 rounded-2xl bg-[#2a1c11]/95 border-2 border-[#7c5329] shadow-[0_6px_0_#140c06] max-w-full">
                {/* 10-Elixir Bar */}
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1 shrink-0">
                    <ElixirIcon className="w-4 h-4" />
                    <span
                      data-testid="cr-elixir-value"
                      className="text-xs sm:text-sm font-black text-fuchsia-200 tabular-nums min-w-[46px]"
                    >
                      {Math.floor(elixir)} / {maxElixir}
                    </span>
                  </div>
                  <div
                    data-testid="cr-elixir-bar"
                    className="relative flex-1 h-3.5 rounded-full bg-[#150c18] border border-fuchsia-800/80 overflow-hidden"
                  >
                    <div
                      className={`h-full transition-all duration-100 ${
                        battle.crDoubleElixir
                          ? 'bg-gradient-to-r from-fuchsia-500 via-pink-400 to-amber-300'
                          : 'bg-gradient-to-r from-purple-600 via-fuchsia-500 to-pink-400'
                      }`}
                      style={{ width: `${Math.min(100, (elixir / maxElixir) * 100)}%` }}
                    />
                    {/* Pip Dividers 1..9 */}
                    <div className="absolute inset-0 flex pointer-events-none">
                      {Array.from({ length: maxElixir }).map((_, i) => (
                        <div
                          key={i}
                          className={`flex-1 ${i < maxElixir - 1 ? 'border-r border-black/45' : ''}`}
                        />
                      ))}
                    </div>
                  </div>
                  {battle.crDoubleElixir && (
                    <span className="text-[10px] font-black text-amber-300 bg-fuchsia-900/90 border border-fuchsia-400/70 px-1.5 py-0.5 rounded shrink-0">
                      2×
                    </span>
                  )}
                </div>

                {/* 4-Card Hand + Next Card + Live Hero Abilities */}
                <div className="flex items-end gap-2.5 overflow-x-auto pb-0.5">
                  {hand.map((card, idx) => {
                    const meta = renderCrCardMeta(card);
                    const spriteMapping = getBattleCardSpriteMapping(meta.selectedCard, false);
                    const isSelected = selectedIdx === idx;
                    const affordable = elixir + 0.0001 >= card.cost;

                    return (
                      <button
                        key={`${card.id}_${idx}`}
                        type="button"
                        data-testid={`cr-hand-card-${idx}`}
                        data-selected={isSelected ? 'true' : 'false'}
                        data-affordable={affordable ? 'true' : 'false'}
                        aria-pressed={isSelected}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSelectCrHandIndex?.(idx);
                        }}
                        className={`relative flex flex-col items-center gap-1 p-1.5 rounded-xl border-2 min-w-[78px] sm:min-w-[86px] transition-all duration-150 cursor-pointer shrink-0 ${
                          isSelected
                            ? 'bg-[#462916] border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.65)] -translate-y-1 scale-[1.03]'
                            : affordable
                              ? 'bg-[#352214] border-[#7c5329] hover:border-amber-400 hover:-translate-y-0.5'
                              : 'bg-[#21150d] border-[#422b18] opacity-65 hover:opacity-90'
                        }`}
                      >
                        <span className="absolute top-1 left-1.5 text-[10px] font-extrabold text-amber-200/90 tabular-nums">
                          [{idx + 1}]
                        </span>
                        <span
                          className={`absolute top-1 right-1 px-1.5 py-0.2 rounded-full text-[10px] font-black tabular-nums border ${
                            affordable
                              ? 'bg-fuchsia-700 border-fuchsia-300 text-white'
                              : 'bg-stone-800 border-stone-600 text-stone-300'
                          }`}
                        >
                          {card.cost}
                        </span>

                        <div
                          className={`w-12 h-12 rounded-lg border flex items-center justify-center mt-2 overflow-hidden ${
                            spriteMapping.frameBgClass
                          } ${affordable ? 'border-amber-500/50' : 'border-stone-700 grayscale'}`}
                        >
                          {card.kind === 'hero' ? (
                            <img
                              src={spriteMapping.imageUrl}
                              alt={meta.name}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 object-contain select-none"
                            />
                          ) : card.kind === 'spell' ? (
                            <SpellSpriteThumb
                              type={card.type}
                              alt={meta.name}
                              className="w-10 h-10"
                              imgClassName={spriteMapping.scaleClass}
                              objectPosition={spriteMapping.objectPosition}
                            />
                          ) : (
                            <TroopSpriteThumb
                              type={card.type}
                              alt={meta.name}
                              className="w-10 h-10"
                              imgClassName={spriteMapping.scaleClass}
                              objectPosition={spriteMapping.objectPosition}
                            />
                          )}
                        </div>

                        <span className="text-[11px] font-extrabold text-amber-100 whitespace-nowrap leading-tight">
                          {meta.name}
                        </span>
                      </button>
                    );
                  })}

                  {/* Next Card Preview */}
                  {nextCard &&
                    (() => {
                      const nextMeta = renderCrCardMeta(nextCard);
                      const nextSprite = getBattleCardSpriteMapping(nextMeta.selectedCard, false);
                      return (
                        <div
                          data-testid="cr-next-card"
                          className="flex flex-col items-center justify-center gap-1 pl-2.5 ml-0.5 border-l border-[#6e4723]/70 shrink-0"
                        >
                          <span className="text-[10px] font-extrabold text-amber-300/80">下一张</span>
                          <div
                            className={`relative w-11 h-11 rounded-lg border border-[#5c3a1d] flex items-center justify-center overflow-hidden opacity-90 ${nextSprite.frameBgClass}`}
                          >
                            <span className="absolute top-0.5 right-0.5 px-1 rounded-full bg-fuchsia-800/90 text-[9px] font-black text-white tabular-nums">
                              {nextCard.cost}
                            </span>
                            {nextCard.kind === 'hero' ? (
                              <img
                                src={nextSprite.imageUrl}
                                alt={nextMeta.name}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 object-contain select-none"
                              />
                            ) : nextCard.kind === 'spell' ? (
                              <SpellSpriteThumb
                                type={nextCard.type}
                                alt={nextMeta.name}
                                className="w-9 h-9"
                                imgClassName={nextSprite.scaleClass}
                                objectPosition={nextSprite.objectPosition}
                              />
                            ) : (
                              <TroopSpriteThumb
                                type={nextCard.type}
                                alt={nextMeta.name}
                                className="w-9 h-9"
                                imgClassName={nextSprite.scaleClass}
                                objectPosition={nextSprite.objectPosition}
                              />
                            )}
                          </div>
                          <span className="text-[10px] font-bold text-amber-200/80 whitespace-nowrap max-w-[68px] truncate">
                            {nextMeta.name}
                          </span>
                        </div>
                      );
                    })()}

                  {/* Active Hero Skill Triggers */}
                  {(kingAliveOnField || queenAliveOnField) && (
                    <div className="flex flex-col gap-1.5 pl-2.5 border-l border-[#6e4723]/70 shrink-0">
                      {kingAliveOnField && (
                        <button
                          type="button"
                          data-testid="cr-hero-ability-king"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onActivateHeroAbility?.('barbarian_king');
                          }}
                          className="clash-btn px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-yellow-300 to-amber-500 border-2 border-yellow-100 text-amber-950 text-[11px] font-black whitespace-nowrap cursor-pointer shadow-[0_2px_0_#78350f]"
                        >
                          [H] 蛮王铁拳
                        </button>
                      )}
                      {queenAliveOnField && (
                        <button
                          type="button"
                          data-testid="cr-hero-ability-queen"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onActivateHeroAbility?.('archer_queen');
                          }}
                          className="clash-btn px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-purple-300 to-fuchsia-500 border-2 border-fuchsia-100 text-fuchsia-950 text-[11px] font-black whitespace-nowrap cursor-pointer shadow-[0_2px_0_#701a75]"
                        >
                          [J] 女皇披风
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()
      ) : (
      <div className="relative z-10 flex flex-col items-center gap-2">
        {battle.selectedCard && (
          <div className="px-3.5 py-1 rounded-lg bg-[#1c130b]/92 border border-amber-700/70 text-[11px] font-bold text-amber-200">
            {battle.selectedCard.kind === 'flare'
              ? '集火信号弹 [F] · 点击战场任意目标，牵引 11 格内友军强攻并提速 +25%'
              : battle.selectedCard.kind === 'hero'
                ? battle.selectedCard.heroType === 'archer_queen'
                  ? !battle.heroQueenDeployed
                    ? `弓箭女皇 Lv.${battle.heroQueenLevel ?? 1} · 远程王牌（点击红色禁区外草地出战）`
                    : !battle.heroQueenAbilityUsed
                      ? '皇家披风就绪 · 点击技能卡或按 J 键隐身回血并召唤弓箭手！'
                      : '弓箭女皇正在后排持续输出'
                  : !battle.heroKingDeployed
                    ? `野蛮人之王 Lv.${battle.heroKingLevel ?? 1} · 王牌英雄（点击红色禁区外草地出战）`
                    : !battle.heroKingAbilityUsed
                      ? '铁拳出击就绪 · 点击下方技能卡或按 H 键瞬间回血、狂暴并召唤近卫！'
                      : '野蛮人之王正在前线作战'
                : battle.selectedCard.kind === 'troop'
                  ? `${TROOP_CATALOG[battle.selectedCard.type].name} · ${TROOP_CATALOG[battle.selectedCard.type].role}（点击或长按草地连续部署）`
                  : battle.selectedCard.kind === 'reinforcement'
                    ? `援军 · ${TROOP_CATALOG[battle.selectedCard.type].name}（部落联盟支援 +15% 战力 · 点击或长按连续部署）`
                    : `${SPELL_CATALOG[battle.selectedCard.type].name} · ${SPELL_CATALOG[battle.selectedCard.type].role}（点击战场任意位置释放）`}
          </div>
        )}

        <div className="pointer-events-auto flex items-end gap-2.5 px-3.5 pt-3 pb-2.5 rounded-2xl bg-[#2a1c11]/95 border-2 border-[#7c5329] shadow-[0_6px_0_#140c06] overflow-x-auto max-w-full">
          {availableCards.map((item) => {
            const { card, depleted, isSelected, isReinforcement, isHero, isHeroAbility, heroLevel } = item;
            const isSpell = card.kind === 'spell';
            const spriteMapping = getBattleCardSpriteMapping(card, isHeroAbility);
            const slotKey =
              card.kind === 'hero'
                ? `hero-${card.heroType}`
                : card.kind === 'flare'
                  ? 'flare'
                  : `${card.kind}-${card.type}`;

            const handleCardClick = () => {
              if (depleted) return;
              if (isHeroAbility && card.kind === 'hero') {
                onActivateHeroAbility?.(card.heroType);
              } else {
                onSelectCard(card);
              }
            };

            return (
              <div
                key={slotKey}
                data-testid={`battle-card-slot-${slotKey}`}
                data-selected={isSelected ? 'true' : 'false'}
                data-depleted={depleted ? 'true' : 'false'}
                className="flex flex-col items-center gap-1.5 shrink-0"
              >
                {/* Individual Sprite Icon Framed Above Deployment Button */}
                <div
                  data-testid={`battle-card-icon-${slotKey}`}
                  onClick={handleCardClick}
                  aria-hidden="true"
                  className={`relative w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-xl border-2 overflow-hidden flex items-center justify-center transition-all duration-150 ${
                    spriteMapping.frameBgClass
                  } ${
                    depleted
                      ? 'border-[#3d2612] grayscale opacity-40 cursor-not-allowed'
                      : isHeroAbility
                        ? 'border-yellow-300 shadow-[0_0_22px_rgba(250,204,21,0.85),0_4px_0_#78350f] -translate-y-1.5 scale-105 cursor-pointer ring-2 ring-yellow-400/70'
                        : isSelected
                          ? `${spriteMapping.selectedBorderClass} ${spriteMapping.selectedHaloClass} -translate-y-1.5 scale-105 cursor-pointer`
                          : isHero
                            ? 'border-amber-400 hover:border-yellow-200 hover:-translate-y-0.5 shadow-[0_3px_0_#78350f] cursor-pointer'
                            : isReinforcement
                              ? 'border-sky-500/80 hover:border-sky-300 hover:-translate-y-0.5 shadow-[0_3px_0_#0c1e33] cursor-pointer'
                              : isSpell
                                ? 'border-purple-500/70 hover:border-fuchsia-300 hover:-translate-y-0.5 shadow-[0_3px_0_#1e0e2b] cursor-pointer'
                                : 'border-[#6e4723] hover:border-amber-400 hover:-translate-y-0.5 shadow-[0_3px_0_#140c06] cursor-pointer'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 z-10 text-[10px] font-extrabold text-amber-200/90 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    [{item.keyLabel}]
                  </span>

                  <span
                    className={`absolute top-0.5 right-1 z-10 text-[11px] font-extrabold tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                      depleted ? 'text-stone-400' : isHero ? 'text-yellow-300' : 'text-white'
                    }`}
                  >
                    {isHeroAbility ? '技能' : isHero ? `Lv.${heroLevel ?? 1}` : `×${item.count}`}
                  </span>

                  {card.kind === 'hero' ? (
                    <img
                      src={spriteMapping.imageUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 sm:w-12 sm:h-12 pt-1.5 object-contain select-none"
                    />
                  ) : card.kind === 'spell' ? (
                    <SpellSpriteThumb
                      type={card.type}
                      alt={item.name}
                      className="w-11 h-11 sm:w-12 sm:h-12 pt-1.5"
                      imgClassName={spriteMapping.scaleClass}
                      objectPosition={spriteMapping.objectPosition}
                    />
                  ) : card.kind === 'flare' ? (
                    <Crosshair className="w-7 h-7 text-orange-300 pt-1" />
                  ) : (
                    <TroopSpriteThumb
                      type={card.type}
                      alt={item.name}
                      className="w-11 h-11 sm:w-12 sm:h-12 pt-1.5"
                      imgClassName={spriteMapping.scaleClass}
                      objectPosition={spriteMapping.objectPosition}
                    />
                  )}

                  {isSelected && !depleted && (
                    <div
                      className={`absolute inset-x-0 bottom-0 h-1 ${
                        isHero
                          ? 'bg-yellow-300'
                          : isReinforcement
                            ? 'bg-sky-300'
                            : isSpell
                              ? 'bg-fuchsia-300'
                              : 'bg-amber-300'
                      }`}
                    />
                  )}
                </div>

                {/* Deployment Action Button Directly Below Icon */}
                <button
                  type="button"
                  data-testid={`battle-card-btn-${slotKey}`}
                  disabled={depleted}
                  aria-pressed={isSelected}
                  aria-label={`${isReinforcement ? '援军 ' : ''}${item.name}，${
                    depleted ? (isHero ? '已释放' : '已耗尽') : isHeroAbility ? '点击释放技能' : `剩余 ${item.count}`
                  }`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleCardClick();
                  }}
                  className={`clash-btn min-w-[78px] px-2.5 py-1.5 rounded-xl border-2 flex flex-col items-center justify-center leading-tight cursor-pointer ${
                    depleted
                      ? 'bg-[#1c120a] border-[#3d2612] text-stone-400 opacity-50 cursor-not-allowed'
                      : isHeroAbility
                        ? 'bg-gradient-to-b from-yellow-300 to-amber-500 border-yellow-100 text-amber-950 shadow-[0_3px_0_#78350f]'
                        : isSelected
                          ? isHero
                            ? 'bg-amber-400 border-yellow-100 text-amber-950 shadow-[0_3px_0_#78350f]'
                            : isReinforcement
                              ? 'bg-sky-400 border-sky-100 text-sky-950 shadow-[0_3px_0_#075985]'
                              : isSpell
                                ? 'bg-fuchsia-400 border-fuchsia-100 text-fuchsia-950 shadow-[0_3px_0_#701a75]'
                                : 'bg-amber-400 border-amber-100 text-amber-950 shadow-[0_3px_0_#78350f]'
                          : isHero
                            ? 'bg-gradient-to-b from-amber-700 to-amber-900 border-amber-400 text-amber-100 hover:border-yellow-200 shadow-[0_3px_0_#451a03]'
                            : isReinforcement
                              ? 'bg-[#173049] border-sky-500/80 text-sky-100 hover:border-sky-300 shadow-[0_3px_0_#0c1e33]'
                              : isSpell
                                ? 'bg-[#2e1842] border-purple-500/80 text-fuchsia-100 hover:border-fuchsia-300 shadow-[0_3px_0_#1a0b26]'
                                : 'bg-[#3a2717] border-[#6e4723] text-amber-100 hover:border-amber-400 shadow-[0_3px_0_#140c06]'
                  }`}
                >
                  <span className="text-[11px] font-extrabold whitespace-nowrap">
                    {isReinforcement ? `援·${item.name}` : item.name}
                  </span>
                  <span
                    className={`text-[10px] font-bold whitespace-nowrap tabular-nums ${
                      depleted
                        ? 'text-stone-500'
                        : isSelected || isHeroAbility
                          ? 'opacity-90'
                          : 'text-amber-200/80'
                    }`}
                  >
                    {depleted
                      ? isHero
                        ? '已结束'
                        : '已耗尽'
                      : isHeroAbility
                        ? '★ 点击释放'
                        : isSelected
                          ? '▶ 部署中'
                          : isHero
                            ? '王牌待命'
                            : `剩余 ×${item.count}`}
                  </span>
                </button>
              </div>
            );
          })}

          {/* Tactical Target Flare Button */}
          {(() => {
            const flareCd = Math.ceil(battle.flareCooldownSec ?? 0);
            const flareReady = flareCd <= 0;
            const flareSelected = battle.selectedCard?.kind === 'flare';
            return (
              <div
                data-testid="battle-card-slot-flare"
                className="flex flex-col items-center gap-1.5 shrink-0 pl-1.5 border-l border-[#6e4723]/60"
              >
                <div
                  onClick={() => {
                    if (flareReady) onSelectCard(flareSelected ? null : { kind: 'flare' });
                  }}
                  aria-hidden="true"
                  className={`relative w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-xl border-2 flex items-center justify-center transition-all duration-150 ${
                    !flareReady
                      ? 'bg-[#1a1008] border-[#3d2612] text-stone-400 opacity-55 cursor-not-allowed'
                      : flareSelected
                        ? 'bg-orange-950 border-orange-300 shadow-[0_0_18px_rgba(251,146,60,0.75)] -translate-y-1.5 scale-105 cursor-pointer text-orange-200'
                        : 'bg-[#2b180b] border-orange-500/80 hover:border-orange-300 hover:-translate-y-0.5 text-orange-300 cursor-pointer'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 text-[10px] font-extrabold text-amber-200/90">
                    [F]
                  </span>
                  <Crosshair className="w-7 h-7" />
                </div>
                <button
                  type="button"
                  data-testid="battle-flare-btn"
                  disabled={!flareReady}
                  aria-pressed={flareSelected}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (flareReady) onSelectCard(flareSelected ? null : { kind: 'flare' });
                  }}
                  className={`clash-btn min-w-[78px] px-2.5 py-1.5 rounded-xl border-2 flex flex-col items-center justify-center leading-tight whitespace-nowrap ${
                    !flareReady
                      ? 'bg-[#1c120a] border-[#3d2612] text-stone-400 opacity-55 cursor-not-allowed'
                      : flareSelected
                        ? 'bg-orange-400 border-orange-100 text-orange-950 shadow-[0_3px_0_#7c2d12] cursor-pointer'
                        : 'bg-[#3d1e0c] border-orange-500/80 text-orange-100 hover:border-orange-300 shadow-[0_3px_0_#140c06] cursor-pointer'
                  }`}
                >
                  <span className="text-[11px] font-extrabold">集火信号</span>
                  <span className="text-[10px] font-bold tabular-nums">
                    {!flareReady ? `冷却 ${flareCd}s` : flareSelected ? '▶ 点击瞄准' : '随时转火'}
                  </span>
                </button>
              </div>
            );
          })()}

          {/* War Cry Momentum Button */}
          {onActivateWarCry && (
            <div
              data-testid="battle-card-slot-warcry"
              className="flex flex-col items-center gap-1.5 shrink-0 pl-1.5 border-l border-[#6e4723]/60"
            >
              <div
                onClick={() => {
                  if (warCryReady) onActivateWarCry();
                }}
                aria-hidden="true"
                className={`relative w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-xl border-2 overflow-hidden flex items-center justify-center transition-all duration-150 ${
                  warCryReady
                    ? 'bg-gradient-to-b from-amber-500 to-orange-700 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.85)] -translate-y-1.5 scale-105 cursor-pointer text-yellow-50'
                    : 'bg-[#22150c] border-[#52341b] text-amber-300/75 cursor-not-allowed'
                }`}
              >
                <span className="absolute top-0.5 left-1 z-10 text-[10px] font-extrabold text-amber-200/90">
                  [G]
                </span>
                <span className="absolute top-0.5 right-1 z-10 text-[10px] font-extrabold tabular-nums text-yellow-200">
                  {momentum}%
                </span>
                <Megaphone className="w-6 h-6 pt-1 z-10" />
                <div
                  className="absolute inset-x-0 bottom-0 bg-amber-400/30 transition-all duration-200"
                  style={{ height: `${momentum}%` }}
                />
              </div>
              <button
                type="button"
                data-testid="battle-warcry-btn"
                disabled={!warCryReady}
                aria-label={`全军战吼，当前战意 ${momentum}%`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onActivateWarCry();
                }}
                className={`clash-btn min-w-[78px] px-2.5 py-1.5 rounded-xl border-2 flex flex-col items-center justify-center leading-tight whitespace-nowrap ${
                  warCryReady
                    ? 'bg-gradient-to-b from-yellow-300 to-amber-500 border-yellow-100 text-amber-950 shadow-[0_3px_0_#78350f] cursor-pointer'
                    : 'bg-[#1c120a] border-[#3d2612] text-stone-400 opacity-70 cursor-not-allowed'
                }`}
              >
                <span className="text-[11px] font-extrabold">全军战吼</span>
                <span className="text-[10px] font-bold tabular-nums">
                  {warCryReady ? '📣 点击爆发' : `蓄力 ${momentum}%`}
                </span>
              </button>
            </div>
          )}

          {/* Dual Hero Synergy Ultimate Widget */}
          {battle.hasHeroKing && battle.hasHeroQueen && onActivateDualHeroSynergy && (
            (() => {
              const charge = Math.floor(battle.dualHeroSynergyCharge ?? 0);
              const ready = charge >= 100 && battle.phase === 'fighting';
              const activeSec = battle.dualHeroSynergyActiveTimer ?? 0;
              const isActive = activeSec > 0;

              return (
                <div
                  data-testid="battle-card-slot-dual-synergy"
                  className="flex flex-col items-center gap-1.5 shrink-0 pl-1.5 border-l border-[#6e4723]/60"
                >
                  <div
                    onClick={() => {
                      if (ready) onActivateDualHeroSynergy();
                    }}
                    aria-hidden="true"
                    className={`relative w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-xl border-2 overflow-hidden flex items-center justify-center transition-all duration-150 ${
                      isActive
                        ? 'bg-gradient-to-b from-purple-900 to-amber-900 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.9)] scale-105 ring-2 ring-yellow-400/80 animate-pulse text-yellow-200'
                        : ready
                          ? 'bg-gradient-to-b from-purple-800 to-amber-700 border-yellow-200 shadow-[0_0_22px_rgba(216,180,254,0.9)] -translate-y-1.5 scale-105 cursor-pointer text-yellow-100 ring-2 ring-purple-400'
                          : 'bg-[#211424] border-[#583363] text-purple-300/75 cursor-not-allowed'
                    }`}
                  >
                    <span className="absolute top-0.5 left-1 z-10 text-[10px] font-extrabold text-amber-200/90">
                      [Y]
                    </span>
                    <span className="absolute top-0.5 right-1 z-10 text-[10px] font-extrabold tabular-nums text-yellow-200">
                      {isActive ? `${Math.ceil(activeSec)}s` : `${charge}%`}
                    </span>
                    <Sparkles className="w-6 h-6 pt-1 z-10 text-yellow-300" />
                    <div
                      className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-purple-500/40 to-amber-400/40 transition-all duration-200"
                      style={{ height: `${charge}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    data-testid="battle-dual-synergy-btn"
                    disabled={!ready}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (ready) onActivateDualHeroSynergy();
                    }}
                    className={`clash-btn min-w-[78px] px-2 py-1.5 rounded-xl border-2 flex flex-col items-center justify-center leading-tight whitespace-nowrap ${
                      isActive
                        ? 'bg-gradient-to-b from-amber-500 to-purple-600 border-amber-200 text-amber-950 font-black shadow-[0_3px_0_#4c1d95]'
                        : ready
                          ? 'bg-gradient-to-b from-yellow-400 to-amber-600 border-yellow-100 text-amber-950 font-black shadow-[0_3px_0_#78350f] cursor-pointer'
                          : 'bg-[#221226] border-[#4a2654] text-purple-200/50 cursor-not-allowed'
                    }`}
                  >
                    <span className="text-[11px] font-extrabold tracking-tight">王权风暴</span>
                    <span className="text-[10px] font-bold tabular-nums">
                      {isActive ? `降临中` : ready ? '⚡ 触发展开' : `蓄力 ${charge}%`}
                    </span>
                  </button>
                </div>
              );
            })()
          )}
        </div>
      </div>
      )}
    </div>
  );
};
