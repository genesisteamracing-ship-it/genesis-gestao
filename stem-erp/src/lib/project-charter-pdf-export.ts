import type { jsPDF } from "jspdf";
import { getStoredLocale, type AppLocale } from "@/lib/i18n/locale-types";
import {
  resolveTranslatedPdfText,
  translatePdfTexts,
} from "@/lib/i18n/pdf-translate-client";
import type { ProjectCharterBundleDTO } from "@/types/project-charter";
import { formatCurrencyBRL } from "./financial-statement-pdf-layout";
import {
  buildProjectCharterPdfData,
  buildProjectCharterPdfFilename,
  PROJECT_CHARTER_PDF_COLORS,
  type ProjectCharterPdfData,
} from "./project-charter-pdf-layout";

const PAGE_WIDTH = 297; // A4 Paisagem (mm)
const PAGE_HEIGHT = 210;
const MARGIN_X = 12;
const MARGIN_TOP = 10;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 273mm
const CONTENT_BOTTOM = PAGE_HEIGHT - 16; // 194mm

interface SimpleColumn {
  label: string;
  width: number;
  align?: "left" | "center" | "right";
}

function drawPageHeader(
  doc: jsPDF,
  data: ProjectCharterPdfData,
  locale: AppLocale
): number {
  const C = PROJECT_CHARTER_PDF_COLORS;
  const isEn = locale === "en-US";

  // Faixa superior azul + filete amarelo (padrão institucional)
  doc.setFillColor(...C.brandNavy);
  doc.rect(0, 0, PAGE_WIDTH, 16, "F");
  doc.setFillColor(...C.brandYellow);
  doc.rect(0, 16, PAGE_WIDTH, 1.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...C.white);
  doc.text(
    isEn ? "PROJECT CHARTER" : "TERMO DE ABERTURA DO PROJETO (PROJECT CHARTER)",
    MARGIN_X,
    10.5
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const metaRight = `${data.teamDisplayName}  |  ${data.seasonLabel}`;
  doc.text(metaRight, PAGE_WIDTH - MARGIN_X, 10.5, { align: "right" });

  return MARGIN_TOP + 13;
}

function addFooters(
  doc: jsPDF,
  data: ProjectCharterPdfData,
  locale: AppLocale
): void {
  const C = PROJECT_CHARTER_PDF_COLORS;
  const totalPages = doc.getNumberOfPages();
  const isEn = locale === "en-US";
  const generatedAt = new Date().toLocaleDateString(
    isEn ? "en-US" : "pt-BR"
  );

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setDrawColor(...C.dividerLine);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_X, PAGE_HEIGHT - 11, PAGE_WIDTH - MARGIN_X, PAGE_HEIGHT - 11);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.textSecondary);
    doc.text(
      `${data.teamDisplayName} • Project Charter • ${generatedAt}`,
      MARGIN_X,
      PAGE_HEIGHT - 6.5
    );
    doc.text(
      isEn ? `Page ${page} of ${totalPages}` : `Página ${page} de ${totalPages}`,
      PAGE_WIDTH - MARGIN_X,
      PAGE_HEIGHT - 6.5,
      { align: "right" }
    );
  }
}

function ensureSpace(
  doc: jsPDF,
  currentY: number,
  neededHeight: number,
  data: ProjectCharterPdfData,
  locale: AppLocale
): number {
  if (currentY + neededHeight <= CONTENT_BOTTOM) {
    return currentY;
  }
  doc.addPage();
  return drawPageHeader(doc, data, locale);
}

function drawSectionHeading(
  doc: jsPDF,
  y: number,
  title: string,
  data: ProjectCharterPdfData,
  locale: AppLocale
): number {
  const C = PROJECT_CHARTER_PDF_COLORS;
  const nextY = ensureSpace(doc, y, 14, data, locale);

  doc.setFillColor(...C.brandNavy);
  doc.rect(MARGIN_X, nextY, CONTENT_WIDTH, 7.2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...C.white);
  doc.text(title, MARGIN_X + 3, nextY + 5);

  return nextY + 9.5;
}

function drawEmptyNotice(
  doc: jsPDF,
  y: number,
  message: string,
  data: ProjectCharterPdfData,
  locale: AppLocale
): number {
  const C = PROJECT_CHARTER_PDF_COLORS;
  const nextY = ensureSpace(doc, y, 9, data, locale);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.5);
  doc.setTextColor(...C.textSecondary);
  doc.text(message, MARGIN_X + 2, nextY + 4);
  return nextY + 8.5;
}

function drawParagraphBlock(
  doc: jsPDF,
  y: number,
  text: string,
  emptyLabel: string,
  data: ProjectCharterPdfData,
  locale: AppLocale
): number {
  if (!text.trim()) {
    return drawEmptyNotice(doc, y, emptyLabel, data, locale);
  }
  const C = PROJECT_CHARTER_PDF_COLORS;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...C.textPrimary);

  const lines = doc.splitTextToSize(text, CONTENT_WIDTH - 4) as string[];
  let cursorY = y;
  const lineHeight = 4.6;

  for (const line of lines) {
    cursorY = ensureSpace(doc, cursorY, lineHeight + 1, data, locale);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...C.textPrimary);
    doc.text(line, MARGIN_X + 2, cursorY + 3.5);
    cursorY += lineHeight;
  }

  return cursorY + 4;
}

function drawBulletListBlock(
  doc: jsPDF,
  y: number,
  items: readonly string[],
  emptyLabel: string,
  data: ProjectCharterPdfData,
  locale: AppLocale
): number {
  if (items.length === 0) {
    return drawEmptyNotice(doc, y, emptyLabel, data, locale);
  }
  const C = PROJECT_CHARTER_PDF_COLORS;
  let cursorY = y;
  const lineHeight = 4.5;

  for (const item of items) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const wrapped = doc.splitTextToSize(item, CONTENT_WIDTH - 9) as string[];
    const blockHeight = wrapped.length * lineHeight + 1.5;
    cursorY = ensureSpace(doc, cursorY, blockHeight, data, locale);

    doc.setFillColor(...C.brandNavy);
    doc.circle(MARGIN_X + 3.5, cursorY + 2.4, 0.9, "F");

    doc.setTextColor(...C.textPrimary);
    wrapped.forEach((line, idx) => {
      doc.text(line, MARGIN_X + 7, cursorY + 3.5 + idx * lineHeight);
    });
    cursorY += blockHeight;
  }

  return cursorY + 3;
}

function drawTableHeader(
  doc: jsPDF,
  y: number,
  columns: readonly SimpleColumn[],
  bannerTitle?: string
): number {
  const C = PROJECT_CHARTER_PDF_COLORS;
  let cursorY = y;

  if (bannerTitle) {
    doc.setFillColor(...C.brandBlue);
    doc.rect(MARGIN_X, cursorY, CONTENT_WIDTH, 6.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...C.white);
    doc.text(bannerTitle, MARGIN_X + CONTENT_WIDTH / 2, cursorY + 4.5, {
      align: "center",
    });
    cursorY += 6.5;
  }

  doc.setFillColor(...C.finalBalanceBg);
  doc.setDrawColor(...C.dividerLine);
  doc.setLineWidth(0.2);

  let x = MARGIN_X;
  const headerH = 7.5;
  for (const col of columns) {
    doc.rect(x, cursorY, col.width, headerH, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(...C.brandNavy);
    const tx =
      col.align === "center"
        ? x + col.width / 2
        : col.align === "right"
          ? x + col.width - 2
          : x + 2;
    doc.text(col.label, tx, cursorY + 4.9, {
      align: col.align ?? "left",
      maxWidth: col.width - 4,
    });
    x += col.width;
  }

  return cursorY + headerH;
}

function drawDataTable(
  doc: jsPDF,
  y: number,
  columns: readonly SimpleColumn[],
  rows: readonly (readonly string[])[],
  emptyLabel: string,
  data: ProjectCharterPdfData,
  locale: AppLocale,
  options?: { bannerTitle?: string; highlightRowIndices?: Set<number> }
): number {
  if (rows.length === 0) {
    return drawEmptyNotice(doc, y, emptyLabel, data, locale);
  }
  const C = PROJECT_CHARTER_PDF_COLORS;
  const headerOverhead = options?.bannerTitle ? 14 : 7.5;
  let cursorY = ensureSpace(doc, y, headerOverhead + 10, data, locale);
  cursorY = drawTableHeader(doc, cursorY, columns, options?.bannerTitle);

  const lineHeight = 3.9;

  rows.forEach((row, rowIdx) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    const cellLines = columns.map((col, colIdx) =>
      (doc.splitTextToSize(row[colIdx] ?? "", col.width - 4) as string[])
    );
    const maxLines = Math.max(1, ...cellLines.map((l) => l.length));
    const rowH = Math.max(7, maxLines * lineHeight + 3);

    if (cursorY + rowH > CONTENT_BOTTOM) {
      doc.addPage();
      cursorY = drawPageHeader(doc, data, locale);
      cursorY = drawTableHeader(doc, cursorY, columns, options?.bannerTitle);
    }

    const isHighlighted = options?.highlightRowIndices?.has(rowIdx) ?? false;
    let x = MARGIN_X;
    for (let colIdx = 0; colIdx < columns.length; colIdx++) {
      const col = columns[colIdx];
      if (isHighlighted) {
        doc.setFillColor(...C.sectionBarBg);
      } else if (rowIdx % 2 === 1) {
        doc.setFillColor(...C.rowOddBg);
      } else {
        doc.setFillColor(...C.white);
      }
      doc.setDrawColor(...C.dividerLine);
      doc.setLineWidth(0.2);
      doc.rect(x, cursorY, col.width, rowH, "FD");

      doc.setFont("helvetica", isHighlighted ? "bold" : "normal");
      doc.setFontSize(8);
      doc.setTextColor(...C.textPrimary);

      const lines = cellLines[colIdx];
      lines.forEach((line, lIdx) => {
        const tx =
          col.align === "center"
            ? x + col.width / 2
            : col.align === "right"
              ? x + col.width - 2
              : x + 2;
        doc.text(line, tx, cursorY + 4.3 + lIdx * lineHeight, {
          align: col.align ?? "left",
        });
      });

      x += col.width;
    }

    cursorY += rowH;
  });

  return cursorY + 5;
}

function drawSignaturesBlock(
  doc: jsPDF,
  y: number,
  data: ProjectCharterPdfData,
  locale: AppLocale
): number {
  const isEn = locale === "en-US";
  if (data.signatures.length === 0) {
    return drawEmptyNotice(
      doc,
      y,
      isEn
        ? "No active team members registered for approval."
        : "Nenhum integrante ativo cadastrado para aprovação.",
      data,
      locale
    );
  }

  const C = PROJECT_CHARTER_PDF_COLORS;
  const cols = 3;
  const gap = 6;
  const boxW = (CONTENT_WIDTH - gap * (cols - 1)) / cols;
  const boxH = 26;
  let cursorY = y;

  for (let i = 0; i < data.signatures.length; i += cols) {
    cursorY = ensureSpace(doc, cursorY, boxH + 4, data, locale);
    const slice = data.signatures.slice(i, i + cols);

    slice.forEach((member, colIdx) => {
      const x = MARGIN_X + colIdx * (boxW + gap);
      doc.setDrawColor(...C.dividerLine);
      doc.setFillColor(...C.white);
      doc.setLineWidth(0.25);
      doc.roundedRect(x, cursorY, boxW, boxH, 1.5, 1.5, "FD");

      // Linha de assinatura
      doc.setDrawColor(...C.brandNavy);
      doc.setLineWidth(0.3);
      doc.line(x + 5, cursorY + 12, x + boxW - 5, cursorY + 12);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...C.textPrimary);
      doc.text(member.name, x + 5, cursorY + 16.5, { maxWidth: boxW - 10 });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...C.textSecondary);
      doc.text(member.roleLabel, x + 5, cursorY + 20.5, { maxWidth: boxW - 10 });

      doc.text(
        isEn ? "Date: ____/____/______" : "Data: ____/____/______",
        x + 5,
        cursorY + 24.2
      );
    });

    cursorY += boxH + 4;
  }

  return cursorY;
}

export async function exportProjectCharterPdf(
  bundle: ProjectCharterBundleDTO,
  localeInput?: AppLocale
): Promise<void> {
  const locale = localeInput ?? getStoredLocale();
  const isEn = locale === "en-US";
  const data = buildProjectCharterPdfData(bundle, locale);

  // Tradução dinâmica em lote quando o idioma ativo for Inglês
  let translationMap = new Map<string, string>();
  if (isEn) {
    const textsToTranslate: string[] = [
      data.projectDescription,
      data.projectJustification,
      data.keyMilestones,
      ...data.members.flatMap((m) => [m.roleLabel, m.responsibility]),
      ...data.evaluationCriteria.flatMap((c) => [
        c.acceptanceCriteria,
        c.testingAndEvaluation,
        c.deliveryDate,
        c.responsibleDepartment,
        c.reviewApprovalAndAcceptance,
      ]),
      ...data.assumptions,
      ...data.constraints,
      ...data.resources,
      ...data.risks.rows.flatMap((r) => [r.title, r.subtitle, r.observations]),
      ...data.communication.rows.flatMap((r) => [
        r.contentApproach,
        r.responsibleLabel ?? "",
      ]),
      ...data.budget.rows.flatMap((r) => [
        r.resourcePrimary,
        r.resourceSecondary,
      ]),
    ].filter((t) => t.trim().length > 0);

    if (textsToTranslate.length > 0) {
      const result = await translatePdfTexts(textsToTranslate, {
        locale,
        context: "STEM Racing Project Charter document",
      });
      translationMap = result.translations;
    }
  }

  const tr = (value: string): string =>
    isEn ? resolveTranslatedPdfText(value, translationMap, locale) : value;

  const { jsPDF: JsPdfCtor } = await import("jspdf");
  const doc = new JsPdfCtor({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const notInformed = isEn ? "Not informed." : "Não informado.";
  let y = drawPageHeader(doc, data, locale);

  // 1. Members and Their Roles
  y = drawSectionHeading(doc, y, data.sectionTitles[0], data, locale);
  y = drawDataTable(
    doc,
    y,
    [
      { label: isEn ? "Member" : "Integrante", width: 65 },
      { label: isEn ? "Role" : "Cargo / Função", width: 68 },
      { label: isEn ? "Responsibilities" : "Responsabilidades", width: 140 },
    ],
    data.members.map((m) => [
      m.name,
      tr(m.roleLabel),
      m.responsibility ? tr(m.responsibility) : "-",
    ]),
    isEn ? "No active members registered." : "Nenhum integrante ativo cadastrado.",
    data,
    locale
  );

  // 2. Project Description
  y = drawSectionHeading(doc, y, data.sectionTitles[1], data, locale);
  y = drawParagraphBlock(
    doc,
    y,
    tr(data.projectDescription),
    notInformed,
    data,
    locale
  );

  // 3. Project Justification
  y = drawSectionHeading(doc, y, data.sectionTitles[2], data, locale);
  y = drawParagraphBlock(
    doc,
    y,
    tr(data.projectJustification),
    notInformed,
    data,
    locale
  );

  // 4. Key Milestones
  y = drawSectionHeading(doc, y, data.sectionTitles[3], data, locale);
  y = drawParagraphBlock(
    doc,
    y,
    tr(data.keyMilestones),
    notInformed,
    data,
    locale
  );

  // 5. Evaluation Criteria (tabela fiel à imagem de referência)
  y = drawSectionHeading(doc, y, data.sectionTitles[4], data, locale);
  y = drawDataTable(
    doc,
    y,
    [
      {
        label: isEn ? "Acceptance Criteria" : "Critério de Aceitação",
        width: 50,
        align: "center",
      },
      {
        label: isEn ? "Testing and Evaluation" : "Testes e Avaliação",
        width: 82,
        align: "center",
      },
      {
        label: isEn ? "Delivery Date" : "Prazo de Entrega",
        width: 47,
        align: "center",
      },
      {
        label: isEn ? "Responsible Department" : "Departamento Responsável",
        width: 47,
        align: "center",
      },
      {
        label: isEn
          ? "Review, Approval, and Acceptance"
          : "Revisão, Aprovação e Aceitação",
        width: 47,
        align: "center",
      },
    ],
    data.evaluationCriteria.map((c) => [
      tr(c.acceptanceCriteria),
      tr(c.testingAndEvaluation),
      tr(c.deliveryDate),
      tr(c.responsibleDepartment),
      tr(c.reviewApprovalAndAcceptance),
    ]),
    isEn
      ? "No evaluation criteria registered."
      : "Nenhum critério de avaliação cadastrado.",
    data,
    locale,
    { bannerTitle: isEn ? "Evaluation Criteria" : "Critérios de Avaliação" }
  );

  // 6. Assumptions
  y = drawSectionHeading(doc, y, data.sectionTitles[5], data, locale);
  y = drawBulletListBlock(
    doc,
    y,
    data.assumptions.map(tr),
    isEn ? "No assumptions registered." : "Nenhuma premissa cadastrada.",
    data,
    locale
  );

  // 7. Constraints
  y = drawSectionHeading(doc, y, data.sectionTitles[6], data, locale);
  y = drawBulletListBlock(
    doc,
    y,
    data.constraints.map(tr),
    isEn ? "No constraints registered." : "Nenhuma restrição cadastrada.",
    data,
    locale
  );

  // 8. Risks (tabela do PDF de Riscos)
  y = drawSectionHeading(doc, y, data.sectionTitles[7], data, locale);
  y = drawDataTable(
    doc,
    y,
    [
      { label: isEn ? "SECTOR" : "SETOR", width: 28 },
      { label: isEn ? "PROBABILITY" : "PROBABILIDADE", width: 32, align: "center" },
      { label: isEn ? "CONSEQUENCE" : "CONSEQUÊNCIA", width: 32, align: "center" },
      { label: isEn ? "NAME" : "NOME", width: 78 },
      { label: isEn ? "RISK" : "RISCO", width: 26, align: "center" },
      { label: isEn ? "NOTES" : "OBSERVAÇÕES", width: 77 },
    ],
    data.risks.rows.map((r) => [
      r.sectorLabel,
      r.probabilityLabel,
      r.consequenceLabel,
      r.subtitle ? `${tr(r.title)} — ${tr(r.subtitle)}` : tr(r.title),
      r.priorityLabel,
      tr(r.observations),
    ]),
    isEn ? "No risks registered." : "Nenhum risco cadastrado.",
    data,
    locale
  );

  // 9. Stakeholders (tabela do relatório PDF de Stakeholders)
  y = drawSectionHeading(doc, y, data.sectionTitles[8], data, locale);
  y = drawDataTable(
    doc,
    y,
    [
      { label: "Stakeholder", width: 68 },
      { label: isEn ? "Organization / Role" : "Organização / Cargo", width: 65 },
      { label: isEn ? "Group" : "Grupo", width: 45 },
      { label: isEn ? "Quadrant" : "Quadrante", width: 55 },
      { label: isEn ? "Engagement" : "Engajamento", width: 40 },
    ],
    data.stakeholderRows.map((s) => [
      s.name,
      s.subtitle || "-",
      s.groupLabel,
      s.quadrantLabel,
      s.engagementLabel,
    ]),
    isEn ? "No stakeholders registered." : "Nenhum stakeholder cadastrado.",
    data,
    locale
  );

  // 10. Communication Plan (tabela da Matriz de Comunicação)
  y = drawSectionHeading(doc, y, data.sectionTitles[9], data, locale);
  y = drawDataTable(
    doc,
    y,
    [
      { label: "Stakeholder", width: 52 },
      { label: isEn ? "Strategy" : "Estratégia", width: 40 },
      { label: isEn ? "Channel" : "Canal", width: 32, align: "center" },
      { label: isEn ? "Frequency" : "Frequência", width: 32, align: "center" },
      { label: isEn ? "Engagement" : "Engajamento", width: 35, align: "center" },
      { label: isEn ? "Content & Approach" : "Abordagem / Conteúdo", width: 82 },
    ],
    data.communication.rows.map((r) => [
      r.stakeholderName,
      r.strategyLabel,
      r.channelLabel,
      r.frequencyLabel,
      r.engagementPrimary,
      tr(r.contentApproach),
    ]),
    isEn
      ? "No communication plan registered."
      : "Nenhum plano de comunicação cadastrado.",
    data,
    locale
  );

  // 11. Resources (bullet list)
  y = drawSectionHeading(doc, y, data.sectionTitles[10], data, locale);
  y = drawBulletListBlock(
    doc,
    y,
    data.resources.map(tr),
    isEn ? "No resources registered." : "Nenhum recurso cadastrado.",
    data,
    locale
  );

  // 12. Budget (relatório de Orçamento)
  y = drawSectionHeading(doc, y, data.sectionTitles[11], data, locale);
  const budgetHighlight = new Set<number>();
  const budgetRows = data.budget.rows.map((r, idx) => {
    if (r.kind !== "RESOURCE") {
      budgetHighlight.add(idx);
    }
    return [
      r.code,
      r.monthLabel,
      r.strategyLabel,
      r.resourceSecondary
        ? `${tr(r.resourcePrimary)} (${tr(r.resourceSecondary)})`
        : tr(r.resourcePrimary),
      r.plannedFormatted,
    ];
  });
  y = drawDataTable(
    doc,
    y,
    [
      { label: isEn ? "CODE" : "CÓDIGO", width: 28, align: "center" },
      { label: isEn ? "MONTH" : "MÊS", width: 32, align: "center" },
      { label: isEn ? "STRATEGY" : "ESTRATÉGIA", width: 45 },
      { label: isEn ? "RESOURCE / SECTOR" : "RECURSO / SETOR", width: 128 },
      {
        label: isEn ? "PLANNED (BRL)" : "ORÇADO (R$)",
        width: 40,
        align: "right",
      },
    ],
    budgetRows,
    isEn
      ? `No budget items registered (${formatCurrencyBRL(0)}).`
      : `Nenhum item de orçamento cadastrado (${formatCurrencyBRL(0)}).`,
    data,
    locale,
    { highlightRowIndices: budgetHighlight }
  );

  // 13. Signatures and Approval (todos os membros exceto SUPER_ADMIN)
  y = drawSectionHeading(doc, y, data.sectionTitles[12], data, locale);
  drawSignaturesBlock(doc, y, {
    ...data,
    signatures: data.signatures.map((s) => ({
      ...s,
      roleLabel: tr(s.roleLabel),
    })),
  }, locale);

  addFooters(doc, data, locale);

  const filename = buildProjectCharterPdfFilename(
    bundle.team.name,
    bundle.team.seasonLabel,
    locale
  );
  doc.save(filename);
}
