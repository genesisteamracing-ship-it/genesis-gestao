import { z } from "zod";
import { isValidIsoCalendarDate } from "@/lib/post-schedule-utils";

export const postChannelValues = [
  "INSTAGRAM",
  "TIKTOK",
  "LINKEDIN",
  "YOUTUBE",
  "X_TWITTER",
  "OTHER",
] as const;

export const postFormatValues = [
  "CAROUSEL_FEED",
  "REELS_SHORT",
  "STORIES",
  "LONG_VIDEO",
  "TEXT_ARTICLE",
] as const;

export const postStatusValues = [
  "IDEA",
  "IN_PRODUCTION",
  "IN_REVIEW",
  "SCHEDULED",
  "PUBLISHED",
] as const;

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const optionalReferenceUrlSchema = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Informe uma URL válida (http:// ou https://)" }
  );

const optionalTimeSchema = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .refine((value) => !value || timeRegex.test(value), {
    message: "Informe um horário válido no formato HH:mm",
  });

const scheduledPostBaseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "O título deve ter no mínimo 2 caracteres")
    .max(140, "O título deve ter no máximo 140 caracteres"),
  scheduledDate: z
    .string()
    .trim()
    .min(1, "Informe a data prevista de publicação")
    .refine(isValidIsoCalendarDate, "Informe uma data válida"),
  scheduledTime: optionalTimeSchema,
  channel: z.enum(postChannelValues, {
    required_error: "Selecione o canal de publicação",
  }),
  format: z.enum(postFormatValues, {
    required_error: "Selecione o formato do conteúdo",
  }),
  status: z.enum(postStatusValues, {
    required_error: "Selecione o status do post",
  }),
  assigneeId: z.string().trim().optional().or(z.literal("")),
  description: z
    .string()
    .trim()
    .max(4000, "A descrição deve ter no máximo 4000 caracteres")
    .optional()
    .or(z.literal("")),
  referenceUrl: optionalReferenceUrlSchema,
});

export const createScheduledPostSchema = scheduledPostBaseSchema;

export const updateScheduledPostSchema = scheduledPostBaseSchema.extend({
  id: z.string().min(1, "ID do post é obrigatório"),
});

export const deleteScheduledPostSchema = z.object({
  id: z.string().min(1, "ID do post é obrigatório"),
});

const customHolidayBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "O nome da data deve ter no mínimo 2 caracteres")
    .max(100, "O nome da data deve ter no máximo 100 caracteres"),
  date: z
    .string()
    .trim()
    .min(1, "Informe a data")
    .refine(isValidIsoCalendarDate, "Informe uma data válida"),
  isRecurring: z.boolean(),
  notes: z
    .string()
    .trim()
    .max(500, "As observações devem ter no máximo 500 caracteres")
    .optional()
    .or(z.literal("")),
});

export const createCustomHolidaySchema = customHolidayBaseSchema;

export const updateCustomHolidaySchema = customHolidayBaseSchema.extend({
  id: z.string().min(1, "ID da data comemorativa é obrigatório"),
});

export const deleteCustomHolidaySchema = z.object({
  id: z.string().min(1, "ID da data comemorativa é obrigatório"),
});

export type CreateScheduledPostInput = z.infer<typeof createScheduledPostSchema>;
export type UpdateScheduledPostInput = z.infer<typeof updateScheduledPostSchema>;
export type DeleteScheduledPostInput = z.infer<typeof deleteScheduledPostSchema>;
export type CreateCustomHolidayInput = z.infer<typeof createCustomHolidaySchema>;
export type UpdateCustomHolidayInput = z.infer<typeof updateCustomHolidaySchema>;
export type DeleteCustomHolidayInput = z.infer<typeof deleteCustomHolidaySchema>;
