import type { TaskStatus } from "@prisma/client";
import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import type { AppLocale } from "@/lib/i18n/locale-types";
import { translateUiText } from "@/lib/i18n/translations";
import { calculatePertNetwork } from "@/lib/pert-engine";
import { computeCriticalPathIds, formatTaskShortId } from "@/lib/task-gantt-metrics";
import {
  dayLabel,
  edgeKey,
  formatTaskDate,
  pathEdges,
  scheduleConflict,
  taskDay,
} from "@/lib/task-schedule";
import type { TaskEdge, TaskRecord, TaskRisk } from "@/types/tasks";

export type RgbColor = readonly [number, number, number];

export interface GanttPdfBarStyle {
  fill: RgbColor;
  stroke: RgbColor;
  text: RgbColor;
  strokeWidth: number;
}

/**
 * Paleta Azul e Amarelo alinhada ao PDF da WBS,
 * adaptada para os estados de tarefas do Gantt.
 */
export const GANTT_PDF_PALETTE = {
  headerFill: [15, 61, 140] as RgbColor, // Azul marinho profundo (#0F3D8C)
  headerStroke: [10, 42, 102] as RgbColor,
  headerText: [255, 255, 255] as RgbColor,
  timelineHeaderFill: [29, 95, 214] as RgbColor, // Azul principal (#1D5FD6)
  timelineMonthFill: [15, 61, 140] as RgbColor, // Azul marinho para faixa de meses
  timelineHeaderText: [255, 255, 255] as RgbColor,
  rowEvenFill: [255, 255, 255] as RgbColor,
  rowOddFill: [248, 250, 252] as RgbColor,
  gridLine: [226, 232, 240] as RgbColor,
  tableBorder: [191, 219, 254] as RgbColor,
  labelTitle: [15, 41, 82] as RgbColor,
  labelMeta: [100, 116, 139] as RgbColor,
  connector: [100, 116, 139] as RgbColor,
  connectorHighlighted: [15, 61, 140] as RgbColor,
  connectorCritical: [220, 38, 38] as RgbColor,
  connectorConflict: [220, 38, 38] as RgbColor,
  criticalRowFill: [254, 242, 242] as RgbColor,
  criticalBadgeFill: [220, 38, 38] as RgbColor,
  criticalBadgeText: [255, 255, 255] as RgbColor,
  highlightRing: [245, 196, 40] as RgbColor,
  mutedText: [100, 116, 139] as RgbColor,
} as const;

export const GANTT_PDF_STATUS_STYLES: Record<TaskStatus, GanttPdfBarStyle> = {
  TODO: {
    fill: [239, 246, 255], // Azul claríssimo (#EFF6FF)
    stroke: [29, 95, 214], // Borda azul principal (#1D5FD6)
    text: [15, 41, 82],
    strokeWidth: 0.42,
  },
  IN_PROGRESS: {
    fill: [245, 196, 40], // Amarelo ouro (#F5C428)
    stroke: [202, 152, 14],
    text: [15, 41, 82],
    strokeWidth: 0.42,
  },
  DONE: {
    fill: [29, 95, 214], // Azul principal (#1D5FD6)
    stroke: [15, 61, 140],
    text: [255, 255, 255],
    strokeWidth: 0.42,
  },
  CANCELLED: {
    fill: [241, 245, 249], // Cinza claro neutro
    stroke: [148, 163, 184],
    text: [100, 116, 139],
    strokeWidth: 0.38,
  },
};

export const GANTT_PDF_PAGE = {
  minWidth: 297, // Mínimo A4 Paisagem (mm) — expande na horizontal conforme necessário
  minHeight: 210, // Mínimo A4 Paisagem (mm) — expande na vertical conforme necessário
  marginX: 14,
  marginTop: 14,
  marginBottom: 18,
  labelColWidth: 72,
  rowHeight: 14.5,
  barHeight: 7.2,
  barCornerRadius: 3.2, // Curvas arredondadas nas barras de tarefas
  minBarWidth: 12,
  bannerHeight: 12,
  legendHeight: 8.5,
  criticalSummaryHeight: 7.5,
  monthHeaderHeight: 6.5,
  tickHeaderHeight: 7,
  timelinePadLeft: 6,
  timelinePadRight: 18,
} as const;

export interface GanttPdfMonthSpan {
  label: string;
  x: number;
  width: number;
}

export interface GanttPdfTick {
  label: string;
  x: number;
  day: number;
}

export interface GanttPdfRow {
  id: string;
  shortId: string;
  index: number;
  title: string;
  sectorLabel: string;
  status: TaskStatus;
  startDate: string;
  endDate: string;
  rowY: number;
  barX: number;
  barY: number;
  barWidth: number;
  barHeight: number;
  cornerRadius: number;
  highlighted: boolean;
  isCritical: boolean;
  hasConflict: boolean;
}

export interface GanttPdfConnector {
  predecessorId: string;
  successorId: string;
  sourceShortId: string;
  targetShortId: string;
  points: { x: number; y: number }[];
  highlighted: boolean;
  isCritical: boolean;
  conflict: boolean;
}

export interface GanttPdfLayoutResult {
  pageCount: number;
  pageWidth: number;
  pageHeight: number;
  title: string;
  periodLabel: string;
  criticalPathSummary: string | null;
  criticalSummaryY: number;
  banner: {
    x: number;
    y: number;
    width: number;
    height: number;
    chamfer: number;
  };
  legendY: number;
  tableX: number;
  tableY: number;
  tableWidth: number;
  tableHeight: number;
  timelineX: number;
  timelineWidth: number;
  months: GanttPdfMonthSpan[];
  ticks: GanttPdfTick[];
  rows: GanttPdfRow[];
  connectors: GanttPdfConnector[];
}

export interface ComputeGanttPdfLayoutParams {
  tasks: TaskRecord[];
  edges?: TaskEdge[];
  highlightedPath?: TaskRisk;
  teamName?: string;
  locale?: AppLocale;
}

const MONTH_ABBR_PT = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ",
] as const;

const MONTH_ABBR_EN = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

function resolveTimelineScale(spanDays: number): { dayWidth: number; tickStep: number } {
  if (spanDays <= 35) return { dayWidth: 8.5, tickStep: 1 };
  if (spanDays <= 75) return { dayWidth: 5.8, tickStep: 2 };
  if (spanDays <= 140) return { dayWidth: 4.0, tickStep: 7 };
  return { dayWidth: 2.8, tickStep: 14 };
}

function buildMonthSpans(
  fromDay: number,
  spanDays: number,
  timelineX: number,
  dayWidth: number,
  locale: AppLocale = "pt-BR"
): GanttPdfMonthSpan[] {
  const monthAbbr = locale === "en-US" ? MONTH_ABBR_EN : MONTH_ABBR_PT;
  const spans: GanttPdfMonthSpan[] = [];
  let currentKey = "";
  let currentStartOffset = 0;

  for (let offset = 0; offset < spanDays; offset += 1) {
    const iso = dayLabel(fromDay + offset);
    const [year, month] = iso.split("-");
    const key = `${year}-${month}`;

    if (key !== currentKey) {
      if (currentKey) {
        const [prevYear, prevMonth] = currentKey.split("-");
        const monthIdx = Math.max(0, Math.min(11, Number.parseInt(prevMonth, 10) - 1));
        spans.push({
          label: `${monthAbbr[monthIdx]} ${prevYear}`,
          x: timelineX + currentStartOffset * dayWidth,
          width: (offset - currentStartOffset) * dayWidth,
        });
      }
      currentKey = key;
      currentStartOffset = offset;
    }
  }

  if (currentKey) {
    const [lastYear, lastMonth] = currentKey.split("-");
    const monthIdx = Math.max(0, Math.min(11, Number.parseInt(lastMonth, 10) - 1));
    spans.push({
      label: `${monthAbbr[monthIdx]} ${lastYear}`,
      x: timelineX + currentStartOffset * dayWidth,
      width: (spanDays - currentStartOffset) * dayWidth,
    });
  }

  return spans;
}

function distributePortOffset(slotIndex: number, totalSlots: number, maxSpanMm: number): number {
  if (totalSlots <= 1) return 0;
  const clampedSpan = Math.min(maxSpanMm, (totalSlots - 1) * 1.4);
  const step = clampedSpan / (totalSlots - 1);
  return -clampedSpan / 2 + slotIndex * step;
}

interface ConnectorRoutingSlot {
  outSlot: number;
  outTotal: number;
  inSlot: number;
  inTotal: number;
  laneIndex: number;
  timelineMinX: number;
  timelineMaxX: number;
}

function buildConnectorPoints(
  source: GanttPdfRow,
  target: GanttPdfRow,
  slot: ConnectorRoutingSlot,
): { x: number; y: number }[] {
  const maxPortSpan = Math.max(2.4, source.barHeight - 2.4);
  const y1 = Number(
    (
      source.barY +
      source.barHeight / 2 +
      distributePortOffset(slot.outSlot, slot.outTotal, maxPortSpan)
    ).toFixed(2),
  );
  const y2 = Number(
    (
      target.barY +
      target.barHeight / 2 +
      distributePortOffset(slot.inSlot, slot.inTotal, maxPortSpan)
    ).toFixed(2),
  );

  const x1 = source.barX + source.barWidth;
  const x2 = target.barX;

  // Quando há folga horizontal suficiente entre o fim da predecessora e o início da sucessora:
  // distribui a coluna vertical `midX` em trilhas distintas para nunca empilhar setas.
  if (x2 >= x1 + 6) {
    const gap = x2 - x1;
    const laneSlot = slot.laneIndex % 5;
    const ratio = 0.25 + (laneSlot / 4) * 0.5;
    const midX = Number(
      Math.max(x1 + 2.4, Math.min(x2 - 2.4, x1 + gap * ratio)).toFixed(2),
    );
    return [
      { x: x1, y: y1 },
      { x: midX, y: y1 },
      { x: midX, y: y2 },
      { x: x2, y: y2 },
    ];
  }

  // Quando a sucessora começa antes ou colada ao fim da predecessora:
  // usa canal horizontal no respiro entre linhas (abaixo ou acima da barra) com offset exclusivo por trilha.
  const laneSlot = slot.laneIndex % 4;
  const outX = Number(
    Math.min(slot.timelineMaxX - 1.5, x1 + 2.8 + laneSlot * 2.0).toFixed(2),
  );
  const inX = Number(
    Math.max(slot.timelineMinX + 1.5, x2 - (2.8 + laneSlot * 2.0)).toFixed(2),
  );

  const goingDown = target.index >= source.index;
  const channelBaseY = goingDown
    ? source.rowY + GANTT_PDF_PAGE.rowHeight - 1.1 - laneSlot * 0.65
    : source.rowY + 1.1 + laneSlot * 0.65;
  const midY = Number(channelBaseY.toFixed(2));

  return [
    { x: x1, y: y1 },
    { x: outX, y: y1 },
    { x: outX, y: midY },
    { x: inX, y: midY },
    { x: inX, y: y2 },
    { x: x2, y: y2 },
  ];
}

/**
 * Calcula o layout vetorial completo do Cronograma de Gantt em PÁGINA ÚNICA,
 * expandindo dinamicamente a largura horizontal e a altura vertical para
 * comportar todas as tarefas com barras de curvas arredondadas e dependências.
 */
export function computeGanttPdfLayout({
  tasks,
  edges = [],
  highlightedPath,
  teamName,
  locale = "pt-BR",
}: ComputeGanttPdfLayoutParams): GanttPdfLayoutResult {
  const isEn = locale === "en-US";
  if (tasks.length === 0) {
    return {
      pageCount: 0,
      pageWidth: 0,
      pageHeight: 0,
      title: "",
      periodLabel: "",
      criticalPathSummary: null,
      criticalSummaryY: 0,
      banner: { x: 0, y: 0, width: 0, height: 0, chamfer: 0 },
      legendY: 0,
      tableX: 0,
      tableY: 0,
      tableWidth: 0,
      tableHeight: 0,
      timelineX: 0,
      timelineWidth: 0,
      months: [],
      ticks: [],
      rows: [],
      connectors: [],
    };
  }

  const ranges = tasks.map((task) => ({
    task,
    start: taskDay(task.startDate),
    end: taskDay(task.endDate),
  }));

  const fromDay = ranges.reduce((min, item) => Math.min(min, item.start), ranges[0].start);
  const toDay = ranges.reduce((max, item) => Math.max(max, item.end), ranges[0].end);
  const spanDays = Math.max(1, toDay - fromDay + 1);

  const { dayWidth: baseDayWidth, tickStep } = resolveTimelineScale(spanDays);
  const minTimelineWidth =
    GANTT_PDF_PAGE.minWidth - GANTT_PDF_PAGE.marginX * 2 - GANTT_PDF_PAGE.labelColWidth;

  // Expande na horizontal quando necessário; com respiro à esquerda e direita para as setas
  const padTotal = GANTT_PDF_PAGE.timelinePadLeft + GANTT_PDF_PAGE.timelinePadRight;
  const rawTimelineWidth = spanDays * baseDayWidth + padTotal;
  const timelineWidth = Number(Math.max(minTimelineWidth, rawTimelineWidth).toFixed(2));
  const dayWidth = (timelineWidth - padTotal) / spanDays;

  const tableWidth = Number((GANTT_PDF_PAGE.labelColWidth + timelineWidth).toFixed(2));
  const pageWidth = Number(
    Math.max(GANTT_PDF_PAGE.minWidth, tableWidth + GANTT_PDF_PAGE.marginX * 2).toFixed(2)
  );

  const tableX = (pageWidth - tableWidth) / 2;
  const timelineX = tableX + GANTT_PDF_PAGE.labelColWidth;
  const timelineContentX = timelineX + GANTT_PDF_PAGE.timelinePadLeft;

  // Banner superior no estilo WBS
  const scheduleTitle = isEn ? "Gantt Schedule" : "Cronograma de Gantt";
  const title = teamName?.trim()
    ? `${teamName.trim()} — ${scheduleTitle}`
    : scheduleTitle;
  const bannerWidth = Math.min(Math.max(130, tableWidth * 0.45), 220);
  const banner = {
    x: (pageWidth - bannerWidth) / 2,
    y: GANTT_PDF_PAGE.marginTop,
    width: bannerWidth,
    height: GANTT_PDF_PAGE.bannerHeight,
    chamfer: 3.2,
  };

  const highlightedTasks = new Set(highlightedPath?.taskIds ?? []);
  const highlightedEdges = new Set(
    pathEdges(highlightedPath?.taskIds ?? []).map(edgeKey)
  );

  const byId = new Map(tasks.map((task) => [task.id, task]));
  const visibleIds = new Set(tasks.map((task) => task.id));
  const visibleEdges = edges.filter(
    (edge) => visibleIds.has(edge.predecessorId) && visibleIds.has(edge.successorId)
  );

  // Calcula Caminho Crítico (nós e arestas) via CPM / Rede PERT
  const pertNetwork = calculatePertNetwork(tasks, visibleEdges);
  const criticalTaskIds = computeCriticalPathIds(tasks, visibleEdges);
  const criticalEdgeKeys = new Set<string>();
  if (!pertNetwork.hasCycle) {
    for (const node of pertNetwork.nodes) {
      if (node.isCritical) criticalTaskIds.add(node.task.id);
    }
    for (const edge of pertNetwork.edges) {
      if (edge.isCritical) criticalEdgeKeys.add(edgeKey(edge));
    }
  } else {
    for (const edge of visibleEdges) {
      if (criticalTaskIds.has(edge.predecessorId) && criticalTaskIds.has(edge.successorId)) {
        criticalEdgeKeys.add(edgeKey(edge));
      }
    }
  }

  const shortIdById = new Map(tasks.map((task, idx) => [task.id, formatTaskShortId(idx)]));
  const criticalOrderedShortIds = !pertNetwork.hasCycle
    ? pertNetwork.nodes
        .filter((node) => node.isCritical)
        .sort((a, b) => a.earlyStart - b.earlyStart || a.level - b.level)
        .map((node) => `${shortIdById.get(node.task.id) ?? ""}`)
        .filter(Boolean)
    : tasks
        .filter((task) => criticalTaskIds.has(task.id))
        .map((task) => shortIdById.get(task.id) ?? "")
        .filter(Boolean);

  const criticalPathSummary =
    criticalOrderedShortIds.length > 0
      ? `${isEn ? "Critical path" : "Caminho crítico"}: ${criticalOrderedShortIds.join(" -> ")}`
      : null;

  const legendY = banner.y + banner.height + 5.5;
  const criticalSummaryY = legendY + GANTT_PDF_PAGE.legendHeight - 1.5;
  const tableY = criticalPathSummary
    ? criticalSummaryY + GANTT_PDF_PAGE.criticalSummaryHeight
    : legendY + GANTT_PDF_PAGE.legendHeight;
  const headerTotalHeight = GANTT_PDF_PAGE.monthHeaderHeight + GANTT_PDF_PAGE.tickHeaderHeight;
  const rowsStartY = tableY + headerTotalHeight;

  const conflictTaskIds = new Set(
    visibleEdges
      .filter((edge) => {
        const pred = byId.get(edge.predecessorId);
        const succ = byId.get(edge.successorId);
        return pred && succ && scheduleConflict(pred.endDate, succ.startDate);
      })
      .map((edge) => edge.successorId)
  );

  const rows: GanttPdfRow[] = ranges.map(({ task, start, end }, index) => {
    const rowY = rowsStartY + index * GANTT_PDF_PAGE.rowHeight;
    const rawBarWidth = (end - start + 1) * dayWidth;
    const barWidth = Number(Math.max(GANTT_PDF_PAGE.minBarWidth, rawBarWidth).toFixed(2));
    const barX = Number((timelineContentX + (start - fromDay) * dayWidth).toFixed(2));
    const barY = Number(
      (rowY + (GANTT_PDF_PAGE.rowHeight - GANTT_PDF_PAGE.barHeight) / 2).toFixed(2)
    );

    const rawSector = DELIVERY_GROUP_LABELS[task.deliveryGroup] || task.deliveryGroup;
    return {
      id: task.id,
      shortId: shortIdById.get(task.id) ?? formatTaskShortId(index),
      index,
      title: task.title,
      sectorLabel: isEn ? translateUiText(rawSector, locale) : rawSector,
      status: task.status,
      startDate: task.startDate,
      endDate: task.endDate,
      rowY,
      barX,
      barY,
      barWidth,
      barHeight: GANTT_PDF_PAGE.barHeight,
      cornerRadius: GANTT_PDF_PAGE.barCornerRadius,
      highlighted: highlightedTasks.has(task.id),
      isCritical: criticalTaskIds.has(task.id),
      hasConflict: conflictTaskIds.has(task.id),
    };
  });

  const rowById = new Map(rows.map((row) => [row.id, row]));

  // Ordena saídas por rowIndex do destino e entradas por rowIndex da origem para evitar cruzamentos
  const outgoingBySource = new Map<string, TaskEdge[]>();
  const incomingByTarget = new Map<string, TaskEdge[]>();
  for (const edge of visibleEdges) {
    if (!rowById.has(edge.predecessorId) || !rowById.has(edge.successorId)) continue;
    const outList = outgoingBySource.get(edge.predecessorId) ?? [];
    outList.push(edge);
    outgoingBySource.set(edge.predecessorId, outList);

    const inList = incomingByTarget.get(edge.successorId) ?? [];
    inList.push(edge);
    incomingByTarget.set(edge.successorId, inList);
  }

  for (const list of outgoingBySource.values()) {
    list.sort((a, b) => (rowById.get(a.successorId)?.index ?? 0) - (rowById.get(b.successorId)?.index ?? 0));
  }
  for (const list of incomingByTarget.values()) {
    list.sort((a, b) => (rowById.get(a.predecessorId)?.index ?? 0) - (rowById.get(b.predecessorId)?.index ?? 0));
  }

  const connectors: GanttPdfConnector[] = [];
  const laneByBand = new Map<string, number>();

  for (const edge of visibleEdges) {
    const source = rowById.get(edge.predecessorId);
    const target = rowById.get(edge.successorId);
    if (!source || !target) continue;

    const outList = outgoingBySource.get(edge.predecessorId) ?? [edge];
    const inList = incomingByTarget.get(edge.successorId) ?? [edge];
    const outSlot = Math.max(0, outList.indexOf(edge));
    const inSlot = Math.max(0, inList.indexOf(edge));

    const bandKey = `${Math.min(source.index, target.index)}-${Math.max(source.index, target.index)}`;
    const laneIndex = laneByBand.get(bandKey) ?? 0;
    laneByBand.set(bandKey, laneIndex + 1);

    const key = edgeKey(edge);
    connectors.push({
      predecessorId: edge.predecessorId,
      successorId: edge.successorId,
      sourceShortId: source.shortId,
      targetShortId: target.shortId,
      points: buildConnectorPoints(source, target, {
        outSlot,
        outTotal: outList.length,
        inSlot,
        inTotal: inList.length,
        laneIndex,
        timelineMinX: timelineX,
        timelineMaxX: timelineX + timelineWidth,
      }),
      highlighted: highlightedEdges.has(key),
      isCritical: criticalEdgeKeys.has(key),
      conflict: scheduleConflict(source.endDate, target.startDate),
    });
  }

  // Garante que conectores críticos fiquem por último na lista (renderizados por cima)
  connectors.sort((a, b) => {
    const rank = (c: GanttPdfConnector) => (c.isCritical ? 3 : c.highlighted ? 2 : c.conflict ? 1 : 0);
    return rank(a) - rank(b);
  });

  const months = buildMonthSpans(fromDay, spanDays, timelineContentX, dayWidth, locale);
  const ticks: GanttPdfTick[] = [];
  for (let offset = 0; offset < spanDays; offset += tickStep) {
    const day = fromDay + offset;
    ticks.push({
      day,
      label: formatTaskDate(dayLabel(day)).slice(0, 5),
      x: Number((timelineContentX + offset * dayWidth).toFixed(2)),
    });
  }

  const tableHeight = headerTotalHeight + rows.length * GANTT_PDF_PAGE.rowHeight;
  const pageHeight = Number(
    Math.max(
      GANTT_PDF_PAGE.minHeight,
      tableY + tableHeight + GANTT_PDF_PAGE.marginBottom
    ).toFixed(2)
  );

  const taskUnit = isEn
    ? tasks.length === 1
      ? "task"
      : "tasks"
    : tasks.length === 1
      ? "tarefa"
      : "tarefas";
  const periodLabel = `${formatTaskDate(dayLabel(fromDay))} — ${formatTaskDate(dayLabel(toDay))} • ${tasks.length} ${taskUnit}`;

  return {
    pageCount: 1,
    pageWidth,
    pageHeight,
    title,
    periodLabel,
    criticalPathSummary,
    criticalSummaryY,
    banner,
    legendY,
    tableX,
    tableY,
    tableWidth,
    tableHeight,
    timelineX,
    timelineWidth,
    months,
    ticks,
    rows,
    connectors,
  };
}

/**
 * Gera um nome de arquivo sanitizado e padronizado para o PDF do Gantt.
 */
export function buildGanttPdfFilename(
  teamName?: string,
  date = new Date(),
  locale: AppLocale = "pt-BR"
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
  const prefix = locale === "en-US" ? "gantt-schedule" : "gantt";

  return `${prefix}-${slug}-${yyyy}-${mm}-${dd}.pdf`;
}
