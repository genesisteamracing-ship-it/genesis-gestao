import type { jsPDF } from "jspdf";
import { getStoredLocale, type AppLocale } from "@/lib/i18n/locale-types";
import type { DeliveryGroupScheduleRow } from "@/types/financial";
import {
  buildSectorExpenditureFilename,
  buildSectorExpenditurePdfData,
  formatSectorPdfCurrency,
  SECTOR_EXPENDITURE_PDF_COLORS,
  type SectorExpenditurePdfData,
} from "./sector-expenditure-pdf-layout";

export interface ExportSectorExpenditurePdfParams {
  schedule: DeliveryGroupScheduleRow[];
  teamName?: string;
  seasonLabel?: string;
  locale?: AppLocale;
}

const PAGE_WIDTH = 297; // A4 Paisagem (mm)
const PAGE_HEIGHT = 210;
const MARGIN_X = 14;
const MARGIN_TOP = 10;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 269mm

function drawPageHeader(
  doc: jsPDF,
  data: SectorExpenditurePdfData,
  locale: AppLocale
): number {
  const isEn = locale === "en-US";
  const bannerY = MARGIN_TOP;
  const bannerH = 16.5;
  const splitTopX = MARGIN_X + CONTENT_WIDTH * 0.74;
  const splitBottomX = splitTopX - 9;

  // Bloco direito (Amarelo Ouro Gênesis)
  doc.setFillColor(...SECTOR_EXPENDITURE_PDF_COLORS.brandYellow);
  doc.rect(MARGIN_X, bannerY, CONTENT_WIDTH, bannerH, "F");

  // Polígono esquerdo (Azul Gênesis com corte diagonal)
  doc.setFillColor(...SECTOR_EXPENDITURE_PDF_COLORS.brandBlue);
  const blueVectors: [number, number][] = [
    [splitTopX - MARGIN_X, 0],
    [splitBottomX - splitTopX, bannerH],
    [-(splitBottomX - MARGIN_X), 0],
    [0, -bannerH],
  ];
  doc.lines(blueVectors, MARGIN_X, bannerY, [1, 1], "F", true);

  // Título em Amarelo sobre o Azul (esquerda)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.brandYellow);
  doc.text(data.bannerTitle, MARGIN_X + 4, bannerY + 7.4, { align: "left" });

  // Equipe em Branco sobre o Azul (esquerda)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.white);
  doc.text(
    `${isEn ? "Team" : "Equipe"}: ${data.teamDisplayName.toUpperCase()}`,
    MARGIN_X + 4,
    bannerY + 13.4,
    { align: "left" }
  );

  // Marca "GÊNESIS" sobre o Amarelo (direita)
  const yellowCenterX =
    splitTopX + (MARGIN_X + CONTENT_WIDTH - splitTopX) / 2 + 1;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.brandNavy);
  doc.text("GÊNESIS", yellowCenterX, bannerY + 8.5, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.text(
    isEn ? "FINANCIAL MANAGEMENT" : "GESTÃO FINANCEIRA",
    yellowCenterX,
    bannerY + 13.1,
    { align: "center" }
  );

  // Linha de metadados executivos
  const metaY = bannerY + bannerH + 5;
  doc.setFontSize(8);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
  doc.text(isEn ? "Season:" : "Temporada:", MARGIN_X, metaY);
  doc.setFont("helvetica", "normal");
  doc.text(data.seasonLabel, MARGIN_X + (isEn ? 14 : 19), metaY);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
  doc.text(isEn ? "Estimate:" : "Planejado:", MARGIN_X + 92, metaY);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.brandBlue);
  doc.text(
    formatSectorPdfCurrency(data.totalPlannedCents, locale),
    MARGIN_X + (isEn ? 109 : 110),
    metaY
  );

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
  doc.text(isEn ? "Real:" : "Realizado:", MARGIN_X + 162, metaY);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.brandNavy);
  doc.text(
    formatSectorPdfCurrency(data.totalRealizedCents, locale),
    MARGIN_X + (isEn ? 173 : 180),
    metaY
  );

  doc.setFont("helvetica", "bold");
  doc.setTextColor(
    ...(data.totalVarianceCents < 0
      ? SECTOR_EXPENDITURE_PDF_COLORS.negativeValue
      : SECTOR_EXPENDITURE_PDF_COLORS.brandNavy)
  );
  doc.text(
    `${isEn ? "Execution" : "Execução"}: ${data.totalExecutionPercentage}%`,
    MARGIN_X + CONTENT_WIDTH,
    metaY,
    { align: "right" }
  );

  return metaY + 4;
}

function drawGroupedBarChart(
  doc: jsPDF,
  data: SectorExpenditurePdfData,
  startY: number,
  locale: AppLocale
): number {
  const chartTitleY = startY + 3.5;

  // Título do gráfico no canto superior esquerdo (estilo LEAF1)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
  doc.text(data.chartTitle, MARGIN_X, chartTitleY, { align: "left" });

  // Legenda centralizada no topo do gráfico
  const legendY = chartTitleY + 5.5;
  const centerX = MARGIN_X + CONTENT_WIDTH / 2;
  const swatchSize = 3.2;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  const plannedLabelWidth = doc.getTextWidth(data.legendPlannedLabel);
  const realizedLabelWidth = doc.getTextWidth(data.legendRealizedLabel);
  const legendGap = 10;
  const totalLegendWidth =
    swatchSize + 2 + plannedLabelWidth + legendGap + swatchSize + 2 + realizedLabelWidth;
  const legendStartX = centerX - totalLegendWidth / 2;

  // Swatch Planejado (Azul Gênesis)
  doc.setFillColor(...SECTOR_EXPENDITURE_PDF_COLORS.plannedBar);
  doc.roundedRect(legendStartX, legendY - 2.6, swatchSize, swatchSize, 0.5, 0.5, "F");
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
  doc.text(data.legendPlannedLabel, legendStartX + swatchSize + 2, legendY);

  // Swatch Realizado (Amarelo Ouro Gênesis)
  const secondLegendX = legendStartX + swatchSize + 2 + plannedLabelWidth + legendGap;
  doc.setFillColor(...SECTOR_EXPENDITURE_PDF_COLORS.realizedBar);
  doc.setDrawColor(...SECTOR_EXPENDITURE_PDF_COLORS.realizedBarStroke);
  doc.setLineWidth(0.25);
  doc.roundedRect(secondLegendX, legendY - 2.6, swatchSize, swatchSize, 0.5, 0.5, "FD");
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
  doc.text(data.legendRealizedLabel, secondLegendX + swatchSize + 2, legendY);

  // Área de plotagem do gráfico
  const plotLeft = MARGIN_X + 32;
  const plotRight = MARGIN_X + CONTENT_WIDTH - 4;
  const plotTop = legendY + 6.5;
  const plotHeight = 76;
  const plotBottom = plotTop + plotHeight;
  const plotWidth = plotRight - plotLeft;

  // Rótulo vertical do eixo Y (GASTO / EXPENDITURE)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
  doc.text(data.yAxisLabel, MARGIN_X + 3.5, plotTop + plotHeight / 2, {
    angle: 90,
    align: "center",
  });

  // Linhas horizontais de grade e rótulos do eixo Y
  for (let i = 0; i < data.yAxisTicksCents.length; i += 1) {
    const tickCents = data.yAxisTicksCents[i];
    const ratio = data.yAxisMaxCents > 0 ? tickCents / data.yAxisMaxCents : 0;
    const y = plotBottom - ratio * plotHeight;
    const isZero = i === 0;

    doc.setDrawColor(
      ...(isZero
        ? SECTOR_EXPENDITURE_PDF_COLORS.axisLine
        : SECTOR_EXPENDITURE_PDF_COLORS.gridLine)
    );
    doc.setLineWidth(isZero ? 0.45 : 0.25);
    doc.line(plotLeft, y, plotRight, y);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
    doc.text(formatSectorPdfCurrency(tickCents, locale), plotLeft - 2.5, y + 1.1, {
      align: "right",
    });
  }

  // Barras agrupadas por setor
  const count = Math.max(1, data.items.length);
  const slotWidth = plotWidth / count;
  const pairGap = 1.4;
  const barWidth = Math.min(13.5, Math.max(6, (slotWidth * 0.56 - pairGap) / 2));

  for (let i = 0; i < data.items.length; i += 1) {
    const item = data.items[i];
    const slotCenterX = plotLeft + slotWidth * i + slotWidth / 2;
    const plannedX = slotCenterX - pairGap / 2 - barWidth;
    const realizedX = slotCenterX + pairGap / 2;

    const plannedHeight =
      data.yAxisMaxCents > 0
        ? (item.plannedCents / data.yAxisMaxCents) * plotHeight
        : 0;
    const realizedHeight =
      data.yAxisMaxCents > 0
        ? (item.realizedCents / data.yAxisMaxCents) * plotHeight
        : 0;

    // Barra Planejado (Azul Gênesis)
    if (plannedHeight > 0.2) {
      const y = plotBottom - plannedHeight;
      doc.setFillColor(...SECTOR_EXPENDITURE_PDF_COLORS.plannedBar);
      doc.roundedRect(plannedX, y, barWidth, plannedHeight, 0.8, 0.8, "F");
      // Base reta encostada no eixo X
      if (plannedHeight > 1.2) {
        doc.rect(plannedX, plotBottom - 1.2, barWidth, 1.2, "F");
      }
    }

    // Barra Realizado (Amarelo Ouro Gênesis)
    if (realizedHeight > 0.2) {
      const y = plotBottom - realizedHeight;
      doc.setFillColor(...SECTOR_EXPENDITURE_PDF_COLORS.realizedBar);
      doc.setDrawColor(...SECTOR_EXPENDITURE_PDF_COLORS.realizedBarStroke);
      doc.setLineWidth(0.25);
      doc.roundedRect(realizedX, y, barWidth, realizedHeight, 0.8, 0.8, "FD");
      if (realizedHeight > 1.2) {
        doc.setFillColor(...SECTOR_EXPENDITURE_PDF_COLORS.realizedBar);
        doc.rect(realizedX + 0.15, plotBottom - 1.2, barWidth - 0.3, 1.05, "F");
      }
    }

    // Rótulo do setor abaixo do eixo X (quebrado em até 2 linhas)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
    const wrappedLabel = doc.splitTextToSize(
      item.axisLabel,
      Math.max(18, slotWidth - 4)
    ) as string[];
    const lines = wrappedLabel.slice(0, 2);
    lines.forEach((line, lineIdx) => {
      doc.text(line, slotCenterX, plotBottom + 4.5 + lineIdx * 3.3, {
        align: "center",
      });
    });
  }

  // Rótulo do eixo X (SETOR / SECTOR)
  const xAxisTitleY = plotBottom + 13.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
  doc.text(data.xAxisLabel, plotLeft + plotWidth / 2, xAxisTitleY, {
    align: "center",
  });

  return xAxisTitleY + 4.5;
}

function drawSummaryTable(
  doc: jsPDF,
  data: SectorExpenditurePdfData,
  startY: number,
  locale: AppLocale
): void {
  const isEn = locale === "en-US";
  const colSector = MARGIN_X + 2.5;
  const colPlanned = MARGIN_X + 132;
  const colRealized = MARGIN_X + 178;
  const colVariance = MARGIN_X + 224;
  const colExec = MARGIN_X + CONTENT_WIDTH - 2.5;

  // Cabeçalho da tabela resumo
  const headerH = 6.2;
  doc.setFillColor(...SECTOR_EXPENDITURE_PDF_COLORS.summaryHeaderBg);
  doc.rect(MARGIN_X, startY, CONTENT_WIDTH, headerH, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.brandNavy);
  doc.text(isEn ? "Sector" : "Setor", colSector, startY + 4.2, { align: "left" });
  doc.text(isEn ? "Estimate" : "Planejado", colPlanned, startY + 4.2, {
    align: "right",
  });
  doc.text(isEn ? "Real" : "Realizado", colRealized, startY + 4.2, {
    align: "right",
  });
  doc.text(isEn ? "Variance" : "Variação", colVariance, startY + 4.2, {
    align: "right",
  });
  doc.text(isEn ? "Execution" : "Execução", colExec, startY + 4.2, {
    align: "right",
  });

  let cursorY = startY + headerH;
  const rowH = 5.4;

  data.items.forEach((item, idx) => {
    doc.setFillColor(
      ...(idx % 2 === 0
        ? SECTOR_EXPENDITURE_PDF_COLORS.rowEvenBg
        : SECTOR_EXPENDITURE_PDF_COLORS.rowOddBg)
    );
    doc.rect(MARGIN_X, cursorY, CONTENT_WIDTH, rowH, "F");

    doc.setDrawColor(...SECTOR_EXPENDITURE_PDF_COLORS.dividerLine);
    doc.setLineWidth(0.15);
    doc.line(MARGIN_X, cursorY + rowH, MARGIN_X + CONTENT_WIDTH, cursorY + rowH);

    const textY = cursorY + 3.8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
    doc.text(item.label, colSector, textY, { align: "left" });

    doc.setFont("helvetica", "normal");
    doc.text(
      formatSectorPdfCurrency(item.plannedCents, locale),
      colPlanned,
      textY,
      { align: "right" }
    );
    doc.text(
      formatSectorPdfCurrency(item.realizedCents, locale),
      colRealized,
      textY,
      { align: "right" }
    );

    doc.setFont("helvetica", "bold");
    doc.setTextColor(
      ...(item.varianceCents < 0
        ? SECTOR_EXPENDITURE_PDF_COLORS.negativeValue
        : SECTOR_EXPENDITURE_PDF_COLORS.positiveValue)
    );
    doc.text(
      formatSectorPdfCurrency(item.varianceCents, locale),
      colVariance,
      textY,
      { align: "right" }
    );

    doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textPrimary);
    doc.text(`${item.executionPercentage}%`, colExec, textY, { align: "right" });

    cursorY += rowH;
  });

  // Linha Total Geral
  const totalH = 6.5;
  doc.setFillColor(...SECTOR_EXPENDITURE_PDF_COLORS.summaryTotalBg);
  doc.rect(MARGIN_X, cursorY, CONTENT_WIDTH, totalH, "F");
  doc.setDrawColor(...SECTOR_EXPENDITURE_PDF_COLORS.brandBlue);
  doc.setLineWidth(0.35);
  doc.line(MARGIN_X, cursorY, MARGIN_X + CONTENT_WIDTH, cursorY);

  const totalTextY = cursorY + 4.4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.brandNavy);
  doc.text(isEn ? "GRAND TOTAL" : "TOTAL GERAL", colSector, totalTextY, {
    align: "left",
  });
  doc.text(
    formatSectorPdfCurrency(data.totalPlannedCents, locale),
    colPlanned,
    totalTextY,
    { align: "right" }
  );
  doc.text(
    formatSectorPdfCurrency(data.totalRealizedCents, locale),
    colRealized,
    totalTextY,
    { align: "right" }
  );
  doc.setTextColor(
    ...(data.totalVarianceCents < 0
      ? SECTOR_EXPENDITURE_PDF_COLORS.negativeValue
      : SECTOR_EXPENDITURE_PDF_COLORS.brandNavy)
  );
  doc.text(
    formatSectorPdfCurrency(data.totalVarianceCents, locale),
    colVariance,
    totalTextY,
    { align: "right" }
  );
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.brandNavy);
  doc.text(`${data.totalExecutionPercentage}%`, colExec, totalTextY, {
    align: "right",
  });
}

function drawFooter(
  doc: jsPDF,
  data: SectorExpenditurePdfData,
  locale: AppLocale
): void {
  const isEn = locale === "en-US";
  const footerY = PAGE_HEIGHT - 8;
  const generatedAt = new Date().toLocaleDateString(
    isEn ? "en-US" : "pt-BR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }
  );

  doc.setDrawColor(...SECTOR_EXPENDITURE_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.2);
  doc.line(MARGIN_X, footerY - 3.5, MARGIN_X + CONTENT_WIDTH, footerY - 3.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...SECTOR_EXPENDITURE_PDF_COLORS.textSecondary);
  doc.text(
    isEn
      ? `Generated on ${generatedAt} • ${data.teamDisplayName} • Financial Control`
      : `Gerado em ${generatedAt} • ${data.teamDisplayName} • Controle Financeiro`,
    MARGIN_X,
    footerY,
    { align: "left" }
  );
  doc.text(isEn ? "Page 1 of 1" : "Página 1 de 1", MARGIN_X + CONTENT_WIDTH, footerY, {
    align: "right",
  });
}

export async function exportSectorExpenditurePdf({
  schedule,
  teamName,
  seasonLabel,
  locale,
}: ExportSectorExpenditurePdfParams): Promise<boolean> {
  if (schedule.length === 0) return false;

  const resolvedLocale = locale ?? getStoredLocale();
  const data = buildSectorExpenditurePdfData({
    schedule,
    teamName,
    seasonLabel,
    locale: resolvedLocale,
  });

  const { jsPDF: JsPdfConstructor } = await import("jspdf");
  const doc = new JsPdfConstructor({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const afterHeaderY = drawPageHeader(doc, data, resolvedLocale);
  const afterChartY = drawGroupedBarChart(doc, data, afterHeaderY, resolvedLocale);
  drawSummaryTable(doc, data, afterChartY, resolvedLocale);
  drawFooter(doc, data, resolvedLocale);

  const filename = buildSectorExpenditureFilename(
    data.teamDisplayName,
    new Date(),
    resolvedLocale
  );
  doc.save(filename);
  return true;
}
