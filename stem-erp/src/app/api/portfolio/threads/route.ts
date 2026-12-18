import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import {
  createPortfolioThreadSchema,
  PORTFOLIO_PAGE_SIZE,
  portfolioCategorySchema,
  portfolioThreadStatusSchema,
} from "@/lib/portfolio/schemas";
import type { PortfolioThreadSummaryDTO } from "@/types/portfolio";

export async function GET(request: Request) {
  try {
    const auth = await requirePortfolioSession();
    if (!auth.ok) return auth.response;

    const { teamId } = auth.session;
    const { searchParams } = new URL(request.url);
    const categoryRaw = searchParams.get("category");
    const statusRaw = searchParams.get("status");
    const season = searchParams.get("season")?.trim() || undefined;
    const search = searchParams.get("search")?.trim() || undefined;
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

    const categoryParsed = categoryRaw
      ? portfolioCategorySchema.safeParse(categoryRaw)
      : null;
    const statusParsed = statusRaw
      ? portfolioThreadStatusSchema.safeParse(statusRaw)
      : null;

    const where: Prisma.PortfolioThreadWhereInput = {
      teamId,
      ...(categoryParsed?.success ? { category: categoryParsed.data } : {}),
      ...(statusParsed?.success ? { status: statusParsed.data } : {}),
      ...(season ? { season } : {}),
      ...(search
        ? { title: { contains: search, mode: "insensitive" } }
        : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.portfolioThread.count({ where }),
      prisma.portfolioThread.findMany({
        where,
        include: {
          createdBy: { select: { name: true } },
          _count: { select: { messages: true, evaluations: true } },
          evaluations: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { totalScore: true, maxScore: true },
          },
        },
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * PORTFOLIO_PAGE_SIZE,
        take: PORTFOLIO_PAGE_SIZE,
      }),
    ]);

    const items: PortfolioThreadSummaryDTO[] = rows.map((row) => ({
      id: row.id,
      teamId: row.teamId,
      season: row.season,
      title: row.title,
      category: row.category,
      sourceType: row.sourceType,
      status: row.status,
      canvaDesignId: row.canvaDesignId,
      canvaDesignTitle: row.canvaDesignTitle,
      canvaDesignUrl: row.canvaDesignUrl,
      lastCanvaSyncedAt: row.lastCanvaSyncedAt?.toISOString() ?? null,
      fallbackPdfVersion: row.fallbackPdfVersion,
      messagesCount: row._count.messages,
      evaluationsCount: row._count.evaluations,
      latestScore: row.evaluations[0]
        ? {
            totalScore: row.evaluations[0].totalScore,
            maxScore: row.evaluations[0].maxScore,
          }
        : null,
      createdByName: row.createdBy?.name ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));

    return NextResponse.json({
      items,
      total,
      page,
      pageSize: PORTFOLIO_PAGE_SIZE,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao listar conversas.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const { user, teamId } = auth.session;
    const body: unknown = await request.json();
    const parsed = createPortfolioThreadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Dados inválidos para criação da análise.",
        },
        { status: 400 }
      );
    }

    const created = await prisma.portfolioThread.create({
      data: {
        teamId,
        season: parsed.data.season,
        title: parsed.data.title,
        category: parsed.data.category,
        sourceType: parsed.data.sourceType,
        canvaDesignId: parsed.data.canvaDesignId ?? null,
        canvaDesignTitle: parsed.data.canvaDesignTitle ?? null,
        canvaDesignUrl: parsed.data.canvaDesignUrl ?? null,
        fallbackPdfStoragePath: parsed.data.fallbackPdfStoragePath ?? null,
        fallbackPdfVersion: 1,
        createdByUserId: user.id,
      },
      include: { createdBy: { select: { name: true } } },
    });

    const summary: PortfolioThreadSummaryDTO = {
      id: created.id,
      teamId: created.teamId,
      season: created.season,
      title: created.title,
      category: created.category,
      sourceType: created.sourceType,
      status: created.status,
      canvaDesignId: created.canvaDesignId,
      canvaDesignTitle: created.canvaDesignTitle,
      canvaDesignUrl: created.canvaDesignUrl,
      lastCanvaSyncedAt: null,
      fallbackPdfVersion: created.fallbackPdfVersion,
      messagesCount: 0,
      evaluationsCount: 0,
      latestScore: null,
      createdByName: created.createdBy?.name ?? null,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };

    return NextResponse.json({ thread: summary }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao criar análise.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
