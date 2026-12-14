"use client";

import * as React from "react";
import { Award, CheckCircle2, Target, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { DevelopmentOverviewStatsDTO } from "@/types/member-development";

export interface DevelopmentSummaryCardsProps {
  stats: DevelopmentOverviewStatsDTO;
}

export function DevelopmentSummaryCards({
  stats,
}: DevelopmentSummaryCardsProps) {
  const cards = [
    {
      label: "Membros Avaliados",
      value: String(stats.totalMembers),
      helper: `${stats.levelCounts.INTRODUCTION} Intro · ${stats.levelCounts.BEGINNER} Inic · ${stats.levelCounts.INTERMEDIATE} Inter · ${stats.levelCounts.ADVANCED} Avanç`,
      icon: Users,
    },
    {
      label: "Progresso Médio no Nível",
      value: `${stats.averageProgressPercent}%`,
      helper: `${stats.totalGoals} metas cadastradas`,
      icon: Target,
    },
    {
      label: "Tarefas Concluídas",
      value: `${stats.completedTasks}/${stats.totalTasks}`,
      helper:
        stats.totalTasks > 0
          ? `${Math.round((stats.completedTasks / stats.totalTasks) * 100)}% do total`
          : "Sem tarefas cadastradas",
      icon: CheckCircle2,
    },
    {
      label: "Nível Avançado",
      value: String(stats.levelCounts.ADVANCED),
      helper:
        stats.totalMembers > 0
          ? `${Math.round((stats.levelCounts.ADVANCED / stats.totalMembers) * 100)}% da equipe`
          : "0% da equipe",
      icon: Award,
    },
  ];

  return (
    <section
      aria-label="Indicadores de desenvolvimento"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {cards.map((item) => {
        const Icon = item.icon;
        return (
          <Card
            key={item.label}
            className="rounded-2xl border border-border bg-card shadow-2xs"
          >
            <CardContent className="p-4 sm:p-5 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  {item.label}
                </p>
                <p className="text-2xl font-bold tracking-tight text-foreground">
                  {item.value}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {item.helper}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
