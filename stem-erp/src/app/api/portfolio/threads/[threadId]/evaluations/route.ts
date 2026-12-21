import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import {
  checkPortfolioRateLimit,
  PORTFOLIO_RATE_LIMITS,
} from "@/lib/portfolio/rate-limit";
import { generateStructuredScorecard } from "@/lib/portfolio/services/agent-orchestrator.service";
import type {
  PortfolioEvaluationDTO,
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
    const rows = await prisma.portfolioEvaluation.findMany({
      where: { threadId, teamId: auth.session.teamId },
      include: { createdBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });

    const evaluations: PortfolioEvaluationDTO[] = rows.map((ev) => ({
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
    }));

    return NextResponse.json({ evaluations });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao listar avaliações.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ threadId: string }> }
) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const rate = checkPortfolioRateLimit({
      key: `scorecard:${auth.session.teamId}`,
      limit: PORTFOLIO_RATE_LIMITS.scorecardPerTeamPerDay,
      windowMs: 24 * 60 * 60 * 1000,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          code: "RATE_LIMITED",
          error: `Limite diário de Scorecards da equipe atingido. Tente novamente em ${rate.retryAfterSeconds}s.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const rawBody = (await request.json().catch(() => ({}))) as {
      focusNote?: unknown;
    };
    const focusNote =
      typeof rawBody.focusNote === "string"
        ? rawBody.focusNote.trim().slice(0, 1000)
        : undefined;

    const { threadId } = await context.params;
    const evaluation = await generateStructuredScorecard({
      threadId,
      teamId: auth.session.teamId,
      userId: auth.session.user.id,
      focusNote,
    });

    return NextResponse.json({ evaluation }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao gerar Scorecard.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
