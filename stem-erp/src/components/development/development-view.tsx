"use client";

import * as React from "react";
import { AlertCircle, FileDown, Loader2, Plus, RefreshCw } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemberDevelopment } from "@/hooks/use-member-development";
import type { MemberDevelopmentPageDataDTO } from "@/types/member-development";
import { DevelopmentSummaryCards } from "./development-summary-cards";
import { DevelopmentMembersTable } from "./development-members-table";
import { MemberDevelopmentDetail } from "./member-development-detail";
import { GoalFormDialog } from "./goal-form-dialog";
import { TaskFormDialog } from "./task-form-dialog";

type DevelopmentShellProps = Omit<
  React.ComponentProps<typeof DashboardShell>,
  "title" | "subtitle" | "headerAction" | "children"
>;

export interface DevelopmentViewProps {
  initialData: MemberDevelopmentPageDataDTO;
  shell?: DevelopmentShellProps;
}

export function DevelopmentView({ initialData, shell }: DevelopmentViewProps) {
  const {
    data,
    isLoading,
    errorMessage,
    isSubmitting,
    isExportingPdf,
    mutatingTaskId,
    searchTerm,
    setSearchTerm,
    levelFilter,
    setLevelFilter,
    sectorFilter,
    setSectorFilter,
    currentPage,
    setCurrentPage,
    totalFiltered,
    totalPages,
    startRow,
    endRow,
    filteredMembers,
    paginatedMembers,
    selectedMember,
    activeLevelTab,
    setActiveLevelTab,
    handleSelectMember,
    handleBackToOverview,
    handleRefresh,
    handleExportPdf,
    goalDialogOpen,
    setGoalDialogOpen,
    editingGoal,
    goalTargetMemberId,
    goalDefaultLevel,
    openCreateGoalDialog,
    openEditGoalDialog,
    taskDialogOpen,
    setTaskDialogOpen,
    taskTargetGoalId,
    editingTask,
    openCreateTaskDialog,
    openEditTaskDialog,
    handleCreateGoal,
    handleUpdateGoal,
    handleDeleteGoal,
    handleCreateTask,
    handleUpdateTask,
    handleToggleTask,
    handleDeleteTask,
  } = useMemberDevelopment({ initialData });

  const canExportPdf = selectedMember
    ? true
    : filteredMembers.length > 0;

  const handleOpenAddGoal = () => {
    if (selectedMember) {
      openCreateGoalDialog(selectedMember.memberId, activeLevelTab);
      return;
    }
    const firstMember = data.members[0];
    if (!firstMember) return;
    openCreateGoalDialog(firstMember.memberId, firstMember.currentLevel);
  };

  const headerActions = (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
      <Button
        type="button"
        variant="outline"
        onClick={handleExportPdf}
        disabled={isExportingPdf || !canExportPdf}
        className="w-full sm:w-auto gap-2 text-xs font-semibold cursor-pointer shrink-0 shadow-2xs"
        aria-label="Exportar tabela de metas em PDF"
      >
        {isExportingPdf ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <FileDown className="h-4 w-4" />
        )}
        <span>{isExportingPdf ? "Exportando..." : "Exportar PDF"}</span>
      </Button>

      {data.canManage && (
        <Button
          type="button"
          onClick={handleOpenAddGoal}
          disabled={data.members.length === 0}
          className="w-full sm:w-auto gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Adicionar Meta</span>
        </Button>
      )}
    </div>
  );

  const content = isLoading ? (
    <div
      className="space-y-6"
      aria-busy="true"
      aria-label="Carregando módulo de desenvolvimento"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  ) : errorMessage ? (
    <Card className="rounded-2xl border border-destructive/40 bg-card shadow-2xs">
      <CardContent className="flex flex-col items-center justify-center p-8 text-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Erro ao carregar desenvolvimento
        </h2>
        <p className="text-sm text-muted-foreground max-w-md">
          {errorMessage}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={handleRefresh}
          className="gap-1.5"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Tentar novamente</span>
        </Button>
      </CardContent>
    </Card>
  ) : (
    <div className="space-y-6">
      {!shell && <div className="flex justify-end">{headerActions}</div>}

      {selectedMember ? (
        <MemberDevelopmentDetail
          member={selectedMember}
          canManage={data.canManage}
          showBackButton={data.canManage}
          activeLevelTab={activeLevelTab}
          mutatingTaskId={mutatingTaskId}
          onBack={handleBackToOverview}
          onSelectLevelTab={setActiveLevelTab}
          onCreateGoal={openCreateGoalDialog}
          onEditGoal={openEditGoalDialog}
          onDeleteGoal={handleDeleteGoal}
          onCreateTask={openCreateTaskDialog}
          onEditTask={openEditTaskDialog}
          onToggleTask={handleToggleTask}
          onDeleteTask={handleDeleteTask}
        />
      ) : (
        <>
          <DevelopmentSummaryCards stats={data.stats} />

          <DevelopmentMembersTable
            members={paginatedMembers}
            totalFiltered={totalFiltered}
            currentPage={currentPage}
            totalPages={totalPages}
            startRow={startRow}
            endRow={endRow}
            searchTerm={searchTerm}
            onSearchTermChange={setSearchTerm}
            levelFilter={levelFilter}
            onLevelFilterChange={setLevelFilter}
            sectorFilter={sectorFilter}
            onSectorFilterChange={setSectorFilter}
            onPageChange={setCurrentPage}
            onSelectMember={handleSelectMember}
            onCreateGoalForMember={openCreateGoalDialog}
            canManage={data.canManage}
          />
        </>
      )}

      {data.canManage && (
        <>
          <GoalFormDialog
            open={goalDialogOpen}
            onOpenChange={setGoalDialogOpen}
            members={data.members}
            defaultMemberId={
              goalTargetMemberId || data.members[0]?.memberId || ""
            }
            defaultLevel={goalDefaultLevel}
            editingGoal={editingGoal}
            isSubmitting={isSubmitting}
            onCreate={handleCreateGoal}
            onUpdate={handleUpdateGoal}
          />

          <TaskFormDialog
            open={taskDialogOpen}
            onOpenChange={setTaskDialogOpen}
            goalId={taskTargetGoalId}
            editingTask={editingTask}
            isSubmitting={isSubmitting}
            onCreate={handleCreateTask}
            onUpdate={handleUpdateTask}
          />
        </>
      )}
    </div>
  );

  if (!shell) {
    return content;
  }

  return (
    <DashboardShell
      {...shell}
      title="Desenvolvimento de Membros"
      subtitle="Acompanhamento de metas, tarefas e evolução automática por níveis (Introdução, Inicial, Intermediário e Avançado)."
      headerAction={headerActions}
    >
      {content}
    </DashboardShell>
  );
}
