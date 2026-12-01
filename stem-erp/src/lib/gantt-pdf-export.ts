import type { jsPDF } from "jspdf";
import type { TaskStatus } from "@prisma/client";
import { getStoredLocale, type AppLocale } from "@/lib/i18n/locale-types";
import {
  resolveTranslatedPdfText,
  translatePdfTexts,
} from "@/lib/i18n/pdf-translate-client";
import { TASK_STATUS_LABELS, type TaskEdge, type TaskRecord, type TaskRisk } from "@/types/tasks";
import {
  buildGanttPdfFilename,
  computeGanttPdfLayout,
  GANTT_PDF_PAGE,
  GANTT_PDF_PALETTE,
  GANTT_PDF_STATUS_STYLES,
  type GanttPdfConnector,
  type GanttPdfLayoutResult,
} from "./gantt-pdf-layout";

export interface ExportGanttPdfParams {
  tasks: TaskRecord[];
  edges?: TaskEdge[];
  highlightedPath?: TaskRisk;
  teamName?: string;
  locale?: AppLocale;
}

const TASK_STATUS_LABELS_EN: Record<TaskStatus, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  DONE: "Completed",
  CANCELLED: "Cancelled",
};

function truncateTextToWidth(doc: jsPDF, text: string, maxWidthMm: number): string {
  if (maxWidthMm <= 2) return "";
  if (doc.getTextWidth(text) <= maxWidthMm) return text;

  const ellipsis = "…";
  const ellipsisWidth = doc.getTextWidth(ellipsis);
  let result = text;
  while (result.length > 1 && doc.getTextWidth(result) + ellipsisWidth > maxWidthMm) {
    result = result.slice(0, -1);
  }
  return result.trimEnd() + ellipsis;
}

function drawChamferedBanner(doc: jsPDF, layout: GanttPdfLayoutResult): void {
  const { x, y, width, height, chamfer } = layout.banner;
  const c = Math.min(chamfer, width / 4, height / 2.2);

  doc.setFillColor(...GANTT_PDF_PALETTE.headerFill);
  doc.setDrawColor(...GANTT_PDF_PALETTE.headerStroke);
  doc.setLineWidth(0.45);

  const vectors: [number, number][] = [
    [width - c, 0],
    [0, height - c],
    [-c, c],
    [-(width - c), 0],
    [0, -(height - c)],
    [c, -c],
  ];

  doc.lines(vectors, x + c, y, [1, 1], "FD", true);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...GANTT_PDF_PALETTE.headerText);
  doc.text(layout.title, x + width / 2, y + height / 2 + 1.3, { align: "center" });
}

function drawLegendRow(
  doc: jsPDF,
  layout: GanttPdfLayoutResult,
  locale: AppLocale
): void {
  const isEn = locale === "en-US";
  const statuses: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE", "CANCELLED"];
  let cursorX = layout.tableX;
  const y = layout.legendY;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);

  for (const status of statuses) {
    const style = GANTT_PDF_STATUS_STYLES[status];
    const label = isEn ? TASK_STATUS_LABELS_EN[status] : TASK_STATUS_LABELS[status];

    // Pílula arredondada de amostra de cor
    doc.setFillColor(...style.fill);
    doc.setDrawColor(...style.stroke);
    doc.setLineWidth(0.35);
    doc.roundedRect(cursorX, y - 2.9, 6.2, 3.8, 1.8, 1.8, "FD");

    doc.setTextColor(...GANTT_PDF_PALETTE.labelTitle);
    doc.text(label, cursorX + 7.8, y, { align: "left" });
    cursorX += 7.8 + doc.getTextWidth(label) + 6;
  }

  // Item de legenda do Caminho Crítico
  const criticalLabel = isEn ? "Critical path" : "Caminho crítico";
  doc.setDrawColor(...GANTT_PDF_PALETTE.connectorCritical);
  doc.setFillColor(...GANTT_PDF_PALETTE.connectorCritical);
  doc.setLineWidth(0.65);
  doc.line(cursorX, y - 1, cursorX + 5.2, y - 1);
  doc.triangle(cursorX + 6.4, y - 1, cursorX + 4.8, y - 2, cursorX + 4.8, y, "F");
  doc.setTextColor(...GANTT_PDF_PALETTE.connectorCritical);
  doc.text(criticalLabel, cursorX + 8.0, y, { align: "left" });

  // Período consolidado alinhado à direita
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...GANTT_PDF_PALETTE.mutedText);
  doc.text(layout.periodLabel, layout.tableX + layout.tableWidth, y, { align: "right" });

  // Faixa de resumo do Caminho Crítico (ex: Caminho crítico: A -> B -> D)
  if (layout.criticalPathSummary) {
    const barY = layout.criticalSummaryY - 3.6;
    doc.setFillColor(...GANTT_PDF_PALETTE.criticalRowFill);
    doc.setDrawColor(254, 202, 202);
    doc.setLineWidth(0.3);
    doc.roundedRect(layout.tableX, barY, layout.tableWidth, 5.4, 1.4, 1.4, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(...GANTT_PDF_PALETTE.connectorCritical);
    const summaryText = truncateTextToWidth(
      doc,
      layout.criticalPathSummary,
      layout.tableWidth - 6,
    );
    doc.text(summaryText, layout.tableX + 3, barY + 3.6, { align: "left" });
  }
}

function drawConnector(doc: jsPDF, connector: GanttPdfConnector): void {
  if (connector.points.length < 2) return;

  const isEmphasized = connector.isCritical || connector.conflict || connector.highlighted;
  const color =
    connector.isCritical || connector.conflict
      ? GANTT_PDF_PALETTE.connectorCritical
      : connector.highlighted
        ? GANTT_PDF_PALETTE.connectorHighlighted
        : GANTT_PDF_PALETTE.connector;

  // Halo branco sutil nos conectores críticos/destacados para separar visualmente cruzamentos
  if (isEmphasized) {
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(1.25);
    for (let i = 0; i < connector.points.length - 1; i += 1) {
      const p1 = connector.points[i];
      const p2 = connector.points[i + 1];
      doc.line(p1.x, p1.y, p2.x, p2.y);
    }
  }

  doc.setDrawColor(...color);
  doc.setFillColor(...color);
  doc.setLineWidth(connector.isCritical ? 0.62 : connector.highlighted || connector.conflict ? 0.5 : 0.34);

  for (let i = 0; i < connector.points.length - 1; i += 1) {
    const p1 = connector.points[i];
    const p2 = connector.points[i + 1];
    doc.line(p1.x, p1.y, p2.x, p2.y);
  }

  // Marcador circular na origem da seta para identificar de qual tarefa ela parte
  const start = connector.points[0];
  doc.circle(start.x, start.y, isEmphasized ? 0.72 : 0.52, "F");

  // Ponta de seta apontando para a borda esquerda da tarefa sucessora
  const end = connector.points[connector.points.length - 1];
  const arrowLen = isEmphasized ? 2.3 : 1.9;
  const arrowHalfH = isEmphasized ? 1.25 : 1.0;
  doc.triangle(
    end.x,
    end.y,
    end.x - arrowLen,
    end.y - arrowHalfH,
    end.x - arrowLen,
    end.y + arrowHalfH,
    "F"
  );
}

function drawPageFooter(
  doc: jsPDF,
  layout: GanttPdfLayoutResult,
  teamName: string | undefined,
  formattedDate: string,
  locale: AppLocale
): void {
  const isEn = locale === "en-US";
  const footerLineY = layout.pageHeight - 11.5;
  const footerTextY = layout.pageHeight - 7.5;

  doc.setDrawColor(214, 224, 238);
  doc.setLineWidth(0.25);
  doc.line(
    GANTT_PDF_PAGE.marginX,
    footerLineY,
    layout.pageWidth - GANTT_PDF_PAGE.marginX,
    footerLineY
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...GANTT_PDF_PALETTE.mutedText);

  const leftLabel = isEn
    ? `${teamName?.trim() || "Schedule"} • Gantt Chart • ${formattedDate}`
    : `${teamName?.trim() || "Cronograma"} • Diagrama de Gantt • ${formattedDate}`;
  doc.text(leftLabel, GANTT_PDF_PAGE.marginX, footerTextY, { align: "left" });
  doc.text(
    isEn ? "Page 1 of 1" : "Página 1 de 1",
    layout.pageWidth - GANTT_PDF_PAGE.marginX,
    footerTextY,
    {
      align: "right",
    }
  );
}

/**
 * Gera e dispara o download do PDF vetorial do Cronograma de Gantt em PÁGINA ÚNICA,
 * seguindo a identidade visual azul e amarelo da WBS com barras de curvas arredondadas.
 */
export async function exportGanttToPdf({
  tasks,
  edges = [],
  highlightedPath,
  teamName,
  locale,
}: ExportGanttPdfParams): Promise<{
  filename: string;
  pageCount: number;
  translationFallback?: boolean;
}> {
  const resolvedLocale = locale ?? getStoredLocale();
  const isEn = resolvedLocale === "en-US";

  if (tasks.length === 0) {
    throw new Error(
      isEn
        ? "There are no schedule tasks to export."
        : "Não há tarefas no cronograma para exportar."
    );
  }

  let localizedTasks = tasks;
  let translationFallback = false;

  if (isEn) {
    const translated = await translatePdfTexts(
      tasks.map((task) => task.title),
      {
        locale: resolvedLocale,
        context: "Gantt Schedule PDF (engineering and project management tasks)",
      }
    );
    translationFallback = translated.usedFallback;
    localizedTasks = tasks.map((task) => ({
      ...task,
      title: resolveTranslatedPdfText(
        task.title,
        translated.translations,
        resolvedLocale
      ),
    }));
  }

  const layout = computeGanttPdfLayout({
    tasks: localizedTasks,
    edges,
    highlightedPath,
    teamName,
    locale: resolvedLocale,
  });

  const { jsPDF: JsPdfCtor } = await import("jspdf");

  const orientation =
    layout.pageWidth >= layout.pageHeight ? "landscape" : "portrait";

  const doc = new JsPdfCtor({
    orientation,
    unit: "mm",
    format: [layout.pageWidth, layout.pageHeight],
    compress: true,
  });

  const now = new Date();
  const formattedDate = now.toLocaleDateString(resolvedLocale);

  // 1. Banner superior e legenda de status
  drawChamferedBanner(doc, layout);
  drawLegendRow(doc, layout, resolvedLocale);

  const headerTotalHeight =
    GANTT_PDF_PAGE.monthHeaderHeight + GANTT_PDF_PAGE.tickHeaderHeight;
  const rowsStartY = layout.tableY + headerTotalHeight;

  // 2. Cabeçalho da coluna esquerda ("Tarefa / Setor")
  doc.setFillColor(...GANTT_PDF_PALETTE.timelineMonthFill);
  doc.rect(
    layout.tableX,
    layout.tableY,
    GANTT_PDF_PAGE.labelColWidth,
    headerTotalHeight,
    "F"
  );
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.setTextColor(...GANTT_PDF_PALETTE.timelineHeaderText);
  doc.text(
    isEn ? "Task / Sector" : "Tarefa / Setor",
    layout.tableX + 3,
    layout.tableY + headerTotalHeight / 2 + 1,
    { align: "left" }
  );

  // 3. Faixa superior de Meses (Azul Marinho)
  doc.setFillColor(...GANTT_PDF_PALETTE.timelineMonthFill);
  doc.rect(
    layout.timelineX,
    layout.tableY,
    layout.timelineWidth,
    GANTT_PDF_PAGE.monthHeaderHeight,
    "F"
  );

  doc.setDrawColor(62, 110, 194);
  doc.setLineWidth(0.25);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);
  doc.setTextColor(...GANTT_PDF_PALETTE.timelineHeaderText);

  for (const month of layout.months) {
    doc.line(
      month.x,
      layout.tableY,
      month.x,
      layout.tableY + GANTT_PDF_PAGE.monthHeaderHeight
    );
    if (month.width >= 10) {
      doc.text(
        month.label,
        month.x + month.width / 2,
        layout.tableY + GANTT_PDF_PAGE.monthHeaderHeight / 2 + 1,
        { align: "center" }
      );
    }
  }

  // 4. Faixa de Datas / Ticks (Azul Principal)
  const tickHeaderY = layout.tableY + GANTT_PDF_PAGE.monthHeaderHeight;
  doc.setFillColor(...GANTT_PDF_PALETTE.timelineHeaderFill);
  doc.rect(
    layout.timelineX,
    tickHeaderY,
    layout.timelineWidth,
    GANTT_PDF_PAGE.tickHeaderHeight,
    "F"
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.setTextColor(...GANTT_PDF_PALETTE.timelineHeaderText);

  for (const tick of layout.ticks) {
    doc.setDrawColor(96, 145, 232);
    doc.setLineWidth(0.2);
    doc.line(tick.x, tickHeaderY, tick.x, tickHeaderY + GANTT_PDF_PAGE.tickHeaderHeight);
    doc.text(
      tick.label,
      tick.x + 1.2,
      tickHeaderY + GANTT_PDF_PAGE.tickHeaderHeight / 2 + 0.9,
      { align: "left" }
    );
  }

  // 5. Linhas zebra das tarefas + textos da coluna esquerda (com badge de ID curto)
  for (const row of layout.rows) {
    const bg = row.isCritical
      ? GANTT_PDF_PALETTE.criticalRowFill
      : row.index % 2 === 0
        ? GANTT_PDF_PALETTE.rowEvenFill
        : GANTT_PDF_PALETTE.rowOddFill;

    doc.setFillColor(...bg);
    doc.rect(
      layout.tableX,
      row.rowY,
      layout.tableWidth,
      GANTT_PDF_PAGE.rowHeight,
      "F"
    );

    // Linha divisória horizontal
    doc.setDrawColor(...GANTT_PDF_PALETTE.gridLine);
    doc.setLineWidth(0.22);
    doc.line(
      layout.tableX,
      row.rowY + GANTT_PDF_PAGE.rowHeight,
      layout.tableX + layout.tableWidth,
      row.rowY + GANTT_PDF_PAGE.rowHeight
    );

    // Badge de ID curto (A, B, C...) para rastreio rápido do caminho crítico
    const badgeW = 6.2;
    const badgeH = 4.6;
    const badgeX = layout.tableX + 2.4;
    const badgeY = row.rowY + (GANTT_PDF_PAGE.rowHeight - badgeH) / 2;
    if (row.isCritical) {
      doc.setFillColor(...GANTT_PDF_PALETTE.criticalBadgeFill);
      doc.setTextColor(...GANTT_PDF_PALETTE.criticalBadgeText);
    } else {
      doc.setFillColor(226, 232, 240);
      doc.setTextColor(...GANTT_PDF_PALETTE.labelTitle);
    }
    doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.1, 1.1, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.6);
    doc.text(row.shortId, badgeX + badgeW / 2, badgeY + 3.2, { align: "center" });

    // Título da tarefa e setor na coluna esquerda
    const textStartX = badgeX + badgeW + 2.2;
    const maxLabelWidth = GANTT_PDF_PAGE.labelColWidth - (badgeW + 7.2);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(
      ...(row.isCritical ? GANTT_PDF_PALETTE.connectorCritical : GANTT_PDF_PALETTE.labelTitle)
    );
    const truncatedTitle = truncateTextToWidth(doc, row.title, maxLabelWidth);
    doc.text(truncatedTitle, textStartX, row.rowY + 5.6, { align: "left" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.3);
    doc.setTextColor(...GANTT_PDF_PALETTE.labelMeta);
    const metaText = truncateTextToWidth(
      doc,
      `${row.sectorLabel} • ${formatTaskDateShort(row.startDate)}–${formatTaskDateShort(row.endDate)}`,
      maxLabelWidth
    );
    doc.text(metaText, textStartX, row.rowY + 10.4, { align: "left" });
  }

  // 6. Linhas de grade verticais da timeline
  doc.setDrawColor(...GANTT_PDF_PALETTE.gridLine);
  doc.setLineWidth(0.2);
  for (const tick of layout.ticks) {
    doc.line(tick.x, rowsStartY, tick.x, layout.tableY + layout.tableHeight);
  }

  // Divisória entre coluna de labels e timeline
  doc.setDrawColor(...GANTT_PDF_PALETTE.tableBorder);
  doc.setLineWidth(0.35);
  doc.line(
    layout.timelineX,
    layout.tableY,
    layout.timelineX,
    layout.tableY + layout.tableHeight
  );

  // 7. Conectores normais (atrás das barras)
  const normalConnectors = layout.connectors.filter(
    (c) => !c.isCritical && !c.highlighted && !c.conflict
  );
  const emphasizedConnectors = layout.connectors.filter(
    (c) => c.isCritical || c.highlighted || c.conflict
  );
  for (const connector of normalConnectors) {
    drawConnector(doc, connector);
  }

  // 8. Barras das Tasks com curvas arredondadas (roundedRect)
  for (const row of layout.rows) {
    const style = GANTT_PDF_STATUS_STYLES[row.status];
    const radius = Math.min(row.cornerRadius, row.barHeight / 2, row.barWidth / 2);

    // Anel externo amarelo ouro se pertencer ao caminho em destaque
    if (row.highlighted) {
      doc.setDrawColor(...GANTT_PDF_PALETTE.highlightRing);
      doc.setLineWidth(0.9);
      doc.roundedRect(
        row.barX - 0.6,
        row.barY - 0.6,
        row.barWidth + 1.2,
        row.barHeight + 1.2,
        radius + 0.5,
        radius + 0.5,
        "S"
      );
    }

    doc.setFillColor(...style.fill);
    doc.setDrawColor(
      ...(row.isCritical || row.hasConflict
        ? GANTT_PDF_PALETTE.connectorCritical
        : style.stroke)
    );
    doc.setLineWidth(row.isCritical || row.hasConflict ? 0.68 : style.strokeWidth);
    doc.roundedRect(
      row.barX,
      row.barY,
      row.barWidth,
      row.barHeight,
      radius,
      radius,
      "FD"
    );

    // Rótulo dentro da barra (ou à direita caso a barra seja muito estreita)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.1);
    const innerAvail = row.barWidth - 4.5;
    if (innerAvail >= 14) {
      doc.setTextColor(...style.text);
      const label = truncateTextToWidth(doc, row.title, innerAvail);
      doc.text(
        label,
        row.barX + 2.4,
        row.barY + row.barHeight / 2 + 0.9,
        { align: "left" }
      );
    } else {
      const rightSpace = layout.tableX + layout.tableWidth - (row.barX + row.barWidth) - 3;
      if (rightSpace >= 10) {
        doc.setTextColor(...GANTT_PDF_PALETTE.labelTitle);
        const label = truncateTextToWidth(doc, row.title, rightSpace);
        doc.text(
          label,
          row.barX + row.barWidth + 2,
          row.barY + row.barHeight / 2 + 0.9,
          { align: "left" }
        );
      }
    }
  }

  // 8b. Conectores do Caminho Crítico / Conflito / Destacados (por cima para leitura nítida)
  for (const connector of emphasizedConnectors) {
    drawConnector(doc, connector);
  }

  // 9. Borda externa limpa da tabela
  doc.setDrawColor(...GANTT_PDF_PALETTE.tableBorder);
  doc.setLineWidth(0.4);
  doc.rect(layout.tableX, layout.tableY, layout.tableWidth, layout.tableHeight, "S");

  // 10. Rodapé
  drawPageFooter(doc, layout, teamName, formattedDate, resolvedLocale);

  const filename = buildGanttPdfFilename(teamName, now, resolvedLocale);
  doc.save(filename);

  return { filename, pageCount: layout.pageCount, translationFallback };
}

function formatTaskDateShort(isoDate: string): string {
  const [, month, day] = isoDate.split("-");
  return `${day}/${month}`;
}
