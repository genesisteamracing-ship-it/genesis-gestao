import type { jsPDF } from "jspdf";
import { getStoredLocale, type AppLocale } from "@/lib/i18n/locale-types";
import {
  resolveTranslatedPdfText,
  translatePdfTexts,
} from "@/lib/i18n/pdf-translate-client";
import type { BudgetResourceDTO } from "@/types/financial";
import {
  buildResourceManagementData,
  buildResourceManagementFilename,
  RESOURCE_MANAGEMENT_PDF_COLORS,
  type ResourceManagementPdfData,
  type ResourceManagementRow,
} from "./resource-management-pdf-layout";
import { formatCurrencyBRL } from "./financial-statement-pdf-layout";

export interface ExportResourceManagementPdfParams {
  resources: BudgetResourceDTO[];
  teamName?: string;
  seasonLabel?: string;
  monthLabels?: Record<number, string>;
  locale?: AppLocale;
}

const PAGE_WIDTH = 210; // A4 Retrato (mm)
const PAGE_HEIGHT = 297;
const MARGIN_X = 12;
const MARGIN_TOP = 10;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 186mm
const CONTENT_BOTTOM = PAGE_HEIGHT - 16; // 281mm

const COL_X = {
  name: MARGIN_X + 2,
  strategy: MARGIN_X + 74,
  partnerOrMethod: MARGIN_X + 114,
  amountRight: MARGIN_X + CONTENT_WIDTH - 2,
} as const;

const COL_WIDTH = {
  name: 69,
  strategy: 37,
  partnerOrMethod: 44,
} as const;

function drawPageHeader(
  doc: jsPDF,
  data: ResourceManagementPdfData,
  locale: AppLocale
): number {
  const isEn = locale === "en-US";
  const bannerY = MARGIN_TOP;
  const bannerH = 16.5;
  const splitTopX = MARGIN_X + CONTENT_WIDTH * 0.72;
  const splitBottomX = splitTopX - 8.5;

  // Bloco direito (Amarelo Ouro Gênesis)
  doc.setFillColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandYellow);
  doc.rect(MARGIN_X, bannerY, CONTENT_WIDTH, bannerH, "F");

  // Polígono esquerdo (Azul Gênesis com corte diagonal)
  doc.setFillColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandBlue);
  const blueVectors: [number, number][] = [
    [splitTopX - MARGIN_X, 0],
    [splitBottomX - splitTopX, bannerH],
    [-(splitBottomX - MARGIN_X), 0],
    [0, -bannerH],
  ];
  doc.lines(blueVectors, MARGIN_X, bannerY, [1, 1], "F", true);

  // Título em Amarelo sobre o Azul (esquerda)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandYellow);
  doc.text(
    isEn ? "Resource Management" : "Gestão de Recursos",
    MARGIN_X + 3.5,
    bannerY + 7.2,
    { align: "left" }
  );

  // Nome da Equipe em Branco sobre o Azul (esquerda)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.white);
  doc.text(
    `${isEn ? "Team" : "Equipe"}: ${data.teamDisplayName.toUpperCase()}`,
    MARGIN_X + 3.5,
    bannerY + 13.4,
    { align: "left" }
  );

  // Marca "GÊNESIS" sobre o Amarelo (direita)
  const yellowCenterX =
    splitTopX + (MARGIN_X + CONTENT_WIDTH - splitTopX) / 2 + 1;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandNavy);
  doc.text("GÊNESIS", yellowCenterX, bannerY + 8.6, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text(
    isEn ? "RESOURCE MANAGEMENT" : "GESTÃO DE RECURSOS",
    yellowCenterX,
    bannerY + 13,
    { align: "center" }
  );

  // Metadados enxutos
  const metaY = bannerY + bannerH + 4.8;
  doc.setFontSize(7.8);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);

  doc.setFont("helvetica", "bold");
  doc.text(isEn ? "Scope:" : "Escopo:", MARGIN_X, metaY);
  doc.setFont("helvetica", "normal");
  doc.text(data.scopeLabel, MARGIN_X + 12.5, metaY);

  doc.setFont("helvetica", "bold");
  doc.text(isEn ? "Total:" : "Total:", MARGIN_X + 86, metaY);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandNavy);
  doc.text(formatCurrencyBRL(data.totalPlannedCents), MARGIN_X + 96, metaY);

  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);
  doc.text(
    `${data.resourceCount} ${
      isEn
        ? data.resourceCount === 1
          ? "resource"
          : "resources"
        : data.resourceCount === 1
          ? "recurso"
          : "recursos"
    }`,
    MARGIN_X + CONTENT_WIDTH,
    metaY,
    { align: "right" }
  );

  // Cabeçalho da tabela: NOME | ESTRATÉGIA | PARCEIRO OU MÉTODO | VALOR
  const tableHeaderY = metaY + 4;
  const tableHeaderH = 7;
  doc.setFillColor(...RESOURCE_MANAGEMENT_PDF_COLORS.sectionBarBg);
  doc.rect(MARGIN_X, tableHeaderY, CONTENT_WIDTH, tableHeaderH, "F");

  const headerTextY = tableHeaderY + 4.7;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandBlue);

  doc.text(isEn ? "NAME" : "NOME", COL_X.name, headerTextY, { align: "left" });
  doc.text(isEn ? "STRATEGY" : "ESTRATÉGIA", COL_X.strategy, headerTextY, {
    align: "left",
  });
  doc.text(
    isEn ? "PARTNER OR METHOD" : "PARCEIRO OU MÉTODO",
    COL_X.partnerOrMethod,
    headerTextY,
    { align: "left" }
  );
  doc.text(isEn ? "AMOUNT" : "VALOR", COL_X.amountRight, headerTextY, {
    align: "right",
  });

  const headerBottomY = tableHeaderY + tableHeaderH;
  doc.setDrawColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandBlue);
  doc.setLineWidth(0.35);
  doc.line(MARGIN_X, headerBottomY, MARGIN_X + CONTENT_WIDTH, headerBottomY);

  return headerBottomY;
}

function measureRow(
  doc: jsPDF,
  row: ResourceManagementRow
): {
  height: number;
  nameLines: string[];
  strategyLines: string[];
  partnerLines: string[];
} {
  if (row.kind === "FINAL_TOTAL") {
    return {
      height: 7.8,
      nameLines: [row.name],
      strategyLines: [],
      partnerLines: [],
    };
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  const nameLines = doc.splitTextToSize(row.name, COL_WIDTH.name) as string[];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  const strategyLines = doc.splitTextToSize(
    row.strategyLabel,
    COL_WIDTH.strategy
  ) as string[];

  const partnerLines = doc.splitTextToSize(
    row.partnerOrMethod,
    COL_WIDTH.partnerOrMethod
  ) as string[];

  const maxLines = Math.max(
    nameLines.length,
    strategyLines.length,
    partnerLines.length
  );
  const height = Math.max(7.6, maxLines * 3.6 + 3.2);

  return { height, nameLines, strategyLines, partnerLines };
}

function drawRow(
  doc: jsPDF,
  row: ResourceManagementRow,
  y: number,
  rowIndex: number,
  measured: ReturnType<typeof measureRow>
): void {
  const { height, nameLines, strategyLines, partnerLines } = measured;

  if (row.kind === "FINAL_TOTAL") {
    doc.setFillColor(...RESOURCE_MANAGEMENT_PDF_COLORS.finalBalanceBg);
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, height, "F");

    doc.setDrawColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandBlue);
    doc.setLineWidth(0.4);
    doc.line(MARGIN_X, y + height, MARGIN_X + CONTENT_WIDTH, y + height);

    const baselineY = y + height / 2 + 1.2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);
    doc.text(row.name, COL_X.name, baselineY, { align: "left" });

    doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.positiveValue);
    doc.text(row.amountFormatted, COL_X.amountRight, baselineY, {
      align: "right",
    });
    return;
  }

  const bg =
    rowIndex % 2 === 0
      ? RESOURCE_MANAGEMENT_PDF_COLORS.rowEvenBg
      : RESOURCE_MANAGEMENT_PDF_COLORS.rowOddBg;
  doc.setFillColor(...bg);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, height, "F");

  doc.setDrawColor(...RESOURCE_MANAGEMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.2);
  doc.line(MARGIN_X, y + height, MARGIN_X + CONTENT_WIDTH, y + height);

  const firstBaselineY = y + 4.4;

  // NOME
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);
  nameLines.forEach((line, idx) => {
    doc.text(line, COL_X.name, firstBaselineY + idx * 3.6, { align: "left" });
  });

  // ESTRATÉGIA
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandBlue);
  strategyLines.forEach((line, idx) => {
    doc.text(line, COL_X.strategy, firstBaselineY + idx * 3.6, {
      align: "left",
    });
  });

  // PARCEIRO OU MÉTODO
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);
  partnerLines.forEach((line, idx) => {
    doc.text(line, COL_X.partnerOrMethod, firstBaselineY + idx * 3.6, {
      align: "left",
    });
  });

  // VALOR
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.positiveValue);
  doc.text(row.amountFormatted, COL_X.amountRight, firstBaselineY, {
    align: "right",
  });
}

function drawPageFooter(
  doc: jsPDF,
  pageNumber: number,
  pageCount: number,
  teamName: string,
  formattedDate: string,
  locale: AppLocale
): void {
  const isEn = locale === "en-US";
  const lineY = PAGE_HEIGHT - 11;
  const textY = PAGE_HEIGHT - 7;

  doc.setDrawColor(...RESOURCE_MANAGEMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.25);
  doc.line(MARGIN_X, lineY, MARGIN_X + CONTENT_WIDTH, lineY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandNavy);
  doc.text(
    isEn
      ? `${teamName} • Resource Management • Issued on ${formattedDate}`
      : `${teamName} • Gestão de Recursos • Emitido em ${formattedDate}`,
    MARGIN_X,
    textY,
    { align: "left" }
  );
  doc.text(
    isEn
      ? `Page ${pageNumber} of ${pageCount}`
      : `Página ${pageNumber} de ${pageCount}`,
    MARGIN_X + CONTENT_WIDTH,
    textY,
    { align: "right" }
  );
}

/**
 * Gera e dispara o download do Relatório de Gestão de Recursos em PDF (A4 Retrato),
 * com tabela direta: NOME | ESTRATÉGIA | PARCEIRO OU MÉTODO | VALOR.
 */
export async function exportResourceManagementToPdf({
  resources,
  teamName,
  seasonLabel,
  monthLabels,
  locale,
}: ExportResourceManagementPdfParams): Promise<{
  filename: string;
  pageCount: number;
  translationFallback?: boolean;
  translationFallbackReason?: string;
}> {
  const resolvedLocale = locale ?? getStoredLocale();
  const isEn = resolvedLocale === "en-US";

  if (resources.length === 0) {
    throw new Error(
      isEn
        ? "There are no resources to export."
        : "Não há recursos planejados para exportar."
    );
  }

  let localizedResources = resources;
  let localizedSeasonLabel = seasonLabel;
  let translationFallback = false;
  let translationFallbackReason: string | undefined;

  if (isEn) {
    const dynamicTexts: Array<string | undefined> = resources.flatMap((r) => [
      r.resourceName,
      r.ownFundsMethodName ?? undefined,
    ]);
    if (seasonLabel) {
      dynamicTexts.push(seasonLabel);
    }

    const translated = await translatePdfTexts(dynamicTexts, {
      locale: resolvedLocale,
      context:
        "Resource Management PDF (resource names and own funds acquisition methods)",
    });
    translationFallback = translated.usedFallback;
    translationFallbackReason = translated.reason;

    localizedResources = resources.map((r) => ({
      ...r,
      resourceName: resolveTranslatedPdfText(
        r.resourceName,
        translated.translations,
        resolvedLocale
      ),
      ownFundsMethodName: r.ownFundsMethodName
        ? resolveTranslatedPdfText(
            r.ownFundsMethodName,
            translated.translations,
            resolvedLocale
          )
        : r.ownFundsMethodName,
    }));

    if (seasonLabel) {
      localizedSeasonLabel = resolveTranslatedPdfText(
        seasonLabel,
        translated.translations,
        resolvedLocale
      );
    }
  }

  const data = buildResourceManagementData({
    resources: localizedResources,
    teamName,
    seasonLabel: localizedSeasonLabel,
    monthLabels,
    locale: resolvedLocale,
  });

  const { jsPDF: JsPdfCtor } = await import("jspdf");

  const doc = new JsPdfCtor({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const now = new Date();
  const formattedDate = now.toLocaleDateString(resolvedLocale);

  let cursorY = drawPageHeader(doc, data, resolvedLocale);
  let visualIndex = 0;

  for (const row of data.rows) {
    const measured = measureRow(doc, row);

    if (cursorY + measured.height > CONTENT_BOTTOM) {
      doc.addPage("a4", "portrait");
      cursorY = drawPageHeader(doc, data, resolvedLocale);
      visualIndex = 0;
    }

    drawRow(doc, row, cursorY, visualIndex, measured);
    cursorY += measured.height;
    if (row.kind === "RESOURCE") {
      visualIndex += 1;
    }
  }

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    drawPageFooter(
      doc,
      page,
      pageCount,
      data.teamDisplayName,
      formattedDate,
      resolvedLocale
    );
  }

  const filename = buildResourceManagementFilename(
    data.teamDisplayName,
    now,
    resolvedLocale
  );
  doc.save(filename);

  return { filename, pageCount, translationFallback, translationFallbackReason };
}
