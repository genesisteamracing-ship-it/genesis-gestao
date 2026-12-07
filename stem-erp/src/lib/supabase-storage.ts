import { randomUUID } from "crypto";
import sharp from "sharp";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { UploadedEngineeringImageDTO } from "@/types/engineering";

export const ALLOWED_ENGINEERING_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedEngineeringImageMimeType =
  (typeof ALLOWED_ENGINEERING_IMAGE_MIME_TYPES)[number];

/** Limite aceito na entrada (ex.: fotos direto da câmera do celular). */
export const MAX_ENGINEERING_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

/** Limite máximo garantido após conversão para WebP antes de enviar ao bucket. */
export const MAX_ENGINEERING_STORED_IMAGE_BYTES = 500 * 1024; // 500 KB

const WEBP_COMPRESSION_PROFILES: ReadonlyArray<{
  maxDimension: number;
  quality: number;
}> = [
  { maxDimension: 1280, quality: 80 },
  { maxDimension: 1280, quality: 70 },
  { maxDimension: 1024, quality: 65 },
  { maxDimension: 800, quality: 58 },
  { maxDimension: 640, quality: 50 },
];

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
}): string {
  return `${params.teamId}/${params.category}/${randomUUID()}.webp`;
}

/**
 * Converte a imagem de entrada (JPG, PNG ou WebP) para WebP otimizado,
 * corrigindo orientação EXIF, removendo metadados e garantindo tamanho <= 500 KB.
 */
export async function optimizeEngineeringImageToWebp(
  inputBuffer: Buffer,
  maxStoredBytes: number = MAX_ENGINEERING_STORED_IMAGE_BYTES
): Promise<Buffer> {
  if (inputBuffer.byteLength === 0) {
    throw new Error("O arquivo de imagem enviado está vazio.");
  }

  let lastOutput: Buffer | null = null;

  for (const profile of WEBP_COMPRESSION_PROFILES) {
    const output = await sharp(inputBuffer)
      .rotate()
      .resize({
        width: profile.maxDimension,
        height: profile.maxDimension,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({
        quality: profile.quality,
        effort: 5,
      })
      .toBuffer();

    lastOutput = output;
    if (output.byteLength <= maxStoredBytes) {
      return output;
    }
  }

  throw new Error(
    `Não foi possível comprimir a imagem para menos de ${Math.round(
      maxStoredBytes / 1024
    )} KB (menor tamanho atingido: ${Math.round(
      (lastOutput?.byteLength ?? 0) / 1024
    )} KB).`
  );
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
    throw new Error("A imagem excede o limite máximo de entrada de 10 MB.");
  }

  const webpBuffer = await optimizeEngineeringImageToWebp(params.buffer);

  const { client, bucket } = createServerStorageClient();
  const imagePath = buildEngineeringImagePath({
    teamId: params.teamId,
    category: params.category,
  });

  const { error: uploadError } = await client.storage
    .from(bucket)
    .upload(imagePath, webpBuffer, {
      contentType: "image/webp",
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
