"use client";

import * as React from "react";
import { AlertCircle, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemberDevelopment } from "@/hooks/use-member-development";
import { useMemberDevelopmentPdfExport } from "@/hooks/use-member-development-pdf-export";
import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import { DEVELOPMENT_LEVEL_META } from "@/lib/member-development";
import type { MemberDevelopmentPageDataDTO } from "@/types/member-development";
import { DevelopmentSummaryCards } from "./development-summary-cards";
import { DevelopmentMembersTable } from "./development-members-table";
import { MemberDevelopmentDetail } from "./member-development-detail";
import { GoalFormDialog } from "./goal-form-dialog";
import { TaskFormDialog } from "./task-form-dialog";
import { DevelopmentPdfExportMenu } from "./development-pdf-export-menu";

export interface DevelopmentViewProps {
  initialData: MemberDevelopmentPageDataDTO;
}

export function DevelopmentView({ initialData }: DevelopmentViewProps) {
  const {
    data,
    isLoading,
    errorMessage,
    isSubmitting,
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

  const {
    isExportingTeamPdf,
    isExportingPortfolioPdf,
    exportingMemberId,
    handleExportTeamPdf,
    handleExportPortfolioPdf,
    handleExportMemberPdf,
  } = useMemberDevelopmentPdfExport({
    teamName: data.teamName,
  });

  const exportScopeLabel = React.useMemo(() => {
    const parts: string[] = [];
    if (levelFilter !== "ALL") {
      parts.push(`Nível: ${DEVELOPMENT_LEVEL_META[levelFilter].label}`);
    }
    if (sectorFilter !== "ALL") {
      const label =
        DELIVERY_GROUP_LABELS[
          sectorFilter as keyof typeof DELIVERY_GROUP_LABELS
        ] ?? sectorFilter;
      parts.push(`Setor: ${label}`);
    }
    if (searchTerm.trim()) {
      parts.push(`Busca: "${searchTerm.trim()}"`);
    }
    return parts.length > 0 ? parts.join(" • ") : undefined;
  }, [levelFilter, sectorFilter, searchTerm]);

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Carregando módulo de desenvolvimento">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (errorMessage) {
    return (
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
    );
  }

  return (
    <div className="space-y-6">
      {selectedMember ? (
        <MemberDevelopmentDetail
          member={selectedMember}
          canManage={data.canManage}
          showBackButton={data.canManage}
          activeLevelTab={activeLevelTab}
          mutatingTaskId={mutatingTaskId}
          isExportingPdf={exportingMemberId === selectedMember.memberId}
          onBack={handleBackToOverview}
          onSelectLevelTab={setActiveLevelTab}
          onExportPdf={handleExportMemberPdf}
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
          {data.members.length > 0 && (
            <div className="flex flex-col sm:flex-row justify-end gap-2">
              <DevelopmentPdfExportMenu
                disabled={filteredMembers.length === 0}
                isExporting={isExportingTeamPdf || isExportingPortfolioPdf}
                onExportPortfolioTable={() =>
                  void handleExportPortfolioPdf(
                    filteredMembers,
                    exportScopeLabel
                  )
                }
                onExportDetailedReport={() =>
                  void handleExportTeamPdf(filteredMembers, exportScopeLabel)
                }
              />

              {data.canManage && (
                <Button
                  type="button"
                  onClick={() =>
                    openCreateGoalDialog(
                      data.members[0].memberId,
                      data.members[0].currentLevel
                    )
                  }
                  className="w-full sm:w-auto gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Nova Meta</span>
                </Button>
              )}
            </div>
          )}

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
            onExportMemberPdf={handleExportMemberPdf}
            exportingMemberId={exportingMemberId}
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
}
