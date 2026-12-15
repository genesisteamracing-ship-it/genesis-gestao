import type { jsPDF } from "jspdf";
import type { TaskPerson, TaskRecord, TaskRole } from "@/types/tasks";
import {
  buildRaciPdfData,
  buildRaciPdfFilename,
  chunkRaciColumns,
  RACI_PDF_COLORS,
  RACI_ROLE_ORDER,
  RACI_ROLE_PDF_BADGES,
  type RaciPdfData,
  type RaciPdfPersonColumn,
  type RaciPdfRow,
} from "./raci-pdf-layout";

export interface ExportRaciPdfParams {
  tasks: TaskRecord[];
  members: TaskPerson[];
  teamName?: string;
  filterLabel?: string;
}

const PAGE_WIDTH = 297; // A4 Paisagem (mm)
const PAGE_HEIGHT = 210;
const MARGIN_X = 12;
const MARGIN_TOP = 10;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 273mm
const CONTENT_BOTTOM = PAGE_HEIGHT - 16; // 194mm
const MAX_PEOPLE_PER_PAGE = 9;

interface MeasuredRaciRow {
  height: number;
  titleLines: string[];
  metaLine: string;
}

function drawPageHeader(
  doc: jsPDF,
  data: RaciPdfData,
  pageColumns: readonly RaciPdfPersonColumn[],
  chunkIndex: number,
  totalChunks: number,
  taskColWidth: number,
  personColWidth: number
): number {
  const bannerY = MARGIN_TOP;
  const bannerH = 15.5;
  const splitTopX = MARGIN_X + CONTENT_WIDTH * 0.78;
  const splitBottomX = splitTopX - 9;

  // Bloco direito (Amarelo Ouro Gênesis)
  doc.setFillColor(...RACI_PDF_COLORS.brandYellow);
  doc.rect(MARGIN_X, bannerY, CONTENT_WIDTH, bannerH, "F");

  // Polígono esquerdo (Azul Gênesis com corte diagonal)
  doc.setFillColor(...RACI_PDF_COLORS.brandBlue);
  const blueVectors: [number, number][] = [
    [splitTopX - MARGIN_X, 0],
    [splitBottomX - splitTopX, bannerH],
    [-(splitBottomX - MARGIN_X), 0],
    [0, -bannerH],
  ];
  doc.lines(blueVectors, MARGIN_X, bannerY, [1, 1], "F", true);

  // Título em Amarelo sobre o Azul
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(...RACI_PDF_COLORS.brandYellow);
  doc.text("Matriz RACI de Responsabilidades", MARGIN_X + 4, bannerY + 6.8, {
    align: "left",
  });

  // Equipe e Filtro em Branco sobre o Azul
  const chunkSuffix =
    totalChunks > 1 ? `  •  Bloco ${chunkIndex + 1}/${totalChunks}` : "";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.4);
  doc.setTextColor(...RACI_PDF_COLORS.white);
  doc.text(
    `Equipe: ${data.teamDisplayName.toUpperCase()}  •  Setor: ${data.filterLabel}${chunkSuffix}`,
    MARGIN_X + 4,
    bannerY + 12.6,
    { align: "left" }
  );

  // Marca "GÊNESIS" sobre o Amarelo
  const yellowCenterX =
    splitTopX + (MARGIN_X + CONTENT_WIDTH - splitTopX) / 2 + 1;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...RACI_PDF_COLORS.brandNavy);
  doc.text("GÊNESIS", yellowCenterX, bannerY + 8.1, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text("MATRIZ RACI", yellowCenterX, bannerY + 12.4, { align: "center" });

  // Legenda RACI + Contadores
  const legendY = bannerY + bannerH + 5.2;
  let cursorX = MARGIN_X;
  for (const role of RACI_ROLE_ORDER) {
    const badge = RACI_ROLE_PDF_BADGES[role];
    doc.setFillColor(...badge.fill);
    doc.setDrawColor(...badge.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(cursorX, legendY - 3.3, 5.2, 4.4, 1.0, 1.0, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.0);
    doc.setTextColor(...badge.text);
    doc.text(role, cursorX + 2.6, legendY - 0.3, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.4);
    doc.setTextColor(...RACI_PDF_COLORS.textPrimary);
    doc.text(badge.label, cursorX + 6.8, legendY - 0.2, { align: "left" });

    cursorX += 6.8 + doc.getTextWidth(badge.label) + 5.5;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(...RACI_PDF_COLORS.brandNavy);
  doc.text(
    `${data.totalTasks} ${data.totalTasks === 1 ? "tarefa" : "tarefas"}  •  ${
      data.totalPeople
    } ${data.totalPeople === 1 ? "integrante" : "integrantes"}`,
    MARGIN_X + CONTENT_WIDTH,
    legendY - 0.2,
    { align: "right" }
  );

  // Cabeçalho azul da tabela
  const headerY = legendY + 3.0;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.0);
  const headerLinesPerCol = pageColumns.map(
    (person) =>
      doc.splitTextToSize(
        person.headerLabel,
        Math.max(10, personColWidth - 2.4)
      ) as string[]
  );
  const maxHeaderLines = Math.max(
    1,
    ...headerLinesPerCol.map((lines) => Math.min(2, lines.length))
  );
  const headerH = maxHeaderLines > 1 ? 10.6 : 8.4;

  doc.setFillColor(...RACI_PDF_COLORS.brandBlue);
  doc.rect(MARGIN_X, headerY, CONTENT_WIDTH, headerH, "F");

  const accentH = 1.0;
  doc.setFillColor(...RACI_PDF_COLORS.brandYellow);
  doc.rect(MARGIN_X, headerY + headerH, CONTENT_WIDTH, accentH, "F");

  doc.setDrawColor(...RACI_PDF_COLORS.brandNavy);
  doc.setLineWidth(0.25);

  // Coluna Tarefa
  doc.setTextColor(...RACI_PDF_COLORS.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.3);
  doc.text("TAREFA", MARGIN_X + 2.4, headerY + headerH / 2 + 1.1, {
    align: "left",
  });

  // Colunas de Integrantes
  let colX = MARGIN_X + taskColWidth;
  for (let i = 0; i < pageColumns.length; i += 1) {
    doc.line(colX, headerY, colX, headerY + headerH);
    const lines = headerLinesPerCol[i].slice(0, 2);
    const startY =
      lines.length === 1 ? headerY + headerH / 2 + 1.1 : headerY + 4.3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.8);
    doc.setTextColor(...RACI_PDF_COLORS.white);
    lines.forEach((line, idx) => {
      doc.text(line, colX + personColWidth / 2, startY + idx * 3.2, {
        align: "center",
      });
    });
    colX += personColWidth;
  }

  return headerY + headerH + accentH;
}

function measureRow(
  doc: jsPDF,
  row: RaciPdfRow,
  taskColWidth: number
): MeasuredRaciRow {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  const titleLines = doc.splitTextToSize(
    row.taskTitle,
    taskColWidth - 4.8
  ) as string[];
  const metaLine = row.missingExecutor
    ? `${row.sectorLabel}  •  Sem executor (R)`
    : row.sectorLabel;
  const height = Math.max(10.5, titleLines.length * 3.4 + 6.4);
  return { height, titleLines, metaLine };
}

function drawRoleBadges(
  doc: jsPDF,
  roles: readonly TaskRole[],
  cellX: number,
  cellY: number,
  cellW: number,
  cellH: number
): void {
  if (roles.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.0);
    doc.setTextColor(...RACI_PDF_COLORS.textSecondary);
    doc.text("—", cellX + cellW / 2, cellY + cellH / 2 + 1.0, {
      align: "center",
    });
    return;
  }

  const pillW = 5.0;
  const pillH = 4.5;
  const gap = 1.2;
  const totalW = roles.length * pillW + (roles.length - 1) * gap;
  let startX = cellX + (cellW - totalW) / 2;
  const startY = cellY + (cellH - pillH) / 2;

  for (const role of roles) {
    const badge = RACI_ROLE_PDF_BADGES[role];
    doc.setFillColor(...badge.fill);
    doc.setDrawColor(...badge.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(startX, startY, pillW, pillH, 1.0, 1.0, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.9);
    doc.setTextColor(...badge.text);
    doc.text(role, startX + pillW / 2, startY + 3.15, { align: "center" });
    startX += pillW + gap;
  }
}

function drawRow(
  doc: jsPDF,
  row: RaciPdfRow,
  pageColumns: readonly RaciPdfPersonColumn[],
  y: number,
  visualIndex: number,
  measured: MeasuredRaciRow,
  taskColWidth: number,
  personColWidth: number
): void {
  const bg =
    visualIndex % 2 === 0
      ? RACI_PDF_COLORS.rowEvenBg
      : RACI_PDF_COLORS.rowOddBg;

  doc.setFillColor(...bg);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, measured.height, "F");

  doc.setDrawColor(...RACI_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.2);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, measured.height, "S");

  // Coluna Tarefa
  let textY = y + 4.3;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...RACI_PDF_COLORS.textPrimary);
  for (const line of measured.titleLines) {
    doc.text(line, MARGIN_X + 2.4, textY);
    textY += 3.4;
  }

  doc.setFont("helvetica", row.missingExecutor ? "bold" : "normal");
  doc.setFontSize(6.4);
  doc.setTextColor(
    ...(row.missingExecutor
      ? RACI_PDF_COLORS.negativeValue
      : RACI_PDF_COLORS.textSecondary)
  );
  doc.text(measured.metaLine, MARGIN_X + 2.4, textY);

  // Colunas de Integrantes
  let colX = MARGIN_X + taskColWidth;
  for (const person of pageColumns) {
    doc.setDrawColor(...RACI_PDF_COLORS.dividerLine);
    doc.line(colX, y, colX, y + measured.height);
    const assigned = row.rolesByPersonKey[person.key] ?? [];
    drawRoleBadges(doc, assigned, colX, y, personColWidth, measured.height);
    colX += personColWidth;
  }
}

function drawPageFooter(
  doc: jsPDF,
  pageNumber: number,
  totalPages: number,
  teamDisplayName: string,
  formattedDate: string
): void {
  const footerY = PAGE_HEIGHT - 8;
  doc.setDrawColor(...RACI_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.25);
  doc.line(MARGIN_X, footerY - 3.5, MARGIN_X + CONTENT_WIDTH, footerY - 3.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...RACI_PDF_COLORS.textSecondary);
  doc.text(
    `${teamDisplayName} • Matriz RACI de Responsabilidades • Emitido em ${formattedDate}`,
    MARGIN_X,
    footerY
  );
  doc.text(
    `Página ${pageNumber} de ${totalPages}`,
    MARGIN_X + CONTENT_WIDTH,
    footerY,
    { align: "right" }
  );
}

export async function exportRaciToPdf({
  tasks,
  members,
  teamName,
  filterLabel,
}: ExportRaciPdfParams): Promise<{
  filename: string;
  pageCount: number;
  rowCount: number;
}> {
  const data = buildRaciPdfData({
    tasks,
    members,
    teamName,
    filterLabel,
  });

  if (data.rows.length === 0) {
    throw new Error("Não há tarefas na Matriz RACI para exportar.");
  }

  const { jsPDF: JsPdfCtor } = await import("jspdf");

  const doc = new JsPdfCtor({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const now = new Date();
  const formattedDate = now.toLocaleDateString("pt-BR");
  const columnChunks = chunkRaciColumns(data.columns, MAX_PEOPLE_PER_PAGE);

  let isFirstPage = true;

  for (let chunkIndex = 0; chunkIndex < columnChunks.length; chunkIndex += 1) {
    const pageColumns = columnChunks[chunkIndex];
    const hasPeople = pageColumns.length > 0;
    const taskColWidth = hasPeople
      ? Math.max(66, Math.min(96, CONTENT_WIDTH - pageColumns.length * 22))
      : CONTENT_WIDTH;
    const personColWidth = hasPeople
      ? (CONTENT_WIDTH - taskColWidth) / pageColumns.length
      : 0;

    if (!isFirstPage) {
      doc.addPage("a4", "landscape");
    }
    isFirstPage = false;

    let cursorY = drawPageHeader(
      doc,
      data,
      pageColumns,
      chunkIndex,
      columnChunks.length,
      taskColWidth,
      personColWidth
    );
    let visualIndex = 0;

    for (const row of data.rows) {
      const measured = measureRow(doc, row, taskColWidth);

      if (cursorY + measured.height > CONTENT_BOTTOM) {
        doc.addPage("a4", "landscape");
        cursorY = drawPageHeader(
          doc,
          data,
          pageColumns,
          chunkIndex,
          columnChunks.length,
          taskColWidth,
          personColWidth
        );
        visualIndex = 0;
      }

      drawRow(
        doc,
        row,
        pageColumns,
        cursorY,
        visualIndex,
        measured,
        taskColWidth,
        personColWidth
      );
      cursorY += measured.height;
      visualIndex += 1;
    }
  }

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    drawPageFooter(doc, page, pageCount, data.teamDisplayName, formattedDate);
  }

  const filename = buildRaciPdfFilename(data.teamDisplayName, now);
  doc.save(filename);

  return {
    filename,
    pageCount,
    rowCount: data.rows.length,
  };
}
