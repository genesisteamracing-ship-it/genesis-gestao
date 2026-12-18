import { NextResponse } from "next/server";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import {
  ProposalConflictError,
  rejectCanvaEditProposal,
} from "@/lib/portfolio/services/canva-edit.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ proposalId: string }> }
) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const { proposalId } = await context.params;
    const proposal = await rejectCanvaEditProposal({
      proposalId,
      teamId: auth.session.teamId,
    });

    return NextResponse.json({ proposal }, { status: 200 });
  } catch (error) {
    if (error instanceof ProposalConflictError) {
      return NextResponse.json(
        { code: error.code, error: error.message },
        { status: error.statusCode }
      );
    }
    const message =
      error instanceof Error ? error.message : "Erro ao descartar proposta.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
