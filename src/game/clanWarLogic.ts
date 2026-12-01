import {
  createBattleState,
  createVFXPools,
  deployCardAt,
  finalizeBattle,
  isValidDeployPoint,
  stepBattle,
} from './battleLogic';
import { BUILDING_CATALOG, createInitialVillage, GRID_SIZE } from './catalog';
import { getAllianceByName } from './clanLogic';
import { buildReplayFromBattle } from './replayLogic';
import { sound } from './sound';
import type {
  BattleLayoutItem,
  BattleReplay,
  BuildingType,
  ClanWarAttackLog,
  ClanWarOutcome,
  ClanWarParticipant,
  ClanWarState,
  VillageState,
} from './types';

export const CLAN_WAR_PREP_DURATION_MS = 90_000;
export const CLAN_WAR_BATTLE_DURATION_MS = 180_000;
export const CLAN_WAR_MAX_PLAYER_ATTACKS = 2;

export interface EnemyClanProfile {
  id: string;
  name: string;
  badge: string;
  members: Array<{ name: string; role: string }>;
}

export const RIVAL_WAR_CLANS: EnemyClanProfile[] = [
  {
    id: 'shadow_wolves',
    name: '暗影狼群',
    badge: '夜袭突击营',
    members: [
      { name: '狼王·芬里尔', role: '首领' },
      { name: '幽影·卡萨', role: '副首领' },
      { name: '血牙·托尔', role: '长老' },
      { name: '孤狼·艾琳', role: '长老' },
      { name: '夜爪·罗恩', role: '成员' },
    ],
  },
  {
    id: 'obsidian_legion',
    name: '炼狱黑曜团',
    badge: '熔岩重装师',
    members: [
      { name: '黑曜统帅·巴洛', role: '首领' },
      { name: '炎魔·摩根', role: '副首领' },
      { name: '熔铁·格雷', role: '长老' },
      { name: '焦土·莱恩', role: '成员' },
      { name: '灰烬·希娜', role: '成员' },
    ],
  },
  {
    id: 'frost_giants',
    name: '霜巨人部落',
    badge: '极地壁垒盟',
    members: [
      { name: '霜锤·尤弥尔', role: '首领' },
      { name: '冰盾·海拉', role: '副首领' },
      { name: '雪暴·奥拉夫', role: '长老' },
      { name: '凛风·索尔', role: '成员' },
      { name: '寒晶·诺拉', role: '成员' },
    ],
  },
  {
    id: 'crimson_drakes',
    name: '赤血龙骑团',
    badge: '空地协同军',
    members: [
      { name: '赤焰·德雷克', role: '首领' },
      { name: '龙翼·凯尔', role: '副首领' },
      { name: '火羽·维拉', role: '长老' },
      { name: '炽鳞·塞斯', role: '成员' },
      { name: '赤角·米娅', role: '成员' },
    ],
  },
];

function computeLayoutDefensePower(layout: BattleLayoutItem[]): number {
  let power = 0;
  for (const item of layout) {
    const def = BUILDING_CATALOG[item.type];
    if (!def) continue;
    if (item.type === 'town_hall') {
      power += 280 * item.level;
    } else if (def.category === 'defense') {
      power += 110 * item.level;
    } else if (item.type === 'wall') {
      power += 12 * item.level;
    } else if (def.isTrap) {
      power += 45 * item.level;
    } else {
      power += 25 * item.level;
    }
  }
  return Math.round(power);
}

function addWallRing(
  gx: number,
  gy: number,
  w: number,
  h: number,
  level: number
): BattleLayoutItem[] {
  const res: BattleLayoutItem[] = [];
  for (let x = gx; x < gx + w; x++) {
    res.push({ type: 'wall', level, gx: x, gy });
    res.push({ type: 'wall', level, gx: x, gy: gy + h - 1 });
  }
  for (let y = gy + 1; y < gy + h - 1; y++) {
    res.push({ type: 'wall', level, gx, gy: y });
    res.push({ type: 'wall', level, gx: gx + w - 1, gy: y });
  }
  return res;
}

/**
 * Generates one of 5 distinct non-overlapping war base layouts scaled to Town Hall level.
 */
export function generateWarBaseLayout(
  thLevelRaw: number,
  variantIndex = 0
): BattleLayoutItem[] {
  const thLevel = Math.max(1, Math.min(15, Math.floor(thLevelRaw)));
  const defLv = Math.min(15, Math.max(1, thLevel));
  const trapLv = Math.min(5, Math.max(1, thLevel - 1));
  const wallLv = Math.min(5, Math.max(1, thLevel));
  const variant = ((variantIndex % 5) + 5) % 5;

  const candidates: BattleLayoutItem[] = [];

  if (variant === 0) {
    // 1. Center Fortress (Classic Box Citadel)
    candidates.push(
      { type: 'town_hall', level: thLevel, gx: 12, gy: 12 },
      { type: 'cannon', level: defLv, gx: 9, gy: 12 },
      { type: 'cannon', level: defLv, gx: 16, gy: 12 },
      { type: 'gold_storage', level: defLv, gx: 12, gy: 8 },
      { type: 'elixir_storage', level: defLv, gx: 12, gy: 16 },
      { type: 'gold_mine', level: defLv, gx: 6, gy: 10 },
      { type: 'elixir_collector', level: defLv, gx: 19, gy: 10 },
      { type: 'gold_mine', level: defLv, gx: 6, gy: 16 },
      { type: 'elixir_collector', level: defLv, gx: 19, gy: 16 }
    );
    if (thLevel >= 2) {
      candidates.push(
        { type: 'archer_tower', level: defLv, gx: 9, gy: 9 },
        { type: 'archer_tower', level: defLv, gx: 16, gy: 16 },
        { type: 'bomb', level: trapLv, gx: 11, gy: 11 },
        { type: 'bomb', level: trapLv, gx: 16, gy: 11 }
      );
    }
    if (thLevel >= 3) {
      candidates.push(
        { type: 'mortar', level: Math.min(12, thLevel), gx: 16, gy: 9 },
        { type: 'air_defense', level: Math.min(12, thLevel), gx: 9, gy: 16 },
        { type: 'spring_trap', level: trapLv, gx: 7, gy: 13 },
        { type: 'spring_trap', level: trapLv, gx: 20, gy: 13 }
      );
    }
    if (thLevel >= 4) {
      candidates.push(
        { type: 'wizard_tower', level: Math.min(12, thLevel - 1), gx: 12, gy: 5 },
        { type: 'air_bomb', level: Math.min(4, thLevel - 2), gx: 11, gy: 15 }
      );
    }
    if (thLevel >= 5) {
      candidates.push(
        { type: 'mortar', level: Math.min(12, thLevel - 1), gx: 12, gy: 20 },
        { type: 'dark_elixir_storage', level: Math.min(6, thLevel - 3), gx: 16, gy: 6 },
        { type: 'hidden_tesla', level: Math.min(6, thLevel - 3), gx: 14, gy: 16 },
        { type: 'giant_bomb', level: Math.min(4, thLevel - 3), gx: 10, gy: 19 }
      );
    }
    candidates.push(...addWallRing(8, 8, 12, 12, wallLv));
  } else if (variant === 1) {
    // 2. Twin Wing Bastion (Split artillery wings protecting central TH)
    candidates.push(
      { type: 'town_hall', level: thLevel, gx: 12, gy: 11 },
      { type: 'cannon', level: defLv, gx: 8, gy: 11 },
      { type: 'cannon', level: defLv, gx: 17, gy: 11 },
      { type: 'gold_storage', level: defLv, gx: 9, gy: 15 },
      { type: 'elixir_storage', level: defLv, gx: 16, gy: 15 },
      { type: 'gold_mine', level: defLv, gx: 5, gy: 8 },
      { type: 'elixir_collector', level: defLv, gx: 20, gy: 8 },
      { type: 'gold_mine', level: defLv, gx: 5, gy: 18 },
      { type: 'elixir_collector', level: defLv, gx: 20, gy: 18 }
    );
    if (thLevel >= 2) {
      candidates.push(
        { type: 'archer_tower', level: defLv, gx: 12, gy: 7 },
        { type: 'archer_tower', level: defLv, gx: 12, gy: 16 },
        { type: 'bomb', level: trapLv, gx: 11, gy: 10 },
        { type: 'bomb', level: trapLv, gx: 16, gy: 10 }
      );
    }
    if (thLevel >= 3) {
      candidates.push(
        { type: 'mortar', level: Math.min(12, thLevel), gx: 8, gy: 8 },
        { type: 'air_defense', level: Math.min(12, thLevel), gx: 17, gy: 8 },
        { type: 'spring_trap', level: trapLv, gx: 11, gy: 15 },
        { type: 'spring_trap', level: trapLv, gx: 15, gy: 15 }
      );
    }
    if (thLevel >= 4) {
      candidates.push(
        { type: 'wizard_tower', level: Math.min(12, thLevel - 1), gx: 12, gy: 19 },
        { type: 'air_bomb', level: Math.min(4, thLevel - 2), gx: 14, gy: 9 }
      );
    }
    if (thLevel >= 5) {
      candidates.push(
        { type: 'hidden_tesla', level: Math.min(6, thLevel - 3), gx: 10, gy: 12 },
        { type: 'dark_elixir_storage', level: Math.min(6, thLevel - 3), gx: 12, gy: 4 },
        { type: 'giant_bomb', level: Math.min(4, thLevel - 3), gx: 13, gy: 18 }
      );
    }
    candidates.push(...addWallRing(7, 6, 14, 13, wallLv));
  } else if (variant === 2) {
    // 3. Diagonal Crossfire Citadel
    candidates.push(
      { type: 'town_hall', level: thLevel, gx: 11, gy: 12 },
      { type: 'cannon', level: defLv, gx: 15, gy: 9 },
      { type: 'cannon', level: defLv, gx: 15, gy: 16 },
      { type: 'gold_storage', level: defLv, gx: 8, gy: 9 },
      { type: 'elixir_storage', level: defLv, gx: 8, gy: 16 },
      { type: 'gold_mine', level: defLv, gx: 4, gy: 12 },
      { type: 'elixir_collector', level: defLv, gx: 20, gy: 12 },
      { type: 'gold_mine', level: defLv, gx: 12, gy: 4 },
      { type: 'elixir_collector', level: defLv, gx: 12, gy: 21 }
    );
    if (thLevel >= 2) {
      candidates.push(
        { type: 'archer_tower', level: defLv, gx: 11, gy: 8 },
        { type: 'archer_tower', level: defLv, gx: 16, gy: 12 },
        { type: 'bomb', level: trapLv, gx: 10, gy: 12 },
        { type: 'bomb', level: trapLv, gx: 14, gy: 14 }
      );
    }
    if (thLevel >= 3) {
      candidates.push(
        { type: 'mortar', level: Math.min(12, thLevel), gx: 12, gy: 16 },
        { type: 'air_defense', level: Math.min(12, thLevel), gx: 8, gy: 12 },
        { type: 'spring_trap', level: trapLv, gx: 15, gy: 12 },
        { type: 'spring_trap', level: trapLv, gx: 9, gy: 14 }
      );
    }
    if (thLevel >= 4) {
      candidates.push(
        { type: 'wizard_tower', level: Math.min(12, thLevel - 1), gx: 18, gy: 9 },
        { type: 'air_bomb', level: Math.min(4, thLevel - 2), gx: 10, gy: 10 }
      );
    }
    if (thLevel >= 5) {
      candidates.push(
        { type: 'hidden_tesla', level: Math.min(6, thLevel - 3), gx: 13, gy: 10 },
        { type: 'dark_elixir_storage', level: Math.min(6, thLevel - 3), gx: 18, gy: 16 },
        { type: 'giant_bomb', level: Math.min(4, thLevel - 3), gx: 16, gy: 19 }
      );
    }
    candidates.push(...addWallRing(7, 7, 13, 13, wallLv));
  } else if (variant === 3) {
    // 4. North Anchor Fortress (Off-center TH behind heavy north wall)
    candidates.push(
      { type: 'town_hall', level: thLevel, gx: 12, gy: 9 },
      { type: 'cannon', level: defLv, gx: 8, gy: 9 },
      { type: 'cannon', level: defLv, gx: 16, gy: 9 },
      { type: 'gold_storage', level: defLv, gx: 9, gy: 14 },
      { type: 'elixir_storage', level: defLv, gx: 15, gy: 14 },
      { type: 'gold_mine', level: defLv, gx: 5, gy: 6 },
      { type: 'elixir_collector', level: defLv, gx: 20, gy: 6 },
      { type: 'gold_mine', level: defLv, gx: 6, gy: 19 },
      { type: 'elixir_collector', level: defLv, gx: 19, gy: 19 }
    );
    if (thLevel >= 2) {
      candidates.push(
        { type: 'archer_tower', level: defLv, gx: 12, gy: 14 },
        { type: 'archer_tower', level: defLv, gx: 12, gy: 5 },
        { type: 'bomb', level: trapLv, gx: 11, gy: 8 },
        { type: 'bomb', level: trapLv, gx: 15, gy: 8 }
      );
    }
    if (thLevel >= 3) {
      candidates.push(
        { type: 'mortar', level: Math.min(12, thLevel), gx: 12, gy: 17 },
        { type: 'air_defense', level: Math.min(12, thLevel), gx: 8, gy: 17 },
        { type: 'spring_trap', level: trapLv, gx: 11, gy: 13 },
        { type: 'spring_trap', level: trapLv, gx: 14, gy: 13 }
      );
    }
    if (thLevel >= 4) {
      candidates.push(
        { type: 'wizard_tower', level: Math.min(12, thLevel - 1), gx: 16, gy: 17 },
        { type: 'air_bomb', level: Math.min(4, thLevel - 2), gx: 11, gy: 11 }
      );
    }
    if (thLevel >= 5) {
      candidates.push(
        { type: 'hidden_tesla', level: Math.min(6, thLevel - 3), gx: 15, gy: 11 },
        { type: 'dark_elixir_storage', level: Math.min(6, thLevel - 3), gx: 18, gy: 12 },
        { type: 'giant_bomb', level: Math.min(4, thLevel - 3), gx: 12, gy: 20 }
      );
    }
    candidates.push(...addWallRing(7, 7, 13, 13, wallLv));
  } else {
    // 5. Outer Ring Perimeter Defense
    candidates.push(
      { type: 'town_hall', level: thLevel, gx: 12, gy: 13 },
      { type: 'cannon', level: defLv, gx: 8, gy: 13 },
      { type: 'cannon', level: defLv, gx: 17, gy: 13 },
      { type: 'gold_storage', level: defLv, gx: 12, gy: 9 },
      { type: 'elixir_storage', level: defLv, gx: 12, gy: 17 },
      { type: 'gold_mine', level: defLv, gx: 4, gy: 8 },
      { type: 'elixir_collector', level: defLv, gx: 21, gy: 8 },
      { type: 'gold_mine', level: defLv, gx: 4, gy: 19 },
      { type: 'elixir_collector', level: defLv, gx: 21, gy: 19 }
    );
    if (thLevel >= 2) {
      candidates.push(
        { type: 'archer_tower', level: defLv, gx: 8, gy: 9 },
        { type: 'archer_tower', level: defLv, gx: 17, gy: 17 },
        { type: 'bomb', level: trapLv, gx: 10, gy: 12 },
        { type: 'bomb', level: trapLv, gx: 16, gy: 12 }
      );
    }
    if (thLevel >= 3) {
      candidates.push(
        { type: 'mortar', level: Math.min(12, thLevel), gx: 17, gy: 9 },
        { type: 'air_defense', level: Math.min(12, thLevel), gx: 8, gy: 17 },
        { type: 'spring_trap', level: trapLv, gx: 11, gy: 16 },
        { type: 'spring_trap', level: trapLv, gx: 16, gy: 16 }
      );
    }
    if (thLevel >= 4) {
      candidates.push(
        { type: 'wizard_tower', level: Math.min(12, thLevel - 1), gx: 12, gy: 5 },
        { type: 'air_bomb', level: Math.min(4, thLevel - 2), gx: 11, gy: 13 }
      );
    }
    if (thLevel >= 5) {
      candidates.push(
        { type: 'hidden_tesla', level: Math.min(6, thLevel - 3), gx: 14, gy: 11 },
        { type: 'dark_elixir_storage', level: Math.min(6, thLevel - 3), gx: 12, gy: 21 },
        { type: 'giant_bomb', level: Math.min(4, thLevel - 3), gx: 14, gy: 19 }
      );
    }
    candidates.push(...addWallRing(7, 8, 13, 12, wallLv));
  }

  // Deduplicate overlapping cells cleanly so every generated base is 100% valid
  const occupied = new Set<string>();
  const finalLayout: BattleLayoutItem[] = [];
  for (const item of candidates) {
    const def = BUILDING_CATALOG[item.type];
    if (!def) continue;
    if (
      item.gx < 0 ||
      item.gy < 0 ||
      item.gx + def.size > GRID_SIZE ||
      item.gy + def.size > GRID_SIZE
    ) {
      continue;
    }
    let conflict = false;
    for (let dx = 0; dx < def.size; dx++) {
      for (let dy = 0; dy < def.size; dy++) {
        if (occupied.has(`${item.gx + dx},${item.gy + dy}`)) {
          conflict = true;
          break;
        }
      }
      if (conflict) break;
    }
    if (conflict) continue;
    for (let dx = 0; dx < def.size; dx++) {
      for (let dy = 0; dy < def.size; dy++) {
        occupied.add(`${item.gx + dx},${item.gy + dy}`);
      }
    }
    finalLayout.push(item);
  }

  return finalLayout;
}

export function startClanWar(
  village: VillageState,
  nowMs = Date.now(),
  seedOffset = 0
): ClanWarState {
  const alliance = getAllianceByName(village.clanName);
  const playerTH = Math.max(1, Math.min(15, village.townHallLevel));
  const rivalIndex =
    Math.abs(Math.floor(nowMs / 1000) + seedOffset + playerTH) % RIVAL_WAR_CLANS.length;
  const enemyClan = RIVAL_WAR_CLANS[rivalIndex];

  const playerLayout: BattleLayoutItem[] = village.buildings.map((b) => ({
    type: b.type,
    level: Math.max(1, b.level),
    gx: b.gx,
    gy: b.gy,
  }));

  const allyOffsets = [1, 0, -1, -1];
  const rawAllies: Omit<ClanWarParticipant, 'rank'>[] = [
    {
      id: 'ally_player',
      name: '我（部落首领）',
      role: '首领',
      isPlayer: true,
      thLevel: playerTH,
      defensePower: computeLayoutDefensePower(playerLayout),
      layout: playerLayout,
      bestStars: 0,
      bestDestructionPercent: 0,
      attackCount: 0,
      warBonusGold: 2200 + playerTH * 1400,
      warBonusElixir: 2200 + playerTH * 1400,
      warBonusDarkElixir: playerTH >= 5 ? 260 + (playerTH - 5) * 160 : 0,
    },
    ...alliance.members.slice(0, 4).map((m, idx) => {
      const th = Math.max(1, Math.min(15, playerTH + allyOffsets[idx]));
      const layout = generateWarBaseLayout(th, idx + 1);
      return {
        id: `ally_${idx + 1}`,
        name: m.name,
        role: m.role,
        thLevel: th,
        defensePower: computeLayoutDefensePower(layout),
        layout,
        bestStars: 0,
        bestDestructionPercent: 0,
        attackCount: 0,
        warBonusGold: 2000 + th * 1300,
        warBonusElixir: 2000 + th * 1300,
        warBonusDarkElixir: th >= 5 ? 240 + (th - 5) * 140 : 0,
      };
    }),
  ];

  rawAllies.sort((a, b) => b.thLevel - a.thLevel || b.defensePower - a.defensePower);
  const allies: ClanWarParticipant[] = rawAllies.map((a, idx) => ({
    ...a,
    rank: idx + 1,
  }));

  const enemyOffsets = [1, 0, 0, -1, -1];
  const rawEnemies: Omit<ClanWarParticipant, 'rank'>[] = enemyClan.members.map((m, idx) => {
    const th = Math.max(1, Math.min(15, playerTH + enemyOffsets[idx]));
    const layout = generateWarBaseLayout(th, idx);
    return {
      id: `enemy_${idx + 1}`,
      name: m.name,
      role: m.role,
      thLevel: th,
      defensePower: computeLayoutDefensePower(layout),
      layout,
      bestStars: 0,
      bestDestructionPercent: 0,
      attackCount: 0,
      warBonusGold: 2400 + th * 1600,
      warBonusElixir: 2300 + th * 1550,
      warBonusDarkElixir: th >= 5 ? 320 + (th - 5) * 175 : 0,
    };
  });

  rawEnemies.sort((a, b) => b.thLevel - a.thLevel || b.defensePower - a.defensePower);
  const enemies: ClanWarParticipant[] = rawEnemies.map((e, idx) => ({
    ...e,
    rank: idx + 1,
  }));

  return {
    warId: `war_${nowMs}_${rivalIndex}`,
    allyClanName: alliance.name,
    enemyClanName: enemyClan.name,
    enemyClanBadge: enemyClan.badge,
    phase: 'preparation',
    startedAtMs: nowMs,
    prepEndsAtMs: nowMs + CLAN_WAR_PREP_DURATION_MS,
    battleEndsAtMs: nowMs + CLAN_WAR_PREP_DURATION_MS + CLAN_WAR_BATTLE_DURATION_MS,
    attacksRemaining: CLAN_WAR_MAX_PLAYER_ATTACKS,
    maxAttacks: CLAN_WAR_MAX_PLAYER_ATTACKS,
    allies,
    enemies,
    logs: [],
    aiStepCursor: 0,
    earnedBonusGold: 0,
    earnedBonusElixir: 0,
    earnedBonusDarkElixir: 0,
    rewardClaimed: false,
  };
}

export interface ClanWarScoreSummary {
  ourStars: number;
  enemyStars: number;
  maxStars: number;
  ourDestruction: number;
  enemyDestruction: number;
  leadingSide: ClanWarOutcome;
}

export function getClanWarScoreSummary(war: ClanWarState): ClanWarScoreSummary {
  const ourStars = war.enemies.reduce((sum, e) => sum + e.bestStars, 0);
  const enemyStars = war.allies.reduce((sum, a) => sum + a.bestStars, 0);
  const maxStars = war.enemies.length * 3;
  const ourDestruction =
    war.enemies.length > 0
      ? Math.round(
          war.enemies.reduce((sum, e) => sum + e.bestDestructionPercent, 0) / war.enemies.length
        )
      : 0;
  const enemyDestruction =
    war.allies.length > 0
      ? Math.round(
          war.allies.reduce((sum, a) => sum + a.bestDestructionPercent, 0) / war.allies.length
        )
      : 0;

  let leadingSide: ClanWarOutcome = 'draw';
  if (ourStars > enemyStars) leadingSide = 'victory';
  else if (ourStars < enemyStars) leadingSide = 'defeat';
  else if (ourDestruction > enemyDestruction) leadingSide = 'victory';
  else if (ourDestruction < enemyDestruction) leadingSide = 'defeat';

  return {
    ourStars,
    enemyStars,
    maxStars,
    ourDestruction,
    enemyDestruction,
    leadingSide,
  };
}

const SCRIPTED_AI_SKIRMISHES: Array<{
  side: 'ally' | 'enemy';
  attackerSlot: number;
  targetSlot: number;
  stars: number;
  destructionPercent: number;
}> = [
  { side: 'enemy', attackerSlot: 2, targetSlot: 4, stars: 2, destructionPercent: 68 },
  { side: 'ally', attackerSlot: 3, targetSlot: 4, stars: 2, destructionPercent: 74 },
  { side: 'enemy', attackerSlot: 1, targetSlot: 2, stars: 2, destructionPercent: 79 },
  { side: 'ally', attackerSlot: 2, targetSlot: 3, stars: 2, destructionPercent: 71 },
  { side: 'enemy', attackerSlot: 3, targetSlot: 3, stars: 1, destructionPercent: 52 },
  { side: 'ally', attackerSlot: 1, targetSlot: 2, stars: 2, destructionPercent: 81 },
  { side: 'enemy', attackerSlot: 0, targetSlot: 0, stars: 2, destructionPercent: 76 },
  { side: 'enemy', attackerSlot: 4, targetSlot: 1, stars: 1, destructionPercent: 54 },
];

function applyOneAiSkirmish(war: ClanWarState, stepIdx: number, nowMs: number): ClanWarState {
  const script = SCRIPTED_AI_SKIRMISHES[stepIdx];
  if (!script) return war;

  if (script.side === 'ally') {
    const nonPlayerAllies = war.allies.filter((a) => !a.isPlayer);
    const attacker = nonPlayerAllies[script.attackerSlot % Math.max(1, nonPlayerAllies.length)];
    const target = war.enemies[Math.min(war.enemies.length - 1, script.targetSlot)];
    if (!attacker || !target) return war;

    const prevBestStars = target.bestStars;
    const nextStars = Math.max(prevBestStars, script.stars);
    const starsGained = Math.max(0, nextStars - prevBestStars);
    const nextDestruction = Math.max(target.bestDestructionPercent, script.destructionPercent);

    const updatedEnemies = war.enemies.map((e) =>
      e.id === target.id
        ? {
            ...e,
            bestStars: nextStars,
            bestDestructionPercent: nextDestruction,
            bestAttackerName:
              script.stars > prevBestStars || !e.bestAttackerName
                ? attacker.name
                : e.bestAttackerName,
            attackCount: e.attackCount + 1,
          }
        : e
    );

    const log: ClanWarAttackLog = {
      id: `warlog_ai_${stepIdx}_${nowMs}`,
      side: 'ally',
      attackerName: attacker.name,
      defenderId: target.id,
      defenderName: target.name,
      defenderRank: target.rank,
      stars: script.stars,
      destructionPercent: script.destructionPercent,
      starsGained,
      timestampMs: nowMs,
    };

    return {
      ...war,
      enemies: updatedEnemies,
      logs: [log, ...war.logs].slice(0, 30),
    };
  } else {
    const attacker = war.enemies[script.attackerSlot % Math.max(1, war.enemies.length)];
    const target = war.allies[Math.min(war.allies.length - 1, script.targetSlot)];
    if (!attacker || !target) return war;

    const prevBestStars = target.bestStars;
    const nextStars = Math.max(prevBestStars, script.stars);
    const starsGained = Math.max(0, nextStars - prevBestStars);
    const nextDestruction = Math.max(target.bestDestructionPercent, script.destructionPercent);

    const updatedAllies = war.allies.map((a) =>
      a.id === target.id
        ? {
            ...a,
            bestStars: nextStars,
            bestDestructionPercent: nextDestruction,
            bestAttackerName:
              script.stars > prevBestStars || !a.bestAttackerName
                ? attacker.name
                : a.bestAttackerName,
            attackCount: a.attackCount + 1,
          }
        : a
    );

    const log: ClanWarAttackLog = {
      id: `warlog_ai_${stepIdx}_${nowMs}`,
      side: 'enemy',
      attackerName: attacker.name,
      defenderId: target.id,
      defenderName: target.name,
      defenderRank: target.rank,
      stars: script.stars,
      destructionPercent: script.destructionPercent,
      starsGained,
      timestampMs: nowMs,
    };

    return {
      ...war,
      allies: updatedAllies,
      logs: [log, ...war.logs].slice(0, 30),
    };
  }
}

export function advanceClanWarToBattleDay(
  village: VillageState,
  nowMs = Date.now()
): VillageState {
  if (!village.clanWar || village.clanWar.phase !== 'preparation') {
    return village;
  }
  return {
    ...village,
    clanWar: {
      ...village.clanWar,
      phase: 'battle',
      prepEndsAtMs: nowMs,
      battleEndsAtMs: nowMs + CLAN_WAR_BATTLE_DURATION_MS,
    },
  };
}

export function settleClanWarNow(
  village: VillageState,
  nowMs = Date.now()
): VillageState {
  if (!village.clanWar || village.clanWar.phase === 'ended') {
    return village;
  }
  let war: ClanWarState = {
    ...village.clanWar,
    phase: 'battle',
  };
  while (war.aiStepCursor < SCRIPTED_AI_SKIRMISHES.length) {
    war = applyOneAiSkirmish(war, war.aiStepCursor, nowMs);
    war = { ...war, aiStepCursor: war.aiStepCursor + 1 };
  }
  const summary = getClanWarScoreSummary(war);
  return {
    ...village,
    clanWar: {
      ...war,
      phase: 'ended',
      endedAtMs: nowMs,
      battleEndsAtMs: Math.min(war.battleEndsAtMs, nowMs),
      outcome: summary.leadingSide,
    },
  };
}

export function tickClanWarState(
  village: VillageState,
  nowMs = Date.now()
): VillageState {
  if (!village.clanWar || village.clanWar.phase === 'ended') {
    return village;
  }
  let war = village.clanWar;

  if (war.phase === 'preparation' && nowMs >= war.prepEndsAtMs) {
    war = {
      ...war,
      phase: 'battle',
    };
  }

  if (war.phase === 'battle') {
    const battleStart = war.prepEndsAtMs;
    const elapsedBattleMs = Math.max(0, nowMs - battleStart);
    const targetCursor = Math.min(
      SCRIPTED_AI_SKIRMISHES.length,
      Math.floor(elapsedBattleMs / 18_000)
    );
    while (war.aiStepCursor < targetCursor) {
      war = applyOneAiSkirmish(war, war.aiStepCursor, nowMs);
      war = { ...war, aiStepCursor: war.aiStepCursor + 1 };
    }

    if (nowMs >= war.battleEndsAtMs) {
      return settleClanWarNow({ ...village, clanWar: war }, nowMs);
    }
  }

  if (war === village.clanWar) return village;
  return {
    ...village,
    clanWar: war,
  };
}

export function recordClanWarPlayerAttack(
  village: VillageState,
  targetId: string,
  stars: number,
  destructionPercent: number,
  nowMs = Date.now(),
  replayId?: string
): VillageState {
  const war = village.clanWar;
  if (!war || war.phase !== 'battle' || war.attacksRemaining <= 0) {
    return village;
  }
  const target = war.enemies.find((e) => e.id === targetId);
  if (!target) return village;

  const clampedStars = Math.max(0, Math.min(3, Math.floor(stars)));
  const clampedDestruction = Math.max(0, Math.min(100, Math.round(destructionPercent)));

  const prevBestStars = target.bestStars;
  const nextBestStars = Math.max(prevBestStars, clampedStars);
  const starsGained = Math.max(0, nextBestStars - prevBestStars);
  const nextBestDestruction = Math.max(target.bestDestructionPercent, clampedDestruction);

  const updatedEnemies = war.enemies.map((e) =>
    e.id === targetId
      ? {
          ...e,
          bestStars: nextBestStars,
          bestDestructionPercent: nextBestDestruction,
          bestAttackerName:
            clampedStars > prevBestStars ||
            (clampedStars === prevBestStars && clampedDestruction > e.bestDestructionPercent) ||
            !e.bestAttackerName
              ? '我（部落首领）'
              : e.bestAttackerName,
          attackCount: e.attackCount + 1,
        }
      : e
  );

  // Earning at least 1 star grants that enemy's war win bonus loot once (scaled if partial)
  let addBonusGold = 0;
  let addBonusElixir = 0;
  let addBonusDarkElixir = 0;
  if (clampedStars > 0) {
    const share = clampedStars === 3 ? 1 : clampedStars === 2 ? 0.85 : 0.65;
    addBonusGold = Math.round(target.warBonusGold * share);
    addBonusElixir = Math.round(target.warBonusElixir * share);
    addBonusDarkElixir = Math.round(target.warBonusDarkElixir * share);
  }

  const log: ClanWarAttackLog = {
    id: `warlog_player_${war.maxAttacks - war.attacksRemaining + 1}_${nowMs}`,
    side: 'ally',
    attackerName: '我（部落首领）',
    defenderId: target.id,
    defenderName: target.name,
    defenderRank: target.rank,
    stars: clampedStars,
    destructionPercent: clampedDestruction,
    starsGained,
    timestampMs: nowMs,
    replayId,
  };

  let nextWar: ClanWarState = {
    ...war,
    attacksRemaining: Math.max(0, war.attacksRemaining - 1),
    enemies: updatedEnemies,
    logs: [log, ...war.logs].slice(0, 30),
    earnedBonusGold: war.earnedBonusGold + addBonusGold,
    earnedBonusElixir: war.earnedBonusElixir + addBonusElixir,
    earnedBonusDarkElixir: war.earnedBonusDarkElixir + addBonusDarkElixir,
  };

  // Trigger 1 immediate rival AI response clash per player attack for dynamic war pacing
  if (nextWar.aiStepCursor < SCRIPTED_AI_SKIRMISHES.length) {
    nextWar = applyOneAiSkirmish(nextWar, nextWar.aiStepCursor, nowMs);
    nextWar = { ...nextWar, aiStepCursor: nextWar.aiStepCursor + 1 };
  }

  return {
    ...village,
    clanWar: nextWar,
  };
}

export function computeClanWarRewardPayout(war: ClanWarState): {
  outcome: ClanWarOutcome;
  multiplier: number;
  gold: number;
  elixir: number;
  darkElixir: number;
} {
  const outcome = war.outcome ?? getClanWarScoreSummary(war).leadingSide;
  const multiplier = outcome === 'victory' ? 1 : outcome === 'draw' ? 0.6 : 0.35;
  const usedAttacks = war.maxAttacks - war.attacksRemaining;
  const minFloorGold = usedAttacks > 0 ? 500 : 0;
  const minFloorElixir = usedAttacks > 0 ? 500 : 0;

  return {
    outcome,
    multiplier,
    gold: Math.max(minFloorGold, Math.round(war.earnedBonusGold * multiplier)),
    elixir: Math.max(minFloorElixir, Math.round(war.earnedBonusElixir * multiplier)),
    darkElixir: Math.round(war.earnedBonusDarkElixir * multiplier),
  };
}

export function claimClanWarReward(
  village: VillageState,
  caps: { maxGold: number; maxElixir: number; maxDarkElixir: number }
): {
  ok: boolean;
  reason?: string;
  next: VillageState;
  payout?: { outcome: ClanWarOutcome; gold: number; elixir: number; darkElixir: number };
} {
  const war = village.clanWar;
  if (!war) {
    return { ok: false, reason: '当前没有正在进行的部落战', next: village };
  }
  if (war.phase !== 'ended') {
    return { ok: false, reason: '请等待战斗日结算后再领取战争战利品', next: village };
  }
  if (war.rewardClaimed) {
    return { ok: false, reason: '本次部落战奖励已领取', next: village };
  }

  const payout = computeClanWarRewardPayout(war);
  const summary = getClanWarScoreSummary(war);
  const prevStats = village.clanWarStats ?? { wins: 0, losses: 0, draws: 0, totalStars: 0 };

  const nextVillage: VillageState = {
    ...village,
    gold: Math.min(caps.maxGold, village.gold + payout.gold),
    elixir: Math.min(caps.maxElixir, village.elixir + payout.elixir),
    darkElixir: Math.min(
      caps.maxDarkElixir,
      (village.darkElixir ?? 0) + payout.darkElixir
    ),
    clanWar: {
      ...war,
      rewardClaimed: true,
    },
    clanWarStats: {
      wins: prevStats.wins + (payout.outcome === 'victory' ? 1 : 0),
      losses: prevStats.losses + (payout.outcome === 'defeat' ? 1 : 0),
      draws: prevStats.draws + (payout.outcome === 'draw' ? 1 : 0),
      totalStars: prevStats.totalStars + summary.ourStars,
    },
  };

  return {
    ok: true,
    next: nextVillage,
    payout: {
      outcome: payout.outcome,
      gold: payout.gold,
      elixir: payout.elixir,
      darkElixir: payout.darkElixir,
    },
  };
}

export interface EnemyScoutSummary {
  scoutableLayout: BattleLayoutItem[];
  syntheticVillage: VillageState;
  defenseCounts: {
    cannon: number;
    archer_tower: number;
    mortar: number;
    air_defense: number;
    wizard_tower: number;
    wall: number;
  };
  totalVisibleBuildings: number;
}

/**
 * Strips concealed traps and unrevealed Hidden Teslas from an opponent layout
 * so Preparation Day & Battle Day scouting respects Clash of Clans stealth rules.
 */
export function getEnemyScoutSummary(
  participant: ClanWarParticipant,
  enemyClanName: string
): EnemyScoutSummary {
  const scoutableLayout = participant.layout.filter((item) => {
    const def = BUILDING_CATALOG[item.type];
    if (!def) return false;
    if (def.isTrap) return false;
    if (item.type === 'hidden_tesla') return false;
    return true;
  });

  const defenseCounts = {
    cannon: 0,
    archer_tower: 0,
    mortar: 0,
    air_defense: 0,
    wizard_tower: 0,
    wall: 0,
  };

  for (const item of scoutableLayout) {
    if (item.type in defenseCounts) {
      defenseCounts[item.type as keyof typeof defenseCounts] += 1;
    }
  }

  const base = createInitialVillage();
  const syntheticVillage: VillageState = {
    ...base,
    townHallLevel: participant.thLevel,
    clanName: `${enemyClanName} · #${participant.rank} ${participant.name}`,
    buildings: scoutableLayout.map((item, idx) => ({
      id: `scout_${participant.id}_${idx}`,
      type: item.type as BuildingType,
      level: item.level,
      gx: item.gx,
      gy: item.gy,
    })),
  };

  return {
    scoutableLayout,
    syntheticVillage,
    defenseCounts,
    totalVisibleBuildings: scoutableLayout.length,
  };
}

/**
 * Finds the most recent finished attack log targeting a given enemy or ally participant.
 * Prefers a log with an exact saved player replayId when multiple attacks exist on the same target.
 */
export function getLatestLogForWarParticipant(
  war: ClanWarState,
  participantId: string,
  side: 'ally' | 'enemy',
  rank?: number
): ClanWarAttackLog | null {
  const matching = war.logs.filter(
    (log) =>
      log.side === side &&
      (log.defenderId === participantId ||
        (log.defenderId === undefined && rank !== undefined && log.defenderRank === rank))
  );
  if (matching.length === 0) return null;
  const withReplay = matching.find((log) => Boolean(log.replayId));
  return withReplay ?? matching[0];
}

function pickPerimeterDeployPoints(
  battle: ReturnType<typeof createBattleState>,
  seed: number
): Array<{ gx: number; gy: number }> {
  const candidates: Array<{ gx: number; gy: number }> = [
    { gx: 2.5, gy: 12.5 },
    { gx: 3.5, gy: 10.5 },
    { gx: 3.5, gy: 14.5 },
    { gx: 12.5, gy: 2.5 },
    { gx: 10.5, gy: 3.5 },
    { gx: 14.5, gy: 3.5 },
    { gx: 25.0, gy: 12.5 },
    { gx: 24.5, gy: 10.5 },
    { gx: 12.5, gy: 25.0 },
    { gx: 10.5, gy: 24.5 },
  ];
  const rotated = candidates.map(
    (_, idx) => candidates[(idx + (Math.abs(seed) % candidates.length)) % candidates.length]
  );
  const valid = rotated.filter((pt) => isValidDeployPoint(pt.gx, pt.gy, battle.buildings));
  if (valid.length > 0) return valid;

  // Fallback sweep along outer margin
  const swept: Array<{ gx: number; gy: number }> = [];
  for (let i = 1; i < GRID_SIZE - 1; i += 3) {
    if (isValidDeployPoint(1.0, i, battle.buildings)) swept.push({ gx: 1.0, gy: i });
    if (isValidDeployPoint(i, 1.0, battle.buildings)) swept.push({ gx: i, gy: 1.0 });
  }
  return swept.length > 0 ? swept : [{ gx: 1.5, gy: 1.5 }];
}

/**
 * Resolves a playable BattleReplay for any finished Clan War attack log.
 * Uses the exact recorded BattleReplay if present in village.battleReplays, or deterministically
 * reconstructs an authentic troop/spell assault replay against the defender's war layout for
 * clanmate/enemy skirmishes.
 */
export function resolveClanWarAttackReplay(
  village: VillageState,
  log: ClanWarAttackLog
): BattleReplay | null {
  if (log.replayId) {
    const exact = village.battleReplays?.find((r) => r.id === log.replayId);
    if (exact) return exact;
  }

  const war = village.clanWar;
  if (!war) return null;

  const roster = log.side === 'ally' ? war.enemies : war.allies;
  const defender =
    roster.find((p) => p.id === log.defenderId) ??
    roster.find((p) => p.rank === log.defenderRank);
  if (!defender || defender.layout.length === 0) return null;

  const th = Math.max(1, Math.min(15, defender.thLevel));
  const troopLv = Math.min(5, Math.max(1, th));
  const base = createInitialVillage();

  const syntheticAttacker: VillageState = {
    ...base,
    townHallLevel: th,
    buildings: [], // omit hero altars so simulated clanmate replays only deploy standard army + spells
    army: {
      barbarian: 8 + th * 2,
      archer: 8 + th * 2,
      giant: 2 + Math.floor(th / 2),
      goblin: 2 + th,
      wall_breaker: th >= 2 ? 2 : 0,
      balloon: th >= 3 ? 2 : 0,
      minion: 0,
      hog_rider: 0,
      valkyrie: 0,
    },
    troopLevels: {
      barbarian: troopLv,
      archer: troopLv,
      giant: troopLv,
      goblin: troopLv,
      wall_breaker: troopLv,
      balloon: troopLv,
      minion: 1,
      hog_rider: 1,
      valkyrie: 1,
    },
    spells: {
      heal: th >= 2 ? 1 : 0,
      rage: th >= 3 ? 1 : 0,
      lightning: 0,
      jump: 0,
      freeze: 0,
    },
    spellLevels: {
      heal: troopLv,
      rage: troopLv,
      lightning: 1,
      jump: 1,
      freeze: 1,
    },
    clanReinforcements: {},
  };

  let builtReplay: BattleReplay | null = null;
  sound.withSuppressedSfx(() => {
    const pools = createVFXPools();
    const battle = createBattleState({
      targetName: `${log.attackerName} ➔ #${defender.rank} ${defender.name}`,
      targetTH: defender.thLevel,
      isCampaign: false,
      isClanWar: true,
      clanWarTargetId: defender.id,
      clanWarTargetRank: defender.rank,
      rewardGold: defender.warBonusGold,
      rewardElixir: defender.warBonusElixir,
      rewardDarkElixir: defender.warBonusDarkElixir,
      layout: defender.layout,
      playerVillage: syntheticAttacker,
    });

    const deployPoints = pickPerimeterDeployPoints(battle, defender.rank + log.stars * 3);
    const p0 = deployPoints[0];
    const p1 = deployPoints[1 % deployPoints.length];
    const p2 = deployPoints[2 % deployPoints.length];

    const plan: Array<{
      atSec: number;
      card: NonNullable<typeof battle.selectedCard>;
      gx: number;
      gy: number;
    }> = [];

    for (let i = 0; i < syntheticAttacker.army.giant; i++) {
      plan.push({ atSec: 0.2 + i * 0.15, card: { kind: 'troop', type: 'giant' }, gx: p0.gx, gy: p0.gy });
    }
    for (let i = 0; i < syntheticAttacker.army.wall_breaker; i++) {
      plan.push({
        atSec: 0.9 + i * 0.2,
        card: { kind: 'troop', type: 'wall_breaker' },
        gx: p0.gx,
        gy: p0.gy,
      });
    }
    for (let i = 0; i < syntheticAttacker.army.barbarian; i++) {
      const pt = i % 2 === 0 ? p0 : p1;
      plan.push({
        atSec: 1.3 + i * 0.12,
        card: { kind: 'troop', type: 'barbarian' },
        gx: pt.gx,
        gy: pt.gy,
      });
    }
    for (let i = 0; i < syntheticAttacker.army.archer; i++) {
      const pt = i % 2 === 0 ? p1 : p2;
      plan.push({
        atSec: 2.0 + i * 0.12,
        card: { kind: 'troop', type: 'archer' },
        gx: pt.gx,
        gy: pt.gy,
      });
    }
    for (let i = 0; i < syntheticAttacker.army.goblin; i++) {
      plan.push({
        atSec: 3.1 + i * 0.14,
        card: { kind: 'troop', type: 'goblin' },
        gx: p2.gx,
        gy: p2.gy,
      });
    }
    for (let i = 0; i < syntheticAttacker.army.balloon; i++) {
      plan.push({
        atSec: 3.6 + i * 0.3,
        card: { kind: 'troop', type: 'balloon' },
        gx: p1.gx,
        gy: p1.gy,
      });
    }
    if (syntheticAttacker.spells.heal > 0) {
      plan.push({ atSec: 4.5, card: { kind: 'spell', type: 'heal' }, gx: 12.5, gy: 12.5 });
    }
    if (syntheticAttacker.spells.rage > 0) {
      plan.push({ atSec: 5.5, card: { kind: 'spell', type: 'rage' }, gx: 12.5, gy: 12.5 });
    }

    plan.sort((a, b) => a.atSec - b.atSec);

    let cursor = 0;
    const dt = 0.05;
    let guard = 0;
    while (battle.phase !== 'ended' && guard < 2400) {
      while (cursor < plan.length && battle.elapsedSec + 1e-6 >= plan[cursor].atSec) {
        battle.selectedCard = plan[cursor].card;
        deployCardAt(battle, plan[cursor].gx, plan[cursor].gy, pools);
        cursor += 1;
      }
      stepBattle(battle, dt, pools);
      guard += 1;
    }
    if (battle.phase !== 'ended') {
      finalizeBattle(battle, true);
    }
    builtReplay = buildReplayFromBattle(battle, log.timestampMs);
  });

  return builtReplay;
}
