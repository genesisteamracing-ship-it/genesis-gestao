import { GoogleGenAI, Type, type FunctionDeclaration } from "@google/genai";
import type { PortfolioCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPortfolioAgent } from "@/lib/portfolio/agents/agent.registry";
import {
  proposeCanvaEditToolSchema,
  structuredScorecardSchema,
  type StructuredScorecardOutput,
} from "@/lib/portfolio/schemas";
import {
  ensureThreadFallbackPdfSynced,
  syncCategoryContextForGemini,
} from "./context-sync.service";
import {
  readCanvaDesignSnapshot,
  searchCanvaDesigns,
} from "./canva-mcp.service";
import type {
  CanvaEditProposalDTO,
  CanvaSnapshotDTO,
  PortfolioChatSseEvent,
  PortfolioEvaluationDTO,
  PortfolioMessageDTO,
  PortfolioTokenUsageDTO,
} from "@/types/portfolio";

export const SLIDING_WINDOW_MESSAGES = 14;
export const MODEL_FAST =
  process.env.GEMINI_PORTFOLIO_FAST_MODEL?.trim() || "gemini-3.5-flash-lite";
export const MODEL_PRO =
  process.env.GEMINI_PORTFOLIO_PRO_MODEL?.trim() || "gemini-3.5-flash-lite";

export function selectPortfolioModel(mode: "CHAT" | "DEEP_REVIEW" | "SCORECARD"): string {
  return mode === "CHAT" ? MODEL_FAST : MODEL_PRO;
}

export function buildSlidingWindowHistory<
  T extends { role: string; content: string }
>(
  messages: readonly T[],
  existingSummary: string | null,
  windowSize: number = SLIDING_WINDOW_MESSAGES
): { recent: T[]; summaryPrefix: string | null } {
  if (messages.length <= windowSize) {
    return { recent: [...messages], summaryPrefix: existingSummary };
  }

  const older = messages.slice(0, messages.length - windowSize);
  const recent = messages.slice(messages.length - windowSize);
  const compactOlder = older
    .map((m) => `[${m.role}]: ${m.content.replace(/\s+/g, " ").slice(0, 180)}`)
    .join("\n");

  const combined = existingSummary
    ? `${existingSummary}\n\nResumo adicional de turnos anteriores:\n${compactOlder}`
    : `Resumo de turnos anteriores da conversa:\n${compactOlder}`;

  return {
    recent,
    summaryPrefix: combined.slice(-3000),
  };
}

export function wrapPortfolioContentForPrompt(params: {
  sourceType: "CANVA" | "PDF_UPLOAD";
  snapshot: CanvaSnapshotDTO | null;
  referencedPages: number[];
  fallbackPdfVersion: number;
  hasFallbackPdf?: boolean;
}): string {
  if (params.sourceType === "PDF_UPLOAD") {
    if (params.hasFallbackPdf === false) {
      return `<portfolio_content source="CHAT_ONLY">\nNenhum arquivo PDF foi anexado ainda nesta conversa. Responda com base nas rubricas/benchmarks ativos e nas informações trazidas pela equipe no chat.\n</portfolio_content>`;
    }
    const pagesNote =
      params.referencedPages.length > 0
        ? `Foque prioritariamente nas páginas: ${params.referencedPages.join(", ")}.`
        : "Analise o documento PDF anexado integralmente.";
    return `<portfolio_content source="PDF_UPLOAD" version="v${params.fallbackPdfVersion}">\n${pagesNote}\n</portfolio_content>`;
  }

  const snapshot = params.snapshot;
  if (!snapshot || snapshot.pages.length === 0) {
    return `<portfolio_content source="CANVA">Snapshot do design ainda não sincronizado.</portfolio_content>`;
  }

  const selectedPages =
    params.referencedPages.length > 0
      ? snapshot.pages.filter((p) =>
          params.referencedPages.includes(p.pageIndex)
        )
      : snapshot.pages;

  const pagesXml = selectedPages
    .map((page) => {
      const elementsBlock = page.elements
        .map(
          (el) =>
            `    <element id="${el.elementId}" kind="${el.kind ?? "text"}">${el.text}</element>`
        )
        .join("\n");
      return `  <page index="${page.pageIndex}">\n${elementsBlock}\n  </page>`;
    })
    .join("\n");

  return `<portfolio_content source="CANVA" designId="${snapshot.designId}" title="${snapshot.title}">\n${pagesXml}\n</portfolio_content>`;
}

const searchCanvaDesignsDeclaration: FunctionDeclaration = {
  name: "search_canva_designs",
  description:
    "Busca e lista designs na conta Canva conectada da equipe. Use sempre que o usuário pedir para listar, procurar ou abrir um portfólio no Canva.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: "Termo opcional para filtrar designs por título.",
      },
    },
  },
};

const readCanvaDesignDeclaration: FunctionDeclaration = {
  name: "read_canva_design",
  description:
    "Lê o conteúdo estruturado, páginas e miniaturas de um design específico do Canva pelo designId e vincula o snapshot à conversa.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      designId: { type: Type.STRING },
      pages: {
        type: Type.ARRAY,
        items: { type: Type.INTEGER },
      },
    },
    required: ["designId"],
  },
};

const proposeCanvaEditDeclaration: FunctionDeclaration = {
  name: "propose_canva_edit",
  description:
    "Propõe uma alteração em um elemento textual existente do design do Canva para aprovação humana (HITL). Nunca invente elementId; use apenas IDs presentes em <portfolio_content>.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      pageIndex: { type: Type.INTEGER },
      elementId: { type: Type.STRING },
      operationType: {
        type: Type.STRING,
        enum: ["REPLACE_TEXT", "FORMAT_TEXT", "DELETE_ELEMENT", "REPLACE_IMAGE"],
      },
      originalText: { type: Type.STRING },
      proposedText: { type: Type.STRING },
      reason: { type: Type.STRING },
    },
    required: [
      "pageIndex",
      "elementId",
      "operationType",
      "originalText",
      "proposedText",
      "reason",
    ],
  },
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY não configurada no servidor.");
  }
  return new GoogleGenAI({ apiKey });
}

export async function* streamPortfolioChatTurn(params: {
  threadId: string;
  teamId: string;
  userId: string;
  userName: string;
  content: string;
  referencedPages: number[];
  mode: "CHAT" | "DEEP_REVIEW";
  signal?: AbortSignal;
}): AsyncGenerator<PortfolioChatSseEvent> {
  const startedAt = Date.now();

  const thread = await prisma.portfolioThread.findFirst({
    where: { id: params.threadId, teamId: params.teamId },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!thread) {
    yield {
      type: "error",
      code: "NOT_FOUND",
      message: "Conversa de portfólio não encontrada para esta equipe.",
    };
    return;
  }

  // Persiste mensagem do usuário primeiro
  await prisma.portfolioMessage.create({
    data: {
      threadId: thread.id,
      role: "USER",
      content: params.content,
      referencedPages: params.referencedPages,
      authorUserId: params.userId,
    },
  });

  const agent = getPortfolioAgent(thread.category);
  const modelName = selectPortfolioModel(params.mode);

  yield {
    type: "status",
    stage: "SYNCING_CONTEXT",
    label: `Consultando rubricas e contexto de ${agent.shortName}...`,
  };

  const context = await syncCategoryContextForGemini({
    teamId: params.teamId,
    category: thread.category,
    season: thread.season,
    modelName,
    systemInstruction: agent.systemPrompt,
  });

  let snapshot = (thread.canvaSnapshotJson as CanvaSnapshotDTO | null) ?? null;
  let fallbackPdfUri: string | null = null;

  if (thread.sourceType === "CANVA" && thread.canvaDesignId && !snapshot) {
    yield {
      type: "status",
      stage: "READING_CANVA",
      label: "Lendo páginas do design no Canva...",
    };
    const read = await readCanvaDesignSnapshot({
      teamId: params.teamId,
      designId: thread.canvaDesignId,
      pages: params.referencedPages.length ? params.referencedPages : undefined,
    });
    snapshot = read.snapshot;
    await prisma.portfolioThread.update({
      where: { id: thread.id },
      data: {
        canvaSnapshotJson: JSON.parse(JSON.stringify(snapshot)),
        lastCanvaSyncedAt: new Date(),
      },
    });
  } else if (thread.sourceType === "PDF_UPLOAD" && thread.fallbackPdfStoragePath) {
    fallbackPdfUri = await ensureThreadFallbackPdfSynced({
      threadId: thread.id,
      storagePath: thread.fallbackPdfStoragePath,
      currentUri: thread.fallbackPdfGeminiUri,
      currentExpiresAt: thread.fallbackPdfGeminiExpiresAt,
      title: thread.title,
    });
  }

  const { recent, summaryPrefix } = buildSlidingWindowHistory(
    thread.messages,
    thread.conversationSummary
  );

  if (summaryPrefix && summaryPrefix !== thread.conversationSummary) {
    await prisma.portfolioThread.update({
      where: { id: thread.id },
      data: { conversationSummary: summaryPrefix },
    });
  }

  const portfolioBlock = wrapPortfolioContentForPrompt({
    sourceType: thread.sourceType,
    snapshot,
    referencedPages: params.referencedPages,
    fallbackPdfVersion: thread.fallbackPdfVersion,
    hasFallbackPdf: Boolean(thread.fallbackPdfStoragePath),
  });

  const userParts: Array<
    | { text: string }
    | { fileData: { fileUri: string; mimeType: string } }
  > = [];

  if (!context.geminiCacheName) {
    for (const f of context.files) {
      userParts.push({
        fileData: { fileUri: f.geminiFileUri, mimeType: f.mimeType },
      });
    }
  }

  if (fallbackPdfUri) {
    userParts.push({
      fileData: { fileUri: fallbackPdfUri, mimeType: "application/pdf" },
    });
  }

  const rubricWarning = !context.hasActiveRubric
    ? "\n[AVISO DE SISTEMA: Nenhuma rubrica oficial ativa encontrada para esta categoria/temporada. Avise o usuário discretamente e avalie usando boas práticas de STEM Racing.]\n"
    : "";

  const historyText = recent
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n\n");

  const hasCanvaConnection = Boolean(
    await prisma.canvaConnection.findUnique({
      where: { teamId: params.teamId },
      select: { id: true },
    })
  );

  const canvaTools = hasCanvaConnection
    ? [
        {
          functionDeclarations: [
            searchCanvaDesignsDeclaration,
            readCanvaDesignDeclaration,
            proposeCanvaEditDeclaration,
          ],
        },
      ]
    : undefined;

  const canvaInstruction = hasCanvaConnection
    ? "\n[FERRAMENTAS CANVA ATIVAS: Você tem acesso direto à conta Canva da equipe via tools `search_canva_designs`, `read_canva_design` e `propose_canva_edit`. Sempre que o usuário pedir para listar, buscar, abrir, ler ou editar um design no Canva, chame a tool correspondente imediatamente.]\n"
    : "";

  userParts.push({
    text: `${rubricWarning}${canvaInstruction}${summaryPrefix ? `${summaryPrefix}\n\n` : ""}${portfolioBlock}\n\nHistórico recente:\n${historyText}\n\nNova pergunta de ${params.userName}:\n${params.content}`,
  });

  yield {
    type: "status",
    stage: "GENERATING",
    label: `${agent.shortName} analisando portfólio...`,
  };

  const ai = getGeminiClient();
  type TurnPart =
    | { text: string }
    | { fileData: { fileUri: string; mimeType: string } }
    | { functionCall: { name: string; args?: Record<string, unknown> } }
    | { functionResponse: { name: string; response: Record<string, unknown> } };

  const contents: Array<{ role: "user" | "model"; parts: TurnPart[] }> = [
    { role: "user", parts: userParts },
  ];

  let fullText = "";
  let tokenUsage: PortfolioTokenUsageDTO | null = null;
  const rawProposals: Array<Record<string, unknown>> = [];
  let activeCanvaDesignId = thread.canvaDesignId;

  for (let round = 0; round < 3; round++) {
    const stream = await ai.models.generateContentStream({
      model: modelName,
      contents,
      config: {
        ...(context.geminiCacheName
          ? { cachedContent: context.geminiCacheName }
          : { systemInstruction: agent.systemPrompt }),
        ...(canvaTools ? { tools: canvaTools } : {}),
      },
    });

    const roundCalls: Array<{ name: string; args: Record<string, unknown> }> = [];

    for await (const chunk of stream) {
      if (params.signal?.aborted) {
        break;
      }

      if (chunk.text) {
        fullText += chunk.text;
        yield { type: "delta", text: chunk.text };
      }

      if (chunk.functionCalls?.length) {
        for (const call of chunk.functionCalls) {
          if (call.name) {
            roundCalls.push({
              name: call.name,
              args: (call.args as Record<string, unknown>) ?? {},
            });
          }
        }
      }

      if (chunk.usageMetadata) {
        tokenUsage = {
          promptTokens: chunk.usageMetadata.promptTokenCount ?? 0,
          outputTokens: chunk.usageMetadata.candidatesTokenCount ?? 0,
          cachedTokens: chunk.usageMetadata.cachedContentTokenCount ?? 0,
          totalTokens: chunk.usageMetadata.totalTokenCount ?? 0,
        };
      }
    }

    const executableCalls = roundCalls.filter(
      (c) => c.name === "search_canva_designs" || c.name === "read_canva_design"
    );
    const proposalCalls = roundCalls.filter(
      (c) => c.name === "propose_canva_edit"
    );
    for (const p of proposalCalls) {
      rawProposals.push(p.args);
    }

    if (executableCalls.length === 0 || params.signal?.aborted) {
      break;
    }

    contents.push({
      role: "model",
      parts: executableCalls.map((c) => ({
        functionCall: { name: c.name, args: c.args },
      })),
    });

    const responseParts: TurnPart[] = [];
    for (const call of executableCalls) {
      if (call.name === "search_canva_designs") {
        yield {
          type: "status",
          stage: "READING_CANVA",
          label: "Buscando designs na conta Canva da equipe...",
        };
        try {
          const designs = await searchCanvaDesigns({
            teamId: params.teamId,
            query: typeof call.args.query === "string" ? call.args.query : undefined,
          });
          responseParts.push({
            functionResponse: {
              name: call.name,
              response: { designs },
            },
          });
        } catch (err) {
          responseParts.push({
            functionResponse: {
              name: call.name,
              response: {
                error:
                  err instanceof Error
                    ? err.message
                    : "Falha ao buscar designs no Canva.",
              },
            },
          });
        }
      } else if (call.name === "read_canva_design") {
        const targetDesignId = String(call.args.designId ?? "").trim();
        yield {
          type: "status",
          stage: "READING_CANVA",
          label: "Lendo páginas e conteúdo do design no Canva...",
        };
        try {
          const read = await readCanvaDesignSnapshot({
            teamId: params.teamId,
            designId: targetDesignId,
            pages: Array.isArray(call.args.pages)
              ? call.args.pages.map(Number).filter((n) => n >= 1)
              : undefined,
          });
          activeCanvaDesignId = targetDesignId;
          await prisma.portfolioThread.update({
            where: { id: thread.id },
            data: {
              sourceType: "CANVA",
              canvaDesignId: targetDesignId,
              canvaDesignTitle: read.snapshot.title,
              canvaDesignUrl: `https://www.canva.com/design/${targetDesignId}/edit`,
              canvaSnapshotJson: JSON.parse(JSON.stringify(read.snapshot)),
              lastCanvaSyncedAt: new Date(),
            },
          });
          responseParts.push({
            functionResponse: {
              name: call.name,
              response: { snapshot: read.snapshot },
            },
          });
        } catch (err) {
          responseParts.push({
            functionResponse: {
              name: call.name,
              response: {
                error:
                  err instanceof Error
                    ? err.message
                    : "Falha ao ler design no Canva.",
              },
            },
          });
        }
      }
    }

    contents.push({ role: "user", parts: responseParts });
    yield {
      type: "status",
      stage: "GENERATING",
      label: `${agent.shortName} processando dados do Canva...`,
    };
  }

  const finalContent =
    fullText.trim() ||
    (rawProposals.length > 0
      ? "Gerei sugestões de alteração direta no Canva abaixo para sua revisão antes de aplicar."
      : "Análise concluída.");

  const assistantMsg = await prisma.portfolioMessage.create({
    data: {
      threadId: thread.id,
      role: "ASSISTANT",
      content: finalContent,
      referencedPages: params.referencedPages,
      modelUsed: modelName,
      tokenUsage: tokenUsage ? JSON.parse(JSON.stringify(tokenUsage)) : undefined,
      latencyMs: Date.now() - startedAt,
    },
  });

  const savedProposals: CanvaEditProposalDTO[] = [];
  if (activeCanvaDesignId) {
    for (const raw of rawProposals) {
      const parsed = proposeCanvaEditToolSchema.safeParse(raw);
      if (!parsed.success) continue;

      const created = await prisma.canvaEditProposal.create({
        data: {
          teamId: params.teamId,
          threadId: thread.id,
          messageId: assistantMsg.id,
          canvaDesignId: activeCanvaDesignId,
          pageIndex: parsed.data.pageIndex,
          elementId: parsed.data.elementId,
          operationType: parsed.data.operationType,
          originalText: parsed.data.originalText,
          proposedText: parsed.data.proposedText,
          payload: parsed.data.payload
            ? JSON.parse(JSON.stringify(parsed.data.payload))
            : undefined,
          reason: parsed.data.reason,
          status: "PENDING",
        },
      });

      const dto: CanvaEditProposalDTO = {
        id: created.id,
        threadId: created.threadId,
        messageId: created.messageId,
        canvaDesignId: created.canvaDesignId,
        pageIndex: created.pageIndex,
        elementId: created.elementId,
        operationType: created.operationType,
        originalText: created.originalText,
        proposedText: created.proposedText,
        payload: (created.payload as Record<string, unknown> | null) ?? null,
        reason: created.reason,
        status: created.status,
        appliedByName: null,
        appliedAt: null,
        errorMessage: null,
        createdAt: created.createdAt.toISOString(),
      };
      savedProposals.push(dto);
      yield { type: "proposal", proposal: dto };
    }
  }

  const messageDto: PortfolioMessageDTO = {
    id: assistantMsg.id,
    threadId: assistantMsg.threadId,
    role: assistantMsg.role,
    content: assistantMsg.content,
    referencedPages: assistantMsg.referencedPages,
    authorUserId: null,
    authorName: agent.shortName,
    modelUsed: assistantMsg.modelUsed,
    tokenUsage,
    latencyMs: assistantMsg.latencyMs,
    editProposals: savedProposals,
    createdAt: assistantMsg.createdAt.toISOString(),
  };

  yield { type: "done", message: messageDto };
}

export async function generateStructuredScorecard(params: {
  threadId: string;
  teamId: string;
  userId: string;
  focusNote?: string;
}): Promise<PortfolioEvaluationDTO> {
  const thread = await prisma.portfolioThread.findFirst({
    where: { id: params.threadId, teamId: params.teamId },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 12,
      },
    },
  });

  if (!thread) {
    throw new Error("Conversa não encontrada para esta equipe.");
  }

  const agent = getPortfolioAgent(thread.category as PortfolioCategory);
  const modelName = selectPortfolioModel("SCORECARD");

  const context = await syncCategoryContextForGemini({
    teamId: params.teamId,
    category: thread.category,
    season: thread.season,
    modelName,
    systemInstruction: agent.systemPrompt,
  });

  let fallbackPdfUri: string | null = null;
  if (thread.sourceType === "PDF_UPLOAD" && thread.fallbackPdfStoragePath) {
    fallbackPdfUri = await ensureThreadFallbackPdfSynced({
      threadId: thread.id,
      storagePath: thread.fallbackPdfStoragePath,
      currentUri: thread.fallbackPdfGeminiUri,
      currentExpiresAt: thread.fallbackPdfGeminiExpiresAt,
      title: thread.title,
    });
  }

  const snapshot = (thread.canvaSnapshotJson as CanvaSnapshotDTO | null) ?? null;
  const portfolioBlock = wrapPortfolioContentForPrompt({
    sourceType: thread.sourceType,
    snapshot,
    referencedPages: [],
    fallbackPdfVersion: thread.fallbackPdfVersion,
    hasFallbackPdf: Boolean(thread.fallbackPdfStoragePath),
  });

  const parts: Array<
    { text: string } | { fileData: { fileUri: string; mimeType: string } }
  > = [];

  if (!context.geminiCacheName) {
    for (const f of context.files) {
      parts.push({ fileData: { fileUri: f.geminiFileUri, mimeType: f.mimeType } });
    }
  }
  if (fallbackPdfUri) {
    parts.push({ fileData: { fileUri: fallbackPdfUri, mimeType: "application/pdf" } });
  }

  const recentConversation = [...thread.messages]
    .reverse()
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n\n");

  const focusInstruction = params.focusNote?.trim()
    ? `\nFoco adicional solicitado pela equipe: ${params.focusNote.trim()}\n`
    : "";

  parts.push({
    text: `${portfolioBlock}\n\n${recentConversation ? `Contexto da conversa até agora:\n${recentConversation}\n\n` : ""}${focusInstruction}Gere um Scorecard estruturado completo em JSON estrito conforme os critérios da rubrica oficial ativa desta disciplina. Retorne SOMENTE JSON válido no formato:\n{"totalScore": number, "maxScore": number, "criteriaBreakdown": [{"code": string, "title": string, "score": number, "maxScore": number, "evidencePages": number[], "strengths": string[], "gaps": string[]}], "priorityActions": [{"priority": "HIGH"|"MEDIUM"|"LOW", "page": number, "action": string, "expectedGain": string}]}`,
  });

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: modelName,
    contents: [{ role: "user", parts }],
    config: {
      ...(context.geminiCacheName
        ? { cachedContent: context.geminiCacheName }
        : { systemInstruction: agent.systemPrompt }),
      responseMimeType: "application/json",
    },
  });

  const rawText = response.text?.trim() || "{}";
  const parsedJson = JSON.parse(rawText) as unknown;
  const validated: StructuredScorecardOutput =
    structuredScorecardSchema.parse(parsedJson);

  const versionLabel =
    thread.sourceType === "PDF_UPLOAD"
      ? thread.fallbackPdfStoragePath
        ? `PDF v${thread.fallbackPdfVersion}`
        : `Análise via Chat ${new Date().toLocaleDateString("pt-BR")}`
      : `Canva sync ${
          thread.lastCanvaSyncedAt
            ? thread.lastCanvaSyncedAt.toLocaleDateString("pt-BR")
            : new Date().toLocaleDateString("pt-BR")
        }`;

  const summaryLines = [
    `**Análise salva na tabela (${versionLabel})**`,
    `Pontuação: **${validated.totalScore.toFixed(1)} / ${validated.maxScore.toFixed(0)} pts**`,
    "",
    ...validated.criteriaBreakdown.map(
      (c) => `- **${c.code} (${c.title})**: ${c.score}/${c.maxScore}`
    ),
    ...(validated.priorityActions.length > 0
      ? [
          "",
          "**Prioridades imediatas:**",
          ...validated.priorityActions
            .slice(0, 4)
            .map((a) => `- [${a.priority}] ${a.action} (${a.expectedGain})`),
        ]
      : []),
    "",
    "Abra a aba **Scorecard** acima para ver todos os detalhes ou exportar em PDF.",
  ].join("\n");

  const assistantMsg = await prisma.portfolioMessage.create({
    data: {
      threadId: thread.id,
      role: "ASSISTANT",
      content: summaryLines,
      modelUsed: modelName,
    },
  });

  const created = await prisma.portfolioEvaluation.create({
    data: {
      teamId: params.teamId,
      threadId: thread.id,
      messageId: assistantMsg.id,
      category: thread.category,
      portfolioVersionLabel: versionLabel,
      totalScore: validated.totalScore,
      maxScore: validated.maxScore,
      criteriaBreakdown: JSON.parse(JSON.stringify(validated.criteriaBreakdown)),
      priorityActions: JSON.parse(JSON.stringify(validated.priorityActions)),
      createdByUserId: params.userId,
    },
    include: { createdBy: { select: { name: true } } },
  });

  return {
    id: created.id,
    threadId: created.threadId,
    messageId: created.messageId,
    category: created.category,
    portfolioVersionLabel: created.portfolioVersionLabel,
    totalScore: created.totalScore,
    maxScore: created.maxScore,
    criteriaBreakdown: validated.criteriaBreakdown,
    priorityActions: validated.priorityActions,
    createdByName: created.createdBy?.name ?? null,
    createdAt: created.createdAt.toISOString(),
  };
}
