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
  category: MARGIN_X + 1.5,
  resource: MARGIN_X + 35,
  plan: MARGIN_X + 100,
  plannedRight: MARGIN_X + CONTENT_WIDTH - 1.5,
} as const;

const COL_WIDTH = {
  category: 31.5,
  resource: 63,
  plan: 60,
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
    isEn ? "RESOURCE PLAN" : "PLANO DE AQUISIÇÃO",
    yellowCenterX,
    bannerY + 13,
    { align: "center" }
  );

  // Metadados
  const metaY = bannerY + bannerH + 4.8;
  doc.setFontSize(7.8);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);

  doc.setFont("helvetica", "bold");
  doc.text(isEn ? "Scope:" : "Escopo:", MARGIN_X, metaY);
  doc.setFont("helvetica", "normal");
  doc.text(data.scopeLabel, MARGIN_X + 12.5, metaY);

  doc.setFont("helvetica", "bold");
  doc.text(isEn ? "Total Planned:" : "Total Previsto:", MARGIN_X + 74, metaY);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandNavy);
  doc.text(
    formatCurrencyBRL(data.totalPlannedCents),
    MARGIN_X + (isEn ? 98 : 96),
    metaY
  );

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);
  doc.text(
    `${data.categoryCount} ${
      isEn
        ? data.categoryCount === 1
          ? "category"
          : "categories"
        : data.categoryCount === 1
          ? "categoria"
          : "categorias"
    } • ${data.resourceCount} ${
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

  // Barra da seção
  const sectionY = metaY + 3.2;
  const sectionH = 6.2;
  doc.setFillColor(...RESOURCE_MANAGEMENT_PDF_COLORS.sectionBarBg);
  doc.rect(MARGIN_X, sectionY, CONTENT_WIDTH, sectionH, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandBlue);
  doc.text(
    isEn
      ? "Acquisition Plan by Category and Strategy"
      : "Plano de Aquisição por Categoria e Estratégia",
    MARGIN_X + 2,
    sectionY + 4.4,
    { align: "left" }
  );

  // Cabeçalho das colunas
  const colHeaderY = sectionY + sectionH + 4.4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);

  doc.text(isEn ? "Category" : "Categoria", COL_X.category, colHeaderY, {
    align: "left",
  });
  doc.text(isEn ? "Resource" : "Recurso", COL_X.resource, colHeaderY, {
    align: "left",
  });
  doc.text(
    isEn ? "Strategy & Acquisition Plan" : "Estratégia e Plano de Aquisição",
    COL_X.plan,
    colHeaderY,
    { align: "left" }
  );
  doc.text(isEn ? "Planned" : "Previsto", COL_X.plannedRight, colHeaderY, {
    align: "right",
  });

  const headerBottomY = colHeaderY + 1.8;
  doc.setDrawColor(...RESOURCE_MANAGEMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.35);
  doc.line(MARGIN_X, headerBottomY, MARGIN_X + CONTENT_WIDTH, headerBottomY);

  return headerBottomY;
}

function measureRow(
  doc: jsPDF,
  row: ResourceManagementRow
): {
  height: number;
  categoryLines: string[];
  primaryLines: string[];
  secondaryLines: string[];
  strategyLines: string[];
  planLines: string[];
} {
  if (row.kind === "CATEGORY_HEADER" || row.kind === "STRATEGY_SUMMARY_HEADER") {
    return {
      height: 7.0,
      categoryLines: [],
      primaryLines: [row.resourcePrimary],
      secondaryLines: row.resourceSecondary ? [row.resourceSecondary] : [],
      strategyLines: [],
      planLines: [],
    };
  }

  if (
    row.kind === "CATEGORY_SUBTOTAL" ||
    row.kind === "STRATEGY_SUMMARY_ROW" ||
    row.kind === "FINAL_TOTAL"
  ) {
    return {
      height: row.kind === "FINAL_TOTAL" ? 7.6 : 6.4,
      categoryLines: [],
      primaryLines: [row.resourcePrimary],
      secondaryLines: [],
      strategyLines: row.strategyLabel ? [row.strategyLabel] : [],
      planLines: [],
    };
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  const categoryLines = doc.splitTextToSize(
    row.categoryLabel,
    COL_WIDTH.category
  ) as string[];

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  const primaryLines = doc.splitTextToSize(
    row.resourcePrimary,
    COL_WIDTH.resource
  ) as string[];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.8);
  const secondaryLines = row.resourceSecondary
    ? (doc.splitTextToSize(
        row.resourceSecondary,
        COL_WIDTH.resource
      ) as string[])
    : [];

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.3);
  const strategyLines = doc.splitTextToSize(
    row.strategyLabel,
    COL_WIDTH.plan
  ) as string[];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.9);
  const planLines = doc.splitTextToSize(
    row.acquisitionPlan,
    COL_WIDTH.plan
  ) as string[];

  const categoryHeight = categoryLines.length * 3.3 + 3.2;
  const resourceHeight =
    primaryLines.length * 3.5 + secondaryLines.length * 3.1;
  const planHeight = strategyLines.length * 3.4 + planLines.length * 3.1;
  const height = Math.max(
    8.8,
    Math.max(categoryHeight, resourceHeight, planHeight) + 2.8
  );

  return {
    height,
    categoryLines,
    primaryLines,
    secondaryLines,
    strategyLines,
    planLines,
  };
}

function drawRow(
  doc: jsPDF,
  row: ResourceManagementRow,
  y: number,
  rowIndex: number,
  measured: ReturnType<typeof measureRow>
): void {
  const {
    height,
    categoryLines,
    primaryLines,
    secondaryLines,
    strategyLines,
    planLines,
  } = measured;

  if (row.kind === "CATEGORY_HEADER" || row.kind === "STRATEGY_SUMMARY_HEADER") {
    doc.setFillColor(...RESOURCE_MANAGEMENT_PDF_COLORS.sectionBarBg);
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, height, "F");

    doc.setDrawColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandBlue);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_X, y + height, MARGIN_X + CONTENT_WIDTH, y + height);

    const baselineY = y + height / 2 + 1.2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandBlue);
    doc.text(row.resourcePrimary, COL_X.category, baselineY, { align: "left" });

    if (row.resourceSecondary) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.1);
      doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textSecondary);
      doc.text(row.resourceSecondary, COL_X.plannedRight, baselineY, {
        align: "right",
      });
    }
    return;
  }

  if (
    row.kind === "CATEGORY_SUBTOTAL" ||
    row.kind === "STRATEGY_SUMMARY_ROW" ||
    row.kind === "FINAL_TOTAL"
  ) {
    if (row.kind === "FINAL_TOTAL") {
      doc.setFillColor(...RESOURCE_MANAGEMENT_PDF_COLORS.finalBalanceBg);
    } else if (row.kind === "CATEGORY_SUBTOTAL") {
      doc.setFillColor(...RESOURCE_MANAGEMENT_PDF_COLORS.dailyBalanceBg);
    } else {
      const bg =
        rowIndex % 2 === 0
          ? RESOURCE_MANAGEMENT_PDF_COLORS.rowEvenBg
          : RESOURCE_MANAGEMENT_PDF_COLORS.rowOddBg;
      doc.setFillColor(...bg);
    }
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, height, "F");

    doc.setDrawColor(
      ...(row.kind === "FINAL_TOTAL"
        ? RESOURCE_MANAGEMENT_PDF_COLORS.brandBlue
        : RESOURCE_MANAGEMENT_PDF_COLORS.dividerLine)
    );
    doc.setLineWidth(row.kind === "FINAL_TOTAL" ? 0.4 : 0.2);
    doc.line(MARGIN_X, y + height, MARGIN_X + CONTENT_WIDTH, y + height);

    const baselineY = y + height / 2 + 1.1;
    doc.setFont(
      "helvetica",
      row.kind === "FINAL_TOTAL" || row.kind === "STRATEGY_SUMMARY_ROW"
        ? "bold"
        : "normal"
    );
    doc.setFontSize(row.kind === "FINAL_TOTAL" ? 8 : 7.5);
    doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);

    const leftX =
      row.kind === "STRATEGY_SUMMARY_ROW" ? COL_X.category : COL_X.resource;
    doc.text(row.resourcePrimary, leftX, baselineY, { align: "left" });

    if (row.strategyLabel) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.2);
      doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textSecondary);
      doc.text(row.strategyLabel, COL_X.plan, baselineY, { align: "left" });
    }

    doc.setFont("helvetica", "bold");
    doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.positiveValue);
    doc.text(row.plannedFormatted, COL_X.plannedRight, baselineY, {
      align: "right",
    });
    return;
  }

  // Linha de recurso
  const bg =
    rowIndex % 2 === 0
      ? RESOURCE_MANAGEMENT_PDF_COLORS.rowEvenBg
      : RESOURCE_MANAGEMENT_PDF_COLORS.rowOddBg;
  doc.setFillColor(...bg);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, height, "F");

  doc.setDrawColor(...RESOURCE_MANAGEMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.2);
  doc.line(MARGIN_X, y + height, MARGIN_X + CONTENT_WIDTH, y + height);

  const firstBaselineY = y + 4.1;

  // Categoria + código
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);
  categoryLines.forEach((line, idx) => {
    doc.text(line, COL_X.category, firstBaselineY + idx * 3.3, {
      align: "left",
    });
  });

  doc.setFont("courier", "bold");
  doc.setFontSize(6.6);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandNavy);
  doc.text(
    row.code,
    COL_X.category,
    firstBaselineY + categoryLines.length * 3.3,
    { align: "left" }
  );

  // Recurso (título + subtítulo)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);
  primaryLines.forEach((line, idx) => {
    doc.text(line, COL_X.resource, firstBaselineY + idx * 3.5, {
      align: "left",
    });
  });

  if (secondaryLines.length > 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textSecondary);
    const secStartY = firstBaselineY + primaryLines.length * 3.5;
    secondaryLines.forEach((line, idx) => {
      doc.text(line, COL_X.resource, secStartY + idx * 3.1, { align: "left" });
    });
  }

  // Estratégia + Plano de Aquisição (destaque em Azul Gênesis)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.3);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.brandBlue);
  strategyLines.forEach((line, idx) => {
    doc.text(line, COL_X.plan, firstBaselineY + idx * 3.4, { align: "left" });
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.9);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.textPrimary);
  const planStartY = firstBaselineY + strategyLines.length * 3.4;
  planLines.forEach((line, idx) => {
    doc.text(line, COL_X.plan, planStartY + idx * 3.1, { align: "left" });
  });

  // Valor Previsto
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...RESOURCE_MANAGEMENT_PDF_COLORS.positiveValue);
  doc.text(row.plannedFormatted, COL_X.plannedRight, firstBaselineY, {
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
 * detalhando por categoria cada recurso e o respectivo plano de aquisição (estratégia + método/patrocinador).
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
      r.categoryName,
      r.allocatedTo,
      r.ownFundsMethodName ?? undefined,
    ]);
    if (seasonLabel) {
      dynamicTexts.push(seasonLabel);
    }

    const translated = await translatePdfTexts(dynamicTexts, {
      locale: resolvedLocale,
      context:
        "Resource Management PDF (resource categories, names, owners, and own funds acquisition methods)",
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
      categoryName: resolveTranslatedPdfText(
        r.categoryName,
        translated.translations,
        resolvedLocale
      ),
      allocatedTo: resolveTranslatedPdfText(
        r.allocatedTo,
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
    if (row.kind === "RESOURCE" || row.kind === "STRATEGY_SUMMARY_ROW") {
      visualIndex += 1;
    } else if (
      row.kind === "CATEGORY_HEADER" ||
      row.kind === "STRATEGY_SUMMARY_HEADER"
    ) {
      visualIndex = 0;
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
