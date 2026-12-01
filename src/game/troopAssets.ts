import type { BattleState, SpellType, TroopType } from './types';
import { createSpriteRegistry, type CachedSprite } from './spriteCache';

import imgArcher from '../assets/sprites/troop_archer.png';
import imgBalloon from '../assets/sprites/troop_balloon.png';
import imgBarbarian from '../assets/sprites/troop_barbarian.png';
import imgGiant from '../assets/sprites/troop_giant.png';
import imgGoblin from '../assets/sprites/troop_goblin.png';
import imgWallBreaker from '../assets/sprites/troop_wall_breaker.png';

export type ProcessedTroopSprite = CachedSprite;
export type ProcessedSpellSprite = CachedSprite;

export interface SpriteSheetMapping {
  imageUrl: string;
  objectPosition: string;
  scaleClass: string;
  frameBgClass: string;
  selectedBorderClass: string;
  selectedHaloClass: string;
}

function encodeSvgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

const HEAL_SPELL_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="healGlow" cx="50%" cy="54%" r="48%">
      <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#facc15" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="healLiquid" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef9c3"/>
      <stop offset="45%" stop-color="#facc15"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
    <linearGradient id="glassRim" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fffbeb"/>
      <stop offset="100%" stop-color="#fde68a"/>
    </linearGradient>
  </defs>
  <circle cx="48" cy="54" r="38" fill="url(#healGlow)"/>
  <rect x="38" y="12" width="20" height="10" rx="3" fill="#92400e" stroke="#451a03" stroke-width="2.5"/>
  <rect x="34" y="20" width="28" height="8" rx="3" fill="#e2e8f0" stroke="#451a03" stroke-width="2.5"/>
  <path d="M40 28 L56 28 L60 37 C70 43 75 54 73 65 C71 77 61 84 48 84 C35 84 25 77 23 65 C21 54 26 43 36 37 Z" fill="url(#glassRim)" fill-opacity="0.28" stroke="#451a03" stroke-width="3" stroke-linejoin="round"/>
  <path d="M27 56 C27 47 34 40 48 40 C62 40 69 47 69 56 C70 70 61 80 48 80 C35 80 26 70 27 56 Z" fill="url(#healLiquid)" stroke="#b45309" stroke-width="2"/>
  <path d="M44 48 H52 V56 H60 V64 H52 V72 H44 V64 H36 V56 H44 Z" fill="#fffbeb" stroke="#92400e" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="36" cy="50" rx="4" ry="8" transform="rotate(-22 36 50)" fill="#ffffff" fill-opacity="0.72"/>
  <circle cx="63" cy="34" r="2.5" fill="#fef08a"/>
  <circle cx="31" cy="32" r="2" fill="#fef9c3"/>
</svg>
`);

const RAGE_SPELL_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="rageGlow" cx="50%" cy="54%" r="48%">
      <stop offset="0%" stop-color="#f0abfc" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#a855f7" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#6b21a8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rageLiquid" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f5d0fe"/>
      <stop offset="45%" stop-color="#c026d3"/>
      <stop offset="100%" stop-color="#6b21a8"/>
    </linearGradient>
    <linearGradient id="rageGlass" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fae8ff"/>
      <stop offset="100%" stop-color="#d8b4fe"/>
    </linearGradient>
  </defs>
  <circle cx="48" cy="54" r="38" fill="url(#rageGlow)"/>
  <rect x="38" y="12" width="20" height="10" rx="3" fill="#78350f" stroke="#2e1065" stroke-width="2.5"/>
  <rect x="34" y="20" width="28" height="8" rx="3" fill="#e2e8f0" stroke="#2e1065" stroke-width="2.5"/>
  <path d="M40 28 L56 28 L60 37 C70 43 75 54 73 65 C71 77 61 84 48 84 C35 84 25 77 23 65 C21 54 26 43 36 37 Z" fill="url(#rageGlass)" fill-opacity="0.28" stroke="#2e1065" stroke-width="3" stroke-linejoin="round"/>
  <path d="M27 56 C27 47 34 40 48 40 C62 40 69 47 69 56 C70 70 61 80 48 80 C35 80 26 70 27 56 Z" fill="url(#rageLiquid)" stroke="#581c87" stroke-width="2"/>
  <polygon points="52,44 40,60 48,60 44,75 58,56 49,56" fill="#fef08a" stroke="#4a044e" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="36" cy="50" rx="4" ry="8" transform="rotate(-22 36 50)" fill="#ffffff" fill-opacity="0.68"/>
  <path d="M25 38 L30 33 M71 38 L66 33" stroke="#f0abfc" stroke-width="2.5" stroke-linecap="round"/>
</svg>
`);

const LIGHTNING_SPELL_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="boltGlow" cx="50%" cy="54%" r="48%">
      <stop offset="0%" stop-color="#bae6fd" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#0284c7" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#0369a1" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="boltLiquid" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#e0f2fe"/>
      <stop offset="45%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#0369a1"/>
    </linearGradient>
  </defs>
  <circle cx="48" cy="54" r="38" fill="url(#boltGlow)"/>
  <rect x="38" y="12" width="20" height="10" rx="3" fill="#78350f" stroke="#0c4a6e" stroke-width="2.5"/>
  <rect x="34" y="20" width="28" height="8" rx="3" fill="#e2e8f0" stroke="#0c4a6e" stroke-width="2.5"/>
  <path d="M40 28 L56 28 L60 37 C70 43 75 54 73 65 C71 77 61 84 48 84 C35 84 25 77 23 65 C21 54 26 43 36 37 Z" fill="#e0f2fe" fill-opacity="0.28" stroke="#0c4a6e" stroke-width="3" stroke-linejoin="round"/>
  <path d="M27 56 C27 47 34 40 48 40 C62 40 69 47 69 56 C70 70 61 80 48 80 C35 80 26 70 27 56 Z" fill="url(#boltLiquid)" stroke="#075985" stroke-width="2"/>
  <polygon points="52,42 39,60 48,60 43,77 59,56 50,56" fill="#fef08a" stroke="#0c4a6e" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="36" cy="50" rx="4" ry="8" transform="rotate(-22 36 50)" fill="#ffffff" fill-opacity="0.7"/>
</svg>
`);

const JUMP_SPELL_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="jumpGlow" cx="50%" cy="54%" r="48%">
      <stop offset="0%" stop-color="#bbf7d0" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#22c55e" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#15803d" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="jumpLiquid" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#dcfce7"/>
      <stop offset="45%" stop-color="#4ade80"/>
      <stop offset="100%" stop-color="#15803d"/>
    </linearGradient>
  </defs>
  <circle cx="48" cy="54" r="38" fill="url(#jumpGlow)"/>
  <rect x="38" y="12" width="20" height="10" rx="3" fill="#78350f" stroke="#14532d" stroke-width="2.5"/>
  <rect x="34" y="20" width="28" height="8" rx="3" fill="#e2e8f0" stroke="#14532d" stroke-width="2.5"/>
  <path d="M40 28 L56 28 L60 37 C70 43 75 54 73 65 C71 77 61 84 48 84 C35 84 25 77 23 65 C21 54 26 43 36 37 Z" fill="#dcfce7" fill-opacity="0.28" stroke="#14532d" stroke-width="3" stroke-linejoin="round"/>
  <path d="M27 56 C27 47 34 40 48 40 C62 40 69 47 69 56 C70 70 61 80 48 80 C35 80 26 70 27 56 Z" fill="url(#jumpLiquid)" stroke="#166534" stroke-width="2"/>
  <path d="M34 68 Q48 46 62 68" fill="none" stroke="#fef08a" stroke-width="4" stroke-linecap="round"/>
  <polygon points="62,56 66,69 54,67" fill="#fef08a" stroke="#14532d" stroke-width="1.5"/>
  <ellipse cx="36" cy="50" rx="4" ry="8" transform="rotate(-22 36 50)" fill="#ffffff" fill-opacity="0.68"/>
</svg>
`);

const FREEZE_SPELL_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="iceGlow" cx="50%" cy="54%" r="48%">
      <stop offset="0%" stop-color="#cffafe" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#06b6d4" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#0e7490" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="iceLiquid" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ecfeff"/>
      <stop offset="45%" stop-color="#22d3ee"/>
      <stop offset="100%" stop-color="#0e7490"/>
    </linearGradient>
  </defs>
  <circle cx="48" cy="54" r="38" fill="url(#iceGlow)"/>
  <rect x="38" y="12" width="20" height="10" rx="3" fill="#78350f" stroke="#164e63" stroke-width="2.5"/>
  <rect x="34" y="20" width="28" height="8" rx="3" fill="#e2e8f0" stroke="#164e63" stroke-width="2.5"/>
  <path d="M40 28 L56 28 L60 37 C70 43 75 54 73 65 C71 77 61 84 48 84 C35 84 25 77 23 65 C21 54 26 43 36 37 Z" fill="#ecfeff" fill-opacity="0.32" stroke="#164e63" stroke-width="3" stroke-linejoin="round"/>
  <path d="M27 56 C27 47 34 40 48 40 C62 40 69 47 69 56 C70 70 61 80 48 80 C35 80 26 70 27 56 Z" fill="url(#iceLiquid)" stroke="#155e75" stroke-width="2"/>
  <path d="M48 45 V75 M35 52 L61 68 M61 52 L35 68" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
  <ellipse cx="36" cy="50" rx="4" ry="8" transform="rotate(-22 36 50)" fill="#ffffff" fill-opacity="0.72"/>
</svg>
`);

const MINION_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="minionGlow" cx="50%" cy="50%" r="48%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#1e1b4b" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="48" cy="50" r="40" fill="url(#minionGlow)"/>
  <path d="M12 40 Q26 20 38 42 L24 54 Z" fill="#312e81" stroke="#0f172a" stroke-width="2.5"/>
  <path d="M84 40 Q70 20 58 42 L72 54 Z" fill="#312e81" stroke="#0f172a" stroke-width="2.5"/>
  <ellipse cx="48" cy="54" rx="18" ry="22" fill="#0284c7" stroke="#0f172a" stroke-width="2.8"/>
  <path d="M35 35 L26 18 L40 31 Z" fill="#bae6fd" stroke="#0f172a" stroke-width="2"/>
  <path d="M61 35 L70 18 L56 31 Z" fill="#bae6fd" stroke="#0f172a" stroke-width="2"/>
  <circle cx="41" cy="48" r="3.5" fill="#fef08a"/>
  <circle cx="55" cy="48" r="3.5" fill="#fef08a"/>
  <path d="M40 60 Q48 66 56 60" fill="none" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>
</svg>
`);

const HOG_RIDER_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <ellipse cx="48" cy="64" rx="28" ry="18" fill="#78350f" stroke="#291408" stroke-width="2.8"/>
  <circle cx="68" cy="62" r="11" fill="#92400e" stroke="#291408" stroke-width="2.4"/>
  <ellipse cx="75" cy="64" rx="5" ry="4" fill="#fca5a5" stroke="#291408" stroke-width="1.8"/>
  <path d="M66 68 Q73 74 78 66" fill="none" stroke="#fef9c3" stroke-width="3" stroke-linecap="round"/>
  <circle cx="44" cy="36" r="14" fill="#9a5b32" stroke="#291408" stroke-width="2.6"/>
  <path d="M38 24 L44 10 L50 24 Z" fill="#1c1917" stroke="#09090b" stroke-width="2"/>
  <path d="M36 42 Q44 50 52 42" fill="#1c1917"/>
  <circle cx="40" cy="34" r="2.2" fill="#ffffff"/>
  <circle cx="49" cy="34" r="2.2" fill="#ffffff"/>
  <rect x="16" y="24" width="6" height="36" rx="2" transform="rotate(-24 16 24)" fill="#78350f" stroke="#1c130b" stroke-width="1.8"/>
  <rect x="6" y="16" width="22" height="14" rx="3" transform="rotate(-24 16 24)" fill="#64748b" stroke="#0f172a" stroke-width="2.2"/>
</svg>
`);

const VALKYRIE_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <path d="M24 38 Q48 16 72 38 L78 66 Q48 56 18 66 Z" fill="#ea580c" stroke="#431407" stroke-width="2.6"/>
  <circle cx="48" cy="40" r="16" fill="#fed7aa" stroke="#431407" stroke-width="2.6"/>
  <path d="M32 34 Q48 18 64 34 Q58 24 48 24 Q38 24 32 34 Z" fill="#f97316" stroke="#7c2d12" stroke-width="2"/>
  <circle cx="42" cy="40" r="2.5" fill="#1c130b"/>
  <circle cx="54" cy="40" r="2.5" fill="#1c130b"/>
  <path d="M43 47 Q48 51 53 47" fill="none" stroke="#9a3412" stroke-width="2" stroke-linecap="round"/>
  <rect x="45" y="16" width="6" height="66" rx="2" transform="rotate(34 48 48)" fill="#78350f" stroke="#1c130b" stroke-width="1.8"/>
  <path d="M62 18 Q84 24 72 44 Q64 34 62 18 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="2.2"/>
  <path d="M34 78 Q12 72 24 52 Q32 62 34 78 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="2.2"/>
</svg>
`);

export const TROOP_IMAGE_URLS: Record<TroopType, string> = {
  barbarian: imgBarbarian,
  archer: imgArcher,
  giant: imgGiant,
  goblin: imgGoblin,
  wall_breaker: imgWallBreaker,
  balloon: imgBalloon,
  minion: MINION_SVG,
  hog_rider: HOG_RIDER_SVG,
  valkyrie: VALKYRIE_SVG,
};

export const SPELL_IMAGE_URLS: Record<SpellType, string> = {
  heal: HEAL_SPELL_SVG,
  rage: RAGE_SPELL_SVG,
  lightning: LIGHTNING_SPELL_SVG,
  jump: JUMP_SPELL_SVG,
  freeze: FREEZE_SPELL_SVG,
};

export const TROOP_SPRITE_MAPPINGS: Record<TroopType, SpriteSheetMapping> = {
  barbarian: {
    imageUrl: TROOP_IMAGE_URLS.barbarian,
    objectPosition: '50% 38%',
    scaleClass: 'scale-110',
    frameBgClass: 'bg-gradient-to-b from-amber-900/80 to-[#24160c]',
    selectedBorderClass: 'border-amber-300',
    selectedHaloClass: 'shadow-[0_0_16px_rgba(251,191,36,0.65),0_4px_0_#78350f]',
  },
  archer: {
    imageUrl: TROOP_IMAGE_URLS.archer,
    objectPosition: '50% 35%',
    scaleClass: 'scale-110',
    frameBgClass: 'bg-gradient-to-b from-rose-950/80 to-[#24160c]',
    selectedBorderClass: 'border-amber-300',
    selectedHaloClass: 'shadow-[0_0_16px_rgba(251,191,36,0.65),0_4px_0_#78350f]',
  },
  giant: {
    imageUrl: TROOP_IMAGE_URLS.giant,
    objectPosition: '50% 32%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-orange-950/85 to-[#24160c]',
    selectedBorderClass: 'border-amber-300',
    selectedHaloClass: 'shadow-[0_0_16px_rgba(251,191,36,0.65),0_4px_0_#78350f]',
  },
  goblin: {
    imageUrl: TROOP_IMAGE_URLS.goblin,
    objectPosition: '50% 40%',
    scaleClass: 'scale-110',
    frameBgClass: 'bg-gradient-to-b from-emerald-950/85 to-[#24160c]',
    selectedBorderClass: 'border-amber-300',
    selectedHaloClass: 'shadow-[0_0_16px_rgba(251,191,36,0.65),0_4px_0_#78350f]',
  },
  wall_breaker: {
    imageUrl: TROOP_IMAGE_URLS.wall_breaker,
    objectPosition: '50% 40%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-slate-800/90 to-[#1f1612]',
    selectedBorderClass: 'border-amber-300',
    selectedHaloClass: 'shadow-[0_0_16px_rgba(251,191,36,0.65),0_4px_0_#78350f]',
  },
  balloon: {
    imageUrl: TROOP_IMAGE_URLS.balloon,
    objectPosition: '50% 45%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-red-950/85 to-[#24160c]',
    selectedBorderClass: 'border-amber-300',
    selectedHaloClass: 'shadow-[0_0_16px_rgba(251,191,36,0.65),0_4px_0_#78350f]',
  },
  minion: {
    imageUrl: TROOP_IMAGE_URLS.minion,
    objectPosition: '50% 50%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-indigo-950/90 to-[#131126]',
    selectedBorderClass: 'border-sky-300',
    selectedHaloClass: 'shadow-[0_0_16px_rgba(56,189,248,0.65),0_4px_0_#312e81]',
  },
  hog_rider: {
    imageUrl: TROOP_IMAGE_URLS.hog_rider,
    objectPosition: '50% 50%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-stone-900/90 to-[#1f1410]',
    selectedBorderClass: 'border-amber-300',
    selectedHaloClass: 'shadow-[0_0_16px_rgba(251,191,36,0.65),0_4px_0_#78350f]',
  },
  valkyrie: {
    imageUrl: TROOP_IMAGE_URLS.valkyrie,
    objectPosition: '50% 50%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-orange-950/90 to-[#24120c]',
    selectedBorderClass: 'border-orange-300',
    selectedHaloClass: 'shadow-[0_0_16px_rgba(249,115,22,0.7),0_4px_0_#7c2d12]',
  },
};

export const SPELL_SPRITE_MAPPINGS: Record<SpellType, SpriteSheetMapping> = {
  heal: {
    imageUrl: SPELL_IMAGE_URLS.heal,
    objectPosition: '50% 50%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-yellow-900/80 to-[#24160c]',
    selectedBorderClass: 'border-yellow-300',
    selectedHaloClass: 'shadow-[0_0_18px_rgba(250,204,21,0.72),0_4px_0_#78350f]',
  },
  rage: {
    imageUrl: SPELL_IMAGE_URLS.rage,
    objectPosition: '50% 50%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-purple-950/85 to-[#201228]',
    selectedBorderClass: 'border-fuchsia-300',
    selectedHaloClass: 'shadow-[0_0_18px_rgba(217,70,239,0.72),0_4px_0_#581c87]',
  },
  lightning: {
    imageUrl: SPELL_IMAGE_URLS.lightning,
    objectPosition: '50% 50%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-sky-900/85 to-[#0c1e2e]',
    selectedBorderClass: 'border-sky-300',
    selectedHaloClass: 'shadow-[0_0_18px_rgba(56,189,248,0.75),0_4px_0_#0369a1]',
  },
  jump: {
    imageUrl: SPELL_IMAGE_URLS.jump,
    objectPosition: '50% 50%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-emerald-950/85 to-[#0d2415]',
    selectedBorderClass: 'border-emerald-300',
    selectedHaloClass: 'shadow-[0_0_18px_rgba(74,222,128,0.72),0_4px_0_#166534]',
  },
  freeze: {
    imageUrl: SPELL_IMAGE_URLS.freeze,
    objectPosition: '50% 50%',
    scaleClass: 'scale-105',
    frameBgClass: 'bg-gradient-to-b from-cyan-950/85 to-[#0c2229]',
    selectedBorderClass: 'border-cyan-300',
    selectedHaloClass: 'shadow-[0_0_18px_rgba(34,211,238,0.75),0_4px_0_#0e7490]',
  },
};

export const HERO_KING_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="kingAura" cx="50%" cy="54%" r="48%">
      <stop offset="0%" stop-color="#fde047" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="#b45309" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="kingCrown" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fef08a"/>
      <stop offset="50%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#92400e"/>
    </linearGradient>
  </defs>
  <circle cx="48" cy="52" r="40" fill="url(#kingAura)"/>
  <circle cx="48" cy="54" r="24" fill="#fed7aa" stroke="#451a03" stroke-width="3"/>
  <path d="M26 48 Q48 34 70 48 L67 55 Q48 44 29 55 Z" fill="#eab308" stroke="#78350f" stroke-width="2"/>
  <path d="M32 62 Q48 73 64 62" fill="none" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>
  <circle cx="40" cy="52" r="3" fill="#1c130b"/>
  <circle cx="56" cy="52" r="3" fill="#1c130b"/>
  <polygon points="27,36 31,14 41,25 48,10 55,25 65,14 69,36" fill="url(#kingCrown)" stroke="#451a03" stroke-width="2.6" stroke-linejoin="round"/>
  <circle cx="48" cy="24" r="3.5" fill="#dc2626" stroke="#78350f" stroke-width="1"/>
  <rect x="64" y="56" width="18" height="20" rx="4" fill="#475569" stroke="#0f172a" stroke-width="2.5"/>
  <circle cx="70" cy="62" r="2" fill="#e2e8f0"/>
  <circle cx="76" cy="62" r="2" fill="#e2e8f0"/>
</svg>
`);

export const HERO_ABILITY_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="fistGlow" cx="50%" cy="50%" r="48%">
      <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#f59e0b" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#ea580c" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="48" cy="48" r="42" fill="url(#fistGlow)"/>
  <path d="M26 52 L26 36 Q26 28 34 28 L60 28 Q70 28 70 38 L70 58 Q70 72 54 72 L38 72 Q26 72 26 58 Z" fill="#475569" stroke="#0f172a" stroke-width="3"/>
  <rect x="30" y="34" width="9" height="16" rx="3" fill="#64748b" stroke="#0f172a" stroke-width="2"/>
  <rect x="40" y="32" width="9" height="18" rx="3" fill="#64748b" stroke="#0f172a" stroke-width="2"/>
  <rect x="50" y="32" width="9" height="18" rx="3" fill="#64748b" stroke="#0f172a" stroke-width="2"/>
  <rect x="60" y="36" width="8" height="15" rx="3" fill="#64748b" stroke="#0f172a" stroke-width="2"/>
  <polygon points="32,26 35,16 38,26" fill="#f59e0b" stroke="#78350f" stroke-width="1.5"/>
  <polygon points="44,24 48,12 52,24" fill="#f59e0b" stroke="#78350f" stroke-width="1.5"/>
  <polygon points="58,26 61,16 64,26" fill="#f59e0b" stroke="#78350f" stroke-width="1.5"/>
  <rect x="32" y="64" width="32" height="10" rx="3" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
</svg>
`);

export const HERO_QUEEN_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="queenAura" cx="50%" cy="54%" r="48%">
      <stop offset="0%" stop-color="#e879f9" stop-opacity="0.78"/>
      <stop offset="100%" stop-color="#581c87" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="48" cy="52" r="40" fill="url(#queenAura)"/>
  <path d="M22 68 Q48 28 74 68 L68 82 Q48 74 28 82 Z" fill="#6b21a8" stroke="#2e1065" stroke-width="2.5"/>
  <circle cx="48" cy="50" r="20" fill="#fed7aa" stroke="#451a03" stroke-width="2.6"/>
  <path d="M28 45 Q48 26 68 45 Q60 36 48 36 Q36 36 28 45 Z" fill="#9333ea" stroke="#3b0764" stroke-width="2"/>
  <circle cx="41" cy="49" r="2.6" fill="#1e1b4b"/>
  <circle cx="55" cy="49" r="2.6" fill="#1e1b4b"/>
  <polygon points="31,34 36,14 43,24 48,10 53,24 60,14 65,34" fill="#fde047" stroke="#78350f" stroke-width="2.2" stroke-linejoin="round"/>
  <rect x="58" y="54" width="24" height="6" rx="2" fill="#f59e0b" stroke="#451a03" stroke-width="1.6"/>
  <path d="M70 42 Q82 57 70 72" fill="none" stroke="#c084fc" stroke-width="3" stroke-linecap="round"/>
</svg>
`);

export const HERO_QUEEN_ABILITY_SVG = encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="cloakGlow" cx="50%" cy="50%" r="48%">
      <stop offset="0%" stop-color="#f0abfc" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#a855f7" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#4c1d95" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="48" cy="48" r="42" fill="url(#cloakGlow)"/>
  <path d="M24 74 Q48 16 72 74 Q48 64 24 74 Z" fill="#9333ea" stroke="#f5d0fe" stroke-width="2.8"/>
  <path d="M48 24 L62 62 L48 52 L34 62 Z" fill="#fef08a" stroke="#4c1d95" stroke-width="2"/>
  <circle cx="48" cy="24" r="5" fill="#e879f9" stroke="#ffffff" stroke-width="1.8"/>
</svg>
`);

export const HERO_SPRITE_MAPPING: SpriteSheetMapping = {
  imageUrl: HERO_KING_SVG,
  objectPosition: '50% 50%',
  scaleClass: 'scale-105',
  frameBgClass: 'bg-gradient-to-b from-amber-600/90 via-amber-800/90 to-[#291506]',
  selectedBorderClass: 'border-yellow-300',
  selectedHaloClass: 'shadow-[0_0_20px_rgba(250,204,21,0.85),0_4px_0_#78350f]',
};

export const HERO_QUEEN_SPRITE_MAPPING: SpriteSheetMapping = {
  imageUrl: HERO_QUEEN_SVG,
  objectPosition: '50% 50%',
  scaleClass: 'scale-105',
  frameBgClass: 'bg-gradient-to-b from-purple-700/90 via-fuchsia-900/90 to-[#1f0a2b]',
  selectedBorderClass: 'border-fuchsia-300',
  selectedHaloClass: 'shadow-[0_0_20px_rgba(232,121,249,0.85),0_4px_0_#581c87]',
};

export function getBattleCardSpriteMapping(
  card: NonNullable<BattleState['selectedCard']>,
  isHeroAbility?: boolean
): SpriteSheetMapping {
  if (card.kind === 'hero') {
    if (card.heroType === 'archer_queen') {
      return isHeroAbility
        ? {
            ...HERO_QUEEN_SPRITE_MAPPING,
            imageUrl: HERO_QUEEN_ABILITY_SVG,
            frameBgClass: 'bg-gradient-to-b from-fuchsia-600/95 via-purple-800/95 to-[#1c0726]',
          }
        : HERO_QUEEN_SPRITE_MAPPING;
    }
    return isHeroAbility
      ? {
          ...HERO_SPRITE_MAPPING,
          imageUrl: HERO_ABILITY_SVG,
          frameBgClass: 'bg-gradient-to-b from-orange-600/95 via-amber-700/95 to-[#2c1205]',
        }
      : HERO_SPRITE_MAPPING;
  }
  if (card.kind === 'spell') {
    return SPELL_SPRITE_MAPPINGS[card.type];
  }
  if (card.kind === 'flare') {
    return {
      imageUrl: HERO_ABILITY_SVG,
      objectPosition: '50% 50%',
      scaleClass: 'scale-100',
      frameBgClass: 'bg-gradient-to-b from-orange-700/90 to-[#2b1206]',
      selectedBorderClass: 'border-orange-300',
      selectedHaloClass: 'shadow-[0_0_18px_rgba(251,146,60,0.75),0_4px_0_#7c2d12]',
    };
  }
  const base = TROOP_SPRITE_MAPPINGS[card.type];
  if (card.kind === 'reinforcement') {
    return {
      ...base,
      frameBgClass: 'bg-gradient-to-b from-sky-900/90 to-[#112338]',
      selectedBorderClass: 'border-sky-300',
      selectedHaloClass: 'shadow-[0_0_18px_rgba(56,189,248,0.72),0_4px_0_#075985]',
    };
  }
  return base;
}

const troopRegistry = createSpriteRegistry<TroopType>('troop', TROOP_IMAGE_URLS);
const spellRegistry = createSpriteRegistry<SpellType>('spell', SPELL_IMAGE_URLS);

export function subscribeTroopSprites(fn: () => void): () => void {
  return troopRegistry.subscribe(fn);
}

export function preloadTroopSprites() {
  troopRegistry.preloadAll();
}

export function getTroopSprite(type: TroopType): ProcessedTroopSprite | null {
  return troopRegistry.getSprite(type);
}

export function subscribeSpellSprites(fn: () => void): () => void {
  return spellRegistry.subscribe(fn);
}

export function preloadSpellSprites() {
  spellRegistry.preloadAll();
}

export function getSpellSprite(type: SpellType): ProcessedSpellSprite | null {
  return spellRegistry.getSprite(type);
}
