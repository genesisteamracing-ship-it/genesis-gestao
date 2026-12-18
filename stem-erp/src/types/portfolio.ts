export type PortfolioCategory =
  | "PROJECT_MANAGEMENT"
  | "ENTERPRISE"
  | "ENGINEERING"
  | "SOCIAL_PROJECT";

export type ContextDocType =
  | "RUBRIC"
  | "BENCHMARK"
  | "REGULATION"
  | "TEMPLATE";

export type PortfolioSourceType = "CANVA" | "PDF_UPLOAD";

export type PortfolioThreadStatus = "ACTIVE" | "ARCHIVED";

export type PortfolioMessageRole = "USER" | "ASSISTANT" | "SYSTEM";

export type CanvaEditOperationType =
  | "REPLACE_TEXT"
  | "FORMAT_TEXT"
  | "DELETE_ELEMENT"
  | "REPLACE_IMAGE";

export type EditProposalStatus = "PENDING" | "APPLIED" | "REJECTED" | "FAILED";

export interface PortfolioTokenUsageDTO {
  promptTokens: number;
  outputTokens: number;
  cachedTokens: number;
  totalTokens: number;
}

export interface CanvaConnectionStatusDTO {
  connected: boolean;
  canvaAccountLabel: string | null;
  expiresAt: string | null;
  connectedBy: string | null;
}

export interface CanvaDesignSummaryDTO {
  id: string;
  title: string;
  url: string;
  thumbnailUrl: string | null;
  pageCount: number;
}

export interface CanvaSnapshotElementDTO {
  elementId: string;
  text: string;
  kind?: string;
}

export interface CanvaSnapshotPageDTO {
  pageIndex: number;
  thumbnailUrl: string | null;
  textSummary: string;
  elements: CanvaSnapshotElementDTO[];
}

export interface CanvaSnapshotDTO {
  designId: string;
  title: string;
  pageCount: number;
  syncedAt: string;
  pages: CanvaSnapshotPageDTO[];
}

export interface PortfolioContextDocumentDTO {
  id: string;
  teamId: string | null;
  isGlobal: boolean;
  category: PortfolioCategory;
  docType: ContextDocType;
  title: string;
  season: string;
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
  sha256Hash: string;
  isActive: boolean;
  geminiSynced: boolean;
  geminiExpiresAt: string | null;
  uploadedByName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioContextStatusDTO {
  hasActiveRubric: boolean;
  activeDocsCount: number;
  missingDocTypes: ContextDocType[];
}

export interface PortfolioThreadSummaryDTO {
  id: string;
  teamId: string;
  season: string;
  title: string;
  category: PortfolioCategory;
  sourceType: PortfolioSourceType;
  status: PortfolioThreadStatus;
  canvaDesignId: string | null;
  canvaDesignTitle: string | null;
  canvaDesignUrl: string | null;
  lastCanvaSyncedAt: string | null;
  fallbackPdfVersion: number;
  messagesCount: number;
  evaluationsCount: number;
  latestScore: { totalScore: number; maxScore: number } | null;
  createdByName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CanvaEditProposalDTO {
  id: string;
  threadId: string;
  messageId: string;
  canvaDesignId: string;
  pageIndex: number;
  elementId: string;
  operationType: CanvaEditOperationType;
  originalText: string;
  proposedText: string;
  payload: Record<string, unknown> | null;
  reason: string;
  status: EditProposalStatus;
  appliedByName: string | null;
  appliedAt: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface PortfolioMessageDTO {
  id: string;
  threadId: string;
  role: PortfolioMessageRole;
  content: string;
  referencedPages: number[];
  authorUserId: string | null;
  authorName: string | null;
  modelUsed: string | null;
  tokenUsage: PortfolioTokenUsageDTO | null;
  latencyMs: number | null;
  editProposals: CanvaEditProposalDTO[];
  createdAt: string;
}

export interface ScorecardCriterionDTO {
  code: string;
  title: string;
  score: number;
  maxScore: number;
  evidencePages: number[];
  strengths: string[];
  gaps: string[];
}

export interface ScorecardPriorityActionDTO {
  priority: "HIGH" | "MEDIUM" | "LOW";
  page?: number;
  action: string;
  expectedGain: string;
}

export interface PortfolioEvaluationDTO {
  id: string;
  threadId: string;
  messageId: string | null;
  category: PortfolioCategory;
  portfolioVersionLabel: string;
  totalScore: number;
  maxScore: number;
  criteriaBreakdown: ScorecardCriterionDTO[];
  priorityActions: ScorecardPriorityActionDTO[];
  createdByName: string | null;
  createdAt: string;
}

export interface PortfolioThreadDetailDTO extends PortfolioThreadSummaryDTO {
  canvaSnapshot: CanvaSnapshotDTO | null;
  contextStatus: PortfolioContextStatusDTO;
  messages: PortfolioMessageDTO[];
  evaluations: PortfolioEvaluationDTO[];
}

export interface PaginatedResultDTO<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type PortfolioChatSseEvent =
  | {
      type: "status";
      stage: "SYNCING_CONTEXT" | "READING_CANVA" | "GENERATING";
      label: string;
    }
  | { type: "delta"; text: string }
  | { type: "proposal"; proposal: CanvaEditProposalDTO }
  | { type: "done"; message: PortfolioMessageDTO }
  | { type: "error"; code: string; message: string };
