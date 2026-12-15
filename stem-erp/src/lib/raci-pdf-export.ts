import type { jsPDF } from "jspdf";
import { getStoredLocale, type AppLocale } from "@/lib/i18n/locale-types";
import {
  resolveTranslatedPdfText,
  translatePdfTexts,
} from "@/lib/i18n/pdf-translate-client";
import type { TaskPerson, TaskRecord } from "@/types/tasks";
import {
  buildRaciPdfFilename,
  computeRaciPdfLayout,
  RACI_PDF_PAGE,
  RACI_PDF_PALETTE,
  type RaciPdfLayoutResult,
} from "./raci-pdf-layout";

export interface ExportRaciPdfParams {
  tasks: TaskRecord[];
  members: TaskPerson[];
  teamName?: string;
  sectorLabel?: string;
  locale?: AppLocale;
}

export interface ExportRaciPdfResult {
  filename: string;
  pageCount: number;
  translationFallback: boolean;
}

function drawCenteredMultilineText(
  doc: jsPDF,
  lines: string[],
  centerX: number,
  topY: number,
  boxHeight: number,
  lineHeight: number,
): void {
  if (lines.length === 0) return;
  const blockHeight = lines.length * lineHeight;
  const firstBaselineY =
    topY + (boxHeight - blockHeight) / 2 + lineHeight * 0.72;

  lines.forEach((line, index) => {
    doc.text(line, centerX, firstBaselineY + index * lineHeight, {
      align: "center",
    });
  });
}

function drawHeaderTitle(doc: jsPDF, layout: RaciPdfLayoutResult): void {
  const x = layout.tableX;
  const topY = RACI_PDF_PAGE.marginTop;

  // Barra vertical amarela de destaque da marca
  doc.setFillColor(...RACI_PDF_PALETTE.yellowPrincipal);
  doc.rect(x, topY, 2.2, 7.6, "F");

  // Título principal em Azul Principal (#0048D6)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...RACI_PDF_PALETTE.bluePrincipal);
  doc.text(layout.title, x + 4.8, topY + 5.6, { align: "left" });

  // Subtítulo / métricas alinhadas à direita
  if (layout.subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(...RACI_PDF_PALETTE.mutedText);
    doc.text(layout.subtitle, layout.tableX + layout.tableWidth, topY + 5.4, {
      align: "right",
    });
  }
}

function drawLegend(doc: jsPDF, layout: RaciPdfLayoutResult): void {
  let cursorX = layout.tableX;
  const baselineY = layout.legendY;

  for (const item of layout.legend) {
    const badgeWidth = item.code.length > 2 ? 9.5 : 6.2;
    const badgeHeight = 4.6;
    const badgeY = baselineY - 3.4;

    doc.setFillColor(...item.style.fill);
    doc.rect(cursorX, badgeY, badgeWidth, badgeHeight, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(...item.style.text);
    doc.text(item.code, cursorX + badgeWidth / 2, badgeY + 3.25, {
      align: "center",
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    doc.setTextColor(...RACI_PDF_PALETTE.darkText);
    const labelX = cursorX + badgeWidth + 2;
    doc.text(item.label, labelX, baselineY, { align: "left" });

    cursorX = labelX + doc.getTextWidth(item.label) + 6.5;
  }
}

function drawFooter(
  doc: jsPDF,
  layout: RaciPdfLayoutResult,
  pageHeight: number,
  teamName: string | undefined,
  formattedDate: string,
  locale: AppLocale,
): void {
  const isEn = locale === "en-US";
  const lineY = pageHeight - 10.5;
  const textY = pageHeight - 6.5;

  doc.setDrawColor(...RACI_PDF_PALETTE.footerRule);
  doc.setLineWidth(0.25);
  doc.line(layout.tableX, lineY, layout.tableX + layout.tableWidth, lineY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...RACI_PDF_PALETTE.mutedText);

  const leftLabel = isEn
    ? `${teamName?.trim() || "Team"} • RACI Matrix • ${formattedDate}`
    : `${teamName?.trim() || "Equipe"} • Matriz RACI • ${formattedDate}`;
  doc.text(leftLabel, layout.tableX, textY, { align: "left" });

  doc.text(
    isEn ? "Page 1 of 1" : "Página 1 de 1",
    layout.tableX + layout.tableWidth,
    textY,
    { align: "right" },
  );
}

/**
 * Exporta a Matriz RACI em PDF vetorial seguindo o formato de grade limpa
 * com células sólidas, linhas brancas e a paleta oficial Azul/Amarelo da equipe.
 */
export async function exportRaciToPdf({
  tasks,
  members,
  teamName,
  sectorLabel,
  locale,
}: ExportRaciPdfParams): Promise<ExportRaciPdfResult> {
  if (tasks.length === 0) {
    throw new Error("Não há tarefas na Matriz RACI para exportar.");
  }

  const resolvedLocale: AppLocale = locale ?? getStoredLocale();
  const isEn = resolvedLocale === "en-US";

  let translationFallback = false;
  let translatedTasks = tasks;
  let translatedSectorLabel = sectorLabel;

  if (isEn) {
    const textsToTranslate = [
      ...tasks.map((task) => task.title),
      ...(sectorLabel ? [sectorLabel] : []),
    ];
    const translation = await translatePdfTexts(textsToTranslate, {
      locale: resolvedLocale,
      context: "RACI matrix tasks and sector labels",
    });
    translationFallback = translation.usedFallback;

    translatedTasks = tasks.map((task) => ({
      ...task,
      title: resolveTranslatedPdfText(
        task.title,
        translation.translations,
        resolvedLocale,
      ),
    }));
    if (sectorLabel) {
      translatedSectorLabel = resolveTranslatedPdfText(
        sectorLabel,
        translation.translations,
        resolvedLocale,
      );
    }
  }

  const layout = computeRaciPdfLayout({
    tasks: translatedTasks,
    members,
    teamName,
    sectorLabel: translatedSectorLabel,
    locale: resolvedLocale,
  });

  if (layout.pageCount === 0) {
    throw new Error(
      isEn
        ? "There are no tasks in the RACI Matrix to export."
        : "Não há tarefas na Matriz RACI para exportar.",
    );
  }

  const { jsPDF: JsPdfCtor } = await import("jspdf");

  // Passo 1: medir exatamente quebras de linha com a fonte real do jsPDF
  const probeDoc = new JsPdfCtor({
    orientation: "landscape",
    unit: "mm",
    format: [layout.pageWidth, layout.pageHeight],
  });

  probeDoc.setFont("helvetica", "bold");
  probeDoc.setFontSize(8.4);
  const measuredHeaderLines = layout.columns.map((col) => {
    const displayName = col.available
      ? col.name
      : `${col.name} (${isEn ? "unavailable" : "indisponível"})`;
    const wrapped = probeDoc.splitTextToSize(
      displayName,
      Math.max(12, col.width - 3.6),
    ) as string[];
    return wrapped.slice(0, 3);
  });
  const maxHeaderLineCount = Math.max(
    1,
    ...measuredHeaderLines.map((lines) => lines.length),
  );
  const headerLineHeight = 3.8;
  const actualHeaderHeight = Math.max(
    RACI_PDF_PAGE.headerRowHeight,
    maxHeaderLineCount * headerLineHeight + 4.4,
  );

  probeDoc.setFont("helvetica", "bold");
  probeDoc.setFontSize(8.2);
  const taskLineHeight = 3.9;
  const measuredRows = layout.rows.map((row) => {
    const wrappedTitle = probeDoc.splitTextToSize(
      row.title,
      Math.max(20, layout.taskColWidth - 5.2),
    ) as string[];
    const lines = wrappedTitle.slice(0, 4);
    const height = Math.max(
      RACI_PDF_PAGE.baseRowHeight,
      lines.length * taskLineHeight + RACI_PDF_PAGE.cellPaddingY * 2,
    );
    return { row, lines, height };
  });

  const totalTableHeight =
    actualHeaderHeight +
    measuredRows.reduce((acc, item) => acc + item.height, 0);
  const actualPageHeight = Math.max(
    RACI_PDF_PAGE.minHeight,
    layout.tableY + totalTableHeight + RACI_PDF_PAGE.marginBottom,
  );

  // Passo 2: instanciar documento final com altura exata sem cortes
  const orientation =
    layout.pageWidth >= actualPageHeight ? "landscape" : "portrait";
  const doc = new JsPdfCtor({
    orientation,
    unit: "mm",
    format: [layout.pageWidth, actualPageHeight],
    compress: true,
  });

  const now = new Date();
  const formattedDate = now.toLocaleDateString(resolvedLocale);

  // 1. Cabeçalho e Legenda
  drawHeaderTitle(doc, layout);
  drawLegend(doc, layout);

  // 2. Linha de cabeçalho da Matriz (Azul Principal #0048D6 + texto branco)
  const headerY = layout.tableY;
  doc.setFillColor(...RACI_PDF_PALETTE.bluePrincipal);
  doc.rect(
    layout.tableX,
    headerY,
    layout.tableWidth,
    actualHeaderHeight,
    "F",
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.6);
  doc.setTextColor(...RACI_PDF_PALETTE.white);
  drawCenteredMultilineText(
    doc,
    [layout.taskHeaderLabel],
    layout.tableX + layout.taskColWidth / 2,
    headerY,
    actualHeaderHeight,
    headerLineHeight,
  );

  doc.setFontSize(8.4);
  layout.columns.forEach((col, index) => {
    const lines = measuredHeaderLines[index] ?? [col.name];
    drawCenteredMultilineText(
      doc,
      lines,
      col.x + col.width / 2,
      headerY,
      actualHeaderHeight,
      headerLineHeight,
    );
  });

  // 3. Linhas de tarefas e células RACI
  let rowY = headerY + actualHeaderHeight;
  for (const { row, lines, height } of measuredRows) {
    // Coluna esquerda (Tarefa) em Azul Principal #0048D6 + texto branco centralizado
    doc.setFillColor(...RACI_PDF_PALETTE.bluePrincipal);
    doc.rect(layout.tableX, rowY, layout.taskColWidth, height, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(...RACI_PDF_PALETTE.white);
    drawCenteredMultilineText(
      doc,
      lines,
      layout.tableX + layout.taskColWidth / 2,
      rowY,
      height,
      taskLineHeight,
    );

    // Células de papéis RACI por membro
    for (const cell of row.cells) {
      doc.setFillColor(...cell.style.fill);
      doc.rect(cell.x, rowY, cell.width, height, "F");

      if (!cell.style.isEmpty && cell.label) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(cell.label.length > 4 ? 7.6 : 8.5);
        doc.setTextColor(...cell.style.text);
        drawCenteredMultilineText(
          doc,
          [cell.label],
          cell.x + cell.width / 2,
          rowY,
          height,
          3.8,
        );
      }
    }

    rowY += height;
  }

  // 4. Grade branca nítida separando todas as células (estilo idêntico à referência)
  doc.setDrawColor(...RACI_PDF_PALETTE.white);
  doc.setLineWidth(RACI_PDF_PAGE.gridLineWidth);

  // Linhas horizontais da grade
  let gridY = headerY + actualHeaderHeight;
  doc.line(layout.tableX, gridY, layout.tableX + layout.tableWidth, gridY);
  for (let i = 0; i < measuredRows.length - 1; i += 1) {
    gridY += measuredRows[i].height;
    doc.line(layout.tableX, gridY, layout.tableX + layout.tableWidth, gridY);
  }

  // Linhas verticais da grade
  if (layout.columns.length > 0) {
    const firstColX = layout.tableX + layout.taskColWidth;
    doc.line(firstColX, headerY, firstColX, headerY + totalTableHeight);

    for (let i = 1; i < layout.columns.length; i += 1) {
      const colX = layout.columns[i].x;
      doc.line(colX, headerY, colX, headerY + totalTableHeight);
    }
  }

  // 5. Moldura externa sutil para delimitar células brancas nas bordas
  doc.setDrawColor(...RACI_PDF_PALETTE.outerBorder);
  doc.setLineWidth(0.35);
  doc.rect(
    layout.tableX,
    headerY,
    layout.tableWidth,
    totalTableHeight,
    "S",
  );

  // 6. Rodapé
  drawFooter(
    doc,
    layout,
    actualPageHeight,
    teamName,
    formattedDate,
    resolvedLocale,
  );

  const filename = buildRaciPdfFilename(teamName, now, resolvedLocale);
  doc.save(filename);

  return {
    filename,
    pageCount: layout.pageCount,
    translationFallback,
  };
}
