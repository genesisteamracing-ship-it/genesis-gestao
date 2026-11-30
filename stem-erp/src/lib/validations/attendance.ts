import { z } from "zod";
import type { AttendancePeriodFilter } from "@/types/attendance";

export const ATTENDANCE_PERIOD_VALUES = [
  "ALL",
  "LAST_7_DAYS",
  "LAST_30_DAYS",
  "CURRENT_MONTH",
] as const;

export const ATTENDANCE_REPORT_FORMAT_VALUES = ["PDF", "CSV"] as const;

export const ATTENDANCE_PERIOD_LABELS: Record<AttendancePeriodFilter, string> = {
  ALL: "Todo o histórico",
  LAST_7_DAYS: "Últimos 7 dias",
  LAST_30_DAYS: "Últimos 30 dias",
  CURRENT_MONTH: "Mês atual",
};

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida no formato YYYY-MM-DD.")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    if (!year || !month || !day) return false;
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() + 1 === month &&
      date.getUTCDate() === day
    );
  }, "Informe uma data de calendário válida.");

export const upsertJustifiedAbsenceSchema = z.object({
  userId: z.string().trim().min(1, "Selecione um integrante."),
  date: isoDateSchema,
  notes: z
    .string()
    .trim()
    .max(300, "A justificativa deve ter no máximo 300 caracteres.")
    .optional(),
});

export type UpsertJustifiedAbsenceInput = z.infer<
  typeof upsertJustifiedAbsenceSchema
>;

export const removeJustifiedAbsenceSchema = z.object({
  userId: z.string().trim().min(1, "Selecione um integrante."),
  date: isoDateSchema,
});

export type RemoveJustifiedAbsenceInput = z.infer<
  typeof removeJustifiedAbsenceSchema
>;

export const individualAttendanceReportSchema = z.object({
  memberId: z.string().min(1, "Selecione um integrante."),
  period: z.enum(ATTENDANCE_PERIOD_VALUES),
  format: z.enum(ATTENDANCE_REPORT_FORMAT_VALUES),
});

export type IndividualAttendanceReportInput = z.infer<
  typeof individualAttendanceReportSchema
>;
