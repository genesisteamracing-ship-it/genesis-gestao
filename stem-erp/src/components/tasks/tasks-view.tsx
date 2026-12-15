"use client";

import { useState } from "react";
import { AlertTriangle, FileDown, Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteTaskAction, updateMyTaskStatusAction } from "@/actions/tasks.actions";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { exportGanttToPdf } from "@/lib/gantt-pdf-export";
import { exportPertToPdf } from "@/lib/pert-pdf-export";
import { exportRaciToPdf } from "@/lib/raci-pdf-export";
import { getTaskView, type TaskViewId } from "@/lib/task-navigation";
import type { ComponentProps } from "react";
import type { TaskRecord, TaskRisk, TaskWorkspace } from "@/types/tasks";
import { TaskDetail } from "./task-detail";
import { TaskSelect } from "./task-fields";
import { TaskForm, sectorOptions } from "./task-form";
import { TaskGantt } from "./task-gantt";
import { TaskList } from "./task-list";
import { TaskRaci } from "./task-raci";
import { TaskRiskForm } from "./task-risk-form";
import { TaskRiskView } from "./task-risk-view";
import { MyActivitiesView } from "./my-activities-view";
import { TaskPertView } from "./pert/task-pert-view";

type Panel = { type: "task" | "detail" | "risk"; id?: string };
type Shell = Omit<ComponentProps<typeof DashboardShell>, "title" | "subtitle" | "children">;

export function TasksView({ shell, workspace, viewId }: { shell: Shell; workspace: TaskWorkspace | null; viewId: TaskViewId }) {
  const router = useRouter();
  const { title, subtitle } = getTaskView(viewId);
  const [sector, setSector] = useState("all");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<TaskRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [selectedRisk, setSelectedRisk] = useState<string>();
  const [highlightId, setHighlightId] = useState<string>();
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const task = workspace?.tasks.find((item) => item.id === panel?.id);
  const risk = workspace?.paths.find((item) => item.id === panel?.id);
  const highlighted = workspace?.paths.find((item) => item.id === highlightId && item.missing.length === 0);
  const visible = workspace?.tasks.filter((item) => sector === "all" || item.deliveryGroup === sector) ?? [];
  const openTask = (id: string) => setPanel({ type: "detail", id });
  const editTask = (id: string) => setPanel({ type: "task", id });
  const editRisk = (item?: TaskRisk) => setPanel({ type: "risk", id: item?.id });

  async function handleExportGanttPdf() {
    if (!workspace || visible.length === 0) {
      toast.error("Não há tarefas no cronograma para exportar.");
      return;
    }

    try {
      setIsExportingPdf(true);
      const { filename } = await exportGanttToPdf({
        tasks: visible,
        edges: workspace.edges,
        highlightedPath: highlighted,
        teamName: shell.activeTeam?.name,
      });
      toast.success(`PDF do Gantt exportado: ${filename}`);
    } catch {
      toast.error("Não foi possível gerar o PDF do Gantt.");
    } finally {
      setIsExportingPdf(false);
    }
  }

  async function handleExportPertPdf() {
    if (!workspace || visible.length === 0) {
      toast.error("Não há atividades na Rede PERT para exportar.");
      return;
    }

    try {
      setIsExportingPdf(true);
      const { filename } = await exportPertToPdf({
        tasks: visible,
        edges: workspace.edges,
        teamName: shell.activeTeam?.name,
      });
      toast.success(`PDF da Rede PERT exportado: ${filename}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível gerar o PDF da Rede PERT.",
      );
    } finally {
      setIsExportingPdf(false);
    }
  }

  async function handleExportRaciPdf() {
    if (!workspace || visible.length === 0) {
      toast.error("Não há tarefas na Matriz RACI para exportar.");
      return;
    }

    const activeSectorLabel =
      sector === "all"
        ? "Todos os setores"
        : (sectorOptions.find((option) => option.value === sector)?.label ??
          sector);

    try {
      setIsExportingPdf(true);
      const { filename } = await exportRaciToPdf({
        tasks: visible,
        members: workspace.members,
        teamName: shell.activeTeam?.name,
        filterLabel: activeSectorLabel,
      });
      toast.success(`PDF da Matriz RACI exportado: ${filename}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível gerar o PDF da Matriz RACI.",
      );
    } finally {
      setIsExportingPdf(false);
    }
  }

  const saved = () => {
    if (panel?.type === "task" && !panel.id) {
      setSector("all");
      if (viewId !== "tasks") router.push(getTaskView("tasks").href);
    }
    setPanel(null);
  };

  async function confirmDeleteTask() {
    if (!taskToDelete || !workspace) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      const res = await deleteTaskAction({ id: taskToDelete.id, teamId: workspace.teamId });
      if (res.ok) {
        if (panel?.id === taskToDelete.id) {
          setPanel(null);
        }
        setTaskToDelete(null);
      } else {
        setDeleteError(res.message);
      }
    } catch {
      setDeleteError("Não foi possível excluir a tarefa. Tente novamente.");
    } finally {
      setIsDeleting(false);
    }
  }

  const label = panel?.type === "risk" ? (risk ? "Editar caminho" : "Novo caminho") :
    panel?.type === "detail" ? task?.title : task ? "Editar tarefa" : "Nova tarefa";
  const empty = <p className="rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">Nenhuma tarefa neste setor.</p>;

  return (
    <DashboardShell
      {...shell}
      title={title}
      subtitle={subtitle}
      headerAction={
        (viewId === "gantt" || viewId === "pert" || viewId === "raci" || workspace?.canEdit) && (
          <div className="flex flex-wrap items-center gap-2">
            {(viewId === "gantt" || viewId === "pert" || viewId === "raci") && (
              <Button
                type="button"
                variant="outline"
                onClick={
                  viewId === "pert"
                    ? handleExportPertPdf
                    : viewId === "raci"
                      ? handleExportRaciPdf
                      : handleExportGanttPdf
                }
                disabled={isExportingPdf || !workspace || visible.length === 0}
                className="w-full sm:w-auto gap-2 text-xs font-semibold cursor-pointer shrink-0 shadow-2xs"
                aria-label={
                  viewId === "pert"
                    ? "Exportar Rede PERT em PDF"
                    : viewId === "raci"
                      ? "Exportar Matriz RACI em PDF"
                      : "Exportar Gantt em PDF"
                }
              >
                {isExportingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileDown className="h-4 w-4" />
                )}
                <span>{isExportingPdf ? "Exportando..." : "Exportar PDF"}</span>
              </Button>
            )}
            {workspace?.canEdit && (
              <Button type="button" className="w-full sm:w-auto" onClick={() => setPanel({ type: "task" })}>
                <Plus aria-hidden="true" />
                Nova tarefa
              </Button>
            )}
          </div>
        )
      }
    >
      {!workspace ? (
        <p className="rounded-lg border border-border bg-card p-4 text-sm">
          Selecione uma equipe ativa à qual você tem acesso.
        </p>
      ) : (
        <div className="min-w-0 space-y-4">
          {viewId !== "risks" && viewId !== "my-activities" && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-44 flex-1 sm:max-w-72">
                <TaskSelect
                  label="Filtrar por setor"
                  value={sector}
                  onChange={setSector}
                  options={[{ value: "all", label: "Todos os setores" }, ...sectorOptions]}
                />
              </div>
              {viewId === "gantt" && highlighted && (
                <Button variant="outline" onClick={() => setHighlightId(undefined)}>
                  Limpar destaque
                </Button>
              )}
            </div>
          )}
          {viewId === "my-activities" && (
            <MyActivitiesView
              workspace={workspace}
              onOpenDetail={openTask}
              onUpdateStatus={updateMyTaskStatusAction}
            />
          )}
          {viewId === "tasks" &&
            (visible.length ? (
              <TaskList
                key={sector}
                tasks={visible}
                canEdit={workspace.canEdit}
                open={openTask}
                edit={editTask}
                remove={setTaskToDelete}
              />
            ) : (
              empty
            ))}
          {viewId === "gantt" &&
            (visible.length ? (
              <TaskGantt
                visible={visible}
                tasks={workspace.tasks}
                edges={workspace.edges}
                phases={workspace.phases}
                milestones={workspace.milestones}
                path={highlighted}
                open={openTask}
                teamId={workspace.teamId}
                canEdit={workspace.canEdit}
              />
            ) : (
              empty
            ))}
          {viewId === "pert" &&
            (visible.length ? (
              <TaskPertView
                tasks={visible}
                edges={workspace.edges}
                canEdit={workspace.canEdit}
                onOpenDetail={openTask}
                onEditTask={editTask}
              />
            ) : (
              empty
            ))}
          {viewId === "risks" && (
            <TaskRiskView
              workspace={workspace}
              teamName={shell.activeTeam?.name}
              selectedId={selectedRisk}
              select={setSelectedRisk}
              edit={editRisk}
              highlight={(id) => {
                setHighlightId(id);
                setSector("all");
                router.push(getTaskView("gantt").href);
              }}
            />
          )}
          {viewId === "raci" &&
            (visible.length ? (
              <TaskRaci key={sector} tasks={visible} members={workspace.members} />
            ) : (
              empty
            ))}
        </div>
      )}

      {workspace && (
        <Dialog
          open={Boolean(panel)}
          onOpenChange={(open) => {
            if (!open) setPanel(null);
          }}
        >
          {panel && (
            <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className={panel.type === "detail" ? "mt-3 px-2" : undefined}>{label}</DialogTitle>
                {panel.type === "detail" ? (
                  <DialogDescription className="sr-only">Detalhes da atividade selecionada.</DialogDescription>
                ) : (
                  <DialogDescription>
                    {panel.type === "risk"
                      ? "Defina a sequência de atividades afetadas."
                      : "Organize as informações da atividade."}
                  </DialogDescription>
                )}
              </DialogHeader>
              {panel.type === "task" && workspace.canEdit && (
                <TaskForm
                  key={panel.id ?? "new"}
                  task={task}
                  teamId={workspace.teamId}
                  members={workspace.members}
                  currentUserId={shell.currentUser?.id}
                  currentUserName={shell.currentUser?.name}
                  onDone={saved}
                />
              )}
              {panel.type === "detail" && task && (
                <>
                  <TaskDetail key={task.id} task={task} workspace={workspace} />
                  {workspace.canEdit && (task.canManage ?? true) && (
                    <DialogFooter className="grid grid-cols-2 gap-2 px-2 pt-3 sm:flex-none">
                      <Button type="button" variant="outline" className="w-full" onClick={() => editTask(task.id)}>
                        Editar tarefa
                      </Button>
                      <Button type="button" variant="destructive" className="w-full" onClick={() => setTaskToDelete(task)}>
                        Excluir tarefa
                      </Button>
                    </DialogFooter>
                  )}
                </>
              )}
              {panel.type === "risk" && workspace.canEdit && (
                <TaskRiskForm
                  key={panel.id ?? "new"}
                  workspace={workspace}
                  risk={risk}
                  onDone={saved}
                />
              )}
            </DialogContent>
          )}
        </Dialog>
      )}

      {/* Modal de Confirmação de Exclusão */}
      <Dialog
        open={Boolean(taskToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setTaskToDelete(null);
            setDeleteError("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              <DialogTitle className="text-base font-bold">Excluir Tarefa</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground pt-2 space-y-2">
              Tem certeza de que deseja excluir a tarefa{" "}
              <strong className="text-foreground">&quot;{taskToDelete?.title}&quot;</strong>?
              Esta ação removerá permanentemente as atribuições e dependências vinculadas.
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <p role="alert" className="text-xs text-destructive">
              {deleteError}
            </p>
          )}
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDeleting}
              onClick={() => setTaskToDelete(null)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isDeleting}
              onClick={confirmDeleteTask}
              className="text-xs gap-1.5"
            >
              {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Confirmar Exclusão</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
