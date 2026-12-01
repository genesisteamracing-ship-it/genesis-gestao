"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Sparkles, Trash2 } from "lucide-react";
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
import { formatIsoDateBr, getTodayIsoDate } from "@/lib/post-schedule-utils";
import {
  createCustomHolidaySchema,
  type CreateCustomHolidayInput,
  type UpdateCustomHolidayInput,
} from "@/lib/validations/post-schedule";
import type { CustomHolidayDTO } from "@/types/post-schedule";

interface CustomHolidayDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  holidays: CustomHolidayDTO[];
  isSubmitting: boolean;
  onSave: (
    values: CreateCustomHolidayInput | UpdateCustomHolidayInput
  ) => Promise<boolean>;
  onDelete: (holiday: CustomHolidayDTO) => Promise<void>;
}

export function CustomHolidayDialog({
  open,
  onOpenChange,
  holidays,
  isSubmitting,
  onSave,
  onDelete,
}: CustomHolidayDialogProps) {
  const [editingHoliday, setEditingHoliday] = React.useState<CustomHolidayDTO | null>(
    null
  );

  const form = useForm<CreateCustomHolidayInput>({
    resolver: zodResolver(createCustomHolidaySchema),
    defaultValues: {
      name: "",
      date: getTodayIsoDate(),
      isRecurring: true,
      notes: "",
    },
  });

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setEditingHoliday(null);
      form.reset({
        name: "",
        date: getTodayIsoDate(),
        isRecurring: true,
        notes: "",
      });
    }
    onOpenChange(nextOpen);
  };

  const startEdit = (holiday: CustomHolidayDTO) => {
    setEditingHoliday(holiday);
    form.reset({
      name: holiday.name,
      date: holiday.date,
      isRecurring: holiday.isRecurring,
      notes: holiday.notes ?? "",
    });
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    const payload = editingHoliday ? { ...values, id: editingHoliday.id } : values;
    const saved = await onSave(payload);
    if (saved) {
      setEditingHoliday(null);
      form.reset({
        name: "",
        date: getTodayIsoDate(),
        isRecurring: true,
        notes: "",
      });
    }
  });

  const { errors } = form.formState;

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Datas Comemorativas e Feriados Locais</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 border-b border-border pb-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="holiday-name"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Nome da Data *
              </Label>
              <div className="mt-auto">
                <Input
                  id="holiday-name"
                  placeholder="Ex.: Feriado Municipal"
                  {...form.register("name")}
                />
              </div>
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="holiday-date"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Data *
              </Label>
              <div className="mt-auto">
                <Input id="holiday-date" type="date" {...form.register("date")} />
              </div>
              {errors.date && (
                <p className="text-xs text-destructive">{errors.date.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="holiday-notes" className="text-xs font-semibold">
              Observação
            </Label>
            <Input
              id="holiday-notes"
              placeholder="Ex.: Planejar post especial com a equipe"
              {...form.register("notes")}
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border accent-primary"
              {...form.register("isRecurring")}
            />
            <span>Repete todos os anos</span>
          </label>

          <div className="flex items-center justify-end gap-2">
            {editingHoliday && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingHoliday(null);
                  form.reset({
                    name: "",
                    date: getTodayIsoDate(),
                    isRecurring: true,
                    notes: "",
                  });
                }}
              >
                Cancelar Edição
              </Button>
            )}
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {editingHoliday ? "Salvar Data" : "+ Adicionar Data"}
            </Button>
          </div>
        </form>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Datas Cadastradas ({holidays.length})
          </h3>
          {holidays.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Nenhuma data personalizada cadastrada ainda.
            </p>
          ) : (
            <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {holidays.map((holiday) => (
                <li
                  key={holiday.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground truncate">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="truncate">{holiday.name}</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatIsoDateBr(holiday.date)}
                      {holiday.isRecurring ? " • Anual" : " • Data única"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Editar ${holiday.name}`}
                      onClick={() => startEdit(holiday)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      aria-label={`Excluir ${holiday.name}`}
                      onClick={() => onDelete(holiday)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
