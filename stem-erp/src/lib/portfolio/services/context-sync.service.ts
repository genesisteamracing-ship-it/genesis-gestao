import { createHash } from "crypto";
import * as XLSX from "xlsx";
import { GoogleGenAI } from "@google/genai";
import type { PortfolioCategory, ContextDocType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { downloadPortfolioFileBuffer } from "@/lib/portfolio/storage";
import { XLSX_MIME_TYPE } from "@/lib/portfolio/schemas";

export function convertXlsxBufferToStructuredText(
  buffer: Buffer,
  title: string
): string {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sections: string[] = [`# Planilha de Contexto: ${title}`];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false }).trim();
    if (!csv) continue;
    sections.push(`\n## Aba: ${sheetName}\n${csv}`);
  }

  return sections.join("\n").trim();
}

export function resolveGeminiUploadPayload(params: {
  buffer: Buffer;
  mimeType: string;
  title: string;
}): { buffer: Buffer; mimeType: string } {
  if (params.mimeType === XLSX_MIME_TYPE) {
    const text = convertXlsxBufferToStructuredText(params.buffer, params.title);
    return {
      buffer: Buffer.from(text, "utf8"),
      mimeType: "text/plain",
    };
  }
  return { buffer: params.buffer, mimeType: params.mimeType };
}

const GEMINI_FILE_TTL_MS = 48 * 60 * 60 * 1000;
const GEMINI_REFRESH_MARGIN_MS = 60 * 60 * 1000; // 1 hora
const CACHE_TOKEN_THRESHOLD_BYTES = 12 * 1024 * 1024; // heurística ~32k+ tokens

export interface SyncedContextFile {
  docId: string;
  title: string;
  docType: ContextDocType;
  geminiFileUri: string;
  mimeType: string;
}

export interface ResolvedCategoryContext {
  files: SyncedContextFile[];
  contextHash: string;
  hasActiveRubric: boolean;
  missingDocTypes: ContextDocType[];
  geminiCacheName: string | null;
}

export function isGeminiFileExpiringSoon(
  expiresAt: Date | null | undefined,
  nowMs: number = Date.now(),
  marginMs: number = GEMINI_REFRESH_MARGIN_MS
): boolean {
  if (!expiresAt) return true;
  return expiresAt.getTime() - nowMs <= marginMs;
}

export function computeContextHash(
  docs: ReadonlyArray<{ id: string; sha256Hash: string }>
): string {
  const canonical = [...docs]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((d) => `${d.id}:${d.sha256Hash}`)
    .join("|");
  return createHash("sha256").update(canonical).digest("hex");
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY não configurada no servidor. Defina a variável de ambiente para habilitar os agentes."
    );
  }
  return new GoogleGenAI({ apiKey });
}

export async function uploadPdfBufferToGeminiFiles(params: {
  buffer: Buffer;
  displayName: string;
  mimeType?: string;
}): Promise<{ uri: string; name: string; expiresAt: Date }> {
  const ai = getGeminiClient();
  const mimeType = params.mimeType ?? "application/pdf";
  const blob = new Blob([new Uint8Array(params.buffer)], { type: mimeType });

  const uploaded = await ai.files.upload({
    file: blob,
    config: {
      mimeType,
      displayName: params.displayName,
    },
  });

  if (!uploaded.uri || !uploaded.name) {
    throw new Error("A Gemini Files API não retornou URI/name válidos.");
  }

  const expiresAt = uploaded.expirationTime
    ? new Date(uploaded.expirationTime)
    : new Date(Date.now() + GEMINI_FILE_TTL_MS);

  return {
    uri: uploaded.uri,
    name: uploaded.name,
    expiresAt,
  };
}

export async function invalidatePortfolioContextCache(params: {
  teamId: string | null;
  category: PortfolioCategory;
  season?: string;
}): Promise<void> {
  if (params.teamId === null) {
    await prisma.portfolioContextCache.deleteMany({
      where: {
        category: params.category,
        ...(params.season ? { season: params.season } : {}),
      },
    });
    return;
  }

  await prisma.portfolioContextCache.deleteMany({
    where: {
      teamId: params.teamId,
      category: params.category,
      ...(params.season ? { season: params.season } : {}),
    },
  });
}

export async function getCategoryContextStatus(params: {
  teamId: string;
  category: PortfolioCategory;
  season: string;
}): Promise<{
  hasActiveRubric: boolean;
  activeDocsCount: number;
  missingDocTypes: ContextDocType[];
}> {
  const docs = await prisma.portfolioContextDocument.findMany({
    where: {
      category: params.category,
      season: params.season,
      isActive: true,
      OR: [{ teamId: null }, { teamId: params.teamId }],
    },
    select: { docType: true },
  });

  const types = new Set(docs.map((d) => d.docType));
  const recommended: ContextDocType[] = ["RUBRIC", "REGULATION", "BENCHMARK"];
  const missingDocTypes = recommended.filter((t) => !types.has(t));

  return {
    hasActiveRubric: types.has("RUBRIC"),
    activeDocsCount: docs.length,
    missingDocTypes,
  };
}

/**
 * Sincroniza todos os documentos ativos (globais + equipe) da categoria com a Gemini Files API
 * e reutiliza/cria Gemini Context Cache quando o volume justifica.
 */
export async function syncCategoryContextForGemini(params: {
  teamId: string;
  category: PortfolioCategory;
  season: string;
  modelName: string;
  systemInstruction: string;
}): Promise<ResolvedCategoryContext> {
  const docs = await prisma.portfolioContextDocument.findMany({
    where: {
      category: params.category,
      season: params.season,
      isActive: true,
      OR: [{ teamId: null }, { teamId: params.teamId }],
    },
    orderBy: [{ docType: "asc" }, { createdAt: "asc" }],
  });

  const types = new Set(docs.map((d) => d.docType));
  const recommended: ContextDocType[] = ["RUBRIC", "REGULATION", "BENCHMARK"];
  const missingDocTypes = recommended.filter((t) => !types.has(t));
  const contextHash = computeContextHash(docs);

  const syncedFiles: SyncedContextFile[] = [];
  let totalBytes = 0;

  for (const doc of docs) {
    totalBytes += doc.fileSizeBytes;
    const geminiMimeType =
      doc.mimeType === XLSX_MIME_TYPE ? "text/plain" : doc.mimeType;
    let uri = doc.geminiFileUri;

    if (!uri || isGeminiFileExpiringSoon(doc.geminiExpiresAt)) {
      const rawBuffer = await downloadPortfolioFileBuffer(doc.storagePath);
      const prepared = resolveGeminiUploadPayload({
        buffer: rawBuffer,
        mimeType: doc.mimeType,
        title: doc.title,
      });
      const uploaded = await uploadPdfBufferToGeminiFiles({
        buffer: prepared.buffer,
        displayName: `${doc.category}_${doc.docType}_${doc.title}`,
        mimeType: prepared.mimeType,
      });

      uri = uploaded.uri;
      await prisma.portfolioContextDocument.update({
        where: { id: doc.id },
        data: {
          geminiFileUri: uploaded.uri,
          geminiFileName: uploaded.name,
          geminiExpiresAt: uploaded.expiresAt,
        },
      });
    }

    syncedFiles.push({
      docId: doc.id,
      title: doc.title,
      docType: doc.docType,
      geminiFileUri: uri,
      mimeType: geminiMimeType,
    });
  }

  let geminiCacheName: string | null = null;

  if (syncedFiles.length > 0 && totalBytes >= CACHE_TOKEN_THRESHOLD_BYTES) {
    const existingCache = await prisma.portfolioContextCache.findUnique({
      where: {
        teamId_category_season: {
          teamId: params.teamId,
          category: params.category,
          season: params.season,
        },
      },
    });

    const isCacheValid =
      existingCache &&
      existingCache.contextHash === contextHash &&
      existingCache.modelName === params.modelName &&
      existingCache.expiresAt.getTime() > Date.now() + 5 * 60 * 1000;

    if (isCacheValid) {
      geminiCacheName = existingCache.geminiCacheName;
    } else {
      try {
        const ai = getGeminiClient();
        const created = await ai.caches.create({
          model: params.modelName,
          config: {
            ttl: "3600s",
            systemInstruction: params.systemInstruction,
            contents: [
              {
                role: "user",
                parts: syncedFiles.map((f) => ({
                  fileData: { fileUri: f.geminiFileUri, mimeType: f.mimeType },
                })),
              },
            ],
          },
        });

        if (created.name) {
          geminiCacheName = created.name;
          const expiresAt = created.expireTime
            ? new Date(created.expireTime)
            : new Date(Date.now() + 60 * 60 * 1000);
          await prisma.portfolioContextCache.upsert({
            where: {
              teamId_category_season: {
                teamId: params.teamId,
                category: params.category,
                season: params.season,
              },
            },
            create: {
              teamId: params.teamId,
              category: params.category,
              season: params.season,
              contextHash,
              geminiCacheName: created.name,
              modelName: params.modelName,
              tokenCount: created.usageMetadata?.totalTokenCount ?? 0,
              expiresAt,
            },
            update: {
              contextHash,
              geminiCacheName: created.name,
              modelName: params.modelName,
              tokenCount: created.usageMetadata?.totalTokenCount ?? 0,
              expiresAt,
            },
          });
        }
      } catch {
        // Fallback gracioso: segue injetando fileData direto sem cache
        geminiCacheName = null;
      }
    }
  }

  return {
    files: syncedFiles,
    contextHash,
    hasActiveRubric: types.has("RUBRIC"),
    missingDocTypes,
    geminiCacheName,
  };
}

export async function ensureThreadFallbackPdfSynced(params: {
  threadId: string;
  storagePath: string;
  currentUri: string | null;
  currentExpiresAt: Date | null;
  title: string;
}): Promise<string> {
  if (
    params.currentUri &&
    !isGeminiFileExpiringSoon(params.currentExpiresAt)
  ) {
    return params.currentUri;
  }

  const buffer = await downloadPortfolioFileBuffer(params.storagePath);
  const uploaded = await uploadPdfBufferToGeminiFiles({
    buffer,
    displayName: `portfolio_thread_${params.title}`,
  });

  await prisma.portfolioThread.update({
    where: { id: params.threadId },
    data: {
      fallbackPdfGeminiUri: uploaded.uri,
      fallbackPdfGeminiExpiresAt: uploaded.expiresAt,
    },
  });

  return uploaded.uri;
}
