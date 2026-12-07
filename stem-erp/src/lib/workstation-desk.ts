import type { DeliveryGroup, UserRole } from "@prisma/client";
import { z } from "zod";
import type {
  DeskEvolutionProgressDTO,
  SectorMilestoneProgressItemDTO,
  WorkstationDeskLevel,
  WorkstationDeskTierInfo,
} from "@/types/office";

export const WORKSTATION_DESK_TIERS: readonly WorkstationDeskTierInfo[] = [
  {
    level: 1,
    title: "Calouro",
    requiredMilestones: 0,
    summary: "Mesa simples com notebook compacto e cadeira básica",
  },
  {
    level: 2,
    title: "Colaborador",
    requiredMilestones: 1,
    summary: "Monitor widescreen, caderno e caneca da equipe",
  },
  {
    level: 3,
    title: "Titular",
    requiredMilestones: 2,
    summary: "Dual-monitor e mini carrinho da equipe na bancada",
  },
  {
    level: 4,
    title: "Especialista",
    requiredMilestones: 3,
    summary: "Dual-monitor, cadeira na cor do setor, plantinha e luminária",
  },
  {
    level: 5,
    title: "Referência",
    requiredMilestones: 4,
    summary: "Mesa executiva escura com friso do setor e mini troféu prateado",
  },
  {
    level: 6,
    title: "Lenda da Temporada",
    requiredMilestones: 5,
    summary: "Bancada Pit-Wall escura/dourada, triplo monitor e troféu dourado",
  },
  {
    level: 7,
    title: "Mestre Gênesis",
    requiredMilestones: 6,
    summary: "Bancada Pit-Wall completa com emblema Gênesis e troféu iluminado",
  },
] as const;

export const DELIVERY_GROUP_VALUES = [
  "ENGINEERING_CAD",
  "MANUFACTURING_CNC",
  "PIT_DISPLAY",
  "MARKETING_SPONSOR",
  "PROJECT_MANAGEMENT",
  "SOCIAL_PROJECT",
] as const;

export const createRecurringMilestoneSchema = z.object({
  deliveryGroup: z.enum(DELIVERY_GROUP_VALUES).nullable(),
  phaseName: z
    .string()
    .trim()
    .min(2, "Informe uma fase com pelo menos 2 caracteres.")
    .max(80, "O nome da fase pode ter no máximo 80 caracteres.")
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  title: z
    .string()
    .trim()
    .min(3, "Informe um título com pelo menos 3 caracteres.")
    .max(120, "O título pode ter no máximo 120 caracteres."),
  description: z
    .string()
    .trim()
    .max(500, "A descrição pode ter no máximo 500 caracteres.")
    .optional()
    .nullable(),
  defaultCriteria: z
    .array(z.string().trim().min(2).max(120))
    .max(10, "Informe no máximo 10 critérios padrão.")
    .default([]),
  isActive: z.boolean().default(true),
});

export const updateRecurringMilestoneSchema =
  createRecurringMilestoneSchema.extend({
    id: z.string().min(1, "Identificador do marco obrigatório."),
  });

export type CreateRecurringMilestoneInput = z.infer<
  typeof createRecurringMilestoneSchema
>;
export type UpdateRecurringMilestoneInput = z.infer<
  typeof updateRecurringMilestoneSchema
>;

export function getWorkstationDeskTier(
  level: number
): WorkstationDeskTierInfo {
  const clamped = Math.max(1, Math.min(7, Math.trunc(level)));
  return (
    WORKSTATION_DESK_TIERS.find((tier) => tier.level === clamped) ??
    WORKSTATION_DESK_TIERS[0]
  );
}

export function clampDeskLevel(level: number): WorkstationDeskLevel {
  return Math.max(1, Math.min(7, Math.trunc(level))) as WorkstationDeskLevel;
}

export interface GanttMilestoneCompletionInput {
  criteriaCount: number;
  taskCount: number;
  doneChecksCount: number;
  totalChecksCount: number;
}

/**
 * Um marco recorrente no Gantt é considerado concluído quando possui ao menos
 * 1 critério e 1 tarefa vinculada e todos os pares critério×tarefa estão DONE.
 */
export function isGanttMilestoneCompleted(
  input: GanttMilestoneCompletionInput
): boolean {
  if (input.criteriaCount <= 0 || input.taskCount <= 0) {
    return false;
  }
  const expectedChecks = input.criteriaCount * input.taskCount;
  return input.doneChecksCount >= expectedChecks && input.totalChecksCount >= expectedChecks;
}

export function computeUnlockedDeskLevel(params: {
  role: UserRole;
  deliveryGroup: DeliveryGroup | null;
  completedMilestonesForSector: number;
}): WorkstationDeskLevel {
  if (params.role === "SUPER_ADMIN") {
    return 7;
  }
  if (!params.deliveryGroup) {
    return 1;
  }
  const completed = Math.max(0, Math.trunc(params.completedMilestonesForSector));
  return clampDeskLevel(1 + completed);
}

export function resolveEffectiveDeskLevel(
  unlockedLevel: WorkstationDeskLevel,
  preferredLevel: number | null | undefined
): WorkstationDeskLevel {
  if (
    typeof preferredLevel === "number" &&
    Number.isInteger(preferredLevel) &&
    preferredLevel >= 1 &&
    preferredLevel <= unlockedLevel
  ) {
    return preferredLevel as WorkstationDeskLevel;
  }
  return unlockedLevel;
}

export function buildDeskEvolutionProgress(params: {
  role: UserRole;
  deliveryGroup: DeliveryGroup | null;
  preferredLevel: number | null | undefined;
  sectorMilestones: SectorMilestoneProgressItemDTO[];
}): DeskEvolutionProgressDTO {
  const isSuperAdminOverride = params.role === "SUPER_ADMIN";
  const completedMilestonesCount = params.sectorMilestones.filter(
    (item) => item.isCompleted
  ).length;

  const unlockedLevel = computeUnlockedDeskLevel({
    role: params.role,
    deliveryGroup: params.deliveryGroup,
    completedMilestonesForSector: completedMilestonesCount,
  });

  const normalizedPreferred: WorkstationDeskLevel | null =
    typeof params.preferredLevel === "number" &&
    Number.isInteger(params.preferredLevel) &&
    params.preferredLevel >= 1 &&
    params.preferredLevel <= 7
      ? (params.preferredLevel as WorkstationDeskLevel)
      : null;

  const effectiveLevel = resolveEffectiveDeskLevel(
    unlockedLevel,
    normalizedPreferred
  );
  const tier = getWorkstationDeskTier(effectiveLevel);

  return {
    unlockedLevel,
    effectiveLevel,
    preferredLevel: normalizedPreferred,
    currentTitle: tier.title,
    completedMilestonesCount,
    totalConfiguredMilestones: params.sectorMilestones.length,
    isSuperAdminOverride,
    sectorMilestones: params.sectorMilestones,
  };
}

export function parseDefaultCriteriaJson(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length >= 2);
}
