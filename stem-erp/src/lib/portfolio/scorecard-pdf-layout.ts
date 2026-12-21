import type { PortfolioEvaluationDTO } from "@/types/portfolio";

export interface ScorecardPdfSummary {
  percentage: number;
  statusLabel: string;
  totalCriteria: number;
  highPriorityCount: number;
}

export function computeScorecardSummary(
  evaluation: Pick<
    PortfolioEvaluationDTO,
    "totalScore" | "maxScore" | "criteriaBreakdown" | "priorityActions"
  >
): ScorecardPdfSummary {
  const safeMax = evaluation.maxScore > 0 ? evaluation.maxScore : 100;
  const percentage = Math.min(
    100,
    Math.max(0, Math.round((evaluation.totalScore / safeMax) * 1000) / 10)
  );

  const statusLabel =
    percentage >= 85
      ? "Nível World Finals"
      : percentage >= 70
        ? "Competitivo — Refinar Lacunas"
        : percentage >= 50
          ? "Em Desenvolvimento"
          : "Atenção Crítica";

  const highPriorityCount = evaluation.priorityActions.filter(
    (a) => a.priority === "HIGH"
  ).length;

  return {
    percentage,
    statusLabel,
    totalCriteria: evaluation.criteriaBreakdown.length,
    highPriorityCount,
  };
}

export function buildScorecardPdfFilename(params: {
  threadTitle: string;
  versionLabel: string;
}): string {
  const slug = `${params.threadTitle}-${params.versionLabel}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);

  return `scorecard-${slug || "portfolio"}.pdf`;
}
