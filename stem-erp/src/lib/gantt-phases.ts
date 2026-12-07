import { z } from "zod";
import { parseTaskDate, taskDay } from "@/lib/task-schedule";

export const GANTT_PHASE_COLOR_VALUES = [
  "PRIMARY",
  "SUCCESS",
  "PURPLE",
  "WARNING",
  "MAGENTA",
  "AMBER",
  "PEACH",
  "DESTRUCTIVE",
] as const;

export type GanttPhaseColorValue = (typeof GANTT_PHASE_COLOR_VALUES)[number];

export interface GanttPhaseColorOption {
  value: GanttPhaseColorValue;
  label: string;
}

export const GANTT_PHASE_COLOR_OPTIONS: readonly GanttPhaseColorOption[] = [
  { value: "PRIMARY", label: "Azul" },
  { value: "SUCCESS", label: "Verde" },
  { value: "PURPLE", label: "Roxo" },
  { value: "WARNING", label: "Laranja" },
  { value: "MAGENTA", label: "Magenta" },
  { value: "AMBER", label: "Amarelo" },
  { value: "PEACH", label: "Pêssego" },
  { value: "DESTRUCTIVE", label: "Vermelho" },
] as const;

export const GANTT_PHASE_COLOR_LABELS: Record<GanttPhaseColorValue, string> = {
  PRIMARY: "Azul",
  SUCCESS: "Verde",
  PURPLE: "Roxo",
  WARNING: "Laranja",
  MAGENTA: "Magenta",
  AMBER: "Amarelo",
  PEACH: "Pêssego",
  DESTRUCTIVE: "Vermelho",
};

const phaseDateField = z
  .string()
  .refine((value) => parseTaskDate(value) !== null, "Informe uma data válida.");

export const saveGanttPhaseSchema = z
  .object({
    id: z.string().min(1).max(128).optional(),
    teamId: z.string().min(1).max(128),
    name: z
      .string()
      .trim()
      .min(2, "Informe o nome da fase com pelo menos 2 caracteres.")
      .max(80, "O nome da fase pode ter no máximo 80 caracteres."),
    startDate: phaseDateField,
    endDate: phaseDateField,
    color: z.enum(GANTT_PHASE_COLOR_VALUES).default("PRIMARY"),
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .strict()
  .refine((item) => item.startDate <= item.endDate, {
    message: "A data de término deve ser igual ou posterior à data de início.",
    path: ["endDate"],
  });

export const deleteGanttPhaseSchema = z
  .object({
    id: z.string().min(1).max(128),
    teamId: z.string().min(1).max(128),
  })
  .strict();

export type SaveGanttPhaseInput = z.infer<typeof saveGanttPhaseSchema>;
export type DeleteGanttPhaseInput = z.infer<typeof deleteGanttPhaseSchema>;

export function normalizePhaseName(name: string | null | undefined): string {
  if (!name) return "";
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
}

export function findMatchingPhaseByName<T extends { name: string }>(
  phases: readonly T[],
  phaseName: string | null | undefined,
): T | null {
  const target = normalizePhaseName(phaseName);
  if (!target) return null;
  return phases.find((phase) => normalizePhaseName(phase.name) === target) ?? null;
}

export interface PhaseGeometry {
  left: number;
  width: number;
}

export function computePhaseGeometry(params: {
  startDate: string;
  endDate: string;
  fromDay: number;
  dayWidth: number;
}): PhaseGeometry | null {
  if (!parseTaskDate(params.startDate) || !parseTaskDate(params.endDate)) {
    return null;
  }
  const startDay = taskDay(params.startDate);
  const endDay = Math.max(startDay, taskDay(params.endDate));
  const left = (startDay - params.fromDay) * params.dayWidth;
  const width = Math.max(params.dayWidth, (endDay - startDay + 1) * params.dayWidth);
  return { left, width };
}
