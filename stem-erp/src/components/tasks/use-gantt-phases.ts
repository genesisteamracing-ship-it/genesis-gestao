"use client";

import { useState } from "react";
import { toast } from "sonner";
import { deleteGanttPhaseAction } from "@/actions/tasks.actions";
import type { TaskActionResult, TaskPhaseRecord } from "@/types/tasks";

export interface UseGanttPhasesParams {
  phases: TaskPhaseRecord[];
  teamId?: string;
  canEdit: boolean;
  defaultStartDate: string;
  defaultEndDate: string;
  onChanged?: () => void;
  onDeletePhase?: (input: {
    id: string;
    teamId: string;
  }) => Promise<TaskActionResult>;
}

export function useGanttPhases({
  phases,
  teamId,
  canEdit,
  defaultStartDate,
  defaultEndDate,
  onChanged,
  onDeletePhase = deleteGanttPhaseAction,
}: UseGanttPhasesParams) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPhase, setEditingPhase] = useState<TaskPhaseRecord | undefined>();
  const [isDeleting, setIsDeleting] = useState(false);

  const openCreate = () => {
    if (!canEdit || !teamId) return;
    setEditingPhase(undefined);
    setDialogOpen(true);
  };

  const openEdit = (phase: TaskPhaseRecord) => {
    if (!canEdit || !teamId) return;
    setEditingPhase(phase);
    setDialogOpen(true);
  };

  const handleSaved = () => {
    setDialogOpen(false);
    setEditingPhase(undefined);
    onChanged?.();
  };

  const handleDelete = async (phaseId: string) => {
    if (!canEdit || !teamId) return;
    setIsDeleting(true);
    try {
      const result = await onDeletePhase({ id: phaseId, teamId });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("Fase removida com sucesso.");
      setDialogOpen(false);
      setEditingPhase(undefined);
      onChanged?.();
    } catch {
      toast.error("Não foi possível excluir a fase.");
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    phases,
    dialogOpen,
    setDialogOpen,
    editingPhase,
    defaultStartDate,
    defaultEndDate,
    isDeleting,
    openCreate,
    openEdit,
    handleSaved,
    handleDelete,
  };
}
