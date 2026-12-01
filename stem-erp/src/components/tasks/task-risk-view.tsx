"use client";

import * as React from "react";
import type { DeliveryGroup } from "@prisma/client";
import { FileDown, List, Loader2, Network } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import { getStoredLocale } from "@/lib/i18n/locale-types";
import {
  computeRiskPathDiagramLayout,
  filterRiskPathBySector,
} from "@/lib/risk-path-diagram-layout";
import { exportRiskPathToPdf } from "@/lib/risk-path-pdf-export";
import { edgeKey } from "@/lib/task-schedule";
import type { TaskRisk, TaskWorkspace } from "@/types/tasks";
import { RiskPathCanvas } from "./risk-path-canvas";
import { TaskSelect } from "./task-fields";
import { sectorOptions } from "./task-form";

interface TaskRiskViewProps {
  workspace: TaskWorkspace;
  teamName?: string;
  selectedId?: string;
  select: (id: string) => void;
  edit: (risk?: TaskRisk) => void;
  highlight: (id: string) => void;
}

export function TaskRiskView({
  workspace,
  teamName,
  selectedId,
  select,
  edit,
  highlight,
}: TaskRiskViewProps) {
  const [viewMode, setViewMode] = React.useState<"canvas" | "list">("canvas");
  const [sector, setSector] = React.useState<DeliveryGroup | "all">("all");
  const [isExporting, setIsExporting] = React.useState(false);

  const risk =
    workspace.paths.find((path) => path.id === selectedId) ?? workspace.paths[0] ?? null;
  const byId = React.useMemo(
    () => new Map(workspace.tasks.map((task) => [task.id, task])),
    [workspace.tasks]
  );
  const incomplete = Boolean(risk?.missing.length);
  const sectorLabel = sector === "all" ? undefined : DELIVERY_GROUP_LABELS[sector];

  const filtered = React.useMemo(
    () =>
      filterRiskPathBySector({
        tasks: workspace.tasks,
        edges: workspace.edges,
        selectedRisk: risk,
        sector,
      }),
    [workspace.tasks, workspace.edges, risk, sector]
  );

  const layout = React.useMemo(
    () =>
      computeRiskPathDiagramLayout({
        tasks: filtered.tasks,
        edges: filtered.edges,
        selectedRisk: filtered.selectedRisk,
        teamName,
        sectorLabel,
        includeTaskIds: filtered.eligibleTaskIds,
        locale: getStoredLocale(),
      }),
    [filtered, teamName, sectorLabel]
  );

  const canExportPdf = !layout.hasCycle && layout.nodes.length > 0;

  const handleExportPdf = React.useCallback(async () => {
    if (!canExportPdf || isExporting) return;
    setIsExporting(true);
    try {
      const { filename } = await exportRiskPathToPdf({
        tasks: filtered.tasks,
        edges: filtered.edges,
        selectedRisk: filtered.selectedRisk,
        teamName,
        sectorLabel,
        includeTaskIds: filtered.eligibleTaskIds,
      });
      toast.success(`PDF do Caminho de Risco exportado: ${filename}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível exportar o PDF do Caminho de Risco."
      );
    } finally {
      setIsExporting(false);
    }
  }, [canExportPdf, isExporting, filtered, teamName, sectorLabel]);

  const listTaskIds = filtered.selectedRisk?.taskIds ?? [];

  return (
    <section aria-label="Caminhos de risco" className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div className="flex flex-wrap items-end gap-2 flex-1 min-w-0">
          {risk && (
            <div className="min-w-48 flex-1 max-w-sm">
              <TaskSelect
                label="Caminho salvo"
                value={risk.id}
                onChange={select}
                options={workspace.paths.map((item) => ({
                  value: item.id,
                  label: item.name,
                }))}
              />
            </div>
          )}

          <div className="min-w-44 flex-1 sm:max-w-64">
            <TaskSelect
              label="Filtrar por setor"
              value={sector}
              onChange={(value) => setSector(value as DeliveryGroup | "all")}
              options={[
                { value: "all", label: "Todos os setores" },
                ...sectorOptions,
              ]}
            />
          </div>

          {workspace.canEdit && (
            <Button
              type="button"
              onClick={() => edit()}
              disabled={!workspace.edges.length}
            >
              Novo caminho
            </Button>
          )}
          {workspace.canEdit && risk && (
            <Button type="button" variant="outline" onClick={() => edit(risk)}>
              Editar caminho
            </Button>
          )}
          {risk && (
            <Button
              type="button"
              variant="outline"
              disabled={incomplete}
              onClick={() => highlight(risk.id)}
            >
              Destacar no Gantt
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={!canExportPdf || isExporting}
            onClick={handleExportPdf}
            className="gap-1.5"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileDown className="h-4 w-4" />
            )}
            <span>{isExporting ? "Gerando PDF..." : "Exportar PDF"}</span>
          </Button>
        </div>

        <div
          role="group"
          aria-label="Modo de visualização"
          className="inline-flex items-center rounded-xl border border-border bg-muted/40 p-1"
        >
          <button
            type="button"
            onClick={() => setViewMode("canvas")}
            aria-pressed={viewMode === "canvas"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              viewMode === "canvas"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            <span>Fluxo (Canvas)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-pressed={viewMode === "list"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              viewMode === "list"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Lista</span>
          </button>
        </div>
      </div>

      {!canExportPdf && !layout.hasCycle && (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          {sector !== "all"
            ? `Nenhuma tarefa vinculada encontrada para o setor ${sectorLabel}.`
            : workspace.edges.length
              ? "Nenhum caminho salvo."
              : "Vincule pelo menos duas tarefas para montar o primeiro caminho."}
        </div>
      )}

      {layout.hasCycle && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          {layout.cycleMessage ??
            "Dependência circular detectada nas tarefas vinculadas."}
        </div>
      )}

      {risk && risk.reason && (
        <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
          {risk.reason}
        </p>
      )}

      {risk && incomplete && (
        <div
          role="status"
          className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm"
        >
          <strong className="text-destructive">Caminho incompleto</strong>
          {risk.missing.map((edge) => (
            <p key={edgeKey(edge)} className="text-xs text-muted-foreground mt-1">
              {byId.get(edge.predecessorId)?.title} →{" "}
              {byId.get(edge.successorId)?.title} · Ligação ausente
            </p>
          ))}
        </div>
      )}

      {viewMode === "canvas" && canExportPdf && (
        <RiskPathCanvas layout={layout} sectorLabel={sectorLabel} />
      )}

      {viewMode === "list" && risk && (
        listTaskIds.length > 0 ? (
          <ol
            aria-label="Sequência do caminho"
            className="list-decimal space-y-2 rounded-xl border border-border bg-card p-4 pl-8 text-sm"
          >
            {listTaskIds.map((id, index) => {
              const task = byId.get(id);
              return (
                task && (
                  <li key={id}>
                    {task.title} · {DELIVERY_GROUP_LABELS[task.deliveryGroup]}
                    {index === 0 && " · Origem"}
                  </li>
                )
              );
            })}
          </ol>
        ) : (
          <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
            Nenhuma atividade deste caminho pertence ao setor {sectorLabel}.
          </div>
        )
      )}
    </section>
  );
}
