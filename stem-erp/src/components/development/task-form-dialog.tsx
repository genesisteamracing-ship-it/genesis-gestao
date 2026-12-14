"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createDevelopmentTaskSchema,
  type CreateDevelopmentTaskInput,
  type UpdateDevelopmentTaskInput,
} from "@/lib/validations/member-development";
import type { DevelopmentTaskDTO } from "@/types/member-development";

export interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goalId: string;
  editingTask: DevelopmentTaskDTO | null;
  isSubmitting: boolean;
  onCreate: (input: CreateDevelopmentTaskInput) => Promise<boolean>;
  onUpdate: (input: UpdateDevelopmentTaskInput) => Promise<boolean>;
}

export function TaskFormDialog({
  open,
  onOpenChange,
  goalId,
  editingTask,
  isSubmitting,
  onCreate,
  onUpdate,
}: TaskFormDialogProps) {
  const isEditing = Boolean(editingTask);

  const form = useForm<CreateDevelopmentTaskInput>({
    resolver: zodResolver(createDevelopmentTaskSchema),
    defaultValues: {
      goalId: editingTask?.goalId ?? goalId,
      title: editingTask?.title ?? "",
      description: editingTask?.description ?? "",
    },
  });

  React.useEffect(() => {
    if (!open) return;
    form.reset({
      goalId: editingTask?.goalId ?? goalId,
      title: editingTask?.title ?? "",
      description: editingTask?.description ?? "",
    });
  }, [open, editingTask, goalId, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    if (editingTask) {
      await onUpdate({
        taskId: editingTask.id,
        title: values.title,
        description: values.description,
      });
      return;
    }

    await onCreate({
      goalId,
      title: values.title,
      description: values.description,
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar Tarefa" : "Nova Tarefa da Meta"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="task-title" className="text-xs font-semibold">
              Título da Tarefa
            </Label>
            <Input
              id="task-title"
              placeholder="Ex: Concluir peça teste no Fusion 360"
              {...form.register("title")}
            />
            {form.formState.errors.title && (
              <p className="text-xs text-destructive">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-description" className="text-xs font-semibold">
              Detalhes (Opcional)
            </Label>
            <Textarea
              id="task-description"
              rows={3}
              placeholder="Descreva o entregável esperado..."
              {...form.register("description")}
            />
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto gap-1.5"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isEditing ? "Salvar Tarefa" : "Adicionar Tarefa"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
