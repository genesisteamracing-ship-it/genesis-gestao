import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import { canEditContextDocument } from "@/lib/portfolio/permissions";
import { updateContextDocumentSchema } from "@/lib/portfolio/schemas";
import { deletePortfolioStorageFile } from "@/lib/portfolio/storage";
import { invalidatePortfolioContextCache } from "@/lib/portfolio/services/context-sync.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ docId: string }> }
) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const { docId } = await context.params;
    const existing = await prisma.portfolioContextDocument.findUnique({
      where: { id: docId },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Documento de contexto não encontrado." },
        { status: 404 }
      );
    }

    const permission = canEditContextDocument({
      actor: {
        id: auth.session.user.id,
        role: auth.session.user.role,
        teamId: auth.session.teamId,
      },
      docTeamId: existing.teamId,
    });

    if (!permission.allowed) {
      return NextResponse.json({ error: permission.reason }, { status: 403 });
    }

    const body: unknown = await request.json();
    const parsed = updateContextDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    const updated = await prisma.portfolioContextDocument.update({
      where: { id: docId },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.season !== undefined
          ? { season: parsed.data.season }
          : {}),
        ...(parsed.data.isActive !== undefined
          ? { isActive: parsed.data.isActive }
          : {}),
      },
      include: { uploadedBy: { select: { name: true } } },
    });

    await invalidatePortfolioContextCache({
      teamId: updated.teamId,
      category: updated.category,
      season: updated.season,
    });

    return NextResponse.json({
      document: {
        id: updated.id,
        teamId: updated.teamId,
        isGlobal: updated.teamId === null,
        category: updated.category,
        docType: updated.docType,
        title: updated.title,
        season: updated.season,
        storagePath: updated.storagePath,
        mimeType: updated.mimeType,
        fileSizeBytes: updated.fileSizeBytes,
        sha256Hash: updated.sha256Hash,
        isActive: updated.isActive,
        geminiSynced: Boolean(
          updated.geminiFileUri &&
            updated.geminiExpiresAt &&
            updated.geminiExpiresAt.getTime() > Date.now()
        ),
        geminiExpiresAt: updated.geminiExpiresAt?.toISOString() ?? null,
        uploadedByName: updated.uploadedBy?.name ?? null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao atualizar documento de contexto.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ docId: string }> }
) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const { docId } = await context.params;
    const existing = await prisma.portfolioContextDocument.findUnique({
      where: { id: docId },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Documento de contexto não encontrado." },
        { status: 404 }
      );
    }

    const permission = canEditContextDocument({
      actor: {
        id: auth.session.user.id,
        role: auth.session.user.role,
        teamId: auth.session.teamId,
      },
      docTeamId: existing.teamId,
    });

    if (!permission.allowed) {
      return NextResponse.json({ error: permission.reason }, { status: 403 });
    }

    await prisma.portfolioContextDocument.delete({ where: { id: docId } });
    await deletePortfolioStorageFile(existing.storagePath).catch(() => undefined);
    await invalidatePortfolioContextCache({
      teamId: existing.teamId,
      category: existing.category,
      season: existing.season,
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao excluir documento de contexto.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
