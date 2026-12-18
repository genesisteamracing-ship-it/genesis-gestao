import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import {
  canManageGlobalContext,
  canManageTeamContext,
} from "@/lib/portfolio/permissions";
import {
  contextDocTypeSchema,
  createContextDocumentSchema,
  PORTFOLIO_PAGE_SIZE,
  portfolioCategorySchema,
} from "@/lib/portfolio/schemas";
import { invalidatePortfolioContextCache } from "@/lib/portfolio/services/context-sync.service";
import type { PortfolioContextDocumentDTO } from "@/types/portfolio";

function mapContextDocToDTO(doc: {
  id: string;
  teamId: string | null;
  category: PortfolioContextDocumentDTO["category"];
  docType: PortfolioContextDocumentDTO["docType"];
  title: string;
  season: string;
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
  sha256Hash: string;
  isActive: boolean;
  geminiFileUri: string | null;
  geminiExpiresAt: Date | null;
  uploadedBy: { name: string } | null;
  createdAt: Date;
  updatedAt: Date;
}): PortfolioContextDocumentDTO {
  return {
    id: doc.id,
    teamId: doc.teamId,
    isGlobal: doc.teamId === null,
    category: doc.category,
    docType: doc.docType,
    title: doc.title,
    season: doc.season,
    storagePath: doc.storagePath,
    mimeType: doc.mimeType,
    fileSizeBytes: doc.fileSizeBytes,
    sha256Hash: doc.sha256Hash,
    isActive: doc.isActive,
    geminiSynced: Boolean(
      doc.geminiFileUri &&
        doc.geminiExpiresAt &&
        doc.geminiExpiresAt.getTime() > Date.now()
    ),
    geminiExpiresAt: doc.geminiExpiresAt?.toISOString() ?? null,
    uploadedByName: doc.uploadedBy?.name ?? null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function GET(request: Request) {
  try {
    const auth = await requirePortfolioSession();
    if (!auth.ok) return auth.response;

    const { teamId } = auth.session;
    const { searchParams } = new URL(request.url);
    const categoryRaw = searchParams.get("category");
    const docTypeRaw = searchParams.get("docType");
    const season = searchParams.get("season")?.trim() || undefined;
    const isActiveRaw = searchParams.get("isActive");
    const search = searchParams.get("search")?.trim() || undefined;
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

    const categoryParsed = categoryRaw
      ? portfolioCategorySchema.safeParse(categoryRaw)
      : null;
    const docTypeParsed = docTypeRaw
      ? contextDocTypeSchema.safeParse(docTypeRaw)
      : null;

    const where: Prisma.PortfolioContextDocumentWhereInput = {
      OR: [{ teamId: null }, { teamId }],
      ...(categoryParsed?.success ? { category: categoryParsed.data } : {}),
      ...(docTypeParsed?.success ? { docType: docTypeParsed.data } : {}),
      ...(season ? { season } : {}),
      ...(isActiveRaw === "true"
        ? { isActive: true }
        : isActiveRaw === "false"
          ? { isActive: false }
          : {}),
      ...(search
        ? {
            title: { contains: search, mode: "insensitive" },
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.portfolioContextDocument.count({ where }),
      prisma.portfolioContextDocument.findMany({
        where,
        include: { uploadedBy: { select: { name: true } } },
        orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * PORTFOLIO_PAGE_SIZE,
        take: PORTFOLIO_PAGE_SIZE,
      }),
    ]);

    return NextResponse.json({
      items: rows.map(mapContextDocToDTO),
      total,
      page,
      pageSize: PORTFOLIO_PAGE_SIZE,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao listar documentos de contexto.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const { user, teamId } = auth.session;
    if (!canManageTeamContext(user.role)) {
      return NextResponse.json(
        {
          error:
            "Apenas Administrador Global ou Técnico da Equipe podem cadastrar documentos de contexto.",
        },
        { status: 403 }
      );
    }

    const body: unknown = await request.json();
    const parsed = createContextDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Dados inválidos para cadastro do documento.",
        },
        { status: 400 }
      );
    }

    if (parsed.data.isGlobal && !canManageGlobalContext(user.role)) {
      return NextResponse.json(
        {
          error:
            "Apenas o Administrador Global pode cadastrar documentos globais.",
        },
        { status: 403 }
      );
    }

    const docTeamId = parsed.data.isGlobal ? null : teamId;

    const created = await prisma.portfolioContextDocument.create({
      data: {
        teamId: docTeamId,
        category: parsed.data.category,
        docType: parsed.data.docType,
        title: parsed.data.title,
        season: parsed.data.season,
        storagePath: parsed.data.storagePath,
        mimeType: parsed.data.mimeType,
        fileSizeBytes: parsed.data.fileSizeBytes,
        sha256Hash: parsed.data.sha256Hash,
        isActive: true,
        uploadedByUserId: user.id,
      },
      include: { uploadedBy: { select: { name: true } } },
    });

    await invalidatePortfolioContextCache({
      teamId: docTeamId,
      category: created.category,
      season: created.season,
    });

    return NextResponse.json(
      { document: mapContextDocToDTO(created) },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao cadastrar documento de contexto.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
