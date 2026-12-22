"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Upload } from "lucide-react";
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
  contextDocTypeSchema,
  MAX_PORTFOLIO_PDF_BYTES,
  PDF_MIME_TYPE,
  portfolioCategorySchema,
  seasonStringSchema,
  XLSX_MIME_TYPE,
} from "@/lib/portfolio/schemas";
import type { ContextDocType, PortfolioCategory } from "@/types/portfolio";

const formSchema = z.object({
  title: z.string().trim().min(3, "Informe um título com ao menos 3 caracteres.").max(140),
  category: portfolioCategorySchema,
  docType: contextDocTypeSchema,
  season: seasonStringSchema,
  isGlobal: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

interface ContextUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultSeason: string;
  canCreateGlobal: boolean;
  isUploading: boolean;
  onSubmitDocument: (params: {
    file: File;
    title: string;
    category: PortfolioCategory;
    docType: ContextDocType;
    season: string;
    isGlobal: boolean;
  }) => Promise<unknown>;
}

export function ContextUploadDialog({
  open,
  onOpenChange,
  defaultSeason,
  canCreateGlobal,
  isUploading,
  onSubmitDocument,
}: ContextUploadDialogProps) {
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      category: "ENTERPRISE",
      docType: "RUBRIC",
      season: defaultSeason,
      isGlobal: false,
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const lowerName = file.name.toLowerCase();
    const isPdf = file.type === PDF_MIME_TYPE || lowerName.endsWith(".pdf");
    const isXlsx = file.type === XLSX_MIME_TYPE || lowerName.endsWith(".xlsx");
    if (!isPdf && !isXlsx) {
      setFileError("Selecione apenas arquivos PDF (.pdf) ou Excel (.xlsx).");
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_PORTFOLIO_PDF_BYTES) {
      setFileError("O arquivo excede o limite de 50 MB.");
      setSelectedFile(null);
      return;
    }
    setFileError(null);
    setSelectedFile(file);
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    if (!selectedFile) {
      setFileError("Selecione um arquivo PDF ou Excel (.xlsx) válido.");
      return;
    }
    await onSubmitDocument({
      file: selectedFile,
      ...values,
    });
    form.reset({ ...form.getValues(), title: "" });
    setSelectedFile(null);
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo Documento de Contexto</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col justify-between space-y-1.5">
            <Label htmlFor="ctx-title" className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
              Título do Documento
            </Label>
            <div className="mt-auto">
              <Input
                id="ctx-title"
                placeholder="Ex.: Rubrica Enterprise World Finals 2026"
                {...form.register("title")}
              />
            </div>
            {form.formState.errors.title && (
              <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label htmlFor="ctx-category" className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Disciplina / Agente
              </Label>
              <div className="mt-auto">
                <Select
                  value={form.watch("category")}
                  onValueChange={(v) => form.setValue("category", v as PortfolioCategory)}
                >
                  <SelectTrigger id="ctx-category">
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
              <Label htmlFor="ctx-doctype" className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Tipo de Documento
              </Label>
              <div className="mt-auto">
                <Select
                  value={form.watch("docType")}
                  onValueChange={(v) => form.setValue("docType", v as ContextDocType)}
                >
                  <SelectTrigger id="ctx-doctype">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="RUBRIC">Rubrica Oficial</SelectItem>
                    <SelectItem value="BENCHMARK">Benchmark Mundial</SelectItem>
                    <SelectItem value="REGULATION">Regulamento</SelectItem>
                    <SelectItem value="TEMPLATE">Modelo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label htmlFor="ctx-season" className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Temporada (AAAA/AAAA)
              </Label>
              <div className="mt-auto">
                <Input id="ctx-season" {...form.register("season")} />
              </div>
              {form.formState.errors.season && (
                <p className="text-xs text-destructive">{form.formState.errors.season.message}</p>
              )}
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label htmlFor="ctx-file" className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Arquivo PDF ou Excel (.xlsx) — até 50 MB
              </Label>
              <div className="mt-auto">
                <Input
                  id="ctx-file"
                  type="file"
                  accept=".pdf,.xlsx,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={handleFileChange}
                />
              </div>
              {fileError && <p className="text-xs text-destructive">{fileError}</p>}
            </div>
          </div>

          {canCreateGlobal && (
            <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={form.watch("isGlobal")}
                onChange={(e) => form.setValue("isGlobal", e.target.checked)}
                className="h-4 w-4 rounded border-border"
              />
              Disponibilizar como documento global para todas as equipes
            </label>
          )}

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isUploading}
              className="w-full sm:w-auto gap-1.5"
            >
              <Upload className="h-4 w-4" />
              {isUploading ? "Enviando..." : "Salvar Documento"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
