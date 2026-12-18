import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import { canArchivePortfolioThread } from "@/lib/portfolio/permissions";
import { updatePortfolioThreadSchema } from "@/lib/portfolio/schemas";
import { getCategoryContextStatus } from "@/lib/portfolio/services/context-sync.service";
import type {
  CanvaSnapshotDTO,
  PortfolioEvaluationDTO,
  PortfolioMessageDTO,
  PortfolioThreadDetailDTO,
  PortfolioTokenUsageDTO,
  ScorecardCriterionDTO,
  ScorecardPriorityActionDTO,
} from "@/types/portfolio";

export async function GET(
  _request: Request,
  context: { params: Promise<{ threadId: string }> }
) {
  try {
    const auth = await requirePortfolioSession();
    if (!auth.ok) return auth.response;

    const { threadId } = await context.params;
    const thread = await prisma.portfolioThread.findFirst({
      where: { id: threadId, teamId: auth.session.teamId },
      include: {
        createdBy: { select: { name: true } },
        messages: {
          orderBy: { createdAt: "asc" },
          include: {
            author: { select: { name: true } },
            editProposals: {
              orderBy: { createdAt: "asc" },
              include: { appliedBy: { select: { name: true } } },
            },
          },
        },
        evaluations: {
          orderBy: { createdAt: "desc" },
          include: { createdBy: { select: { name: true } } },
        },
      },
    });

    if (!thread) {
      return NextResponse.json(
        { error: "Conversa não encontrada para esta equipe." },
        { status: 404 }
      );
    }

    const contextStatus = await getCategoryContextStatus({
      teamId: auth.session.teamId,
      category: thread.category,
      season: thread.season,
    });

    const messages: PortfolioMessageDTO[] = thread.messages.map((m) => ({
      id: m.id,
      threadId: m.threadId,
      role: m.role,
      content: m.content,
      referencedPages: m.referencedPages,
      authorUserId: m.authorUserId,
      authorName: m.author?.name ?? null,
      modelUsed: m.modelUsed,
      tokenUsage: (m.tokenUsage as PortfolioTokenUsageDTO | null) ?? null,
      latencyMs: m.latencyMs,
      editProposals: m.editProposals.map((p) => ({
        id: p.id,
        threadId: p.threadId,
        messageId: p.messageId,
        canvaDesignId: p.canvaDesignId,
        pageIndex: p.pageIndex,
        elementId: p.elementId,
        operationType: p.operationType,
        originalText: p.originalText,
        proposedText: p.proposedText,
        payload: (p.payload as Record<string, unknown> | null) ?? null,
        reason: p.reason,
        status: p.status,
        appliedByName: p.appliedBy?.name ?? null,
        appliedAt: p.appliedAt?.toISOString() ?? null,
        errorMessage: p.errorMessage,
        createdAt: p.createdAt.toISOString(),
      })),
      createdAt: m.createdAt.toISOString(),
    }));

    const evaluations: PortfolioEvaluationDTO[] = thread.evaluations.map(
      (ev) => ({
        id: ev.id,
        threadId: ev.threadId,
        messageId: ev.messageId,
        category: ev.category,
        portfolioVersionLabel: ev.portfolioVersionLabel,
        totalScore: ev.totalScore,
        maxScore: ev.maxScore,
        criteriaBreakdown:
          (ev.criteriaBreakdown as unknown as ScorecardCriterionDTO[]) ?? [],
        priorityActions:
          (ev.priorityActions as unknown as ScorecardPriorityActionDTO[]) ?? [],
        createdByName: ev.createdBy?.name ?? null,
        createdAt: ev.createdAt.toISOString(),
      })
    );

    const detail: PortfolioThreadDetailDTO = {
      id: thread.id,
      teamId: thread.teamId,
      season: thread.season,
      title: thread.title,
      category: thread.category,
      sourceType: thread.sourceType,
      status: thread.status,
      canvaDesignId: thread.canvaDesignId,
      canvaDesignTitle: thread.canvaDesignTitle,
      canvaDesignUrl: thread.canvaDesignUrl,
      lastCanvaSyncedAt: thread.lastCanvaSyncedAt?.toISOString() ?? null,
      fallbackPdfVersion: thread.fallbackPdfVersion,
      messagesCount: messages.length,
      evaluationsCount: evaluations.length,
      latestScore: evaluations[0]
        ? {
            totalScore: evaluations[0].totalScore,
            maxScore: evaluations[0].maxScore,
          }
        : null,
      createdByName: thread.createdBy?.name ?? null,
      createdAt: thread.createdAt.toISOString(),
      updatedAt: thread.updatedAt.toISOString(),
      canvaSnapshot: (thread.canvaSnapshotJson as CanvaSnapshotDTO | null) ?? null,
      contextStatus,
      messages,
      evaluations,
    };

    return NextResponse.json({ thread: detail });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao carregar conversa.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ threadId: string }> }
) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const { threadId } = await context.params;
    const existing = await prisma.portfolioThread.findFirst({
      where: { id: threadId, teamId: auth.session.teamId },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Conversa não encontrada para esta equipe." },
        { status: 404 }
      );
    }

    const body: unknown = await request.json();
    const parsed = updatePortfolioThreadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    if (
      parsed.data.status !== undefined &&
      !canArchivePortfolioThread(auth.session.user.role)
    ) {
      return NextResponse.json(
        {
          error:
            "Apenas Administrador Global ou Técnico da Equipe podem arquivar ou reativar conversas.",
        },
        { status: 403 }
      );
    }

    const isNewPdfVersion = Boolean(parsed.data.fallbackPdfStoragePath);
    const nextVersion = isNewPdfVersion
      ? existing.fallbackPdfVersion + 1
      : existing.fallbackPdfVersion;

    const updated = await prisma.portfolioThread.update({
      where: { id: threadId },
      data: {
        ...(parsed.data.status !== undefined
          ? { status: parsed.data.status }
          : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(isNewPdfVersion
          ? {
              fallbackPdfStoragePath: parsed.data.fallbackPdfStoragePath,
              fallbackPdfVersion: nextVersion,
              fallbackPdfGeminiUri: null,
              fallbackPdfGeminiExpiresAt: null,
            }
          : {}),
      },
    });

    if (isNewPdfVersion) {
      await prisma.portfolioMessage.create({
        data: {
          threadId: updated.id,
          role: "SYSTEM",
          content: `Nova versão do portfólio enviada (${auth.session.user.name}): PDF v${nextVersion}. As próximas análises considerarão o documento atualizado.`,
          authorUserId: auth.session.user.id,
        },
      });
    }

    return NextResponse.json({
      id: updated.id,
      status: updated.status,
      title: updated.title,
      fallbackPdfVersion: updated.fallbackPdfVersion,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao atualizar conversa.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
