"use client";

import * as React from "react";
import {
  ArrowLeft,
  Calendar,
  Check,
  FileDown,
  Loader2,
  Pencil,
  Plus,
  Settings,
  Target,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import {
  DEVELOPMENT_LEVEL_META,
  filterGoalsByLevel,
} from "@/lib/member-development";
import type {
  DevelopmentGoalDTO,
  DevelopmentLevelKey,
  DevelopmentTaskDTO,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";
import {
  goalCardStyles,
  levelBadgeStyles,
  levelStepCardStyles,
} from "./development-styles";

export interface MemberDevelopmentDetailProps {
  member: MemberDevelopmentSummaryDTO;
  canManage: boolean;
  showBackButton: boolean;
  activeLevelTab: DevelopmentLevelKey;
  mutatingTaskId: string | null;
  isExportingPdf?: boolean;
  onBack: () => void;
  onSelectLevelTab: (level: DevelopmentLevelKey) => void;
  onExportPdf?: (member: MemberDevelopmentSummaryDTO) => void;
  onCreateGoal: (memberId: string, level: DevelopmentLevelKey) => void;
  onEditGoal: (goal: DevelopmentGoalDTO) => void;
  onDeleteGoal: (goalId: string) => void;
  onCreateTask: (goalId: string) => void;
  onEditTask: (task: DevelopmentTaskDTO) => void;
  onToggleTask: (taskId: string, nextCompleted: boolean) => void;
  onDeleteTask: (taskId: string) => void;
}

function formatDueDateBr(dateIso: string | null): string | null {
  if (!dateIso) return null;
  const [year, month, day] = dateIso.split("-");
  if (!year || !month || !day) return dateIso;
  return `${day}/${month}/${year}`;
}

export function MemberDevelopmentDetail({
  member,
  canManage,
  showBackButton,
  activeLevelTab,
  mutatingTaskId,
  isExportingPdf = false,
  onBack,
  onSelectLevelTab,
  onExportPdf,
  onCreateGoal,
  onEditGoal,
  onDeleteGoal,
  onCreateTask,
  onEditTask,
  onToggleTask,
  onDeleteTask,
}: MemberDevelopmentDetailProps) {
  const goalsForLevel = React.useMemo(
    () => filterGoalsByLevel(member.goals, activeLevelTab),
    [member.goals, activeLevelTab]
  );

  const activeLevelInfo = member.levels.find(
    (item) => item.level === activeLevelTab
  );

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Integrante */}
      <Card className="rounded-2xl border border-border bg-card shadow-2xs">
        <CardContent className="p-4 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              {showBackButton && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={onBack}
                  aria-label="Voltar para lista de integrantes"
                  className="h-9 w-9 shrink-0 rounded-lg"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-foreground truncate">
                    {member.name}
                  </h2>
                  <span
                    className={levelBadgeStyles({
                      level: member.currentLevel,
                    })}
                  >
                    {member.hasCompletedAllLevels
                      ? "Avançado · Completo"
                      : member.currentLevelLabel}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground truncate">
                  {member.jobTitle || member.email}
                  {member.deliveryGroup
                    ? ` · ${DELIVERY_GROUP_LABELS[member.deliveryGroup]}`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
              {onExportPdf && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isExportingPdf}
                  onClick={() => onExportPdf(member)}
                  className="w-full sm:w-auto gap-1.5"
                >
                  {isExportingPdf ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  <span>Exportar PDF</span>
                </Button>
              )}

              {canManage && (
                <Button
                  type="button"
                  onClick={() => onCreateGoal(member.memberId, activeLevelTab)}
                  className="w-full sm:w-auto gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Nova Meta</span>
                </Button>
              )}
            </div>
          </div>

          {/* Trilha dos 4 Níveis */}
          <div
            role="tablist"
            aria-label="Níveis de desenvolvimento"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            {member.levels.map((levelItem) => {
              const stepState = levelItem.isLevelCompleted
                ? "completed"
                : levelItem.isCurrentLevel
                  ? "current"
                  : "upcoming";
              const styles = levelStepCardStyles({
                state: stepState,
                selected: activeLevelTab === levelItem.level,
              });

              return (
                <button
                  key={levelItem.level}
                  type="button"
                  role="tab"
                  aria-selected={activeLevelTab === levelItem.level}
                  onClick={() => onSelectLevelTab(levelItem.level)}
                  className={styles.root()}
                >
                  <div className={styles.header()}>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={styles.stepNumber()}>
                        {levelItem.isLevelCompleted ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          levelItem.order + 1
                        )}
                      </span>
                      <span className={styles.title()}>{levelItem.label}</span>
                    </div>
                    <span className="text-xs font-semibold text-foreground shrink-0">
                      {levelItem.progressPercent}%
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Progress
                      value={levelItem.progressPercent}
                      className="h-1.5"
                    />
                    <p className={styles.meta()}>
                      {levelItem.completedTasks}/{levelItem.totalTasks} tarefas
                      {" · "}
                      {levelItem.totalGoals}{" "}
                      {levelItem.totalGoals === 1 ? "meta" : "metas"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Metas e Tarefas do Nível Selecionado */}
      <section aria-label="Metas do nível selecionado" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary shrink-0" />
            <h3 className="text-base sm:text-lg font-bold text-foreground">
              Metas — {DEVELOPMENT_LEVEL_META[activeLevelTab].label}
            </h3>
          </div>
          {activeLevelInfo && (
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">
              {activeLevelInfo.completedTasks} de {activeLevelInfo.totalTasks}{" "}
              tarefas concluídas ({activeLevelInfo.progressPercent}%)
            </p>
          )}
        </div>

        {goalsForLevel.length === 0 ? (
          <Card className="rounded-2xl border border-dashed border-border bg-card shadow-none">
            <CardContent className="flex flex-col items-center justify-center p-8 sm:p-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-3">
                <Target className="h-6 w-6" />
              </div>
              <h4 className="text-sm sm:text-base font-semibold text-foreground">
                Nenhuma meta cadastrada neste nível
              </h4>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-sm">
                {canManage
                  ? "Cadastre uma meta com tarefas para acompanhar a evolução deste integrante."
                  : "Ainda não há metas registradas para este nível."}
              </p>
              {canManage && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onCreateGoal(member.memberId, activeLevelTab)}
                  className="mt-4 gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Nova Meta</span>
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {goalsForLevel.map((goal) => {
              const gStyles = goalCardStyles({ completed: goal.isCompleted });
              const formattedDate = formatDueDateBr(goal.dueDate);

              return (
                <Card key={goal.id} className={gStyles.root()}>
                  <CardHeader className={gStyles.header()}>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-sm sm:text-base font-bold text-foreground">
                          {goal.title}
                        </CardTitle>
                        {formattedDate && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{formattedDate}</span>
                          </span>
                        )}
                      </div>
                      {goal.description && (
                        <p className="text-xs sm:text-sm text-muted-foreground">
                          {goal.description}
                        </p>
                      )}
                      <div className="flex items-center gap-3 pt-1 max-w-md">
                        <Progress
                          value={goal.progressPercent}
                          className="h-2 flex-1"
                        />
                        <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                          {goal.completedTasks}/{goal.totalTasks} (
                          {goal.progressPercent}%)
                        </span>
                      </div>
                    </div>

                    {canManage && (
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onCreateTask(goal.id)}
                          className="h-8 gap-1 text-xs"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Tarefa</span>
                        </Button>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 rounded-lg border-border/80 bg-card hover:bg-muted/80 hover:text-foreground"
                              aria-label={`Ações para meta ${goal.title}`}
                            >
                              <Settings className="h-4 w-4 text-foreground transition-transform duration-200 hover:rotate-45" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                              onClick={() => onEditGoal(goal)}
                              className="cursor-pointer gap-2 text-xs font-medium"
                            >
                              <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>Editar Meta</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onDeleteGoal(goal.id)}
                              className="cursor-pointer gap-2 text-xs font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Excluir Meta</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )}
                  </CardHeader>

                  <CardContent className={gStyles.body()}>
                    {goal.tasks.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-2">
                        Nenhuma tarefa cadastrada nesta meta.
                      </p>
                    ) : (
                      <ul className="space-y-2" aria-label="Tarefas da meta">
                        {goal.tasks.map((task) => {
                          const tStyles = goalCardStyles({
                            completed: task.isCompleted,
                          });
                          const isBusy = mutatingTaskId === task.id;

                          return (
                            <li key={task.id} className={tStyles.taskRow()}>
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                <button
                                  type="button"
                                  disabled={!canManage || isBusy}
                                  onClick={() =>
                                    onToggleTask(task.id, !task.isCompleted)
                                  }
                                  aria-pressed={task.isCompleted}
                                  aria-label={
                                    task.isCompleted
                                      ? `Desmarcar tarefa ${task.title}`
                                      : `Concluir tarefa ${task.title}`
                                  }
                                  className={`${tStyles.taskCheckBtn()} ${
                                    canManage
                                      ? "cursor-pointer"
                                      : "cursor-default opacity-80"
                                  }`}
                                >
                                  {isBusy ? (
                                    <Loader2 className="h-3 w-3 animate-spin text-current" />
                                  ) : (
                                    <Check className="h-3.5 w-3.5" />
                                  )}
                                </button>

                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`text-sm font-medium ${
                                      task.isCompleted
                                        ? "line-through text-muted-foreground"
                                        : "text-foreground"
                                    }`}
                                  >
                                    {task.title}
                                  </p>
                                  {task.description && (
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                      {task.description}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {canManage && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8 shrink-0 rounded-lg border-border/80 bg-card hover:bg-muted/80 hover:text-foreground"
                                      aria-label={`Ações para tarefa ${task.title}`}
                                    >
                                      <Settings className="h-4 w-4 text-foreground transition-transform duration-200 hover:rotate-45" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent
                                    align="end"
                                    className="w-44"
                                  >
                                    <DropdownMenuItem
                                      onClick={() => onEditTask(task)}
                                      className="cursor-pointer gap-2 text-xs font-medium"
                                    >
                                      <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                                      <span>Editar Tarefa</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => onDeleteTask(task.id)}
                                      className="cursor-pointer gap-2 text-xs font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      <span>Excluir Tarefa</span>
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
