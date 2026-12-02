"use client";

import * as React from "react";
import type { DeliveryGroup } from "@prisma/client";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DELIVERY_GROUP_SHORT_LABELS } from "@/lib/constants";
import {
  createRecurringMilestoneSchema,
  type CreateRecurringMilestoneInput,
  type UpdateRecurringMilestoneInput,
} from "@/lib/workstation-desk";
import type { RecurringSectorMilestoneDTO } from "@/types/recurring-milestones";

const SECTORS = Object.keys(DELIVERY_GROUP_SHORT_LABELS) as DeliveryGroup[];
const ALL_SECTORS_VALUE = "__ALL_SECTORS__";

interface RecurringMilestoneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: RecurringSectorMilestoneDTO | null;
  availablePhaseNames?: string[];
  isSubmitting: boolean;
  onCreate: (input: CreateRecurringMilestoneInput) => Promise<boolean>;
  onUpdate: (input: UpdateRecurringMilestoneInput) => Promise<boolean>;
}

export function RecurringMilestoneDialog({
  open,
  onOpenChange,
  editingItem,
  availablePhaseNames = [],
  isSubmitting,
  onCreate,
  onUpdate,
}: RecurringMilestoneDialogProps) {
  const [sectorValue, setSectorValue] = React.useState<string>(
    editingItem
      ? (editingItem.deliveryGroup ?? ALL_SECTORS_VALUE)
      : ALL_SECTORS_VALUE
  );
  const [phaseName, setPhaseName] = React.useState(
    editingItem?.phaseName ?? ""
  );
  const [title, setTitle] = React.useState(editingItem?.title ?? "");
  const [description, setDescription] = React.useState(
    editingItem?.description ?? ""
  );
  const [criteriaText, setCriteriaText] = React.useState(
    editingItem?.defaultCriteria.join("\n") ?? ""
  );
  const [formError, setFormError] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const defaultCriteria = criteriaText
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    const payload: CreateRecurringMilestoneInput = {
      deliveryGroup:
        sectorValue === ALL_SECTORS_VALUE
          ? null
          : (sectorValue as DeliveryGroup),
      phaseName: phaseName.trim() ? phaseName.trim() : null,
      title,
      description: description.trim() ? description.trim() : null,
      defaultCriteria,
      isActive: editingItem?.isActive ?? true,
    };

    const parsed = createRecurringMilestoneSchema.safeParse(payload);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Dados inválidos.");
      return;
    }

    const ok = editingItem
      ? await onUpdate({ id: editingItem.id, ...parsed.data })
      : await onCreate(parsed.data);

    if (ok) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "Editar Marco Recorrente" : "Novo Marco Recorrente"}
          </DialogTitle>
          <DialogDescription>
            Vincule o marco a um setor específico ou a todos os setores e associe-o
            a uma fase para posicionamento automático no final da fase no Gantt.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="milestone-sector"
                className="min-h-[2rem] flex items-end text-xs font-semibold leading-tight"
              >
                Setor
              </Label>
              <div className="mt-auto">
                <Select value={sectorValue} onValueChange={setSectorValue}>
                  <SelectTrigger id="milestone-sector">
                    <SelectValue placeholder="Selecione o setor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_SECTORS_VALUE}>
                      Todos os setores
                    </SelectItem>
                    {SECTORS.map((sector) => (
                      <SelectItem key={sector} value={sector}>
                        {DELIVERY_GROUP_SHORT_LABELS[sector]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="milestone-phase"
                className="min-h-[2rem] flex items-end text-xs font-semibold leading-tight"
              >
                Fase no Gantt (opcional)
              </Label>
              <div className="mt-auto">
                <Input
                  id="milestone-phase"
                  list="recurring-milestone-phase-suggestions"
                  value={phaseName}
                  onChange={(e) => setPhaseName(e.target.value)}
                  placeholder="Ex.: Fase 1 - ONBOARDING"
                />
                {availablePhaseNames.length > 0 && (
                  <datalist id="recurring-milestone-phase-suggestions">
                    {availablePhaseNames.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="milestone-title" className="text-xs font-semibold">
              Título do Marco
            </Label>
            <Input
              id="milestone-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Conclusão do Onboarding"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="milestone-desc" className="text-xs font-semibold">
              Descrição (opcional)
            </Label>
            <Input
              id="milestone-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Resumo objetivo da entrega esperada"
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="milestone-criteria"
              className="text-xs font-semibold"
            >
              Critérios padrão (um por linha)
            </Label>
            <textarea
              id="milestone-criteria"
              value={criteriaText}
              onChange={(e) => setCriteriaText(e.target.value)}
              rows={4}
              placeholder={"Apresentação concluída\nDocumentação validada"}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {formError}
            </p>
          )}

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {editingItem ? "Salvar Alterações" : "Criar Marco"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
