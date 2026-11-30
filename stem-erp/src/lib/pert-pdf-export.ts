import type { jsPDF } from "jspdf";
import { getStoredLocale, type AppLocale } from "@/lib/i18n/locale-types";
import {
  resolveTranslatedPdfText,
  translatePdfTexts,
} from "@/lib/i18n/pdf-translate-client";
import { formatPertDays } from "@/lib/pert-engine";
import {
  buildPertPdfFilename,
  computePertPdfLayout,
  PERT_PDF_PAGE,
  PERT_PDF_PALETTE,
  type PertPdfEdgeLine,
  type PertPdfLayoutResult,
  type PertPdfNodeBox,
} from "@/lib/pert-pdf-layout";
import type { TaskEdge, TaskRecord } from "@/types/tasks";

export interface ExportPertPdfParams {
  tasks: readonly TaskRecord[];
  edges: readonly TaskEdge[];
  teamName?: string;
  highlightCriticalOnly?: boolean;
  locale?: AppLocale;
}

function truncateTextToWidth(doc: jsPDF, text: string, maxWidthMm: number): string {
  if (maxWidthMm <= 2) return "";
  if (doc.getTextWidth(text) <= maxWidthMm) return text;

  const ellipsis = "…";
  const ellipsisW = doc.getTextWidth(ellipsis);
  let result = text;
  while (result.length > 1 && doc.getTextWidth(result) + ellipsisW > maxWidthMm) {
    result = result.slice(0, -1);
  }
  return result.trimEnd() + ellipsis;
}

function drawChamferedBanner(
  doc: jsPDF,
  banner: PertPdfLayoutResult["banner"],
  title: string,
): void {
  const { x, y, width, height, chamfer } = banner;
  const c = Math.min(chamfer, width / 4, height / 2.2);

  doc.setFillColor(...PERT_PDF_PALETTE.headerFill);
  doc.setDrawColor(...PERT_PDF_PALETTE.headerStroke);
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
  doc.setTextColor(...PERT_PDF_PALETTE.headerText);
  doc.text(title, x + width / 2, y + height / 2 + 1.3, { align: "center" });
}

function drawKpiRow(
  doc: jsPDF,
  layout: PertPdfLayoutResult,
  locale: AppLocale,
): void {
  const isEn = locale === "en-US";
  const { summary } = layout;
  const durationDisplay = summary.hasThreePointEstimates
    ? `${formatPertDays(summary.projectDuration)} ± ${formatPertDays(summary.projectStdDev)} d`
    : `${formatPertDays(summary.projectDuration)} d`;

  const cards = [
    {
      label: isEn ? "Min. Duration (Te)" : "Prazo Mínimo (Te)",
      value: durationDisplay,
      isCritical: false,
    },
    {
      label: isEn ? "Critical Path" : "Caminho Crítico",
      value: `${summary.criticalTaskCount} / ${summary.totalTaskCount}`,
      isCritical: true,
    },
    {
      label: isEn ? "Max Slack" : "Maior Folga",
      value: `${formatPertDays(summary.maxSlack)} d`,
      isCritical: false,
    },
    {
      label: isEn ? "Parallel Width" : "Frentes Paralelas",
      value: String(summary.parallelMaxWidth),
      isCritical: false,
    },
  ];

  const startX = PERT_PDF_PAGE.marginX;
  const tableWidth = PERT_PDF_PAGE.widthMm - PERT_PDF_PAGE.marginX * 2;
  const gap = 4;
  const cardW = (tableWidth - gap * (cards.length - 1)) / cards.length;
  const cardH = 12;

  cards.forEach((card, index) => {
    const x = startX + index * (cardW + gap);
    const y = layout.kpiY;

    doc.setFillColor(...PERT_PDF_PALETTE.white);
    doc.setDrawColor(...PERT_PDF_PALETTE.gridBorder);
    doc.setLineWidth(0.28);
    doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.setTextColor(...PERT_PDF_PALETTE.labelMuted);
    doc.text(card.label, x + 3, y + 4.4, { align: "left" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(
      ...(card.isCritical ? PERT_PDF_PALETTE.criticalText : PERT_PDF_PALETTE.labelTitle),
    );
    doc.text(card.value, x + 3, y + 9.6, { align: "left" });
  });
}

function drawLegendRow(
  doc: jsPDF,
  layout: PertPdfLayoutResult,
  locale: AppLocale,
): void {
  const isEn = locale === "en-US";
  const y = layout.legendY;
  let cursorX = layout.canvas.x;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);

  // Critical path pill
  doc.setFillColor(...PERT_PDF_PALETTE.criticalHeaderFill);
  doc.setDrawColor(...PERT_PDF_PALETTE.criticalBorder);
  doc.setLineWidth(0.35);
  doc.roundedRect(cursorX, y - 2.7, 5.5, 3.4, 1.4, 1.4, "FD");
  doc.setTextColor(...PERT_PDF_PALETTE.criticalText);
  const criticalText = isEn ? "Critical path (slack 0)" : "Caminho crítico (folga 0)";
  doc.text(criticalText, cursorX + 7, y, { align: "left" });
  cursorX += 7 + doc.getTextWidth(criticalText) + 7;

  // Non-critical pill
  doc.setFillColor(...PERT_PDF_PALETTE.normalHeaderFill);
  doc.setDrawColor(...PERT_PDF_PALETTE.normalBorder);
  doc.roundedRect(cursorX, y - 2.7, 5.5, 3.4, 1.4, 1.4, "FD");
  doc.setTextColor(...PERT_PDF_PALETTE.labelTitle);
  const normalText = isEn ? "Activity with slack" : "Atividade com folga";
  doc.text(normalText, cursorX + 7, y, { align: "left" });

  // Team / subtitle on right
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...PERT_PDF_PALETTE.labelMuted);
  doc.text(layout.subtitle, layout.canvas.x + layout.canvas.width, y, { align: "right" });
}

function drawPertEdge(doc: jsPDF, edge: PertPdfEdgeLine): void {
  const color = edge.isCritical
    ? PERT_PDF_PALETTE.criticalBorder
    : edge.dimmed
      ? PERT_PDF_PALETTE.dimmedBorder
      : PERT_PDF_PALETTE.normalEdge;

  doc.setDrawColor(...color);
  doc.setFillColor(...color);
  doc.setLineWidth(edge.isCritical ? 0.55 : 0.3);

  const midX = edge.startX + Math.max(2.5, (edge.endX - edge.startX) / 2);
  doc.line(edge.startX, edge.startY, midX, edge.startY);
  doc.line(midX, edge.startY, midX, edge.endY);
  doc.line(midX, edge.endY, edge.endX - 1.4, edge.endY);

  // Arrowhead pointing right at (edge.endX, edge.endY)
  const arrowSize = edge.isCritical ? 1.5 : 1.2;
  doc.triangle(
    edge.endX,
    edge.endY,
    edge.endX - arrowSize * 1.4,
    edge.endY - arrowSize * 0.75,
    edge.endX - arrowSize * 1.4,
    edge.endY + arrowSize * 0.75,
    "F",
  );
}

function drawPertNode(
  doc: jsPDF,
  node: PertPdfNodeBox,
  translatedTitle: string,
  locale: AppLocale,
): void {
  const isEn = locale === "en-US";
  const { x, y, width, height } = node;
  const bandH = Math.min(6.8, height * 0.28);
  const colW = width / 3;

  const borderColor = node.isCritical
    ? PERT_PDF_PALETTE.criticalBorder
    : node.dimmed
      ? PERT_PDF_PALETTE.dimmedBorder
      : PERT_PDF_PALETTE.normalBorder;
  const headerFill = node.isCritical
    ? PERT_PDF_PALETTE.criticalHeaderFill
    : PERT_PDF_PALETTE.normalHeaderFill;
  const footerFill = node.isCritical
    ? PERT_PDF_PALETTE.criticalFooterFill
    : PERT_PDF_PALETTE.normalFooterFill;

  // Card background
  doc.setFillColor(...PERT_PDF_PALETTE.white);
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(node.isCritical ? 0.5 : 0.28);
  doc.roundedRect(x, y, width, height, 1.4, 1.4, "FD");

  // Top & bottom metric bands
  doc.setFillColor(...headerFill);
  doc.rect(x + 0.2, y + 0.2, width - 0.4, bandH, "F");

  doc.setFillColor(...footerFill);
  doc.rect(x + 0.2, y + height - bandH - 0.2, width - 0.4, bandH, "F");

  // Internal dividers
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.2);
  doc.line(x, y + bandH, x + width, y + bandH);
  doc.line(x, y + height - bandH, x + width, y + height - bandH);
  doc.line(x + colW, y, x + colW, y + bandH);
  doc.line(x + colW * 2, y, x + colW * 2, y + bandH);
  doc.line(x + colW, y + height - bandH, x + colW, y + height);
  doc.line(x + colW * 2, y + height - bandH, x + colW * 2, y + height);

  const labelFontSize = Math.max(4.6, Math.min(5.6, bandH * 0.72));
  const valueFontSize = Math.max(5.2, Math.min(6.4, bandH * 0.85));

  const topCells = [
    { label: "ES", value: node.esLabel },
    { label: node.durationHeader, value: node.durationLabel },
    { label: "EF", value: node.efLabel },
  ];

  topCells.forEach((cell, idx) => {
    const cx = x + colW * idx + colW / 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(labelFontSize);
    doc.setTextColor(...(node.dimmed ? PERT_PDF_PALETTE.dimmedText : PERT_PDF_PALETTE.labelMuted));
    doc.text(cell.label, cx, y + bandH * 0.42, { align: "center" });

    doc.setFontSize(valueFontSize);
    doc.setTextColor(...(node.dimmed ? PERT_PDF_PALETTE.dimmedText : PERT_PDF_PALETTE.labelTitle));
    doc.text(cell.value, cx, y + bandH * 0.86, { align: "center" });
  });

  // Center body: task title + sector
  const bodyCenterY = y + height / 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(Math.max(5.8, Math.min(7.2, height * 0.24)));
  doc.setTextColor(...(node.dimmed ? PERT_PDF_PALETTE.dimmedText : PERT_PDF_PALETTE.labelTitle));
  const fittedTitle = truncateTextToWidth(doc, translatedTitle, width - 3.6);
  doc.text(fittedTitle, x + 1.8, bodyCenterY - 0.5, { align: "left" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(Math.max(5, Math.min(6, height * 0.2)));
  doc.setTextColor(
    ...(node.isCritical
      ? PERT_PDF_PALETTE.criticalText
      : node.dimmed
        ? PERT_PDF_PALETTE.dimmedText
        : PERT_PDF_PALETTE.labelMuted),
  );
  const metaText = node.isCritical
    ? `${node.sectorLabel} · ${isEn ? "Critical" : "Crítica"}`
    : node.sectorLabel;
  doc.text(truncateTextToWidth(doc, metaText, width - 3.6), x + 1.8, bodyCenterY + 3.1, {
    align: "left",
  });

  const bottomCells = [
    { label: "LS", value: node.lsLabel },
    { label: isEn ? "Slack" : "Folga", value: node.slackLabel },
    { label: "LF", value: node.lfLabel },
  ];

  bottomCells.forEach((cell, idx) => {
    const cx = x + colW * idx + colW / 2;
    const bandTop = y + height - bandH;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(labelFontSize);
    doc.setTextColor(...(node.dimmed ? PERT_PDF_PALETTE.dimmedText : PERT_PDF_PALETTE.labelMuted));
    doc.text(cell.label, cx, bandTop + bandH * 0.42, { align: "center" });

    doc.setFontSize(valueFontSize);
    doc.setTextColor(
      ...(idx === 1 && node.isCritical
        ? PERT_PDF_PALETTE.criticalText
        : node.dimmed
          ? PERT_PDF_PALETTE.dimmedText
          : PERT_PDF_PALETTE.labelTitle),
    );
    doc.text(cell.value, cx, bandTop + bandH * 0.86, { align: "center" });
  });
}

function drawFooter(
  doc: jsPDF,
  pageNumber: number,
  pageCount: number,
  subtitle: string,
  formattedDate: string,
  locale: AppLocale,
): void {
  const isEn = locale === "en-US";
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const y = pageHeight - 7.5;

  doc.setDrawColor(...PERT_PDF_PALETTE.gridBorder);
  doc.setLineWidth(0.2);
  doc.line(PERT_PDF_PAGE.marginX, y - 3.5, pageWidth - PERT_PDF_PAGE.marginX, y - 3.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...PERT_PDF_PALETTE.labelMuted);
  doc.text(
    isEn
      ? `${subtitle} • PERT Network • Issued on ${formattedDate}`
      : `${subtitle} • Rede PERT • Emitido em ${formattedDate}`,
    PERT_PDF_PAGE.marginX,
    y,
    { align: "left" },
  );
  doc.text(
    isEn ? `Page ${pageNumber} of ${pageCount}` : `Página ${pageNumber} de ${pageCount}`,
    pageWidth - PERT_PDF_PAGE.marginX,
    y,
    { align: "right" },
  );
}

function drawSummaryTablePages(
  doc: jsPDF,
  layout: PertPdfLayoutResult,
  translations: ReadonlyMap<string, string>,
  locale: AppLocale,
): void {
  if (layout.tableRows.length === 0) return;

  const isEn = locale === "en-US";
  const startX = PERT_PDF_PAGE.marginX;
  const tableW = PERT_PDF_PAGE.widthMm - PERT_PDF_PAGE.marginX * 2;
  const rowH = 7.4;

  const cols = [
    { label: isEn ? "Activity" : "Atividade", width: 82, align: "left" as const },
    { label: isEn ? "Sector" : "Setor", width: 42, align: "left" as const },
    { label: "O / M / P", width: 26, align: "center" as const },
    { label: "Te", width: 18, align: "center" as const },
    { label: "ES", width: 16, align: "center" as const },
    { label: "EF", width: 16, align: "center" as const },
    { label: "LS", width: 16, align: "center" as const },
    { label: "LF", width: 16, align: "center" as const },
    { label: isEn ? "Slack" : "Folga", width: 19, align: "center" as const },
    { label: isEn ? "Path" : "Caminho", width: tableW - 251, align: "center" as const },
  ];

  const drawTableHeader = (y: number): number => {
    doc.setFillColor(...PERT_PDF_PALETTE.headerFill);
    doc.rect(startX, y, tableW, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(...PERT_PDF_PALETTE.headerText);

    let cx = startX;
    for (const col of cols) {
      const textX = col.align === "center" ? cx + col.width / 2 : cx + 2.5;
      doc.text(col.label, textX, y + 5.2, { align: col.align });
      cx += col.width;
    }
    return y + 8;
  };

  doc.addPage("a4", "landscape");
  drawChamferedBanner(doc, layout.tableBanner, layout.title);
  drawKpiRow(doc, layout, locale);
  let cursorY = drawTableHeader(layout.tableStartY);

  layout.tableRows.forEach((row, index) => {
    if (cursorY + rowH > PERT_PDF_PAGE.heightMm - 16) {
      doc.addPage("a4", "landscape");
      drawChamferedBanner(doc, layout.tableBanner, layout.title);
      cursorY = drawTableHeader(26);
    }

    const rowFill = row.isCritical
      ? PERT_PDF_PALETTE.criticalFooterFill
      : index % 2 === 0
        ? PERT_PDF_PALETTE.white
        : PERT_PDF_PALETTE.zebraFill;
    doc.setFillColor(...rowFill);
    doc.setDrawColor(...PERT_PDF_PALETTE.gridLine);
    doc.setLineWidth(0.18);
    doc.rect(startX, cursorY, tableW, rowH, "FD");

    const title = resolveTranslatedPdfText(row.title, translations, locale);
    const values = [
      title,
      row.sectorLabel,
      row.estimatesLabel,
      row.expectedLabel,
      row.esLabel,
      row.efLabel,
      row.lsLabel,
      row.lfLabel,
      row.slackLabel,
      row.isCritical ? (isEn ? "Critical" : "Crítico") : isEn ? "With slack" : "Com folga",
    ];

    let cx = startX;
    cols.forEach((col, colIdx) => {
      doc.setFont("helvetica", colIdx === 0 || (colIdx === 9 && row.isCritical) ? "bold" : "normal");
      doc.setFontSize(7.2);
      doc.setTextColor(
        ...(row.isCritical && (colIdx === 8 || colIdx === 9)
          ? PERT_PDF_PALETTE.criticalText
          : PERT_PDF_PALETTE.labelTitle),
      );
      const cellText = truncateTextToWidth(doc, values[colIdx] ?? "", col.width - 4);
      const textX = col.align === "center" ? cx + col.width / 2 : cx + 2.5;
      doc.text(cellText, textX, cursorY + 4.9, { align: col.align });
      cx += col.width;
    });

    cursorY += rowH;
  });
}

export async function exportPertToPdf({
  tasks,
  edges,
  teamName,
  highlightCriticalOnly = false,
  locale,
}: ExportPertPdfParams): Promise<{ filename: string }> {
  const activeLocale = locale ?? getStoredLocale();
  const layout = computePertPdfLayout({
    tasks,
    edges,
    teamName,
    highlightCriticalOnly,
    locale: activeLocale,
  });

  if (layout.hasCycle) {
    throw new Error(layout.cycleMessage ?? "Dependência circular detectada na rede PERT.");
  }

  if (layout.nodes.length === 0) {
    throw new Error("Não há atividades ativas para exportar no gráfico PERT.");
  }

  const { translations } = await translatePdfTexts(
    layout.nodes.map((node) => node.title),
    {
      locale: activeLocale,
      context: "PERT Network PDF (engineering and project management tasks)",
    },
  );

  const { jsPDF } = await import("jspdf");
  const isDiagramLandscape = layout.diagramPage.widthMm >= layout.diagramPage.heightMm;
  const doc = new jsPDF({
    orientation: isDiagramLandscape ? "landscape" : "portrait",
    unit: "mm",
    format: [layout.diagramPage.widthMm, layout.diagramPage.heightMm],
  });

  // Page 1: Apenas o Diagrama vetorial da Rede PERT (sem KPIs e sem cortes)
  drawChamferedBanner(doc, layout.banner, layout.title);
  drawLegendRow(doc, layout, activeLocale);

  // Canvas frame
  doc.setFillColor(...PERT_PDF_PALETTE.zebraFill);
  doc.setDrawColor(...PERT_PDF_PALETTE.gridBorder);
  doc.setLineWidth(0.3);
  doc.roundedRect(
    layout.canvas.x,
    layout.canvas.y,
    layout.canvas.width,
    layout.canvas.height,
    2,
    2,
    "FD",
  );

  // Draw non-critical edges first, then critical edges on top
  const nonCriticalEdges = layout.edges.filter((edge) => !edge.isCritical);
  const criticalEdges = layout.edges.filter((edge) => edge.isCritical);
  for (const edge of nonCriticalEdges) drawPertEdge(doc, edge);
  for (const edge of criticalEdges) drawPertEdge(doc, edge);

  // Draw nodes
  for (const node of layout.nodes) {
    const translatedTitle = resolveTranslatedPdfText(node.title, translations, activeLocale);
    drawPertNode(doc, node, translatedTitle, activeLocale);
  }

  // Page 2+: Tabela detalhada PERT (O/M/P, Te, ES, EF, LS, LF, Folga)
  drawSummaryTablePages(doc, layout, translations, activeLocale);

  const now = new Date();
  const formattedDate = now.toLocaleDateString(activeLocale === "en-US" ? "en-US" : "pt-BR");
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    drawFooter(doc, page, pageCount, layout.subtitle, formattedDate, activeLocale);
  }

  const filename = buildPertPdfFilename(teamName, now, activeLocale);
  doc.save(filename);
  return { filename };
}
