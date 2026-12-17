import type { jsPDF } from "jspdf";
import { getStoredLocale, type AppLocale } from "@/lib/i18n/locale-types";
import {
  resolveTranslatedPdfText,
  translatePdfTexts,
} from "@/lib/i18n/pdf-translate-client";
import type {
  DevelopmentLevelKey,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";
import {
  buildMemberDevelopmentPdfData,
  buildMemberDevelopmentPdfFilename,
  buildTeamDevelopmentPdfData,
  buildTeamDevelopmentPdfFilename,
  DEVELOPMENT_LEVEL_PDF_STYLES,
  DEVELOPMENT_PDF_COLORS,
  type MemberDevelopmentPdfData,
  type MemberDevelopmentPdfGoalRow,
  type TeamDevelopmentGoalOverviewRow,
  type TeamDevelopmentMemberPdfRow,
  type TeamDevelopmentPdfData,
} from "./member-development-pdf-layout";

export interface ExportMemberDevelopmentPdfParams {
  member: MemberDevelopmentSummaryDTO;
  teamName?: string;
  locale?: AppLocale;
}

export interface ExportTeamDevelopmentPdfParams {
  members: readonly MemberDevelopmentSummaryDTO[];
  teamName?: string;
  scopeLabel?: string;
  locale?: AppLocale;
}

export interface ExportDevelopmentPdfResult {
  filename: string;
  pageCount: number;
  translationFallback: boolean;
}

const PAGE_WIDTH = 210; // A4 Retrato (mm)
const PAGE_HEIGHT = 297;
const MARGIN_X = 12;
const MARGIN_TOP = 10;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 186mm
const CONTENT_BOTTOM = PAGE_HEIGHT - 16; // 281mm

function drawBicolorBanner(
  doc: jsPDF,
  title: string,
  teamDisplayName: string,
  locale: AppLocale,
): number {
  const isEn = locale === "en-US";
  const bannerY = MARGIN_TOP;
  const bannerH = 16.5;
  const splitTopX = MARGIN_X + CONTENT_WIDTH * 0.72;
  const splitBottomX = splitTopX - 8.5;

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

  // Título em Amarelo sobre Azul
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandYellow);
  doc.text(title, MARGIN_X + 3.5, bannerY + 7.2, { align: "left" });

  // Equipe em Branco sobre Azul
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.4);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.white);
  doc.text(
    `${isEn ? "Team" : "Equipe"}: ${teamDisplayName.toUpperCase()}`,
    MARGIN_X + 3.5,
    bannerY + 13.4,
    { align: "left" },
  );

  // Marca "GÊNESIS" sobre Amarelo
  const yellowCenterX =
    splitTopX + (MARGIN_X + CONTENT_WIDTH - splitTopX) / 2 + 1;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text("GÊNESIS", yellowCenterX, bannerY + 8.6, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.2);
  doc.text(
    isEn ? "MEMBER DEVELOPMENT" : "DESENVOLVIMENTO",
    yellowCenterX,
    bannerY + 13,
    { align: "center" },
  );

  return bannerY + bannerH;
}

function drawLevelPill(
  doc: jsPDF,
  text: string,
  level: DevelopmentLevelKey,
  centerX: number,
  centerY: number,
  pillWidth = 24,
): void {
  const style = DEVELOPMENT_LEVEL_PDF_STYLES[level];
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.4);

  const pillH = 4.6;
  const pillX = centerX - pillWidth / 2;
  const pillY = centerY - pillH / 2;

  doc.setFillColor(...style.fill);
  doc.setDrawColor(...style.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(pillX, pillY, pillWidth, pillH, 1.2, 1.2, "FD");

  doc.setTextColor(...style.text);
  doc.text(text, centerX, centerY + 0.85, { align: "center" });
}

function drawProgressBar(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  percent: number,
  isCompleted = false,
): void {
  const clamped = Math.max(0, Math.min(100, percent));

  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.progressTrack);
  doc.roundedRect(x, y, width, height, height / 2, height / 2, "F");

  if (clamped > 0) {
    const fillWidth = Math.max(height, (width * clamped) / 100);
    doc.setFillColor(
      ...(isCompleted || clamped >= 100
        ? DEVELOPMENT_PDF_COLORS.progressCompleted
        : DEVELOPMENT_PDF_COLORS.progressFill),
    );
    doc.roundedRect(
      x,
      y,
      Math.min(width, fillWidth),
      height,
      height / 2,
      height / 2,
      "F",
    );
  }
}

function drawPageFooter(
  doc: jsPDF,
  pageNumber: number,
  pageCount: number,
  teamName: string,
  reportTitle: string,
  formattedDate: string,
  locale: AppLocale,
): void {
  const isEn = locale === "en-US";
  const lineY = PAGE_HEIGHT - 11;
  const textY = PAGE_HEIGHT - 7;

  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.25);
  doc.line(MARGIN_X, lineY, MARGIN_X + CONTENT_WIDTH, lineY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  doc.text(
    isEn
      ? `${teamName} • ${reportTitle} • Issued on ${formattedDate}`
      : `${teamName} • ${reportTitle} • Emitido em ${formattedDate}`,
    MARGIN_X,
    textY,
    { align: "left" },
  );
  doc.text(
    isEn
      ? `Page ${pageNumber} of ${pageCount}`
      : `Página ${pageNumber} de ${pageCount}`,
    MARGIN_X + CONTENT_WIDTH,
    textY,
    { align: "right" },
  );
}

function drawSectionBar(doc: jsPDF, y: number, title: string): number {
  const barH = 6.2;
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.sectionBarBg);
  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.2);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, barH, "FD");

  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandYellow);
  doc.rect(MARGIN_X, y, 2, barH, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text(title, MARGIN_X + 4.2, y + 4.3, { align: "left" });

  return y + barH + 1.5;
}

function drawTableHeader(
  doc: jsPDF,
  y: number,
  cols: ReadonlyArray<{
    label: string;
    x: number;
    width: number;
    align: "left" | "center";
  }>,
): number {
  const headerH = 7.4;
  const accentH = 0.8;

  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, headerH, "F");
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.brandYellow);
  doc.rect(MARGIN_X, y + headerH, CONTENT_WIDTH, accentH, "F");

  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.setLineWidth(0.25);
  for (let i = 1; i < cols.length; i += 1) {
    doc.line(cols[i].x, y, cols[i].x, y + headerH);
  }
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, headerH + accentH, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.0);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.white);
  const labelY = y + headerH / 2 + 1.0;

  for (const col of cols) {
    if (col.align === "center") {
      doc.text(col.label, col.x + col.width / 2, labelY, { align: "center" });
    } else {
      doc.text(col.label, col.x + 2.2, labelY, { align: "left" });
    }
  }

  return y + headerH + accentH;
}

async function translateMemberDynamicTexts(
  member: MemberDevelopmentSummaryDTO,
  locale: AppLocale,
): Promise<{
  localized: MemberDevelopmentSummaryDTO;
  usedFallback: boolean;
}> {
  if (locale !== "en-US") {
    return { localized: member, usedFallback: false };
  }

  const dynamicTexts: Array<string | null | undefined> = [
    member.jobTitle,
    ...member.goals.flatMap((goal) => [
      goal.title,
      goal.description,
      ...goal.tasks.flatMap((task) => [task.title, task.description]),
    ]),
  ];

  const translated = await translatePdfTexts(dynamicTexts, {
    locale,
    context:
      "Member development PDF (job titles, development goals, descriptions, and tasks)",
  });

  const localized: MemberDevelopmentSummaryDTO = {
    ...member,
    jobTitle: member.jobTitle
      ? resolveTranslatedPdfText(member.jobTitle, translated.translations, locale)
      : member.jobTitle,
    goals: member.goals.map((goal) => ({
      ...goal,
      title: resolveTranslatedPdfText(goal.title, translated.translations, locale),
      description: goal.description
        ? resolveTranslatedPdfText(
            goal.description,
            translated.translations,
            locale,
          )
        : goal.description,
      tasks: goal.tasks.map((task) => ({
        ...task,
        title: resolveTranslatedPdfText(
          task.title,
          translated.translations,
          locale,
        ),
        description: task.description
          ? resolveTranslatedPdfText(
              task.description,
              translated.translations,
              locale,
            )
          : task.description,
      })),
    })),
  };

  return { localized, usedFallback: translated.usedFallback };
}

// ============================================================================
// RELATÓRIO INDIVIDUAL DE DESENVOLVIMENTO (PDF)
// ============================================================================

function drawIndividualHeader(
  doc: jsPDF,
  data: MemberDevelopmentPdfData,
  includeOverview: boolean,
  locale: AppLocale,
): number {
  const isEn = locale === "en-US";
  let cursorY = drawBicolorBanner(
    doc,
    isEn
      ? "Participant Development Report"
      : "Relatório Individual de Desenvolvimento",
    data.teamDisplayName,
    locale,
  );

  if (!includeOverview) {
    cursorY += 4.2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.6);
    doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
    doc.text(
      `${data.memberName}  •  ${data.sectorLabel}  •  ${data.currentLevelBadgeLabel}`,
      MARGIN_X,
      cursorY,
    );
    return cursorY + 3.2;
  }

  // Cartão de perfil do participante
  cursorY += 3.5;
  const profileH = 13.5;
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.sectionBarBg);
  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.25);
  doc.roundedRect(MARGIN_X, cursorY, CONTENT_WIDTH, profileH, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text(data.memberName, MARGIN_X + 3.2, cursorY + 5.2);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  doc.text(
    `${data.jobTitleLabel}  •  ${data.sectorLabel}  •  ${data.memberEmail}`,
    MARGIN_X + 3.2,
    cursorY + 10.2,
  );

  drawLevelPill(
    doc,
    data.currentLevelBadgeLabel,
    data.currentLevel,
    MARGIN_X + CONTENT_WIDTH - 19,
    cursorY + profileH / 2,
    32,
  );

  cursorY += profileH + 3.2;

  // 4 caixas KPI lado a lado
  const kpiGap = 3;
  const kpiW = (CONTENT_WIDTH - kpiGap * 3) / 4;
  const kpiH = 14.5;
  const kpis = [
    {
      label: isEn ? "CURRENT LEVEL" : "NÍVEL ATUAL",
      value: data.currentLevelBadgeLabel,
      sub: data.hasCompletedAllLevels
        ? isEn
          ? "All levels completed"
          : "Trilha concluída"
        : isEn
          ? "Automatic progression"
          : "Evolução automática",
      color: DEVELOPMENT_PDF_COLORS.brandBlue,
    },
    {
      label: isEn ? "LEVEL PROGRESS" : "PROGRESSO NO NÍVEL",
      value: `${data.currentLevelProgressPercent}%`,
      sub: `${data.currentLevelCompletedTasks}/${data.currentLevelTotalTasks} ${isEn ? "tasks" : "tarefas"}`,
      color: DEVELOPMENT_PDF_COLORS.brandNavy,
    },
    {
      label: isEn ? "TOTAL GOALS" : "METAS CADASTRADAS",
      value: String(data.totalGoals),
      sub: `${data.completedTasks}/${data.totalTasks} ${isEn ? "tasks done" : "tarefas feitas"}`,
      color: DEVELOPMENT_PDF_COLORS.textPrimary,
    },
    {
      label: isEn ? "OVERALL PROGRESS" : "PROGRESSO GERAL",
      value: `${data.overallProgressPercent}%`,
      sub: isEn ? "Across all 4 levels" : "Nos 4 níveis",
      color: DEVELOPMENT_PDF_COLORS.progressCompleted,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const boxX = MARGIN_X + idx * (kpiW + kpiGap);
    doc.setFillColor(...DEVELOPMENT_PDF_COLORS.white);
    doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
    doc.setLineWidth(0.25);
    doc.roundedRect(boxX, cursorY, kpiW, kpiH, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.9);
    doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
    doc.text(kpi.label, boxX + 2.8, cursorY + 4.1);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(kpi.value.length > 12 ? 8.2 : 10.2);
    doc.setTextColor(...kpi.color);
    doc.text(kpi.value, boxX + 2.8, cursorY + 9.4);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.2);
    doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
    doc.text(kpi.sub, boxX + 2.8, cursorY + 13.0);
  });

  cursorY += kpiH + 3.8;

  // Trilha dos 4 Níveis
  cursorY = drawSectionBar(
    doc,
    cursorY,
    isEn ? "1. FOUR-LEVEL PROGRESSION TRACK" : "1. TRILHA DOS 4 NÍVEIS",
  );

  const lvlGap = 2.6;
  const lvlW = (CONTENT_WIDTH - lvlGap * 3) / 4;
  const lvlH = 16.5;

  data.levels.forEach((levelItem, idx) => {
    const cardX = MARGIN_X + idx * (lvlW + lvlGap);
    const levelStyle = DEVELOPMENT_LEVEL_PDF_STYLES[levelItem.level];

    doc.setFillColor(
      ...(levelItem.isCurrentLevel
        ? DEVELOPMENT_PDF_COLORS.finalBalanceBg
        : DEVELOPMENT_PDF_COLORS.white),
    );
    doc.setDrawColor(
      ...(levelItem.isCurrentLevel
        ? DEVELOPMENT_PDF_COLORS.brandBlue
        : DEVELOPMENT_PDF_COLORS.dividerLine),
    );
    doc.setLineWidth(levelItem.isCurrentLevel ? 0.45 : 0.25);
    doc.roundedRect(cardX, cursorY, lvlW, lvlH, 1.5, 1.5, "FD");

    // Título do nível e %
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    doc.setTextColor(...levelStyle.text);
    doc.text(`${levelItem.order + 1}. ${levelItem.label}`, cardX + 2.5, cursorY + 4.8);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);
    doc.text(
      `${levelItem.progressPercent}%`,
      cardX + lvlW - 2.5,
      cursorY + 4.8,
      { align: "right" },
    );

    drawProgressBar(
      doc,
      cardX + 2.5,
      cursorY + 7.2,
      lvlW - 5,
      2.2,
      levelItem.progressPercent,
      levelItem.isLevelCompleted,
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
    const goalWord = isEn
      ? levelItem.totalGoals === 1
        ? "goal"
        : "goals"
      : levelItem.totalGoals === 1
        ? "meta"
        : "metas";
    doc.text(
      `${levelItem.completedTasks}/${levelItem.totalTasks} ${isEn ? "tasks" : "tarefas"} · ${levelItem.totalGoals} ${goalWord}`,
      cardX + 2.5,
      cursorY + 13.6,
    );
  });

  cursorY += lvlH + 4.5;

  return cursorY;
}

function measureGoalBlock(
  doc: jsPDF,
  goal: MemberDevelopmentPdfGoalRow,
): {
  headerHeight: number;
  titleLines: string[];
  descLines: string[];
  taskLayouts: Array<{
    titleLines: string[];
    descLines: string[];
    height: number;
    isCompleted: boolean;
  }>;
  totalHeight: number;
} {
  const innerWidth = CONTENT_WIDTH - 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  const titleLines = doc.splitTextToSize(goal.title, innerWidth - 42) as string[];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.0);
  const descLines = goal.description
    ? (doc.splitTextToSize(goal.description, innerWidth) as string[])
    : [];

  const headerHeight =
    4.6 +
    titleLines.length * 3.6 +
    (descLines.length > 0 ? descLines.length * 3.1 + 1.2 : 0) +
    4.6;

  const taskLayouts = goal.tasks.map((task) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    const tLines = doc.splitTextToSize(task.title, innerWidth - 10) as string[];

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.7);
    const dLines = task.description
      ? (doc.splitTextToSize(task.description, innerWidth - 10) as string[])
      : [];

    const height = Math.max(
      6.4,
      2.6 + tLines.length * 3.3 + (dLines.length > 0 ? dLines.length * 2.9 + 0.8 : 0),
    );
    return {
      titleLines: tLines,
      descLines: dLines,
      height,
      isCompleted: task.isCompleted,
    };
  });

  const tasksHeight =
    taskLayouts.length > 0
      ? taskLayouts.reduce((sum, item) => sum + item.height, 0) + 2.5
      : 7.5;

  return {
    headerHeight,
    titleLines,
    descLines,
    taskLayouts,
    totalHeight: headerHeight + tasksHeight,
  };
}

function drawGoalCard(
  doc: jsPDF,
  goal: MemberDevelopmentPdfGoalRow,
  startY: number,
  locale: AppLocale,
  ensureSpace: (neededHeight: number) => number,
): number {
  const isEn = locale === "en-US";
  const measured = measureGoalBlock(doc, goal);

  // Tenta manter o card inteiro junto se couber em uma página; caso contrário, garante cabeçalho + primeira tarefa
  const minAtomicHeight =
    measured.totalHeight <= CONTENT_BOTTOM - 45
      ? measured.totalHeight
      : measured.headerHeight + (measured.taskLayouts[0]?.height ?? 8);

  let y = ensureSpace(minAtomicHeight);

  // Cabeçalho da Meta
  doc.setFillColor(
    ...(goal.isCompleted
      ? DEVELOPMENT_PDF_COLORS.taskDoneFill
      : DEVELOPMENT_PDF_COLORS.sectionBarBg),
  );
  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, measured.headerHeight, "FD");

  let textY = y + 4.4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  measured.titleLines.forEach((line, idx) => {
    doc.text(line, MARGIN_X + 3.2, textY + idx * 3.6);
  });

  // Prazo + Progresso à direita
  const rightMeta = [
    goal.dueDateLabel
      ? `${isEn ? "Due" : "Prazo"}: ${goal.dueDateLabel}`
      : null,
    `${goal.completedTasks}/${goal.totalTasks} (${goal.progressPercent}%)`,
  ]
    .filter(Boolean)
    .join("  •  ");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.0);
  doc.setTextColor(
    ...(goal.isCompleted
      ? DEVELOPMENT_PDF_COLORS.progressCompleted
      : DEVELOPMENT_PDF_COLORS.brandBlue),
  );
  doc.text(rightMeta, MARGIN_X + CONTENT_WIDTH - 3.2, y + 4.4, {
    align: "right",
  });

  textY += measured.titleLines.length * 3.6;

  if (measured.descLines.length > 0) {
    textY += 0.6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.0);
    doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
    measured.descLines.forEach((line, idx) => {
      doc.text(line, MARGIN_X + 3.2, textY + idx * 3.1);
    });
    textY += measured.descLines.length * 3.1;
  }

  drawProgressBar(
    doc,
    MARGIN_X + 3.2,
    y + measured.headerHeight - 3.6,
    62,
    1.8,
    goal.progressPercent,
    goal.isCompleted,
  );

  y += measured.headerHeight;

  // Tarefas da Meta
  if (measured.taskLayouts.length === 0) {
    y = ensureSpace(7.5);
    doc.setFillColor(...DEVELOPMENT_PDF_COLORS.white);
    doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, 7.2, "FD");
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.0);
    doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
    doc.text(
      isEn
        ? "No tasks registered for this goal."
        : "Nenhuma tarefa cadastrada nesta meta.",
      MARGIN_X + 4,
      y + 4.6,
    );
    return y + 9.2;
  }

  for (const taskLayout of measured.taskLayouts) {
    y = ensureSpace(taskLayout.height);

    doc.setFillColor(...DEVELOPMENT_PDF_COLORS.white);
    doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
    doc.setLineWidth(0.2);
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, taskLayout.height, "FD");

    // Checkbox vetorial
    const boxSize = 3.2;
    const boxX = MARGIN_X + 3.6;
    const boxY = y + 2.0;
    if (taskLayout.isCompleted) {
      doc.setFillColor(...DEVELOPMENT_PDF_COLORS.taskDoneBorder);
      doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.taskDoneBorder);
      doc.roundedRect(boxX, boxY, boxSize, boxSize, 0.6, 0.6, "FD");
      doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.white);
      doc.setLineWidth(0.45);
      doc.line(boxX + 0.7, boxY + 1.65, boxX + 1.35, boxY + 2.35);
      doc.line(boxX + 1.35, boxY + 2.35, boxX + 2.55, boxY + 0.85);
    } else {
      doc.setFillColor(...DEVELOPMENT_PDF_COLORS.white);
      doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
      doc.setLineWidth(0.3);
      doc.roundedRect(boxX, boxY, boxSize, boxSize, 0.6, 0.6, "FD");
    }

    const contentX = boxX + boxSize + 2.6;
    doc.setFont("helvetica", taskLayout.isCompleted ? "normal" : "bold");
    doc.setFontSize(7.4);
    doc.setTextColor(
      ...(taskLayout.isCompleted
        ? DEVELOPMENT_PDF_COLORS.taskDoneText
        : DEVELOPMENT_PDF_COLORS.textPrimary),
    );
    taskLayout.titleLines.forEach((line, idx) => {
      doc.text(line, contentX, y + 4.1 + idx * 3.3);
    });

    if (taskLayout.descLines.length > 0) {
      const descStartY = y + 4.1 + taskLayout.titleLines.length * 3.3;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.7);
      doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
      taskLayout.descLines.forEach((line, idx) => {
        doc.text(line, contentX, descStartY + idx * 2.9);
      });
    }

    y += taskLayout.height;
  }

  return y + 3.0;
}

export async function exportMemberDevelopmentToPdf({
  member,
  teamName,
  locale,
}: ExportMemberDevelopmentPdfParams): Promise<ExportDevelopmentPdfResult> {
  const resolvedLocale = locale ?? getStoredLocale();
  const isEn = resolvedLocale === "en-US";

  const { localized, usedFallback } = await translateMemberDynamicTexts(
    member,
    resolvedLocale,
  );

  const data = buildMemberDevelopmentPdfData({
    member: localized,
    teamName,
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

  let cursorY = drawIndividualHeader(doc, data, true, resolvedLocale);

  const ensureSpace = (neededHeight: number): number => {
    if (cursorY + neededHeight > CONTENT_BOTTOM) {
      doc.addPage("a4", "portrait");
      cursorY = drawIndividualHeader(doc, data, false, resolvedLocale);
    }
    return cursorY;
  };

  cursorY = ensureSpace(12);
  cursorY = drawSectionBar(
    doc,
    cursorY,
    isEn ? "2. GOALS & TASKS BY LEVEL" : "2. METAS E TAREFAS POR NÍVEL",
  );

  for (const levelItem of data.levels) {
    cursorY = ensureSpace(14);

    // Subcabeçalho do nível
    const subH = 6.2;
    const style = DEVELOPMENT_LEVEL_PDF_STYLES[levelItem.level];
    doc.setFillColor(...style.fill);
    doc.setDrawColor(...style.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN_X, cursorY, CONTENT_WIDTH, subH, 1.0, 1.0, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.6);
    doc.setTextColor(...style.text);
    doc.text(
      `${isEn ? "Level" : "Nível"} ${levelItem.order + 1}: ${levelItem.label}`,
      MARGIN_X + 3,
      cursorY + 4.2,
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.text(
      `${levelItem.completedTasks}/${levelItem.totalTasks} ${isEn ? "tasks" : "tarefas"} (${levelItem.progressPercent}%)`,
      MARGIN_X + CONTENT_WIDTH - 3,
      cursorY + 4.2,
      { align: "right" },
    );

    cursorY += subH + 2.0;

    if (levelItem.goals.length === 0) {
      cursorY = ensureSpace(7.5);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7.1);
      doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
      doc.text(
        isEn
          ? "No goals registered at this level."
          : "Nenhuma meta cadastrada neste nível.",
        MARGIN_X + 3,
        cursorY + 3.5,
      );
      cursorY += 6.5;
      continue;
    }

    for (const goal of levelItem.goals) {
      cursorY = drawGoalCard(doc, goal, cursorY, resolvedLocale, ensureSpace);
    }
  }

  // Barra consolidada final
  cursorY = ensureSpace(10);
  const summaryH = 7.6;
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.finalBalanceBg);
  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
  doc.setLineWidth(0.35);
  doc.rect(MARGIN_X, cursorY, CONTENT_WIDTH, summaryH, "FD");

  const baselineY = cursorY + summaryH / 2 + 1.1;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text(
    isEn ? "S U M M A R Y" : "C O N S O L I D A D O",
    MARGIN_X + 2.5,
    baselineY,
  );
  doc.text(
    isEn
      ? `Level: ${data.currentLevelBadgeLabel}  •  Goals: ${data.totalGoals}  •  Tasks: ${data.completedTasks}/${data.totalTasks}  •  Overall: ${data.overallProgressPercent}%`
      : `Nível: ${data.currentLevelBadgeLabel}  •  Metas: ${data.totalGoals}  •  Tarefas: ${data.completedTasks}/${data.totalTasks}  •  Geral: ${data.overallProgressPercent}%`,
    MARGIN_X + CONTENT_WIDTH - 2.5,
    baselineY,
    { align: "right" },
  );

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    drawPageFooter(
      doc,
      page,
      pageCount,
      data.teamDisplayName,
      isEn
        ? `Participant Development — ${data.memberName}`
        : `Desenvolvimento Individual — ${data.memberName}`,
      formattedDate,
      resolvedLocale,
    );
  }

  const filename = buildMemberDevelopmentPdfFilename(
    data.memberName,
    data.teamDisplayName,
    now,
    resolvedLocale,
  );
  doc.save(filename);

  return { filename, pageCount, translationFallback: usedFallback };
}

// ============================================================================
// RELATÓRIO GERAL DE DESENVOLVIMENTO DOS PARTICIPANTES (PDF)
// ============================================================================

const TEAM_MEMBER_COLS_PT = [
  { key: "name", label: "PARTICIPANTE", x: MARGIN_X, width: 56, align: "left" as const },
  { key: "sector", label: "SETOR", x: MARGIN_X + 56, width: 32, align: "left" as const },
  { key: "level", label: "NÍVEL ATUAL", x: MARGIN_X + 88, width: 30, align: "center" as const },
  { key: "levelProgress", label: "NO NÍVEL", x: MARGIN_X + 118, width: 24, align: "center" as const },
  { key: "goals", label: "METAS", x: MARGIN_X + 142, width: 16, align: "center" as const },
  { key: "overall", label: "GERAL", x: MARGIN_X + 158, width: 28, align: "center" as const },
];

const TEAM_MEMBER_COLS_EN = [
  { key: "name", label: "PARTICIPANT", x: MARGIN_X, width: 56, align: "left" as const },
  { key: "sector", label: "SECTOR", x: MARGIN_X + 56, width: 32, align: "left" as const },
  { key: "level", label: "LEVEL", x: MARGIN_X + 88, width: 30, align: "center" as const },
  { key: "levelProgress", label: "IN LEVEL", x: MARGIN_X + 118, width: 24, align: "center" as const },
  { key: "goals", label: "GOALS", x: MARGIN_X + 142, width: 16, align: "center" as const },
  { key: "overall", label: "OVERALL", x: MARGIN_X + 158, width: 28, align: "center" as const },
];

const TEAM_GOALS_COLS_PT = [
  { key: "member", label: "PARTICIPANTE", x: MARGIN_X, width: 42, align: "left" as const },
  { key: "level", label: "NÍVEL", x: MARGIN_X + 42, width: 26, align: "center" as const },
  { key: "goal", label: "META", x: MARGIN_X + 68, width: 66, align: "left" as const },
  { key: "due", label: "PRAZO", x: MARGIN_X + 134, width: 22, align: "center" as const },
  { key: "progress", label: "PROGRESSO", x: MARGIN_X + 156, width: 30, align: "center" as const },
];

const TEAM_GOALS_COLS_EN = [
  { key: "member", label: "PARTICIPANT", x: MARGIN_X, width: 42, align: "left" as const },
  { key: "level", label: "LEVEL", x: MARGIN_X + 42, width: 26, align: "center" as const },
  { key: "goal", label: "GOAL", x: MARGIN_X + 68, width: 66, align: "left" as const },
  { key: "due", label: "DUE DATE", x: MARGIN_X + 134, width: 22, align: "center" as const },
  { key: "progress", label: "PROGRESS", x: MARGIN_X + 156, width: 30, align: "center" as const },
];

function drawTeamTopHeader(
  doc: jsPDF,
  data: TeamDevelopmentPdfData,
  includeKpis: boolean,
  locale: AppLocale,
): number {
  const isEn = locale === "en-US";
  let cursorY = drawBicolorBanner(
    doc,
    isEn
      ? "Participants Development Report"
      : "Relatório de Desenvolvimento dos Participantes",
    data.teamDisplayName,
    locale,
  );

  cursorY += 4.4;
  doc.setFontSize(7.5);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);

  doc.setFont("helvetica", "bold");
  doc.text(isEn ? "Scope:" : "Escopo:", MARGIN_X, cursorY);
  doc.setFont("helvetica", "normal");
  doc.text(data.scopeLabel, MARGIN_X + 13, cursorY);

  const distText = data.levelCounts
    .map((item) => `${item.label}: ${item.count}`)
    .join("  •  ");
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  doc.text(distText, MARGIN_X + CONTENT_WIDTH, cursorY, { align: "right" });

  if (!includeKpis) {
    return cursorY + 3.2;
  }

  cursorY += 3.2;

  const kpiGap = 3;
  const kpiW = (CONTENT_WIDTH - kpiGap * 3) / 4;
  const kpiH = 13.5;
  const kpis = [
    {
      label: isEn ? "PARTICIPANTS" : "PARTICIPANTES",
      value: String(data.totalMembers),
      color: DEVELOPMENT_PDF_COLORS.brandNavy,
    },
    {
      label: isEn ? "REGISTERED GOALS" : "METAS CADASTRADAS",
      value: String(data.totalGoals),
      color: DEVELOPMENT_PDF_COLORS.textPrimary,
    },
    {
      label: isEn ? "TASKS COMPLETED" : "TAREFAS CONCLUÍDAS",
      value: `${data.completedTasks}/${data.totalTasks}`,
      color: DEVELOPMENT_PDF_COLORS.progressCompleted,
    },
    {
      label: isEn ? "AVG. LEVEL PROGRESS" : "PROGRESSO MÉDIO",
      value: `${data.averageProgressPercent}%`,
      color: DEVELOPMENT_PDF_COLORS.brandBlue,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const boxX = MARGIN_X + idx * (kpiW + kpiGap);
    doc.setFillColor(...DEVELOPMENT_PDF_COLORS.white);
    doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
    doc.setLineWidth(0.25);
    doc.roundedRect(boxX, cursorY, kpiW, kpiH, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.1);
    doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
    doc.text(kpi.label, boxX + 2.8, cursorY + 4.3);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.8);
    doc.setTextColor(...kpi.color);
    doc.text(kpi.value, boxX + 2.8, cursorY + 10.6);
  });

  return cursorY + kpiH + 4.2;
}

function drawTeamMemberRow(
  doc: jsPDF,
  row: TeamDevelopmentMemberPdfRow,
  y: number,
  rowIndex: number,
  cols: typeof TEAM_MEMBER_COLS_PT,
): number {
  const height = 9.4;
  const bg =
    rowIndex % 2 === 0
      ? DEVELOPMENT_PDF_COLORS.rowEvenBg
      : DEVELOPMENT_PDF_COLORS.rowOddBg;

  doc.setFillColor(...bg);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, height, "F");

  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, height, "S");
  for (let i = 1; i < cols.length; i += 1) {
    doc.line(cols[i].x, y, cols[i].x, y + height);
  }

  // Nome + Cargo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);
  const nameText = (
    doc.splitTextToSize(row.name, cols[0].width - 4) as string[]
  )[0] ?? row.name;
  doc.text(nameText, cols[0].x + 2.2, y + 4.1);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.4);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  const jobText = (
    doc.splitTextToSize(row.jobTitleLabel, cols[0].width - 4) as string[]
  )[0] ?? row.jobTitleLabel;
  doc.text(jobText, cols[0].x + 2.2, y + 7.6);

  // Setor
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.9);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  const sectorText = (
    doc.splitTextToSize(row.sectorLabel, cols[1].width - 4) as string[]
  )[0] ?? row.sectorLabel;
  doc.text(sectorText, cols[1].x + 2.2, y + height / 2 + 1.0);

  // Pill de Nível
  drawLevelPill(
    doc,
    row.currentLevelLabel,
    row.currentLevel,
    cols[2].x + cols[2].width / 2,
    y + height / 2,
    cols[2].width - 3.5,
  );

  // Progresso no Nível
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
  doc.text(
    `${row.currentLevelProgressPercent}%`,
    cols[3].x + cols[3].width / 2,
    y + 4.1,
    { align: "center" },
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.3);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  doc.text(
    row.currentLevelTasksLabel,
    cols[3].x + cols[3].width / 2,
    y + 7.6,
    { align: "center" },
  );

  // Metas
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);
  doc.text(
    String(row.totalGoals),
    cols[4].x + cols[4].width / 2,
    y + height / 2 + 1.0,
    { align: "center" },
  );

  // Progresso Geral + barra
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.0);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);
  doc.text(
    `${row.overallProgressPercent}% (${row.completedTasks}/${row.totalTasks})`,
    cols[5].x + cols[5].width / 2,
    y + 3.9,
    { align: "center" },
  );
  drawProgressBar(
    doc,
    cols[5].x + 3.2,
    y + 5.7,
    cols[5].width - 6.4,
    1.8,
    row.overallProgressPercent,
    row.overallProgressPercent >= 100 && row.totalTasks > 0,
  );

  return y + height;
}

function drawTeamGoalRow(
  doc: jsPDF,
  row: TeamDevelopmentGoalOverviewRow,
  y: number,
  rowIndex: number,
  cols: typeof TEAM_GOALS_COLS_PT,
): number {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.1);
  const goalLines = doc.splitTextToSize(
    row.goalTitle,
    cols[2].width - 4.4,
  ) as string[];
  const memberLines = doc.splitTextToSize(
    row.memberName,
    cols[0].width - 4.4,
  ) as string[];
  const lineCount = Math.max(1, Math.min(3, Math.max(goalLines.length, memberLines.length)));
  const height = Math.max(8.0, lineCount * 3.3 + 2.8);

  const bg =
    rowIndex % 2 === 0
      ? DEVELOPMENT_PDF_COLORS.rowEvenBg
      : DEVELOPMENT_PDF_COLORS.rowOddBg;

  doc.setFillColor(...bg);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, height, "F");

  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.dividerLine);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, height, "S");
  for (let i = 1; i < cols.length; i += 1) {
    doc.line(cols[i].x, y, cols[i].x, y + height);
  }

  const centerY = y + height / 2;

  // Participante
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.1);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);
  const visibleMemberLines = memberLines.slice(0, 2);
  const mStartY =
    y + (height - visibleMemberLines.length * 3.2) / 2 + 2.4;
  visibleMemberLines.forEach((line, idx) => {
    doc.text(line, cols[0].x + 2.2, mStartY + idx * 3.2);
  });

  // Nível
  drawLevelPill(
    doc,
    row.levelLabel,
    row.level,
    cols[1].x + cols[1].width / 2,
    centerY,
    cols[1].width - 3,
  );

  // Meta
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.1);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textPrimary);
  const visibleGoalLines = goalLines.slice(0, 3);
  const gStartY =
    y + (height - visibleGoalLines.length * 3.2) / 2 + 2.4;
  visibleGoalLines.forEach((line, idx) => {
    doc.text(line, cols[2].x + 2.2, gStartY + idx * 3.2);
  });

  // Prazo
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.0);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.textSecondary);
  doc.text(
    row.dueDateLabel,
    cols[3].x + cols[3].width / 2,
    centerY + 1.0,
    { align: "center" },
  );

  // Progresso
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.1);
  doc.setTextColor(
    ...(row.isCompleted
      ? DEVELOPMENT_PDF_COLORS.progressCompleted
      : DEVELOPMENT_PDF_COLORS.brandBlue),
  );
  doc.text(
    `${row.progressPercent}% (${row.tasksLabel})`,
    cols[4].x + cols[4].width / 2,
    centerY + 1.0,
    { align: "center" },
  );

  return y + height;
}

export async function exportTeamDevelopmentToPdf({
  members,
  teamName,
  scopeLabel,
  locale,
}: ExportTeamDevelopmentPdfParams): Promise<ExportDevelopmentPdfResult> {
  const resolvedLocale = locale ?? getStoredLocale();
  const isEn = resolvedLocale === "en-US";

  if (members.length === 0) {
    throw new Error(
      isEn
        ? "There are no participants to export in the development report."
        : "Não há participantes para gerar o relatório de desenvolvimento.",
    );
  }

  let localizedMembers = [...members];
  let localizedScope = scopeLabel;
  let translationFallback = false;

  if (isEn) {
    const dynamicTexts: Array<string | null | undefined> = [
      scopeLabel,
      ...members.flatMap((member) => [
        member.jobTitle,
        ...member.goals.map((goal) => goal.title),
      ]),
    ];

    const translated = await translatePdfTexts(dynamicTexts, {
      locale: resolvedLocale,
      context:
        "Team participant development PDF (scope filter, member job titles, and goal titles)",
    });
    translationFallback = translated.usedFallback;

    if (scopeLabel) {
      localizedScope = resolveTranslatedPdfText(
        scopeLabel,
        translated.translations,
        resolvedLocale,
      );
    }

    localizedMembers = members.map((member) => ({
      ...member,
      jobTitle: member.jobTitle
        ? resolveTranslatedPdfText(
            member.jobTitle,
            translated.translations,
            resolvedLocale,
          )
        : member.jobTitle,
      goals: member.goals.map((goal) => ({
        ...goal,
        title: resolveTranslatedPdfText(
          goal.title,
          translated.translations,
          resolvedLocale,
        ),
      })),
    }));
  }

  const data = buildTeamDevelopmentPdfData({
    members: localizedMembers,
    teamName,
    scopeLabel: localizedScope,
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
  const memberCols = isEn ? TEAM_MEMBER_COLS_EN : TEAM_MEMBER_COLS_PT;
  const goalCols = isEn ? TEAM_GOALS_COLS_EN : TEAM_GOALS_COLS_PT;

  // Seção 1: Evolução por Participante
  let cursorY = drawTeamTopHeader(doc, data, true, resolvedLocale);
  cursorY = drawSectionBar(
    doc,
    cursorY,
    isEn
      ? "1. PARTICIPANT EVOLUTION OVERVIEW"
      : "1. EVOLUÇÃO DOS PARTICIPANTES",
  );
  cursorY = drawTableHeader(doc, cursorY, memberCols);

  let rowIdx = 0;
  for (const row of data.memberRows) {
    if (cursorY + 9.4 > CONTENT_BOTTOM) {
      doc.addPage("a4", "portrait");
      cursorY = drawTeamTopHeader(doc, data, false, resolvedLocale);
      cursorY = drawSectionBar(
        doc,
        cursorY,
        isEn
          ? "1. PARTICIPANT EVOLUTION OVERVIEW (CONT.)"
          : "1. EVOLUÇÃO DOS PARTICIPANTES (CONT.)",
      );
      cursorY = drawTableHeader(doc, cursorY, memberCols);
      rowIdx = 0;
    }
    cursorY = drawTeamMemberRow(doc, row, cursorY, rowIdx, memberCols);
    rowIdx += 1;
  }

  // Seção 2: Metas Registradas por Participante
  if (data.goalRows.length > 0) {
    cursorY += 5.0;
    if (cursorY + 24 > CONTENT_BOTTOM) {
      doc.addPage("a4", "portrait");
      cursorY = drawTeamTopHeader(doc, data, false, resolvedLocale);
    }

    cursorY = drawSectionBar(
      doc,
      cursorY,
      isEn
        ? "2. REGISTERED GOALS BREAKDOWN"
        : "2. DETALHAMENTO DE METAS POR PARTICIPANTE",
    );
    cursorY = drawTableHeader(doc, cursorY, goalCols);

    let goalRowIdx = 0;
    for (const goalRow of data.goalRows) {
      if (cursorY + 13 > CONTENT_BOTTOM) {
        doc.addPage("a4", "portrait");
        cursorY = drawTeamTopHeader(doc, data, false, resolvedLocale);
        cursorY = drawSectionBar(
          doc,
          cursorY,
          isEn
            ? "2. REGISTERED GOALS BREAKDOWN (CONT.)"
            : "2. DETALHAMENTO DE METAS POR PARTICIPANTE (CONT.)",
        );
        cursorY = drawTableHeader(doc, cursorY, goalCols);
        goalRowIdx = 0;
      }
      cursorY = drawTeamGoalRow(doc, goalRow, cursorY, goalRowIdx, goalCols);
      goalRowIdx += 1;
    }
  }

  // Barra consolidada final
  cursorY += 3.0;
  if (cursorY + 8.5 > CONTENT_BOTTOM) {
    doc.addPage("a4", "portrait");
    cursorY = drawTeamTopHeader(doc, data, false, resolvedLocale);
  }
  const summaryH = 7.6;
  doc.setFillColor(...DEVELOPMENT_PDF_COLORS.finalBalanceBg);
  doc.setDrawColor(...DEVELOPMENT_PDF_COLORS.brandBlue);
  doc.setLineWidth(0.35);
  doc.rect(MARGIN_X, cursorY, CONTENT_WIDTH, summaryH, "FD");
  const baselineY = cursorY + summaryH / 2 + 1.1;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...DEVELOPMENT_PDF_COLORS.brandNavy);
  doc.text(
    isEn ? "S U M M A R Y" : "C O N S O L I D A D O",
    MARGIN_X + 2.5,
    baselineY,
  );
  doc.text(
    isEn
      ? `Participants: ${data.totalMembers}  •  Goals: ${data.totalGoals}  •  Tasks: ${data.completedTasks}/${data.totalTasks}  •  Avg: ${data.averageProgressPercent}%`
      : `Participantes: ${data.totalMembers}  •  Metas: ${data.totalGoals}  •  Tarefas: ${data.completedTasks}/${data.totalTasks}  •  Média: ${data.averageProgressPercent}%`,
    MARGIN_X + CONTENT_WIDTH - 2.5,
    baselineY,
    { align: "right" },
  );

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    drawPageFooter(
      doc,
      page,
      pageCount,
      data.teamDisplayName,
      isEn
        ? "Participants Development Report"
        : "Relatório de Desenvolvimento dos Participantes",
      formattedDate,
      resolvedLocale,
    );
  }

  const filename = buildTeamDevelopmentPdfFilename(
    data.teamDisplayName,
    now,
    resolvedLocale,
  );
  doc.save(filename);

  return { filename, pageCount, translationFallback };
}
