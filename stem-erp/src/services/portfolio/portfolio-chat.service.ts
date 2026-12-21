import type {
  CanvaEditProposalDTO,
  CanvaSnapshotDTO,
  PaginatedResultDTO,
  PortfolioCategory,
  PortfolioChatSseEvent,
  PortfolioEvaluationDTO,
  PortfolioThreadDetailDTO,
  PortfolioThreadStatus,
  PortfolioThreadSummaryDTO,
} from "@/types/portfolio";

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & {
    error?: string;
    code?: string;
  };
  if (!res.ok) {
    const err = new Error(
      data.error || `Erro na requisição (${res.status}).`
    ) as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function listPortfolioThreads(params: {
  category?: PortfolioCategory;
  season?: string;
  status?: PortfolioThreadStatus;
  search?: string;
  page?: number;
}): Promise<PaginatedResultDTO<PortfolioThreadSummaryDTO>> {
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  if (params.season) query.set("season", params.season);
  if (params.status) query.set("status", params.status);
  if (params.search) query.set("search", params.search);
  query.set("page", String(params.page ?? 1));

  const res = await fetch(`/api/portfolio/threads?${query.toString()}`, {
    cache: "no-store",
  });
  return parseJsonOrThrow(res);
}

export async function uploadThreadPortfolioPdf(params: {
  file: File;
  category: PortfolioCategory;
}): Promise<string> {
  const signedRes = await fetch("/api/portfolio/threads/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: params.file.name,
      mimeType: params.file.type || "application/pdf",
      fileSizeBytes: params.file.size,
      category: params.category,
    }),
  });
  const signed = await parseJsonOrThrow<{
    uploadUrl: string;
    storagePath: string;
  }>(signedRes);

  const putRes = await fetch(signed.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": "application/pdf" },
    body: params.file,
  });
  if (!putRes.ok) {
    throw new Error("Falha ao enviar PDF do portfólio para o Storage.");
  }

  return signed.storagePath;
}

export async function createPortfolioThreadApi(payload: {
  title: string;
  category: PortfolioCategory;
  season: string;
  sourceType: "CANVA" | "PDF_UPLOAD";
  canvaDesignId?: string | null;
  canvaDesignTitle?: string | null;
  canvaDesignUrl?: string | null;
  fallbackPdfStoragePath?: string | null;
}): Promise<PortfolioThreadSummaryDTO> {
  const res = await fetch("/api/portfolio/threads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ thread: PortfolioThreadSummaryDTO }>(res);
  return data.thread;
}

export async function getPortfolioThreadDetail(
  threadId: string
): Promise<PortfolioThreadDetailDTO> {
  const res = await fetch(`/api/portfolio/threads/${threadId}`, {
    cache: "no-store",
  });
  const data = await parseJsonOrThrow<{ thread: PortfolioThreadDetailDTO }>(res);
  return data.thread;
}

export async function updatePortfolioThreadApi(
  threadId: string,
  payload: {
    status?: PortfolioThreadStatus;
    title?: string;
    fallbackPdfStoragePath?: string;
  }
): Promise<{ id: string; status: PortfolioThreadStatus; fallbackPdfVersion: number }> {
  const res = await fetch(`/api/portfolio/threads/${threadId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function syncThreadCanvaApi(threadId: string): Promise<{
  snapshot: CanvaSnapshotDTO;
  lastCanvaSyncedAt: string;
}> {
  const res = await fetch(`/api/portfolio/threads/${threadId}/sync-canva`, {
    method: "POST",
  });
  return parseJsonOrThrow(res);
}

export async function streamPortfolioMessage(params: {
  threadId: string;
  content: string;
  referencedPages: number[];
  mode?: "CHAT" | "DEEP_REVIEW";
  signal?: AbortSignal;
  onEvent: (event: PortfolioChatSseEvent) => void;
}): Promise<void> {
  const res = await fetch(
    `/api/portfolio/threads/${params.threadId}/messages`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: params.content,
        referencedPages: params.referencedPages,
        mode: params.mode ?? "CHAT",
      }),
      signal: params.signal,
    }
  );

  if (!res.ok || !res.body) {
    const errData = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
    };
    throw new Error(
      errData.error || `Erro ao enviar mensagem (${res.status}).`
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";

    for (const block of blocks) {
      const dataLine = block
        .split("\n")
        .find((line) => line.startsWith("data:"));
      if (!dataLine) continue;
      const rawJson = dataLine.slice(5).trim();
      if (!rawJson) continue;
      try {
        const parsed = JSON.parse(rawJson) as PortfolioChatSseEvent;
        params.onEvent(parsed);
      } catch {
        // ignora linhas malformadas / comentários ping
      }
    }
  }
}

export async function generateScorecardApi(
  threadId: string,
  focusNote?: string
): Promise<PortfolioEvaluationDTO> {
  const res = await fetch(`/api/portfolio/threads/${threadId}/evaluations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(focusNote ? { focusNote } : {}),
  });
  const data = await parseJsonOrThrow<{ evaluation: PortfolioEvaluationDTO }>(res);
  return data.evaluation;
}

export async function applyCanvaProposalApi(
  proposalId: string,
  editedProposedText?: string
): Promise<{
  proposal: CanvaEditProposalDTO;
  updatedThumbnailUrl: string | null;
}> {
  const res = await fetch(`/api/portfolio/edit-proposals/${proposalId}/apply`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ editedProposedText }),
  });
  return parseJsonOrThrow(res);
}

export async function rejectCanvaProposalApi(
  proposalId: string
): Promise<CanvaEditProposalDTO> {
  const res = await fetch(
    `/api/portfolio/edit-proposals/${proposalId}/reject`,
    { method: "POST" }
  );
  const data = await parseJsonOrThrow<{ proposal: CanvaEditProposalDTO }>(res);
  return data.proposal;
}
