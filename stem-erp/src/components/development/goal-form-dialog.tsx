"use client";

import * as React from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DEVELOPMENT_LEVEL_META,
  DEVELOPMENT_LEVEL_ORDER,
} from "@/lib/member-development";
import {
  createDevelopmentGoalSchema,
  type CreateDevelopmentGoalInput,
  type UpdateDevelopmentGoalInput,
} from "@/lib/validations/member-development";
import type {
  DevelopmentGoalDTO,
  DevelopmentLevelKey,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";

export interface GoalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: MemberDevelopmentSummaryDTO[];
  defaultMemberId: string;
  defaultLevel: DevelopmentLevelKey;
  editingGoal: DevelopmentGoalDTO | null;
  isSubmitting: boolean;
  onCreate: (input: CreateDevelopmentGoalInput) => Promise<boolean>;
  onUpdate: (input: UpdateDevelopmentGoalInput) => Promise<boolean>;
}

export function GoalFormDialog({
  open,
  onOpenChange,
  members,
  defaultMemberId,
  defaultLevel,
  editingGoal,
  isSubmitting,
  onCreate,
  onUpdate,
}: GoalFormDialogProps) {
  const isEditing = Boolean(editingGoal);

  const form = useForm<CreateDevelopmentGoalInput>({
    resolver: zodResolver(createDevelopmentGoalSchema),
    defaultValues: {
      memberId: editingGoal?.memberId ?? defaultMemberId,
      level: editingGoal?.level ?? defaultLevel,
      title: editingGoal?.title ?? "",
      description: editingGoal?.description ?? "",
      dueDate: editingGoal?.dueDate ?? "",
      initialTasks: editingGoal ? [] : [{ title: "", description: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "initialTasks",
  });

  React.useEffect(() => {
    if (!open) return;
    form.reset({
      memberId:
        editingGoal?.memberId ??
        defaultMemberId ??
        members[0]?.memberId ??
        "",
      level: editingGoal?.level ?? defaultLevel,
      title: editingGoal?.title ?? "",
      description: editingGoal?.description ?? "",
      dueDate: editingGoal?.dueDate ?? "",
      initialTasks: editingGoal ? [] : [{ title: "", description: "" }],
    });
  }, [open, editingGoal, defaultMemberId, defaultLevel, members, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    if (editingGoal) {
      await onUpdate({
        goalId: editingGoal.id,
        level: values.level,
        title: values.title,
        description: values.description,
        dueDate: values.dueDate,
      });
      return;
    }

    const cleanedTasks = (values.initialTasks ?? []).filter(
      (item) => item.title.trim().length > 0
    );

    await onCreate({
      ...values,
      initialTasks: cleanedTasks,
    });
  });

  const selectedMemberId = useWatch({
    control: form.control,
    name: "memberId",
  });
  const selectedLevel = useWatch({
    control: form.control,
    name: "level",
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar Meta" : "Nova Meta de Desenvolvimento"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="goal-member"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Integrante
              </Label>
              <div className="mt-auto">
                <Select
                  value={selectedMemberId}
                  onValueChange={(value) =>
                    form.setValue("memberId", value, { shouldValidate: true })
                  }
                  disabled={isEditing}
                >
                  <SelectTrigger id="goal-member" className="w-full">
                    <SelectValue placeholder="Selecione o integrante" />
                  </SelectTrigger>
                  <SelectContent>
                    {members.map((member) => (
                      <SelectItem key={member.memberId} value={member.memberId}>
                        {member.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {form.formState.errors.memberId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.memberId.message}
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="goal-level"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Nível da Meta
              </Label>
              <div className="mt-auto">
                <Select
                  value={selectedLevel}
                  onValueChange={(value) =>
                    form.setValue("level", value as DevelopmentLevelKey, {
                      shouldValidate: true,
                    })
                  }
                >
                  <SelectTrigger id="goal-level" className="w-full">
                    <SelectValue placeholder="Selecione o nível" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEVELOPMENT_LEVEL_ORDER.map((level) => (
                      <SelectItem key={level} value={level}>
                        {DEVELOPMENT_LEVEL_META[level].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {form.formState.errors.level && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.level.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="goal-title"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Título da Meta
              </Label>
              <div className="mt-auto">
                <Input
                  id="goal-title"
                  placeholder="Ex: Dominar modelagem básica no CAD"
                  {...form.register("title")}
                />
              </div>
              {form.formState.errors.title && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="goal-due-date"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Prazo (Opcional)
              </Label>
              <div className="mt-auto">
                <Input
                  id="goal-due-date"
                  type="date"
                  {...form.register("dueDate")}
                />
              </div>
              {form.formState.errors.dueDate && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.dueDate.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-description" className="text-xs font-semibold">
              Descrição (Opcional)
            </Label>
            <Textarea
              id="goal-description"
              rows={2}
              placeholder="Critérios ou contexto da meta..."
              {...form.register("description")}
            />
          </div>

          {!isEditing && (
            <div className="space-y-2.5 pt-1 border-t border-border">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-semibold">
                  Tarefas da Meta
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ title: "", description: "" })}
                  className="h-7 gap-1 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Adicionar Tarefa</span>
                </Button>
              </div>

              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-start gap-2">
                    <div className="flex-1 space-y-1">
                      <Input
                        placeholder={`Tarefa ${index + 1}`}
                        aria-label={`Título da tarefa ${index + 1}`}
                        {...form.register(`initialTasks.${index}.title`)}
                      />
                      {form.formState.errors.initialTasks?.[index]?.title && (
                        <p className="text-xs text-destructive">
                          {
                            form.formState.errors.initialTasks[index]?.title
                              ?.message
                          }
                        </p>
                      )}
                    </div>
                    {fields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(index)}
                        aria-label={`Remover tarefa ${index + 1}`}
                        className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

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
              <span>{isEditing ? "Salvar Alterações" : "Cadastrar Meta"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
