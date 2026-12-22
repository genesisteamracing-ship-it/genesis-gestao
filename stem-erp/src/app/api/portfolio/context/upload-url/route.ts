import { NextResponse } from "next/server";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import {
  canManageGlobalContext,
  canManageTeamContext,
} from "@/lib/portfolio/permissions";
import { contextUploadUrlRequestSchema } from "@/lib/portfolio/schemas";
import {
  buildContextStoragePath,
  createPortfolioSignedUploadUrl,
} from "@/lib/portfolio/storage";

export async function POST(request: Request) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const { user, teamId } = auth.session;
    if (!canManageTeamContext(user.role)) {
      return NextResponse.json(
        {
          error:
            "Apenas Administrador Global ou Técnico da Equipe podem enviar documentos de contexto.",
        },
        { status: 403 }
      );
    }

    const body: unknown = await request.json();
    const parsed = contextUploadUrlRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Dados inválidos para geração da URL de upload.",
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

    const storagePath = buildContextStoragePath({
      teamId: parsed.data.isGlobal ? null : teamId,
      category: parsed.data.category,
      mimeType: parsed.data.mimeType,
    });

    const signed = await createPortfolioSignedUploadUrl(storagePath);
    return NextResponse.json(signed, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao gerar URL assinada de upload.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
