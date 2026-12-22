import { randomUUID } from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { PortfolioCategory } from "@/types/portfolio";

function getPortfolioStorageConfig(): {
  url: string;
  serviceRoleKey: string;
  bucket: string;
} {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket =
    process.env.SUPABASE_PORTFOLIO_BUCKET?.trim() || "portfolio-context";

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Storage do Módulo Portfólio não configurado. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  return { url, serviceRoleKey, bucket };
}

function createPortfolioStorageClient(): {
  client: SupabaseClient;
  bucket: string;
} {
  const { url, serviceRoleKey, bucket } = getPortfolioStorageConfig();
  const client = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return { client, bucket };
}

export function buildContextStoragePath(params: {
  teamId: string | null;
  category: PortfolioCategory;
  mimeType?: string;
}): string {
  const scope = params.teamId ? `teams/${params.teamId}` : "global";
  const ext =
    params.mimeType ===
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      ? "xlsx"
      : "pdf";
  return `${scope}/${params.category}/${randomUUID()}.${ext}`;
}

export function buildThreadPdfStoragePath(params: {
  teamId: string;
  category: PortfolioCategory;
}): string {
  return `threads/${params.teamId}/${params.category}/${randomUUID()}.pdf`;
}

export async function createPortfolioSignedUploadUrl(storagePath: string): Promise<{
  uploadUrl: string;
  token: string;
  storagePath: string;
}> {
  const { client, bucket } = createPortfolioStorageClient();
  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUploadUrl(storagePath);

  if (error || !data) {
    throw new Error(
      `Falha ao gerar Signed Upload URL no Supabase Storage: ${error?.message ?? "erro desconhecido"}`
    );
  }

  return {
    uploadUrl: data.signedUrl,
    token: data.token,
    storagePath: data.path,
  };
}

export async function downloadPortfolioFileBuffer(
  storagePath: string
): Promise<Buffer> {
  const { client, bucket } = createPortfolioStorageClient();
  const { data, error } = await client.storage.from(bucket).download(storagePath);

  if (error || !data) {
    throw new Error(
      `Falha ao baixar arquivo do bucket privado (${storagePath}): ${error?.message ?? "não encontrado"}`
    );
  }

  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function deletePortfolioStorageFile(
  storagePath: string
): Promise<void> {
  const { client, bucket } = createPortfolioStorageClient();
  const { error } = await client.storage.from(bucket).remove([storagePath]);

  if (error) {
    throw new Error(
      `Falha ao remover arquivo do Supabase Storage: ${error.message}`
    );
  }
}
