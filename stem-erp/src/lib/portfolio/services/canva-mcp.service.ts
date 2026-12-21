import { createHash, randomBytes } from "crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/portfolio/crypto";
import type {
  CanvaDesignSummaryDTO,
  CanvaSnapshotDTO,
  CanvaSnapshotPageDTO,
} from "@/types/portfolio";

const CANVA_AUTH_URL = "https://www.canva.com/api/oauth/authorize";
const CANVA_TOKEN_URL = "https://api.canva.com/rest/v1/oauth/token";
const CANVA_REST_API_BASE = "https://api.canva.com/rest/v1";
const CANVA_MCP_URL =
  process.env.CANVA_MCP_SERVER_URL?.trim() || "https://mcp.canva.com/mcp";
const CANVA_SCOPES =
  "design:content:read design:content:write design:meta:read asset:read";
const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000;

export class CanvaReconnectRequiredError extends Error {
  readonly code = "CANVA_RECONNECT_REQUIRED";
  constructor(
    message = "A conexão com o Canva expirou ou foi revogada. Solicite ao Técnico da Equipe que reconecte a conta."
  ) {
    super(message);
    this.name = "CanvaReconnectRequiredError";
  }
}

export function generatePkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
  state: string;
} {
  const codeVerifier = randomBytes(48).toString("base64url");
  const codeChallenge = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  const state = randomBytes(24).toString("hex");
  return { codeVerifier, codeChallenge, state };
}

export function buildCanvaAuthorizeUrl(params: {
  state: string;
  codeChallenge: string;
}): string {
  const clientId = process.env.CANVA_CLIENT_ID?.trim();
  const redirectUri = process.env.CANVA_REDIRECT_URI?.trim();

  if (!clientId || !redirectUri) {
    throw new Error(
      "Integração Canva não configurada. Defina CANVA_CLIENT_ID e CANVA_REDIRECT_URI."
    );
  }

  const url = new URL(CANVA_AUTH_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("scope", CANVA_SCOPES);
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

export async function exchangeCanvaAuthorizationCode(params: {
  code: string;
  codeVerifier: string;
}): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  scopes: string;
}> {
  const clientId = process.env.CANVA_CLIENT_ID?.trim();
  const clientSecret = process.env.CANVA_CLIENT_SECRET?.trim();
  const redirectUri = process.env.CANVA_REDIRECT_URI?.trim();

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("Credenciais OAuth do Canva incompletas no servidor.");
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: params.code,
    code_verifier: params.codeVerifier,
    redirect_uri: redirectUri,
  });

  const res = await fetch(CANVA_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Falha ao trocar código OAuth do Canva (${res.status}): ${errText.slice(0, 200)}`
    );
  }

  const data = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    scope?: string;
  };

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: new Date(Date.now() + (data.expires_in ?? 3600) * 1000),
    scopes: data.scope ?? CANVA_SCOPES,
  };
}

function teamLockKeyInt(teamId: string): number {
  const hash = createHash("sha256").update(`canva-oauth:${teamId}`).digest();
  return hash.readInt32BE(0);
}

/**
 * Obtém access token válido da equipe, usando PostgreSQL Advisory Lock
 * para serializar refresh concorrente (evitando invalidação por token rotation).
 */
export async function getValidCanvaAccessToken(teamId: string): Promise<string> {
  const existing = await prisma.canvaConnection.findUnique({
    where: { teamId },
  });

  if (!existing) {
    throw new CanvaReconnectRequiredError(
      "Nenhuma conta Canva conectada para esta equipe."
    );
  }

  if (existing.expiresAt.getTime() > Date.now() + TOKEN_REFRESH_MARGIN_MS) {
    return decryptSecret(existing.accessTokenEncrypted);
  }

  const lockKey = teamLockKeyInt(teamId);

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;

    const fresh = await tx.canvaConnection.findUnique({ where: { teamId } });
    if (!fresh) {
      throw new CanvaReconnectRequiredError();
    }

    if (fresh.expiresAt.getTime() > Date.now() + TOKEN_REFRESH_MARGIN_MS) {
      return decryptSecret(fresh.accessTokenEncrypted);
    }

    const clientId = process.env.CANVA_CLIENT_ID?.trim();
    const clientSecret = process.env.CANVA_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      throw new CanvaReconnectRequiredError(
        "Credenciais OAuth do Canva não configuradas no servidor."
      );
    }

    const refreshToken = decryptSecret(fresh.refreshTokenEncrypted);
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    });

    const res = await fetch(CANVA_TOKEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });

    if (!res.ok) {
      throw new CanvaReconnectRequiredError();
    }

    const data = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
    };

    const nextRefresh = data.refresh_token ?? refreshToken;
    await tx.canvaConnection.update({
      where: { teamId },
      data: {
        accessTokenEncrypted: encryptSecret(data.access_token),
        refreshTokenEncrypted: encryptSecret(nextRefresh),
        expiresAt: new Date(Date.now() + (data.expires_in ?? 3600) * 1000),
      },
    });

    return data.access_token;
  });
}

async function fetchCanvaRestJson<T>(
  teamId: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  const accessToken = await getValidCanvaAccessToken(teamId);
  const res = await fetch(`${CANVA_REST_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new CanvaReconnectRequiredError();
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Erro na API do Canva (${res.status}): ${errText.slice(0, 220)}`
    );
  }

  return (await res.json()) as T;
}

async function withCanvaMcpClient<T>(
  teamId: string,
  handler: (client: Client) => Promise<T>
): Promise<T> {
  const accessToken = await getValidCanvaAccessToken(teamId);
  const transport = new StreamableHTTPClientTransport(new URL(CANVA_MCP_URL), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });

  const client = new Client(
    { name: "eden-portfolio-client", version: "1.0.0" },
    { capabilities: {} }
  );

  await client.connect(transport);
  try {
    return await handler(client);
  } finally {
    await client.close().catch(() => undefined);
  }
}

function parseMcpJsonContent(result: unknown): Record<string, unknown> {
  const res = result as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const textChunk = res?.content?.find((c) => c.type === "text")?.text;
  if (!textChunk) return {};
  try {
    return JSON.parse(textChunk) as Record<string, unknown>;
  } catch {
    return { rawText: textChunk };
  }
}

/**
 * Busca designs diretamente pela Canva Connect REST API oficial (`GET /rest/v1/designs`).
 */
export async function searchCanvaDesigns(params: {
  teamId: string;
  query?: string;
}): Promise<CanvaDesignSummaryDTO[]> {
  const qs = new URLSearchParams({
    ownership: "any",
    sort_by: "modified_descending",
  });
  if (params.query?.trim()) {
    qs.set("query", params.query.trim());
  }

  const data = await fetchCanvaRestJson<{
    items?: Array<{
      id?: string;
      title?: string;
      page_count?: number;
      urls?: { edit_url?: string; view_url?: string };
      thumbnail?: { url?: string };
    }>;
  }>(params.teamId, `/designs?${qs.toString()}`);

  const items = Array.isArray(data.items) ? data.items : [];
  return items
    .filter((item) => Boolean(item.id))
    .map((item) => ({
      id: String(item.id),
      title: String(item.title || "Design sem título"),
      url: String(
        item.urls?.edit_url ??
          item.urls?.view_url ??
          `https://www.canva.com/design/${String(item.id)}/edit`
      ),
      thumbnailUrl:
        typeof item.thumbnail?.url === "string" ? item.thumbnail.url : null,
      pageCount: Number(item.page_count ?? 1),
    }));
}

/**
 * Lê o design tentando primeiro Canva MCP (para elementos textuais + transação de edição)
 * e caindo automaticamente para Canva Connect REST API (`/designs/:id` + `/pages`) se o MCP não aceitar o token REST.
 */
export async function readCanvaDesignSnapshot(params: {
  teamId: string;
  designId: string;
  openTransaction?: boolean;
  pages?: number[];
}): Promise<{ snapshot: CanvaSnapshotDTO; transactionId: string | null }> {
  try {
    return await withCanvaMcpClient(params.teamId, async (client) => {
      const result = await client.callTool({
        name: "read-design",
        arguments: {
          design_id: params.designId,
          ...(params.openTransaction ? { open_transaction: true } : {}),
          ...(params.pages?.length ? { pages: params.pages } : {}),
        },
      });

      const parsed = parseMcpJsonContent(result);
      const rawPages = Array.isArray(parsed.pages)
        ? (parsed.pages as Array<Record<string, unknown>>)
        : [];

      const pages: CanvaSnapshotPageDTO[] = rawPages.map((page, idx) => {
        const rawElements = Array.isArray(page.elements)
          ? (page.elements as Array<Record<string, unknown>>)
          : [];
        const elements = rawElements.map((el, elIdx) => ({
          elementId: String(el.id ?? `el_${idx + 1}_${elIdx + 1}`),
          text: String(el.text ?? el.content ?? ""),
          kind: typeof el.type === "string" ? el.type : undefined,
        }));
        return {
          pageIndex: Number(page.index ?? idx + 1),
          thumbnailUrl:
            typeof page.thumbnail_url === "string" ? page.thumbnail_url : null,
          textSummary: elements
            .map((e) => e.text)
            .filter(Boolean)
            .join(" ")
            .slice(0, 600),
          elements,
        };
      });

      return {
        snapshot: {
          designId: params.designId,
          title: String(parsed.title ?? "Portfólio Canva"),
          pageCount: pages.length || Number(parsed.page_count ?? 1),
          syncedAt: new Date().toISOString(),
          pages,
        },
        transactionId:
          typeof parsed.transaction_id === "string"
            ? parsed.transaction_id
            : null,
      };
    });
  } catch (mcpErr) {
    if (mcpErr instanceof CanvaReconnectRequiredError) {
      throw mcpErr;
    }

    // Fallback oficial: Canva Connect REST API (/designs/:id + /designs/:id/pages)
    const meta = await fetchCanvaRestJson<{
      design?: {
        id?: string;
        title?: string;
        page_count?: number;
        thumbnail?: { url?: string };
      };
    }>(params.teamId, `/designs/${encodeURIComponent(params.designId)}`);

    const pagesData = await fetchCanvaRestJson<{
      items?: Array<{
        index?: number;
        thumbnail?: { url?: string };
      }>;
    }>(
      params.teamId,
      `/designs/${encodeURIComponent(params.designId)}/pages?limit=50`
    ).catch(() => ({ items: [] }));

    const pageItems = Array.isArray(pagesData.items) ? pagesData.items : [];
    const pages: CanvaSnapshotPageDTO[] =
      pageItems.length > 0
        ? pageItems.map((p, idx) => ({
            pageIndex: Number(p.index ?? idx + 1),
            thumbnailUrl:
              typeof p.thumbnail?.url === "string" ? p.thumbnail.url : null,
            textSummary: "",
            elements: [],
          }))
        : [
            {
              pageIndex: 1,
              thumbnailUrl: meta.design?.thumbnail?.url ?? null,
              textSummary: "",
              elements: [],
            },
          ];

    return {
      snapshot: {
        designId: params.designId,
        title: String(meta.design?.title ?? "Portfólio Canva"),
        pageCount: Number(meta.design?.page_count ?? pages.length),
        syncedAt: new Date().toISOString(),
        pages,
      },
      transactionId: null,
    };
  }
}

export async function executeCanvaDesignEdit(params: {
  teamId: string;
  designId: string;
  transactionId: string;
  elementId: string;
  operationType: string;
  proposedText: string;
  payload?: Record<string, unknown> | null;
}): Promise<{ updatedThumbnailUrl: string | null }> {
  return withCanvaMcpClient(params.teamId, async (client) => {
    const result = await client.callTool({
      name: "edit-design",
      arguments: {
        design_id: params.designId,
        transaction_id: params.transactionId,
        operations: [
          {
            type: params.operationType,
            element_id: params.elementId,
            text: params.proposedText,
            ...(params.payload ?? {}),
          },
        ],
        commit: true,
      },
    });

    const parsed = parseMcpJsonContent(result);
    return {
      updatedThumbnailUrl:
        typeof parsed.thumbnail_url === "string" ? parsed.thumbnail_url : null,
    };
  });
}
