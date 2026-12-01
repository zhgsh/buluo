import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Compass,
  Crown,
  Heart,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  applyDifficultyMultiplierToNode,
  EXPEDITION_BLESSING_CATALOG,
  getExpeditionDifficultyMultiplier,
  getExpeditionDifficultyScaling,
  getExpeditionNodeDifficultyStats,
} from '../game/expeditionLogic';
import { SPELL_CATALOG, SPELL_ORDER, TROOP_CATALOG, TROOP_ORDER } from '../game/catalog';
import { TroopSpriteThumb } from './TroopSpriteThumb';
import type {
  ExpeditionBlessingId,
  ExpeditionFloorNode,
  ExpeditionNodeType,
  ExpeditionState,
  VillageState,
} from '../game/types';

interface ExpeditionModalProps {
  village: VillageState;
  onClose: () => void;
  onStartRun: () => void;
  onAbandonRun: () => void;
  onSelectNodeBattle: (node: ExpeditionFloorNode) => void;
  onRestAtCamp: (nodeId: string, action: 'heal' | 'recruit' | 'pass') => void;
  onCommuneAtAltar: (nodeId: string) => void;
  onChooseBlessing: (blessingId: ExpeditionBlessingId) => void;
  onSkipBlessing: () => void;
  onOpenEquipmentModal: () => void;
}

const PREVIEW_LAYERS: Array<{
  floor: number;
  label: string;
  difficultyLabel: string;
  difficultyPercent: number;
  multiplierText: string;
  nodes: Array<{ icon: string; name: string; reward: string }>;
}> = [
  {
    floor: 1,
    label: '第 1 层',
    difficultyLabel: '轻哨 · 2防',
    difficultyPercent: 18,
    multiplierText: '1.00×',
    nodes: [{ icon: '⚔️', name: '边境轻哨', reward: '+12星尘 · 非对称阵' }],
  },
  {
    floor: 2,
    label: '第 2 层',
    difficultyLabel: '前哨 · 4防',
    difficultyPercent: 34,
    multiplierText: '1.22×',
    nodes: [{ icon: '⚔️', name: '双翼前哨', reward: '+15星尘 · 迫击炮' }],
  },
  {
    floor: 3,
    label: '第 3 层',
    difficultyLabel: '坚阵 · 6防',
    difficultyPercent: 52,
    multiplierText: '1.44×',
    nodes: [{ icon: '⚔️', name: '十字防线', reward: '+18星尘 · 防空火箭' }],
  },
  {
    floor: 4,
    label: '第 4 层',
    difficultyLabel: '精英守卫 · 8防',
    difficultyPercent: 70,
    multiplierText: '1.74×',
    nodes: [{ icon: '🛡️', name: '精英守卫·铁壁', reward: '+25星尘 · 塔防强化' }],
  },
  {
    floor: 5,
    label: '第 5 层',
    difficultyLabel: '高阶精英 · 10防',
    difficultyPercent: 86,
    multiplierText: '2.04×',
    nodes: [{ icon: '🛡️', name: '精英守卫·双核', reward: '+25星尘 · 塔速强化' }],
  },
  {
    floor: 6,
    label: '第 6 层',
    difficultyLabel: '魔王要塞 · 13防',
    difficultyPercent: 100,
    multiplierText: '2.34×',
    nodes: [{ icon: '👑', name: '地牢首领·魔王', reward: '+45星尘 · +3碎片' }],
  },
];

export type ExpeditionTopologyCategory = '战斗' | '精英守卫' | '地牢首领' | '补给' | '祭坛';
export type ExpeditionTopologyStatus = '已探索' | '待挑战' | '未解锁';

export function getExpeditionNodeCategoryLabel(
  type: ExpeditionNodeType
): ExpeditionTopologyCategory {
  if (type === 'camp') return '补给';
  if (type === 'altar') return '祭坛';
  if (type === 'elite') return '精英守卫';
  if (type === 'boss') return '地牢首领';
  return '战斗';
}

export function getExpeditionNodeStatusLabel(
  node: ExpeditionFloorNode
): ExpeditionTopologyStatus {
  if (node.cleared) return '已探索';
  if (node.available) return '待挑战';
  return '未解锁';
}

export interface TopologyCanvasNode {
  id: string;
  floor: number;
  branchIndex: number;
  type: ExpeditionNodeType;
  category: ExpeditionTopologyCategory;
  status: ExpeditionTopologyStatus;
  annotation: string;
  x: number;
  y: number;
  radius: number;
  isFocused: boolean;
  isJustCleared: boolean;
}

export interface TopologyCanvasEdge {
  fromId: string;
  toId: string;
  x1: number;
  y1: number;
  cx1: number;
  cy1: number;
  cx2: number;
  cy2: number;
  x2: number;
  y2: number;
  state: 'focused' | 'highlighted' | 'traversed' | 'future' | 'locked';
}

export const TOPOLOGY_CANVAS_WIDTH = 760;
export const TOPOLOGY_CANVAS_HEIGHT = 216;

export function buildExpeditionTopologyLayout(
  exp: ExpeditionState,
  width = TOPOLOGY_CANVAS_WIDTH,
  height = TOPOLOGY_CANVAS_HEIGHT,
  focusedNextNodeId?: string | null
): {
  nodes: TopologyCanvasNode[];
  edges: TopologyCanvasEdge[];
  floorCentersX: number[];
} {
  const floors = exp.floorOrder ?? [];
  const floorCount = Math.max(1, floors.length);
  const padX = 68;
  const topPad = 34;
  const bottomPad = 24;
  const usableW = Math.max(120, width - padX * 2);
  const usableH = Math.max(80, height - topPad - bottomPad);

  const floorCentersX: number[] = [];
  const nodeMap = new Map<string, TopologyCanvasNode>();
  const nodes: TopologyCanvasNode[] = [];

  for (let f = 0; f < floors.length; f++) {
    const cx =
      floorCount === 1 ? width / 2 : padX + (f / (floorCount - 1)) * usableW;
    floorCentersX.push(cx);
    const ids = floors[f] ?? [];
    for (let b = 0; b < ids.length; b++) {
      const n = exp.nodes?.[ids[b]];
      if (!n) continue;
      const cy =
        ids.length === 1
          ? topPad + usableH / 2
          : topPad + ((b + 0.5) / ids.length) * usableH;
      const category = getExpeditionNodeCategoryLabel(n.type);
      const status = getExpeditionNodeStatusLabel(n);
      const topoNode: TopologyCanvasNode = {
        id: n.id,
        floor: n.floor,
        branchIndex: n.branchIndex,
        type: n.type,
        category,
        status,
        annotation: `${status}·${category}`,
        x: cx,
        y: cy,
        radius: n.type === 'boss' ? 16 : 14,
        isFocused: status === '待挑战' && focusedNextNodeId === n.id,
        isJustCleared: Boolean(n.cleared && exp.currentNodeId === n.id),
      };
      nodeMap.set(n.id, topoNode);
      nodes.push(topoNode);
    }
  }

  const edges: TopologyCanvasEdge[] = [];
  for (const ids of floors) {
    for (const id of ids) {
      const raw = exp.nodes?.[id];
      const from = nodeMap.get(id);
      if (!raw || !from) continue;
      for (const nextId of raw.connectedNextNodeIds ?? []) {
        const nextRaw = exp.nodes?.[nextId];
        const to = nodeMap.get(nextId);
        if (!nextRaw || !to) continue;
        const isHighlighted = Boolean(
          raw.cleared && nextRaw.available && !nextRaw.cleared
        );
        const state: TopologyCanvasEdge['state'] =
          isHighlighted && focusedNextNodeId === nextId
            ? 'focused'
            : isHighlighted
              ? 'highlighted'
              : raw.cleared && nextRaw.cleared
                ? 'traversed'
                : raw.available && !raw.cleared
                  ? 'future'
                  : 'locked';
        const x1 = from.x + from.radius + 2;
        const y1 = from.y;
        const x2 = to.x - to.radius - 2;
        const y2 = to.y;
        const mx = (x1 + x2) / 2;
        edges.push({
          fromId: id,
          toId: nextId,
          x1,
          y1,
          cx1: mx,
          cy1: y1,
          cx2: mx,
          cy2: y2,
          x2,
          y2,
          state,
        });
      }
    }
  }

  return { nodes, edges, floorCentersX };
}

export function drawExpeditionTopologyCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  exp: ExpeditionState,
  focusedNextNodeId?: string | null
): { nodes: TopologyCanvasNode[]; edges: TopologyCanvasEdge[] } {
  const { nodes, edges, floorCentersX } = buildExpeditionTopologyLayout(
    exp,
    width,
    height,
    focusedNextNodeId
  );

  ctx.clearRect(0, 0, width, height);

  // Obsidian tactical blueprint background
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(0, 0, width, height);

  // Subtle floor column bands & escalating floor labels
  const colW = floorCentersX.length > 1 ? floorCentersX[1] - floorCentersX[0] : width;
  floorCentersX.forEach((cx, fIdx) => {
    if (fIdx % 2 === 1) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.035)';
      ctx.fillRect(cx - colW / 2, 0, colW, height);
    }
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle =
      fIdx === exp.currentFloor ? '#34d399' : 'rgba(203, 213, 225, 0.72)';
    ctx.fillText(fIdx === 5 ? '第6层·魔王要塞' : `第${fIdx + 1}层`, cx, 14);
  });

  // Draw hierarchical Bezier edges
  for (const edge of edges) {
    ctx.save();
    ctx.lineCap = 'round';

    if (edge.state === 'focused' || edge.state === 'highlighted') {
      ctx.beginPath();
      ctx.moveTo(edge.x1, edge.y1);
      ctx.bezierCurveTo(edge.cx1, edge.cy1, edge.cx2, edge.cy2, edge.x2, edge.y2);
      ctx.strokeStyle =
        edge.state === 'focused'
          ? 'rgba(52, 211, 153, 0.34)'
          : 'rgba(251, 191, 36, 0.25)';
      ctx.lineWidth = edge.state === 'focused' ? 8 : 6;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(edge.x1, edge.y1);
    ctx.bezierCurveTo(edge.cx1, edge.cy1, edge.cx2, edge.cy2, edge.x2, edge.y2);
    if (edge.state === 'focused') {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.setLineDash([]);
    } else if (edge.state === 'highlighted') {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([]);
    } else if (edge.state === 'traversed') {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([]);
    } else if (edge.state === 'future') {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
    } else {
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
    }
    ctx.stroke();

    // Directional arrowhead for highlighted/focused paths
    if (edge.state === 'focused' || edge.state === 'highlighted') {
      ctx.fillStyle = edge.state === 'focused' ? '#34d399' : '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(edge.x2 + 2, edge.y2);
      ctx.lineTo(edge.x2 - 6, edge.y2 - 4);
      ctx.lineTo(edge.x2 - 6, edge.y2 + 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw topology nodes & explicit type/status annotations
  for (const node of nodes) {
    ctx.save();

    const categoryColor =
      node.category === '补给'
        ? '#10b981'
        : node.category === '祭坛'
          ? '#a855f7'
          : node.category === '地牢首领'
            ? '#f43f5e'
            : node.category === '精英守卫'
              ? '#38bdf8'
              : '#f59e0b';

    // Outer highlight ring for 待挑战 nodes
    if (node.status === '待挑战') {
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius + 5, 0, Math.PI * 2);
      ctx.fillStyle = node.isFocused
        ? 'rgba(52, 211, 153, 0.22)'
        : node.category === '地牢首领'
          ? 'rgba(244, 63, 94, 0.24)'
          : node.category === '精英守卫'
            ? 'rgba(56, 189, 248, 0.22)'
            : 'rgba(251, 191, 36, 0.2)';
      ctx.fill();
    }

    // Node circle body
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    if (node.status === '已探索') {
      ctx.fillStyle = '#0d2b22';
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = node.isJustCleared ? 2.8 : 2;
    } else if (node.status === '待挑战') {
      ctx.fillStyle =
        node.category === '补给'
          ? '#064e3b'
          : node.category === '祭坛'
            ? '#3b0764'
            : node.category === '地牢首领'
              ? '#4c0519'
              : node.category === '精英守卫'
                ? '#0c2a42'
                : '#3f2008';
      ctx.strokeStyle = node.isFocused
        ? '#34d399'
        : node.category === '地牢首领'
          ? '#fb7185'
          : node.category === '精英守卫'
            ? '#38bdf8'
            : '#fbbf24';
      ctx.lineWidth = node.isFocused ? 3 : 2.2;
    } else {
      ctx.fillStyle = '#161b25';
      ctx.strokeStyle =
        node.category === '地牢首领'
          ? 'rgba(244, 63, 94, 0.45)'
          : node.category === '精英守卫'
            ? 'rgba(56, 189, 248, 0.45)'
            : 'rgba(100, 116, 139, 0.5)';
      ctx.lineWidth = 1.5;
    }
    ctx.fill();
    ctx.stroke();

    // Glyph inside node
    const glyph =
      node.type === 'boss'
        ? '👑'
        : node.type === 'elite'
          ? '🛡️'
          : node.category === '补给'
            ? '⛺'
            : node.category === '祭坛'
              ? '🔮'
              : '⚔️';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = node.status === '未解锁' ? 0.52 : 1;
    ctx.fillText(glyph, node.x, node.y + 0.5);
    ctx.globalAlpha = 1;

    // Explored checkmark badge
    if (node.status === '已探索') {
      ctx.beginPath();
      ctx.arc(node.x + node.radius - 2, node.y - node.radius + 2, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#10b981';
      ctx.fill();
      ctx.font = 'bold 8px sans-serif';
      ctx.fillStyle = '#052e16';
      ctx.fillText('✓', node.x + node.radius - 2, node.y - node.radius + 2.5);
    }

    // Explicit Canvas annotation below node: [已探索/待挑战/未解锁] · [战斗/补给/祭坛]
    const labelText = node.annotation;
    ctx.font = node.status === '待挑战' ? 'bold 10px sans-serif' : '10px sans-serif';
    const textW = Math.max(54, ctx.measureText(labelText).width + 10);
    const pillX = node.x - textW / 2;
    const pillY = node.y + node.radius + 5;
    const pillH = 15;

    ctx.fillStyle =
      node.status === '已探索'
        ? 'rgba(6, 78, 59, 0.85)'
        : node.status === '待挑战'
          ? node.isFocused
            ? 'rgba(52, 211, 153, 0.94)'
            : 'rgba(251, 191, 36, 0.92)'
          : 'rgba(22, 27, 37, 0.9)';
    ctx.fillRect(pillX, pillY, textW, pillH);

    ctx.strokeStyle =
      node.status === '已探索'
        ? '#10b981'
        : node.status === '待挑战'
          ? categoryColor
          : 'rgba(71, 85, 105, 0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pillX, pillY, textW, pillH);

    ctx.fillStyle =
      node.status === '待挑战'
        ? '#0f172a'
        : node.status === '已探索'
          ? '#a7f3d0'
          : 'rgba(148, 163, 184, 0.72)';
    ctx.fillText(labelText, node.x, pillY + pillH / 2 + 0.5);

    ctx.restore();
  }

  return { nodes, edges };
}

export const ExpeditionModal: React.FC<ExpeditionModalProps> = ({
  village,
  onClose,
  onStartRun,
  onAbandonRun,
  onSelectNodeBattle,
  onRestAtCamp,
  onCommuneAtAltar,
  onChooseBlessing,
  onSkipBlessing,
  onOpenEquipmentModal,
}) => {
  const exp = village.expeditionState;
  const [selectedCampNodeId, setSelectedCampNodeId] = useState<string | null>(null);
  const [focusedNextNodeId, setFocusedNextNodeId] = useState<string | null>(null);
  const mapScrollRef = useRef<HTMLDivElement | null>(null);
  const topologyCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const dust = village.expeditionDust ?? 0;
  const equipmentShards = village.heroEquipmentShards ?? 0;
  const isCompleted = Boolean(exp?.completed);
  const isFailed = Boolean(exp?.failed);
  const hasActiveRun = Boolean(exp && !isCompleted && !isFailed);

  const kingHp = exp?.heroKingHpPercent ?? 100;
  const queenHp = exp?.heroQueenHpPercent ?? 100;
  const rations = exp?.rations ?? 0;

  const totalTroops = exp
    ? Object.values(exp.expeditionArmy).reduce((a, b) => a + b, 0)
    : 0;
  const totalSpells = exp
    ? Object.values(exp.expeditionSpells ?? {}).reduce((a, b) => a + b, 0)
    : 0;

  const availableNextNodes = useMemo(() => {
    if (!exp || exp.completed || exp.failed) return [] as ExpeditionFloorNode[];
    const list: ExpeditionFloorNode[] = [];
    for (const floorIds of exp.floorOrder ?? []) {
      for (const nid of floorIds) {
        const n = exp.nodes?.[nid];
        if (n && n.available && !n.cleared) {
          list.push(n);
        }
      }
    }
    return list;
  }, [exp]);

  const availableNextNodeIdsKey = useMemo(
    () => availableNextNodes.map((n) => n.id).join(','),
    [availableNextNodes]
  );

  // Auto-update focused next challengeable node whenever progress/unlocked nodes change
  useEffect(() => {
    if (availableNextNodes.length === 0) {
      setFocusedNextNodeId(null);
      setSelectedCampNodeId(null);
      return;
    }
    setFocusedNextNodeId((prev) =>
      prev && availableNextNodes.some((n) => n.id === prev)
        ? prev
        : availableNextNodes[0].id
    );
    setSelectedCampNodeId((prev) =>
      prev && availableNextNodes.some((n) => n.id === prev && n.type === 'camp')
        ? prev
        : null
    );
  }, [availableNextNodeIdsKey, exp?.currentNodeId, exp?.totalFloorsCleared]);

  const focusedNextNode = useMemo(
    () =>
      availableNextNodes.find((n) => n.id === focusedNextNodeId) ??
      availableNextNodes[0] ??
      null,
    [availableNextNodes, focusedNextNodeId]
  );

  // Compute SVG connector coordinates for active 6-column dungeon map
  const mapColWidth = 112;
  const mapColGap = 28;
  const mapRowHeight = 98;
  const mapRowGap = 12;
  const mapCanvasHeight = 318;
  const mapCanvasWidth =
    (exp?.floorOrder?.length ?? 6) * mapColWidth +
    Math.max(0, (exp?.floorOrder?.length ?? 6) - 1) * mapColGap;

  // Auto-scroll horizontal dungeon map to reveal the next challengeable floor & path
  useEffect(() => {
    const scroller = mapScrollRef.current;
    if (!scroller || !hasActiveRun) return;
    const targetFloor = focusedNextNode?.floor ?? exp?.currentFloor ?? 0;
    const targetX = targetFloor * (mapColWidth + mapColGap) + mapColWidth / 2;
    const clientW = scroller.clientWidth || 0;
    if (clientW > 0 && typeof scroller.scrollTo === 'function') {
      const nextScrollLeft = Math.max(0, targetX - clientW * 0.55);
      scroller.scrollTo({ left: nextScrollLeft, behavior: 'smooth' });
    }
  }, [
    hasActiveRun,
    focusedNextNode?.floor,
    exp?.currentFloor,
    exp?.currentNodeId,
    exp?.totalFloorsCleared,
  ]);

  // Draw hierarchical expedition topology onto the dedicated HTML5 Canvas layer
  useEffect(() => {
    const canvas = topologyCanvasRef.current;
    if (!canvas || !exp || !hasActiveRun) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const targetW = Math.round(TOPOLOGY_CANVAS_WIDTH * dpr);
    const targetH = Math.round(TOPOLOGY_CANVAS_HEIGHT * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    drawExpeditionTopologyCanvas(
      ctx,
      TOPOLOGY_CANVAS_WIDTH,
      TOPOLOGY_CANVAS_HEIGHT,
      exp,
      focusedNextNode?.id ?? null
    );
    ctx.restore();
  }, [exp, hasActiveRun, focusedNextNode?.id]);

  const handleTopologyCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = topologyCanvasRef.current;
    if (!canvas || !exp) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const lx = ((e.clientX - rect.left) / rect.width) * TOPOLOGY_CANVAS_WIDTH;
    const ly = ((e.clientY - rect.top) / rect.height) * TOPOLOGY_CANVAS_HEIGHT;

    const { nodes } = buildExpeditionTopologyLayout(
      exp,
      TOPOLOGY_CANVAS_WIDTH,
      TOPOLOGY_CANVAS_HEIGHT,
      focusedNextNode?.id ?? null
    );
    const hit = nodes.find(
      (n) => n.status === '待挑战' && Math.hypot(n.x - lx, n.y - ly) <= n.radius + 12
    );
    if (hit) {
      setFocusedNextNodeId(hit.id);
    }
  };

  const currentDifficultyMultiplier = useMemo(
    () =>
      exp?.difficultyMultiplier ??
      getExpeditionDifficultyMultiplier(exp?.totalFloorsCleared ?? 0),
    [exp?.difficultyMultiplier, exp?.totalFloorsCleared]
  );

  const difficultyScaling = useMemo(
    () => getExpeditionDifficultyScaling(currentDifficultyMultiplier),
    [currentDifficultyMultiplier]
  );

  const handleTriggerNodeAction = (node: ExpeditionFloorNode) => {
    if (!node.available || node.cleared) return;
    if (node.type === 'camp') {
      setSelectedCampNodeId(node.id);
    } else if (node.type === 'altar') {
      onCommuneAtAltar(node.id);
    } else {
      const resolvedMult = Math.max(
        node.difficultyMultiplier ?? 1,
        currentDifficultyMultiplier
      );
      onSelectNodeBattle(applyDifficultyMultiplierToNode(node, resolvedMult));
    }
  };

  const getNodeCenter = (floorIdx: number, branchIdx: number, floorLen: number) => {
    const x = floorIdx * (mapColWidth + mapColGap) + mapColWidth / 2;
    const totalStackH = floorLen * mapRowHeight + Math.max(0, floorLen - 1) * mapRowGap;
    const startY = (mapCanvasHeight - totalStackH) / 2;
    const y = startY + branchIdx * (mapRowHeight + mapRowGap) + mapRowHeight / 2;
    return { x, y };
  };

  const effectiveFocusedNextNode = useMemo(() => {
    if (!focusedNextNode) return null;
    const resolvedMult = Math.max(
      focusedNextNode.difficultyMultiplier ?? 1,
      currentDifficultyMultiplier
    );
    return applyDifficultyMultiplierToNode(focusedNextNode, resolvedMult);
  }, [focusedNextNode, currentDifficultyMultiplier]);

  const focusedNextDifficulty = useMemo(
    () =>
      effectiveFocusedNextNode
        ? getExpeditionNodeDifficultyStats(effectiveFocusedNextNode)
        : null,
    [effectiveFocusedNextNode]
  );

  return (
    <div
      data-testid="expedition-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-[#0e1117] border border-slate-700/80 shadow-[0_20px_60px_rgba(0,0,0,0.85)] text-slate-100 overflow-hidden">
        {/* Header Bar: Clean single-row tactical header without pill clutter */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-[#141922] border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#1d2432] border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-50 tracking-tight truncate">
                肉鸽地牢远征 · 幽冥古墟
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
                <span>战损跨层继承</span>
                <span aria-hidden="true">·</span>
                <span>建筑难度逐层递增</span>
                <span aria-hidden="true">·</span>
                <span>胜利直通下一关</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              data-testid="expedition-equipment-shards-badge"
              className="flex items-center gap-1.5 text-xs font-bold text-rose-300 tabular-nums whitespace-nowrap"
            >
              <Crown className="w-4 h-4 text-rose-400 shrink-0" />
              <span>神装碎片 {equipmentShards}</span>
            </div>

            <div
              data-testid="expedition-dust-badge"
              className="flex items-center gap-1.5 text-xs font-bold text-amber-300 tabular-nums whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>星尘 {dust}</span>
            </div>

            <button
              type="button"
              data-testid="open-hero-equipment-btn"
              onClick={onOpenEquipmentModal}
              className="px-3.5 py-2 rounded-lg bg-[#1f2633] hover:bg-[#283142] border border-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>英雄神装</span>
            </button>

            <button
              type="button"
              aria-label="关闭地牢远征界面"
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-[#1a202c] hover:bg-[#252d3d] border border-slate-700 text-slate-300 flex items-center justify-center cursor-pointer transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {isCompleted && exp ? (
            /* Expedition Victory Summary Screen */
            <div
              data-testid="expedition-victory-screen"
              className="flex flex-col items-center justify-center py-8 px-4 text-center space-y-6"
            >
              <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-300">
                <Trophy className="w-8 h-8" />
              </div>

              <div className="space-y-1.5 max-w-md">
                <h3 className="text-2xl font-bold text-amber-300">地牢远征凯旋通关</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  远征军已击破第 6 层地牢首领要塞，所有遗迹星尘与特殊神装碎片已安全入库。
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 w-full max-w-xl rounded-xl bg-[#151a24] border border-slate-800 py-4 tabular-nums">
                <div>
                  <div className="text-xs text-slate-400">通关层数</div>
                  <div className="text-xl font-bold text-emerald-400 mt-1">
                    {exp.totalFloorsCleared} / 6
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">本轮星尘</div>
                  <div className="text-xl font-bold text-amber-300 mt-1">
                    +{exp.totalDustEarned}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">特殊神装碎片</div>
                  <div className="text-xl font-bold text-rose-300 mt-1">
                    +{exp.totalEquipmentShardsEarned ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">残存兵力</div>
                  <div className="text-xl font-bold text-sky-300 mt-1">
                    {totalTroops}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenEquipmentModal}
                  className="px-5 py-2.5 rounded-lg bg-[#1f2633] hover:bg-[#2a3344] border border-slate-700 text-slate-100 font-semibold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span>锻造英雄神装</span>
                </button>
                <button
                  type="button"
                  data-testid="restart-expedition-btn"
                  onClick={onStartRun}
                  className="px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>开启新一轮远征</span>
                </button>
              </div>
            </div>
          ) : isFailed && exp ? (
            /* Expedition Defeat Summary Screen */
            <div
              data-testid="expedition-defeat-screen"
              className="flex flex-col items-center justify-center py-8 px-4 text-center space-y-6"
            >
              <div className="w-16 h-16 rounded-2xl bg-red-500/15 border border-red-400/50 flex items-center justify-center text-red-400">
                <Skull className="w-8 h-8" />
              </div>

              <div className="space-y-1.5 max-w-md">
                <h3 className="text-2xl font-bold text-red-300">远征军全军覆没</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  部队与双英雄均已退场，已获得的遗迹星尘已完整保留，可用于锻造或强化神装。
                </p>
              </div>

              <div className="grid grid-cols-3 divide-x divide-slate-800 w-full max-w-lg rounded-xl bg-[#151a24] border border-slate-800 py-4 tabular-nums">
                <div>
                  <div className="text-xs text-slate-400">推进深度</div>
                  <div className="text-xl font-bold text-slate-100 mt-1">
                    {exp.totalFloorsCleared} / 6
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">保留星尘</div>
                  <div className="text-xl font-bold text-amber-300 mt-1">
                    +{exp.totalDustEarned}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">大本强度</div>
                  <div className="text-xl font-bold text-slate-300 mt-1">
                    TH{village.townHallLevel}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenEquipmentModal}
                  className="px-5 py-2.5 rounded-lg bg-[#1f2633] hover:bg-[#2a3344] border border-slate-700 text-slate-100 font-semibold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span>强化神装后再战</span>
                </button>
                <button
                  type="button"
                  data-testid="retry-expedition-run-btn"
                  onClick={onStartRun}
                  className="px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>重整旗鼓开启新远征</span>
                </button>
              </div>
            </div>
          ) : !hasActiveRun ? (
            /* Start New Expedition Run View */
            <div className="flex flex-col items-center py-4 px-2 space-y-6">
              <div className="text-center max-w-xl space-y-2">
                <h3 className="text-xl font-bold text-slate-50">
                  踏入幽冥古墟 · 六层递进远征
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  从轻哨前线到重装魔王要塞，每一层敌方防御建筑数量、防御塔种与建筑等级依次递增。
                  阵亡士兵不自动补充，生还部队与英雄血量跨层继承。
                </p>
              </div>

              {/* Clean 3-column rule summary without nested box-in-box clutter */}
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 w-full max-w-3xl rounded-xl bg-[#141923] border border-slate-800">
                <div className="p-3.5 flex items-start gap-2.5">
                  <Heart className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-100">生还兵力继承</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      控损推进，未出战与存活士兵留存下层
                    </div>
                  </div>
                </div>
                <div className="p-3.5 flex items-start gap-2.5">
                  <Swords className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-100">建筑难度递增</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      迫击炮、防空、法师塔与电塔逐层解锁强化
                    </div>
                  </div>
                </div>
                <div className="p-3.5 flex items-start gap-2.5">
                  <Crown className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-100">动态难度系数</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      每通关一层提升系数，同步强化防御伤害、建筑血量与资源收益
                    </div>
                  </div>
                </div>
              </div>

              {/* Escalating 6-Floor Map Preview */}
              <div
                data-testid="expedition-preview-map"
                className="w-full p-4 rounded-xl bg-[#131822] border border-slate-800 space-y-3 overflow-x-auto"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-200 min-w-[620px]">
                  <span>6 层递进地图与建筑防线强度预览</span>
                  <span className="text-[11px] text-amber-400 tabular-nums">
                    防御递增 · 难度系数 1.00× → 2.34×
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-2.5 min-w-[620px]">
                  {PREVIEW_LAYERS.map((layer) => (
                    <div
                      key={layer.floor}
                      className="flex flex-col justify-between gap-2 p-2.5 rounded-lg bg-[#0d1118] border border-slate-800/90"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-slate-200">{layer.label}</span>
                          <span className="text-[10px] text-amber-400 tabular-nums">
                            {layer.multiplierText}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${
                              layer.floor === 6
                                ? 'bg-red-500'
                                : layer.floor >= 4
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                            }`}
                            style={{ width: `${layer.difficultyPercent}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium">
                          {layer.difficultyLabel}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 pt-1">
                        {layer.nodes.map((n, nIdx) => (
                          <div
                            key={`${layer.floor}_${nIdx}`}
                            className={`p-2 rounded-md border text-left space-y-0.5 ${
                              layer.floor === 6
                                ? 'bg-red-950/35 border-red-700/60'
                                : 'bg-[#161c28] border-slate-800'
                            }`}
                          >
                            <div className="text-xs font-bold text-slate-100 truncate">
                              {n.icon} {n.name}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {n.reward}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                data-testid="start-expedition-run-btn"
                onClick={onStartRun}
                className="px-8 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm sm:text-base shadow-lg cursor-pointer transition-colors whitespace-nowrap"
              >
                踏上远征征途
              </button>
            </div>
          ) : (
            /* Active Run State */
            <div className="space-y-4">
              {/* Vitals & Resources Unified Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-800 rounded-xl bg-[#151a24] border border-slate-800">
                {/* King Vitals */}
                <div className="p-3.5 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#1d2432] border border-slate-700 flex items-center justify-center text-base shrink-0">
                    👑
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-xs font-semibold text-slate-200 mb-1.5">
                      <span>野蛮人之王</span>
                      <span className="tabular-nums font-bold">{kingHp}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          kingHp > 50
                            ? 'bg-emerald-500'
                            : kingHp > 20
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                        }`}
                        style={{ width: `${kingHp}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Queen Vitals */}
                <div className="p-3.5 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#1d2432] border border-slate-700 flex items-center justify-center text-base shrink-0">
                    🏹
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-xs font-semibold text-slate-200 mb-1.5">
                      <span>弓箭女皇</span>
                      <span className="tabular-nums font-bold">{queenHp}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          queenHp > 50
                            ? 'bg-emerald-500'
                            : queenHp > 20
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                        }`}
                        style={{ width: `${queenHp}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Rations & Troops Summary */}
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-slate-400">当前层数</div>
                    <div className="text-sm font-bold text-slate-100 tabular-nums">
                      第 {(exp?.currentFloor ?? 0) + 1} / 6 层
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">兵力 / 法术</div>
                    <div className="text-sm font-bold text-slate-100 tabular-nums">
                      {totalTroops} 兵 · {totalSpells} 法术
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onAbandonRun}
                    className="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-800/70 text-xs font-semibold text-red-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    撤退放弃
                  </button>
                </div>
              </div>

              {/* Floor Progress & Continue Next Floor Action Strip */}
              <div
                data-testid="expedition-progress-banner"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#151a24] border border-slate-800 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-100 tabular-nums">
                    <Swords className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      探索进度：已通关 {exp?.totalFloorsCleared ?? 0} / 6 层 · 当前位于第{' '}
                      {(exp?.currentFloor ?? 0) + 1} 层
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="text-amber-300 font-bold">
                      本轮星尘 +{exp?.totalDustEarned ?? 0}
                    </span>
                  </div>
                  <div className="text-[11px] font-medium">
                    {exp && exp.totalFloorsCleared > 0 && focusedNextNode ? (
                      <span className="text-emerald-400">
                        ✓ 已完成上一节点挑战！第 {focusedNextNode.floor + 1} 层可挑战路径已高亮解锁
                      </span>
                    ) : exp?.lastBattleResult && !exp.lastBattleResult.victory ? (
                      <span className="text-amber-300">
                        上次战斗未破防，残余兵力已保留，可继续挑战当前据点
                      </span>
                    ) : focusedNextNode ? (
                      <span className="text-slate-400">
                        已就绪：点击高亮节点或右侧按钮直接进发第 {focusedNextNode.floor + 1} 层
                      </span>
                    ) : null}
                  </div>
                </div>

                {focusedNextNode && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {availableNextNodes.length > 1 && (
                      <div className="flex items-center gap-1 bg-[#0e1117] p-1 rounded-lg border border-slate-800">
                        {availableNextNodes.map((branchNode, idx) => {
                          const selected = branchNode.id === focusedNextNode.id;
                          const shortLabel =
                            branchNode.type === 'boss'
                              ? '领主'
                              : branchNode.type === 'elite'
                                ? '精英'
                                : branchNode.type === 'altar'
                                  ? '祭坛'
                                  : branchNode.type === 'camp'
                                    ? '营地'
                                    : `哨卫${idx + 1}`;
                          return (
                            <button
                              key={`branch_pick_${branchNode.id}`}
                              type="button"
                              data-testid={`branch-select-${branchNode.id}`}
                              onClick={() => setFocusedNextNodeId(branchNode.id)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                                selected
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
                              }`}
                            >
                              {shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <button
                      type="button"
                      data-testid="continue-next-floor-btn"
                      onClick={() => handleTriggerNodeAction(focusedNextNode)}
                      className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>
                        {(exp?.totalFloorsCleared ?? 0) > 0
                          ? '继续下一层'
                          : '挑战第 1 层'}
                      </span>
                      <span className="text-[11px] font-semibold opacity-85">
                        ·{' '}
                        {focusedNextNode.type === 'boss'
                          ? '地牢首领'
                          : focusedNextNode.type === 'elite'
                            ? '精英守卫'
                            : focusedNextNode.type === 'altar'
                              ? '神秘祭坛'
                              : focusedNextNode.type === 'camp'
                                ? '补给营地'
                                : '敌阵哨点'}
                      </span>
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                )}
              </div>

              {/* Difficulty Multiplier Scaling Strip */}
              <div
                data-testid="expedition-difficulty-multiplier"
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#141923] border border-amber-500/35 text-xs tabular-nums"
              >
                <div className="flex items-center gap-2 font-bold text-amber-300">
                  <Shield className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    当前难度系数 {difficultyScaling.difficultyMultiplier.toFixed(2)}×
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                  <span className="text-red-300">
                    防御塔伤害 +{difficultyScaling.bonusPercent}%
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="text-orange-300">
                    建筑生命 +{difficultyScaling.bonusPercent}%
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="text-emerald-300">
                    资源收益 +{difficultyScaling.bonusPercent}%
                  </span>
                </div>
              </div>

              {/* Focused Next Node Building Difficulty Briefing */}
              {effectiveFocusedNextNode && focusedNextDifficulty && (
                <div
                  data-testid="expedition-difficulty-briefing"
                  className="flex flex-col gap-2 px-4 py-2.5 rounded-xl bg-[#131822] border border-slate-800 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-slate-200">
                      <span className="font-bold text-amber-300">
                        目标情报：{effectiveFocusedNextNode.name}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      {focusedNextDifficulty.defenseCount > 0 ? (
                        <span className="text-slate-300 tabular-nums">
                          强度评级 {focusedNextDifficulty.tierLabel} ·{' '}
                          {effectiveFocusedNextNode.targetTH} 级大本营 ·{' '}
                          {focusedNextDifficulty.defenseCount} 座防御塔（均级 Lv.
                          {focusedNextDifficulty.avgDefenseLevel}）·{' '}
                          {focusedNextDifficulty.wallCount} 格城墙 ·{' '}
                          {focusedNextDifficulty.trapCount} 处陷阱
                        </span>
                      ) : (
                        <span className="text-slate-300">
                          {effectiveFocusedNextNode.description}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-bold tabular-nums">
                      <span className="text-emerald-300">
                        收益 {effectiveFocusedNextNode.rewardGold}金 /{' '}
                        {effectiveFocusedNextNode.rewardElixir}水 / +
                        {effectiveFocusedNextNode.rewardDust}尘
                        {(effectiveFocusedNextNode.rewardEquipmentShards ?? 0) > 0
                          ? ` / +${effectiveFocusedNextNode.rewardEquipmentShards}神装碎片`
                          : ''}
                      </span>
                      {focusedNextDifficulty.powerScore > 0 && (
                        <span className="text-amber-400">
                          防御战力 {focusedNextDifficulty.powerScore}
                        </span>
                      )}
                    </div>
                  </div>

                  {effectiveFocusedNextNode.type === 'elite' &&
                    effectiveFocusedNextNode.eliteTowerBuff && (
                      <div
                        data-testid="expedition-elite-buff"
                        className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-sky-900/50 text-[11px] font-semibold text-sky-300 tabular-nums"
                      >
                        <span>
                          🛡️ 精英守卫强化【{effectiveFocusedNextNode.eliteTowerBuff.label}】：
                        </span>
                        <span>
                          守卫塔伤害 +{effectiveFocusedNextNode.eliteTowerBuff.damageBonusPercent}%
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span>
                          守卫塔生命 +{effectiveFocusedNextNode.eliteTowerBuff.hpBonusPercent}%
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span>
                          攻速 +{effectiveFocusedNextNode.eliteTowerBuff.attackSpeedBonusPercent}%
                        </span>
                      </div>
                    )}

                  {effectiveFocusedNextNode.type === 'boss' &&
                    effectiveFocusedNextNode.bossSpec && (
                      <div
                        data-testid="expedition-boss-intel"
                        className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-rose-900/50 text-[11px] font-semibold text-rose-300"
                      >
                        <span>
                          👑 远征首领【{effectiveFocusedNextNode.bossSpec.name}】· 唯一技能「
                          {effectiveFocusedNextNode.bossSpec.skillName}」：
                          {effectiveFocusedNextNode.bossSpec.skillDescription}
                        </span>
                        {(effectiveFocusedNextNode.rewardEquipmentShards ?? 0) > 0 && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">
                              ·
                            </span>
                            <span className="text-amber-300 font-bold tabular-nums">
                              通关掉落 +{effectiveFocusedNextNode.rewardEquipmentShards} 特殊神装碎片
                            </span>
                          </>
                        )}
                      </div>
                    )}
                </div>
              )}

              {/* Active Blessings Strip */}
              {exp?.activeBlessings && exp.activeBlessings.length > 0 && (
                <div className="flex items-center gap-3 flex-wrap px-3.5 py-2 rounded-xl bg-[#131822] border border-slate-800 text-xs">
                  <span className="font-bold text-amber-300 shrink-0">
                    已激活祝福 ({exp.activeBlessings.length})：
                  </span>
                  {exp.activeBlessings.map((id, idx) => {
                    const b = EXPEDITION_BLESSING_CATALOG[id];
                    return (
                      <span
                        key={id}
                        title={b?.description ?? ''}
                        className="inline-flex items-center gap-1 text-slate-200 font-medium"
                      >
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-slate-600 mr-1">
                            ·
                          </span>
                        )}
                        <span>{b?.icon ?? '✨'}</span>
                        <span>{b?.name ?? id}</span>
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Canvas Hierarchical Topology Layer */}
              <div
                data-testid="expedition-topology-layer"
                className="p-3.5 rounded-xl bg-[#11151e] border border-slate-800 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-100">
                    远征层级拓扑图（通关后自动跳转下一层挑战）
                  </span>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300 font-medium">
                    <span className="text-emerald-400">已探索</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="text-amber-300">待挑战</span>
                    <span aria-hidden="true" className="text-slate-600">
                      /
                    </span>
                    <span>⚔️ 战斗</span>
                    <span className="text-sky-300">🛡️ 精英守卫</span>
                    <span className="text-rose-300">👑 地牢首领</span>
                    <span>⛺ 补给</span>
                    <span>🔮 祭坛</span>
                  </div>
                </div>
                <canvas
                  ref={topologyCanvasRef}
                  data-testid="expedition-topology-canvas"
                  width={TOPOLOGY_CANVAS_WIDTH}
                  height={TOPOLOGY_CANVAS_HEIGHT}
                  onClick={handleTopologyCanvasClick}
                  className="w-full h-auto rounded-lg border border-slate-800 cursor-pointer block"
                />
              </div>

              {/* Multi-floor Dungeon Branching Map with Highlighted SVG Path Connectors */}
              <div
                ref={mapScrollRef}
                data-testid="expedition-branching-map"
                className="relative p-4 rounded-xl bg-[#0b0e14] border border-slate-800 overflow-x-auto"
              >
                <div
                  className="relative mx-auto"
                  style={{ width: `${mapCanvasWidth}px`, minHeight: `${mapCanvasHeight + 28}px` }}
                >
                  {/* Column headers */}
                  {exp?.floorOrder?.map((_, fIdx) => {
                    const isActiveFloor = (focusedNextNode?.floor ?? exp.currentFloor) === fIdx;
                    return (
                      <div
                        key={`fhead_${fIdx}`}
                        style={{
                          left: `${fIdx * (mapColWidth + mapColGap)}px`,
                          width: `${mapColWidth}px`,
                        }}
                        className={`absolute top-0 text-center text-[11px] font-bold tracking-wide ${
                          isActiveFloor ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {fIdx === 5 ? '第 6 层 · 领主' : `第 ${fIdx + 1} 层`}
                        {isActiveFloor ? ' · 当前' : ''}
                      </div>
                    );
                  })}

                  {/* SVG Connector Lines */}
                  <svg
                    width={mapCanvasWidth}
                    height={mapCanvasHeight}
                    className="absolute left-0 top-6 pointer-events-none"
                  >
                    {exp?.floorOrder?.map((floorNodeIds, fIdx) => {
                      if (fIdx >= (exp.floorOrder?.length ?? 0) - 1) return null;
                      const nextFloorIds = exp.floorOrder[fIdx + 1] ?? [];
                      return floorNodeIds.map((nodeId, bIdx) => {
                        const node = exp.nodes?.[nodeId];
                        if (!node) return null;
                        const from = getNodeCenter(fIdx, bIdx, floorNodeIds.length);
                        return node.connectedNextNodeIds.map((nextId) => {
                          const nextNode = exp.nodes?.[nextId];
                          const nextIdx = nextFloorIds.indexOf(nextId);
                          if (!nextNode || nextIdx < 0) return null;
                          const to = getNodeCenter(fIdx + 1, nextIdx, nextFloorIds.length);
                          const isNextChallengePath = Boolean(
                            node.cleared && nextNode.available && !nextNode.cleared
                          );
                          const isPrimaryFocusedPath =
                            isNextChallengePath && focusedNextNode?.id === nextId;
                          const isTraversedPath = Boolean(node.cleared && nextNode.cleared);
                          const isFuturePath = Boolean(node.available && !node.cleared);
                          const x1 = from.x + mapColWidth / 2 - 4;
                          const y1 = from.y;
                          const x2 = to.x - mapColWidth / 2 + 4;
                          const y2 = to.y;
                          const mx = (x1 + x2) / 2;
                          const pathD = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;

                          return (
                            <g key={`edge_${nodeId}_${nextId}`}>
                              {isNextChallengePath && (
                                <path
                                  d={pathD}
                                  fill="none"
                                  stroke={
                                    isPrimaryFocusedPath
                                      ? 'rgba(52, 211, 153, 0.36)'
                                      : 'rgba(251, 191, 36, 0.28)'
                                  }
                                  strokeWidth={isPrimaryFocusedPath ? 10 : 7}
                                  strokeLinecap="round"
                                />
                              )}
                              <path
                                data-testid={`expedition-edge-${nodeId}-${nextId}`}
                                data-path-highlighted={isNextChallengePath ? 'true' : 'false'}
                                data-path-focused={isPrimaryFocusedPath ? 'true' : 'false'}
                                d={pathD}
                                fill="none"
                                stroke={
                                  isPrimaryFocusedPath
                                    ? '#34d399'
                                    : isNextChallengePath
                                      ? '#fbbf24'
                                      : isTraversedPath
                                        ? '#10b981'
                                        : isFuturePath
                                          ? 'rgba(245,158,11,0.42)'
                                          : 'rgba(100,116,139,0.3)'
                                }
                                strokeWidth={
                                  isPrimaryFocusedPath
                                    ? 4
                                    : isNextChallengePath
                                      ? 3
                                      : isTraversedPath
                                        ? 2.5
                                        : 2
                                }
                                strokeDasharray={
                                  isNextChallengePath || isTraversedPath ? undefined : '4 4'
                                }
                                strokeLinecap="round"
                              />
                              {isNextChallengePath && (
                                <>
                                  <circle cx={x1} cy={y1} r={3.5} fill="#10b981" />
                                  <circle
                                    cx={x2}
                                    cy={y2}
                                    r={isPrimaryFocusedPath ? 5 : 4}
                                    fill={isPrimaryFocusedPath ? '#34d399' : '#fbbf24'}
                                  />
                                </>
                              )}
                            </g>
                          );
                        });
                      });
                    })}
                  </svg>

                  {/* Node Cards Positioned to Match SVG Coordinates */}
                  {exp?.floorOrder?.map((floorNodeIds, fIdx) =>
                    floorNodeIds.map((nodeId, bIdx) => {
                      const node = exp?.nodes?.[nodeId];
                      if (!node) return null;
                      const center = getNodeCenter(fIdx, bIdx, floorNodeIds.length);
                      const isAvailable = node.available && !node.cleared;
                      const isCleared = node.cleared;
                      const isJustCleared = isCleared && exp?.currentNodeId === nodeId;
                      const isFocusedTarget = isAvailable && focusedNextNode?.id === nodeId;
                      const effectiveNode = isCleared
                        ? node
                        : applyDifficultyMultiplierToNode(
                            node,
                            Math.max(
                              node.difficultyMultiplier ?? 1,
                              currentDifficultyMultiplier
                            )
                          );
                      const diffStats = getExpeditionNodeDifficultyStats(effectiveNode);

                      return (
                        <button
                          key={nodeId}
                          type="button"
                          disabled={!isAvailable}
                          data-testid={`expedition-node-${nodeId}`}
                          data-available={isAvailable ? 'true' : 'false'}
                          data-highlighted={isFocusedTarget ? 'true' : 'false'}
                          data-node-role={effectiveNode.type}
                          data-difficulty-multiplier={(effectiveNode.difficultyMultiplier ?? 1).toFixed(2)}
                          style={{
                            left: `${center.x - mapColWidth / 2}px`,
                            top: `${24 + center.y - mapRowHeight / 2}px`,
                            width: `${mapColWidth}px`,
                            height: `${mapRowHeight}px`,
                          }}
                          className={`absolute px-2 py-1.5 rounded-xl border flex flex-col items-center justify-between text-center transition-transform duration-150 ${
                            isCleared
                              ? isJustCleared
                                ? 'bg-[#10261e] border-emerald-500/80'
                                : 'bg-[#131a23] border-emerald-700/60 opacity-85'
                              : isAvailable
                                ? isFocusedTarget
                                  ? 'bg-[#162724] border-emerald-400 ring-2 ring-emerald-400/70 shadow-[0_0_20px_rgba(52,211,153,0.35)] scale-[1.03] cursor-pointer'
                                  : effectiveNode.type === 'boss'
                                    ? 'bg-[#2a121b] border-rose-400 shadow-[0_0_14px_rgba(244,63,94,0.35)] scale-[1.02] cursor-pointer'
                                    : effectiveNode.type === 'elite'
                                      ? 'bg-[#122438] border-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.28)] scale-[1.02] cursor-pointer'
                                      : 'bg-[#1d2230] border-amber-400/90 shadow-[0_0_12px_rgba(245,158,11,0.28)] scale-[1.02] cursor-pointer hover:border-amber-300'
                                : effectiveNode.type === 'boss'
                                  ? 'bg-[#1c1016] border-rose-900/60 text-slate-400 opacity-70 cursor-not-allowed'
                                  : effectiveNode.type === 'elite'
                                    ? 'bg-[#111926] border-sky-900/60 text-slate-400 opacity-70 cursor-not-allowed'
                                    : 'bg-[#12161f] border-slate-800 text-slate-500 opacity-55 cursor-not-allowed'
                          }`}
                          onClick={() => handleTriggerNodeAction(effectiveNode)}
                        >
                          {/* Top inline metadata without pill clutter */}
                          <div className="w-full flex items-center justify-between text-[9px] font-bold leading-none">
                            <span
                              className={
                                isJustCleared
                                  ? 'text-emerald-300'
                                  : isFocusedTarget
                                    ? 'text-emerald-300'
                                    : isAvailable
                                      ? effectiveNode.type === 'boss'
                                        ? 'text-rose-300'
                                        : effectiveNode.type === 'elite'
                                          ? 'text-sky-300'
                                          : 'text-amber-300'
                                      : effectiveNode.type === 'boss'
                                        ? 'text-rose-400/80'
                                        : effectiveNode.type === 'elite'
                                          ? 'text-sky-400/80'
                                          : 'text-slate-500'
                              }
                            >
                              {isJustCleared
                                ? '刚通关'
                                : isFocusedTarget
                                  ? '下一目标'
                                  : isAvailable
                                    ? '可挑战'
                                    : isCleared
                                      ? '已探索'
                                      : effectiveNode.type === 'boss'
                                        ? '地牢首领'
                                        : effectiveNode.type === 'elite'
                                          ? '精英守卫'
                                          : '未解锁'}
                            </span>
                            <span className="text-slate-400 tabular-nums">
                              {diffStats.defenseCount > 0
                                ? `${(effectiveNode.difficultyMultiplier ?? 1).toFixed(2)}×·${diffStats.defenseCount}防`
                                : effectiveNode.type === 'camp'
                                  ? '休整'
                                  : '赐福'}
                            </span>
                          </div>

                          <div className="text-lg leading-none">
                            {effectiveNode.type === 'boss'
                              ? '👑'
                              : effectiveNode.type === 'elite'
                                ? '🛡️'
                                : effectiveNode.type === 'altar'
                                  ? '🔮'
                                  : effectiveNode.type === 'camp'
                                    ? '⛺'
                                    : '⚔️'}
                          </div>

                          <div className="w-full space-y-0.5">
                            <div className="text-[11px] font-bold truncate max-w-full text-slate-100">
                              {effectiveNode.name.includes('·')
                                ? effectiveNode.name.split('·')[1].trim()
                                : effectiveNode.type === 'boss'
                                  ? '地牢首领'
                                  : effectiveNode.type === 'elite'
                                    ? '精英守卫'
                                    : '敌阵哨点'}
                            </div>

                            <div className="text-[9px] font-semibold tabular-nums truncate">
                              {isCleared ? (
                                <span className="text-emerald-400">✓ 已探索</span>
                              ) : isAvailable ? (
                                <span
                                  className={
                                    isFocusedTarget ? 'text-emerald-300' : 'text-amber-300'
                                  }
                                >
                                  {effectiveNode.type === 'camp'
                                    ? '待挑战·补给'
                                    : effectiveNode.type === 'altar'
                                      ? '待挑战·祭坛'
                                      : effectiveNode.type === 'boss'
                                        ? `首领 +${effectiveNode.rewardEquipmentShards ?? 3}碎片`
                                        : effectiveNode.type === 'elite'
                                          ? `精英 +${effectiveNode.rewardDust}尘`
                                          : `待挑战·战斗 +${effectiveNode.rewardDust}尘`}
                                </span>
                              ) : (
                                <span className="text-slate-400">
                                  {effectiveNode.type === 'boss'
                                    ? `+${effectiveNode.rewardDust}尘 +${effectiveNode.rewardEquipmentShards ?? 3}碎片`
                                    : diffStats.defenseCount > 0
                                      ? `Lv.${diffStats.avgDefenseLevel} · +${effectiveNode.rewardDust}尘`
                                      : effectiveNode.type === 'camp'
                                        ? '补给/招兵'
                                        : `+${effectiveNode.rewardDust}尘`}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Roster Strip (Troops & Spells) */}
              <div className="p-3.5 rounded-xl bg-[#151a24] border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                  <span>远征军备兵力与法术（跨层继承）</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    部队 {totalTroops} 名 · 法术 {totalSpells} 瓶
                  </span>
                </div>
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {TROOP_ORDER.map((t) => {
                    const count = exp?.expeditionArmy?.[t] ?? 0;
                    if (count <= 0) return null;
                    return (
                      <div
                        key={t}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#1c2331] border border-slate-700/70 shrink-0"
                      >
                        <TroopSpriteThumb type={t} alt={TROOP_CATALOG[t].name} className="w-7 h-7" />
                        <div>
                          <div className="text-[10px] font-medium text-slate-300">
                            {TROOP_CATALOG[t].name}
                          </div>
                          <div className="text-xs font-bold text-white tabular-nums">×{count}</div>
                        </div>
                      </div>
                    );
                  })}
                  {SPELL_ORDER.map((s) => {
                    const count = exp?.expeditionSpells?.[s] ?? 0;
                    if (count <= 0) return null;
                    return (
                      <div
                        key={`spell_${s}`}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#1f1833] border border-purple-700/50 shrink-0"
                      >
                        <span className="text-base leading-none">
                          {s === 'heal'
                            ? '💛'
                            : s === 'rage'
                              ? '💜'
                              : s === 'lightning'
                                ? '⚡'
                                : s === 'jump'
                                  ? '🟢'
                                  : '❄️'}
                        </span>
                        <div>
                          <div className="text-[10px] font-medium text-purple-200">
                            {SPELL_CATALOG[s].name}
                          </div>
                          <div className="text-xs font-bold text-white tabular-nums">×{count}</div>
                        </div>
                      </div>
                    );
                  })}
                  {totalTroops === 0 && totalSpells === 0 && (
                    <div className="text-xs text-red-300/85 py-1">
                      当前常规部队已耗尽，可依赖剩余英雄或前往营地招募援军。
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>



      {/* Camp Rest Choice Overlay */}
      {selectedCampNodeId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl bg-[#11151e] border border-slate-700 p-6 text-slate-100 shadow-2xl space-y-4">
            <div className="text-center space-y-1">
              <div className="text-2xl mb-1">⛺</div>
              <h3 className="text-xl font-bold text-slate-50">补给驿站修整</h3>
              <p className="text-xs text-slate-400">
                当前剩余军粮：{rations} 份。消耗 1 份军粮可进行深度补给，也可选择免费轻装休整直接通行。
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={rations <= 0}
                data-testid="camp-heal-btn"
                onClick={() => {
                  if (rations <= 0) return;
                  onRestAtCamp(selectedCampNodeId, 'heal');
                  setSelectedCampNodeId(null);
                }}
                className={`w-full p-3.5 rounded-xl border flex items-center justify-between transition-colors ${
                  rations > 0
                    ? 'bg-emerald-950/40 hover:bg-emerald-950/65 border-emerald-600/70 cursor-pointer'
                    : 'bg-[#161b24] border-slate-800 opacity-45 cursor-not-allowed'
                }`}
              >
                <div className="text-left">
                  <div className="text-sm font-bold text-emerald-300">
                    救治伤员与英雄（消耗 1 军粮）
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    双英雄恢复 +45% HP · 额外补给 +1 疗伤药水
                  </div>
                </div>
                <Heart className="w-5 h-5 text-emerald-400 shrink-0" />
              </button>

              <button
                type="button"
                disabled={rations <= 0}
                data-testid="camp-recruit-btn"
                onClick={() => {
                  if (rations <= 0) return;
                  onRestAtCamp(selectedCampNodeId, 'recruit');
                  setSelectedCampNodeId(null);
                }}
                className={`w-full p-3.5 rounded-xl border flex items-center justify-between transition-colors ${
                  rations > 0
                    ? 'bg-sky-950/40 hover:bg-sky-950/65 border-sky-600/70 cursor-pointer'
                    : 'bg-[#161b24] border-slate-800 opacity-45 cursor-not-allowed'
                }`}
              >
                <div className="text-left">
                  <div className="text-sm font-bold text-sky-300">
                    招募精锐雇佣军（消耗 1 军粮）
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    +8 野蛮人、+6 弓箭手、+2 巨人 · 额外 +1 狂暴法术
                  </div>
                </div>
                <Users className="w-5 h-5 text-sky-400 shrink-0" />
              </button>

              <button
                type="button"
                data-testid="camp-pass-btn"
                onClick={() => {
                  onRestAtCamp(selectedCampNodeId, 'pass');
                  setSelectedCampNodeId(null);
                }}
                className="w-full p-3.5 rounded-xl bg-[#181e29] hover:bg-[#202838] border border-amber-500/60 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="text-left">
                  <div className="text-sm font-bold text-amber-300">
                    免费轻装休整前行（0 军粮）
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    双英雄恢复 +15% HP · +2 野蛮人、+2 弓箭手，并解锁下一层
                  </div>
                </div>
                <Shield className="w-5 h-5 text-amber-400 shrink-0" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSelectedCampNodeId(null)}
              className="w-full py-2 rounded-lg bg-[#1a202c] hover:bg-[#232b3a] text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              稍后再作打算
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

