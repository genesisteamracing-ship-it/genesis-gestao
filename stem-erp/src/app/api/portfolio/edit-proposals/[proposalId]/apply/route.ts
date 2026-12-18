import { NextResponse } from "next/server";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import { applyCanvaProposalSchema } from "@/lib/portfolio/schemas";
import {
  applyCanvaEditProposal,
  ProposalConflictError,
} from "@/lib/portfolio/services/canva-edit.service";
import { CanvaReconnectRequiredError } from "@/lib/portfolio/services/canva-mcp.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ proposalId: string }> }
) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const { proposalId } = await context.params;
    const rawBody: unknown = await request.json().catch(() => ({}));
    const parsed = applyCanvaProposalSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    const result = await applyCanvaEditProposal({
      proposalId,
      teamId: auth.session.teamId,
      actorUserId: auth.session.user.id,
      editedProposedText: parsed.data.editedProposedText,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof ProposalConflictError) {
      return NextResponse.json(
        { code: error.code, error: error.message },
        { status: error.statusCode }
      );
    }
    if (error instanceof CanvaReconnectRequiredError) {
      return NextResponse.json(
        { code: error.code, error: error.message },
        { status: 401 }
      );
    }
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao aplicar proposta de edição no Canva.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
