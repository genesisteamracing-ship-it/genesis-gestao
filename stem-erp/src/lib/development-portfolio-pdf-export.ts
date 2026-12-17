import type { jsPDF } from "jspdf";
import type {
  DevelopmentLevelKey,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";
import {
  STATEMENT_PDF_COLORS,
  type RgbColor,
} from "./financial-statement-pdf-layout";
import {
  buildDevelopmentPortfolioPdfData,
  buildDevelopmentPortfolioPdfFilename,
  type DevelopmentPortfolioLevelCell,
  type DevelopmentPortfolioPdfData,
  type DevelopmentPortfolioPdfRow,
} from "./development-portfolio-pdf-layout";

const DEVELOPMENT_PDF_COLORS = STATEMENT_PDF_COLORS;

const DEVELOPMENT_LEVEL_PDF_BADGES: Record<
  DevelopmentLevelKey,
  { fill: RgbColor; border: RgbColor; text: RgbColor }
> = {
  INTRODUCTION: {
    fill: [241, 245, 249],
    border: [148, 163, 184],
    text: [51, 65, 85],
  },
  BEGINNER: {
    fill: [239, 246, 255],
    border: [29, 95, 214],
    text: [15, 61, 140],
  },
  INTERMEDIATE: {
    fill: [255, 251, 235],
    border: [217, 119, 6],
    text: [180, 83, 9],
  },
  ADVANCED: {
    fill: [236, 253, 245],
    border: [5, 150, 105],
    text: [4, 120, 87],
  },
};

export interface ExportDevelopmentPortfolioPdfParams {
  members: MemberDevelopmentSummaryDTO[];
  teamName?: string;
  filterLabel?: string;
}

const PAGE_WIDTH = 297; // A4 Paisagem (mm)
const PAGE_HEIGHT = 210;
const MARGIN_X = 12;
const MARGIN_TOP = 10;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 273mm
const CONTENT_BOTTOM = PAGE_HEIGHT - 16; // 194mm

interface PortfolioColumnSpec {
  key:
    | "member"
    | "sector"
    | "currentLevel"
    | "INTRODUCTION"
    | "BEGINNER"
    | "INTERMEDIATE"
    | "ADVANCED"
    | "overall";
  label: string;
  x: number;
  width: number;
  align: "left" | "center";
}

const PORTFOLIO_COLUMNS: readonly PortfolioColumnSpec[] = [
  { key: "member", label: "INTEGRANTE", x: MARGIN_X, width: 56, align: "left" },
  { key: "sector", label: "SETOR", x: MARGIN_X + 56, width: 40, align: "left" },
  { key: "currentLevel", label: "NÍVEL ATUAL", x: MARGIN_X + 96, width: 30, align: "center" },
  { key: "INTRODUCTION", label: "INTRODUÇÃO", x: MARGIN_X + 126, width: 25, align: "center" },
  { key: "BEGINNER", label: "INICIAL", x: MARGIN_X + 151, width: 25, align: "center" },
  { key: "INTERMEDIATE", label: "INTERMEDIÁRIO", x: MARGIN_X + 176, width: 28, align: "center" },
  { key: "ADVANCED", label: "AVANÇADO", x: MARGIN_X + 204, width: 25, align: "center" },
  { key: "overall", label: "EVOLUÇÃO GERAL", x: MARGIN_X + 229, width: 44, align: "center" },
] as const;

const COL_BY_KEY = Object.fromEntries(
  PORTFOLIO_COLUMNS.map((col) => [col.key, col])
) as Record<PortfolioColumnSpec["key"], PortfolioColumnSpec>;

const LEVEL_KEYS: readonly DevelopmentLevelKey[] = [
  "INTRODUCTION",
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
] as const;

interface MeasuredPortfolioRow {
  height: number;
  nameLines: string[];
  roleLines: string[];
  sectorLines: string[];
}

function drawPageHeader(doc: jsPDF, data: DevelopmentPortfolioPdfData): number {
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
  doc.text("Plano de Desenvolvimento de Membros", MARGIN_X + 4, bannerY + 6.8, {
    align: "left",
  });

  // Equipe e Filtro em Branco sobre o Azul
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.4);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.white);
  doc.text(
    `Equipe: ${data.teamDisplayName.toUpperCase()}  •  Matriz de Evolução (${data.filterLabel})`,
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
  doc.text("PORTFÓLIO", yellowCenterX, bannerY + 12.4, { align: "center" });

  // Faixa de KPIs resumidos por nível
  const metaY = bannerY + bannerH + 4.8;
  doc.setFontSize(7.5);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);

  const kpis: Array<[string, string]> = [
    ["Integrantes:", String(data.totalMembers)],
    ["Introdução:", String(data.levelCounts.INTRODUCTION)],
    ["Inicial:", String(data.levelCounts.BEGINNER)],
    ["Intermediário:", String(data.levelCounts.INTERMEDIATE)],
    ["Avançado:", String(data.levelCounts.ADVANCED)],
  ];

  let cursorX = MARGIN_X;
  for (const [label, value] of kpis) {
    doc.setFont("helvetica", "bold");
    doc.text(label, cursorX, metaY);
    cursorX += doc.getTextWidth(label) + 1.4;
    doc.setFont("helvetica", "normal");
    doc.text(value, cursorX, metaY);
    cursorX += doc.getTextWidth(value) + 6.5;
  }

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text(
    `Metas: ${data.totalGoals}  •  Tarefas: ${data.completedTasks}/${data.totalTasks}  •  Média geral: ${data.averageProgressPercent}%`,
    MARGIN_X + CONTENT_WIDTH,
    metaY,
    { align: "right" }
  );

  // Cabeçalho azul da tabela com filete amarelo inferior
  const headerY = metaY + 3.2;
  const headerH = 8.6;

  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
  doc.rect(MARGIN_X, headerY, CONTENT_WIDTH, headerH, "F");

  const accentH = 1.0;
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandYellow);
  doc.rect(MARGIN_X, headerY + headerH, CONTENT_WIDTH, accentH, "F");

  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.setLineWidth(0.25);
  for (let i = 1; i < PORTFOLIO_COLUMNS.length; i += 1) {
    const col = PORTFOLIO_COLUMNS[i];
    doc.line(col.x, headerY, col.x, headerY + headerH);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.1);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.white);
  for (const col of PORTFOLIO_COLUMNS) {
    if (col.align === "center") {
      doc.text(col.label, col.x + col.width / 2, headerY + 5.4, {
        align: "center",
      });
    } else {
      doc.text(col.label, col.x + 2.4, headerY + 5.4, { align: "left" });
    }
  }

  return headerY + headerH + accentH;
}

function measureRow(
  doc: jsPDF,
  row: DevelopmentPortfolioPdfRow
): MeasuredPortfolioRow {
  const padX = 2.4;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  const nameLines = doc.splitTextToSize(
    row.memberName,
    COL_BY_KEY.member.width - padX * 2
  ) as string[];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  const roleLines = doc.splitTextToSize(
    row.memberRoleLabel,
    COL_BY_KEY.member.width - padX * 2
  ) as string[];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  const sectorLines = doc.splitTextToSize(
    row.sectorLabel,
    COL_BY_KEY.sector.width - padX * 2
  ) as string[];

  const memberH = nameLines.length * 3.4 + roleLines.length * 3.0 + 4.4;
  const sectorH = sectorLines.length * 3.4 + 4.4;
  const height = Math.max(12.2, memberH, sectorH);

  return { height, nameLines, roleLines, sectorLines };
}

function drawLevelCell(
  doc: jsPDF,
  cell: DevelopmentPortfolioLevelCell,
  colX: number,
  colW: number,
  y: number,
  rowH: number
): void {
  const centerX = colX + colW / 2;
  const midY = y + rowH / 2;

  if (!cell.hasTasks) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
    doc.text("—", centerX, midY + 1.0, { align: "center" });
    return;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(
    ...(cell.isCompleted
      ? DEVELOPMENT_LEVEL_PDF_BADGES.ADVANCED.text
      : DEVELOPMENT_PDF_COLORS.textPrimary)
  );
  doc.text(cell.label, centerX, midY - 0.5, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.3);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  doc.text(
    `${cell.completedTasks}/${cell.totalTasks}`,
    centerX,
    midY + 3.0,
    { align: "center" }
  );
}

function drawRow(
  doc: jsPDF,
  row: DevelopmentPortfolioPdfRow,
  y: number,
  visualIndex: number,
  measured: MeasuredPortfolioRow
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
  for (let i = 1; i < PORTFOLIO_COLUMNS.length; i += 1) {
    const col = PORTFOLIO_COLUMNS[i];
    doc.line(col.x, y, col.x, y + measured.height);
  }

  // Coluna 1: Integrante
  let textY = y + 4.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);
  for (const line of measured.nameLines) {
    doc.text(line, COL_BY_KEY.member.x + padX, textY);
    textY += 3.4;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  for (const line of measured.roleLines) {
    doc.text(line, COL_BY_KEY.member.x + padX, textY);
    textY += 3.0;
  }

  // Coluna 2: Setor
  const sectorBlockH = measured.sectorLines.length * 3.4;
  let sectorY = y + (measured.height - sectorBlockH) / 2 + 2.6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);
  for (const line of measured.sectorLines) {
    doc.text(line, COL_BY_KEY.sector.x + padX, sectorY);
    sectorY += 3.4;
  }

  // Coluna 3: Badge de Nível Atual
  const badge = DEVELOPMENT_LEVEL_PDF_BADGES[row.currentLevel];
  const badgeW = 24.5;
  const badgeH = 5.4;
  const badgeX =
    COL_BY_KEY.currentLevel.x + (COL_BY_KEY.currentLevel.width - badgeW) / 2;
  const badgeY = y + (measured.height - badgeH) / 2;
  doc.setFillColor(...badge.fill);
  doc.setDrawColor(...badge.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.4, 1.4, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.6);
  doc.setTextColor(...badge.text);
  doc.text(row.currentLevelLabel, badgeX + badgeW / 2, badgeY + 3.7, {
    align: "center",
  });

  // Colunas 4 a 7: Progresso por Nível
  for (const key of LEVEL_KEYS) {
    const col = COL_BY_KEY[key];
    drawLevelCell(doc, row.levels[key], col.x, col.width, y, measured.height);
  }

  // Coluna 8: Evolução Geral (barra + percentual + metas/tarefas)
  const overallCol = COL_BY_KEY.overall;
  const centerX = overallCol.x + overallCol.width / 2;
  const midY = y + measured.height / 2;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text(
    `${row.overallProgressPercent}%  (${row.completedTasks}/${row.totalTasks})`,
    centerX,
    midY - 1.2,
    { align: "center" }
  );

  const barW = 32;
  const barH = 2.0;
  const barX = centerX - barW / 2;
  const barY = midY + 0.6;
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
  doc.roundedRect(barX, barY, barW, barH, 0.9, 0.9, "F");
  if (row.overallProgressPercent > 0) {
    const fillW = Math.max(
      1.6,
      (barW * Math.min(100, row.overallProgressPercent)) / 100
    );
    doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
    doc.roundedRect(barX, barY, fillW, barH, 0.9, 0.9, "F");
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.2);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  doc.text(
    `${row.totalGoals} ${row.totalGoals === 1 ? "meta" : "metas"}`,
    centerX,
    midY + 4.9,
    { align: "center" }
  );
}

function drawSummaryRow(
  doc: jsPDF,
  data: DevelopmentPortfolioPdfData,
  y: number
): void {
  const rowH = 8.2;
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.finalBalanceBg);
  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
  doc.setLineWidth(0.3);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, rowH, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text(
    `Resumo da Equipe: ${data.totalMembers} ${
      data.totalMembers === 1 ? "integrante" : "integrantes"
    }  •  ${data.totalGoals} ${data.totalGoals === 1 ? "meta" : "metas"}  •  ${
      data.completedTasks
    }/${data.totalTasks} tarefas concluídas`,
    MARGIN_X + 3,
    y + 5.2,
    { align: "left" }
  );

  doc.text(
    `Média Geral: ${data.averageProgressPercent}%`,
    MARGIN_X + CONTENT_WIDTH - 3,
    y + 5.2,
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
    `${teamDisplayName} • Tabela de Desenvolvimento para Portfólio • Emitido em ${formattedDate}`,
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

export async function exportDevelopmentPortfolioToPdf({
  members,
  teamName,
  filterLabel,
}: ExportDevelopmentPortfolioPdfParams): Promise<{
  filename: string;
  pageCount: number;
  rowCount: number;
}> {
  const data = buildDevelopmentPortfolioPdfData({
    members,
    teamName,
    filterLabel,
  });

  if (data.rows.length === 0) {
    throw new Error("Não há integrantes para exportar na tabela do portfólio.");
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

  const filename = buildDevelopmentPortfolioPdfFilename(
    data.teamDisplayName,
    now
  );
  doc.save(filename);

  return {
    filename,
    pageCount,
    rowCount: data.rows.length,
  };
}
