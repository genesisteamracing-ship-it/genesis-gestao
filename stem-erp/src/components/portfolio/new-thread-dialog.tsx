"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MAX_PORTFOLIO_PDF_BYTES,
  portfolioCategorySchema,
  portfolioSourceTypeSchema,
  seasonStringSchema,
} from "@/lib/portfolio/schemas";
import type {
  CanvaDesignSummaryDTO,
  PortfolioCategory,
  PortfolioSourceType,
} from "@/types/portfolio";

const formSchema = z.object({
  title: z.string().trim().min(3, "Informe um título com ao menos 3 caracteres.").max(140),
  category: portfolioCategorySchema,
  season: seasonStringSchema,
  sourceType: portfolioSourceTypeSchema,
  canvaDesignId: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface NewThreadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultSeason: string;
  canvaConnected: boolean;
  canvaDesigns: CanvaDesignSummaryDTO[];
  isLoadingDesigns: boolean;
  isCreating: boolean;
  onCreate: (payload: {
    title: string;
    category: PortfolioCategory;
    season: string;
    sourceType: PortfolioSourceType;
    canvaDesignId?: string | null;
    canvaDesignTitle?: string | null;
    canvaDesignUrl?: string | null;
    pdfFile?: File | null;
  }) => Promise<unknown>;
}

export function NewThreadDialog({
  open,
  onOpenChange,
  defaultSeason,
  canvaConnected,
  canvaDesigns,
  isLoadingDesigns,
  isCreating,
  onCreate,
}: NewThreadDialogProps) {
  const [pdfFile, setPdfFile] = React.useState<File | null>(null);
  const [sourceError, setSourceError] = React.useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      category: "ENTERPRISE",
      season: defaultSeason,
      sourceType: canvaConnected ? "CANVA" : "PDF_UPLOAD",
      canvaDesignId: "",
    },
  });

  const sourceType = form.watch("sourceType");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setPdfFile(null);
      return;
    }
    if (file.type !== "application/pdf") {
      setSourceError("Apenas arquivos PDF são suportados.");
      setPdfFile(null);
      return;
    }
    if (file.size > MAX_PORTFOLIO_PDF_BYTES) {
      setSourceError("O PDF excede o limite de 50 MB.");
      setPdfFile(null);
      return;
    }
    setSourceError(null);
    setPdfFile(file);
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    setSourceError(null);

    if (values.sourceType === "PDF_UPLOAD") {
      if (!pdfFile) {
        setSourceError("Envie o arquivo PDF do portfólio.");
        return;
      }
      await onCreate({
        title: values.title,
        category: values.category,
        season: values.season,
        sourceType: "PDF_UPLOAD",
        pdfFile,
      });
    } else {
      const design = canvaDesigns.find((d) => d.id === values.canvaDesignId);
      if (!design) {
        setSourceError("Selecione um design do Canva.");
        return;
      }
      await onCreate({
        title: values.title,
        category: values.category,
        season: values.season,
        sourceType: "CANVA",
        canvaDesignId: design.id,
        canvaDesignTitle: design.title,
        canvaDesignUrl: design.url,
      });
    }

    form.reset({ ...form.getValues(), title: "", canvaDesignId: "" });
    setPdfFile(null);
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova Análise de Portfólio</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col justify-between space-y-1.5">
            <Label htmlFor="nt-title" className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
              Título da Análise
            </Label>
            <div className="mt-auto">
              <Input
                id="nt-title"
                placeholder="Ex.: Portfólio Enterprise — Etapa Nacional"
                {...form.register("title")}
              />
            </div>
            {form.formState.errors.title && (
              <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label htmlFor="nt-category" className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Agente Avaliador (Obrigatório)
              </Label>
              <div className="mt-auto">
                <Select
                  value={form.watch("category")}
                  onValueChange={(v) => form.setValue("category", v as PortfolioCategory)}
                >
                  <SelectTrigger id="nt-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PROJECT_MANAGEMENT">Gestão de Projetos</SelectItem>
                    <SelectItem value="ENTERPRISE">Empreendimento</SelectItem>
                    <SelectItem value="ENGINEERING">Engenharia</SelectItem>
                    <SelectItem value="SOCIAL_PROJECT">Projeto Social</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label htmlFor="nt-source" className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Origem do Portfólio
              </Label>
              <div className="mt-auto">
                <Select
                  value={sourceType}
                  onValueChange={(v) => form.setValue("sourceType", v as PortfolioSourceType)}
                >
                  <SelectTrigger id="nt-source">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PDF_UPLOAD">Upload de PDF</SelectItem>
                    <SelectItem value="CANVA" disabled={!canvaConnected}>
                      Design do Canva {!canvaConnected ? "(não conectado)" : ""}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {sourceType === "PDF_UPLOAD" ? (
            <div className="flex flex-col justify-between space-y-1.5">
              <Label htmlFor="nt-pdf" className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Arquivo PDF do Portfólio (até 50 MB)
              </Label>
              <div className="mt-auto">
                <Input
                  id="nt-pdf"
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col justify-between space-y-1.5">
              <Label htmlFor="nt-canva-design" className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Design no Canva
              </Label>
              <div className="mt-auto">
                <Select
                  value={form.watch("canvaDesignId") || ""}
                  onValueChange={(v) => form.setValue("canvaDesignId", v)}
                  disabled={isLoadingDesigns}
                >
                  <SelectTrigger id="nt-canva-design">
                    <SelectValue
                      placeholder={
                        isLoadingDesigns
                          ? "Carregando designs..."
                          : "Selecione um design"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {canvaDesigns.map((design) => (
                      <SelectItem key={design.id} value={design.id}>
                        {design.title} ({design.pageCount} págs.)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {sourceError && <p className="text-xs text-destructive">{sourceError}</p>}

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isCreating} className="w-full sm:w-auto gap-1.5">
              <Plus className="h-4 w-4" />
              {isCreating ? "Criando..." : "Criar Análise"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
