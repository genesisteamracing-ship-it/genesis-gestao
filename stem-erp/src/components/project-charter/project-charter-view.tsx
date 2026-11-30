"use client";

import * as React from "react";
import { AlertCircle, FileDown, Loader2, Save } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { exportProjectCharterPdf } from "@/lib/project-charter-pdf-export";
import type { AuthenticatedUserDTO } from "@/types/auth";
import type { DashboardMetricsDTO } from "@/types/financial";
import type { ProjectCharterBundleDTO } from "@/types/project-charter";
import { CharterBulletListSection } from "./charter-bullet-list-section";
import { CharterEvaluationTable } from "./charter-evaluation-table";
import { CharterIntegratedPreview } from "./charter-integrated-preview";
import { CharterMembersSection } from "./charter-members-section";
import { CharterTextSection } from "./charter-text-section";
import { charterActionBarStyles } from "./project-charter-styles";
import { useProjectCharter } from "./use-project-charter";

interface ProjectCharterViewProps {
  currentUser: AuthenticatedUserDTO;
  dashboardMetrics: DashboardMetricsDTO;
  initialBundle: ProjectCharterBundleDTO;
}

const barStyles = charterActionBarStyles();

export function ProjectCharterView({
  currentUser,
  dashboardMetrics,
  initialBundle,
}: ProjectCharterViewProps) {
  const isReadOnly = currentUser.role === "AUDITOR";
  const handleExport = React.useCallback(
    (bundle: ProjectCharterBundleDTO) => exportProjectCharterPdf(bundle),
    []
  );

  const charter = useProjectCharter({
    initialBundle,
    isReadOnly,
    onExportPdf: handleExport,
  });

  const seasonText =
    initialBundle.team.seasonLabel === "DEFAULT"
      ? "Temporada atual"
      : initialBundle.team.seasonLabel;

  return (
    <DashboardShell
      currentUser={currentUser}
      availableTeams={dashboardMetrics.availableTeams}
      activeTeam={dashboardMetrics.activeTeam}
      categories={dashboardMetrics.categories}
      budgetResources={dashboardMetrics.budgetResources}
      title="Project Charter"
      subtitle="Estruture o Termo de Abertura com os dados manuais e consolidados da equipe."
    >
      <div className="space-y-5">
        <div className={barStyles.bar()}>
          <div className={barStyles.meta()}>
            <span className="font-semibold text-foreground">
              {initialBundle.team.name}
            </span>
            <span>•</span>
            <span>{seasonText}</span>
            {isReadOnly && (
              <Badge variant="secondary">Somente leitura (Auditor)</Badge>
            )}
            {charter.isDirty && !isReadOnly && (
              <Badge variant="outline">Alterações não salvas</Badge>
            )}
          </div>

          <div className={barStyles.actions()}>
            <Button
              type="button"
              variant="outline"
              onClick={charter.handleExportPdf}
              disabled={charter.isExporting}
              className="w-full sm:w-auto gap-2"
            >
              {charter.isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="h-4 w-4" />
              )}
              <span>
                {charter.isExporting ? "Gerando PDF..." : "Exportar PDF"}
              </span>
            </Button>

            {!isReadOnly && (
              <Button
                type="button"
                onClick={charter.handleSave}
                disabled={charter.isSaving}
                className="w-full sm:w-auto gap-2"
              >
                {charter.isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>
                  {charter.isSaving ? "Salvando..." : "Salvar alterações"}
                </span>
              </Button>
            )}
          </div>
        </div>

        {charter.saveError && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs sm:text-sm text-destructive"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{charter.saveError}</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={charter.handleSave}
              disabled={charter.isSaving}
            >
              Tentar novamente
            </Button>
          </div>
        )}

        <CharterMembersSection
          members={initialBundle.members}
          responsibilities={charter.form.memberResponsibilities}
          isReadOnly={isReadOnly}
          onChangeResponsibility={charter.updateMemberResponsibility}
        />

        <CharterTextSection
          sectionNumber={2}
          title="Descrição do Projeto"
          value={charter.form.projectDescription}
          placeholder="Descreva o escopo, objetivos e entregáveis principais do projeto..."
          isReadOnly={isReadOnly}
          onChange={(v) => charter.updateField("projectDescription", v)}
        />

        <CharterTextSection
          sectionNumber={3}
          title="Justificativa do Projeto"
          value={charter.form.projectJustification}
          placeholder="Explique o propósito, impacto e justificativa do projeto..."
          isReadOnly={isReadOnly}
          onChange={(v) => charter.updateField("projectJustification", v)}
        />

        <CharterTextSection
          sectionNumber={4}
          title="Marcos Principais"
          value={charter.form.keyMilestones}
          placeholder="Liste ou descreva os marcos principais do cronograma da equipe..."
          isReadOnly={isReadOnly}
          onChange={(v) => charter.updateField("keyMilestones", v)}
        />

        <CharterEvaluationTable
          items={charter.form.evaluationCriteria}
          isReadOnly={isReadOnly}
          onAdd={charter.addEvaluationCriterion}
          onUpdate={charter.updateEvaluationCriterion}
          onRemove={charter.removeEvaluationCriterion}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CharterBulletListSection
            sectionNumber={6}
            title="Premissas"
            items={charter.form.assumptions}
            placeholder="Ex: Disponibilidade do laboratório CNC..."
            isReadOnly={isReadOnly}
            onAdd={() => charter.addBulletItem("assumptions")}
            onUpdate={(idx, val) =>
              charter.updateBulletItem("assumptions", idx, val)
            }
            onRemove={(idx) => charter.removeBulletItem("assumptions", idx)}
          />

          <CharterBulletListSection
            sectionNumber={7}
            title="Restrições"
            items={charter.form.constraints}
            placeholder="Ex: Limite orçamentário e regulamento técnico..."
            isReadOnly={isReadOnly}
            onAdd={() => charter.addBulletItem("constraints")}
            onUpdate={(idx, val) =>
              charter.updateBulletItem("constraints", idx, val)
            }
            onRemove={(idx) => charter.removeBulletItem("constraints", idx)}
          />
        </div>

        <CharterBulletListSection
          sectionNumber={11}
          title="Recursos"
          items={charter.form.resources}
          placeholder="Ex: Fresadora CNC, impressora 3D, licenças CAD..."
          isReadOnly={isReadOnly}
          onAdd={() => charter.addBulletItem("resources")}
          onUpdate={(idx, val) =>
            charter.updateBulletItem("resources", idx, val)
          }
          onRemove={(idx) => charter.removeBulletItem("resources", idx)}
        />

        <CharterIntegratedPreview
          risks={initialBundle.risks}
          stakeholders={initialBundle.stakeholders}
          budgetResources={initialBundle.budgetResources}
          members={initialBundle.members}
        />
      </div>
    </DashboardShell>
  );
}
