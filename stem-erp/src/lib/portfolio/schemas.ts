import { z } from "zod";

export const MAX_PORTFOLIO_PDF_BYTES = 50 * 1024 * 1024; // 50 MB
export const PORTFOLIO_PAGE_SIZE = 10;
export const PDF_MIME_TYPE = "application/pdf" as const;
export const XLSX_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" as const;

export const contextDocumentMimeTypeSchema = z.enum(
  [PDF_MIME_TYPE, XLSX_MIME_TYPE],
  {
    message: "Apenas arquivos PDF (.pdf) ou Excel (.xlsx) são permitidos.",
  }
);

export const portfolioCategorySchema = z.enum([
  "PROJECT_MANAGEMENT",
  "ENTERPRISE",
  "ENGINEERING",
  "SOCIAL_PROJECT",
]);

export const contextDocTypeSchema = z.enum([
  "RUBRIC",
  "BENCHMARK",
  "REGULATION",
  "TEMPLATE",
]);

export const portfolioSourceTypeSchema = z.enum(["CANVA", "PDF_UPLOAD"]);

export const portfolioThreadStatusSchema = z.enum(["ACTIVE", "ARCHIVED"]);

export const canvaEditOperationTypeSchema = z.enum([
  "REPLACE_TEXT",
  "FORMAT_TEXT",
  "DELETE_ELEMENT",
  "REPLACE_IMAGE",
]);

export const seasonStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}\/\d{4}$/, "Informe a temporada no formato AAAA/AAAA (ex.: 2026/2027).");

export const contextUploadUrlRequestSchema = z.object({
  fileName: z.string().trim().min(1, "Nome do arquivo obrigatório.").max(200),
  mimeType: contextDocumentMimeTypeSchema,
  fileSizeBytes: z
    .number()
    .int()
    .min(1, "O arquivo não pode estar vazio.")
    .max(MAX_PORTFOLIO_PDF_BYTES, "O arquivo excede o limite máximo de 50 MB."),
  category: portfolioCategorySchema,
  isGlobal: z.boolean().optional().default(false),
});

export const createContextDocumentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "O título deve ter pelo menos 3 caracteres.")
    .max(140, "O título deve ter no máximo 140 caracteres."),
  category: portfolioCategorySchema,
  docType: contextDocTypeSchema,
  season: seasonStringSchema,
  storagePath: z.string().trim().min(5).max(300),
  mimeType: contextDocumentMimeTypeSchema,
  fileSizeBytes: z.number().int().min(1).max(MAX_PORTFOLIO_PDF_BYTES),
  sha256Hash: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F]{64}$/, "Hash SHA-256 inválido."),
  isGlobal: z.boolean().optional().default(false),
});

export const updateContextDocumentSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  season: seasonStringSchema.optional(),
  isActive: z.boolean().optional(),
});

export const threadPdfUploadUrlRequestSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.literal("application/pdf", {
    message: "Apenas arquivos PDF (application/pdf) são permitidos.",
  }),
  fileSizeBytes: z
    .number()
    .int()
    .min(1, "O arquivo não pode estar vazio.")
    .max(MAX_PORTFOLIO_PDF_BYTES, "O arquivo excede o limite máximo de 50 MB."),
  category: portfolioCategorySchema,
});

export const createPortfolioThreadSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Informe um título com pelo menos 3 caracteres.")
      .max(140, "O título deve ter no máximo 140 caracteres."),
    category: portfolioCategorySchema,
    season: seasonStringSchema,
    sourceType: portfolioSourceTypeSchema,
    canvaDesignId: z.string().trim().min(1).max(120).optional().nullable(),
    canvaDesignTitle: z.string().trim().min(1).max(200).optional().nullable(),
    canvaDesignUrl: z.string().url().optional().nullable(),
    fallbackPdfStoragePath: z.string().trim().min(5).max(300).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.sourceType === "CANVA" && !data.canvaDesignId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["canvaDesignId"],
        message: "Selecione um design do Canva para iniciar a análise.",
      });
    }
  });

export const updatePortfolioThreadSchema = z.object({
  status: portfolioThreadStatusSchema.optional(),
  title: z.string().trim().min(3).max(140).optional(),
  fallbackPdfStoragePath: z.string().trim().min(5).max(300).optional(),
});

export const sendPortfolioMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Digite sua mensagem.")
    .max(30000, "Mensagem excede o limite permitido."),
  referencedPages: z.array(z.number().int().min(1).max(200)).max(25).optional().default([]),
  mode: z.enum(["CHAT", "DEEP_REVIEW"]).optional().default("CHAT"),
});

export const proposeCanvaEditToolSchema = z.object({
  pageIndex: z.number().int().min(1).max(200),
  elementId: z.string().trim().min(1).max(160),
  operationType: canvaEditOperationTypeSchema.default("REPLACE_TEXT"),
  originalText: z.string().min(1).max(8000),
  proposedText: z.string().min(1).max(8000),
  payload: z.record(z.string(), z.unknown()).optional().nullable(),
  reason: z.string().trim().min(3).max(2000),
});

export const applyCanvaProposalSchema = z.object({
  editedProposedText: z.string().trim().min(1).max(8000).optional(),
});

export const scorecardCriterionSchema = z.object({
  code: z.string().trim().min(1).max(40),
  title: z.string().trim().min(2).max(180),
  score: z.number().min(0),
  maxScore: z.number().positive(),
  evidencePages: z.array(z.number().int().min(1)).default([]),
  strengths: z.array(z.string().trim().min(1)).default([]),
  gaps: z.array(z.string().trim().min(1)).default([]),
});

export const scorecardPriorityActionSchema = z.object({
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
  page: z.number().int().min(1).optional(),
  action: z.string().trim().min(3).max(600),
  expectedGain: z.string().trim().min(1).max(200),
});

export const structuredScorecardSchema = z.object({
  totalScore: z.number().min(0),
  maxScore: z.number().positive(),
  criteriaBreakdown: z.array(scorecardCriterionSchema).min(1),
  priorityActions: z.array(scorecardPriorityActionSchema).default([]),
});

export type CreateContextDocumentInput = z.infer<typeof createContextDocumentSchema>;
export type CreatePortfolioThreadInput = z.infer<typeof createPortfolioThreadSchema>;
export type SendPortfolioMessageInput = z.infer<typeof sendPortfolioMessageSchema>;
export type ProposeCanvaEditToolInput = z.infer<typeof proposeCanvaEditToolSchema>;
export type StructuredScorecardOutput = z.infer<typeof structuredScorecardSchema>;
