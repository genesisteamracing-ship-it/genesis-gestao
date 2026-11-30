import type { AppLocale } from "@/lib/i18n/locale-types";
import {
  sanitizeBulletList,
  sanitizeEvaluationCriteria,
} from "@/lib/validations/project-charter";
import type {
  EvaluationCriterionItem,
  ProjectCharterBundleDTO,
  ProjectCharterMemberDTO,
} from "@/types/project-charter";
import {
  buildBudgetPlanningData,
  type BudgetPlanningData,
} from "./budget-planning-pdf-layout";
import {
  buildCommunicationMatrixPdfData,
  type CommunicationMatrixPdfData,
} from "./communication-matrix-pdf-layout";
import { STATEMENT_PDF_COLORS } from "./financial-statement-pdf-layout";
import { buildRisksPdfData, type RisksPdfData } from "./risks-pdf-layout";
import {
  buildStakeholdersPdfData,
  STAKEHOLDER_QUADRANT_CONFIG,
  type StakeholderQuadrantKey,
  type StakeholdersPdfData,
} from "./stakeholders-pdf-layout";

export const PROJECT_CHARTER_PDF_COLORS = STATEMENT_PDF_COLORS;

export interface CharterPdfMemberRow {
  id: string;
  name: string;
  roleLabel: string;
  responsibility: string;
}

export interface CharterPdfStakeholderRow {
  name: string;
  subtitle: string;
  groupLabel: string;
  quadrantLabel: string;
  engagementLabel: string;
}

export interface ProjectCharterPdfData {
  teamDisplayName: string;
  schoolOrOrg: string | null;
  seasonLabel: string;
  sectionTitles: readonly string[];
  members: CharterPdfMemberRow[];
  projectDescription: string;
  projectJustification: string;
  keyMilestones: string;
  evaluationCriteria: EvaluationCriterionItem[];
  assumptions: string[];
  constraints: string[];
  risks: RisksPdfData;
  stakeholders: StakeholdersPdfData;
  stakeholderRows: CharterPdfStakeholderRow[];
  communication: CommunicationMatrixPdfData;
  resources: string[];
  budget: BudgetPlanningData;
  signatures: Array<{ id: string; name: string; roleLabel: string }>;
}

const SECTION_TITLES_PT = [
  "1. Integrantes e Suas Funções",
  "2. Descrição do Projeto",
  "3. Justificativa do Projeto",
  "4. Marcos Principais",
  "5. Critérios de Avaliação",
  "6. Premissas",
  "7. Restrições",
  "8. Riscos",
  "9. Stakeholders",
  "10. Plano de Comunicação",
  "11. Recursos",
  "12. Orçamento",
  "13. Assinaturas e Aprovação",
] as const;

const SECTION_TITLES_EN = [
  "1. Members and Their Roles",
  "2. Project Description",
  "3. Project Justification",
  "4. Key Milestones",
  "5. Evaluation Criteria",
  "6. Assumptions",
  "7. Constraints",
  "8. Risks",
  "9. Stakeholders",
  "10. Communication Plan",
  "11. Resources",
  "12. Budget",
  "13. Signatures and Approval",
] as const;

const QUADRANT_LABELS_EN: Record<StakeholderQuadrantKey, string> = {
  MANAGE_CLOSELY: "Manage closely",
  KEEP_SATISFIED: "Keep satisfied",
  KEEP_INFORMED: "Keep informed",
  MONITOR: "Monitor",
};

export function filterCharterMembers(
  members: readonly ProjectCharterMemberDTO[],
  locale: AppLocale = "pt-BR"
): ProjectCharterMemberDTO[] {
  const defaultRole = locale === "en-US" ? "Team Member" : "Membro da Equipe";
  return members
    .filter((member) => member.userRole !== "SUPER_ADMIN")
    .map((member) => ({
      ...member,
      roleLabel: member.roleLabel.trim() || defaultRole,
    }));
}

export function buildProjectCharterPdfData(
  bundle: ProjectCharterBundleDTO,
  locale: AppLocale = "pt-BR"
): ProjectCharterPdfData {
  const safeMembers = filterCharterMembers(bundle.members, locale);
  const seasonDisplay =
    bundle.team.seasonLabel === "DEFAULT"
      ? locale === "en-US"
        ? "Current Season"
        : "Temporada atual"
      : bundle.team.seasonLabel;

  const memberRows: CharterPdfMemberRow[] = safeMembers.map((member) => ({
    id: member.id,
    name: member.name,
    roleLabel: member.roleLabel,
    responsibility:
      bundle.charter.memberResponsibilities[member.id]?.trim() || "",
  }));

  const risks = buildRisksPdfData({
    items: bundle.risks,
    teamName: bundle.team.name,
    seasonLabel: seasonDisplay,
    locale,
  });

  const stakeholders = buildStakeholdersPdfData({
    stakeholders: bundle.stakeholders,
    teamName: bundle.team.name,
    locale,
  });

  const quadrantOrder: StakeholderQuadrantKey[] = [
    "MANAGE_CLOSELY",
    "KEEP_SATISFIED",
    "KEEP_INFORMED",
    "MONITOR",
  ];

  const stakeholderRows: CharterPdfStakeholderRow[] = [];
  for (const key of quadrantOrder) {
    const cards = stakeholders.quadrants[key] ?? [];
    const quadrantLabel =
      locale === "en-US"
        ? QUADRANT_LABELS_EN[key]
        : STAKEHOLDER_QUADRANT_CONFIG[key].title;
    for (const card of cards) {
      stakeholderRows.push({
        name: card.name,
        subtitle: card.subtitle,
        groupLabel: card.groupLabel,
        quadrantLabel,
        engagementLabel: card.engagementLabel,
      });
    }
  }

  const communication = buildCommunicationMatrixPdfData({
    stakeholders: bundle.stakeholders,
    teamName: bundle.team.name,
    locale,
  });

  const budget = buildBudgetPlanningData({
    resources: bundle.budgetResources,
    teamName: bundle.team.name,
    seasonLabel: seasonDisplay,
    monthLabels: bundle.team.monthLabels,
    locale,
  });

  return {
    teamDisplayName: bundle.team.name,
    schoolOrOrg: bundle.team.schoolOrOrg,
    seasonLabel: seasonDisplay,
    sectionTitles: locale === "en-US" ? SECTION_TITLES_EN : SECTION_TITLES_PT,
    members: memberRows,
    projectDescription: bundle.charter.projectDescription.trim(),
    projectJustification: bundle.charter.projectJustification.trim(),
    keyMilestones: bundle.charter.keyMilestones.trim(),
    evaluationCriteria: sanitizeEvaluationCriteria(
      bundle.charter.evaluationCriteria
    ),
    assumptions: sanitizeBulletList(bundle.charter.assumptions),
    constraints: sanitizeBulletList(bundle.charter.constraints),
    risks,
    stakeholders,
    stakeholderRows,
    communication,
    resources: sanitizeBulletList(bundle.charter.resources),
    budget,
    signatures: safeMembers.map((member) => ({
      id: member.id,
      name: member.name,
      roleLabel: member.roleLabel,
    })),
  };
}

export function buildProjectCharterPdfFilename(
  teamName?: string,
  seasonLabel?: string,
  locale: AppLocale = "pt-BR"
): string {
  const teamSlug =
    (teamName || "equipe")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "equipe";

  const seasonSlug =
    seasonLabel && seasonLabel !== "DEFAULT"
      ? `-${seasonLabel
          .normalize("NFD")
          .replace(/\p{M}/gu, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")}`
      : "";

  const localeSuffix = locale === "en-US" ? "-en" : "";
  return `project-charter-${teamSlug}${seasonSlug}${localeSuffix}.pdf`;
}
