import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import type { AppLocale } from "@/lib/i18n/locale-types";
import { translateUiText } from "@/lib/i18n/translations";
import {
  calculatePertNetwork,
  formatPertDays,
  type PertSummary,
  type PertTaskMetrics,
} from "@/lib/pert-engine";
import { formatTaskShortId } from "@/lib/task-gantt-metrics";
import type { TaskEdge, TaskRecord } from "@/types/tasks";

export type PertPdfRgb = readonly [number, number, number];

export const PERT_PDF_PALETTE = {
  headerFill: [15, 61, 140] as PertPdfRgb,
  headerStroke: [10, 42, 102] as PertPdfRgb,
  headerText: [255, 255, 255] as PertPdfRgb,
  cardFill: [255, 255, 255] as PertPdfRgb,
  cardBorder: [148, 163, 184] as PertPdfRgb,
  cardHeaderFill: [241, 245, 249] as PertPdfRgb,
  criticalCardFill: [254, 242, 242] as PertPdfRgb,
  criticalBorder: [220, 38, 38] as PertPdfRgb,
  criticalHeaderFill: [254, 226, 226] as PertPdfRgb,
  criticalText: [185, 28, 28] as PertPdfRgb,
  titleText: [15, 41, 82] as PertPdfRgb,
  mutedText: [100, 116, 139] as PertPdfRgb,
  edgeNormal: [100, 116, 139] as PertPdfRgb,
  edgeCritical: [220, 38, 38] as PertPdfRgb,
} as const;

export const PERT_PDF_PAGE = {
  minWidth: 297,
  minHeight: 210,
  marginX: 16,
  marginTop: 14,
  marginBottom: 18,
  bannerHeight: 12,
  legendHeight: 8,
  summaryHeight: 7.5,
  nodeWidth: 52,
  nodeHeight: 26,
  horizontalGap: 28,
  verticalGap: 16,
  bypassChannelStep: 4.2,
} as const;

export interface PertPdfNode {
  id: string;
  shortId: string;
  title: string;
  sectorLabel: string;
  level: number;
  x: number;
  y: number;
  width: number;
  height: number;
  isCritical: boolean;
  expectedDurationLabel: string;
  earlyStartLabel: string;
  earlyFinishLabel: string;
  lateStartLabel: string;
  lateFinishLabel: string;
  totalSlackLabel: string;
}

export interface PertPdfConnector {
  id: string;
  predecessorId: string;
  successorId: string;
  isCritical: boolean;
  points: { x: number; y: number }[];
}

export interface PertPdfLayoutResult {
  pageCount: number;
  hasCycle: boolean;
  cycleMessage: string | null;
  pageWidth: number;
  pageHeight: number;
  title: string;
  subtitle: string;
  criticalPathSummary: string | null;
  banner: {
    x: number;
    y: number;
    width: number;
    height: number;
    chamfer: number;
  };
  legendY: number;
  summaryY: number;
  nodes: PertPdfNode[];
  connectors: PertPdfConnector[];
  summary: PertSummary;
}

export interface ComputePertPdfLayoutParams {
  tasks: TaskRecord[];
  edges: TaskEdge[];
  teamName?: string;
  locale?: AppLocale;
}

function distributePortOffset(slotIndex: number, totalSlots: number, maxSpanMm: number): number {
  if (totalSlots <= 1) return 0;
  const clampedSpan = Math.min(maxSpanMm, (totalSlots - 1) * 3.4);
  const step = clampedSpan / (totalSlots - 1);
  return -clampedSpan / 2 + slotIndex * step;
}

export function computePertPdfLayout({
  tasks,
  edges,
  teamName,
  locale = "pt-BR",
}: ComputePertPdfLayoutParams): PertPdfLayoutResult {
  const isEn = locale === "en-US";
  const network = calculatePertNetwork(tasks, edges);

  if (network.hasCycle || network.nodes.length === 0) {
    return {
      pageCount: 0,
      hasCycle: network.hasCycle,
      cycleMessage: network.cycleMessage,
      pageWidth: 0,
      pageHeight: 0,
      title: "",
      subtitle: "",
      criticalPathSummary: null,
      banner: { x: 0, y: 0, width: 0, height: 0, chamfer: 0 },
      legendY: 0,
      summaryY: 0,
      nodes: [],
      connectors: [],
      summary: network.summary,
    };
  }

  const shortIdById = new Map(tasks.map((task, idx) => [task.id, formatTaskShortId(idx)]));
  const levels = new Map<number, PertTaskMetrics[]>();
  for (const item of network.nodes) {
    const list = levels.get(item.level) ?? [];
    list.push(item);
    levels.set(item.level, list);
  }

  const sortedLevels = [...levels.keys()].sort((a, b) => a - b);
  const levelCount = sortedLevels.length;
  const maxColumnSize = Math.max(...[...levels.values()].map((group) => group.length));

  // Conta arestas que pulam colunas (level gap > 1) para reservar faixas externas limpas acima da grade
  const levelById = new Map(network.nodes.map((n) => [n.task.id, n.level]));
  const longJumpEdges = network.edges.filter(
    (edge) => (levelById.get(edge.successorId) ?? 0) - (levelById.get(edge.predecessorId) ?? 0) > 1,
  );
  const topBypassPadding =
    longJumpEdges.length > 0
      ? Math.min(longJumpEdges.length, 6) * PERT_PDF_PAGE.bypassChannelStep + 8
      : 4;

  const gridWidth =
    levelCount * PERT_PDF_PAGE.nodeWidth +
    Math.max(0, levelCount - 1) * PERT_PDF_PAGE.horizontalGap;
  const gridHeight =
    maxColumnSize * PERT_PDF_PAGE.nodeHeight +
    Math.max(0, maxColumnSize - 1) * PERT_PDF_PAGE.verticalGap;

  const pageWidth = Number(
    Math.max(PERT_PDF_PAGE.minWidth, gridWidth + PERT_PDF_PAGE.marginX * 2).toFixed(2),
  );

  const pertTitle = isEn ? "PERT Network & Critical Path" : "Rede PERT e Caminho Crítico";
  const title = teamName?.trim() ? `${teamName.trim()} — ${pertTitle}` : pertTitle;
  const bannerWidth = Math.min(Math.max(140, pageWidth * 0.48), 230);
  const banner = {
    x: (pageWidth - bannerWidth) / 2,
    y: PERT_PDF_PAGE.marginTop,
    width: bannerWidth,
    height: PERT_PDF_PAGE.bannerHeight,
    chamfer: 3.2,
  };

  const legendY = banner.y + banner.height + 6;
  const summaryY = legendY + PERT_PDF_PAGE.legendHeight;
  const gridStartX = Number(((pageWidth - gridWidth) / 2).toFixed(2));
  const gridStartY = Number((summaryY + PERT_PDF_PAGE.summaryHeight + topBypassPadding).toFixed(2));

  // Ordenação barycenter para reduzir cruzamentos, mantendo o caminho crítico alinhado no topo
  const nodeYById = new Map<string, number>();
  const nodes: PertPdfNode[] = [];

  const getPredBarycenter = (item: PertTaskMetrics): number => {
    const ys = item.predecessorIds
      .map((id) => nodeYById.get(id))
      .filter((v): v is number => v !== undefined);
    if (ys.length === 0) return Number.POSITIVE_INFINITY;
    return ys.reduce((acc, v) => acc + v, 0) / ys.length;
  };

  for (let colIdx = 0; colIdx < sortedLevels.length; colIdx += 1) {
    const level = sortedLevels[colIdx];
    const group = [...(levels.get(level) ?? [])].sort((a, b) => {
      if (a.isCritical !== b.isCritical) return a.isCritical ? -1 : 1;
      const baryA = getPredBarycenter(a);
      const baryB = getPredBarycenter(b);
      if (baryA !== baryB) return baryA - baryB;
      if (a.earlyStart !== b.earlyStart) return a.earlyStart - b.earlyStart;
      return a.task.title.localeCompare(b.task.title, "pt-BR");
    });

    const colHeight =
      group.length * PERT_PDF_PAGE.nodeHeight +
      Math.max(0, group.length - 1) * PERT_PDF_PAGE.verticalGap;
    const offsetY = Math.max(0, (gridHeight - colHeight) / 2);

    group.forEach((item, rowIdx) => {
      const x = Number(
        (gridStartX + colIdx * (PERT_PDF_PAGE.nodeWidth + PERT_PDF_PAGE.horizontalGap)).toFixed(2),
      );
      const y = Number(
        (gridStartY + offsetY + rowIdx * (PERT_PDF_PAGE.nodeHeight + PERT_PDF_PAGE.verticalGap)).toFixed(2),
      );
      nodeYById.set(item.task.id, y);

      const rawSector = DELIVERY_GROUP_LABELS[item.task.deliveryGroup] || item.task.deliveryGroup;
      nodes.push({
        id: item.task.id,
        shortId: shortIdById.get(item.task.id) ?? formatTaskShortId(nodes.length),
        title: item.task.title,
        sectorLabel: isEn ? translateUiText(rawSector, locale) : rawSector,
        level: item.level,
        x,
        y,
        width: PERT_PDF_PAGE.nodeWidth,
        height: PERT_PDF_PAGE.nodeHeight,
        isCritical: item.isCritical,
        expectedDurationLabel: `${formatPertDays(item.expectedDuration)}d`,
        earlyStartLabel: formatPertDays(item.earlyStart),
        earlyFinishLabel: formatPertDays(item.earlyFinish),
        lateStartLabel: formatPertDays(item.lateStart),
        lateFinishLabel: formatPertDays(item.lateFinish),
        totalSlackLabel: `${formatPertDays(item.totalSlack)}d`,
      });
    });
  }

  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  // Ordena saídas por Y do destino e entradas por Y da origem para eliminar cruzamentos locais
  const outgoingBySource = new Map<string, typeof network.edges>();
  const incomingByTarget = new Map<string, typeof network.edges>();
  for (const edge of network.edges) {
    if (!nodeById.has(edge.predecessorId) || !nodeById.has(edge.successorId)) continue;
    const outList = outgoingBySource.get(edge.predecessorId) ?? [];
    outList.push(edge);
    outgoingBySource.set(edge.predecessorId, outList);

    const inList = incomingByTarget.get(edge.successorId) ?? [];
    inList.push(edge);
    incomingByTarget.set(edge.successorId, inList);
  }
  for (const list of outgoingBySource.values()) {
    list.sort((a, b) => (nodeById.get(a.successorId)?.y ?? 0) - (nodeById.get(b.successorId)?.y ?? 0));
  }
  for (const list of incomingByTarget.values()) {
    list.sort((a, b) => (nodeById.get(a.predecessorId)?.y ?? 0) - (nodeById.get(b.predecessorId)?.y ?? 0));
  }

  // Roteia cada aresta com canal vertical exclusivo no corredor entre colunas
  const corridorCount = new Map<string, number>();
  let bypassIndex = 0;

  const connectors: PertPdfConnector[] = [];
  for (const edge of network.edges) {
    const source = nodeById.get(edge.predecessorId);
    const target = nodeById.get(edge.successorId);
    if (!source || !target) continue;

    const outList = outgoingBySource.get(edge.predecessorId) ?? [edge];
    const inList = incomingByTarget.get(edge.successorId) ?? [edge];
    const outSlot = Math.max(0, outList.indexOf(edge));
    const inSlot = Math.max(0, inList.indexOf(edge));

    const maxSpan = source.height - 10;
    const x1 = Number((source.x + source.width).toFixed(2));
    const y1 = Number(
      (source.y + source.height / 2 + distributePortOffset(outSlot, outList.length, maxSpan)).toFixed(2),
    );
    const x2 = Number(target.x.toFixed(2));
    const y2 = Number(
      (target.y + target.height / 2 + distributePortOffset(inSlot, inList.length, maxSpan)).toFixed(2),
    );

    const levelDiff = target.level - source.level;
    let points: { x: number; y: number }[];

    if (levelDiff <= 1) {
      const corridorKey = `${source.level}->${target.level}`;
      const lane = corridorCount.get(corridorKey) ?? 0;
      corridorCount.set(corridorKey, lane + 1);

      const gap = Math.max(8, x2 - x1);
      const laneSlot = lane % 6;
      const ratio = 0.22 + (laneSlot / 5) * 0.56;
      const midX = Number(Math.max(x1 + 3.5, Math.min(x2 - 3.5, x1 + gap * ratio)).toFixed(2));

      points = [
        { x: x1, y: y1 },
        { x: midX, y: y1 },
        { x: midX, y: y2 },
        { x: x2, y: y2 },
      ];
    } else {
      // Aresta pula colunas intermediárias: roteia pela faixa superior dedicada sem cruzar nós
      const slot = bypassIndex % 6;
      bypassIndex += 1;
      const outX = Number((x1 + 4.5 + slot * 3.0).toFixed(2));
      const inX = Number((x2 - (4.5 + slot * 3.0)).toFixed(2));
      const bypassY = Number(
        (gridStartY - 4 - slot * PERT_PDF_PAGE.bypassChannelStep).toFixed(2),
      );

      points = [
        { x: x1, y: y1 },
        { x: outX, y: y1 },
        { x: outX, y: bypassY },
        { x: inX, y: bypassY },
        { x: inX, y: y2 },
        { x: x2, y: y2 },
      ];
    }

    connectors.push({
      id: edge.id,
      predecessorId: edge.predecessorId,
      successorId: edge.successorId,
      isCritical: edge.isCritical,
      points,
    });
  }

  // Críticas sempre renderizadas por último (por cima)
  connectors.sort((a, b) => Number(a.isCritical) - Number(b.isCritical));

  const criticalNodesOrdered = nodes
    .filter((n) => n.isCritical)
    .sort((a, b) => a.level - b.level || a.y - b.y);
  const criticalPathSummary =
    criticalNodesOrdered.length > 0
      ? `${isEn ? "Critical path" : "Caminho crítico"}: ${criticalNodesOrdered
          .map((n) => `[${n.shortId}] ${n.title}`)
          .join(" -> ")}`
      : null;

  const durationText = network.summary.hasThreePointEstimates
    ? `${formatPertDays(network.summary.projectDuration)} ± ${formatPertDays(network.summary.projectStdDev)} d`
    : `${formatPertDays(network.summary.projectDuration)} d`;
  const subtitle = isEn
    ? `Min. duration (Te): ${durationText} • Critical: ${network.summary.criticalTaskCount}/${network.summary.totalTaskCount} • Dependencies: ${network.summary.dependencyCount}`
    : `Prazo mínimo (Te): ${durationText} • Críticas: ${network.summary.criticalTaskCount}/${network.summary.totalTaskCount} • Dependências: ${network.summary.dependencyCount}`;

  const pageHeight = Number(
    Math.max(PERT_PDF_PAGE.minHeight, gridStartY + gridHeight + PERT_PDF_PAGE.marginBottom).toFixed(2),
  );

  return {
    pageCount: 1,
    hasCycle: false,
    cycleMessage: null,
    pageWidth,
    pageHeight,
    title,
    subtitle,
    criticalPathSummary,
    banner,
    legendY,
    summaryY,
    nodes,
    connectors,
    summary: network.summary,
  };
}

export function buildPertPdfFilename(
  teamName?: string,
  date = new Date(),
  locale: AppLocale = "pt-BR",
): string {
  const slug =
    (teamName || "equipe")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "equipe";

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const prefix = locale === "en-US" ? "pert-critical-path" : "pert-caminho-critico";
  return `${prefix}-${slug}-${yyyy}-${mm}-${dd}.pdf`;
}
