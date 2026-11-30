"use client";

import * as React from "react";
import { Loader2, Trash2 } from "lucide-react";
import { formatIsoDateBR } from "@/lib/training-attendance";
import type { AttendanceTrackedMemberDTO } from "@/types/attendance";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface JustifiedAbsenceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: AttendanceTrackedMemberDTO[];
  trainingDates: string[];
  initialMemberId?: string;
  initialDate?: string;
  initialNotes?: string;
  isEditing?: boolean;
  isPending?: boolean;
  error?: string | null;
  onSubmit: (values: {
    userId: string;
    date: string;
    notes?: string;
  }) => Promise<void>;
  onRemove?: (values: { userId: string; date: string }) => Promise<void>;
}

export function JustifiedAbsenceDialog({
  open,
  onOpenChange,
  members,
  trainingDates,
  initialMemberId = "",
  initialDate = "",
  initialNotes = "",
  isEditing = false,
  isPending = false,
  error = null,
  onSubmit,
  onRemove,
}: JustifiedAbsenceDialogProps) {
  const [userId, setUserId] = React.useState(initialMemberId);
  const [date, setDate] = React.useState(initialDate || trainingDates[0] || "");
  const [notes, setNotes] = React.useState(initialNotes);

  const selectableMembers = React.useMemo(
    () =>
      [...members]
        .filter((member) => member.role !== "AUDITOR")
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    [members]
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!userId || !date) return;
    await onSubmit({
      userId,
      date,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar Falta Justificada" : "Registrar Falta Justificada"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="justified-member"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Integrante
              </Label>
              <div className="mt-auto">
                <Select
                  value={userId}
                  onValueChange={setUserId}
                  disabled={isEditing || isPending}
                >
                  <SelectTrigger
                    id="justified-member"
                    aria-label="Integrante"
                    className="h-9 text-xs"
                  >
                    <SelectValue placeholder="Selecione o integrante" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectableMembers.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="justified-date"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Data do Treino
              </Label>
              <div className="mt-auto">
                <Select
                  value={date}
                  onValueChange={setDate}
                  disabled={isEditing || isPending}
                >
                  <SelectTrigger
                    id="justified-date"
                    aria-label="Data do Treino"
                    className="h-9 text-xs"
                  >
                    <SelectValue placeholder="Selecione a data" />
                  </SelectTrigger>
                  <SelectContent>
                    {trainingDates.map((iso) => (
                      <SelectItem key={iso} value={iso}>
                        {formatIsoDateBR(iso)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-1.5">
            <Label
              htmlFor="justified-notes"
              className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
            >
              Motivo da Justificativa (Opcional)
            </Label>
            <div className="mt-auto">
              <Input
                id="justified-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={300}
                disabled={isPending}
                placeholder="Ex.: Atestado médico, prova escolar, viagem"
                className="h-9 text-xs"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between gap-2 pt-2">
            <div>
              {isEditing && onRemove && userId && date && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => void onRemove({ userId, date })}
                  className="w-full sm:w-auto gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remover Justificativa</span>
                </Button>
              )}
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => onOpenChange(false)}
                className="w-full sm:w-auto text-xs cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isPending || !userId || !date}
                className="w-full sm:w-auto gap-1.5 text-xs cursor-pointer"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{isEditing ? "Salvar Alterações" : "Salvar Justificativa"}</span>
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
