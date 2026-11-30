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

export function buildRiskPathPdfFilename(
  teamName?: string,
  pathName?: string,
  date = new Date(),
  locale: AppLocale = "pt-BR"
): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const prefix = locale === "en-US" ? "risk-path" : "caminho-de-risco";
  const teamSlug = slugify(teamName, "equipe");
  const pathSlug = pathName?.trim() ? `-${slugify(pathName, "fluxo")}` : "";
  return `${prefix}-${teamSlug}${pathSlug}-${yyyy}-${mm}-${dd}.pdf`;
}

export function computeRiskPathDiagramLayout({
  tasks,
  edges,
  selectedRisk,
  teamName,
  locale = "pt-BR",
}: {
  tasks: readonly TaskRecord[];
  edges: readonly TaskEdge[];
  selectedRisk: TaskRisk | null;
  teamName?: string;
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
  const subtitle = teamName?.trim()
    ? `${isEn ? "Team" : "Equipe"}: ${teamName.trim()}`
    : isEn
      ? "Portfolio Risk Path"
      : "Caminho de Risco para Portfólio";

  const connectedTaskIds = new Set<string>();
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

  const padX = 8;
  const padY = 8;
  const startNodeW = 34;
  const nodeW = 46;
  const nodeH = 19;
  const gapX = 14;
  const gapY = 6;

  const totalGraphW =
    startNodeW + gapX + totalTaskCols * nodeW + gapX * Math.max(0, totalTaskCols - 1);
  const totalGraphH = maxRows * nodeH + gapY * Math.max(0, maxRows - 1);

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
  const usableH = canvas.height - padY * 2;
  const startGraphX = canvas.x + padX + Math.max(0, (usableW - totalGraphW) / 2);

  const startNodeY = canvas.y + padY + (usableH - nodeH) / 2;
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

  const firstLevelKey = sortedLevels[0];
  const rootTaskIds: string[] = [];

  sortedLevels.forEach((levelKey, colIndex) => {
    const group = [...(levels.get(levelKey) ?? [])].sort((a, b) => {
      const aHi = highlightedNodeIds.has(a.task.id);
      const bHi = highlightedNodeIds.has(b.task.id);
      if (aHi !== bHi) return aHi ? -1 : 1;
      if (a.earlyStart !== b.earlyStart) return a.earlyStart - b.earlyStart;
      return a.task.title.localeCompare(b.task.title, "pt-BR");
    });

    const colHeight = group.length * nodeH + gapY * Math.max(0, group.length - 1);
    const startColY = canvas.y + padY + Math.max(0, (usableH - colHeight) / 2);
    const colX = startGraphX + startNodeW + gapX + colIndex * (nodeW + gapX);

    group.forEach((metrics, rowIndex) => {
      if (levelKey === firstLevelKey) {
        rootTaskIds.push(metrics.task.id);
      }
      const durationDays = Math.max(0.5, metrics.expectedDuration);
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
        y: startColY + rowIndex * (nodeH + gapY),
        width: nodeW,
        height: nodeH,
      };
      nodeMap.set(box.id, box);
      positionedNodes.push(box);
    });
  });

  const firstRiskTaskId = riskSequence[0] ?? null;
  const positionedEdges: RiskPathDiagramEdge[] = [];

  for (const rootId of rootTaskIds) {
    const target = nodeMap.get(rootId);
    if (!target) continue;
    const isStartEdgeHighlighted =
      firstRiskTaskId !== null
        ? rootId === firstRiskTaskId
        : highlightedNodeIds.has(rootId);

    positionedEdges.push({
      id: `${RISK_PATH_START_NODE_ID}->${rootId}`,
      sourceId: RISK_PATH_START_NODE_ID,
      targetId: rootId,
      startX: startNode.x + startNode.width,
      startY: startNode.y + startNode.height / 2,
      endX: target.x,
      endY: target.y + target.height / 2,
      isHighlighted: isStartEdgeHighlighted,
    });
  }

  for (const edge of network.edges) {
    const source = nodeMap.get(edge.predecessorId);
    const target = nodeMap.get(edge.successorId);
    if (!source || !target) continue;
    const pairKey = `${edge.predecessorId}->${edge.successorId}`;
    positionedEdges.push({
      id: pairKey,
      sourceId: edge.predecessorId,
      targetId: edge.successorId,
      startX: source.x + source.width,
      startY: source.y + source.height / 2,
      endX: target.x,
      endY: target.y + target.height / 2,
      isHighlighted: highlightedEdgePairs.has(pairKey),
    });
  }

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
