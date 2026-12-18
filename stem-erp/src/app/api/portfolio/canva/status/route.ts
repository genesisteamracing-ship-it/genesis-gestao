import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import { canManageCanvaConnection } from "@/lib/portfolio/permissions";
import type { CanvaConnectionStatusDTO } from "@/types/portfolio";

export async function GET() {
  try {
    const auth = await requirePortfolioSession();
    if (!auth.ok) return auth.response;

    const conn = await prisma.canvaConnection.findUnique({
      where: { teamId: auth.session.teamId },
      include: { connectedBy: { select: { name: true } } },
    });

    const dto: CanvaConnectionStatusDTO = conn
      ? {
          connected: true,
          canvaAccountLabel: conn.canvaAccountLabel,
          expiresAt: conn.expiresAt.toISOString(),
          connectedBy: conn.connectedBy?.name ?? null,
        }
      : {
          connected: false,
          canvaAccountLabel: null,
          expiresAt: null,
          connectedBy: null,
        };

    return NextResponse.json(dto);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao consultar status da conexão Canva.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    if (!canManageCanvaConnection(auth.session.user.role)) {
      return NextResponse.json(
        {
          error:
            "Apenas Administrador Global ou Técnico da Equipe podem desconectar a conta Canva.",
        },
        { status: 403 }
      );
    }

    await prisma.canvaConnection.deleteMany({
      where: { teamId: auth.session.teamId },
    });

    return NextResponse.json({ disconnected: true });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao desconectar conta Canva.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
