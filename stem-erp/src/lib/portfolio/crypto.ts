import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;

function resolveEncryptionKey(explicitKeyHex?: string): Buffer {
  const raw = (
    explicitKeyHex ?? process.env.CANVA_TOKEN_ENCRYPTION_KEY ?? ""
  ).trim();

  if (!raw) {
    throw new Error(
      "CANVA_TOKEN_ENCRYPTION_KEY não configurada. Defina uma chave hex de 64 caracteres (32 bytes)."
    );
  }

  const isHex64 = /^[0-9a-fA-F]{64}$/.test(raw);
  const key = isHex64 ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");

  if (key.byteLength !== KEY_BYTES) {
    throw new Error(
      "CANVA_TOKEN_ENCRYPTION_KEY inválida: deve possuir exatamente 32 bytes (64 hex ou base64 equivalente)."
    );
  }

  return key;
}

/**
 * Criptografa texto sensível com AES-256-GCM no formato `iv:authTag:ciphertext` (base64).
 */
export function encryptSecret(
  plaintext: string,
  explicitKeyHex?: string
): string {
  const key = resolveEncryptionKey(explicitKeyHex);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

/**
 * Descriptografa payload produzido por `encryptSecret`.
 */
export function decryptSecret(
  payload: string,
  explicitKeyHex?: string
): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Payload criptografado inválido.");
  }

  const [ivB64, tagB64, cipherB64] = parts;
  const key = resolveEncryptionKey(explicitKeyHex);
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(cipherB64, "base64");

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}
