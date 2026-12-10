"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarPlus, Check, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import {
  DELIVERY_GROUP_LABELS,
  RESOURCE_CLASSIFICATION_LABELS,
} from "@/lib/constants";
import {
  acquisitionStrategyValues,
  deliveryGroupValues,
  isSponsorAcquisitionStrategy,
  resourceClassificationValues,
  type ActiveAcquisitionStrategy,
} from "@/lib/validations/financial";
import { formatCurrencyFromCents, parseReaisToCents } from "@/lib/utils";
import {
  createBudgetResourceAction,
  createCategoryAction,
} from "@/actions/financial-actions";
import { useInvalidateDashboard } from "@/hooks/use-invalidate-dashboard";
import { useSeasonMonths } from "@/providers/season-provider";
import type { AuthenticatedUserDTO } from "@/types/auth";
import type {
  CategoryDTO,
  OwnFundsMethodDTO,
  SponsorStakeholderOptionDTO,
  TeamMemberOptionDTO,
} from "@/types/financial";
import { BudgetAcquisitionFields } from "@/components/modals/budget-acquisition-fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { CurrencyInput } from "@/components/ui/currency-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NEW_CATEGORY_SENTINEL = "__NEW_CATEGORY__";

const budgetFormSchema = z
  .object({
    deliveryGroup: z.enum(deliveryGroupValues, {
      required_error: "Selecione um setor / grupo de entrega",
    }),
    categoryId: z.string().min(1, "Selecione uma categoria"),
    resourceName: z.string().min(3, "Informe ao menos 3 caracteres"),
    classification: z.enum(resourceClassificationValues, {
      required_error: "Selecione a classificação do recurso",
    }),
    acquisitionStrategy: z.enum(acquisitionStrategyValues, {
      required_error: "Selecione uma estratégia de aquisição",
    }),
    ownFundsMethodId: z.string().optional(),
    stakeholderId: z.string().optional(),
    allocatedTo: z.string().min(2, "Selecione o responsável pela alocação"),
    plannedMonth: z.coerce.number().int().min(1).max(24),
    utilizationForecast: z.coerce.number().int().min(1).max(100),
    plannedAmountReais: z
      .string()
      .min(1, "Informe o valor previsto")
      .refine((val) => parseReaisToCents(val) >= 0, "Valor inválido"),
  })
  .superRefine((data, ctx) => {
    if (
      data.acquisitionStrategy === "OWN_FUNDS_RAFFLE" &&
      (!data.ownFundsMethodId || data.ownFundsMethodId.trim().length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ownFundsMethodId"],
        message: "Selecione ou cadastre o método de recursos próprios",
      });
    }

    if (
      isSponsorAcquisitionStrategy(data.acquisitionStrategy) &&
      (!data.stakeholderId || data.stakeholderId.trim().length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["stakeholderId"],
        message: "Selecione o stakeholder patrocinador",
      });
    }
  });

type BudgetFormValues = z.infer<typeof budgetFormSchema>;

interface CreateBudgetResourceDialogProps {
  categories: CategoryDTO[];
  ownFundsMethods?: OwnFundsMethodDTO[];
  sponsorStakeholders?: SponsorStakeholderOptionDTO[];
  teamMembers?: TeamMemberOptionDTO[];
  currentUser?: AuthenticatedUserDTO;
  triggerLabel?: string;
}

export function CreateBudgetResourceDialog({
  categories,
  ownFundsMethods = [],
  sponsorStakeholders = [],
  teamMembers = [],
  currentUser,
  triggerLabel = "+ Planejar Recurso (Orçamento)",
}: CreateBudgetResourceDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const invalidateDashboard = useInvalidateDashboard();
  const seasonMonths = useSeasonMonths();

  const [localCategories, setLocalCategories] =
    React.useState<CategoryDTO[]>(categories);
  const [localOwnFundsMethods, setLocalOwnFundsMethods] =
    React.useState<OwnFundsMethodDTO[]>(ownFundsMethods);
  const [isCreatingCategory, setIsCreatingCategory] = React.useState(false);
  const [newCategoryName, setNewCategoryName] = React.useState("");
  const [isSavingCategory, startCategoryTransition] = React.useTransition();

  React.useEffect(() => {
    setLocalCategories(categories);
  }, [categories]);

  React.useEffect(() => {
    setLocalOwnFundsMethods(ownFundsMethods);
  }, [ownFundsMethods]);

  const memberOptions = React.useMemo(() => {
    const map = new Map<string, { name: string; label: string }>();
    for (const m of teamMembers) {
      map.set(m.name, {
        name: m.name,
        label: m.jobTitle ? `${m.name} (${m.jobTitle})` : m.name,
      });
    }
    if (currentUser?.name && !map.has(currentUser.name)) {
      map.set(currentUser.name, {
        name: currentUser.name,
        label: currentUser.jobTitle
          ? `${currentUser.name} (${currentUser.jobTitle})`
          : currentUser.name,
      });
    }
    return Array.from(map.values());
  }, [teamMembers, currentUser]);

  const defaultGroup = currentUser?.deliveryGroup ?? "MANUFACTURING_CNC";
  const defaultResponsible =
    currentUser?.name ?? memberOptions[0]?.name ?? "";

  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: {
      deliveryGroup: defaultGroup,
      categoryId: "",
      resourceName: "",
      classification: "ESSENTIAL",
      acquisitionStrategy: "OWN_FUNDS_RAFFLE",
      ownFundsMethodId: localOwnFundsMethods[0]?.id ?? "",
      stakeholderId: "",
      allocatedTo: defaultResponsible,
      plannedMonth: 1,
      utilizationForecast: 100,
      plannedAmountReais: "",
    },
  });

  const selectedDeliveryGroup = form.watch("deliveryGroup");
  const watchedStrategy = form.watch("acquisitionStrategy");
  const watchedReais = form.watch("plannedAmountReais");

  const filteredCategories = React.useMemo(() => {
    const matching = localCategories.filter(
      (cat) => cat.deliveryGroup === selectedDeliveryGroup
    );
    return matching.length > 0 ? matching : localCategories;
  }, [localCategories, selectedDeliveryGroup]);

  React.useEffect(() => {
    const currentCategoryId = form.getValues("categoryId");
    const stillValid = filteredCategories.some((c) => c.id === currentCategoryId);
    if (!stillValid && filteredCategories.length > 0) {
      form.setValue("categoryId", filteredCategories[0].id);
    }
  }, [filteredCategories, form]);

  if (currentUser?.role === "AUDITOR") {
    return null;
  }

  function handleCreateCategory() {
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) {
      toast.error("Informe um nome válido para a nova categoria.");
      return;
    }

    startCategoryTransition(async () => {
      const res = await createCategoryAction({
        name: trimmed,
        deliveryGroup: selectedDeliveryGroup,
      });

      if (!res.success || !res.data) {
        toast.error(res.message);
        return;
      }

      const createdCat = res.data;
      setLocalCategories((prev) => [...prev, createdCat]);
      form.setValue("categoryId", createdCat.id, { shouldValidate: true });
      setNewCategoryName("");
      setIsCreatingCategory(false);
      toast.success(res.message);
      invalidateDashboard();
    });
  }

  function onSubmit(values: BudgetFormValues) {
    const plannedAmountCents = parseReaisToCents(values.plannedAmountReais);

    startTransition(async () => {
      const result = await createBudgetResourceAction({
        deliveryGroup: values.deliveryGroup,
        categoryId: values.categoryId,
        resourceName: values.resourceName,
        classification: values.classification,
        acquisitionStrategy: values.acquisitionStrategy,
        ownFundsMethodId:
          values.acquisitionStrategy === "OWN_FUNDS_RAFFLE"
            ? values.ownFundsMethodId || null
            : null,
        stakeholderId: isSponsorAcquisitionStrategy(values.acquisitionStrategy)
          ? values.stakeholderId || null
          : null,
        allocatedTo: values.allocatedTo,
        plannedMonth: values.plannedMonth,
        utilizationForecast: values.utilizationForecast,
        plannedAmountCents,
      });

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      invalidateDashboard();
      form.reset({
        deliveryGroup: defaultGroup,
        categoryId: filteredCategories[0]?.id ?? "",
        resourceName: "",
        classification: "ESSENTIAL",
        acquisitionStrategy: "OWN_FUNDS_RAFFLE",
        ownFundsMethodId: localOwnFundsMethods[0]?.id ?? "",
        stakeholderId: "",
        allocatedTo: defaultResponsible,
        plannedMonth: 1,
        utilizationForecast: 100,
        plannedAmountReais: "",
      });
      setOpen(false);
    });
  }

  const previewCents = parseReaisToCents(watchedReais || "0");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default" size="default" className="w-full sm:w-auto">
          <CalendarPlus className="h-4 w-4" />
          <span>{triggerLabel}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Planejar Recurso</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="deliveryGroup"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Setor / Grupo de Entrega</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o setor" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {deliveryGroupValues.map((group) => (
                          <SelectItem key={group} value={group}>
                            {DELIVERY_GROUP_LABELS[group]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel>Categoria Orçamentária</FormLabel>
                      <button
                        type="button"
                        onClick={() => setIsCreatingCategory((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                      >
                        {isCreatingCategory ? (
                          <>
                            <X className="h-3 w-3" />
                            <span>Cancelar</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" />
                            <span>Nova categoria</span>
                          </>
                        )}
                      </button>
                    </div>

                    {isCreatingCategory ? (
                      <div className="flex items-center gap-1.5">
                        <Input
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          placeholder="Nome da nova categoria..."
                          className="h-10 text-xs"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleCreateCategory();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleCreateCategory}
                          disabled={
                            isSavingCategory ||
                            newCategoryName.trim().length < 2
                          }
                          className="h-10 px-3 shrink-0"
                        >
                          {isSavingCategory ? (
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
                          if (val === NEW_CATEGORY_SENTINEL) {
                            setIsCreatingCategory(true);
                            return;
                          }
                          field.onChange(val);
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a categoria" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {filteredCategories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id}>
                              {cat.name}
                            </SelectItem>
                          ))}
                          <SelectItem
                            value={NEW_CATEGORY_SENTINEL}
                            className="font-semibold text-primary focus:text-primary"
                          >
                            + Cadastrar nova categoria...
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="resourceName"
                render={({ field }) => (
                  <FormItem className="flex flex-col justify-between space-y-1.5 sm:col-span-2">
                    <FormLabel className="min-h-[2rem] flex items-end leading-tight">
                      Especificação do Recurso
                    </FormLabel>
                    <div className="mt-auto">
                      <FormControl>
                        <Input
                          placeholder="Ex: Blocos de Poliuretano Oficial / Rolamentos Cerâmicos"
                          {...field}
                        />
                      </FormControl>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="classification"
                render={({ field }) => (
                  <FormItem className="flex flex-col justify-between space-y-1.5">
                    <FormLabel className="min-h-[2rem] flex items-end leading-tight">
                      Classificação
                    </FormLabel>
                    <div className="mt-auto">
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {resourceClassificationValues.map((classification) => (
                            <SelectItem key={classification} value={classification}>
                              {RESOURCE_CLASSIFICATION_LABELS[classification]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <BudgetAcquisitionFields
              control={form.control}
              strategy={watchedStrategy}
              ownFundsMethods={localOwnFundsMethods}
              sponsorStakeholders={sponsorStakeholders}
              onStrategyChange={(next: ActiveAcquisitionStrategy) => {
                if (next === "OWN_FUNDS_RAFFLE") {
                  form.setValue("stakeholderId", "");
                  if (
                    !form.getValues("ownFundsMethodId") &&
                    localOwnFundsMethods[0]
                  ) {
                    form.setValue(
                      "ownFundsMethodId",
                      localOwnFundsMethods[0].id
                    );
                  }
                } else {
                  form.setValue("ownFundsMethodId", "");
                }
                form.clearErrors(["ownFundsMethodId", "stakeholderId"]);
              }}
              onSelectOwnFundsMethod={(methodId) => {
                form.setValue("ownFundsMethodId", methodId, {
                  shouldValidate: true,
                });
              }}
              onOwnFundsMethodCreated={(created) => {
                setLocalOwnFundsMethods((prev) =>
                  [...prev, created].sort((a, b) =>
                    a.name.localeCompare(b.name, "pt-BR")
                  )
                );
              }}
            />

            <FormField
              control={form.control}
              name="allocatedTo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Responsável (Alocação)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o integrante da equipe" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {memberOptions.map((member) => (
                        <SelectItem key={member.name} value={member.name}>
                          {member.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="plannedMonth"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mês Planejado (Temporada)</FormLabel>
                    <Select
                      onValueChange={(v) => field.onChange(Number(v))}
                      value={String(field.value)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Mês" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {seasonMonths.map((m) => (
                          <SelectItem key={m.index} value={String(m.index)}>
                            {m.label} (Mês {m.index})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="utilizationForecast"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Previsão de Uso (%)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        placeholder="100"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="plannedAmountReais"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor Previsto (R$)</FormLabel>
                    <FormControl>
                      <CurrencyInput
                        placeholder="Ex: 1.200,00"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      {formatCurrencyFromCents(previewCents)} ({previewCents} centavos)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-2 flex flex-col-reverse sm:flex-row gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
                disabled={isPending}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Salvar no Planejamento</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
