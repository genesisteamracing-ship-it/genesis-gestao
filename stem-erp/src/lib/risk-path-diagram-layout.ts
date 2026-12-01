import type { DeliveryGroup } from "@prisma/client";
import type { AppLocale } from "@/lib/i18n/locale-types";
import {
  calculatePertNetwork,
  formatPertDays,
  type PertTaskMetrics,
} from "@/lib/pert-engine";
import { STATEMENT_PDF_COLORS } from "@/lib/financial-statement-pdf-layout";
import type { TaskEdge, TaskRecord, TaskRisk } from "@/types/tasks";

export const RISK_PATH_START_NODE_ID = "__START__";
export const RISK_PATH_PDF_COLORS = STATEMENT_PDF_COLORS;

export interface RiskPathDiagramNode {
  id: string;
  kind: "start" | "task";
  title: string;
  durationLabel: string | null;
  durationDays: number;
  level: number;
  row: number;
  isHighlighted: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RiskPathDiagramEdge {
  id: string;
  sourceId: string;
  targetId: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  points: { x: number; y: number }[];
  laneIndex: number;
  isHighlighted: boolean;
}

export interface RiskPathDiagramLayout {
  title: string;
  subtitle: string;
  pathName: string;
  totalPathDaysLabel: string;
  hasCycle: boolean;
  cycleMessage: string | null;
  page: { widthMm: number; heightMm: number };
  banner: { x: number; y: number; width: number; height: number; chamfer: number };
  legendY: number;
  canvas: { x: number; y: number; width: number; height: number };
  nodes: RiskPathDiagramNode[];
  edges: RiskPathDiagramEdge[];
}

function slugify(value?: string, fallback = "item"): string {
  const cleaned = (value || fallback)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

export function formatDurationDaysLabel(
  days: number,
  locale: AppLocale = "pt-BR"
): string {
  const formatted = formatPertDays(days);
  const isSingular = Math.abs(days - 1) < 0.001;
  if (locale === "en-US") {
    return `${formatted} ${isSingular ? "day" : "days"}`;
  }
  return `${formatted} ${isSingular ? "dia" : "dias"}`;
}

export interface FilteredRiskPathData {
  tasks: TaskRecord[];
  edges: TaskEdge[];
  selectedRisk: TaskRisk | null;
  eligibleTaskIds: Set<string>;
}

/**
 * Filtra tarefas, dependências e o caminho de risco selecionado por setor.
 * Mantém elegíveis as tarefas do setor que já participavam de alguma dependência
 * no grafo original ou do caminho salvo, mesmo quando suas ligações cruzavam setores.
 */
export function filterRiskPathBySector({
  tasks,
  edges,
  selectedRisk,
  sector,
}: {
  tasks: readonly TaskRecord[];
  edges: readonly TaskEdge[];
  selectedRisk: TaskRisk | null;
  sector: DeliveryGroup | "all";
}): FilteredRiskPathData {
  const originalConnectedIds = new Set<string>();
  for (const edge of edges) {
    originalConnectedIds.add(edge.predecessorId);
    originalConnectedIds.add(edge.successorId);
  }
  for (const id of selectedRisk?.taskIds ?? []) {
    originalConnectedIds.add(id);
  }

  if (sector === "all") {
    return {
      tasks: [...tasks],
      edges: [...edges],
      selectedRisk,
      eligibleTaskIds: originalConnectedIds,
    };
  }

  const sectorTasks = tasks.filter(
    (task) => task.status !== "CANCELLED" && task.deliveryGroup === sector
  );
  const sectorTaskIds = new Set(sectorTasks.map((task) => task.id));

  const sectorEdges = edges.filter(
    (edge) =>
      sectorTaskIds.has(edge.predecessorId) &&
      sectorTaskIds.has(edge.successorId)
  );

  const eligibleTaskIds = new Set<string>();
  for (const task of sectorTasks) {
    if (originalConnectedIds.has(task.id)) {
      eligibleTaskIds.add(task.id);
    }
  }

  const filteredRisk: TaskRisk | null = selectedRisk
    ? {
        ...selectedRisk,
        taskIds: selectedRisk.taskIds.filter((id) => sectorTaskIds.has(id)),
        missing: selectedRisk.missing.filter(
          (edge) =>
            sectorTaskIds.has(edge.predecessorId) &&
            sectorTaskIds.has(edge.successorId)
        ),
      }
    : null;

  return {
    tasks: sectorTasks,
    edges: sectorEdges,
    selectedRisk: filteredRisk,
    eligibleTaskIds,
  };
}

export function buildRiskPathPdfFilename(
  teamName?: string,
  pathName?: string,
  date = new Date(),
  locale: AppLocale = "pt-BR",
  sectorLabel?: string
): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const prefix = locale === "en-US" ? "risk-path" : "caminho-de-risco";
  const teamSlug = slugify(teamName, "equipe");
  const pathSlug = pathName?.trim() ? `-${slugify(pathName, "fluxo")}` : "";
  const sectorSlug = sectorLabel?.trim()
    ? `-${slugify(sectorLabel, "setor")}`
    : "";
  return `${prefix}-${teamSlug}${pathSlug}${sectorSlug}-${yyyy}-${mm}-${dd}.pdf`;
}

export function computeRiskPathDiagramLayout({
  tasks,
  edges,
  selectedRisk,
  teamName,
  sectorLabel,
  includeTaskIds,
  locale = "pt-BR",
}: {
  tasks: readonly TaskRecord[];
  edges: readonly TaskEdge[];
  selectedRisk: TaskRisk | null;
  teamName?: string;
  sectorLabel?: string;
  includeTaskIds?: ReadonlySet<string>;
  locale?: AppLocale;
}): RiskPathDiagramLayout {
  const isEn = locale === "en-US";
  const basePageW = 297;
  const basePageH = 210;
  const marginX = 12;
  const canvasY = 31;
  const legendY = 26.5;
  const footerReserve = 16;

  const pathName =
    selectedRisk?.name?.trim() ||
    (isEn ? "Risk Path Flow" : "Fluxo de Caminho de Risco");
  const title = isEn
    ? `RISK PATH — ${pathName.toUpperCase()}`
    : `CAMINHO DE RISCO — ${pathName.toUpperCase()}`;

  const subtitleParts: string[] = [];
  if (teamName?.trim()) {
    subtitleParts.push(`${isEn ? "Team" : "Equipe"}: ${teamName.trim()}`);
  }
  if (sectorLabel?.trim()) {
    subtitleParts.push(`${isEn ? "Sector" : "Setor"}: ${sectorLabel.trim()}`);
  }
  const subtitle =
    subtitleParts.length > 0
      ? subtitleParts.join("  •  ")
      : isEn
        ? "Portfolio Risk Path"
        : "Caminho de Risco para Portfólio";

  const connectedTaskIds = new Set<string>(includeTaskIds ?? []);
  for (const edge of edges) {
    connectedTaskIds.add(edge.predecessorId);
    connectedTaskIds.add(edge.successorId);
  }
  for (const id of selectedRisk?.taskIds ?? []) {
    connectedTaskIds.add(id);
  }

  const relevantTasks = tasks.filter(
    (t) => t.status !== "CANCELLED" && connectedTaskIds.has(t.id)
  );
  const relevantIds = new Set(relevantTasks.map((t) => t.id));
  const relevantEdges = edges.filter(
    (e) => relevantIds.has(e.predecessorId) && relevantIds.has(e.successorId)
  );

  const network = calculatePertNetwork(relevantTasks, relevantEdges);

  const makeEmptyBanner = (pageW: number) => {
    const contentW = pageW - marginX * 2;
    const width = Math.min(contentW - 40, 240);
    return {
      x: marginX + Math.max(20, (contentW - width) / 2),
      y: 10,
      width,
      height: 11.5,
      chamfer: 4.2,
    };
  };

  if (network.hasCycle || network.nodes.length === 0) {
    return {
      title,
      subtitle,
      pathName,
      totalPathDaysLabel: formatDurationDaysLabel(0, locale),
      hasCycle: network.hasCycle,
      cycleMessage: network.cycleMessage,
      page: { widthMm: basePageW, heightMm: basePageH },
      banner: makeEmptyBanner(basePageW),
      legendY,
      canvas: {
        x: marginX,
        y: canvasY,
        width: basePageW - marginX * 2,
        height: basePageH - canvasY - footerReserve,
      },
      nodes: [],
      edges: [],
    };
  }

  const highlightedNodeIds = new Set<string>(selectedRisk?.taskIds ?? []);
  const highlightedEdgePairs = new Set<string>();
  const riskSequence = selectedRisk?.taskIds ?? [];
  for (let i = 0; i < riskSequence.length - 1; i++) {
    highlightedEdgePairs.add(`${riskSequence[i]}->${riskSequence[i + 1]}`);
  }

  const levels = new Map<number, PertTaskMetrics[]>();
  for (const node of network.nodes) {
    const list = levels.get(node.level) ?? [];
    list.push(node);
    levels.set(node.level, list);
  }

  const sortedLevels = [...levels.keys()].sort((a, b) => a - b);
  const totalTaskCols = sortedLevels.length;
  const maxRows = Math.max(
    1,
    ...[...levels.values()].map((group) => group.length)
  );

  const padX = 10;
  const padY = 10;
  const startNodeW = 34;
  const nodeW = 46;
  const nodeH = 19;
  const gapY = 8;
  const baseGapX = 24;
  const laneStepMm = 3.0;
  const bypassStepMm = 3.8;

  // Mapeia nível de coluna (1..totalTaskCols) por tarefa para estimar densidade de cada corredor
  const colIndexByLevelKey = new Map<number, number>();
  sortedLevels.forEach((levelKey, idx) => colIndexByLevelKey.set(levelKey, idx + 1));

  const taskColById = new Map<string, number>();
  for (const node of network.nodes) {
    taskColById.set(node.task.id, colIndexByLevelKey.get(node.level) ?? 1);
  }

  const firstLevelKey = sortedLevels[0];
  const rootCount = (levels.get(firstLevelKey) ?? []).length;

  // Conta arestas por corredor (0 = START -> col 1, c = col c -> col c+1) e saltos de coluna
  const corridorEdgeCounts = new Map<number, number>();
  corridorEdgeCounts.set(0, rootCount);
  let longJumpCount = 0;

  for (const edge of network.edges) {
    const srcCol = taskColById.get(edge.predecessorId) ?? 1;
    const tgtCol = taskColById.get(edge.successorId) ?? srcCol + 1;
    if (tgtCol - srcCol === 1) {
      corridorEdgeCounts.set(srcCol, (corridorEdgeCounts.get(srcCol) ?? 0) + 1);
    } else if (tgtCol - srcCol > 1) {
      longJumpCount += 1;
      corridorEdgeCounts.set(srcCol, (corridorEdgeCounts.get(srcCol) ?? 0) + 1);
      corridorEdgeCounts.set(tgtCol - 1, (corridorEdgeCounts.get(tgtCol - 1) ?? 0) + 1);
    }
  }

  // Largura dedicada por corredor proporcional à quantidade de setas (nunca empilha linhas)
  const corridorGapX: number[] = [];
  for (let c = 0; c < totalTaskCols; c++) {
    const count = corridorEdgeCounts.get(c) ?? 0;
    const needed = count * laneStepMm + 12;
    corridorGapX.push(Math.max(baseGapX, Math.min(108, needed)));
  }

  const topBypassReserve =
    longJumpCount > 0 ? Math.min(longJumpCount, 10) * bypassStepMm + 8 : 0;

  const totalGapsW = corridorGapX.reduce((acc, g) => acc + g, 0);
  const totalGraphW = startNodeW + totalTaskCols * nodeW + totalGapsW;
  const totalGraphH = topBypassReserve + maxRows * nodeH + gapY * Math.max(0, maxRows - 1);

  const pageWidthMm = Math.max(basePageW, marginX * 2 + padX * 2 + totalGraphW);
  const pageHeightMm = Math.max(
    basePageH,
    canvasY + padY * 2 + totalGraphH + footerReserve
  );

  const canvas = {
    x: marginX,
    y: canvasY,
    width: pageWidthMm - marginX * 2,
    height: pageHeightMm - canvasY - footerReserve,
  };

  const usableW = canvas.width - padX * 2;
  const usableH = canvas.height - padY * 2 - topBypassReserve;
  const startGraphX = canvas.x + padX + Math.max(0, (usableW - totalGraphW) / 2);
  const gridTopY = canvas.y + padY + topBypassReserve;

  const startNodeY = gridTopY + (usableH - nodeH) / 2;
  const startNode: RiskPathDiagramNode = {
    id: RISK_PATH_START_NODE_ID,
    kind: "start",
    title: isEn ? "START" : "INÍCIO",
    durationLabel: null,
    durationDays: 0,
    level: 0,
    row: 0,
    isHighlighted: true,
    x: startGraphX,
    y: startNodeY,
    width: startNodeW,
    height: nodeH,
  };

  const nodeMap = new Map<string, RiskPathDiagramNode>();
  nodeMap.set(startNode.id, startNode);
  const positionedNodes: RiskPathDiagramNode[] = [startNode];
  const nodeYById = new Map<string, number>();

  const rootTaskIds: string[] = [];

  // Pré-calcula X de cada coluna somando os corredores dinâmicos anteriores
  const colXPositions: number[] = [];
  let cursorX = startGraphX + startNodeW;
  for (let colIndex = 0; colIndex < totalTaskCols; colIndex++) {
    cursorX += corridorGapX[colIndex];
    colXPositions.push(cursorX);
    cursorX += nodeW;
  }

  const getPredBarycenter = (item: PertTaskMetrics): number => {
    const ys = item.predecessorIds
      .map((id) => nodeYById.get(id))
      .filter((y): y is number => y !== undefined);
    if (ys.length === 0) return Number.POSITIVE_INFINITY;
    return ys.reduce((acc, y) => acc + y, 0) / ys.length;
  };

  sortedLevels.forEach((levelKey, colIndex) => {
    const group = [...(levels.get(levelKey) ?? [])].sort((a, b) => {
      const aHi = highlightedNodeIds.has(a.task.id);
      const bHi = highlightedNodeIds.has(b.task.id);
      if (aHi !== bHi) return aHi ? -1 : 1;
      const baryA = getPredBarycenter(a);
      const baryB = getPredBarycenter(b);
      if (baryA !== baryB) return baryA - baryB;
      if (a.earlyStart !== b.earlyStart) return a.earlyStart - b.earlyStart;
      return a.task.title.localeCompare(b.task.title, "pt-BR");
    });

    const colHeight = group.length * nodeH + gapY * Math.max(0, group.length - 1);
    const startColY = gridTopY + Math.max(0, (usableH - colHeight) / 2);
    const colX = colXPositions[colIndex];

    group.forEach((metrics, rowIndex) => {
      if (levelKey === firstLevelKey) {
        rootTaskIds.push(metrics.task.id);
      }
      const durationDays = Math.max(0.5, metrics.expectedDuration);
      const y = startColY + rowIndex * (nodeH + gapY);
      nodeYById.set(metrics.task.id, y);
      const box: RiskPathDiagramNode = {
        id: metrics.task.id,
        kind: "task",
        title: metrics.task.title,
        durationLabel: formatDurationDaysLabel(durationDays, locale),
        durationDays,
        level: colIndex + 1,
        row: rowIndex,
        isHighlighted: highlightedNodeIds.has(metrics.task.id),
        x: colX,
        y,
        width: nodeW,
        height: nodeH,
      };
      nodeMap.set(box.id, box);
      positionedNodes.push(box);
    });
  });

  const firstRiskTaskId = riskSequence[0] ?? null;

  interface RawEdge {
    id: string;
    sourceId: string;
    targetId: string;
    source: RiskPathDiagramNode;
    target: RiskPathDiagramNode;
    isHighlighted: boolean;
  }

  const rawEdges: RawEdge[] = [];

  for (const rootId of rootTaskIds) {
    const target = nodeMap.get(rootId);
    if (!target) continue;
    const isStartEdgeHighlighted =
      firstRiskTaskId !== null
        ? rootId === firstRiskTaskId
        : highlightedNodeIds.has(rootId);

    rawEdges.push({
      id: `${RISK_PATH_START_NODE_ID}->${rootId}`,
      sourceId: RISK_PATH_START_NODE_ID,
      targetId: rootId,
      source: startNode,
      target,
      isHighlighted: isStartEdgeHighlighted,
    });
  }

  for (const edge of network.edges) {
    const source = nodeMap.get(edge.predecessorId);
    const target = nodeMap.get(edge.successorId);
    if (!source || !target) continue;
    const pairKey = `${edge.predecessorId}->${edge.successorId}`;
    rawEdges.push({
      id: pairKey,
      sourceId: edge.predecessorId,
      targetId: edge.successorId,
      source,
      target,
      isHighlighted: highlightedEdgePairs.has(pairKey),
    });
  }

  // Distribui portas de saída e entrada por nó, ordenadas pelo Y do nó conectado (zero cruzamento na borda)
  const outgoingByNode = new Map<string, RawEdge[]>();
  const incomingByNode = new Map<string, RawEdge[]>();
  for (const edge of rawEdges) {
    const outList = outgoingByNode.get(edge.sourceId) ?? [];
    outList.push(edge);
    outgoingByNode.set(edge.sourceId, outList);

    const inList = incomingByNode.get(edge.targetId) ?? [];
    inList.push(edge);
    incomingByNode.set(edge.targetId, inList);
  }
  for (const list of outgoingByNode.values()) {
    list.sort((a, b) => a.target.y - b.target.y);
  }
  for (const list of incomingByNode.values()) {
    list.sort((a, b) => a.source.y - b.source.y);
  }

  const distributePortY = (node: RiskPathDiagramNode, slot: number, total: number): number => {
    if (total <= 1) return Number((node.y + node.height / 2).toFixed(2));
    const maxSpan = node.height - 5.2;
    const span = Math.min(maxSpan, (total - 1) * 2.6);
    const step = span / (total - 1);
    return Number((node.y + node.height / 2 - span / 2 + slot * step).toFixed(2));
  };

  // Agrupa arestas por corredor para atribuir trilhas verticais `midX` 100% exclusivas
  const adjacentByCorridor = new Map<number, RawEdge[]>();
  const longJumps: RawEdge[] = [];

  for (const edge of rawEdges) {
    const levelDiff = edge.target.level - edge.source.level;
    if (levelDiff <= 1) {
      const corridorIdx = edge.source.level;
      const list = adjacentByCorridor.get(corridorIdx) ?? [];
      list.push(edge);
      adjacentByCorridor.set(corridorIdx, list);
    } else {
      longJumps.push(edge);
    }
  }

  // Ordena trilhas dentro de cada corredor (channel routing) para minimizar cruzamentos entre segmentos
  const laneByEdgeId = new Map<string, { laneIndex: number; totalLanes: number; midX: number }>();

  for (const [corridorIdx, list] of adjacentByCorridor.entries()) {
    const verticalEdges = list.filter((e) => {
      const outList = outgoingByNode.get(e.sourceId) ?? [e];
      const inList = incomingByNode.get(e.targetId) ?? [e];
      const sy = distributePortY(e.source, Math.max(0, outList.indexOf(e)), outList.length);
      const ey = distributePortY(e.target, Math.max(0, inList.indexOf(e)), inList.length);
      return Math.abs(sy - ey) >= 0.5;
    });

    // Arestas descendo ficam ordenadas da esquerda para direita por origem mais baixa primeiro;
    // arestas subindo ficam ordenadas por origem mais alta primeiro.
    const goingDown = verticalEdges
      .filter((e) => e.target.y >= e.source.y)
      .sort((a, b) => b.source.y - a.source.y || a.target.y - b.target.y);
    const goingUp = verticalEdges
      .filter((e) => e.target.y < e.source.y)
      .sort((a, b) => a.source.y - b.source.y || b.target.y - a.target.y);
    const ordered = [...goingDown, ...goingUp];

    const gapWidth = corridorGapX[corridorIdx] ?? baseGapX;
    const corridorLeftX =
      corridorIdx === 0
        ? startNode.x + startNode.width
        : colXPositions[corridorIdx - 1] + nodeW;
    const sidePad = 4.5;
    const usableGap = Math.max(4, gapWidth - sidePad * 2);
    const total = ordered.length;

    ordered.forEach((e, idx) => {
      const midX =
        total === 1
          ? Number((corridorLeftX + gapWidth / 2).toFixed(2))
          : Number((corridorLeftX + sidePad + (idx / (total - 1)) * usableGap).toFixed(2));
      laneByEdgeId.set(e.id, { laneIndex: idx, totalLanes: total, midX });
    });
  }

  const bypassIndexById = new Map<string, number>();
  longJumps
    .sort((a, b) => a.source.level - b.source.level || a.source.y - b.source.y)
    .forEach((e, idx) => bypassIndexById.set(e.id, idx));

  const positionedEdges: RiskPathDiagramEdge[] = rawEdges.map((edge) => {
    const outList = outgoingByNode.get(edge.sourceId) ?? [edge];
    const inList = incomingByNode.get(edge.targetId) ?? [edge];
    const startX = Number((edge.source.x + edge.source.width).toFixed(2));
    const startY = distributePortY(edge.source, Math.max(0, outList.indexOf(edge)), outList.length);
    const endX = Number(edge.target.x.toFixed(2));
    const endY = distributePortY(edge.target, Math.max(0, inList.indexOf(edge)), inList.length);

    const levelDiff = edge.target.level - edge.source.level;
    let points: { x: number; y: number }[];
    let laneIndex = 0;

    if (levelDiff > 1) {
      const bIdx = bypassIndexById.get(edge.id) ?? 0;
      const slot = bIdx % 10;
      laneIndex = slot;
      const outX = Number((startX + 3.6 + (slot % 4) * 2.2).toFixed(2));
      const inX = Number((endX - (3.6 + (slot % 4) * 2.2)).toFixed(2));
      const bypassY = Number((gridTopY - 4.2 - slot * bypassStepMm).toFixed(2));
      points = [
        { x: startX, y: startY },
        { x: outX, y: startY },
        { x: outX, y: bypassY },
        { x: inX, y: bypassY },
        { x: inX, y: endY },
        { x: endX, y: endY },
      ];
    } else if (Math.abs(startY - endY) < 0.5) {
      points = [
        { x: startX, y: startY },
        { x: endX, y: endY },
      ];
    } else {
      const laneInfo = laneByEdgeId.get(edge.id);
      laneIndex = laneInfo?.laneIndex ?? 0;
      const midX = laneInfo?.midX ?? Number(((startX + endX) / 2).toFixed(2));
      points = [
        { x: startX, y: startY },
        { x: midX, y: startY },
        { x: midX, y: endY },
        { x: endX, y: endY },
      ];
    }

    return {
      id: edge.id,
      sourceId: edge.sourceId,
      targetId: edge.targetId,
      startX,
      startY,
      endX,
      endY,
      points,
      laneIndex,
      isHighlighted: edge.isHighlighted,
    };
  });

  const totalPathDays = riskSequence.reduce((sum, id) => {
    const node = nodeMap.get(id);
    return sum + (node?.durationDays ?? 0);
  }, 0);

  return {
    title,
    subtitle,
    pathName,
    totalPathDaysLabel: formatDurationDaysLabel(totalPathDays, locale),
    hasCycle: false,
    cycleMessage: null,
    page: { widthMm: pageWidthMm, heightMm: pageHeightMm },
    banner: makeEmptyBanner(pageWidthMm),
    legendY,
    canvas,
    nodes: positionedNodes,
    edges: positionedEdges,
  };
}
