"use client";

import * as React from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Check, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { ACQUISITION_STRATEGY_LABELS } from "@/lib/constants";
import {
  acquisitionStrategyValues,
  isSponsorAcquisitionStrategy,
  type ActiveAcquisitionStrategy,
} from "@/lib/validations/financial";
import { createOwnFundsMethodAction } from "@/actions/financial-actions";
import { useInvalidateDashboard } from "@/hooks/use-invalidate-dashboard";
import type {
  OwnFundsMethodDTO,
  SponsorStakeholderOptionDTO,
} from "@/types/financial";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NEW_METHOD_SENTINEL = "__NEW_OWN_FUNDS_METHOD__";

export interface AcquisitionFieldsValues extends FieldValues {
  acquisitionStrategy: ActiveAcquisitionStrategy;
  ownFundsMethodId?: string;
  stakeholderId?: string;
}

export function formatSponsorStakeholderLabel(
  stakeholder: Pick<SponsorStakeholderOptionDTO, "name" | "organization">
): string {
  const org = stakeholder.organization?.trim();
  if (org && org.toLowerCase() !== stakeholder.name.trim().toLowerCase()) {
    return `${org} — ${stakeholder.name}`;
  }
  return stakeholder.name;
}

interface BudgetAcquisitionFieldsProps<TFieldValues extends AcquisitionFieldsValues> {
  control: Control<TFieldValues>;
  strategy: ActiveAcquisitionStrategy;
  ownFundsMethods: OwnFundsMethodDTO[];
  sponsorStakeholders: SponsorStakeholderOptionDTO[];
  onStrategyChange: (nextStrategy: ActiveAcquisitionStrategy) => void;
  onSelectOwnFundsMethod: (methodId: string) => void;
  onOwnFundsMethodCreated: (method: OwnFundsMethodDTO) => void;
}

export function BudgetAcquisitionFields<TFieldValues extends AcquisitionFieldsValues>({
  control,
  strategy,
  ownFundsMethods,
  sponsorStakeholders,
  onStrategyChange,
  onSelectOwnFundsMethod,
  onOwnFundsMethodCreated,
}: BudgetAcquisitionFieldsProps<TFieldValues>) {
  const invalidateDashboard = useInvalidateDashboard();
  const [isCreatingMethod, setIsCreatingMethod] = React.useState(false);
  const [newMethodName, setNewMethodName] = React.useState("");
  const [isSavingMethod, startMethodTransition] = React.useTransition();

  const isOwnFunds = strategy === "OWN_FUNDS_RAFFLE";
  const isSponsorStrategy = isSponsorAcquisitionStrategy(strategy);

  function handleCreateMethod() {
    const trimmed = newMethodName.trim();
    if (trimmed.length < 2) {
      toast.error("Informe um nome válido para o novo método.");
      return;
    }

    startMethodTransition(async () => {
      const res = await createOwnFundsMethodAction({ name: trimmed });
      if (!res.success || !res.data) {
        toast.error(res.message);
        return;
      }

      onOwnFundsMethodCreated(res.data);
      onSelectOwnFundsMethod(res.data.id);
      setNewMethodName("");
      setIsCreatingMethod(false);
      toast.success(res.message);
      invalidateDashboard();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField
        control={control}
        name={"acquisitionStrategy" as FieldPath<TFieldValues>}
        render={({ field }) => (
          <FormItem className="flex flex-col justify-between space-y-1.5">
            <FormLabel className="min-h-[2rem] flex items-end leading-tight">
              Estratégia de Aquisição
            </FormLabel>
            <div className="mt-auto">
              <Select
                onValueChange={(value) => {
                  const next = value as ActiveAcquisitionStrategy;
                  if (next !== "OWN_FUNDS_RAFFLE") {
                    setIsCreatingMethod(false);
                    setNewMethodName("");
                  }
                  field.onChange(next);
                  onStrategyChange(next);
                }}
                value={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Como será adquirido?" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {acquisitionStrategyValues.map((item) => (
                    <SelectItem key={item} value={item}>
                      {ACQUISITION_STRATEGY_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <FormMessage />
          </FormItem>
        )}
      />

      {isOwnFunds && (
        <FormField
          control={control}
          name={"ownFundsMethodId" as FieldPath<TFieldValues>}
          render={({ field }) => (
            <FormItem className="flex flex-col justify-between space-y-1.5">
              <div className="min-h-[2rem] flex items-end justify-between gap-2">
                <FormLabel className="leading-tight">
                  Método (Recursos Próprios)
                </FormLabel>
                <button
                  type="button"
                  onClick={() => setIsCreatingMethod((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer shrink-0"
                >
                  {isCreatingMethod ? (
                    <>
                      <X className="h-3 w-3" />
                      <span>Cancelar</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3 w-3" />
                      <span>Novo método</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-auto">
                {isCreatingMethod ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      value={newMethodName}
                      onChange={(e) => setNewMethodName(e.target.value)}
                      placeholder="Ex: Rifa, Vendas, Evento..."
                      className="h-10 text-xs"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleCreateMethod();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleCreateMethod}
                      disabled={isSavingMethod || newMethodName.trim().length < 2}
                      className="h-10 px-3 shrink-0"
                    >
                      {isSavingMethod ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      <span>Criar</span>
                    </Button>
                  </div>
                ) : (
                  <Select
                    onValueChange={(val) => {
                      if (val === NEW_METHOD_SENTINEL) {
                        setIsCreatingMethod(true);
                        return;
                      }
                      field.onChange(val);
                    }}
                    value={field.value || ""}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione ou cadastre um método" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ownFundsMethods.map((method) => (
                        <SelectItem key={method.id} value={method.id}>
                          {method.name}
                        </SelectItem>
                      ))}
                      <SelectItem
                        value={NEW_METHOD_SENTINEL}
                        className="font-semibold text-primary focus:text-primary"
                      >
                        + Cadastrar novo método...
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      {isSponsorStrategy && (
        <FormField
          control={control}
          name={"stakeholderId" as FieldPath<TFieldValues>}
          render={({ field }) => (
            <FormItem className="flex flex-col justify-between space-y-1.5">
              <FormLabel className="min-h-[2rem] flex items-end leading-tight">
                Stakeholder (Patrocinador)
              </FormLabel>
              <div className="mt-auto">
                <Select
                  onValueChange={field.onChange}
                  value={field.value || ""}
                  disabled={sponsorStakeholders.length === 0}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          sponsorStakeholders.length === 0
                            ? "Nenhum patrocinador cadastrado"
                            : "Selecione o patrocinador"
                        }
                      />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {sponsorStakeholders.map((stakeholder) => (
                      <SelectItem key={stakeholder.id} value={stakeholder.id}>
                        {formatSponsorStakeholderLabel(stakeholder)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
    </div>
  );
}
