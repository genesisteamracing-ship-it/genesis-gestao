"use server";

import { acknowledgeOfficePokesSchema } from "@/lib/office-poke";
import { requireAuthUser } from "@/services/auth-service";
import { resolveActiveTeam } from "@/services/financial-service";
import { getHeaderNotificationsService } from "@/services/notification-service";
import { acknowledgeOfficePokesService } from "@/services/office-poke-service";
import type { HeaderNotificationsSnapshotDTO } from "@/types/notifications";

export interface HeaderNotificationsActionResult {
  success: boolean;
  data?: HeaderNotificationsSnapshotDTO;
  error?: string;
}

export interface MarkHeaderPokesReadActionResult {
  success: boolean;
  acknowledgedCount?: number;
  error?: string;
}

export async function getHeaderNotificationsAction(): Promise<HeaderNotificationsActionResult> {
  try {
    const user = await requireAuthUser();
    const { activeTeam } = await resolveActiveTeam(user);

    const data = await getHeaderNotificationsService(user, activeTeam.id);
    return { success: true, data };
  } catch (error) {
    console.error("Erro ao carregar notificações do header:", error);
    return {
      success: false,
      error: "Não foi possível carregar as notificações.",
    };
  }
}

export async function markHeaderPokesReadAction(
  pokeIds: string[]
): Promise<MarkHeaderPokesReadActionResult> {
  const parsed = acknowledgeOfficePokesSchema.safeParse({ pokeIds });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Notificações inválidas.",
    };
  }

  try {
    const user = await requireAuthUser();
    const { activeTeam } = await resolveActiveTeam(user);

    const { acknowledgedCount } = await acknowledgeOfficePokesService(
      user.id,
      activeTeam.id,
      parsed.data.pokeIds
    );
    return { success: true, acknowledgedCount };
  } catch (error) {
    console.error("Erro ao marcar cutucadas como lidas:", error);
    return {
      success: false,
      error: "Não foi possível atualizar as notificações.",
    };
  }
}
