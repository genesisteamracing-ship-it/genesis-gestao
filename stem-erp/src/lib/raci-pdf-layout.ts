import type { AppLocale } from "@/lib/i18n/locale-types";
import type { TaskPerson, TaskRecord, TaskRole } from "@/types/tasks";

export type RgbColor = readonly [number, number, number];

export interface RaciCellStyle {
  fill: RgbColor;
  text: RgbColor;
  isEmpty: boolean;
}

/**
 * Paleta oficial da marca (Azul & Amarelo) para exportação da Matriz RACI.
 * Cores oficiais fornecidas pela identidade visual:
 * - Azuis: #0048D6 (Principal), #0F58E8, #4A87FF
 * - Amarelos: #FFB800 (Principal), #FCCB4B, #FFDB7D
 */
export const RACI_PDF_PALETTE = {
  // Cores oficiais da marca
  bluePrincipal: [0, 72, 214] as RgbColor, // #0048D6
  blueMedium: [15, 88, 232] as RgbColor, // #0F58E8
  blueLight: [74, 135, 255] as RgbColor, // #4A87FF
  yellowPrincipal: [255, 184, 0] as RgbColor, // #FFB800
  yellowMedium: [252, 203, 75] as RgbColor, // #FCCB4B
  yellowLight: [255, 219, 125] as RgbColor, // #FFDB7D

  // Neutros de apoio
  white: [255, 255, 255] as RgbColor, // #FFFFFF
  darkText: [15, 23, 42] as RgbColor, // #0F172A (alto contraste em amarelos e azul claro)
  mutedText: [100, 116, 139] as RgbColor, // #64748B
  outerBorder: [219, 234, 254] as RgbColor, // #DBEAFE
  footerRule: [214, 224, 238] as RgbColor,
} as const;

export const RACI_ROLE_ORDER: readonly TaskRole[] = ["A", "R", "C", "I"] as const;

export const RACI_PDF_PAGE = {
  minWidth: 297, // A4 Paisagem (mm)
  minHeight: 210,
  marginX: 12,
  marginTop: 12,
  marginBottom: 16,
  titleBlockHeight: 11,
  legendHeight: 8,
  headerRowHeight: 11.5,
  minTaskColWidth: 56,
  maxTaskColWidth: 78,
  minMemberColWidth: 24,
  preferredMemberColWidth: 32,
  baseRowHeight: 10.5,
  lineHeight: 4.1,
  cellPaddingY: 2.6,
  gridLineWidth: 0.75,
} as const;

export interface RaciPdfColumn {
  key: string;
  name: string;
  available: boolean;
  x: number;
  width: number;
}

export interface RaciPdfCell {
  personKey: string;
  roles: TaskRole[];
  label: string;
  style: RaciCellStyle;
  x: number;
  width: number;
}

export interface RaciPdfRow {
  taskId: string;
  title: string;
  missingExecutor: boolean;
  y: number;
  height: number;
  cells: RaciPdfCell[];
}

export interface RaciPdfLegendItem {
  code: string;
  label: string;
  style: RaciCellStyle;
}

export interface RaciPdfLayoutResult {
  pageWidth: number;
  pageHeight: number;
  pageCount: number;
  title: string;
  subtitle: string;
  taskHeaderLabel: string;
  tableX: number;
  tableY: number;
  tableWidth: number;
  tableHeight: number;
  taskColWidth: number;
  headerHeight: number;
  legendY: number;
  columns: RaciPdfColumn[];
  rows: RaciPdfRow[];
  legend: RaciPdfLegendItem[];
}

export interface ComputeRaciPdfLayoutParams {
  tasks: TaskRecord[];
  members: TaskPerson[];
  teamName?: string;
  sectorLabel?: string;
  locale?: AppLocale;
}

/**
 * Ordena e deduplica papéis RACI seguindo a ordem canônica (A, R, C, I),
 * espelhando combinações como "A, R", "A, C" e "A, I".
 */
export function normalizeRaciRoles(roles: readonly TaskRole[]): TaskRole[] {
  const unique = new Set<TaskRole>(roles);
  return RACI_ROLE_ORDER.filter((role) => unique.has(role));
}

/**
 * Formata o texto exibido na célula da Matriz RACI (ex: "R", "A, C", "").
 */
export function formatRaciCellLabel(roles: readonly TaskRole[]): string {
  const normalized = normalizeRaciRoles(roles);
  return normalized.join(", ");
}

/**
 * Resolve cor de fundo e cor de texto da célula usando exclusivamente a paleta da marca.
 */
export function resolveRaciCellStyle(roles: readonly TaskRole[]): RaciCellStyle {
  const normalized = normalizeRaciRoles(roles);
  if (normalized.length === 0) {
    return {
      fill: RACI_PDF_PALETTE.white,
      text: RACI_PDF_PALETTE.darkText,
      isEmpty: true,
    };
  }

  const hasA = normalized.includes("A");
  const hasR = normalized.includes("R");
  const hasC = normalized.includes("C");

  if (hasA && normalized.length > 1) {
    return {
      fill: RACI_PDF_PALETTE.yellowMedium, // #FCCB4B
      text: RACI_PDF_PALETTE.darkText,
      isEmpty: false,
    };
  }

  if (hasA) {
    return {
      fill: RACI_PDF_PALETTE.yellowPrincipal, // #FFB800
      text: RACI_PDF_PALETTE.darkText,
      isEmpty: false,
    };
  }

  if (hasR) {
    return {
      fill: RACI_PDF_PALETTE.blueMedium, // #0F58E8
      text: RACI_PDF_PALETTE.white,
      isEmpty: false,
    };
  }

  if (hasC) {
    return {
      fill: RACI_PDF_PALETTE.blueLight, // #4A87FF
      text: RACI_PDF_PALETTE.darkText,
      isEmpty: false,
    };
  }

  return {
    fill: RACI_PDF_PALETTE.yellowLight, // #FFDB7D
    text: RACI_PDF_PALETTE.darkText,
    isEmpty: false,
  };
}

/**
 * Constrói a lista unificada de colunas (membros da equipe + eventuais participantes presentes nas tarefas).
 */
export function collectRaciPeople(
  tasks: readonly TaskRecord[],
  members: readonly TaskPerson[],
): TaskPerson[] {
  const map = new Map<string, TaskPerson>();
  for (const person of members) {
    map.set(person.key, person);
  }
  for (const task of tasks) {
    for (const { person } of task.roles) {
      map.set(person.key, person);
    }
  }
  return [...map.values()];
}

function estimateWrappedLines(text: string, maxCharsPerLine: number): number {
  const clean = text.trim();
  if (!clean) return 1;
  const words = clean.split(/\s+/);
  let lines = 1;
  let currentLen = 0;

  for (const word of words) {
    if (currentLen === 0) {
      currentLen = word.length;
    } else if (currentLen + 1 + word.length <= maxCharsPerLine) {
      currentLen += 1 + word.length;
    } else {
      lines += 1;
      currentLen = word.length;
    }
  }

  return Math.max(1, Math.min(lines, 4));
}

export function buildRaciPdfLegend(locale: AppLocale = "pt-BR"): RaciPdfLegendItem[] {
  const isEn = locale === "en-US";
  return [
    {
      code: "R",
      label: isEn ? "Responsible" : "Executa",
      style: resolveRaciCellStyle(["R"]),
    },
    {
      code: "A",
      label: isEn ? "Accountable" : "Responde pela entrega",
      style: resolveRaciCellStyle(["A"]),
    },
    {
      code: "C",
      label: isEn ? "Consulted" : "Consultado",
      style: resolveRaciCellStyle(["C"]),
    },
    {
      code: "I",
      label: isEn ? "Informed" : "Informado",
      style: resolveRaciCellStyle(["I"]),
    },
    {
      code: "A, +",
      label: isEn ? "Accountable + other role" : "A combinado com outro papel",
      style: resolveRaciCellStyle(["A", "R"]),
    },
  ];
}

export function buildRaciPdfFilename(
  teamName?: string,
  date: Date = new Date(),
  locale: AppLocale = "pt-BR",
): string {
  const prefix = locale === "en-US" ? "raci-matrix" : "matriz-raci";
  const slug = (teamName ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return slug ? `${prefix}-${slug}-${yyyy}-${mm}-${dd}.pdf` : `${prefix}-${yyyy}-${mm}-${dd}.pdf`;
}

/**
 * Calcula toda a geometria da Matriz RACI em PDF (página única escalável,
 * sem quebrar colunas entre páginas).
 */
export function computeRaciPdfLayout({
  tasks,
  members,
  teamName,
  sectorLabel,
  locale = "pt-BR",
}: ComputeRaciPdfLayoutParams): RaciPdfLayoutResult {
  const isEn = locale === "en-US";
  const legend = buildRaciPdfLegend(locale);
  const titleBase = isEn ? "RACI MATRIX" : "MATRIZ RACI";
  const title = teamName?.trim() ? `${titleBase} — ${teamName.trim()}` : titleBase;
  const taskHeaderLabel = isEn ? "Task" : "Tarefa";

  if (tasks.length === 0) {
    return {
      pageWidth: RACI_PDF_PAGE.minWidth,
      pageHeight: RACI_PDF_PAGE.minHeight,
      pageCount: 0,
      title,
      subtitle: "",
      taskHeaderLabel,
      tableX: RACI_PDF_PAGE.marginX,
      tableY: RACI_PDF_PAGE.marginTop + RACI_PDF_PAGE.titleBlockHeight + RACI_PDF_PAGE.legendHeight,
      tableWidth: RACI_PDF_PAGE.minWidth - RACI_PDF_PAGE.marginX * 2,
      tableHeight: 0,
      taskColWidth: RACI_PDF_PAGE.minTaskColWidth,
      headerHeight: RACI_PDF_PAGE.headerRowHeight,
      legendY: RACI_PDF_PAGE.marginTop + RACI_PDF_PAGE.titleBlockHeight + 4.5,
      columns: [],
      rows: [],
      legend,
    };
  }

  const people = collectRaciPeople(tasks, members);
  const memberCount = people.length;

  const usableMinWidth = RACI_PDF_PAGE.minWidth - RACI_PDF_PAGE.marginX * 2;
  const taskColWidth = Math.min(
    RACI_PDF_PAGE.maxTaskColWidth,
    Math.max(RACI_PDF_PAGE.minTaskColWidth, usableMinWidth * 0.24),
  );

  let memberColWidth: number = RACI_PDF_PAGE.preferredMemberColWidth;
  if (memberCount > 0) {
    const availableForMembers = usableMinWidth - taskColWidth;
    const fitted = availableForMembers / memberCount;
    memberColWidth = Math.max(RACI_PDF_PAGE.minMemberColWidth, fitted);
  }

  const tableWidth =
    memberCount > 0 ? taskColWidth + memberCount * memberColWidth : usableMinWidth;
  const pageWidth = Math.max(RACI_PDF_PAGE.minWidth, tableWidth + RACI_PDF_PAGE.marginX * 2);

  const tableX = (pageWidth - tableWidth) / 2;
  const legendY = RACI_PDF_PAGE.marginTop + RACI_PDF_PAGE.titleBlockHeight + 4.2;
  const tableY = RACI_PDF_PAGE.marginTop + RACI_PDF_PAGE.titleBlockHeight + RACI_PDF_PAGE.legendHeight + 1.5;

  const columns: RaciPdfColumn[] = people.map((person, index) => ({
    key: person.key,
    name: person.name,
    available: person.available,
    x: tableX + taskColWidth + index * memberColWidth,
    width: memberColWidth,
  }));

  const maxTaskChars = Math.max(16, Math.floor((taskColWidth - 5) / 1.85));
  let cursorY = tableY + RACI_PDF_PAGE.headerRowHeight;

  const rows: RaciPdfRow[] = tasks.map((task) => {
    const rolesByPerson = new Map<string, TaskRole[]>();
    for (const { person, role } of task.roles) {
      const prev = rolesByPerson.get(person.key) ?? [];
      rolesByPerson.set(person.key, [...prev, role]);
    }

    const estimatedLines = estimateWrappedLines(task.title, maxTaskChars);
    const height = Math.max(
      RACI_PDF_PAGE.baseRowHeight,
      estimatedLines * RACI_PDF_PAGE.lineHeight + RACI_PDF_PAGE.cellPaddingY * 2,
    );

    const cells: RaciPdfCell[] = columns.map((col) => {
      const assigned = normalizeRaciRoles(rolesByPerson.get(col.key) ?? []);
      return {
        personKey: col.key,
        roles: assigned,
        label: formatRaciCellLabel(assigned),
        style: resolveRaciCellStyle(assigned),
        x: col.x,
        width: col.width,
      };
    });

    const row: RaciPdfRow = {
      taskId: task.id,
      title: task.title,
      missingExecutor: !task.roles.some(({ role }) => role === "R"),
      y: cursorY,
      height,
      cells,
    };

    cursorY += height;
    return row;
  });

  const tableHeight = cursorY - tableY;
  const requiredHeight = tableY + tableHeight + RACI_PDF_PAGE.marginBottom;
  const pageHeight = Math.max(RACI_PDF_PAGE.minHeight, requiredHeight);

  const taskWord = isEn
    ? tasks.length === 1
      ? "task"
      : "tasks"
    : tasks.length === 1
      ? "tarefa"
      : "tarefas";
  const memberWord = isEn
    ? memberCount === 1
      ? "member"
      : "members"
    : memberCount === 1
      ? "membro"
      : "membros";

  const summaryParts = [`${tasks.length} ${taskWord}`, `${memberCount} ${memberWord}`];
  if (sectorLabel?.trim()) {
    summaryParts.unshift(sectorLabel.trim());
  }

  return {
    pageWidth,
    pageHeight,
    pageCount: 1,
    title,
    subtitle: summaryParts.join(" • "),
    taskHeaderLabel,
    tableX,
    tableY,
    tableWidth,
    tableHeight,
    taskColWidth,
    headerHeight: RACI_PDF_PAGE.headerRowHeight,
    legendY,
    columns,
    rows,
    legend,
  };
}
