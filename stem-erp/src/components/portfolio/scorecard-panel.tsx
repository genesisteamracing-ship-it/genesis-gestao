"use client";

import * as React from "react";
import { tv } from "tailwind-variants";
import { Award, Download, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { PortfolioEvaluationDTO } from "@/types/portfolio";
import { computeScorecardSummary } from "@/lib/portfolio/scorecard-pdf-layout";
import { exportScorecardToPdf } from "@/lib/portfolio/scorecard-pdf-export";

const priorityBadgeStyles = tv({
  base: "text-[10px] font-semibold",
  variants: {
    priority: {
      HIGH: "bg-destructive/15 text-destructive border-destructive/30",
      MEDIUM: "bg-warning/15 text-warning border-warning/30",
      LOW: "bg-muted text-muted-foreground border-border",
    },
  },
});

interface ScorecardPanelProps {
  evaluations: PortfolioEvaluationDTO[];
  threadTitle: string;
  teamName: string;
  season: string;
  canMutate: boolean;
  isGenerating: boolean;
  onGenerate: () => Promise<unknown>;
}

export function ScorecardPanel({
  evaluations,
  threadTitle,
  teamName,
  season,
  canMutate,
  isGenerating,
  onGenerate,
}: ScorecardPanelProps) {
  const [selectedId, setSelectedId] = React.useState<string | null>(
    evaluations[0]?.id ?? null
  );

  const active =
    evaluations.find((e) => e.id === selectedId) ?? evaluations[0] ?? null;

  return (
    <section aria-label="Scorecard estruturado" className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">
            Scorecard por Critério da Rubrica
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {active && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                exportScorecardToPdf({
                  evaluation: active,
                  threadTitle,
                  teamName,
                  season,
                })
              }
              className="w-full sm:w-auto gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar PDF
            </Button>
          )}
          {canMutate && (
            <Button
              type="button"
              size="sm"
              disabled={isGenerating}
              onClick={() => void onGenerate()}
              className="w-full sm:w-auto gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isGenerating ? "Avaliando..." : "Gerar Scorecard"}
            </Button>
          )}
        </div>
      </div>

      {!active ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-8 text-center">
          <Award className="h-8 w-8 text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">
            Nenhum Scorecard gerado ainda
          </p>
          <p className="text-xs text-muted-foreground">
            Gere uma avaliação estruturada para acompanhar a pontuação oficial entre versões.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {evaluations.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {evaluations.map((ev) => (
                <Button
                  key={ev.id}
                  type="button"
                  size="sm"
                  variant={ev.id === active.id ? "default" : "outline"}
                  onClick={() => setSelectedId(ev.id)}
                  className="h-7 text-xs"
                >
                  {ev.portfolioVersionLabel} ({ev.totalScore.toFixed(1)}/{ev.maxScore.toFixed(0)})
                </Button>
              ))}
            </div>
          )}

          {(() => {
            const summary = computeScorecardSummary(active);
            return (
              <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-2xl font-bold text-foreground">
                      {active.totalScore.toFixed(1)}{" "}
                      <span className="text-sm font-normal text-muted-foreground">
                        / {active.maxScore.toFixed(0)} pts ({summary.percentage}%)
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {active.portfolioVersionLabel} • {summary.statusLabel}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(active.createdAt).toLocaleDateString("pt-BR")}
                  </span>
                </div>
                <Progress value={summary.percentage} className="h-2" />
              </div>
            );
          })()}

          <div className="space-y-2.5">
            {active.criteriaBreakdown.map((c) => {
              const pct = c.maxScore > 0 ? Math.round((c.score / c.maxScore) * 100) : 0;
              return (
                <div
                  key={c.code}
                  className="rounded-xl border border-border bg-card p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {c.code} — {c.title}
                    </span>
                    <span className="text-xs font-semibold text-primary">
                      {c.score}/{c.maxScore} ({pct}%)
                    </span>
                  </div>
                  {c.evidencePages.length > 0 && (
                    <p className="text-[11px] text-muted-foreground">
                      Evidências: páginas {c.evidencePages.join(", ")}
                    </p>
                  )}
                  {c.gaps.length > 0 && (
                    <ul className="list-disc pl-4 text-xs text-muted-foreground space-y-0.5">
                      {c.gaps.map((gap, idx) => (
                        <li key={idx}>{gap}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          {active.priorityActions.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">
                Plano de Ação Priorizado
              </h3>
              <ul className="space-y-2">
                {active.priorityActions.map((act, idx) => (
                  <li
                    key={idx}
                    className="flex flex-col gap-1 border-b border-border/60 pb-2 last:border-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <Badge
                        variant="outline"
                        className={priorityBadgeStyles({ priority: act.priority })}
                      >
                        {act.priority}
                      </Badge>
                      <span className="text-xs text-foreground">
                        {act.page ? `[Pág. ${act.page}] ` : ""}
                        {act.action}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-primary shrink-0">
                      {act.expectedGain}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
