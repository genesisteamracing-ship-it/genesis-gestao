import { NextResponse } from "next/server";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import {
  CanvaReconnectRequiredError,
  searchCanvaDesigns,
} from "@/lib/portfolio/services/canva-mcp.service";

export async function GET(request: Request) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query")?.trim() || undefined;

    const designs = await searchCanvaDesigns({
      teamId: auth.session.teamId,
      query,
    });

    return NextResponse.json({ designs });
  } catch (error) {
    if (error instanceof CanvaReconnectRequiredError) {
      return NextResponse.json(
        { code: error.code, error: error.message },
        { status: 401 }
      );
    }
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao buscar designs no Canva.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
