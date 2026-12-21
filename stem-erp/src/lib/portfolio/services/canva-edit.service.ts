import { prisma } from "@/lib/prisma";
import {
  executeCanvaDesignEdit,
  readCanvaDesignSnapshot,
} from "./canva-mcp.service";
import type { CanvaEditProposalDTO } from "@/types/portfolio";

export class ProposalConflictError extends Error {
  readonly statusCode = 409;
  readonly code: "PROPOSAL_ALREADY_PROCESSED" | "CANVA_TEXT_CONFLICT";

  constructor(
    code: "PROPOSAL_ALREADY_PROCESSED" | "CANVA_TEXT_CONFLICT",
    message: string
  ) {
    super(message);
    this.code = code;
    this.name = "ProposalConflictError";
  }
}

export interface CanvaEditDependencies {
  readDesign: typeof readCanvaDesignSnapshot;
  editDesign: typeof executeCanvaDesignEdit;
}

const defaultDeps: CanvaEditDependencies = {
  readDesign: readCanvaDesignSnapshot,
  editDesign: executeCanvaDesignEdit,
};

export function normalizeTextForConflictCheck(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export async function applyCanvaEditProposal(params: {
  proposalId: string;
  teamId: string;
  actorUserId: string;
  editedProposedText?: string;
  deps?: Partial<CanvaEditDependencies>;
}): Promise<{
  proposal: CanvaEditProposalDTO;
  updatedThumbnailUrl: string | null;
}> {
  const deps: CanvaEditDependencies = { ...defaultDeps, ...params.deps };

  const existing = await prisma.canvaEditProposal.findFirst({
    where: { id: params.proposalId, teamId: params.teamId },
  });

  if (!existing) {
    throw new Error("Proposta de edição não encontrada para esta equipe.");
  }

  if (existing.status !== "PENDING") {
    throw new ProposalConflictError(
      "PROPOSAL_ALREADY_PROCESSED",
      `Esta proposta já foi processada anteriormente (status: ${existing.status}).`
    );
  }

  const finalProposedText =
    params.editedProposedText?.trim() || existing.proposedText;

  // 1. Reabrir transação e validar se o texto original no Canva ainda confere
  const { snapshot, transactionId } = await deps.readDesign({
    teamId: params.teamId,
    designId: existing.canvaDesignId,
    openTransaction: true,
    pages: [existing.pageIndex],
  });

  const targetPage = snapshot.pages.find(
    (p) => p.pageIndex === existing.pageIndex
  );
  const targetElement = targetPage?.elements.find(
    (e) => e.elementId === existing.elementId
  );

  if (
    !targetElement ||
    normalizeTextForConflictCheck(targetElement.text) !==
      normalizeTextForConflictCheck(existing.originalText)
  ) {
    const conflictMsg =
      "O texto original no Canva foi alterado manualmente desde que esta sugestão foi criada. Sincronize o design antes de solicitar nova edição.";

    await prisma.canvaEditProposal.updateMany({
      where: { id: existing.id, teamId: params.teamId, status: "PENDING" },
      data: {
        status: "FAILED",
        errorMessage: conflictMsg,
      },
    });

    throw new ProposalConflictError("CANVA_TEXT_CONFLICT", conflictMsg);
  }

  // 2. Trava otimista: garante atomicamente que apenas 1 clique concorrente avança
  const claimed = await prisma.canvaEditProposal.updateMany({
    where: {
      id: existing.id,
      teamId: params.teamId,
      status: "PENDING",
    },
    data: {
      proposedText: finalProposedText,
      status: "APPLIED",
      appliedByUserId: params.actorUserId,
      appliedAt: new Date(),
      errorMessage: null,
    },
  });

  if (claimed.count === 0) {
    throw new ProposalConflictError(
      "PROPOSAL_ALREADY_PROCESSED",
      "Outro integrante já aplicou ou descartou esta proposta simultaneamente."
    );
  }

  try {
    const { updatedThumbnailUrl } = await deps.editDesign({
      teamId: params.teamId,
      designId: existing.canvaDesignId,
      transactionId: transactionId ?? `tx_${existing.id}`,
      elementId: existing.elementId,
      operationType: existing.operationType,
      proposedText: finalProposedText,
      payload: (existing.payload as Record<string, unknown> | null) ?? null,
    });

    const updated = await prisma.canvaEditProposal.findUniqueOrThrow({
      where: { id: existing.id },
      include: { appliedBy: { select: { name: true } } },
    });

    return {
      proposal: {
        id: updated.id,
        threadId: updated.threadId,
        messageId: updated.messageId,
        canvaDesignId: updated.canvaDesignId,
        pageIndex: updated.pageIndex,
        elementId: updated.elementId,
        operationType: updated.operationType,
        originalText: updated.originalText,
        proposedText: updated.proposedText,
        payload: (updated.payload as Record<string, unknown> | null) ?? null,
        reason: updated.reason,
        status: updated.status,
        appliedByName: updated.appliedBy?.name ?? null,
        appliedAt: updated.appliedAt?.toISOString() ?? null,
        errorMessage: updated.errorMessage,
        createdAt: updated.createdAt.toISOString(),
      },
      updatedThumbnailUrl,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao aplicar edição no Canva.";
    await prisma.canvaEditProposal.update({
      where: { id: existing.id },
      data: {
        status: "FAILED",
        errorMessage: message,
      },
    });
    throw err;
  }
}

export async function rejectCanvaEditProposal(params: {
  proposalId: string;
  teamId: string;
}): Promise<CanvaEditProposalDTO> {
  const updated = await prisma.canvaEditProposal.updateMany({
    where: {
      id: params.proposalId,
      teamId: params.teamId,
      status: "PENDING",
    },
    data: {
      status: "REJECTED",
    },
  });

  if (updated.count === 0) {
    throw new ProposalConflictError(
      "PROPOSAL_ALREADY_PROCESSED",
      "A proposta não está mais pendente."
    );
  }

  const row = await prisma.canvaEditProposal.findUniqueOrThrow({
    where: { id: params.proposalId },
    include: { appliedBy: { select: { name: true } } },
  });

  return {
    id: row.id,
    threadId: row.threadId,
    messageId: row.messageId,
    canvaDesignId: row.canvaDesignId,
    pageIndex: row.pageIndex,
    elementId: row.elementId,
    operationType: row.operationType,
    originalText: row.originalText,
    proposedText: row.proposedText,
    payload: (row.payload as Record<string, unknown> | null) ?? null,
    reason: row.reason,
    status: row.status,
    appliedByName: row.appliedBy?.name ?? null,
    appliedAt: row.appliedAt?.toISOString() ?? null,
    errorMessage: row.errorMessage,
    createdAt: row.createdAt.toISOString(),
  };
}
