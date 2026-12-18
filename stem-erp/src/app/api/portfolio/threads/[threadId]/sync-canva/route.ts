import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import {
  CanvaReconnectRequiredError,
  readCanvaDesignSnapshot,
} from "@/lib/portfolio/services/canva-mcp.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ threadId: string }> }
) {
  try {
    const auth = await requirePortfolioSession({ requireMutation: true });
    if (!auth.ok) return auth.response;

    const { threadId } = await context.params;
    const thread = await prisma.portfolioThread.findFirst({
      where: { id: threadId, teamId: auth.session.teamId },
    });

    if (!thread || thread.sourceType !== "CANVA" || !thread.canvaDesignId) {
      return NextResponse.json(
        { error: "Esta conversa não está vinculada a um design do Canva." },
        { status: 400 }
      );
    }

    const { snapshot } = await readCanvaDesignSnapshot({
      teamId: auth.session.teamId,
      designId: thread.canvaDesignId,
    });

    const syncedAt = new Date();
    await prisma.portfolioThread.update({
      where: { id: thread.id },
      data: {
        canvaSnapshotJson: JSON.parse(JSON.stringify(snapshot)),
        lastCanvaSyncedAt: syncedAt,
      },
    });

    return NextResponse.json({
      snapshot,
      lastCanvaSyncedAt: syncedAt.toISOString(),
    });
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
        : "Erro ao sincronizar design no Canva.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
