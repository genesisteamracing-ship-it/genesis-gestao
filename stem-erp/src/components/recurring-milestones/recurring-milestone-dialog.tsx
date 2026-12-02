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

interface RecurringMilestoneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: RecurringSectorMilestoneDTO | null;
  isSubmitting: boolean;
  onCreate: (input: CreateRecurringMilestoneInput) => Promise<boolean>;
  onUpdate: (input: UpdateRecurringMilestoneInput) => Promise<boolean>;
}

export function RecurringMilestoneDialog({
  open,
  onOpenChange,
  editingItem,
  isSubmitting,
  onCreate,
  onUpdate,
}: RecurringMilestoneDialogProps) {
  const [deliveryGroup, setDeliveryGroup] = React.useState<DeliveryGroup>(
    editingItem?.deliveryGroup ?? "ENGINEERING_CAD"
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
      deliveryGroup,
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
            Marcos recorrentes aparecem automaticamente no Gantt de todas as
            temporadas para desbloquear os níveis de bancada do setor.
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
                <Select
                  value={deliveryGroup}
                  onValueChange={(value) =>
                    setDeliveryGroup(value as DeliveryGroup)
                  }
                >
                  <SelectTrigger id="milestone-sector">
                    <SelectValue placeholder="Selecione o setor" />
                  </SelectTrigger>
                  <SelectContent>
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
                htmlFor="milestone-title"
                className="min-h-[2rem] flex items-end text-xs font-semibold leading-tight"
              >
                Título do Marco
              </Label>
              <div className="mt-auto">
                <Input
                  id="milestone-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Aprovação do Protótipo CAD"
                  required
                />
              </div>
            </div>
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
              Critérios padrão no Gantt (um por linha, opcional)
            </Label>
            <textarea
              id="milestone-criteria"
              rows={3}
              value={criteriaText}
              onChange={(e) => setCriteriaText(e.target.value)}
              placeholder={"Ex.: Revisão técnica aprovada\nDocumentação publicada"}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
            >
              {formError}
            </p>
          )}

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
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
              className="w-full sm:w-auto"
            >
              {isSubmitting
                ? "Salvando..."
                : editingItem
                  ? "Salvar alterações"
                  : "Criar marco"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
