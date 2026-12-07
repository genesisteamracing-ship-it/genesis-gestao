"use client";

import * as React from "react";
import { ClipboardPaste, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  calculateWheelMetrics,
  parseTachometerPaste,
} from "@/lib/engineering-wheel-metrics";
import type { EngineeringWheelReadingDTO } from "@/types/engineering";

export interface WheelReadingsEditorProps {
  readings: EngineeringWheelReadingDTO[];
  onChange: (nextReadings: EngineeringWheelReadingDTO[]) => void;
  error?: string;
}

export function WheelReadingsEditor({
  readings,
  onChange,
  error,
}: WheelReadingsEditorProps) {
  const [isPasteOpen, setIsPasteOpen] = React.useState(false);
  const [pasteText, setPasteText] = React.useState("");
  const [pasteFeedback, setPasteFeedback] = React.useState<string | null>(null);

  const previewMetrics = React.useMemo(() => {
    try {
      return calculateWheelMetrics(readings);
    } catch {
      return null;
    }
  }, [readings]);

  const handleUpdatePoint = (
    index: number,
    field: "timeSeconds" | "rpm",
    rawValue: string
  ) => {
    const parsed = rawValue === "" ? 0 : Number(rawValue);
    const next = readings.map((point, i) =>
      i === index
        ? { ...point, [field]: Number.isFinite(parsed) ? parsed : 0 }
        : point
    );
    onChange(next);
  };

  const handleAddPoint = () => {
    const lastTime =
      readings.length > 0 ? readings[readings.length - 1].timeSeconds : -1;
    onChange([...readings, { timeSeconds: lastTime + 1, rpm: 0 }]);
  };

  const handleRemovePoint = (index: number) => {
    if (readings.length <= 2) return;
    onChange(readings.filter((_, i) => i !== index));
  };

  const handleApplyPaste = () => {
    const parsed = parseTachometerPaste(pasteText);
    if (parsed.readings.length < 2) {
      setPasteFeedback(
        parsed.invalidLines.length > 0
          ? `Não foi possível ler 2 pontos válidos. Linhas inválidas: ${parsed.invalidLines.join(", ")}.`
          : "Cole pelo menos 2 linhas no formato Tempo;RPM (ex.: 0;12000)."
      );
      return;
    }

    onChange(parsed.readings);
    if (parsed.invalidLines.length > 0) {
      setPasteFeedback(
        `${parsed.readings.length} pontos importados. Linhas ignoradas: ${parsed.invalidLines.join(", ")}.`
      );
    } else {
      setPasteFeedback(null);
      setPasteText("");
      setIsPasteOpen(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-3.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs font-semibold text-foreground">
          Leituras do Tacômetro (Tempo × RPM)
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsPasteOpen((prev) => !prev)}
            className="h-8 gap-1.5 text-xs"
          >
            <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Colar CSV / Planilha</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddPoint}
            className="h-8 gap-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ponto</span>
          </Button>
        </div>
      </div>

      {isPasteOpen && (
        <div className="space-y-2 rounded-lg border border-border bg-card p-3">
          <Label htmlFor="wheel-paste-input" className="text-xs font-medium">
            Cole pares Tempo (s) e RPM separados por vírgula, ponto e vírgula ou tabulação
          </Label>
          <Textarea
            id="wheel-paste-input"
            rows={4}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={"0;12000\n2;10800\n4;9400\n6;8100"}
            className="font-mono text-xs"
          />
          {pasteFeedback && (
            <p className="text-xs text-destructive">{pasteFeedback}</p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsPasteOpen(false)}
            >
              Fechar
            </Button>
            <Button type="button" size="sm" onClick={handleApplyPaste}>
              Importar leituras
            </Button>
          </div>
        </div>
      )}

      <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
        {readings.map((point, index) => (
          <div
            key={index}
            className="grid grid-cols-[1fr_1fr_auto] items-end gap-2"
          >
            <div className="space-y-1">
              {index === 0 && (
                <Label
                  htmlFor={`reading-time-${index}`}
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Tempo (s)
                </Label>
              )}
              <Input
                id={`reading-time-${index}`}
                type="number"
                step="any"
                min={0}
                value={point.timeSeconds}
                onChange={(e) =>
                  handleUpdatePoint(index, "timeSeconds", e.target.value)
                }
                aria-label={`Tempo em segundos da leitura ${index + 1}`}
                className="h-8 text-xs tabular-nums"
              />
            </div>

            <div className="space-y-1">
              {index === 0 && (
                <Label
                  htmlFor={`reading-rpm-${index}`}
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  RPM
                </Label>
              )}
              <Input
                id={`reading-rpm-${index}`}
                type="number"
                step="any"
                min={0}
                value={point.rpm}
                onChange={(e) =>
                  handleUpdatePoint(index, "rpm", e.target.value)
                }
                aria-label={`RPM da leitura ${index + 1}`}
                className="h-8 text-xs tabular-nums"
              />
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={readings.length <= 2}
              onClick={() => handleRemovePoint(index)}
              aria-label={`Remover leitura ${index + 1}`}
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        ))}
      </div>

      {previewMetrics && (
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-card px-3 py-2 text-center">
          <div>
            <p className="text-[11px] text-muted-foreground">RPM Máx</p>
            <p className="text-xs font-semibold tabular-nums text-foreground">
              {previewMetrics.peakRpm.toLocaleString("pt-BR")}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Duração</p>
            <p className="text-xs font-semibold tabular-nums text-foreground">
              {previewMetrics.spinDurationSec.toLocaleString("pt-BR")} s
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Decaimento</p>
            <p className="text-xs font-semibold tabular-nums text-foreground">
              {previewMetrics.decayRateRpmPerSec.toLocaleString("pt-BR")} RPM/s
            </p>
          </div>
        </div>
      )}

      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}
