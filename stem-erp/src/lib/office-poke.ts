import { z } from "zod";

export const OFFICE_POKE_COOLDOWN_MS = 15_000;
export const OFFICE_POKE_HIGHLIGHT_DURATION_MS = 6_000;
export const OFFICE_POKE_POLL_INTERVAL_MS = 8_000;
export const OFFICE_POKE_MAX_BATCH = 20;

export const sendOfficePokeSchema = z.object({
  recipientId: z.string().trim().min(1, "Selecione um colega válido para cutucar."),
});

export const acknowledgeOfficePokesSchema = z.object({
  pokeIds: z
    .array(z.string().trim().min(1))
    .min(1, "Informe ao menos uma cutucada para confirmar.")
    .max(50, "Limite de cutucadas por confirmação excedido."),
});

/**
 * Formata a mensagem exata de notificação recebida pelo destinatário:
 * "<Nome> cutucou você" (ex.: "João cutucou você").
 */
export function formatOfficePokeMessage(senderName: string): string {
  const cleanName = senderName.trim();
  if (!cleanName) {
    return "Alguém cutucou você";
  }
  return `${cleanName} cutucou você`;
}

export function formatOfficePokeSentMessage(recipientName: string): string {
  const cleanName = recipientName.trim();
  if (!cleanName) {
    return "Cutucada enviada!";
  }
  return `Você cutucou ${cleanName}!`;
}

export function canPokeOfficeMember(
  currentUserId: string | null | undefined,
  targetMemberId: string | null | undefined,
  canPokeMembers = true
): boolean {
  if (!canPokeMembers) return false;
  if (!currentUserId || !targetMemberId) return false;
  return currentUserId !== targetMemberId;
}

export function getRemainingPokeCooldownMs(
  cooldownUntilMs: number | undefined,
  nowMs: number
): number {
  if (!cooldownUntilMs) return 0;
  return Math.max(0, cooldownUntilMs - nowMs);
}
