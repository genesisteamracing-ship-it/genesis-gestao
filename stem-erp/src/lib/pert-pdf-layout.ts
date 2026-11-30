import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import type { AppLocale } from "@/lib/i18n/locale-types";
import { translateUiText } from "@/lib/i18n/translations";
import {
  calculatePertNetwork,
  formatPertDays,
  type PertEdgeMetrics,
  type PertNetworkResult,
  type PertSummary,
  type PertTaskMetrics,
} from "@/lib/pert-engine";
import { GANTT_PDF_PAGE, GANTT_PDF_PALETTE, type RgbColor } from "@/lib/gantt-pdf-layout";
import type { TaskEdge, TaskRecord } from "@/types/tasks";

export const PERT_PDF_PAGE = {
  ...GANTT_PDF_PAGE,
  widthMm: GANTT_PDF_PAGE.minWidth,
  heightMm: GANTT_PDF_PAGE.minHeight,
} as const;

export const PERT_PDF_PALETTE = {
  ...GANTT_PDF_PALETTE,
  white: [255, 255, 255] as RgbColor,
  gridBorder: [203, 213, 225] as RgbColor,
  labelMuted: [100, 116, 139] as RgbColor,
  zebraFill: [248, 250, 252] as RgbColor,
  criticalBorder: [220, 38, 38] as RgbColor, // #DC2626
  criticalHeaderFill: [254, 226, 226] as RgbColor, // #FEE2E2
  criticalFooterFill: [254, 242, 242] as RgbColor, // #FEF2F2
  criticalText: [185, 28, 28] as RgbColor, // #B91C1C
  normalBorder: [148, 163, 184] as RgbColor, // #94A3B8
  normalHeaderFill: [241, 245, 249] as RgbColor, // #F1F5F9
  normalFooterFill: [248, 250, 252] as RgbColor, // #F8FAFC
  normalEdge: [100, 116, 139] as RgbColor, // #64748B
  dimmedBorder: [203, 213, 225] as RgbColor, // #CBD5E1
  dimmedText: [148, 163, 184] as RgbColor, // #94A3B8
} as const;

export interface PertPdfNodeBox {
  taskId: string;
  title: string;
  sectorLabel: string;
  level: number;
  x: number;
  y: number;
  width: number;
  height: number;
  isCritical: boolean;
  dimmed: boolean;
  durationLabel: string;
  durationHeader: "Te" | "Dur";
  esLabel: string;
  efLabel: string;
  lsLabel: string;
  lfLabel: string;
  slackLabel: string;
}

export interface PertPdfEdgeLine {
  id: string;
  predecessorId: string;
  successorId: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  isCritical: boolean;
  dimmed: boolean;
}

export interface PertPdfTableRow {
  taskId: string;
  title: string;
  sectorLabel: string;
  estimatesLabel: string;
  expectedLabel: string;
  esLabel: string;
  efLabel: string;
  lsLabel: string;
  lfLabel: string;
  slackLabel: string;
  isCritical: boolean;
}

export interface PertPdfLayoutResult {
  title: string;
  subtitle: string;
  hasCycle: boolean;
  cycleMessage: string | null;
  summary: PertSummary;
  banner: { x: number; y: number; width: number; height: number; chamfer: number };
  kpiY: number;
  legendY: number;
  canvas: { x: number; y: number; width: number; height: number };
  nodes: PertPdfNodeBox[];
  edges: PertPdfEdgeLine[];
  tableRows: PertPdfTableRow[];
}

function slugifyTeamName(teamName?: string): string {
  const cleaned = (teamName || "equipe")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "equipe";
}

export function buildPertPdfFilename(
  teamName?: string,
  date = new Date(),
  locale: AppLocale = "pt-BR",
): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const prefix = locale === "en-US" ? "pert-network" : "rede-pert";
  return `${prefix}-${slugifyTeamName(teamName)}-${yyyy}-${mm}-${dd}.pdf`;
}

export function computePertPdfLayout({
  tasks,
  edges,
  teamName,
  highlightCriticalOnly = false,
  locale = "pt-BR",
}: {
  tasks: readonly TaskRecord[];
  edges: readonly TaskEdge[];
  teamName?: string;
  highlightCriticalOnly?: boolean;
  locale?: AppLocale;
}): PertPdfLayoutResult {
  const isEn = locale === "en-US";
  const network: PertNetworkResult = calculatePertNetwork(tasks, edges);

  const pageW = PERT_PDF_PAGE.widthMm;
  const marginX = PERT_PDF_PAGE.marginX;
  const contentW = pageW - marginX * 2;

  const banner = {
    x: marginX + 24,
    y: 10,
    width: contentW - 48,
    height: 11.5,
    chamfer: 4.2,
  };

  const kpiY = 26;
  const legendY = 42;
  const canvas = {
    x: marginX,
    y: 47,
    width: contentW,
    height: 147,
  };

  const title = isEn ? "PERT NETWORK & CRITICAL PATH" : "REDE PERT E CAMINHO CRÍTICO";
  const subtitle = teamName?.trim()
    ? `${isEn ? "Team" : "Equipe"}: ${teamName.trim()}`
    : isEn
      ? "Project Schedule Analysis"
      : "Análise de Cronograma do Projeto";

  if (network.hasCycle || network.nodes.length === 0) {
    return {
      title,
      subtitle,
      hasCycle: network.hasCycle,
      cycleMessage: network.cycleMessage,
      summary: network.summary,
      banner,
      kpiY,
      legendY,
      canvas,
      nodes: [],
      edges: [],
      tableRows: [],
    };
  }

  const levels = new Map<number, PertTaskMetrics[]>();
  for (const node of network.nodes) {
    const group = levels.get(node.level) ?? [];
    group.push(node);
    levels.set(node.level, group);
  }

  const sortedLevels = [...levels.keys()].sort((a, b) => a - b);
  const colCount = Math.max(1, sortedLevels.length);
  const maxRows = Math.max(1, ...[...levels.values()].map((group) => group.length));

  const padX = 5;
  const padY = 5;
  const usableW = canvas.width - padX * 2;
  const usableH = canvas.height - padY * 2;

  const gapX = colCount > 1 ? Math.max(6, Math.min(14, usableW * 0.04)) : 0;
  const gapY = maxRows > 1 ? Math.max(4, Math.min(8, usableH * 0.04)) : 0;

  const rawNodeW = (usableW - gapX * (colCount - 1)) / colCount;
  const nodeW = Math.max(26, Math.min(54, rawNodeW));
  const rawNodeH = (usableH - gapY * (maxRows - 1)) / maxRows;
  const nodeH = Math.max(20, Math.min(34, rawNodeH));

  const totalGraphW = colCount * nodeW + gapX * (colCount - 1);
  const startGraphX = canvas.x + padX + Math.max(0, (usableW - totalGraphW) / 2);

  const nodeMap = new Map<string, PertPdfNodeBox>();
  const positionedNodes: PertPdfNodeBox[] = [];

  sortedLevels.forEach((level, colIndex) => {
    const group = [...(levels.get(level) ?? [])].sort((a, b) => {
      if (a.isCritical !== b.isCritical) return a.isCritical ? -1 : 1;
      if (a.earlyStart !== b.earlyStart) return a.earlyStart - b.earlyStart;
      return a.task.title.localeCompare(b.task.title, "pt-BR");
    });

    const colHeight = group.length * nodeH + gapY * Math.max(0, group.length - 1);
    const startColY = canvas.y + padY + Math.max(0, (usableH - colHeight) / 2);

    group.forEach((metrics, rowIndex) => {
      const rawSector = DELIVERY_GROUP_LABELS[metrics.task.deliveryGroup] ?? "";
      const sectorLabel = isEn ? translateUiText(rawSector, locale) : rawSector;
      const box: PertPdfNodeBox = {
        taskId: metrics.task.id,
        title: metrics.task.title,
        sectorLabel,
        level,
        x: startGraphX + colIndex * (nodeW + gapX),
        y: startColY + rowIndex * (nodeH + gapY),
        width: nodeW,
        height: nodeH,
        isCritical: metrics.isCritical,
        dimmed: highlightCriticalOnly && !metrics.isCritical,
        durationHeader: metrics.durationSource === "pert" ? "Te" : "Dur",
        durationLabel: `${formatPertDays(metrics.expectedDuration)}d`,
        esLabel: formatPertDays(metrics.earlyStart),
        efLabel: formatPertDays(metrics.earlyFinish),
        lsLabel: formatPertDays(metrics.lateStart),
        lfLabel: formatPertDays(metrics.lateFinish),
        slackLabel: `${formatPertDays(metrics.totalSlack)}d`,
      };
      nodeMap.set(metrics.task.id, box);
      positionedNodes.push(box);
    });
  });

  const positionedEdges: PertPdfEdgeLine[] = network.edges
    .map((edge: PertEdgeMetrics) => {
      const source = nodeMap.get(edge.predecessorId);
      const target = nodeMap.get(edge.successorId);
      if (!source || !target) return null;
      return {
        id: edge.id,
        predecessorId: edge.predecessorId,
        successorId: edge.successorId,
        startX: source.x + source.width,
        startY: source.y + source.height / 2,
        endX: target.x,
        endY: target.y + target.height / 2,
        isCritical: edge.isCritical,
        dimmed: highlightCriticalOnly && !edge.isCritical,
      };
    })
    .filter((item): item is PertPdfEdgeLine => item !== null);

  const tableRows: PertPdfTableRow[] = [...network.nodes]
    .sort((a, b) => {
      if (a.isCritical !== b.isCritical) return a.isCritical ? -1 : 1;
      if (a.earlyStart !== b.earlyStart) return a.earlyStart - b.earlyStart;
      return a.task.title.localeCompare(b.task.title, "pt-BR");
    })
    .map((metrics) => {
      const rawSector = DELIVERY_GROUP_LABELS[metrics.task.deliveryGroup] ?? "";
      const sectorLabel = isEn ? translateUiText(rawSector, locale) : rawSector;
      const estimatesLabel =
        metrics.optimisticDays != null &&
        metrics.mostLikelyDays != null &&
        metrics.pessimisticDays != null
          ? `${metrics.optimisticDays} / ${metrics.mostLikelyDays} / ${metrics.pessimisticDays}`
          : "—";
      return {
        taskId: metrics.task.id,
        title: metrics.task.title,
        sectorLabel,
        estimatesLabel,
        expectedLabel: `${formatPertDays(metrics.expectedDuration)} d`,
        esLabel: formatPertDays(metrics.earlyStart),
        efLabel: formatPertDays(metrics.earlyFinish),
        lsLabel: formatPertDays(metrics.lateStart),
        lfLabel: formatPertDays(metrics.lateFinish),
        slackLabel: `${formatPertDays(metrics.totalSlack)} d`,
        isCritical: metrics.isCritical,
      };
    });

  return {
    title,
    subtitle,
    hasCycle: false,
    cycleMessage: null,
    summary: network.summary,
    banner,
    kpiY,
    legendY,
    canvas,
    nodes: positionedNodes,
    edges: positionedEdges,
    tableRows,
  };
}
