import { NextResponse } from "next/server";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import { canManageCanvaConnection } from "@/lib/portfolio/permissions";
import { encryptSecret } from "@/lib/portfolio/crypto";
import {
  buildCanvaAuthorizeUrl,
  generatePkcePair,
} from "@/lib/portfolio/services/canva-mcp.service";

export const CANVA_OAUTH_COOKIE = "eden_canva_oauth_tx";

export async function GET() {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    if (!canManageCanvaConnection(auth.session.user.role)) {
      return NextResponse.json(
        {
          error:
            "Apenas Administrador Global ou Técnico da Equipe podem conectar a conta Canva.",
        },
        { status: 403 }
      );
    }

    const { codeVerifier, codeChallenge, state } = generatePkcePair();
    const authorizeUrl = buildCanvaAuthorizeUrl({ state, codeChallenge });

    const cookiePayload = encryptSecret(
      JSON.stringify({
        state,
        codeVerifier,
        teamId: auth.session.teamId,
        userId: auth.session.user.id,
      })
    );

    const response = NextResponse.redirect(authorizeUrl);
    response.cookies.set(CANVA_OAUTH_COOKIE, cookiePayload, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 600,
      path: "/api/portfolio/canva",
    });

    return response;
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao iniciar autenticação com o Canva.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
