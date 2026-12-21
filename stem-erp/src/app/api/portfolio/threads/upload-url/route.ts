import { NextResponse } from "next/server";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import { threadPdfUploadUrlRequestSchema } from "@/lib/portfolio/schemas";
import {
  buildThreadPdfStoragePath,
  createPortfolioSignedUploadUrl,
} from "@/lib/portfolio/storage";

export async function POST(request: Request) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const body: unknown = await request.json();
    const parsed = threadPdfUploadUrlRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Dados inválidos para upload do PDF do portfólio.",
        },
        { status: 400 }
      );
    }

    const storagePath = buildThreadPdfStoragePath({
      teamId: auth.session.teamId,
      category: parsed.data.category,
    });

    const signed = await createPortfolioSignedUploadUrl(storagePath);
    return NextResponse.json(signed, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao gerar URL assinada para o PDF.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
