import { z } from "zod";

export const developmentLevelValues = [
  "INTRODUCTION",
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
] as const;

export const developmentLevelSchema = z.enum(developmentLevelValues, {
  required_error: "Selecione o nível de desenvolvimento",
});

export const initialTaskItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "O título da tarefa deve ter no mínimo 2 caracteres")
    .max(160, "O título da tarefa deve ter no máximo 160 caracteres"),
  description: z
    .string()
    .trim()
    .max(500, "A descrição deve ter no máximo 500 caracteres")
    .optional()
    .or(z.literal("")),
});

export const createDevelopmentGoalSchema = z.object({
  memberId: z.string().min(1, "Selecione o membro"),
  level: developmentLevelSchema,
  title: z
    .string()
    .trim()
    .min(3, "O título da meta deve ter no mínimo 3 caracteres")
    .max(140, "O título da meta deve ter no máximo 140 caracteres"),
  description: z
    .string()
    .trim()
    .max(600, "A descrição deve ter no máximo 600 caracteres")
    .optional()
    .or(z.literal("")),
  dueDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
    .optional()
    .or(z.literal("")),
  initialTasks: z.array(initialTaskItemSchema).max(30).optional(),
});

export const updateDevelopmentGoalSchema = z.object({
  goalId: z.string().min(1, "ID da meta é obrigatório"),
  level: developmentLevelSchema,
  title: z
    .string()
    .trim()
    .min(3, "O título da meta deve ter no mínimo 3 caracteres")
    .max(140, "O título da meta deve ter no máximo 140 caracteres"),
  description: z
    .string()
    .trim()
    .max(600, "A descrição deve ter no máximo 600 caracteres")
    .optional()
    .or(z.literal("")),
  dueDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
    .optional()
    .or(z.literal("")),
});

export const deleteDevelopmentGoalSchema = z.object({
  goalId: z.string().min(1, "ID da meta é obrigatório"),
});

export const createDevelopmentTaskSchema = z.object({
  goalId: z.string().min(1, "ID da meta é obrigatório"),
  title: z
    .string()
    .trim()
    .min(2, "O título da tarefa deve ter no mínimo 2 caracteres")
    .max(160, "O título da tarefa deve ter no máximo 160 caracteres"),
  description: z
    .string()
    .trim()
    .max(500, "A descrição deve ter no máximo 500 caracteres")
    .optional()
    .or(z.literal("")),
});

export const updateDevelopmentTaskSchema = z.object({
  taskId: z.string().min(1, "ID da tarefa é obrigatório"),
  title: z
    .string()
    .trim()
    .min(2, "O título da tarefa deve ter no mínimo 2 caracteres")
    .max(160, "O título da tarefa deve ter no máximo 160 caracteres"),
  description: z
    .string()
    .trim()
    .max(500, "A descrição deve ter no máximo 500 caracteres")
    .optional()
    .or(z.literal("")),
});

export const toggleDevelopmentTaskSchema = z.object({
  taskId: z.string().min(1, "ID da tarefa é obrigatório"),
  isCompleted: z.boolean(),
});

export const deleteDevelopmentTaskSchema = z.object({
  taskId: z.string().min(1, "ID da tarefa é obrigatório"),
});

export type CreateDevelopmentGoalInput = z.infer<
  typeof createDevelopmentGoalSchema
>;
export type UpdateDevelopmentGoalInput = z.infer<
  typeof updateDevelopmentGoalSchema
>;
export type DeleteDevelopmentGoalInput = z.infer<
  typeof deleteDevelopmentGoalSchema
>;
export type CreateDevelopmentTaskInput = z.infer<
  typeof createDevelopmentTaskSchema
>;
export type UpdateDevelopmentTaskInput = z.infer<
  typeof updateDevelopmentTaskSchema
>;
export type ToggleDevelopmentTaskInput = z.infer<
  typeof toggleDevelopmentTaskSchema
>;
export type DeleteDevelopmentTaskInput = z.infer<
  typeof deleteDevelopmentTaskSchema
>;
