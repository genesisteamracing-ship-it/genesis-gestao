import type { jsPDF } from "jspdf";
import type { MemberDevelopmentSummaryDTO } from "@/types/member-development";
import {
  buildDevelopmentPdfData,
  buildDevelopmentPdfFilename,
  DEVELOPMENT_LEVEL_PDF_BADGES,
  DEVELOPMENT_PDF_COLORS,
  type DevelopmentPdfData,
  type DevelopmentPdfRow,
} from "./development-pdf-layout";

export interface ExportDevelopmentPdfParams {
  members: MemberDevelopmentSummaryDTO[];
  teamName?: string;
  filterLabel?: string;
  focusedMemberName?: string | null;
}

const PAGE_WIDTH = 297; // A4 Paisagem (mm)
const PAGE_HEIGHT = 210;
const MARGIN_X = 12;
const MARGIN_TOP = 10;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 273mm
const CONTENT_BOTTOM = PAGE_HEIGHT - 16; // 194mm

interface ColumnSpec {
  key: "member" | "level" | "goal" | "tasks" | "progress";
  label: string;
  x: number;
  width: number;
  align: "left" | "center";
}

const TABLE_COLUMNS: readonly ColumnSpec[] = [
  { key: "member", label: "INTEGRANTE / SETOR", x: MARGIN_X, width: 52, align: "left" },
  { key: "level", label: "NÍVEL ATUAL", x: MARGIN_X + 52, width: 30, align: "center" },
  { key: "goal", label: "META / NÍVEL", x: MARGIN_X + 82, width: 66, align: "left" },
  { key: "tasks", label: "TAREFAS DA META", x: MARGIN_X + 148, width: 93, align: "left" },
  { key: "progress", label: "PROGRESSO", x: MARGIN_X + 241, width: 32, align: "center" },
] as const;

const COL_BY_KEY = Object.fromEntries(
  TABLE_COLUMNS.map((col) => [col.key, col])
) as Record<ColumnSpec["key"], ColumnSpec>;

interface MeasuredDevelopmentRow {
  height: number;
  memberNameLines: string[];
  memberSubtitleLines: string[];
  goalTitleLines: string[];
  goalMetaLines: string[];
  taskLines: string[];
}

function drawPageHeader(doc: jsPDF, data: DevelopmentPdfData): number {
  const bannerY = MARGIN_TOP;
  const bannerH = 15.5;
  const splitTopX = MARGIN_X + CONTENT_WIDTH * 0.78;
  const splitBottomX = splitTopX - 9;

  // Bloco direito (Amarelo Ouro Gênesis)
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandYellow);
  doc.rect(MARGIN_X, bannerY, CONTENT_WIDTH, bannerH, "F");

  // Polígono esquerdo (Azul Gênesis com corte diagonal)
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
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
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandYellow);
  doc.text(
    data.focusedMemberName
      ? `Metas de Desenvolvimento — ${data.focusedMemberName}`
      : "Metas e Desenvolvimento dos Integrantes",
    MARGIN_X + 4,
    bannerY + 6.8,
    { align: "left" }
  );

  // Equipe e Filtro em Branco sobre o Azul
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.4);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.white);
  doc.text(
    `Equipe: ${data.teamDisplayName.toUpperCase()}  •  Escopo: ${data.filterLabel}`,
    MARGIN_X + 4,
    bannerY + 12.6,
    { align: "left" }
  );

  // Marca "GÊNESIS" sobre o Amarelo
  const yellowCenterX =
    splitTopX + (MARGIN_X + CONTENT_WIDTH - splitTopX) / 2 + 1;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text("GÊNESIS", yellowCenterX, bannerY + 8.1, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.text("DESENVOLVIMENTO", yellowCenterX, bannerY + 12.4, {
    align: "center",
  });

  // Barra de metadados resumidos
  const metaY = bannerY + bannerH + 4.8;
  doc.setFontSize(7.6);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);

  doc.setFont("helvetica", "bold");
  doc.text("Integrantes:", MARGIN_X, metaY);
  doc.setFont("helvetica", "normal");
  doc.text(String(data.totalMembers), MARGIN_X + 18, metaY);

  doc.setFont("helvetica", "bold");
  doc.text("Metas:", MARGIN_X + 32, metaY);
  doc.setFont("helvetica", "normal");
  doc.text(String(data.totalGoals), MARGIN_X + 43, metaY);

  doc.setFont("helvetica", "bold");
  doc.text("Tarefas concluídas:", MARGIN_X + 58, metaY);
  doc.setFont("helvetica", "normal");
  doc.text(`${data.completedTasks}/${data.totalTasks}`, MARGIN_X + 86, metaY);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text(
    `Progresso médio geral: ${data.averageProgressPercent}%`,
    MARGIN_X + CONTENT_WIDTH,
    metaY,
    { align: "right" }
  );

  // Cabeçalho azul da tabela com filete amarelo inferior
  const headerY = metaY + 3.2;
  const headerH = 8.4;

  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
  doc.rect(MARGIN_X, headerY, CONTENT_WIDTH, headerH, "F");

  const accentH = 1.0;
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandYellow);
  doc.rect(MARGIN_X, headerY + headerH, CONTENT_WIDTH, accentH, "F");

  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.setLineWidth(0.25);
  for (let i = 1; i < TABLE_COLUMNS.length; i += 1) {
    const col = TABLE_COLUMNS[i];
    doc.line(col.x, headerY, col.x, headerY + headerH);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.3);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.white);
  for (const col of TABLE_COLUMNS) {
    if (col.align === "center") {
      doc.text(col.label, col.x + col.width / 2, headerY + 5.3, {
        align: "center",
      });
    } else {
      doc.text(col.label, col.x + 2.4, headerY + 5.3, { align: "left" });
    }
  }

  return headerY + headerH + accentH;
}

function measureRow(doc: jsPDF, row: DevelopmentPdfRow): MeasuredDevelopmentRow {
  const padX = 2.4;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  const memberNameLines = doc.splitTextToSize(
    row.memberName,
    COL_BY_KEY.member.width - padX * 2
  ) as string[];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  const memberSubtitleLines = doc.splitTextToSize(
    row.memberSubtitle,
    COL_BY_KEY.member.width - padX * 2
  ) as string[];

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  const goalTitleLines = doc.splitTextToSize(
    row.goalTitle,
    COL_BY_KEY.goal.width - padX * 2
  ) as string[];

  const goalMetaParts: string[] = [];
  if (row.goalLevel) {
    goalMetaParts.push(`Nível: ${row.goalLevelLabel}`);
  }
  if (row.goalDueDateLabel) {
    goalMetaParts.push(`Prazo: ${row.goalDueDateLabel}`);
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  const goalMetaLines =
    goalMetaParts.length > 0
      ? (doc.splitTextToSize(
          goalMetaParts.join("  •  "),
          COL_BY_KEY.goal.width - padX * 2
        ) as string[])
      : [];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.0);
  const taskLines: string[] = [];
  for (const rawLine of row.tasksLines) {
    const wrapped = doc.splitTextToSize(
      rawLine,
      COL_BY_KEY.tasks.width - padX * 2
    ) as string[];
    taskLines.push(...wrapped);
  }

  const memberHeight =
    memberNameLines.length * 3.4 + memberSubtitleLines.length * 3.0 + 4.4;
  const goalHeight =
    goalTitleLines.length * 3.4 +
    (goalMetaLines.length > 0 ? goalMetaLines.length * 3.0 + 0.8 : 0) +
    4.4;
  const tasksHeight = Math.max(1, taskLines.length) * 3.3 + 4.4;

  const height = Math.max(11.5, memberHeight, goalHeight, tasksHeight);

  return {
    height,
    memberNameLines,
    memberSubtitleLines,
    goalTitleLines,
    goalMetaLines,
    taskLines,
  };
}

function drawRow(
  doc: jsPDF,
  row: DevelopmentPdfRow,
  y: number,
  visualIndex: number,
  measured: MeasuredDevelopmentRow
): void {
  const padX = 2.4;
  const bg =
    visualIndex % 2 === 0
      ? DEVELOPMENT_PDF_COLORS.rowEvenBg
      : DEVELOPMENT_PDF_COLORS.rowOddBg;

  doc.setFillColor(...bg);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, measured.height, "F");

  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.2);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, measured.height, "S");
  for (let i = 1; i < TABLE_COLUMNS.length; i += 1) {
    const col = TABLE_COLUMNS[i];
    doc.line(col.x, y, col.x, y + measured.height);
  }

  // Coluna 1: Integrante / Setor
  let textY = y + 4.4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);
  for (const line of measured.memberNameLines) {
    doc.text(line, COL_BY_KEY.member.x + padX, textY);
    textY += 3.4;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  for (const line of measured.memberSubtitleLines) {
    doc.text(line, COL_BY_KEY.member.x + padX, textY);
    textY += 3.0;
  }

  // Coluna 2: Badge de Nível Atual
  const badge = DEVELOPMENT_LEVEL_PDF_BADGES[row.memberLevel];
  const badgeW = 24;
  const badgeH = 5.2;
  const badgeX = COL_BY_KEY.level.x + (COL_BY_KEY.level.width - badgeW) / 2;
  const badgeY = y + (measured.height - badgeH) / 2;
  doc.setFillColor(...badge.fill);
  doc.setDrawColor(...badge.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.4, 1.4, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.7);
  doc.setTextColor(...badge.text);
  doc.text(row.memberLevelLabel, badgeX + badgeW / 2, badgeY + 3.6, {
    align: "center",
  });

  // Coluna 3: Meta / Nível / Prazo
  let goalY = y + 4.4;
  doc.setFont("helvetica", row.hasGoals ? "bold" : "italic");
  doc.setFontSize(7.5);
  doc.setTextColor(
    ...(row.hasGoals
      ? DEVELOPMENT_PDF_COLORS.textPrimary
      : DEVELOPMENT_PDF_COLORS.textSecondary)
  );
  for (const line of measured.goalTitleLines) {
    doc.text(line, COL_BY_KEY.goal.x + padX, goalY);
    goalY += 3.4;
  }
  if (measured.goalMetaLines.length > 0) {
    goalY += 0.4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
    for (const line of measured.goalMetaLines) {
      doc.text(line, COL_BY_KEY.goal.x + padX, goalY);
      goalY += 3.0;
    }
  }

  // Coluna 4: Tarefas
  let taskY = y + 4.4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.0);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);
  for (const line of measured.taskLines) {
    doc.text(line, COL_BY_KEY.tasks.x + padX, taskY);
    taskY += 3.3;
  }

  // Coluna 5: Progresso + barra visual compacta
  const progCenterX = COL_BY_KEY.progress.x + COL_BY_KEY.progress.width / 2;
  const midY = y + measured.height / 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text(row.progressLabel, progCenterX, midY - 0.6, { align: "center" });

  const barW = 22;
  const barH = 1.8;
  const barX = progCenterX - barW / 2;
  const barY = midY + 1.4;
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
  doc.roundedRect(barX, barY, barW, barH, 0.8, 0.8, "F");
  if (row.progressPercent > 0) {
    const fillW = Math.max(1.5, (barW * Math.min(100, row.progressPercent)) / 100);
    doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
    doc.roundedRect(barX, barY, fillW, barH, 0.8, 0.8, "F");
  }
}

function drawSummaryRow(doc: jsPDF, data: DevelopmentPdfData, y: number): void {
  const rowH = 8.0;
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.finalBalanceBg);
  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
  doc.setLineWidth(0.3);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, rowH, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text(
    `Resumo Consolidado: ${data.totalMembers} ${
      data.totalMembers === 1 ? "integrante" : "integrantes"
    }  •  ${data.totalGoals} ${data.totalGoals === 1 ? "meta" : "metas"}  •  ${
      data.completedTasks
    }/${data.totalTasks} tarefas concluídas`,
    MARGIN_X + 3,
    y + 5.1,
    { align: "left" }
  );

  doc.text(
    `Média: ${data.averageProgressPercent}%`,
    MARGIN_X + CONTENT_WIDTH - 3,
    y + 5.1,
    { align: "right" }
  );
}

function drawPageFooter(
  doc: jsPDF,
  pageNumber: number,
  totalPages: number,
  teamDisplayName: string,
  formattedDate: string
): void {
  const footerY = PAGE_HEIGHT - 8;
  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.25);
  doc.line(MARGIN_X, footerY - 3.5, MARGIN_X + CONTENT_WIDTH, footerY - 3.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  doc.text(
    `${teamDisplayName} • Relatório de Metas e Desenvolvimento • Emitido em ${formattedDate}`,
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

export async function exportDevelopmentToPdf({
  members,
  teamName,
  filterLabel,
  focusedMemberName,
}: ExportDevelopmentPdfParams): Promise<{
  filename: string;
  pageCount: number;
  rowCount: number;
}> {
  const data = buildDevelopmentPdfData({
    members,
    teamName,
    filterLabel,
    focusedMemberName,
  });

  if (data.rows.length === 0) {
    throw new Error("Não há integrantes ou metas para exportar.");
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

  let cursorY = drawPageHeader(doc, data);
  let visualIndex = 0;

  for (const row of data.rows) {
    const measured = measureRow(doc, row);

    if (cursorY + measured.height > CONTENT_BOTTOM) {
      doc.addPage("a4", "landscape");
      cursorY = drawPageHeader(doc, data);
      visualIndex = 0;
    }

    drawRow(doc, row, cursorY, visualIndex, measured);
    cursorY += measured.height;
    visualIndex += 1;
  }

  if (cursorY + 8.5 > CONTENT_BOTTOM) {
    doc.addPage("a4", "landscape");
    cursorY = drawPageHeader(doc, data);
  }
  drawSummaryRow(doc, data, cursorY);

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    drawPageFooter(doc, page, pageCount, data.teamDisplayName, formattedDate);
  }

  const filename = buildDevelopmentPdfFilename(
    data.teamDisplayName,
    now,
    data.focusedMemberName
  );
  doc.save(filename);

  return {
    filename,
    pageCount,
    rowCount: data.rows.length,
  };
}
