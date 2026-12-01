import type { jsPDF } from "jspdf";
import { getStoredLocale, type AppLocale } from "@/lib/i18n/locale-types";
import {
  resolveTranslatedPdfText,
  translatePdfTexts,
} from "@/lib/i18n/pdf-translate-client";
import type { TaskEdge, TaskRecord } from "@/types/tasks";
import {
  buildPertPdfFilename,
  computePertPdfLayout,
  PERT_PDF_PAGE,
  PERT_PDF_PALETTE,
  type PertPdfConnector,
  type PertPdfLayoutResult,
  type PertPdfNode,
} from "./pert-pdf-layout";

export interface ExportPertPdfParams {
  tasks: TaskRecord[];
  edges: TaskEdge[];
  teamName?: string;
  locale?: AppLocale;
}

function truncateText(doc: jsPDF, text: string, maxWidthMm: number): string {
  if (maxWidthMm <= 2) return "";
  if (doc.getTextWidth(text) <= maxWidthMm) return text;
  const ellipsis = "…";
  const ellipsisW = doc.getTextWidth(ellipsis);
  let out = text;
  while (out.length > 1 && doc.getTextWidth(out) + ellipsisW > maxWidthMm) {
    out = out.slice(0, -1);
  }
  return out.trimEnd() + ellipsis;
}

function drawBanner(doc: jsPDF, layout: PertPdfLayoutResult): void {
  const { x, y, width, height, chamfer } = layout.banner;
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
  doc.text(layout.title, x + width / 2, y + height / 2 + 1.3, { align: "center" });
}

function drawLegendAndSummary(
  doc: jsPDF,
  layout: PertPdfLayoutResult,
  locale: AppLocale,
): void {
  const isEn = locale === "en-US";
  const leftX = PERT_PDF_PAGE.marginX;
  const rightX = layout.pageWidth - PERT_PDF_PAGE.marginX;
  const y = layout.legendY;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);

  // Legenda Caminho Crítico
  doc.setDrawColor(...PERT_PDF_PALETTE.edgeCritical);
  doc.setFillColor(...PERT_PDF_PALETTE.edgeCritical);
  doc.setLineWidth(0.65);
  doc.line(leftX, y - 1, leftX + 6, y - 1);
  doc.triangle(leftX + 7.4, y - 1, leftX + 5.6, y - 2.1, leftX + 5.6, y + 0.1, "F");
  doc.setTextColor(...PERT_PDF_PALETTE.criticalText);
  const critLabel = isEn ? "Critical path (slack 0)" : "Caminho crítico (folga 0)";
  doc.text(critLabel, leftX + 9.2, y, { align: "left" });

  const nextX = leftX + 9.2 + doc.getTextWidth(critLabel) + 7;
  doc.setDrawColor(...PERT_PDF_PALETTE.edgeNormal);
  doc.setFillColor(...PERT_PDF_PALETTE.edgeNormal);
  doc.setLineWidth(0.4);
  doc.line(nextX, y - 1, nextX + 6, y - 1);
  doc.triangle(nextX + 7.2, y - 1, nextX + 5.6, y - 1.9, nextX + 5.6, y - 0.1, "F");
  doc.setTextColor(...PERT_PDF_PALETTE.titleText);
  const slackLabel = isEn ? "Task with slack" : "Atividade com folga";
  doc.text(slackLabel, nextX + 9.0, y, { align: "left" });

  // Métricas à direita
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...PERT_PDF_PALETTE.mutedText);
  doc.text(layout.subtitle, rightX, y, { align: "right" });

  // Faixa do Caminho Crítico
  if (layout.criticalPathSummary) {
    const boxY = layout.summaryY - 3.2;
    const boxW = rightX - leftX;
    doc.setFillColor(...PERT_PDF_PALETTE.criticalCardFill);
    doc.setDrawColor(254, 202, 202);
    doc.setLineWidth(0.32);
    doc.roundedRect(leftX, boxY, boxW, 5.6, 1.4, 1.4, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(...PERT_PDF_PALETTE.criticalText);
    doc.text(truncateText(doc, layout.criticalPathSummary, boxW - 6), leftX + 3, boxY + 3.7, {
      align: "left",
    });
  }
}

function drawPertConnector(doc: jsPDF, connector: PertPdfConnector): void {
  if (connector.points.length < 2) return;

  const color = connector.isCritical
    ? PERT_PDF_PALETTE.edgeCritical
    : PERT_PDF_PALETTE.edgeNormal;

  if (connector.isCritical) {
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(1.3);
    for (let i = 0; i < connector.points.length - 1; i += 1) {
      const p1 = connector.points[i];
      const p2 = connector.points[i + 1];
      doc.line(p1.x, p1.y, p2.x, p2.y);
    }
  }

  doc.setDrawColor(...color);
  doc.setFillColor(...color);
  doc.setLineWidth(connector.isCritical ? 0.65 : 0.36);

  for (let i = 0; i < connector.points.length - 1; i += 1) {
    const p1 = connector.points[i];
    const p2 = connector.points[i + 1];
    doc.line(p1.x, p1.y, p2.x, p2.y);
  }

  const start = connector.points[0];
  doc.circle(start.x, start.y, connector.isCritical ? 0.78 : 0.56, "F");

  const end = connector.points[connector.points.length - 1];
  const arrowLen = connector.isCritical ? 2.5 : 2.0;
  const arrowHalfH = connector.isCritical ? 1.35 : 1.05;
  doc.triangle(
    end.x,
    end.y,
    end.x - arrowLen,
    end.y - arrowHalfH,
    end.x - arrowLen,
    end.y + arrowHalfH,
    "F",
  );
}

function drawPertNode(doc: jsPDF, node: PertPdfNode, locale: AppLocale): void {
  const isEn = locale === "en-US";
  const topRowH = 6.5;
  const bottomRowH = 6.5;
  const colW = node.width / 3;

  const fill = node.isCritical ? PERT_PDF_PALETTE.criticalCardFill : PERT_PDF_PALETTE.cardFill;
  const border = node.isCritical ? PERT_PDF_PALETTE.criticalBorder : PERT_PDF_PALETTE.cardBorder;
  const headerFill = node.isCritical
    ? PERT_PDF_PALETTE.criticalHeaderFill
    : PERT_PDF_PALETTE.cardHeaderFill;

  // Cartão base
  doc.setFillColor(...fill);
  doc.setDrawColor(...border);
  doc.setLineWidth(node.isCritical ? 0.6 : 0.35);
  doc.roundedRect(node.x, node.y, node.width, node.height, 2.2, 2.2, "FD");

  // Faixa superior (ES | Te | EF)
  doc.setFillColor(...headerFill);
  doc.rect(node.x + 0.3, node.y + 0.3, node.width - 0.6, topRowH - 0.3, "F");
  doc.setDrawColor(...border);
  doc.setLineWidth(0.25);
  doc.line(node.x, node.y + topRowH, node.x + node.width, node.y + topRowH);
  doc.line(node.x + colW, node.y, node.x + colW, node.y + topRowH);
  doc.line(node.x + colW * 2, node.y, node.x + colW * 2, node.y + topRowH);

  // Faixa inferior (LS | Folga | LF)
  const bottomY = node.y + node.height - bottomRowH;
  doc.line(node.x, bottomY, node.x + node.width, bottomY);
  doc.line(node.x + colW, bottomY, node.x + colW, node.y + node.height);
  doc.line(node.x + colW * 2, bottomY, node.x + colW * 2, node.y + node.height);

  const drawMetricCell = (colIndex: number, yTop: number, label: string, value: string, highlight = false) => {
    const cx = node.x + colW * colIndex + colW / 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.0);
    doc.setTextColor(...PERT_PDF_PALETTE.mutedText);
    doc.text(label, cx, yTop + 2.3, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.4);
    doc.setTextColor(...(highlight ? PERT_PDF_PALETTE.criticalText : PERT_PDF_PALETTE.titleText));
    doc.text(value, cx, yTop + 5.2, { align: "center" });
  };

  drawMetricCell(0, node.y, "ES", node.earlyStartLabel);
  drawMetricCell(1, node.y, "Te", node.expectedDurationLabel, node.isCritical);
  drawMetricCell(2, node.y, "EF", node.earlyFinishLabel);

  drawMetricCell(0, bottomY, "LS", node.lateStartLabel);
  drawMetricCell(1, bottomY, isEn ? "SLACK" : "FOLGA", node.totalSlackLabel, node.isCritical);
  drawMetricCell(2, bottomY, "LF", node.lateFinishLabel);

  // Corpo central: badge [A] + título + setor
  const bodyY = node.y + topRowH;
  const badgeW = 6.2;
  const badgeH = 4.2;
  const badgeX = node.x + 2.2;
  const badgeY = bodyY + 2.0;

  doc.setFillColor(...(node.isCritical ? PERT_PDF_PALETTE.criticalBorder : PERT_PDF_PALETTE.headerFill));
  doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.0, 1.0, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(255, 255, 255);
  doc.text(node.shortId, badgeX + badgeW / 2, badgeY + 2.9, { align: "center" });

  const titleX = badgeX + badgeW + 1.8;
  const titleMaxW = node.width - (badgeW + 6.2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.1);
  doc.setTextColor(...(node.isCritical ? PERT_PDF_PALETTE.criticalText : PERT_PDF_PALETTE.titleText));
  doc.text(truncateText(doc, node.title, titleMaxW), titleX, bodyY + 5.0, { align: "left" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.8);
  doc.setTextColor(...PERT_PDF_PALETTE.mutedText);
  doc.text(truncateText(doc, node.sectorLabel, node.width - 4.4), node.x + 2.2, bodyY + 10.4, {
    align: "left",
  });
}

export async function exportPertToPdf({
  tasks,
  edges,
  teamName,
  locale,
}: ExportPertPdfParams): Promise<{
  filename: string;
  pageCount: number;
  translationFallback?: boolean;
}> {
  const resolvedLocale = locale ?? getStoredLocale();
  const isEn = resolvedLocale === "en-US";

  if (tasks.length === 0) {
    throw new Error(
      isEn
        ? "There are no active tasks to export."
        : "Não há atividades ativas para exportar.",
    );
  }

  let localizedTasks = tasks;
  let translationFallback = false;

  if (isEn) {
    const translated = await translatePdfTexts(
      tasks.map((task) => task.title),
      {
        locale: resolvedLocale,
        context: "PERT Critical Path Network PDF (engineering and project management tasks)",
      },
    );
    translationFallback = translated.usedFallback;
    localizedTasks = tasks.map((task) => ({
      ...task,
      title: resolveTranslatedPdfText(task.title, translated.translations, resolvedLocale),
    }));
  }

  const layout = computePertPdfLayout({
    tasks: localizedTasks,
    edges,
    teamName,
    locale: resolvedLocale,
  });

  if (layout.hasCycle) {
    throw new Error(
      layout.cycleMessage ??
        (isEn
          ? "Circular dependency detected. Remove the cycle before exporting."
          : "Dependência circular detectada. Remova o ciclo antes de exportar."),
    );
  }

  const { jsPDF: JsPdfCtor } = await import("jspdf");
  const orientation = layout.pageWidth >= layout.pageHeight ? "landscape" : "portrait";
  const doc = new JsPdfCtor({
    orientation,
    unit: "mm",
    format: [layout.pageWidth, layout.pageHeight],
    compress: true,
  });

  const now = new Date();
  const formattedDate = now.toLocaleDateString(resolvedLocale);

  drawBanner(doc, layout);
  drawLegendAndSummary(doc, layout, resolvedLocale);

  // 1. Conectores não-críticos primeiro
  for (const connector of layout.connectors.filter((c) => !c.isCritical)) {
    drawPertConnector(doc, connector);
  }

  // 2. Nós da Rede PERT
  for (const node of layout.nodes) {
    drawPertNode(doc, node, resolvedLocale);
  }

  // 3. Conectores críticos por cima com halo branco para leitura impecável
  for (const connector of layout.connectors.filter((c) => c.isCritical)) {
    drawPertConnector(doc, connector);
  }

  // Rodapé
  const footerLineY = layout.pageHeight - 11.5;
  const footerTextY = layout.pageHeight - 7.5;
  doc.setDrawColor(214, 224, 238);
  doc.setLineWidth(0.25);
  doc.line(
    PERT_PDF_PAGE.marginX,
    footerLineY,
    layout.pageWidth - PERT_PDF_PAGE.marginX,
    footerLineY,
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...PERT_PDF_PALETTE.mutedText);
  const leftFooter = isEn
    ? `${teamName?.trim() || "Schedule"} • PERT Critical Path • ${formattedDate}`
    : `${teamName?.trim() || "Cronograma"} • Rede PERT e Caminho Crítico • ${formattedDate}`;
  doc.text(leftFooter, PERT_PDF_PAGE.marginX, footerTextY, { align: "left" });
  doc.text(
    isEn ? "Page 1 of 1" : "Página 1 de 1",
    layout.pageWidth - PERT_PDF_PAGE.marginX,
    footerTextY,
    { align: "right" },
  );

  const filename = buildPertPdfFilename(teamName, now, resolvedLocale);
  doc.save(filename);

  return { filename, pageCount: layout.pageCount, translationFallback };
}
