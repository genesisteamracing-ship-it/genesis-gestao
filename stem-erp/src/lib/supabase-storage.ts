import { randomUUID } from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { UploadedEngineeringImageDTO } from "@/types/engineering";

export const ALLOWED_ENGINEERING_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedEngineeringImageMimeType =
  (typeof ALLOWED_ENGINEERING_IMAGE_MIME_TYPES)[number];

export const MAX_ENGINEERING_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TO_EXTENSION: Record<AllowedEngineeringImageMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type EngineeringStorageCategory = "wheels" | "bodies" | "wings" | "cars";

function getSupabaseStorageConfig(): {
  url: string;
  serviceRoleKey: string;
  bucket: string;
} {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket =
    process.env.SUPABASE_ENGINEERING_BUCKET?.trim() || "engineering-assets";

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Armazenamento de imagens não configurado. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no servidor."
    );
  }

  return { url, serviceRoleKey, bucket };
}

function createServerStorageClient(): {
  client: SupabaseClient;
  bucket: string;
} {
  const { url, serviceRoleKey, bucket } = getSupabaseStorageConfig();
  const client = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return { client, bucket };
}

export function isAllowedEngineeringImageMime(
  mimeType: string
): mimeType is AllowedEngineeringImageMimeType {
  return (ALLOWED_ENGINEERING_IMAGE_MIME_TYPES as readonly string[]).includes(
    mimeType
  );
}

export function buildEngineeringImagePath(params: {
  teamId: string;
  category: EngineeringStorageCategory;
  mimeType: AllowedEngineeringImageMimeType;
}): string {
  const ext = MIME_TO_EXTENSION[params.mimeType];
  return `${params.teamId}/${params.category}/${randomUUID()}.${ext}`;
}

export async function uploadEngineeringImage(params: {
  teamId: string;
  category: EngineeringStorageCategory;
  buffer: Buffer;
  mimeType: string;
}): Promise<UploadedEngineeringImageDTO> {
  if (!isAllowedEngineeringImageMime(params.mimeType)) {
    throw new Error(
      "Formato de imagem inválido. Envie apenas JPG, PNG ou WebP."
    );
  }

  if (params.buffer.byteLength === 0) {
    throw new Error("O arquivo de imagem enviado está vazio.");
  }

  if (params.buffer.byteLength > MAX_ENGINEERING_IMAGE_BYTES) {
    throw new Error("A imagem excede o limite máximo permitido de 5 MB.");
  }

  const { client, bucket } = createServerStorageClient();
  const imagePath = buildEngineeringImagePath({
    teamId: params.teamId,
    category: params.category,
    mimeType: params.mimeType,
  });

  const { error: uploadError } = await client.storage
    .from(bucket)
    .upload(imagePath, params.buffer, {
      contentType: params.mimeType,
      upsert: false,
      cacheControl: "31536000",
    });

  if (uploadError) {
    throw new Error(
      `Falha ao enviar imagem para o armazenamento externo: ${uploadError.message}`
    );
  }

  const { data: publicUrlData } = client.storage
    .from(bucket)
    .getPublicUrl(imagePath);

  if (!publicUrlData?.publicUrl) {
    throw new Error("Não foi possível gerar a URL pública da imagem enviada.");
  }

  return {
    imageUrl: publicUrlData.publicUrl,
    imagePath,
  };
}

export async function deleteEngineeringImage(
  imagePath: string | null | undefined
): Promise<void> {
  if (!imagePath || !imagePath.trim()) {
    return;
  }

  try {
    const { client, bucket } = createServerStorageClient();
    const { error } = await client.storage.from(bucket).remove([imagePath]);
    if (error) {
      console.error(
        `[engineering-storage] Falha ao remover imagem "${imagePath}":`,
        error.message
      );
    }
  } catch (error) {
    console.error(
      `[engineering-storage] Erro ao limpar imagem "${imagePath}":`,
      error instanceof Error ? error.message : String(error)
    );
  }
}
