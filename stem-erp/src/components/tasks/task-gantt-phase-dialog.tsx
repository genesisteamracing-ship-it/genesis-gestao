"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { tv } from "tailwind-variants";
import { saveGanttPhaseAction } from "@/actions/tasks.actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  GANTT_PHASE_COLOR_OPTIONS,
  saveGanttPhaseSchema,
  type GanttPhaseColorValue,
  type SaveGanttPhaseInput,
} from "@/lib/gantt-phases";
import type { TaskActionResult, TaskPhaseRecord } from "@/types/tasks";
import { phaseColorDotStyles } from "./task-gantt-phase-track";

const colorSwatchButtonStyles = tv({
  base: "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer",
  variants: {
    selected: {
      true: "border-primary bg-primary/10 text-foreground ring-1 ring-primary/40",
      false: "border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground",
    },
  },
  defaultVariants: {
    selected: false,
  },
});

export interface TaskGanttPhaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamId: string;
  phase?: TaskPhaseRecord;
  defaultStartDate: string;
  defaultEndDate: string;
  isDeleting?: boolean;
  onSaved: () => void;
  onDelete?: (phaseId: string) => void;
  onSubmitPhase?: (input: SaveGanttPhaseInput) => Promise<TaskActionResult>;
}

export function TaskGanttPhaseDialog({
  open,
  onOpenChange,
  teamId,
  phase,
  defaultStartDate,
  defaultEndDate,
  isDeleting = false,
  onSaved,
  onDelete,
  onSubmitPhase = saveGanttPhaseAction,
}: TaskGanttPhaseDialogProps) {
  const [name, setName] = useState(phase?.name ?? "");
  const [startDate, setStartDate] = useState(phase?.startDate ?? defaultStartDate);
  const [endDate, setEndDate] = useState(phase?.endDate ?? defaultEndDate);
  const [color, setColor] = useState<GanttPhaseColorValue>(phase?.color ?? "PRIMARY");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const payload = {
      ...(phase ? { id: phase.id } : {}),
      teamId,
      name,
      startDate,
      endDate,
      color,
    };

    const parsed = saveGanttPhaseSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dados inválidos.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onSubmitPhase(parsed.data);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast.success(phase ? "Fase atualizada com sucesso." : "Fase criada com sucesso.");
      onSaved();
    } catch {
      setError("Não foi possível salvar a fase. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{phase ? "Editar Fase" : "Nova Fase"}</DialogTitle>
          <DialogDescription>
            Defina o nome, o período e a cor translúcida da fase no cronograma.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="gantt-phase-name" className="text-xs font-semibold">
              Nome da Fase
            </Label>
            <Input
              id="gantt-phase-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex.: Fase 1 - ONBOARDING"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="gantt-phase-start"
                className="min-h-[2rem] flex items-end text-xs font-semibold leading-tight"
              >
                Data de Início
              </Label>
              <div className="mt-auto">
                <Input
                  id="gantt-phase-start"
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="gantt-phase-end"
                className="min-h-[2rem] flex items-end text-xs font-semibold leading-tight"
              >
                Data de Término
              </Label>
              <div className="mt-auto">
                <Input
                  id="gantt-phase-end"
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold">Cor da Fase</Label>
            <div
              role="radiogroup"
              aria-label="Cor da Fase"
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {GANTT_PHASE_COLOR_OPTIONS.map((option) => {
                const selected = color === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setColor(option.value)}
                    className={colorSwatchButtonStyles({ selected })}
                  >
                    <span
                      aria-hidden="true"
                      className={phaseColorDotStyles({ color: option.value })}
                    />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
            {phase && onDelete ? (
              confirmingDelete ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={isDeleting || isSubmitting}
                    onClick={() => onDelete(phase.id)}
                    className="gap-1.5 text-xs"
                  >
                    {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Confirmar exclusão
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isDeleting}
                    onClick={() => setConfirmingDelete(false)}
                    className="text-xs"
                  >
                    Cancelar
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isSubmitting || isDeleting}
                  onClick={() => setConfirmingDelete(true)}
                  className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Excluir fase
                </Button>
              )
            ) : (
              <span />
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting || isDeleting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting || isDeleting}>
                {isSubmitting && (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                )}
                {phase ? "Salvar Fase" : "Criar Fase"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
