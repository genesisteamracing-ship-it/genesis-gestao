"use server";

import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { formatOfficePokeSentMessage } from "@/lib/office-poke";
import { requireAuthUser } from "@/services/auth-service";
import { resolveActiveTeam } from "@/services/financial-service";
import {
  acknowledgeOfficePokesService,
  getUnreadOfficePokesService,
  sendOfficePokeService,
} from "@/services/office-poke-service";
import {
  getOfficeSnapshotService,
  markTrainingAttendanceService,
} from "@/services/office-service";
import type { OfficePokeDTO, OfficeSnapshotDTO } from "@/types/office";

export interface OfficeActionResult {
  success: boolean;
  data?: OfficeSnapshotDTO;
  message?: string;
  alreadyMarked?: boolean;
  error?: string;
}

export interface OfficePokeActionResult {
  success: boolean;
  data?: OfficePokeDTO;
  message?: string;
  error?: string;
}

export interface OfficePendingPokesActionResult {
  success: boolean;
  data?: OfficePokeDTO[];
  error?: string;
}

export interface OfficeAcknowledgePokesActionResult {
  success: boolean;
  acknowledgedCount?: number;
  error?: string;
}

export async function getOfficeSnapshotAction(): Promise<OfficeActionResult> {
  try {
    const user = await requireAuthUser();
    const { activeTeam } = await resolveActiveTeam(user);
    const snapshot = await getOfficeSnapshotService(
      user,
      activeTeam.id,
      activeTeam.name
    );

    return {
      success: true,
      data: snapshot,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível carregar os dados do escritório virtual.";

    return {
      success: false,
      error: message,
    };
  }
}

export async function markTrainingAttendanceAction(
  notes?: string
): Promise<OfficeActionResult> {
  try {
    const user = await requireAuthUser();

    if (user.role === UserRole.AUDITOR) {
      return {
        success: false,
        error:
          "Acesso negado: o perfil Auditor possui permissão somente de leitura.",
      };
    }

    const { activeTeam } = await resolveActiveTeam(user);
    const { alreadyMarked } = await markTrainingAttendanceService(
      user,
      activeTeam.id,
      notes
    );

    const snapshot = await getOfficeSnapshotService(
      user,
      activeTeam.id,
      activeTeam.name
    );

    revalidatePath("/office");
    revalidatePath("/presenca");

    return {
      success: true,
      alreadyMarked,
      message: alreadyMarked
        ? "Sua presença no treino de hoje já foi registrada."
        : "Presença marcada com sucesso no treino de hoje!",
      data: snapshot,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível marcar presença no treino.";

    return {
      success: false,
      error: message,
    };
  }
}

export async function sendOfficePokeAction(
  recipientId: string
): Promise<OfficePokeActionResult> {
  try {
    const user = await requireAuthUser();

    if (user.role === UserRole.AUDITOR) {
      return {
        success: false,
        error:
          "Acesso negado: o perfil Auditor possui permissão somente de leitura.",
      };
    }

    const { activeTeam } = await resolveActiveTeam(user);
    const { poke, recipientName } = await sendOfficePokeService(
      user,
      activeTeam.id,
      recipientId
    );

    return {
      success: true,
      data: poke,
      message: formatOfficePokeSentMessage(recipientName),
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível enviar a cutucada.";

    return {
      success: false,
      error: message,
    };
  }
}

export async function getUnreadOfficePokesAction(): Promise<OfficePendingPokesActionResult> {
  try {
    const user = await requireAuthUser();
    const { activeTeam } = await resolveActiveTeam(user);
    const pokes = await getUnreadOfficePokesService(user.id, activeTeam.id);

    return {
      success: true,
      data: pokes,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível verificar cutucadas pendentes.";

    return {
      success: false,
      error: message,
    };
  }
}

export async function acknowledgeOfficePokesAction(
  pokeIds: string[]
): Promise<OfficeAcknowledgePokesActionResult> {
  try {
    const user = await requireAuthUser();
    const { activeTeam } = await resolveActiveTeam(user);
    const { acknowledgedCount } = await acknowledgeOfficePokesService(
      user.id,
      activeTeam.id,
      pokeIds
    );

    return {
      success: true,
      acknowledgedCount,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível confirmar o recebimento da cutucada.";

    return {
      success: false,
      error: message,
    };
  }
}
