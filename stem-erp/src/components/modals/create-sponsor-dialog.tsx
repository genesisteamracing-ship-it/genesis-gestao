"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { SPONSOR_TIER_LABELS } from "@/lib/constants";
import { extractStakeholderCompanyOptions } from "@/lib/sponsor-stakeholder-sync";
import {
  createSponsorSchema,
  sponsorTierValues,
  type CreateSponsorInput,
} from "@/lib/validations/financial";
import { createSponsorAction } from "@/actions/financial-actions";
import { useInvalidateDashboard } from "@/hooks/use-invalidate-dashboard";
import type { SponsorDTO, SponsorStakeholderOptionDTO } from "@/types/financial";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const MANUAL_COMPANY_VALUE = "__MANUAL__";

interface CreateSponsorDialogProps {
  triggerLabel?: string;
  variant?: "default" | "outline";
  sponsorStakeholders?: SponsorStakeholderOptionDTO[];
  existingSponsors?: Pick<SponsorDTO, "id" | "name">[];
}

export function CreateSponsorDialog({
  triggerLabel = "+ Adicionar Empresa Patrocinadora",
  variant = "default",
  sponsorStakeholders = [],
  existingSponsors = [],
}: CreateSponsorDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [selectedStakeholderKey, setSelectedStakeholderKey] =
    React.useState<string>(MANUAL_COMPANY_VALUE);
  const [isPending, startTransition] = React.useTransition();
  const invalidateDashboard = useInvalidateDashboard();

  const stakeholderCompanies = React.useMemo(
    () => extractStakeholderCompanyOptions(sponsorStakeholders, existingSponsors),
    [sponsorStakeholders, existingSponsors]
  );

  const availableStakeholderCompanies = React.useMemo(
    () => stakeholderCompanies.filter((company) => !company.isRegisteredInRoi),
    [stakeholderCompanies]
  );

  const form = useForm<CreateSponsorInput>({
    resolver: zodResolver(createSponsorSchema),
    defaultValues: {
      name: "",
      tier: "SILVER",
      contactName: "",
      notes: "",
    },
  });

  function handleSelectStakeholderCompany(value: string) {
    setSelectedStakeholderKey(value);
    if (value === MANUAL_COMPANY_VALUE) {
      form.setValue("name", "");
      form.setValue("contactName", "");
      return;
    }

    const company = stakeholderCompanies.find((item) => item.key === value);
    if (!company) return;

    form.setValue("name", company.companyName, { shouldValidate: true });
    if (company.contactName) {
      form.setValue("contactName", company.contactName, { shouldValidate: true });
    }
  }

  function onSubmit(values: CreateSponsorInput) {
    startTransition(async () => {
      const result = await createSponsorAction(values);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      invalidateDashboard();
      setSelectedStakeholderKey(MANUAL_COMPANY_VALUE);
      form.reset({
        name: "",
        tier: "SILVER",
        contactName: "",
        notes: "",
      });
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} className="w-full sm:w-auto font-semibold gap-2">
          <Plus className="h-4 w-4" />
          <span>{triggerLabel}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary">
            <Building2 className="h-5 w-5" />
            <DialogTitle>Nova Empresa Patrocinadora</DialogTitle>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {availableStakeholderCompanies.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="stakeholder-company-select" className="text-xs font-semibold">
                  Empresa da Matriz de Comunicação
                </Label>
                <Select
                  value={selectedStakeholderKey}
                  onValueChange={handleSelectStakeholderCompany}
                >
                  <SelectTrigger id="stakeholder-company-select">
                    <SelectValue placeholder="Selecione uma empresa já cadastrada" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={MANUAL_COMPANY_VALUE}>
                      Cadastrar nova empresa manualmente
                    </SelectItem>
                    {availableStakeholderCompanies.map((company) => (
                      <SelectItem key={company.key} value={company.key}>
                        {company.companyName}
                        {company.contactName ? ` — ${company.contactName}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome da Empresa</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Bosch, SENAI, Metalúrgica Alpha" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tier"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cota de Patrocínio</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a cota" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {sponsorTierValues.map((tier) => (
                        <SelectItem key={tier} value={tier}>
                          {SPONSOR_TIER_LABELS[tier]}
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
              name="contactName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contato / Ponto Focal (Opcional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ex: Carlos Mendes (Diretor de Marketing)"
                      value={field.value ?? ""}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contrapartidas & Observações (Opcional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Ex: Logo no bico do carro, 3 postagens no feed e estande conjunto"
                      className="resize-none"
                      rows={3}
                      value={field.value ?? ""}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                <span>Salvar Empresa</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
