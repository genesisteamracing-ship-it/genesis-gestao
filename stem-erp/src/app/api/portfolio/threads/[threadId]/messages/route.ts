import { NextResponse } from "next/server";
import { requirePortfolioSession } from "@/lib/portfolio/session";
import { sendPortfolioMessageSchema } from "@/lib/portfolio/schemas";
import {
  checkPortfolioRateLimit,
  PORTFOLIO_RATE_LIMITS,
} from "@/lib/portfolio/rate-limit";
import { streamPortfolioChatTurn } from "@/lib/portfolio/services/agent-orchestrator.service";
import { CanvaReconnectRequiredError } from "@/lib/portfolio/services/canva-mcp.service";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ threadId: string }> }
) {
  const auth = await requirePortfolioSession({ requireMutation: true });
  if (!auth.ok) return auth.response;

  const rate = checkPortfolioRateLimit({
    key: `chat:${auth.session.user.id}`,
    limit: PORTFOLIO_RATE_LIMITS.chatPerUserPerHour,
    windowMs: 60 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        code: "RATE_LIMITED",
        error: `Limite de mensagens por hora atingido. Tente novamente em ${rate.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const body: unknown = await request.json();
  const parsed = sendPortfolioMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Mensagem inválida." },
      { status: 400 }
    );
  }

  const { threadId } = await context.params;
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const sendEvent = (event: string, data: unknown) => {
        const chunk = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
        controller.enqueue(encoder.encode(chunk));
      };

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          clearInterval(heartbeat);
        }
      }, 15_000);

      try {
        for await (const ev of streamPortfolioChatTurn({
          threadId,
          teamId: auth.session.teamId,
          userId: auth.session.user.id,
          userName: auth.session.user.name,
          content: parsed.data.content,
          referencedPages: parsed.data.referencedPages,
          mode: parsed.data.mode,
          signal: request.signal,
        })) {
          sendEvent(ev.type, ev);
        }
      } catch (err) {
        if (err instanceof CanvaReconnectRequiredError) {
          sendEvent("error", {
            type: "error",
            code: err.code,
            message: err.message,
          });
        } else {
          sendEvent("error", {
            type: "error",
            code: "AI_ERROR",
            message:
              err instanceof Error
                ? err.message
                : "Erro inesperado ao gerar resposta.",
          });
        }
      } finally {
        clearInterval(heartbeat);
        try {
          controller.close();
        } catch {
          // stream já encerrado
        }
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
