import { z } from "zod";
import type {
  EvaluationCriterionItem,
  SaveProjectCharterInput,
} from "@/types/project-charter";

export const CHARTER_FIELD_LIMITS = {
  LONG_TEXT: 10000,
  RESPONSIBILITY: 1000,
  BULLET_ITEM: 600,
  ACCEPTANCE_CRITERIA: 500,
  TESTING_AND_EVALUATION: 1500,
  DELIVERY_DATE: 300,
  RESPONSIBLE_DEPARTMENT: 300,
  REVIEW_APPROVAL: 300,
} as const;

export const evaluationCriterionSchema = z.object({
  id: z.string().trim().min(1, "Identificador da linha é obrigatório.").max(120),
  acceptanceCriteria: z
    .string()
    .transform((v) => v.trim())
    .refine(
      (v) => v.length <= CHARTER_FIELD_LIMITS.ACCEPTANCE_CRITERIA,
      `Critério de aceitação deve ter no máximo ${CHARTER_FIELD_LIMITS.ACCEPTANCE_CRITERIA} caracteres.`
    ),
  testingAndEvaluation: z
    .string()
    .transform((v) => v.trim())
    .refine(
      (v) => v.length <= CHARTER_FIELD_LIMITS.TESTING_AND_EVALUATION,
      `Testes e avaliação deve ter no máximo ${CHARTER_FIELD_LIMITS.TESTING_AND_EVALUATION} caracteres.`
    ),
  deliveryDate: z
    .string()
    .transform((v) => v.trim())
    .refine(
      (v) => v.length <= CHARTER_FIELD_LIMITS.DELIVERY_DATE,
      `Prazo de entrega deve ter no máximo ${CHARTER_FIELD_LIMITS.DELIVERY_DATE} caracteres.`
    ),
  responsibleDepartment: z
    .string()
    .transform((v) => v.trim())
    .refine(
      (v) => v.length <= CHARTER_FIELD_LIMITS.RESPONSIBLE_DEPARTMENT,
      `Departamento responsável deve ter no máximo ${CHARTER_FIELD_LIMITS.RESPONSIBLE_DEPARTMENT} caracteres.`
    ),
  reviewApprovalAndAcceptance: z
    .string()
    .transform((v) => v.trim())
    .refine(
      (v) => v.length <= CHARTER_FIELD_LIMITS.REVIEW_APPROVAL,
      `Revisão, aprovação e aceitação deve ter no máximo ${CHARTER_FIELD_LIMITS.REVIEW_APPROVAL} caracteres.`
    ),
});

const bulletItemSchema = z
  .string()
  .transform((v) => v.trim())
  .refine(
    (v) => v.length <= CHARTER_FIELD_LIMITS.BULLET_ITEM,
    `Cada item da lista deve ter no máximo ${CHARTER_FIELD_LIMITS.BULLET_ITEM} caracteres.`
  );

const longTextSchema = z
  .string()
  .transform((v) => v.trim())
  .refine(
    (v) => v.length <= CHARTER_FIELD_LIMITS.LONG_TEXT,
    `O texto deve ter no máximo ${CHARTER_FIELD_LIMITS.LONG_TEXT} caracteres.`
  );

const responsibilityValueSchema = z
  .string()
  .transform((v) => v.trim())
  .refine(
    (v) => v.length <= CHARTER_FIELD_LIMITS.RESPONSIBILITY,
    `A responsabilidade do membro deve ter no máximo ${CHARTER_FIELD_LIMITS.RESPONSIBILITY} caracteres.`
  );

export function isNonEmptyCriterion(item: EvaluationCriterionItem): boolean {
  return Boolean(
    item.acceptanceCriteria.trim() ||
      item.testingAndEvaluation.trim() ||
      item.deliveryDate.trim() ||
      item.responsibleDepartment.trim() ||
      item.reviewApprovalAndAcceptance.trim()
  );
}

export function sanitizeBulletList(items: readonly string[]): string[] {
  return items.map((item) => item.trim()).filter((item) => item.length > 0);
}

export function sanitizeEvaluationCriteria(
  items: readonly EvaluationCriterionItem[]
): EvaluationCriterionItem[] {
  return items
    .map((item) => ({
      id: item.id.trim(),
      acceptanceCriteria: item.acceptanceCriteria.trim(),
      testingAndEvaluation: item.testingAndEvaluation.trim(),
      deliveryDate: item.deliveryDate.trim(),
      responsibleDepartment: item.responsibleDepartment.trim(),
      reviewApprovalAndAcceptance: item.reviewApprovalAndAcceptance.trim(),
    }))
    .filter(isNonEmptyCriterion);
}

export function sanitizeMemberResponsibilities(
  record: Record<string, string>
): Record<string, string> {
  const sanitized: Record<string, string> = {};
  for (const [key, value] of Object.entries(record)) {
    const cleanKey = key.trim();
    const cleanValue = value.trim();
    if (cleanKey.length > 0 && cleanValue.length > 0) {
      sanitized[cleanKey] = cleanValue;
    }
  }
  return sanitized;
}

export const saveProjectCharterSchema = z
  .object({
    memberResponsibilities: z.record(z.string(), responsibilityValueSchema),
    projectDescription: longTextSchema,
    projectJustification: longTextSchema,
    keyMilestones: longTextSchema,
    evaluationCriteria: z.array(evaluationCriterionSchema),
    assumptions: z.array(bulletItemSchema),
    constraints: z.array(bulletItemSchema),
    resources: z.array(bulletItemSchema),
  })
  .transform(
    (data): SaveProjectCharterInput => ({
      memberResponsibilities: sanitizeMemberResponsibilities(
        data.memberResponsibilities
      ),
      projectDescription: data.projectDescription,
      projectJustification: data.projectJustification,
      keyMilestones: data.keyMilestones,
      evaluationCriteria: sanitizeEvaluationCriteria(data.evaluationCriteria),
      assumptions: sanitizeBulletList(data.assumptions),
      constraints: sanitizeBulletList(data.constraints),
      resources: sanitizeBulletList(data.resources),
    })
  );

export function parseStoredMemberResponsibilities(
  raw: unknown
): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === "string" && v.trim().length > 0) {
      result[k] = v.trim();
    }
  }
  return result;
}

export function parseStoredBulletList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return sanitizeBulletList(
    raw.filter((item): item is string => typeof item === "string")
  );
}

export function parseStoredEvaluationCriteria(
  raw: unknown
): EvaluationCriterionItem[] {
  if (!Array.isArray(raw)) return [];
  const parsed: EvaluationCriterionItem[] = [];
  raw.forEach((entry, index) => {
    if (!entry || typeof entry !== "object") return;
    const obj = entry as Record<string, unknown>;
    const candidate: EvaluationCriterionItem = {
      id:
        typeof obj.id === "string" && obj.id.trim().length > 0
          ? obj.id.trim()
          : `criterion-${index + 1}`,
      acceptanceCriteria:
        typeof obj.acceptanceCriteria === "string" ? obj.acceptanceCriteria : "",
      testingAndEvaluation:
        typeof obj.testingAndEvaluation === "string"
          ? obj.testingAndEvaluation
          : "",
      deliveryDate:
        typeof obj.deliveryDate === "string" ? obj.deliveryDate : "",
      responsibleDepartment:
        typeof obj.responsibleDepartment === "string"
          ? obj.responsibleDepartment
          : "",
      reviewApprovalAndAcceptance:
        typeof obj.reviewApprovalAndAcceptance === "string"
          ? obj.reviewApprovalAndAcceptance
          : "",
    };
    if (isNonEmptyCriterion(candidate)) {
      parsed.push({
        ...candidate,
        acceptanceCriteria: candidate.acceptanceCriteria.trim(),
        testingAndEvaluation: candidate.testingAndEvaluation.trim(),
        deliveryDate: candidate.deliveryDate.trim(),
        responsibleDepartment: candidate.responsibleDepartment.trim(),
        reviewApprovalAndAcceptance:
          candidate.reviewApprovalAndAcceptance.trim(),
      });
    }
  });
  return parsed;
}
