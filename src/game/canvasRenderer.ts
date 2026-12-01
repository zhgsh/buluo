import {
  BUILDING_CATALOG,
  getBuildingLevelStats,
  GRID_SIZE,
  isHiddenDefenseType,
  isTrapBuildingType,
  SPELL_CATALOG,
  TROOP_CATALOG,
} from './catalog';
import { getBuildingSprite, preloadBuildingSprites } from './buildingAssets';
import { getTroopSprite, preloadTroopSprites } from './troopAssets';
import {
  CameraState,
  TILE_H,
  TILE_W,
  canPlaceBuilding,
  gridToWorld,
  worldToScreen,
} from './isoMath';
import { isDefenseBuilding, VFXPools } from './battleLogic';
import {
  type EditModeState,
  getEditPlacedBuildings,
  getResourceCaps,
  isResourceNearCapacity,
} from './villageLogic';
import type {
  BattleBuilding,
  BattleState,
  BattleTroop,
  BuildingType,
  EliteGoblinKind,
  HeroType,
  PlacedBuilding,
  TroopType,
  VillageState,
} from './types';

// Precomputed outer forest trees & rocks around the 28x28 clearing
interface SceneryProp {
  gx: number;
  gy: number;
  kind: 'pine' | 'oak' | 'rock';
  scale: number;
  seed: number;
}

const SCENERY_PROPS_CACHE = new Map<number, SceneryProp[]>();

function getSceneryProps(mapSize = GRID_SIZE): SceneryProp[] {
  const cached = SCENERY_PROPS_CACHE.get(mapSize);
  if (cached) return cached;

  const props: SceneryProp[] = [];
  let s = 42;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const count = Math.max(28, Math.round((mapSize / GRID_SIZE) * 28));
  for (let i = 0; i < count; i++) {
    const side = i % 4;
    let gx = 0;
    let gy = 0;
    if (side === 0) {
      gx = -5.5 + rand() * 3.5;
      gy = -2 + rand() * (mapSize + 4);
    } else if (side === 1) {
      gx = mapSize + 2 + rand() * 3.5;
      gy = -2 + rand() * (mapSize + 4);
    } else if (side === 2) {
      gx = -2 + rand() * (mapSize + 4);
      gy = -5.5 + rand() * 3.5;
    } else {
      gx = -2 + rand() * (mapSize + 4);
      gy = mapSize + 2 + rand() * 3.5;
    }
    const r = rand();
    props.push({
      gx,
      gy,
      kind: r < 0.62 ? 'pine' : r < 0.88 ? 'oak' : 'rock',
      scale: 0.82 + rand() * 0.45,
      seed: rand() * Math.PI * 2,
    });
  }
  SCENERY_PROPS_CACHE.set(mapSize, props);
  return props;
}

const SCENERY_PROPS: SceneryProp[] = getSceneryProps(GRID_SIZE);

function drawIsoDiamond(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  wTiles: number,
  hTiles: number
) {
  const p0 = gridToWorld(gx, gy);
  const p1 = gridToWorld(gx + wTiles, gy);
  const p2 = gridToWorld(gx + wTiles, gy + hTiles);
  const p3 = gridToWorld(gx, gy + hTiles);
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number]
) {
  const [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r];
  const clamp = (val: number) => Math.max(0, Math.min(val, w / 2, h / 2));
  const cTl = clamp(tl);
  const cTr = clamp(tr);
  const cBr = clamp(br);
  const cBl = clamp(bl);
  ctx.moveTo(x + cTl, y);
  ctx.lineTo(x + w - cTr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + cTr);
  ctx.lineTo(x + w, y + h - cBr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - cBr, y + h);
  ctx.lineTo(x + cBl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - cBl);
  ctx.lineTo(x, y + cTl);
  ctx.quadraticCurveTo(x, y, x + cTl, y);
  ctx.closePath();
}

function drawIsoPrism(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  w: number,
  h: number,
  heightPx: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  strokeColor = '#1c130b',
  baseYOffset = 0
) {
  const p0 = gridToWorld(gx, gy);
  const p1 = gridToWorld(gx + w, gy);
  const p2 = gridToWorld(gx + w, gy + h);
  const p3 = gridToWorld(gx, gy + h);

  // Left visible face (p3 -> p2)
  ctx.beginPath();
  ctx.moveTo(p3.x, p3.y - baseYOffset);
  ctx.lineTo(p2.x, p2.y - baseYOffset);
  ctx.lineTo(p2.x, p2.y - baseYOffset - heightPx);
  ctx.lineTo(p3.x, p3.y - baseYOffset - heightPx);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Right visible face (p2 -> p1)
  ctx.beginPath();
  ctx.moveTo(p2.x, p2.y - baseYOffset);
  ctx.lineTo(p1.x, p1.y - baseYOffset);
  ctx.lineTo(p1.x, p1.y - baseYOffset - heightPx);
  ctx.lineTo(p2.x, p2.y - baseYOffset - heightPx);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();
  ctx.stroke();

  // Top face
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y - baseYOffset - heightPx);
  ctx.lineTo(p1.x, p1.y - baseYOffset - heightPx);
  ctx.lineTo(p2.x, p2.y - baseYOffset - heightPx);
  ctx.lineTo(p3.x, p3.y - baseYOffset - heightPx);
  ctx.closePath();
  ctx.fillStyle = topColor;
  ctx.fill();
  ctx.stroke();
}

function drawTerrain(ctx: CanvasRenderingContext2D, timeSec: number, mapSize = GRID_SIZE) {
  // Outer forest meadow
  drawIsoDiamond(ctx, -10, -10, mapSize + 20, mapSize + 20);
  ctx.fillStyle = '#3b6a23';
  ctx.fill();

  // Subtle river along bottom-right edge (gx > mapSize + 5)
  drawIsoDiamond(ctx, mapSize + 5.2, -10, 4.5, mapSize + 20);
  ctx.fillStyle = '#2589bd';
  ctx.fill();

  // Shimmering water highlights
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const wy = ((i * 4.5 + timeSec * 1.4) % (mapSize + 14)) - 7;
    const a = gridToWorld(mapSize + 6.4, wy);
    const b = gridToWorld(mapSize + 6.4, wy + 1.8);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Playable clearing with subtle border
  drawIsoDiamond(ctx, -0.35, -0.35, mapSize + 0.7, mapSize + 0.7);
  ctx.fillStyle = '#4c7c2c';
  ctx.fill();

  drawIsoDiamond(ctx, 0, 0, mapSize, mapSize);
  ctx.fillStyle = '#68a63c';
  ctx.fill();

  // Checkerboard grass subtle tiles (batched in a single path for 60fps performance)
  ctx.beginPath();
  for (let x = 0; x < mapSize; x += 2) {
    for (let y = 0; y < mapSize; y += 2) {
      if (((x + y) / 2) % 2 === 0) {
        const p0 = gridToWorld(x, y);
        const p1 = gridToWorld(x + 2, y);
        const p2 = gridToWorld(x + 2, y + 2);
        const p3 = gridToWorld(x, y + 2);
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
      }
    }
  }
  ctx.fillStyle = '#5e9935';
  ctx.fill();

  // Subtle grid lines (batched in a single path)
  ctx.beginPath();
  for (let i = 0; i <= mapSize; i += 2) {
    const a = gridToWorld(i, 0);
    const b = gridToWorld(i, mapSize);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);

    const c = gridToWorld(0, i);
    const d = gridToWorld(mapSize, i);
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Clearing perimeter edge stroke
  drawIsoDiamond(ctx, 0, 0, mapSize, mapSize);
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawSceneryProp(ctx: CanvasRenderingContext2D, prop: SceneryProp, timeSec: number) {
  const pos = gridToWorld(prop.gx, prop.gy);
  const s = prop.scale;
  const sway = Math.sin(timeSec * 1.6 + prop.seed) * 1.8;

  ctx.save();
  ctx.translate(pos.x, pos.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 30, 10, 0.34)';
  ctx.beginPath();
  ctx.ellipse(3, 2, 16 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (prop.kind === 'rock') {
    ctx.fillStyle = '#78716c';
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12 * s, 2);
    ctx.lineTo(-9 * s, -9 * s);
    ctx.lineTo(1 * s, -12 * s);
    ctx.lineTo(11 * s, -5 * s);
    ctx.lineTo(13 * s, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a8a29e';
    ctx.beginPath();
    ctx.moveTo(-7 * s, -7 * s);
    ctx.lineTo(1 * s, -10 * s);
    ctx.lineTo(5 * s, -4 * s);
    ctx.closePath();
    ctx.fill();
  } else if (prop.kind === 'pine') {
    // Trunk
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(-3 * s, -12 * s, 6 * s, 14 * s);
    // Layered pine cones
    const tiers = [
      { y: -12 * s, w: 18 * s, h: 18 * s, c: '#22542b' },
      { y: -22 * s, w: 14 * s, h: 16 * s, c: '#2e6f39' },
      { y: -31 * s, w: 10 * s, h: 14 * s, c: '#3d8b49' },
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.c;
      ctx.strokeStyle = '#132d17';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sway * 0.5, t.y - t.h);
      ctx.lineTo(t.w + sway * 0.2, t.y);
      ctx.lineTo(-t.w + sway * 0.2, t.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(-3.5 * s, -13 * s, 7 * s, 15 * s);
    ctx.fillStyle = '#2d6a36';
    ctx.strokeStyle = '#143319';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(sway * 0.4, -22 * s, 14 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#428e4c';
    ctx.beginPath();
    ctx.arc(-4 * s + sway * 0.4, -25 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

const SPRITE_FIT: Record<
  BuildingType,
  { maxW: number; maxH: number; bottomInset: number; topAnchorOffset: number }
> = {
  town_hall: { maxW: 204, maxH: 204, bottomInset: 4, topAnchorOffset: 108 },
  army_camp: { maxW: 206, maxH: 185, bottomInset: 5, topAnchorOffset: 88 },
  gold_mine: { maxW: 152, maxH: 148, bottomInset: 4, topAnchorOffset: 84 },
  elixir_collector: { maxW: 144, maxH: 150, bottomInset: 4, topAnchorOffset: 86 },
  dark_elixir_drill: { maxW: 146, maxH: 152, bottomInset: 4, topAnchorOffset: 86 },
  gold_storage: { maxW: 148, maxH: 140, bottomInset: 4, topAnchorOffset: 78 },
  elixir_storage: { maxW: 146, maxH: 145, bottomInset: 4, topAnchorOffset: 82 },
  dark_elixir_storage: { maxW: 146, maxH: 142, bottomInset: 4, topAnchorOffset: 80 },
  barracks: { maxW: 154, maxH: 154, bottomInset: 4, topAnchorOffset: 88 },
  dark_barracks: { maxW: 150, maxH: 150, bottomInset: 4, topAnchorOffset: 86 },
  laboratory: { maxW: 158, maxH: 158, bottomInset: 4, topAnchorOffset: 90 },
  spell_factory: { maxW: 152, maxH: 154, bottomInset: 4, topAnchorOffset: 88 },
  clan_castle: { maxW: 174, maxH: 186, bottomInset: 4, topAnchorOffset: 98 },
  cannon: { maxW: 140, maxH: 132, bottomInset: 4, topAnchorOffset: 74 },
  archer_tower: { maxW: 120, maxH: 168, bottomInset: 3, topAnchorOffset: 108 },
  mortar: { maxW: 142, maxH: 138, bottomInset: 4, topAnchorOffset: 78 },
  air_defense: { maxW: 142, maxH: 145, bottomInset: 4, topAnchorOffset: 82 },
  wizard_tower: { maxW: 122, maxH: 170, bottomInset: 3, topAnchorOffset: 112 },
  hidden_tesla: { maxW: 112, maxH: 144, bottomInset: 4, topAnchorOffset: 88 },
  builders_hut: { maxW: 102, maxH: 102, bottomInset: 3, topAnchorOffset: 68 },
  wall: { maxW: 44, maxH: 58, bottomInset: 2, topAnchorOffset: 44 },
  bomb: { maxW: 46, maxH: 46, bottomInset: 2, topAnchorOffset: 38 },
  spring_trap: { maxW: 50, maxH: 44, bottomInset: 2, topAnchorOffset: 32 },
  giant_bomb: { maxW: 94, maxH: 88, bottomInset: 3, topAnchorOffset: 62 },
  air_bomb: { maxW: 50, maxH: 54, bottomInset: 2, topAnchorOffset: 46 },
  flag: { maxW: 52, maxH: 88, bottomInset: 2, topAnchorOffset: 76 },
  flower_bed: { maxW: 56, maxH: 54, bottomInset: 2, topAnchorOffset: 42 },
  statue: { maxW: 112, maxH: 128, bottomInset: 4, topAnchorOffset: 94 },
  barbarian_king_altar: { maxW: 172, maxH: 164, bottomInset: 5, topAnchorOffset: 92 },
  archer_queen_altar: { maxW: 172, maxH: 164, bottomInset: 5, topAnchorOffset: 92 },
};

function drawBuildingVisual(
  ctx: CanvasRenderingContext2D,
  opts: {
    type: BuildingType;
    level: number;
    gx: number;
    gy: number;
    size: number;
    timeSec: number;
    turretAngle?: number;
    recoil?: number;
    hitFlash?: boolean;
    destroyed?: boolean;
    upgrading?: boolean;
    upgradeProgress?: number;
    selected?: boolean;
    storedResource?: number;
    storageNearCapacity?: boolean;
    isVillageView?: boolean;
    frozenTimer?: number;
    stunTimer?: number;
    triggered?: boolean;
    triggerAnimTimer?: number;
  }
) {
  const { type, level, gx, gy, size, timeSec } = opts;
  const center = gridToWorld(gx + size / 2, gy + size / 2);

  // Selection highlight ring
  if (opts.selected) {
    drawIsoDiamond(ctx, gx - 0.15, gy - 0.15, size + 0.3, size + 0.3);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.26)';
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  if (opts.destroyed) {
    // Scorched rubble crater
    drawIsoDiamond(ctx, gx + 0.15, gy + 0.15, size - 0.3, size - 0.3);
    ctx.fillStyle = 'rgba(41, 37, 36, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#57534e';
    for (let i = 0; i < 4; i++) {
      const rx = center.x + Math.cos(i * 1.7) * size * 7;
      const ry = center.y + Math.sin(i * 1.7) * size * 3.5;
      ctx.fillRect(rx - 4, ry - 3, 8, 5);
    }
    return;
  }

  // Village-view tactical trigger radius indicator for hidden traps & hidden tesla
  if (opts.isVillageView && (isTrapBuildingType(type) || isHiddenDefenseType(type))) {
    const def = BUILDING_CATALOG[type];
    const trig = def.triggerRange ?? (def.levels[0]?.range ?? 2);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle =
      type === 'hidden_tesla'
        ? 'rgba(56, 189, 248, 0.5)'
        : type === 'air_bomb'
          ? 'rgba(248, 113, 113, 0.5)'
          : 'rgba(251, 146, 60, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(
      center.x,
      center.y,
      trig * (TILE_W / 2) * 1.35,
      trig * (TILE_H / 2) * 1.35,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  // Triggered trap shockwave / burst ring
  if (opts.triggered && (opts.triggerAnimTimer ?? 0) > 0) {
    const t = Math.max(0, 1 - (opts.triggerAnimTimer ?? 0) / 0.65);
    const maxR = type === 'giant_bomb' ? 76 : 46;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.strokeStyle = type === 'spring_trap' ? '#38bdf8' : '#fb923c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, 12 + t * maxR, (12 + t * maxR) * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const sprite = type === 'barbarian_king_altar' ? null : getBuildingSprite(type);
  const fit = SPRITE_FIT[type];

  if (sprite) {
    // Soft grounded isometric contact shadow
    ctx.fillStyle = 'rgba(18, 34, 10, 0.34)';
    ctx.beginPath();
    ctx.ellipse(
      center.x + 2,
      center.y + 4,
      size * (TILE_W * 0.42),
      size * (TILE_H * 0.42),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    const scale = Math.min(fit.maxW / sprite.width, fit.maxH / sprite.height);
    const drawW = sprite.width * scale;
    const drawH = sprite.height * scale;
    const bottomY = center.y + (size * TILE_H) / 2 - fit.bottomInset;
    const drawX = center.x - drawW / 2;
    const drawY = bottomY - drawH;

    ctx.save();
    if (opts.triggered && isTrapBuildingType(type)) {
      ctx.globalAlpha = 0.45;
    }
    if (opts.hitFlash) {
      ctx.filter = 'brightness(1.85)';
    }

    if (type === 'cannon') {
      const angle = opts.turretAngle ?? Math.PI * 0.75;
      const aimX = Math.cos(angle - Math.PI / 4);
      const aimY = Math.sin(angle - Math.PI / 4);
      const recoil = opts.recoil ?? 0;
      const kickX = -aimX * recoil * 5;
      const kickY = -aimY * recoil * 3;
      const flipH = aimX > 0.15;

      ctx.translate(center.x + kickX, bottomY + kickY);
      if (flipH) ctx.scale(-1, 1);
      ctx.drawImage(sprite.canvas, -drawW / 2, -drawH, drawW, drawH);
    } else if (type === 'mortar') {
      const recoil = opts.recoil ?? 0;
      const squash = 1 - recoil * 0.06;
      ctx.translate(center.x, bottomY);
      ctx.scale(1 + recoil * 0.05, squash);
      ctx.drawImage(sprite.canvas, -drawW / 2, -drawH, drawW, drawH);
    } else {
      ctx.drawImage(sprite.canvas, drawX, drawY, drawW, drawH);
    }

    // Subtle ambient live accents on top of realistic artwork
    if (type === 'army_camp') {
      for (let i = 0; i < 3; i++) {
        const phase = (timeSec * 1.4 + i * 0.33 + gx) % 1;
        const sparkX = center.x + Math.sin(timeSec * 5 + i * 2.1) * 5;
        const sparkY = center.y - 12 - phase * 26;
        ctx.globalAlpha = (1 - phase) * 0.85;
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (type === 'wizard_tower' || type === 'spell_factory') {
      const pulse = 0.2 + 0.18 * Math.sin(timeSec * 3.8 + gx);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = type === 'wizard_tower' ? '#e879f9' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(center.x, drawY + drawH * 0.25, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Wall level indicator crest for Lv.2+
    if (type === 'wall' && level >= 2) {
      const crestColor =
        level >= 4 ? '#38bdf8' : level === 3 ? '#c084fc' : '#f59e0b';
      ctx.fillStyle = crestColor;
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(center.x, bottomY - drawH * 0.34, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  } else {
    // Fallback procedural rendering while image decodes
    // Stone foundation slab for non-walls
    if (type !== 'wall') {
      drawIsoDiamond(ctx, gx + 0.08, gy + 0.08, size - 0.16, size - 0.16);
      ctx.fillStyle = '#7c8568';
      ctx.fill();
      ctx.strokeStyle = 'rgba(28, 19, 11, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.save();
    if (opts.hitFlash) {
      ctx.filter = 'brightness(1.9)';
    }

    const pad = type === 'wall' ? 0.08 : 0.35;
    const bx = gx + pad;
    const by = gy + pad;
    const bw = size - pad * 2;

    switch (type) {
    case 'town_hall': {
      const wallColors = [
        '#e5d5b7', '#cbd5e1', '#d6b888', '#b8b0a6', '#8b8378',
        '#334155', '#475569', '#1e293b', '#3b0764', '#0f172a',
        '#1c1917', '#451a03', '#1e1b4b', '#064e3b', '#4c0519'
      ];
      const roofColors = [
        '#c2410c', '#b91c1c', '#991b1b', '#7e22ce', '#b45309',
        '#0284c7', '#059669', '#ea580c', '#9333ea', '#e11d48',
        '#d97706', '#2563eb', '#16a34a', '#dc2626', '#4f46e5'
      ];
      const roofDark = [
        '#7c2d12', '#7f1d1d', '#6b1414', '#581c87', '#78350f',
        '#0369a1', '#047857', '#c2410c', '#7e22ce', '#be123c',
        '#b45309', '#1d4ed8', '#15803d', '#b91c1c', '#4338ca'
      ];
      const colorIdx = Math.max(0, level - 1) % wallColors.length;
      const wc = wallColors[colorIdx] ?? '#e5d5b7';
      const rc = roofColors[colorIdx] ?? '#c2410c';
      const rd = roofDark[colorIdx] ?? '#7c2d12';
      const hPx = Math.min(65, 30 + Math.min(level, 15) * 2.3);
      drawIsoPrism(ctx, bx, by, bw, bw, hPx, '#f0e5d0', wc, '#a69880');

      // Timber corner pilasters
      const p1 = gridToWorld(bx + bw, by);
      const p2 = gridToWorld(bx + bw, by + bw);
      const p3 = gridToWorld(bx, by + bw);
      ctx.strokeStyle = '#5c3a21';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y);
      ctx.lineTo(p2.x, p2.y - hPx);
      ctx.stroke();

      // Pitched roof pyramid with slight eave overhang
      const peakX = center.x;
      const peakY = center.y - hPx - 30 - Math.min(level, 15) * 1.5;
      ctx.beginPath();
      ctx.moveTo(p3.x - 4, p3.y - hPx + 2);
      ctx.lineTo(p2.x, p2.y - hPx + 4);
      ctx.lineTo(peakX, peakY);
      ctx.closePath();
      ctx.fillStyle = rc;
      ctx.fill();
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y - hPx + 4);
      ctx.lineTo(p1.x + 4, p1.y - hPx + 2);
      ctx.lineTo(peakX, peakY);
      ctx.closePath();
      ctx.fillStyle = rd;
      ctx.fill();
      ctx.stroke();

      // Flagpole + waving red clan pennant
      const flagWave = Math.sin(timeSec * 4) * 3;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(peakX, peakY - 18);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(peakX, peakY - 18);
      ctx.lineTo(peakX + 14, peakY - 14 + flagWave * 0.4);
      ctx.lineTo(peakX, peakY - 9);
      ctx.closePath();
      ctx.fill();

      // Arched wooden doorway + gold trim
      ctx.fillStyle = '#451a03';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      drawRoundRect(ctx, center.x - 18, center.y - 6, 12, 16, [6, 6, 0, 0]);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'gold_mine': {
      drawIsoPrism(ctx, bx + 0.15, by + 0.15, bw - 0.3, bw - 0.3, 18, '#b45309', '#92400e', '#6b2f0b');
      // Timber mine A-frame & spinning pulley wheel
      const spin = timeSec * 2.5;
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(center.x - 16, center.y - 12);
      ctx.lineTo(center.x, center.y - 34);
      ctx.lineTo(center.x + 16, center.y - 12);
      ctx.stroke();

      ctx.save();
      ctx.translate(center.x, center.y - 28);
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = spin + (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -9, Math.sin(a) * -9);
        ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
        ctx.stroke();
      }
      ctx.restore();

      // Gleaming gold ore nuggets at front
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 1;
      for (const [ox, oy, r] of [[-12, 0, 5.5], [-4, 4, 5], [3, -2, 4.5]]) {
        ctx.beginPath();
        ctx.arc(center.x + ox, center.y + oy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'elixir_collector': {
      drawIsoPrism(ctx, bx + 0.15, by + 0.15, bw - 0.3, bw - 0.3, 10, '#64748b', '#475569', '#334155');
      // Brass base ring
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y - 10, 19, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glass dome vat with bubbling magenta elixir
      const pulse = Math.sin(timeSec * 3.5) * 2.5;
      ctx.fillStyle = 'rgba(217, 70, 239, 0.88)';
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y - 24, 16, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Specular glass highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(center.x - 6, center.y - 29, 3.5, 7, -0.3, 0, Math.PI * 2);
      ctx.fill();

      // Brass pump piston on top
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.4;
      ctx.fillRect(center.x - 7, center.y - 46 + pulse, 14, 7);
      ctx.strokeRect(center.x - 7, center.y - 46 + pulse, 14, 7);
      break;
    }

    case 'gold_storage': {
      // Heavy iron-banded wooden treasure vault
      drawIsoPrism(ctx, bx + 0.12, by + 0.12, bw - 0.24, bw - 0.24, 20, '#b45309', '#92400e', '#78350f');
      // Iron corner bands
      ctx.fillStyle = '#334155';
      ctx.fillRect(center.x - 20, center.y - 18, 40, 4);
      // Overflowing dome of gold coins
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y - 22, 19, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(center.x - 3, center.y - 25, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'elixir_storage': {
      drawIsoPrism(ctx, bx + 0.15, by + 0.15, bw - 0.3, bw - 0.3, 9, '#475569', '#334155', '#1e293b');
      // Large crystal flask
      ctx.fillStyle = '#c026d3';
      ctx.strokeStyle = '#fdf4ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(center.x, center.y - 24, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glass shine
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.ellipse(center.x - 7, center.y - 30, 4, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Iron collar bands
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(center.x - 19, center.y - 23);
      ctx.lineTo(center.x + 19, center.y - 23);
      ctx.stroke();
      // Cork stopper
      ctx.fillStyle = '#b45309';
      ctx.fillRect(center.x - 5, center.y - 47, 10, 6);
      break;
    }

    case 'builders_hut': {
      drawIsoPrism(ctx, bx, by, bw, bw, 15, '#b45309', '#92400e', '#78350f');
      const p1 = gridToWorld(bx + bw, by);
      const p2 = gridToWorld(bx + bw, by + bw);
      const p3 = gridToWorld(bx, by + bw);
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p3.x - 2, p3.y - 15);
      ctx.lineTo(p2.x, p2.y - 15 + 2);
      ctx.lineTo(center.x, center.y - 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y - 15 + 2);
      ctx.lineTo(p1.x + 2, p1.y - 15);
      ctx.lineTo(center.x, center.y - 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Little wooden door
      ctx.fillStyle = '#451a03';
      ctx.fillRect(center.x - 11, center.y - 4, 7, 10);
      break;
    }

    case 'army_camp': {
      // Dirt clearing + stone campfire ring + crossed logs + crackling flame + red clan banner
      drawIsoDiamond(ctx, bx + 0.3, by + 0.3, bw - 0.6, bw - 0.6);
      ctx.fillStyle = '#786245';
      ctx.fill();
      // Stone ring
      ctx.fillStyle = '#57534e';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(center.x + Math.cos(a) * 14, center.y + Math.sin(a) * 7, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Logs
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(center.x - 10, center.y + 3);
      ctx.lineTo(center.x + 10, center.y - 3);
      ctx.moveTo(center.x + 10, center.y + 3);
      ctx.lineTo(center.x - 10, center.y - 3);
      ctx.stroke();
      // Flame
      const flicker = Math.sin(timeSec * 11) * 3;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(center.x - 10, center.y);
      ctx.lineTo(center.x, center.y - 24 + flicker);
      ctx.lineTo(center.x + 10, center.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(center.x - 5, center.y);
      ctx.lineTo(center.x, center.y - 14 + flicker * 0.6);
      ctx.lineTo(center.x + 5, center.y);
      ctx.closePath();
      ctx.fill();
      // War banner pole on corner
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(center.x + 28, center.y - 6);
      ctx.lineTo(center.x + 28, center.y - 38);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(center.x + 28, center.y - 38);
      ctx.lineTo(center.x + 42, center.y - 33);
      ctx.lineTo(center.x + 28, center.y - 28);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'barracks': {
      drawIsoPrism(ctx, bx, by, bw, bw, 18, '#a16207', '#7c2d12', '#5c1f0c');
      // Pitched dark-slate military roof
      const p1 = gridToWorld(bx + bw, by);
      const p2 = gridToWorld(bx + bw, by + bw);
      const p3 = gridToWorld(bx, by + bw);
      ctx.fillStyle = '#b91c1c';
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p3.x - 2, p3.y - 18);
      ctx.lineTo(p2.x, p2.y - 18 + 2);
      ctx.lineTo(center.x, center.y - 40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y - 18 + 2);
      ctx.lineTo(p1.x + 2, p1.y - 18);
      ctx.lineTo(center.x, center.y - 40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crossed swords emblem
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(center.x - 8, center.y - 29);
      ctx.lineTo(center.x + 8, center.y - 17);
      ctx.moveTo(center.x + 8, center.y - 29);
      ctx.lineTo(center.x - 8, center.y - 17);
      ctx.stroke();
      break;
    }

    case 'spell_factory': {
      drawIsoPrism(ctx, bx, by, bw, bw, 20, '#312e81', '#3730a3', '#1e1b4b');
      // Glowing arcane cauldron & chimney rim
      const glow = 0.72 + Math.sin(timeSec * 4) * 0.28;
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y - 24, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = `rgba(56, 189, 248, ${glow})`;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y - 24, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'clan_castle': {
      drawIsoPrism(ctx, bx, by, bw, bw, 24, '#cbd5e1', '#94a3b8', '#64748b');
      ctx.fillStyle = '#b91c1c';
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(center.x - 18, center.y - 24);
      ctx.lineTo(center.x + 18, center.y - 24);
      ctx.lineTo(center.x, center.y - 46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.4;
      ctx.fillRect(center.x - 6, center.y - 19, 12, 13);
      ctx.strokeRect(center.x - 6, center.y - 19, 12, 13);
      break;
    }

    case 'cannon': {
      // Timber carriage base
      drawIsoPrism(ctx, bx + 0.15, by + 0.15, bw - 0.3, bw - 0.3, 10, '#a16207', '#78350f', '#451a03');
      // Turntable stone ring
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y - 12, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating thick iron cannon barrel
      const angle = opts.turretAngle ?? Math.PI * 0.75;
      const recoil = opts.recoil ?? 0;
      const sx = Math.cos(angle - Math.PI / 4) * 1.1;
      const sy = Math.sin(angle - Math.PI / 4) * 0.6;
      const barrelLen = 24 - recoil * 6;
      ctx.save();
      ctx.translate(center.x, center.y - 18);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-sx * 4, -sy * 4);
      ctx.lineTo(sx * barrelLen, sy * barrelLen);
      ctx.stroke();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-sx * 2, -sy * 2 - 1);
      ctx.lineTo(sx * (barrelLen - 1), sy * (barrelLen - 1) - 1);
      ctx.stroke();
      // Muzzle gold ring
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(sx * barrelLen, sy * barrelLen, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'archer_tower': {
      // Tall stone-and-timber lookout tower
      drawIsoPrism(ctx, bx + 0.3, by + 0.3, bw - 0.6, bw - 0.6, 38, '#b45309', '#92400e', '#78350f');
      // Elevated wooden battlement platform at top of tower (baseYOffset = 38)
      drawIsoPrism(ctx, bx + 0.12, by + 0.12, bw - 0.24, bw - 0.24, 8, '#d97706', '#b45309', '#92400e', '#1c130b', 38);
      // Archer on top
      ctx.fillStyle = '#15803d';
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(center.x, center.y - 51, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(center.x, center.y - 57, 4.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'mortar': {
      drawIsoPrism(ctx, bx + 0.1, by + 0.1, bw - 0.2, bw - 0.2, 12, '#64748b', '#475569', '#334155');
      const recoil = opts.recoil ?? 0;
      ctx.save();
      ctx.translate(center.x, center.y - 18 + recoil * 4);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-10, -14, 20, 14);
      ctx.strokeRect(-10, -14, 20, 14);
      ctx.beginPath();
      ctx.ellipse(0, -14, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'air_defense': {
      drawIsoPrism(ctx, bx + 0.2, by + 0.2, bw - 0.4, bw - 0.4, 18, '#b45309', '#78350f', '#451a03');
      for (let r = -1; r <= 1; r++) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(center.x + r * 7 - 2.5, center.y - 34, 5, 16);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(center.x + r * 7 - 3.5, center.y - 34);
        ctx.lineTo(center.x + r * 7, center.y - 42);
        ctx.lineTo(center.x + r * 7 + 3.5, center.y - 34);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'wizard_tower': {
      drawIsoPrism(ctx, bx + 0.25, by + 0.25, bw - 0.5, bw - 0.5, 44, '#64748b', '#475569', '#334155');
      const bob = Math.sin(timeSec * 3.5) * 3;
      ctx.fillStyle = '#7e22ce';
      ctx.beginPath();
      ctx.arc(center.x, center.y - 52, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d946ef';
      ctx.beginPath();
      ctx.arc(center.x, center.y - 63 + bob, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'wall': {
      const topC = level >= 4 ? '#38bdf8' : level >= 3 ? '#c084fc' : level >= 2 ? '#e2e8f0' : '#a8a29e';
      const leftC = level >= 4 ? '#0284c7' : level >= 3 ? '#7e22ce' : level >= 2 ? '#94a3b8' : '#78716c';
      const rightC = level >= 4 ? '#0369a1' : level >= 3 ? '#581c87' : level >= 2 ? '#64748b' : '#57534e';
      drawIsoPrism(ctx, bx, by, bw, bw, 17 + level * 2, topC, leftC, rightC);
      break;
    }

    case 'flag': {
      drawIsoPrism(ctx, bx + 0.1, by + 0.1, bw - 0.2, bw - 0.2, 8, '#cbd5e1', '#94a3b8', '#64748b');
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(center.x, center.y - 8);
      ctx.lineTo(center.x, center.y - 44);
      ctx.stroke();
      const wave = Math.sin(timeSec * 4 + gx) * 2.5;
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(center.x, center.y - 44);
      ctx.lineTo(center.x + 18, center.y - 38 + wave);
      ctx.lineTo(center.x, center.y - 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'flower_bed': {
      drawIsoPrism(ctx, bx, by, bw, bw, 8, '#4ade80', '#94a3b8', '#64748b');
      for (const [fx, fy, col] of [
        [-7, -6, '#ef4444'],
        [5, -8, '#facc15'],
        [0, -3, '#c084fc'],
        [-6, 0, '#fb923c'],
      ] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(center.x + fx, center.y + fy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'statue': {
      drawIsoPrism(ctx, bx + 0.1, by + 0.1, bw - 0.2, bw - 0.2, 16, '#cbd5e1', '#94a3b8', '#64748b');
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      drawRoundRect(ctx, center.x - 9, center.y - 44, 18, 28, 4);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(center.x, center.y - 50, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'barbarian_king_altar': {
      // 3x3 Dark Obsidian & Granite Royal Hero Altar
      // Tier 1 foundation dais
      drawIsoPrism(ctx, bx + 0.1, by + 0.1, bw - 0.2, bw - 0.2, 10, '#334155', '#1e293b', '#0f172a');
      // Tier 2 elevated stone dais
      drawIsoPrism(ctx, bx + 0.4, by + 0.4, bw - 0.8, bw - 0.8, 8, '#475569', '#334155', '#1e293b', '#0f172a', 10);

      // Crimson royal carpet through the center
      const carpetP1 = gridToWorld(gx + 0.8, gy + 1.5);
      const carpetP2 = gridToWorld(gx + 2.2, gy + 1.5);
      const carpetP3 = gridToWorld(gx + 2.2, gy + 2.2);
      const carpetP4 = gridToWorld(gx + 0.8, gy + 2.2);
      ctx.fillStyle = '#991b1b';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(carpetP1.x, carpetP1.y - 18);
      ctx.lineTo(carpetP2.x, carpetP2.y - 18);
      ctx.lineTo(carpetP3.x, carpetP3.y - 18);
      ctx.lineTo(carpetP4.x, carpetP4.y - 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 4 Corner Braziers with flickering fire
      const cornerOffsets = [
        { x: 0.35, y: 0.35 },
        { x: bw - 0.35, y: 0.35 },
        { x: 0.35, y: bw - 0.35 },
        { x: bw - 0.35, y: bw - 0.35 },
      ];

      cornerOffsets.forEach((co, idx) => {
        const brazierPos = gridToWorld(bx + co.x, by + co.y);
        const bY = brazierPos.y - 16;
        // Brazier iron bowl
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(brazierPos.x, bY, 6, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Flickering fire flame
        const flameFlicker = Math.sin(timeSec * 7 + idx * 1.6) * 1.8;
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(brazierPos.x - 3.5, bY);
        ctx.quadraticCurveTo(brazierPos.x - 1, bY - 8 + flameFlicker, brazierPos.x, bY - 12 + flameFlicker);
        ctx.quadraticCurveTo(brazierPos.x + 1, bY - 8 + flameFlicker, brazierPos.x + 3.5, bY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(brazierPos.x, bY - 4, 2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Central King Sword Pedestal
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      drawRoundRect(ctx, center.x - 14, center.y - 28, 28, 10, 2);
      ctx.fill();
      ctx.stroke();

      // Embedded Giant King Sword
      // Sword blade
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(center.x - 4, center.y - 28);
      ctx.lineTo(center.x - 3, center.y - 54);
      ctx.lineTo(center.x, center.y - 58);
      ctx.lineTo(center.x + 3, center.y - 54);
      ctx.lineTo(center.x + 4, center.y - 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crossguard
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      drawRoundRect(ctx, center.x - 11, center.y - 57, 22, 5, 2);
      ctx.fill();
      ctx.stroke();

      // Hilt and golden crown pommel
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(center.x - 2, center.y - 66, 4, 9);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(center.x, center.y - 68, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Level 5+ golden runes on stone
      if (level >= 5) {
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ᚱ ᛟ ᚴ', center.x, center.y - 12);
      }
      break;
    }
    case 'archer_queen_altar': {
      drawIsoPrism(ctx, bx + 0.1, by + 0.1, bw - 0.2, bw - 0.2, 10, '#4c1d95', '#3b0764', '#2e1065');
      drawIsoPrism(ctx, bx + 0.4, by + 0.4, bw - 0.8, bw - 0.8, 8, '#7e22ce', '#581c87', '#3b0764', '#0f172a', 10);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(center.x, center.y - 30, 14, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.fillStyle = '#f0abfc';
      ctx.beginPath();
      ctx.arc(center.x, center.y - 44, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'laboratory': {
      drawIsoPrism(ctx, bx + 0.1, by + 0.1, bw - 0.2, bw - 0.2, 16, '#64748b', '#475569', '#334155');
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(center.x, center.y - 22, 17, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(center.x, center.y - 30, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'dark_elixir_drill': {
      drawIsoPrism(ctx, bx + 0.15, by + 0.15, bw - 0.3, bw - 0.3, 10, '#334155', '#1e293b', '#0f172a');
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(center.x - 14, center.y - 10);
      ctx.lineTo(center.x, center.y - 42);
      ctx.lineTo(center.x + 14, center.y - 10);
      ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y - 14, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'dark_elixir_storage': {
      drawIsoPrism(ctx, bx + 0.12, by + 0.12, bw - 0.24, bw - 0.24, 10, '#475569', '#334155', '#1e293b');
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      drawRoundRect(ctx, center.x - 16, center.y - 36, 32, 26, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(center.x - 12, center.y - 25, 24, 5);
      break;
    }
    case 'dark_barracks': {
      drawIsoPrism(ctx, bx, by, bw, bw, 16, '#3f3f46', '#27272a', '#18181b');
      ctx.fillStyle = '#581c87';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(center.x - 18, center.y - 16);
      ctx.lineTo(center.x, center.y - 40);
      ctx.lineTo(center.x + 18, center.y - 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(center.x, center.y - 24, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hidden_tesla': {
      drawIsoPrism(ctx, bx + 0.15, by + 0.15, bw - 0.3, bw - 0.3, 12, '#475569', '#334155', '#1e293b');
      ctx.fillStyle = '#64748b';
      ctx.fillRect(center.x - 4, center.y - 38, 8, 26);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(center.x - 9, center.y - 32, 18, 4);
      ctx.fillRect(center.x - 8, center.y - 24, 16, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(center.x, center.y - 42, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bomb':
    case 'giant_bomb': {
      const r = type === 'giant_bomb' ? 12 : 8.5;
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(center.x, center.y - 4, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(center.x + r * 0.65, center.y - r - 4, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'spring_trap': {
      drawIsoDiamond(ctx, bx, by, bw, bw);
      ctx.fillStyle = '#b45309';
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }
    case 'air_bomb': {
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(center.x, center.y - 12, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(center.x, center.y - 12, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      const hPx = isTrapBuildingType(type) ? 6 : 22;
      drawIsoPrism(ctx, bx, by, bw, bw, hPx, '#64748b', '#475569', '#334155');
      break;
    }
    }

    ctx.restore();
  }

  // Freeze Spell crystal frost overlay
  if ((opts.frozenTimer ?? 0) > 0 && !opts.destroyed) {
    ctx.save();
    drawIsoDiamond(ctx, gx - 0.1, gy - 0.1, size + 0.2, size + 0.2);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.34)';
    ctx.fill();
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(207, 250, 254, 0.72)';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('❄', center.x, center.y - 20);
    ctx.restore();
  }

  // Lightning Spell stun sparks overlay
  if ((opts.stunTimer ?? 0) > 0 && !opts.destroyed) {
    ctx.save();
    const jx = Math.sin(timeSec * 36 + gx) * 6;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(center.x - 8 + jx, center.y - 38);
    ctx.lineTo(center.x + 2, center.y - 24);
    ctx.lineTo(center.x - 4, center.y - 22);
    ctx.lineTo(center.x + 6 - jx * 0.5, center.y - 8);
    ctx.stroke();
    ctx.restore();
  }

  const overlayTopY = center.y - fit.topAnchorOffset;

  // Construction scaffolding & progress bar
  if (opts.upgrading) {
    ctx.fillStyle = 'rgba(180, 83, 9, 0.35)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.strokeRect(center.x - 22, center.y - 34, 44, 34);

    const pct = Math.max(0, Math.min(1, opts.upgradeProgress ?? 0));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(center.x - 26, overlayTopY - 8, 52, 8);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(center.x - 25, overlayTopY - 7, 50 * pct, 6);
  }

  // Visual warning icon over resource storages near capacity (>=80%) to prompt user to spend resources
  if (opts.storageNearCapacity && !opts.upgrading && !opts.destroyed) {
    const isGold = type === 'gold_storage';
    const isDark = type === 'dark_elixir_storage';
    const bob = Math.sin(timeSec * 5 + gx * 2) * 3;
    const pulse = 1 + Math.sin(timeSec * 6) * 0.14;
    const bx = center.x;
    const byPos = overlayTopY - 12 + bob;

    ctx.save();
    ctx.translate(bx, byPos);
    ctx.scale(pulse, pulse);

    // Glowing aura
    ctx.shadowColor = isDark
      ? 'rgba(168, 85, 247, 0.85)'
      : isGold
        ? 'rgba(250, 204, 21, 0.85)'
        : 'rgba(232, 121, 249, 0.85)';
    ctx.shadowBlur = 12;

    // Warning circular badge
    const badgeGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, 13);
    badgeGrad.addColorStop(0, '#f87171');
    badgeGrad.addColorStop(1, '#dc2626');
    ctx.fillStyle = badgeGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bold exclamation mark
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur = 0;
    ctx.fillText('!', 0, 0.5);

    ctx.restore();
  }

  // Clickable resource bubble above mines/collectors/drills (artistic icon, no text)
  const bubbleMin = type === 'dark_elixir_drill' ? 1 : 12;
  if ((opts.storedResource ?? 0) >= bubbleMin && !opts.upgrading) {
    const isGold = type === 'gold_mine';
    const isDarkElixir = type === 'dark_elixir_drill';
    const bob = Math.sin(timeSec * 4 + gx) * 3;
    const bx = center.x;
    const byPos = overlayTopY - 8 + bob;

    ctx.save();
    // Soft shadow under bubble
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.arc(bx, byPos + 2.5, 14, 0, Math.PI * 2);
    ctx.fill();

    // Outer bubble badge
    const bgGrad = ctx.createRadialGradient(bx - 4, byPos - 5, 2, bx, byPos, 14.5);
    if (isDarkElixir) {
      bgGrad.addColorStop(0, '#e9d5ff');
      bgGrad.addColorStop(1, '#7e22ce');
    } else if (isGold) {
      bgGrad.addColorStop(0, '#fffbeb');
      bgGrad.addColorStop(1, '#fef08a');
    } else {
      bgGrad.addColorStop(0, '#fdf4ff');
      bgGrad.addColorStop(1, '#f5d0fe');
    }
    ctx.fillStyle = bgGrad;
    ctx.strokeStyle = isDarkElixir ? '#3b0764' : isGold ? '#92400e' : '#701a75';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, byPos, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isGold) {
      // 3D Gold Coin artwork
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(bx, byPos + 1.5, 8.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(bx, byPos - 0.5, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(bx, byPos - 0.5, 5.8, 0, Math.PI * 2);
      ctx.fill();

      // Embossed diamond crest
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(bx, byPos - 4.3);
      ctx.lineTo(bx + 2.4, byPos - 0.5);
      ctx.lineTo(bx, byPos + 3.3);
      ctx.lineTo(bx - 2.4, byPos - 0.5);
      ctx.closePath();
      ctx.fill();

      // Specular gleam
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(bx, byPos - 0.5, 5.2, Math.PI * 1.15, Math.PI * 1.6);
      ctx.stroke();
    } else if (isDarkElixir) {
      // Obsidian Dark Elixir droplet
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, byPos - 9);
      ctx.bezierCurveTo(bx - 5.2, byPos - 2.5, bx - 6.8, byPos + 1.5, bx - 6.8, byPos + 3.2);
      ctx.arc(bx, byPos + 3.2, 6.8, Math.PI, 0, true);
      ctx.bezierCurveTo(bx + 6.8, byPos + 1.5, bx + 5.2, byPos - 2.5, bx, byPos - 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(216, 180, 254, 0.8)';
      ctx.beginPath();
      ctx.ellipse(bx - 2.2, byPos + 2.2, 1.4, 2.5, -0.25, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Glossy Elixir Droplet artwork
      const dropGrad = ctx.createLinearGradient(bx - 5, byPos - 8, bx + 6, byPos + 9);
      dropGrad.addColorStop(0, '#f5d0fe');
      dropGrad.addColorStop(0.45, '#d946ef');
      dropGrad.addColorStop(1, '#86198f');

      ctx.fillStyle = dropGrad;
      ctx.strokeStyle = '#4a044e';
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, byPos - 9);
      ctx.bezierCurveTo(bx - 5.2, byPos - 2.5, bx - 6.8, byPos + 1.5, bx - 6.8, byPos + 3.2);
      ctx.arc(bx, byPos + 3.2, 6.8, Math.PI, 0, true);
      ctx.bezierCurveTo(bx + 6.8, byPos + 1.5, bx + 5.2, byPos - 2.5, bx, byPos - 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Specular highlight lobe
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.ellipse(bx - 2.4, byPos + 2.3, 1.5, 2.8, -0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(bx - 0.8, byPos - 3.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Level badge on selected non-wall, non-decoration buildings
  if (
    type !== 'wall' &&
    BUILDING_CATALOG[type].category !== 'decoration' &&
    level > 0 &&
    opts.selected
  ) {
    ctx.fillStyle = '#1c130b';
    ctx.fillRect(center.x - 18, center.y + 10, 36, 17);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(center.x - 18, center.y + 10, 36, 17);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Lv.${level}`, center.x, center.y + 18.5);
  }
}

const TROOP_SPRITE_FIT: Record<TroopType, { maxW: number; maxH: number }> = {
  barbarian: { maxW: 34, maxH: 42 },
  archer: { maxW: 34, maxH: 42 },
  goblin: { maxW: 34, maxH: 40 },
  wall_breaker: { maxW: 36, maxH: 42 },
  giant: { maxW: 52, maxH: 64 },
  balloon: { maxW: 52, maxH: 66 },
  minion: { maxW: 36, maxH: 44 },
  hog_rider: { maxW: 44, maxH: 50 },
  valkyrie: { maxW: 40, maxH: 48 },
};

function drawTroopSprite(
  ctx: CanvasRenderingContext2D,
  tr: {
    type: TroopType;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    walkPhase: number;
    hitFlashTimer?: number;
    attackAnimTimer?: number;
    rageTimer?: number;
    healTimer?: number;
    cloakTimer?: number;
    jumpTimer?: number;
    ejectedTimer?: number;
    frozenTimer?: number;
    dead?: boolean;
    koTimer?: number;
    isReinforcement?: boolean;
    eliteKind?: EliteGoblinKind;
    level?: number;
    isHero?: boolean;
    heroKind?: HeroType;
    defendingTeam?: boolean;
    shieldHp?: number;
    warCryTimer?: number;
    invulnTimer?: number;
    isMirrorClone?: boolean;
    isExpeditionBoss?: boolean;
    bossName?: string;
    bossSkillName?: string;
  },
  timeSec: number
) {
  const def = TROOP_CATALOG[tr.type];
  const pos = gridToWorld(tr.x, tr.y);
  const sprite = getTroopSprite(tr.type);
  const ejectLift =
    (tr.ejectedTimer ?? 0) > 0
      ? Math.sin(Math.min(1, (tr.ejectedTimer ?? 0) / 0.55) * Math.PI) * -52
      : 0;
  const bob =
    (def.isAir
      ? Math.sin(timeSec * 4 + tr.walkPhase) * 4 - 36
      : Math.abs(Math.sin(tr.walkPhase)) * -4) + ejectLift;

  const isKing = Boolean(tr.isHero && tr.heroKind === 'barbarian_king');
  const isQueen = Boolean(tr.isHero && tr.heroKind === 'archer_queen');
  const isBossUnit = Boolean(tr.isExpeditionBoss);
  const isHeroUnit = isKing || isQueen;

  ctx.save();
  if (tr.dead) {
    const t = Math.max(0, (tr.koTimer ?? 0) / 0.35);
    ctx.globalAlpha = t;
    ctx.translate(pos.x, pos.y);
    ctx.scale(1.2 - t * 0.2, t);
  } else {
    ctx.translate(pos.x, pos.y);
    if ((tr.cloakTimer ?? 0) > 0) {
      ctx.globalAlpha = 0.45;
    } else if (tr.isMirrorClone) {
      ctx.globalAlpha = 0.72;
    }
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, def.isAir ? 14 : 10, def.isAir ? 7 : 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Clan Castle Reinforcement banner ring
  if (tr.isReinforcement && !tr.dead) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Friendly Challenge defending team ring
  if (tr.defendingTeam && !tr.dead) {
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.92)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hero / Expedition Boss Aura Rings
  if ((isHeroUnit || isBossUnit) && !tr.dead) {
    ctx.save();
    const isEnraged = (tr.rageTimer ?? 0) > 0 || (tr.cloakTimer ?? 0) > 0;
    ctx.strokeStyle = isBossUnit
      ? 'rgba(244, 63, 94, 0.96)'
      : isQueen
        ? isEnraged
          ? 'rgba(232, 121, 249, 1)'
          : 'rgba(192, 132, 252, 0.9)'
        : isEnraged
          ? 'rgba(234, 179, 8, 1)'
          : 'rgba(234, 179, 8, 0.85)';
    ctx.lineWidth = isBossUnit || isEnraged ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, isBossUnit ? 22 : 18, isBossUnit ? 11 : 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    const pulse = Math.sin(timeSec * 5) * 2;
    ctx.strokeStyle = isBossUnit
      ? 'rgba(251, 191, 36, 0.55)'
      : isQueen
        ? 'rgba(217, 70, 239, 0.42)'
        : 'rgba(251, 191, 36, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, (isBossUnit ? 26 : 22) + pulse, (isBossUnit ? 13 : 11) + pulse * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Elite Goblin Ground Halo Ring
  if (!tr.dead && tr.eliteKind === 'grenadier') {
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (!tr.dead && tr.eliteKind === 'berserker') {
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.95)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Jump spell / Hog Rider spring ring
  if (!tr.dead && (tr.jumpTimer ?? 0) > 0) {
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Rage / Heal / Cloak aura
  if ((tr.rageTimer ?? 0) > 0) {
    ctx.strokeStyle = isKing
      ? 'rgba(234, 179, 8, 0.95)'
      : tr.eliteKind === 'berserker'
        ? 'rgba(236, 72, 153, 0.9)'
        : 'rgba(168, 85, 247, 0.85)';
    ctx.lineWidth = isHeroUnit ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, bob - 14, isHeroUnit ? 26 : 18, 0, Math.PI * 2);
    ctx.stroke();
  }
  if ((tr.cloakTimer ?? 0) > 0) {
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, bob - 16, 25, 0, Math.PI * 2);
    ctx.stroke();
  }
  if ((tr.healTimer ?? 0) > 0) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, bob - 14, isHeroUnit ? 22 : 15, 0, Math.PI * 2);
    ctx.stroke();
  }
  if ((tr.shieldHp ?? 0) > 0 && !tr.dead) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, bob - 14, isHeroUnit ? 28 : 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if ((tr.warCryTimer ?? 0) > 0 && !tr.dead) {
    ctx.save();
    const wcPulse = 2 + Math.sin(timeSec * 10) * 2;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 2, (isHeroUnit ? 24 : 16) + wcPulse, (isHeroUnit ? 12 : 8) + wcPulse * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if ((tr.invulnTimer ?? 0) > 0 && !tr.dead) {
    ctx.save();
    const flamePulse = 3 + Math.sin(timeSec * 14) * 2.5;
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.98)';
    ctx.fillStyle = 'rgba(251, 146, 60, 0.16)';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(0, bob - 14, (isHeroUnit ? 30 : 21) + flamePulse * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (tr.isMirrorClone && !tr.dead) {
    ctx.save();
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Valkyrie 360° whirlwind cleave ring
  if (tr.type === 'valkyrie' && (tr.attackAnimTimer ?? 0) > 0 && !tr.dead) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, bob - 10, 26, 13, timeSec * 12, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
  }

  if ((tr.hitFlashTimer ?? 0) > 0) {
    ctx.filter = 'brightness(2.2)';
  }

  ctx.translate(0, bob);

  if (sprite) {
    const fit = TROOP_SPRITE_FIT[tr.type];
    const heroMultiplier = isKing ? 1.65 : isQueen ? 1.55 : 1.0;
    const fitScale = Math.min(fit.maxW / sprite.width, fit.maxH / sprite.height) * heroMultiplier;
    const attackLung = (tr.attackAnimTimer ?? 0) > 0 ? 1.14 : 1.0;
    const tilt =
      tr.type === 'balloon' || tr.type === 'minion'
        ? Math.sin(timeSec * 2.5 + tr.walkPhase) * 0.05
        : Math.sin(tr.walkPhase) * 0.08;
    const drawW = sprite.width * fitScale * attackLung;
    const drawH = (sprite.height * fitScale) / attackLung;

    ctx.rotate(tilt);
    ctx.drawImage(sprite.canvas, -drawW / 2, -drawH, drawW, drawH);

    // Hero King Crown & Gauntlet Overlay
    if (isKing) {
      const crownY = -drawH + 4;
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-10, crownY);
      ctx.lineTo(-12, crownY - 10);
      ctx.lineTo(-5, crownY - 6);
      ctx.lineTo(0, crownY - 13);
      ctx.lineTo(5, crownY - 6);
      ctx.lineTo(12, crownY - 10);
      ctx.lineTo(10, crownY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, crownY - 5, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Spiked iron gauntlet
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      drawRoundRect(ctx, drawW * 0.26, -drawH * 0.45, 12, 14, 3);
      ctx.fill();
      ctx.stroke();
    } else if (isQueen) {
      // Royal purple cloak & golden tiara
      ctx.fillStyle = 'rgba(147, 51, 234, 0.68)';
      ctx.beginPath();
      ctx.moveTo(-drawW * 0.36, -drawH * 0.1);
      ctx.lineTo(0, -drawH * 0.72);
      ctx.lineTo(drawW * 0.36, -drawH * 0.1);
      ctx.closePath();
      ctx.fill();

      const crownY = -drawH + 4;
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#581c87';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-9, crownY);
      ctx.lineTo(-10, crownY - 9);
      ctx.lineTo(-4, crownY - 5);
      ctx.lineTo(0, crownY - 12);
      ctx.lineTo(4, crownY - 5);
      ctx.lineTo(10, crownY - 9);
      ctx.lineTo(9, crownY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    const scale = isBossUnit ? 1.75 : isHeroUnit ? 1.65 : tr.type === 'giant' ? 1.45 : tr.type === 'balloon' ? 1.35 : 1.0;
    const attackLung = (tr.attackAnimTimer ?? 0) > 0 ? 1.2 : 1.0;
    ctx.scale(scale * attackLung, scale / attackLung);

    if (tr.type === 'balloon') {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-5, 2, 10, 8);
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(-5, 2, 10, 8);

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, -14, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(-4, -17, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (tr.type === 'minion') {
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.lineTo(-3, -10);
      ctx.lineTo(-9, -4);
      ctx.closePath();
      ctx.moveTo(12, -14);
      ctx.lineTo(3, -10);
      ctx.lineTo(9, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -12, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-3, -14, 2, 2);
      ctx.fillRect(1, -14, 2, 2);
    } else if (tr.type === 'hog_rider') {
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -5, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9a5b32';
      ctx.beginPath();
      ctx.arc(0, -14, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(5, -22, 6, 5);
    } else {
      ctx.fillStyle = def.accentColor;
      ctx.strokeStyle = '#1c130b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      drawRoundRect(ctx, -6, -12, 12, 13, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = tr.type === 'goblin' ? '#4ade80' : tr.type === 'wall_breaker' ? '#f1f5f9' : '#fed7aa';
      ctx.beginPath();
      ctx.arc(0, -16, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(0, -18, 5, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Elite Goblin overhead tag
  if (!tr.dead && tr.eliteKind) {
    const isGrenadier = tr.eliteKind === 'grenadier';
    ctx.save();
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tagY = pos.y + bob - (sprite ? 34 : 30);
    ctx.fillStyle = isGrenadier ? 'rgba(234, 88, 12, 0.95)' : 'rgba(192, 38, 211, 0.95)';
    ctx.beginPath();
    drawRoundRect(ctx, pos.x - 22, tagY - 6, 44, 13, 4);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(isGrenadier ? '💥 掷弹手' : '⚡ 狂暴', pos.x, tagY + 1);
    ctx.restore();
  }

  // Enemy Garrison Defender Tag
  if (!tr.dead && tr.defendingTeam && !isHeroUnit && !isBossUnit && !tr.eliteKind) {
    ctx.save();
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tagY = pos.y + bob - (sprite ? 34 : 29);
    ctx.fillStyle = 'rgba(185, 28, 28, 0.92)';
    ctx.beginPath();
    drawRoundRect(ctx, pos.x - 16, tagY - 6, 32, 12, 4);
    ctx.fill();
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#fff7ed';
    ctx.fillText('守军', pos.x, tagY + 0.5);
    ctx.restore();
  }

  // Expedition Boss overhead badge
  if (isBossUnit && !tr.dead) {
    ctx.save();
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tagY = pos.y + bob - 60;
    const bossLabel = `👹 ${tr.bossName ?? '远征首领'}${tr.bossSkillName ? ` · ${tr.bossSkillName}` : ''}`;
    const boxW = Math.max(106, ctx.measureText(bossLabel).width + 14);
    ctx.fillStyle = 'rgba(136, 19, 55, 0.96)';
    ctx.beginPath();
    drawRoundRect(ctx, pos.x - boxW / 2, tagY - 8, boxW, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.fillText(bossLabel, pos.x, tagY + 0.5);
    ctx.restore();
  }

  // Hero overhead badge
  if (isHeroUnit && !tr.dead) {
    ctx.save();
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tagY = pos.y + bob - 56;
    ctx.fillStyle = tr.defendingTeam
      ? 'rgba(194, 65, 12, 0.95)'
      : isQueen
        ? 'rgba(126, 34, 206, 0.95)'
        : 'rgba(180, 83, 9, 0.95)';
    ctx.beginPath();
    drawRoundRect(ctx, pos.x - 42, tagY - 7, 84, 14, 4);
    ctx.fill();
    ctx.strokeStyle = isQueen ? '#f0abfc' : '#fde047';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    const baseHeroName = isQueen ? '弓箭女皇' : '野蛮人之王';
    const suffix = tr.defendingTeam ? '·守' : '';
    ctx.fillText(`👑 ${baseHeroName} Lv.${tr.level ?? 1}${suffix}`, pos.x, tagY + 0.5);
    ctx.restore();
  }

  // HP bar above damaged alive troop (or always visible for Boss)
  if (!tr.dead && (tr.hp < tr.maxHp || isBossUnit)) {
    const barW = isBossUnit ? 58 : isHeroUnit ? 46 : 24;
    const headH = isBossUnit
      ? 68
      : isHeroUnit
        ? 64
        : sprite
          ? TROOP_SPRITE_FIT[tr.type].maxH + 5
          : tr.type === 'giant'
            ? 34
            : 26;
    const barY = pos.y + bob - headH - (tr.eliteKind ? 12 : 0);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(pos.x - barW / 2, barY, barW, isHeroUnit || isBossUnit ? 6 : 4);
    if (isHeroUnit || isBossUnit) {
      ctx.strokeStyle = isBossUnit ? '#fb7185' : isQueen ? '#c084fc' : '#f59e0b';
      ctx.lineWidth = 1;
      ctx.strokeRect(pos.x - barW / 2, barY, barW, 6);
    }
    ctx.fillStyle = isBossUnit
      ? '#f43f5e'
      : isQueen
        ? '#e879f9'
        : isKing
          ? '#eab308'
          : tr.defendingTeam
            ? '#f97316'
            : '#22c55e';
    ctx.fillRect(
      pos.x - barW / 2 + 0.5,
      barY + 0.5,
      (barW - 1) * (tr.hp / tr.maxHp),
      isHeroUnit || isBossUnit ? 5 : 3
    );
  }
}

export function renderVillageCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camera: CameraState,
  village: VillageState,
  nowMs: number,
  interaction: {
    selectedBuildingId: string | null;
    placingType: BuildingType | null;
    movingBuildingId: string | null;
    hoverGrid: { gx: number; gy: number } | null;
    editMode?: {
      state: EditModeState;
      draggingId: string | null;
    } | null;
  }
) {
  preloadBuildingSprites();
  preloadTroopSprites();
  const timeSec = nowMs / 1000;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#274818';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  const editMeta = interaction.editMode ?? null;
  const isEditing = Boolean(editMeta);
  let activeMapSize = Math.max(GRID_SIZE, village.mapSize ?? GRID_SIZE, editMeta?.state.mapSize ?? GRID_SIZE);
  for (const b of village.buildings) {
    const s = BUILDING_CATALOG[b.type]?.size ?? 3;
    activeMapSize = Math.max(activeMapSize, b.gx + s, b.gy + s);
  }

  drawTerrain(ctx, timeSec, activeMapSize);

  // Crisp 1x1 tactical grid overlay when Edit Mode is active
  if (isEditing) {
    ctx.beginPath();
    for (let i = 0; i <= activeMapSize; i++) {
      const a = gridToWorld(i, 0);
      const b = gridToWorld(i, activeMapSize);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);

      const c = gridToWorld(0, i);
      const d = gridToWorld(activeMapSize, i);
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawIsoDiamond(ctx, 0, 0, activeMapSize, activeMapSize);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  const liveById = new Map(village.buildings.map((b) => [b.id, b]));
  const visibleBuildings = editMeta
    ? getEditPlacedBuildings(editMeta.state)
    : village.buildings;

  const activeSelectedId = editMeta
    ? editMeta.draggingId ?? editMeta.state.selectedId
    : interaction.selectedBuildingId;

  // Defense range preview for selected or dragged building
  if (activeSelectedId) {
    const sb = visibleBuildings.find((b) => b.id === activeSelectedId);
    if (sb && isDefenseBuilding(sb.type) && (!editMeta || sb.id !== editMeta.draggingId)) {
      const def = BUILDING_CATALOG[sb.type];
      const lvStats = getBuildingLevelStats(sb.type, Math.max(1, sb.level));
      if (lvStats?.range) {
        const c = gridToWorld(sb.gx + def.size / 2, sb.gy + def.size / 2);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(
          c.x,
          c.y,
          lvStats.range * (TILE_W / 2) * 1.4,
          lvStats.range * (TILE_H / 2) * 1.4,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  // Collect renderables sorted by depth (gx + gy)
  type DrawItem = { depth: number; draw: () => void };
  const items: DrawItem[] = [];

  for (const prop of getSceneryProps(activeMapSize)) {
    items.push({
      depth: prop.gx + prop.gy,
      draw: () => drawSceneryProp(ctx, prop, timeSec),
    });
  }

  const caps = getResourceCaps(village);
  const isGoldNearCap = isResourceNearCapacity(village.gold, caps.maxGold);
  const isElixirNearCap = isResourceNearCapacity(village.elixir, caps.maxElixir);
  const isDarkElixirNearCap =
    caps.maxDarkElixir > 0 &&
    isResourceNearCapacity(village.darkElixir ?? 0, caps.maxDarkElixir);

  for (const b of visibleBuildings) {
    const def = BUILDING_CATALOG[b.type];
    // When dragging an already-placed building in Edit Mode, leave a soft footprint at origin
    if (editMeta?.draggingId === b.id) {
      drawIsoDiamond(ctx, b.gx, b.gy, def.size, def.size);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      continue;
    }

    const live = liveById.get(b.id);
    const upgrading =
      Boolean(live && live.upgradingToLevel !== undefined && live.upgradeEndsAt !== undefined);
    let progress = 0;
    if (upgrading && live?.upgradeEndsAt && live.upgradeTotalSec) {
      const rem = (live.upgradeEndsAt - nowMs) / 1000;
      progress = 1 - rem / live.upgradeTotalSec;
    }

    const isStorageNearCap =
      !isEditing &&
      ((b.type === 'gold_storage' && isGoldNearCap) ||
        (b.type === 'elixir_storage' && isElixirNearCap) ||
        (b.type === 'dark_elixir_storage' && isDarkElixirNearCap));

    items.push({
      depth: b.gx + b.gy + def.size,
      draw: () =>
        drawBuildingVisual(ctx, {
          type: b.type,
          level: Math.max(1, b.level),
          gx: b.gx,
          gy: b.gy,
          size: def.size,
          timeSec,
          selected: b.id === activeSelectedId,
          upgrading,
          upgradeProgress: progress,
          storedResource: isEditing ? undefined : live?.storedResource,
          storageNearCapacity: isStorageNearCap,
          isVillageView: true,
        }),
    });
  }

  // Draw stationed troops around Army Camps (hidden while editing layout for clarity)
  if (!isEditing) {
    const camp = village.buildings.find((b) => b.type === 'army_camp');
    if (camp) {
      let slot = 0;
      for (const [tKey, count] of Object.entries(village.army)) {
        const showCount = Math.min(count, 6);
        for (let i = 0; i < showCount; i++) {
          const angle = (slot * 0.9 + timeSec * 0.35) % (Math.PI * 2);
          const rad = 1.2 + (slot % 3) * 0.65;
          const tx = camp.gx + 2 + Math.cos(angle) * rad;
          const ty = camp.gy + 2 + Math.sin(angle) * rad;
          const troopType = tKey as TroopType;
          items.push({
            depth: tx + ty + 0.5,
            draw: () =>
              drawTroopSprite(
                ctx,
                {
                  type: troopType,
                  x: tx,
                  y: ty,
                  hp: 100,
                  maxHp: 100,
                  walkPhase: timeSec * 2 + slot,
                },
                timeSec
              ),
          });
          slot++;
        }
      }
    }

    // Draw Barbarian King patrolling / resting on his Hero Altar
    const kingAltar = village.buildings.find(
      (b) => b.type === 'barbarian_king_altar' && b.level > 0 && b.upgradingToLevel === undefined
    );
    if (kingAltar) {
      const isRecovering = Boolean(
        village.barbarianKing?.recoveringUntilMs && village.barbarianKing.recoveringUntilMs > nowMs
      );
      const isSleeping = Boolean(village.barbarianKing?.isSleeping);
      const patrolAngle = isRecovering || isSleeping ? 0 : timeSec * 0.65;
      const patrolRadius = isRecovering || isSleeping ? 0 : 0.72;
      const kx = kingAltar.gx + 1.5 + Math.cos(patrolAngle) * patrolRadius;
      const ky = kingAltar.gy + 1.5 + Math.sin(patrolAngle) * patrolRadius;
      items.push({
        depth: kx + ky + 0.6,
        draw: () => {
          drawTroopSprite(
            ctx,
            {
              type: 'barbarian',
              x: kx,
              y: ky,
              hp: 100,
              maxHp: 100,
              walkPhase: isRecovering || isSleeping ? 0 : timeSec * 4.5,
              level: kingAltar.level,
              isHero: true,
              heroKind: 'barbarian_king',
            },
            timeSec
          );
          if (isRecovering || isSleeping) {
            const kPos = gridToWorld(kx, ky);
            const zFloat = Math.sin(timeSec * 3) * 3;
            ctx.save();
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = isRecovering ? '#fca5a5' : '#bae6fd';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            const label = isRecovering ? '💤 恢复中' : '🌙 休眠中';
            ctx.strokeText(label, kPos.x, kPos.y - 72 + zFloat);
            ctx.fillText(label, kPos.x, kPos.y - 72 + zFloat);
            ctx.restore();
          }
        },
      });
    }

    // Draw Archer Queen patrolling / resting on her Hero Altar
    const queenAltar = village.buildings.find(
      (b) => b.type === 'archer_queen_altar' && b.level > 0 && b.upgradingToLevel === undefined
    );
    if (queenAltar) {
      const isRecovering = Boolean(
        village.archerQueen?.recoveringUntilMs && village.archerQueen.recoveringUntilMs > nowMs
      );
      const isSleeping = Boolean(village.archerQueen?.isSleeping);
      const patrolAngle = isRecovering || isSleeping ? 0 : -timeSec * 0.65;
      const patrolRadius = isRecovering || isSleeping ? 0 : 0.72;
      const qx = queenAltar.gx + 1.5 + Math.cos(patrolAngle) * patrolRadius;
      const qy = queenAltar.gy + 1.5 + Math.sin(patrolAngle) * patrolRadius;
      items.push({
        depth: qx + qy + 0.6,
        draw: () => {
          drawTroopSprite(
            ctx,
            {
              type: 'archer',
              x: qx,
              y: qy,
              hp: 100,
              maxHp: 100,
              walkPhase: isRecovering || isSleeping ? 0 : timeSec * 4.5,
              level: queenAltar.level,
              isHero: true,
              heroKind: 'archer_queen',
            },
            timeSec
          );
          if (isRecovering || isSleeping) {
            const qPos = gridToWorld(qx, qy);
            const zFloat = Math.sin(timeSec * 3) * 3;
            ctx.save();
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = isRecovering ? '#fca5a5' : '#e9d5ff';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            const label = isRecovering ? '💤 恢复中' : '🌙 休眠中';
            ctx.strokeText(label, qPos.x, qPos.y - 72 + zFloat);
            ctx.fillText(label, qPos.x, qPos.y - 72 + zFloat);
            ctx.restore();
          }
        },
      });
    }
  }

  items.sort((a, b) => a.depth - b.depth);
  for (const it of items) it.draw();

  // Placement / move / Edit Mode drag-drop ghost preview
  let ghostType: BuildingType | null = null;
  let ghostLevel = 1;
  let ignoreId: string | undefined;

  if (editMeta) {
    if (editMeta.draggingId) {
      const dragged = editMeta.state.entries.find((e) => e.id === editMeta.draggingId);
      if (dragged) {
        ghostType = dragged.type;
        ghostLevel = Math.max(1, dragged.level);
        ignoreId = dragged.id;
      }
    } else if (editMeta.state.activeTrayType) {
      ghostType = editMeta.state.activeTrayType;
      const stashed = editMeta.state.entries.find(
        (e) => !e.placed && e.type === editMeta.state.activeTrayType
      );
      ghostLevel = Math.max(1, stashed?.level ?? 1);
    } else if (editMeta.state.selectedId) {
      const sel = editMeta.state.entries.find(
        (e) => e.placed && e.id === editMeta.state.selectedId
      );
      if (sel) {
        ghostType = sel.type;
        ghostLevel = Math.max(1, sel.level);
        ignoreId = sel.id;
      }
    }
  } else {
    ghostType =
      interaction.placingType ??
      (interaction.movingBuildingId
        ? village.buildings.find((b) => b.id === interaction.movingBuildingId)?.type ?? null
        : null);
    ignoreId = interaction.movingBuildingId ?? undefined;
  }

  if (ghostType && interaction.hoverGrid) {
    const size = BUILDING_CATALOG[ghostType].size;
    const gx = Math.floor(interaction.hoverGrid.gx - size / 2 + 0.5);
    const gy = Math.floor(interaction.hoverGrid.gy - size / 2 + 0.5);
    const valid = canPlaceBuilding(gx, gy, size, visibleBuildings, ignoreId, activeMapSize);

    drawIsoDiamond(ctx, gx, gy, size, size);
    ctx.fillStyle = valid ? 'rgba(34, 197, 94, 0.38)' : 'rgba(239, 68, 68, 0.42)';
    ctx.fill();
    ctx.strokeStyle = valid ? '#4ade80' : '#f87171';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Draw defense range preview at hovered ghost position
    if (isEditing && isDefenseBuilding(ghostType)) {
      const lvStats = getBuildingLevelStats(ghostType, Math.max(1, ghostLevel));
      if (lvStats?.range) {
        const c = gridToWorld(gx + size / 2, gy + size / 2);
        ctx.strokeStyle = valid
          ? 'rgba(74, 222, 128, 0.5)'
          : 'rgba(248, 113, 113, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(
          c.x,
          c.y,
          lvStats.range * (TILE_W / 2) * 1.4,
          lvStats.range * (TILE_H / 2) * 1.4,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
    }

    // Floating semi-transparent building preview during Edit Mode drag/hover
    if (isEditing) {
      ctx.save();
      ctx.globalAlpha = valid ? 0.85 : 0.55;
      ctx.translate(0, -6);
      drawBuildingVisual(ctx, {
        type: ghostType,
        level: ghostLevel,
        gx,
        gy,
        size,
        timeSec,
        selected: false,
      });
      ctx.restore();
    }
  }

  ctx.restore();
}

export function renderBattleCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camera: CameraState,
  battle: BattleState,
  pools: VFXPools,
  nowMs: number,
  hoverGrid: { gx: number; gy: number } | null,
  options?: { hideDamageTexts?: boolean }
) {
  preloadBuildingSprites();
  preloadTroopSprites();
  const timeSec = nowMs / 1000;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#274818';
  ctx.fillRect(0, 0, width, height);

  // Camera shake from trauma^2
  const shakeMag = battle.cameraTrauma * battle.cameraTrauma * 12;
  const shakeX = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag : 0;
  const shakeY = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag : 0;

  ctx.save();
  ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  drawTerrain(ctx, timeSec);

  // Night Raid moonlight atmosphere and torchlight glows
  if (battle.isNightRaid) {
    ctx.save();
    drawIsoDiamond(ctx, 0, 0, GRID_SIZE, GRID_SIZE);
    ctx.fillStyle = 'rgba(8, 16, 42, 0.46)';
    ctx.fill();

    // Warm torchlight / lantern glows around defenses and Town Hall
    for (const b of battle.buildings) {
      if (b.destroyed) continue;
      if (isDefenseBuilding(b.type) || b.type === 'town_hall') {
        const c = gridToWorld(b.gx + b.size / 2, b.gy + b.size / 2);
        const rad = b.type === 'town_hall' ? 130 : 85;
        const grad = ctx.createRadialGradient(c.x, c.y, 8, c.x, c.y, rad);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
        grad.addColorStop(0.5, 'rgba(245, 158, 11, 0.1)');
        grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, rad, rad * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  if (battle.isTroopBattleMode) {
    ctx.save();
    // River channel across center (gy = 13..15)
    drawIsoDiamond(ctx, 0, 13.0, GRID_SIZE, 2.0);
    ctx.fillStyle = '#0284c7';
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Animated water ripples
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
    ctx.lineWidth = 1.6;
    for (let rx = 1.5; rx < GRID_SIZE - 1; rx += 3.2) {
      const shift = Math.sin(timeSec * 2.2 + rx) * 0.45;
      const wp1 = gridToWorld(rx + shift, 13.8);
      const wp2 = gridToWorld(rx + 1.4 + shift, 14.2);
      ctx.beginPath();
      ctx.moveTo(wp1.x, wp1.y);
      ctx.lineTo(wp2.x, wp2.y);
      ctx.stroke();
    }

    // Left Bridge (gx = 6..9) and Right Bridge (gx = 19..22)
    for (const bxStart of [6.0, 19.0]) {
      drawIsoDiamond(ctx, bxStart, 12.8, 3.0, 2.4);
      ctx.fillStyle = '#92400e';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Wooden plank lines
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.35)';
      ctx.lineWidth = 1.4;
      for (let py = 13.15; py <= 14.95; py += 0.45) {
        const pl1 = gridToWorld(bxStart + 0.15, py);
        const pl2 = gridToWorld(bxStart + 2.85, py);
        ctx.beginPath();
        ctx.moveTo(pl1.x, pl1.y);
        ctx.lineTo(pl2.x, pl2.y);
        ctx.stroke();
      }
    }

    // Show Blue deploy zone & Red locked zone when holding a non-spell card
    if (
      battle.phase !== 'ended' &&
      battle.selectedCard &&
      battle.selectedCard.kind !== 'spell' &&
      battle.selectedCard.kind !== 'flare'
    ) {
      const leftDown = battle.buildings.some(
        (b) => !b.friendlyTeam && b.isPrincessTower && b.crLane === 'left' && b.destroyed
      );
      const rightDown = battle.buildings.some(
        (b) => !b.friendlyTeam && b.isPrincessTower && b.crLane === 'right' && b.destroyed
      );

      // Valid Blue territory (south half)
      drawIsoDiamond(ctx, 0.5, 15.15, GRID_SIZE - 1, GRID_SIZE - 15.65);
      ctx.fillStyle = 'rgba(59, 130, 246, 0.10)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Locked vs Unlocked North halves
      if (!leftDown) {
        drawIsoDiamond(ctx, 0.5, 0.5, 13.5, 12.35);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
        ctx.fill();
      } else {
        drawIsoDiamond(ctx, 0.5, 8.5, 13.5, 4.35);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
        ctx.stroke();
      }
      if (!rightDown) {
        drawIsoDiamond(ctx, 14.0, 0.5, 13.5, 12.35);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
        ctx.fill();
      } else {
        drawIsoDiamond(ctx, 14.0, 8.5, 13.5, 4.35);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Red deployment boundary around intact visible buildings when a troop/reinforcement/hero is selected
  const heroNeedsDeploy =
    battle.selectedCard?.kind === 'hero' &&
    (battle.selectedCard.heroType === 'barbarian_king'
      ? !battle.heroKingDeployed
      : !battle.heroQueenDeployed);
  if (
    !battle.isTroopBattleMode &&
    (battle.selectedCard?.kind === 'troop' ||
      battle.selectedCard?.kind === 'reinforcement' ||
      heroNeedsDeploy) &&
    battle.phase !== 'ended'
  ) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
    ctx.lineWidth = 1.5;
    for (const b of battle.buildings) {
      if (b.destroyed) continue;
      if (b.isHiddenTrap) continue;
      if (b.isHiddenDefense && !b.revealed) continue;
      drawIsoDiamond(ctx, b.gx - 0.85, b.gy - 0.85, b.size + 1.7, b.size + 1.7);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Active spell rings on ground
  for (const sp of battle.spells) {
    const sDef = SPELL_CATALOG[sp.type];
    const c = gridToWorld(sp.x, sp.y);
    const pulse = 0.85 + Math.sin(sp.pulsePhase) * 0.12;
    const rx = sp.radius * (TILE_W / 2) * 1.42 * pulse;
    const ry = sp.radius * (TILE_H / 2) * 1.42 * pulse;

    ctx.fillStyle =
      sp.type === 'heal'
        ? 'rgba(250, 204, 21, 0.22)'
        : sp.type === 'rage'
          ? 'rgba(168, 85, 247, 0.24)'
          : sp.type === 'jump'
            ? 'rgba(74, 222, 128, 0.24)'
            : sp.type === 'freeze'
              ? 'rgba(34, 211, 238, 0.26)'
              : 'rgba(56, 189, 248, 0.28)';
    ctx.strokeStyle = sDef.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (sp.type === 'freeze') {
      ctx.strokeStyle = 'rgba(207, 250, 254, 0.72)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + sp.pulsePhase * 0.2;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + Math.cos(ang) * rx * 0.65, c.y + Math.sin(ang) * ry * 0.65);
        ctx.stroke();
      }
    } else if (sp.type === 'lightning') {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(c.x - 10, c.y - 34);
      ctx.lineTo(c.x + 2, c.y - 12);
      ctx.lineTo(c.x - 4, c.y - 10);
      ctx.lineTo(c.x + 8, c.y + 8);
      ctx.stroke();
    }
  }

  // Active Target Flare pulsing beacon on battlefield
  if (battle.activeFlare && battle.activeFlare.remainingSec > 0) {
    const fl = battle.activeFlare;
    const c = gridToWorld(fl.x, fl.y);
    const pulse = (timeSec * 1.8) % 1;
    const rxBase = 34 + pulse * 44;
    const ryBase = 17 + pulse * 22;
    ctx.save();
    ctx.fillStyle = 'rgba(249, 115, 22, 0.18)';
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 44, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.globalAlpha = Math.max(0.15, 1 - pulse);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rxBase, ryBase, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Vertical light pillar
    ctx.globalAlpha = 0.72;
    const beamGrad = ctx.createLinearGradient(c.x, c.y, c.x, c.y - 78);
    beamGrad.addColorStop(0, 'rgba(251, 146, 60, 0.85)');
    beamGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x, c.y - 78);
    ctx.stroke();
    ctx.restore();
  }

  // Pending Enemy Garrison Beacon on CC / TH
  if (
    !battle.isNightRaid &&
    !battle.enemyGarrisonReleased &&
    (battle.enemyGarrison?.length ?? 0) > 0 &&
    battle.enemyGarrisonAnchor &&
    battle.phase !== 'ended'
  ) {
    const c = gridToWorld(battle.enemyGarrisonAnchor.gx, battle.enemyGarrisonAnchor.gy);
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.8);
    ctx.save();
    ctx.strokeStyle = `rgba(249, 115, 22, ${0.42 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 46 + pulse * 6, 23 + pulse * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Town Hall Core Overload Pulse Aura
  if ((battle.defenseOverdriveTimer ?? 0) > 0 && battle.phase !== 'ended') {
    const thBld = battle.buildings.find((tb) => tb.type === 'town_hall');
    if (thBld) {
      const thC = gridToWorld(thBld.gx + thBld.size / 2, thBld.gy + thBld.size / 2);
      const wave = (timeSec * 1.6) % 1;
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${Math.max(0.18, 0.78 - wave * 0.6)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(thC.x, thC.y, 60 + wave * 180, 30 + wave * 90, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (const db of battle.buildings) {
        if (db.destroyed || !isDefenseBuilding(db.type)) continue;
        if (db.isHiddenDefense && !db.revealed) continue;
        const dx = db.gx + db.size / 2 - (thBld.gx + thBld.size / 2);
        const dy = db.gy + db.size / 2 - (thBld.gy + thBld.size / 2);
        if (Math.hypot(dx, dy) <= 8.5) {
          const dc = gridToWorld(db.gx + db.size / 2, db.gy + db.size / 2);
          ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(dc.x, dc.y, 26, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // Mortar landing telegraph ring
  for (const pr of battle.projectiles) {
    if (pr.kind === 'mortar') {
      const tc = gridToWorld(pr.targetX, pr.targetY);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(tc.x, tc.y, pr.splashRadius * 34, pr.splashRadius * 17, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Depth-sorted ground entities
  type DrawItem = { depth: number; draw: () => void };
  const groundItems: DrawItem[] = [];
  const airItems: DrawItem[] = [];

  for (const prop of SCENERY_PROPS) {
    groundItems.push({
      depth: prop.gx + prop.gy,
      draw: () => drawSceneryProp(ctx, prop, timeSec),
    });
  }

  for (const b of battle.buildings) {
    // Keep untriggered hidden traps & unrevealed Hidden Teslas invisible during raids
    if (b.isHiddenTrap && !b.triggered) continue;
    if (b.isHiddenDefense && !b.revealed) continue;
    if (b.isHiddenTrap && b.triggered && (b.triggerAnimTimer ?? 0) <= 0) continue;

    groundItems.push({
      depth: b.gx + b.gy + b.size,
      draw: () => {
        if (battle.isTroopBattleMode && !b.destroyed) {
          drawIsoDiamond(ctx, b.gx - 0.12, b.gy - 0.12, b.size + 0.24, b.size + 0.24);
          ctx.fillStyle = b.friendlyTeam ? 'rgba(59, 130, 246, 0.24)' : 'rgba(239, 68, 68, 0.24)';
          ctx.fill();
          ctx.strokeStyle = b.friendlyTeam ? '#3b82f6' : '#ef4444';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
        drawBuildingVisual(ctx, {
          type: b.type,
          level: b.level,
          gx: b.gx,
          gy: b.gy,
          size: b.size,
          timeSec,
          turretAngle: b.turretAngle,
          recoil: b.fireRecoilTimer > 0 ? b.fireRecoilTimer / 0.16 : 0,
          hitFlash: b.hitFlashTimer > 0,
          destroyed: b.isHiddenTrap ? false : b.destroyed,
          frozenTimer: b.frozenTimer,
          stunTimer: b.stunTimer,
          triggered: b.triggered,
          triggerAnimTimer: b.triggerAnimTimer,
        });

        // Clash Royale King / Princess Tower team tag & HP bar
        if (battle.isTroopBattleMode && !b.destroyed && (b.isKingTower || b.isPrincessTower)) {
          const c = gridToWorld(b.gx + b.size / 2, b.gy + b.size / 2);
          const tagY = c.y - SPRITE_FIT[b.type].topAnchorOffset - 6;
          ctx.fillStyle = b.friendlyTeam ? 'rgba(30, 64, 175, 0.92)' : 'rgba(153, 27, 27, 0.92)';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.2;
          ctx.fillRect(c.x - 24, tagY - 9, 48, 16);
          ctx.strokeRect(c.x - 24, tagY - 9, 48, 16);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 10px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.isKingTower ? '👑 国王' : '🏰 公主', c.x, tagY - 1);
        }

        // Damaged building HP bar
        if (!b.destroyed && b.hp < b.maxHp) {
          const c = gridToWorld(b.gx + b.size / 2, b.gy + b.size / 2);
          const barW = b.type === 'wall' ? 20 : 42;
          const barY = c.y - SPRITE_FIT[b.type].topAnchorOffset + 6;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(c.x - barW / 2, barY, barW, 5);
          ctx.fillStyle =
            battle.isTroopBattleMode && !b.friendlyTeam
              ? '#ef4444'
              : b.hp / b.maxHp > 0.4
                ? '#22c55e'
                : '#ef4444';
          ctx.fillRect(c.x - barW / 2 + 0.5, barY + 0.5, (barW - 1) * (b.hp / b.maxHp), 4);
        }
      },
    });
  }

  for (const tr of battle.troops) {
    if (tr.dead && tr.koTimer <= 0) continue;
    const item: DrawItem = {
      depth: tr.x + tr.y + 0.3,
      draw: () => {
        if (battle.isTroopBattleMode && !tr.dead && !tr.defendingTeam) {
          const tp = gridToWorld(tr.x, tr.y);
          ctx.strokeStyle = 'rgba(59, 130, 246, 0.9)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(tp.x, tp.y + 2, 16, 8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        drawTroopSprite(ctx, tr, timeSec);
      },
    };
    if (tr.isAir) airItems.push(item);
    else groundItems.push(item);
  }

  groundItems.sort((a, b) => a.depth - b.depth);
  for (const it of groundItems) it.draw();

  airItems.sort((a, b) => a.depth - b.depth);
  for (const it of airItems) it.draw();

  // Projectiles
  for (const pr of battle.projectiles) {
    const pos = gridToWorld(pr.x, pr.y);
    const arcZ = Math.sin(Math.min(1, pr.progress) * Math.PI) * pr.arcHeight * 24;

    if (pr.kind === 'tesla_zap') {
      const startPos = gridToWorld(pr.startX, pr.startY);
      const endPos = gridToWorld(pr.targetX, pr.targetY);
      const midX = (startPos.x + endPos.x) / 2 + Math.sin(timeSec * 45) * 6;
      const midY = (startPos.y + endPos.y) / 2 - 22;
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(startPos.x, startPos.y - 34);
      ctx.lineTo(midX, midY);
      ctx.lineTo(endPos.x, endPos.y - 10);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // Shadow on ground
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (pr.kind === 'cannonball' || pr.kind === 'mortar') {
      ctx.fillStyle = pr.kind === 'mortar' ? '#f97316' : '#1e293b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - arcZ - 8, pr.kind === 'mortar' ? 6.5 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (pr.kind === 'fireball') {
      ctx.fillStyle = '#d946ef';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - arcZ - 14, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'rocket') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - arcZ - 12, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'minion_bolt') {
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - arcZ - 16, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (pr.kind === 'queen_arrow') {
      if (pr.isPiercing) {
        const startPos = gridToWorld(pr.startX, pr.startY);
        const endPos = gridToWorld(pr.targetX, pr.targetY);
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.95)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(startPos.x, startPos.y - 16);
        ctx.lineTo(endPos.x, endPos.y - 16);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = pr.isCrit ? '#fbbf24' : (pr.ricochetRemaining ?? 0) > 0 ? '#38bdf8' : '#e879f9';
        ctx.lineWidth = pr.isCrit ? 3.8 : 3;
        ctx.beginPath();
        ctx.moveTo(pos.x - 6, pos.y - arcZ - 11);
        ctx.lineTo(pos.x + 6, pos.y - arcZ - 14);
        ctx.stroke();
        ctx.fillStyle = pr.isCrit ? '#ffffff' : '#fde047';
        ctx.beginPath();
        ctx.arc(pos.x + 6, pos.y - arcZ - 14, pr.isCrit ? 3.0 : 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pr.kind === 'bomb') {
      // Grenadier lobbed bomb with sparking fuse
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - arcZ - 10, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Fuse spark
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(pos.x + 2, pos.y - arcZ - 15, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Arrow
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pos.x - 4, pos.y - arcZ - 10);
      ctx.lineTo(pos.x + 4, pos.y - arcZ - 12);
      ctx.stroke();
    }
  }

  // Pooled particles
  for (const p of pools.particles) {
    if (!p.active) continue;
    const pos = gridToWorld(p.x, p.y);
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - p.z * 14, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // World-space Dual Hero Synergy shockwaves & King-Queen energy tether
  if ((battle.synergyVfxTimer ?? 0) > 0 && battle.synergyVfxAnchor) {
    const anchor = battle.synergyVfxAnchor;
    const total = Math.max(0.01, battle.synergyVfxTotalSec ?? 2.4);
    const p = Math.max(0, Math.min(1, 1 - (battle.synergyVfxTimer ?? 0) / total));
    const anchorPos = gridToWorld(anchor.x, anchor.y);

    // Primary golden isometric shockwave ring
    if (p < 0.72) {
      const rp = p / 0.72;
      const rx = 24 + rp * 380;
      const ry = rx * 0.5;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - rp) * 0.88;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = Math.max(1.5, 5.5 * (1 - rp * 0.6));
      ctx.beginPath();
      ctx.ellipse(anchorPos.x, anchorPos.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Secondary royal-violet harmonic shockwave ring
    if (p > 0.06 && p < 0.82) {
      const rp2 = (p - 0.06) / 0.76;
      const rx2 = 16 + rp2 * 300;
      const ry2 = rx2 * 0.5;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - rp2) * 0.82;
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = Math.max(1.5, 4.2 * (1 - rp2 * 0.55));
      ctx.beginPath();
      ctx.ellipse(anchorPos.x, anchorPos.y, rx2, ry2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Live King-Queen celestial bond tether & hero power rings
    if (p < 0.86) {
      const liveKing = battle.troops.find(
        (t) => t.isHero && t.heroKind === 'barbarian_king' && !t.defendingTeam && !t.dead
      );
      const liveQueen = battle.troops.find(
        (t) => t.isHero && t.heroKind === 'archer_queen' && !t.defendingTeam && !t.dead
      );
      const kp = gridToWorld(liveKing ? liveKing.x : anchor.kingX, liveKing ? liveKing.y : anchor.kingY);
      const qp = gridToWorld(liveQueen ? liveQueen.x : anchor.queenX, liveQueen ? liveQueen.y : anchor.queenY);
      const tetherAlpha = Math.max(0, 1 - p / 0.86);

      ctx.save();
      ctx.globalAlpha = tetherAlpha * 0.75;
      const grad = ctx.createLinearGradient(kp.x, kp.y - 18, qp.x, qp.y - 18);
      grad.addColorStop(0, '#fbbf24');
      grad.addColorStop(0.5, '#fef08a');
      grad.addColorStop(1, '#c084fc');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 4.5 + Math.sin(p * 32) * 1.4;
      ctx.beginPath();
      ctx.moveTo(kp.x, kp.y - 18);
      ctx.lineTo(qp.x, qp.y - 18);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(kp.x, kp.y - 18);
      ctx.lineTo(qp.x, qp.y - 18);
      ctx.stroke();

      // Golden & Violet hero aura rings
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(kp.x, kp.y, 26 + Math.sin(p * 24) * 4, 13 + Math.sin(p * 24) * 2, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#e879f9';
      ctx.beginPath();
      ctx.ellipse(qp.x, qp.y, 24 + Math.cos(p * 24) * 4, 12 + Math.cos(p * 24) * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Hover deploy cursor
  if (hoverGrid && battle.selectedCard && battle.phase !== 'ended') {
    const pos = gridToWorld(hoverGrid.gx, hoverGrid.gy);
    ctx.strokeStyle =
      battle.selectedCard.kind === 'flare'
        ? '#fb923c'
        : battle.selectedCard.kind === 'spell'
          ? '#c084fc'
          : battle.selectedCard.kind === 'hero'
            ? '#facc15'
            : '#4ade80';
    ctx.lineWidth = battle.selectedCard.kind === 'flare' ? 2.5 : 2;
    ctx.beginPath();
    ctx.ellipse(
      pos.x,
      pos.y,
      battle.selectedCard.kind === 'flare' ? 26 : 14,
      battle.selectedCard.kind === 'flare' ? 13 : 7,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  // Tactical Lightning target reticle in Night Raid
  if (
    hoverGrid &&
    battle.isNightRaid &&
    battle.nightRaidConfig?.selectedTacticalSkill === 'lightning' &&
    battle.phase !== 'ended'
  ) {
    const pos = gridToWorld(hoverGrid.gx, hoverGrid.gy);
    const rx = 3.4 * (TILE_W / 2);
    const ry = 3.4 * (TILE_H / 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pos.x - 14, pos.y);
    ctx.lineTo(pos.x + 14, pos.y);
    ctx.moveTo(pos.x, pos.y - 10);
    ctx.lineTo(pos.x, pos.y + 10);
    ctx.stroke();
  }

  ctx.restore();

  // Full-screen Dual Hero Synergy ("王权风暴") VFX Sequence & Time-Dilation Overlay
  const hasActiveScreenParticles = Boolean(
    pools.screenParticles && pools.screenParticles.some((sp) => sp.active)
  );
  const vfxRem = battle.synergyVfxTimer ?? 0;
  const tdRem = battle.timeDilationTimer ?? 0;
  if (vfxRem > 0 || tdRem > 0 || hasActiveScreenParticles) {
    const totalVfx = Math.max(0.01, battle.synergyVfxTotalSec ?? 2.4);
    const vfxProg = vfxRem > 0 ? Math.max(0, Math.min(1, 1 - vfxRem / totalVfx)) : 1;
    const totalTd = Math.max(0.01, battle.timeDilationTotalSec ?? 1.05);
    const tdRatio = tdRem > 0 ? Math.max(0, Math.min(1, tdRem / totalTd)) : 0;

    ctx.save();

    // 1. Time-dilation royal indigo-gold edge vignette (keeps center clear)
    const vignetteStrength = Math.max(
      tdRatio * 0.72,
      vfxRem > 0 ? Math.sin(Math.min(1, vfxProg * 1.1) * Math.PI) * 0.45 : 0
    );
    if (vignetteStrength > 0.02) {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const rInner = Math.min(width, height) * 0.28;
      const rOuter = Math.hypot(cx, cy);
      const vig = ctx.createRadialGradient(cx, cy, rInner, cx, cy, Math.max(rInner + 1, rOuter));
      vig.addColorStop(0, 'rgba(20, 10, 42, 0)');
      vig.addColorStop(0.58, `rgba(49, 16, 86, ${(0.28 * vignetteStrength).toFixed(3)})`);
      vig.addColorStop(0.86, `rgba(24, 10, 52, ${(0.64 * vignetteStrength).toFixed(3)})`);
      vig.addColorStop(1, `rgba(250, 204, 21, ${(0.18 * tdRatio).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Initial crisp impact flash
    if (vfxRem > 0 && vfxProg < 0.14) {
      const flashAlpha = (1 - vfxProg / 0.14) * 0.38;
      const flashGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        10,
        width * 0.5,
        height * 0.5,
        Math.hypot(width, height) * 0.55
      );
      flashGrad.addColorStop(0, `rgba(254, 249, 195, ${flashAlpha.toFixed(3)})`);
      flashGrad.addColorStop(0.6, `rgba(250, 204, 21, ${(flashAlpha * 0.55).toFixed(3)})`);
      flashGrad.addColorStop(1, `rgba(192, 132, 252, ${(flashAlpha * 0.25).toFixed(3)})`);
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // 3. Radial speed-lines framing the viewport during time-dilation
    if (tdRem > 0 || (vfxRem > 0 && vfxProg < 0.48)) {
      const lineStrength = tdRem > 0 ? Math.min(1, tdRatio * 1.35) : Math.max(0, 1 - vfxProg / 0.48);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(cx, cy);
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2 + vfxProg * 0.35;
        const innerFrac = 0.56 + ((i % 4) * 0.06) + Math.sin(vfxProg * 18 + i) * 0.03;
        const r0 = maxR * innerFrac;
        const r1 = maxR * 1.03;
        ctx.globalAlpha = (0.28 + (i % 3) * 0.12) * lineStrength;
        ctx.strokeStyle = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#e879f9' : '#ffffff';
        ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Pooled screen-space particles (streaks, prism shards, embers, sparks)
    if (pools.screenParticles) {
      for (const sp of pools.screenParticles) {
        if (!sp.active) continue;
        const spProg = sp.maxLife > 0 ? Math.min(1, sp.life / sp.maxLife) : 1;
        const fade = spProg < 0.14 ? spProg / 0.14 : Math.max(0, 1 - (spProg - 0.14) / 0.86);
        const alpha = sp.alpha * fade;
        if (alpha <= 0.01) continue;

        const px = sp.nx * width;
        const py = sp.ny * height;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(px, py);

        if (sp.kind === 'streak') {
          ctx.rotate(sp.angle);
          const len = sp.length ?? 46;
          ctx.lineCap = 'round';
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = sp.size * 1.8;
          ctx.beginPath();
          ctx.moveTo(-len * 0.65, 0);
          ctx.lineTo(len * 0.35, 0);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1, sp.size * 0.65);
          ctx.beginPath();
          ctx.moveTo(-len * 0.45, 0);
          ctx.lineTo(len * 0.35, 0);
          ctx.stroke();
        } else if (sp.kind === 'shard') {
          ctx.rotate(sp.angle);
          const r = sp.size;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r * 0.55, 0);
          ctx.lineTo(0, r);
          ctx.lineTo(-r * 0.55, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (sp.kind === 'spark') {
          ctx.rotate(sp.angle);
          const r = sp.size;
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-r, 0);
          ctx.lineTo(r, 0);
          ctx.moveTo(0, -r);
          ctx.lineTo(0, r);
          ctx.stroke();
        } else {
          // ember
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(0, 0, sp.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, sp.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 5. Upper-third non-blocking royal crest ribbon & skill callout
    if (vfxRem > 0 && vfxProg > 0.03 && vfxProg < 0.65) {
      const localP = (vfxProg - 0.03) / 0.62;
      const bannerAlpha =
        localP < 0.18
          ? localP / 0.18
          : localP > 0.72
            ? Math.max(0, (1 - localP) / 0.28)
            : 1;
      const yBanner = Math.round(height * 0.19);
      const ribbonGrad = ctx.createLinearGradient(0, yBanner, width, yBanner);
      ribbonGrad.addColorStop(0, 'rgba(88, 28, 135, 0)');
      ribbonGrad.addColorStop(0.25, `rgba(88, 28, 135, ${(0.58 * bannerAlpha).toFixed(3)})`);
      ribbonGrad.addColorStop(0.5, `rgba(180, 83, 9, ${(0.68 * bannerAlpha).toFixed(3)})`);
      ribbonGrad.addColorStop(0.75, `rgba(88, 28, 135, ${(0.58 * bannerAlpha).toFixed(3)})`);
      ribbonGrad.addColorStop(1, 'rgba(88, 28, 135, 0)');

      ctx.save();
      ctx.fillStyle = ribbonGrad;
      ctx.fillRect(0, yBanner - 20, width, 40);

      ctx.globalAlpha = bannerAlpha;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(width * 0.18, yBanner - 20);
      ctx.lineTo(width * 0.82, yBanner - 20);
      ctx.moveTo(width * 0.18, yBanner + 20);
      ctx.lineTo(width * 0.82, yBanner + 20);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1e0b36';
      ctx.lineWidth = 5;
      ctx.strokeText('⚔️ 王权风暴 · 审判誓约', width * 0.5, yBanner);
      ctx.fillStyle = '#fef08a';
      ctx.fillText('⚔️ 王权风暴 · 审判誓约', width * 0.5, yBanner);
      ctx.restore();
    }

    ctx.restore();
  }

  // Screen-space floating damage numbers & loot texts
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of pools.texts) {
    if (!t.active) continue;
    if (
      options?.hideDamageTexts &&
      (t.kind === 'damage_building' || t.kind === 'damage_troop')
    ) {
      continue;
    }
    const wp = gridToWorld(t.x, t.y);
    const sp = worldToScreen(
      wp.x + t.jitterX,
      wp.y - t.anchorPx - t.risePx,
      width,
      height,
      camera
    );
    const progress = t.maxLife > 0 ? t.life / t.maxLife : 1;
    const alpha = progress < 0.65 ? 1 : Math.max(0, (1 - progress) / 0.35);
    const popScale =
      progress < 0.16 ? 1 + (1 - progress / 0.16) * 0.28 : 1;
    const finalScale = t.scale * popScale * Math.max(0.85, Math.min(1.2, camera.zoom));

    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.scale(finalScale, finalScale);
    ctx.globalAlpha = alpha;
    ctx.font =
      t.kind === 'loot'
        ? '800 14px "Plus Jakarta Sans", sans-serif'
        : '900 17px "Plus Jakarta Sans", sans-serif';
    ctx.lineJoin = 'round';
    if (t.kind === 'damage_building' || t.kind === 'damage_troop') {
      ctx.shadowColor = 'rgba(250, 204, 21, 0.55)';
      ctx.shadowBlur = 8;
    }
    ctx.strokeStyle = '#140c06';
    ctx.lineWidth = t.kind === 'loot' ? 3.5 : 4.5;
    ctx.strokeText(t.text, 0, 0);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
