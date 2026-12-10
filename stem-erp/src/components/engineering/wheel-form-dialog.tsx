"use client";

import * as React from "react";
import { ImagePlus, Loader2 } from "lucide-react";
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
  createEngineeringWheelSchema,
  type CreateEngineeringWheelInput,
} from "@/lib/validations/engineering-wheel";
import type {
  EngineeringWheelDTO,
  EngineeringWheelReadingDTO,
  UploadedEngineeringImageDTO,
} from "@/types/engineering";
import { WheelReadingsEditor } from "./wheel-readings-editor";

export interface WheelFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingWheel: EngineeringWheelDTO | null;
  isSubmitting: boolean;
  onSubmit: (
    payload: CreateEngineeringWheelInput
  ) => Promise<{ ok: boolean; error?: string }>;
}

const DEFAULT_READINGS: EngineeringWheelReadingDTO[] = [
  { timeSeconds: 0, rpm: 12000 },
  { timeSeconds: 2, rpm: 10500 },
];

interface WheelFormBodyProps {
  editingWheel: EngineeringWheelDTO | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (
    payload: CreateEngineeringWheelInput
  ) => Promise<{ ok: boolean; error?: string }>;
}

function WheelFormBody({
  editingWheel,
  isSubmitting,
  onCancel,
  onSubmit,
}: WheelFormBodyProps) {
  const [name, setName] = React.useState(editingWheel?.name ?? "");
  const [weightGrams, setWeightGrams] = React.useState(
    editingWheel ? String(editingWheel.weightGrams) : ""
  );
  const [diameterMm, setDiameterMm] = React.useState(
    editingWheel ? String(editingWheel.diameterMm) : ""
  );
  const [momentOfInertiaGmm2, setMomentOfInertiaGmm2] = React.useState(
    editingWheel?.momentOfInertiaGmm2 != null
      ? String(editingWheel.momentOfInertiaGmm2)
      : ""
  );
  const [notes, setNotes] = React.useState(editingWheel?.notes ?? "");
  const [imageUrl, setImageUrl] = React.useState(editingWheel?.imageUrl ?? "");
  const [imagePath, setImagePath] = React.useState(
    editingWheel?.imagePath ?? ""
  );
  const [readings, setReadings] = React.useState<EngineeringWheelReadingDTO[]>(
    editingWheel && editingWheel.readings.length >= 2
      ? editingWheel.readings
      : DEFAULT_READINGS
  );
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", "wheels");

      const response = await fetch("/api/engenharia/upload", {
        method: "POST",
        body: formData,
      });

      const body = (await response.json()) as
        | UploadedEngineeringImageDTO
        | { error?: string };

      if (!response.ok || !("imageUrl" in body)) {
        setUploadError(
          ("error" in body && body.error) ||
            "Não foi possível enviar a foto da roda."
        );
        return;
      }

      setImageUrl(body.imageUrl);
      setImagePath(body.imagePath);
    } catch {
      setUploadError("Falha de conexão ao enviar a foto. Tente novamente.");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const trimmedInertia = momentOfInertiaGmm2.trim();
    const parsedInertia =
      trimmedInertia === "" ? null : Number(trimmedInertia.replace(",", "."));

    const parsed = createEngineeringWheelSchema.safeParse({
      name,
      weightGrams: Number(weightGrams),
      diameterMm: Number(diameterMm),
      momentOfInertiaGmm2: parsedInertia,
      notes,
      imageUrl,
      imagePath,
      readings,
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Revise os campos obrigatórios."
      );
      return;
    }

    const result = await onSubmit(parsed.data);
    if (!result.ok && result.error) {
      setFormError(result.error);
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="wheel-name" className="text-xs font-semibold">
          Nome / Versão
        </Label>
        <Input
          id="wheel-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex: Roda V1 - Delrin"
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col justify-between space-y-1.5">
          <Label
            htmlFor="wheel-weight"
            className="flex min-h-[2rem] items-end text-xs font-semibold leading-tight"
          >
            Peso da Roda (g)
          </Label>
          <div className="mt-auto">
            <Input
              id="wheel-weight"
              type="number"
              step="any"
              min={0.01}
              value={weightGrams}
              onChange={(e) => setWeightGrams(e.target.value)}
              placeholder="Ex: 18.5"
              required
            />
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-1.5">
          <Label
            htmlFor="wheel-diameter"
            className="flex min-h-[2rem] items-end text-xs font-semibold leading-tight"
          >
            Diâmetro (mm)
          </Label>
          <div className="mt-auto">
            <Input
              id="wheel-diameter"
              type="number"
              step="any"
              min={0.01}
              value={diameterMm}
              onChange={(e) => setDiameterMm(e.target.value)}
              placeholder="Ex: 32.0"
              required
            />
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-1.5">
          <Label
            htmlFor="wheel-inertia"
            className="flex min-h-[2rem] items-end text-xs font-semibold leading-tight"
          >
            Momento de Inércia (g·mm²)
          </Label>
          <div className="mt-auto">
            <Input
              id="wheel-inertia"
              type="number"
              step="any"
              min={0.01}
              value={momentOfInertiaGmm2}
              onChange={(e) => setMomentOfInertiaGmm2(e.target.value)}
              placeholder="Ex: 2450.5"
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="wheel-photo" className="text-xs font-semibold">
          Foto da Roda (JPG, PNG ou WebP até 10 MB — salva em WebP otimizado)
        </Label>
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-3 sm:flex-row sm:items-center">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={name || "Prévia da roda"}
              className="h-16 w-16 shrink-0 rounded-lg border border-border object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-card text-muted-foreground">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1.5">
            <Input
              id="wheel-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={isUploading}
              className="cursor-pointer text-xs"
            />
            {isUploading && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Enviando imagem...</span>
              </p>
            )}
            {uploadError && (
              <p className="text-xs font-medium text-destructive">
                {uploadError}
              </p>
            )}
          </div>
        </div>
      </div>

      <WheelReadingsEditor readings={readings} onChange={setReadings} />

      <div className="space-y-1.5">
        <Label htmlFor="wheel-notes" className="text-xs font-semibold">
          Observações Técnicas (opcional)
        </Label>
        <Textarea
          id="wheel-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ex: Rolamento cerâmico, usinagem CNC..."
        />
      </div>

      {formError && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
        >
          {formError}
        </p>
      )}

      <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting || isUploading}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || isUploading}
          className="w-full sm:w-auto"
        >
          {isSubmitting
            ? "Salvando..."
            : editingWheel
              ? "Salvar alterações"
              : "Cadastrar roda"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function WheelFormDialog({
  open,
  onOpenChange,
  editingWheel,
  isSubmitting,
  onSubmit,
}: WheelFormDialogProps) {
  const formKey = open ? (editingWheel?.id ?? "create-wheel") : "closed";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {editingWheel ? "Editar Versão de Roda" : "Nova Versão de Roda"}
          </DialogTitle>
        </DialogHeader>

        {open && (
          <WheelFormBody
            key={formKey}
            editingWheel={editingWheel}
            isSubmitting={isSubmitting}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
