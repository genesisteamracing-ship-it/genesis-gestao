import { jsPDF } from "jspdf";
import type { PortfolioEvaluationDTO } from "@/types/portfolio";
import { getPortfolioAgent } from "@/lib/portfolio/agents/agent.registry";
import {
  buildScorecardPdfFilename,
  computeScorecardSummary,
} from "./scorecard-pdf-layout";

export function exportScorecardToPdf(params: {
  evaluation: PortfolioEvaluationDTO;
  threadTitle: string;
  teamName: string;
  season: string;
}): void {
  const { evaluation, threadTitle, teamName, season } = params;
  const agent = getPortfolioAgent(evaluation.category);
  const summary = computeScorecardSummary(evaluation);

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const marginX = 14;
  const maxWidth = 182;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > 280) {
      doc.addPage();
      y = 18;
    }
  };

  // Cabeçalho
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Relatório de Scorecard — Módulo Portfólio", marginX, y);
  y += 7;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `Equipe: ${teamName}  |  Temporada: ${season}  |  Disciplina: ${agent.shortName}`,
    marginX,
    y
  );
  y += 5;
  doc.text(
    `Portfólio: ${threadTitle} (${evaluation.portfolioVersionLabel})  |  Gerado em: ${new Date(
      evaluation.createdAt
    ).toLocaleDateString("pt-BR")}`,
    marginX,
    y
  );
  y += 8;

  // Resumo da Pontuação
  doc.setDrawColor(210, 210, 210);
  doc.roundedRect(marginX, y, maxWidth, 18, 2, 2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(
    `Pontuação Total: ${evaluation.totalScore.toFixed(1)} / ${evaluation.maxScore.toFixed(1)} (${summary.percentage}%)`,
    marginX + 4,
    y + 7
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `Classificação: ${summary.statusLabel}  |  Critérios avaliados: ${summary.totalCriteria}  |  Ações de Alta Prioridade: ${summary.highPriorityCount}`,
    marginX + 4,
    y + 14
  );
  y += 26;

  // Critérios
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("1. Detalhamento por Critério da Rubrica", marginX, y);
  y += 6;

  for (const criterion of evaluation.criteriaBreakdown) {
    ensureSpace(26);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    const pagesText =
      criterion.evidencePages.length > 0
        ? ` [Págs: ${criterion.evidencePages.join(", ")}]`
        : "";
    doc.text(
      `${criterion.code} — ${criterion.title}: ${criterion.score}/${criterion.maxScore}${pagesText}`,
      marginX,
      y
    );
    y += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    if (criterion.strengths.length > 0) {
      const lines = doc.splitTextToSize(
        `Pontos fortes: ${criterion.strengths.join("; ")}`,
        maxWidth
      );
      doc.text(lines, marginX + 2, y);
      y += lines.length * 4.2;
    }
    if (criterion.gaps.length > 0) {
      const lines = doc.splitTextToSize(
        `Lacunas: ${criterion.gaps.join("; ")}`,
        maxWidth
      );
      doc.text(lines, marginX + 2, y);
      y += lines.length * 4.2;
    }
    y += 3;
  }

  // Plano de Ação
  if (evaluation.priorityActions.length > 0) {
    ensureSpace(20);
    y += 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("2. Plano de Ação Priorizado", marginX, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    for (const action of evaluation.priorityActions) {
      ensureSpace(12);
      const pageLabel = action.page ? ` (Pág. ${action.page})` : "";
      const text = `[${action.priority}]${pageLabel} ${action.action} — Ganho esperado: ${action.expectedGain}`;
      const lines = doc.splitTextToSize(text, maxWidth);
      doc.text(lines, marginX, y);
      y += lines.length * 4.5 + 2;
    }
  }

  const filename = buildScorecardPdfFilename({
    threadTitle,
    versionLabel: evaluation.portfolioVersionLabel,
  });
  doc.save(filename);
}
