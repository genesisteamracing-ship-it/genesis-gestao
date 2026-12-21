import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import { canManageCanvaConnection } from "@/lib/portfolio/permissions";
import { decryptSecret, encryptSecret } from "@/lib/portfolio/crypto";
import { exchangeCanvaAuthorizationCode } from "@/lib/portfolio/services/canva-mcp.service";
import { CANVA_OAUTH_COOKIE } from "../auth/route";

interface OAuthTxCookiePayload {
  state: string;
  codeVerifier: string;
  teamId: string;
  userId: string;
}

function resolvePublicOrigin(request: Request, fallbackOrigin: string): string {
  const configuredRedirect = process.env.CANVA_REDIRECT_URI?.trim();
  if (configuredRedirect) {
    try {
      return new URL(configuredRedirect).origin;
    } catch {
      // segue para headers forwarded
    }
  }

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwardedHost) {
    const forwardedProto =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    return `${forwardedProto}://${forwardedHost}`;
  }

  return fallbackOrigin;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");
  const publicOrigin = resolvePublicOrigin(request, url.origin);
  const redirectBase = new URL("/portfolio", publicOrigin);

  const clearAndRedirect = (statusParam: string) => {
    redirectBase.searchParams.set("canva", statusParam);
    const res = NextResponse.redirect(redirectBase);
    res.cookies.delete(CANVA_OAUTH_COOKIE);
    return res;
  };

  if (oauthError || !code || !state) {
    return clearAndRedirect("error");
  }

  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok || !canManageCanvaConnection(auth.session.user.role)) {
      return clearAndRedirect("forbidden");
    }

    const cookieStore = await cookies();
    const encryptedTx = cookieStore.get(CANVA_OAUTH_COOKIE)?.value;
    if (!encryptedTx) {
      return clearAndRedirect("expired");
    }

    const tx = JSON.parse(decryptSecret(encryptedTx)) as OAuthTxCookiePayload;
    if (
      tx.state !== state ||
      tx.teamId !== auth.session.teamId ||
      tx.userId !== auth.session.user.id
    ) {
      return clearAndRedirect("invalid_state");
    }

    const tokens = await exchangeCanvaAuthorizationCode({
      code,
      codeVerifier: tx.codeVerifier,
    });

    await prisma.canvaConnection.upsert({
      where: { teamId: auth.session.teamId },
      create: {
        teamId: auth.session.teamId,
        accessTokenEncrypted: encryptSecret(tokens.accessToken),
        refreshTokenEncrypted: encryptSecret(tokens.refreshToken),
        expiresAt: tokens.expiresAt,
        scopes: tokens.scopes,
        canvaAccountLabel: auth.session.teamName,
        connectedByUserId: auth.session.user.id,
      },
      update: {
        accessTokenEncrypted: encryptSecret(tokens.accessToken),
        refreshTokenEncrypted: encryptSecret(tokens.refreshToken),
        expiresAt: tokens.expiresAt,
        scopes: tokens.scopes,
        canvaAccountLabel: auth.session.teamName,
        connectedByUserId: auth.session.user.id,
      },
    });

    return clearAndRedirect("connected");
  } catch {
    return clearAndRedirect("error");
  }
}
