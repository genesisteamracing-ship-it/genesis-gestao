import type {
  ContextDocType,
  PaginatedResultDTO,
  PortfolioCategory,
  PortfolioContextDocumentDTO,
} from "@/types/portfolio";

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & T;
  if (!response.ok) {
    throw new Error(data.error || `Erro na requisição (${response.status}).`);
  }
  return data;
}

export async function computeFileSha256Hex(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function listContextDocuments(params: {
  category?: PortfolioCategory;
  docType?: ContextDocType;
  season?: string;
  isActive?: boolean;
  search?: string;
  page?: number;
}): Promise<PaginatedResultDTO<PortfolioContextDocumentDTO>> {
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  if (params.docType) query.set("docType", params.docType);
  if (params.season) query.set("season", params.season);
  if (params.isActive !== undefined) query.set("isActive", String(params.isActive));
  if (params.search) query.set("search", params.search);
  query.set("page", String(params.page ?? 1));

  const res = await fetch(`/api/portfolio/context?${query.toString()}`, {
    cache: "no-store",
  });
  return parseJsonOrThrow(res);
}

import { PDF_MIME_TYPE, XLSX_MIME_TYPE } from "@/lib/portfolio/schemas";

function resolveContextFileMimeType(file: File): string {
  if (file.type === PDF_MIME_TYPE || file.type === XLSX_MIME_TYPE) {
    return file.type;
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".xlsx")) return XLSX_MIME_TYPE;
  return PDF_MIME_TYPE;
}

export async function uploadAndCreateContextDocument(params: {
  file: File;
  title: string;
  category: PortfolioCategory;
  docType: ContextDocType;
  season: string;
  isGlobal?: boolean;
}): Promise<PortfolioContextDocumentDTO> {
  const mimeType = resolveContextFileMimeType(params.file);

  const signedRes = await fetch("/api/portfolio/context/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: params.file.name,
      mimeType,
      fileSizeBytes: params.file.size,
      category: params.category,
      isGlobal: Boolean(params.isGlobal),
    }),
  });
  const signed = await parseJsonOrThrow<{
    uploadUrl: string;
    storagePath: string;
  }>(signedRes);

  const putRes = await fetch(signed.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": mimeType },
    body: params.file,
  });
  if (!putRes.ok) {
    throw new Error("Falha ao enviar o arquivo diretamente para o Storage.");
  }

  const sha256Hash = await computeFileSha256Hex(params.file);

  const createRes = await fetch("/api/portfolio/context", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: params.title,
      category: params.category,
      docType: params.docType,
      season: params.season,
      storagePath: signed.storagePath,
      mimeType,
      fileSizeBytes: params.file.size,
      sha256Hash,
      isGlobal: Boolean(params.isGlobal),
    }),
  });

  const data = await parseJsonOrThrow<{ document: PortfolioContextDocumentDTO }>(
    createRes
  );
  return data.document;
}

export async function toggleContextDocumentActive(
  docId: string,
  isActive: boolean
): Promise<PortfolioContextDocumentDTO> {
  const res = await fetch(`/api/portfolio/context/${docId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isActive }),
  });
  const data = await parseJsonOrThrow<{ document: PortfolioContextDocumentDTO }>(
    res
  );
  return data.document;
}

export async function deleteContextDocument(docId: string): Promise<void> {
  const res = await fetch(`/api/portfolio/context/${docId}`, {
    method: "DELETE",
  });
  await parseJsonOrThrow(res);
}
