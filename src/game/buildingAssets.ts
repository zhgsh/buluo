import type { BuildingType } from './types';
import { createSpriteRegistry, type CachedSprite } from './spriteCache';

import imgAirDefense from '../assets/sprites/bldg_air_defense.png';
import imgArcherTower from '../assets/sprites/bldg_archer_tower.png';
import imgArmyCamp from '../assets/sprites/bldg_army_camp.png';
import imgBarracks from '../assets/sprites/bldg_barracks.png';
import imgBuildersHut from '../assets/sprites/bldg_builders_hut.png';
import imgCannon from '../assets/sprites/bldg_cannon.png';
import imgClanCastle from '../assets/sprites/bldg_clan_castle.png';
import imgElixirCollector from '../assets/sprites/bldg_elixir_collector.png';
import imgElixirStorage from '../assets/sprites/bldg_elixir_storage.png';
import imgFlag from '../assets/sprites/bldg_flag.png';
import imgFlowerBed from '../assets/sprites/bldg_flower_bed.png';
import imgGoldMine from '../assets/sprites/bldg_gold_mine.png';
import imgGoldStorage from '../assets/sprites/bldg_gold_storage.png';
import imgMortar from '../assets/sprites/bldg_mortar.png';
import imgSpellFactory from '../assets/sprites/bldg_spell_factory.png';
import imgStatue from '../assets/sprites/bldg_statue.png';
import imgTownHall from '../assets/sprites/bldg_town_hall.png';
import imgWall from '../assets/sprites/bldg_wall.png';
import imgWizardTower from '../assets/sprites/bldg_wizard_tower.png';

export type ProcessedBuildingSprite = CachedSprite;

const BARBARIAN_KING_ALTAR_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <linearGradient id="altarStone" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#64748b"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <linearGradient id="altarCarpet" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#dc2626"/>
      <stop offset="100%" stop-color="#7f1d1d"/>
    </linearGradient>
    <linearGradient id="crownGold" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fef08a"/>
      <stop offset="50%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#b45309"/>
    </linearGradient>
  </defs>
  <polygon points="48,18 86,38 48,58 10,38" fill="#475569" stroke="#0f172a" stroke-width="2.5"/>
  <polygon points="10,38 48,58 48,74 10,54" fill="#334155" stroke="#0f172a" stroke-width="2.5"/>
  <polygon points="86,38 48,58 48,74 86,54" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>
  <polygon points="48,25 72,38 48,51 24,38" fill="url(#altarCarpet)" stroke="#f59e0b" stroke-width="1.8"/>
  <rect x="44" y="14" width="8" height="24" rx="1.5" fill="#e2e8f0" stroke="#334155" stroke-width="1.5"/>
  <rect x="36" y="16" width="24" height="5" rx="2" fill="url(#crownGold)" stroke="#78350f" stroke-width="1.5"/>
  <polygon points="34,54 39,40 44,47 48,36 52,47 57,40 62,54" fill="url(#crownGold)" stroke="#78350f" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="22" cy="38" r="4" fill="#ea580c" stroke="#fde047" stroke-width="1.5"/>
  <circle cx="74" cy="38" r="4" fill="#ea580c" stroke="#fde047" stroke-width="1.5"/>
</svg>
`.trim())}`;

function encodeBuildingSvg(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

const ARCHER_QUEEN_ALTAR_SVG = encodeBuildingSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <polygon points="48,18 86,38 48,58 10,38" fill="#4c1d95" stroke="#0f172a" stroke-width="2.5"/>
  <polygon points="10,38 48,58 48,74 10,54" fill="#3b0764" stroke="#0f172a" stroke-width="2.5"/>
  <polygon points="86,38 48,58 48,74 86,54" fill="#2e1065" stroke="#0f172a" stroke-width="2.5"/>
  <polygon points="48,25 72,38 48,51 24,38" fill="#7e22ce" stroke="#e879f9" stroke-width="1.8"/>
  <path d="M36 46 Q48 18 60 46" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
  <polygon points="48,16 53,28 48,25 43,28" fill="#f0abfc" stroke="#581c87" stroke-width="1.4"/>
  <circle cx="22" cy="38" r="4" fill="#c084fc" stroke="#fde047" stroke-width="1.5"/>
  <circle cx="74" cy="38" r="4" fill="#c084fc" stroke="#fde047" stroke-width="1.5"/>
</svg>
`);

const LABORATORY_SVG = encodeBuildingSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <polygon points="48,32 82,48 48,64 14,48" fill="#64748b" stroke="#0f172a" stroke-width="2.2"/>
  <polygon points="14,48 48,64 48,80 14,64" fill="#475569" stroke="#0f172a" stroke-width="2.2"/>
  <polygon points="82,48 48,64 48,80 82,64" fill="#334155" stroke="#0f172a" stroke-width="2.2"/>
  <path d="M26 48 Q48 12 70 48 Z" fill="#0284c7" stroke="#0c4a6e" stroke-width="2.4"/>
  <ellipse cx="48" cy="34" rx="14" ry="8" fill="#38bdf8" stroke="#bae6fd" stroke-width="1.8"/>
  <rect x="44" y="12" width="8" height="16" rx="2" fill="#94a3b8" stroke="#0f172a" stroke-width="1.8"/>
  <circle cx="48" cy="11" r="4.5" fill="#fde047" stroke="#78350f" stroke-width="1.5"/>
</svg>
`);

const DARK_ELIXIR_DRILL_SVG = encodeBuildingSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <polygon points="48,40 80,56 48,72 16,56" fill="#334155" stroke="#0f172a" stroke-width="2.2"/>
  <polygon points="16,56 48,72 48,84 16,68" fill="#1e293b" stroke="#0f172a" stroke-width="2.2"/>
  <polygon points="80,56 48,72 48,84 80,68" fill="#0f172a" stroke="#0f172a" stroke-width="2.2"/>
  <path d="M32 54 L48 16 L64 54" fill="none" stroke="#94a3b8" stroke-width="4" stroke-linejoin="round"/>
  <rect x="44" y="24" width="8" height="34" rx="2" fill="#475569" stroke="#0f172a" stroke-width="1.8"/>
  <ellipse cx="48" cy="56" rx="12" ry="7" fill="#18181b" stroke="#a855f7" stroke-width="2"/>
  <circle cx="48" cy="16" r="5" fill="#f59e0b" stroke="#78350f" stroke-width="1.8"/>
</svg>
`);

const DARK_ELIXIR_STORAGE_SVG = encodeBuildingSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <polygon points="48,42 82,58 48,74 14,58" fill="#475569" stroke="#0f172a" stroke-width="2.2"/>
  <rect x="26" y="24" width="44" height="36" rx="6" fill="#18181b" stroke="#64748b" stroke-width="3"/>
  <rect x="30" y="34" width="36" height="22" rx="3" fill="#27272a" stroke="#a855f7" stroke-width="1.6"/>
  <rect x="26" y="39" width="44" height="5" fill="#94a3b8"/>
  <circle cx="48" cy="24" r="6" fill="#475569" stroke="#0f172a" stroke-width="2"/>
</svg>
`);

const DARK_BARRACKS_SVG = encodeBuildingSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <polygon points="48,36 82,52 48,68 14,52" fill="#3f3f46" stroke="#09090b" stroke-width="2.2"/>
  <polygon points="14,52 48,68 48,82 14,66" fill="#27272a" stroke="#09090b" stroke-width="2.2"/>
  <polygon points="82,52 48,68 48,82 82,66" fill="#18181b" stroke="#09090b" stroke-width="2.2"/>
  <polygon points="18,48 48,18 78,48 48,62" fill="#581c87" stroke="#1e1b4b" stroke-width="2.4"/>
  <circle cx="48" cy="38" r="8" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/>
  <circle cx="45" cy="37" r="1.8" fill="#0f172a"/>
  <circle cx="51" cy="37" r="1.8" fill="#0f172a"/>
</svg>
`);

const HIDDEN_TESLA_SVG = encodeBuildingSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <polygon points="48,50 76,64 48,78 20,64" fill="#475569" stroke="#0f172a" stroke-width="2.2"/>
  <rect x="42" y="28" width="12" height="34" rx="3" fill="#64748b" stroke="#0f172a" stroke-width="2"/>
  <ellipse cx="48" cy="34" rx="14" ry="5" fill="#b45309" stroke="#451a03" stroke-width="1.8"/>
  <ellipse cx="48" cy="44" rx="12" ry="4.5" fill="#d97706" stroke="#451a03" stroke-width="1.8"/>
  <circle cx="48" cy="20" r="9" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2.4"/>
  <circle cx="48" cy="20" r="4" fill="#ffffff"/>
</svg>
`);

const BOMB_TRAP_SVG = encodeBuildingSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <ellipse cx="48" cy="64" rx="22" ry="12" fill="#3f6212" fill-opacity="0.45"/>
  <circle cx="48" cy="52" r="20" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
  <ellipse cx="41" cy="44" rx="5" ry="3.5" fill="#64748b"/>
  <rect x="44" y="28" width="8" height="7" rx="2" fill="#475569" stroke="#0f172a" stroke-width="2"/>
  <path d="M48 28 Q54 18 62 22" fill="none" stroke="#a16207" stroke-width="3" stroke-linecap="round"/>
  <circle cx="63" cy="22" r="4.5" fill="#f97316"/>
  <circle cx="63" cy="22" r="2.2" fill="#fef08a"/>
</svg>
`);

const SPRING_TRAP_SVG = encodeBuildingSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <polygon points="48,34 80,50 48,66 16,50" fill="#b45309" stroke="#451a03" stroke-width="2.6"/>
  <polygon points="48,40 70,50 48,60 26,50" fill="#92400e" stroke="#f59e0b" stroke-width="1.8"/>
  <path d="M36 52 Q48 42 60 52" fill="none" stroke="#cbd5e1" stroke-width="4"/>
  <circle cx="48" cy="50" r="5" fill="#64748b" stroke="#0f172a" stroke-width="1.8"/>
</svg>
`);

const AIR_BOMB_SVG = encodeBuildingSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <line x1="48" y1="68" x2="48" y2="48" stroke="#475569" stroke-width="3"/>
  <ellipse cx="48" cy="70" rx="14" ry="7" fill="#334155" stroke="#0f172a" stroke-width="2"/>
  <circle cx="48" cy="36" r="18" fill="#dc2626" stroke="#450a0a" stroke-width="2.8"/>
  <path d="M34 36 H62 M48 22 V50" stroke="#1e293b" stroke-width="3"/>
  <circle cx="48" cy="36" r="6" fill="#fef08a" stroke="#7f1d1d" stroke-width="2"/>
</svg>
`);

const GIANT_BOMB_SVG = encodeBuildingSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <polygon points="48,38 84,56 48,74 12,56" fill="#57534e" stroke="#1c1917" stroke-width="2.2"/>
  <circle cx="48" cy="48" r="22" fill="#1c1917" stroke="#09090b" stroke-width="3"/>
  <rect x="26" y="45" width="44" height="7" rx="2" fill="#b45309" stroke="#451a03" stroke-width="1.6"/>
  <circle cx="48" cy="48" r="6" fill="#ef4444" stroke="#fef08a" stroke-width="1.8"/>
  <path d="M48 26 Q56 14 66 18" fill="none" stroke="#d97706" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="67" cy="18" r="5" fill="#f97316"/>
  <circle cx="67" cy="18" r="2.5" fill="#fef08a"/>
</svg>
`);

export const BUILDING_IMAGE_URLS: Record<BuildingType, string> = {
  town_hall: imgTownHall,
  gold_mine: imgGoldMine,
  elixir_collector: imgElixirCollector,
  dark_elixir_drill: DARK_ELIXIR_DRILL_SVG,
  gold_storage: imgGoldStorage,
  elixir_storage: imgElixirStorage,
  dark_elixir_storage: DARK_ELIXIR_STORAGE_SVG,
  builders_hut: imgBuildersHut,
  army_camp: imgArmyCamp,
  barracks: imgBarracks,
  dark_barracks: DARK_BARRACKS_SVG,
  laboratory: LABORATORY_SVG,
  spell_factory: imgSpellFactory,
  clan_castle: imgClanCastle,
  cannon: imgCannon,
  archer_tower: imgArcherTower,
  mortar: imgMortar,
  air_defense: imgAirDefense,
  wizard_tower: imgWizardTower,
  hidden_tesla: HIDDEN_TESLA_SVG,
  wall: imgWall,
  bomb: BOMB_TRAP_SVG,
  spring_trap: SPRING_TRAP_SVG,
  giant_bomb: GIANT_BOMB_SVG,
  air_bomb: AIR_BOMB_SVG,
  flag: imgFlag,
  flower_bed: imgFlowerBed,
  statue: imgStatue,
  barbarian_king_altar: BARBARIAN_KING_ALTAR_SVG,
  archer_queen_altar: ARCHER_QUEEN_ALTAR_SVG,
};

const registry = createSpriteRegistry<BuildingType>('building', BUILDING_IMAGE_URLS);

export function subscribeBuildingSprites(fn: () => void): () => void {
  return registry.subscribe(fn);
}

export function preloadBuildingSprites() {
  registry.preloadAll();
}

export function getBuildingSprite(type: BuildingType): ProcessedBuildingSprite | null {
  return registry.getSprite(type);
}
