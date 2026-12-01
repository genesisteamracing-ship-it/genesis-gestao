"use server";

import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { requireAuthUser } from "@/services/auth-service";
import { resolveActiveTeam } from "@/services/financial-service";
import { getOfficeSnapshotService } from "@/services/office-service";
import {
  purchaseWardrobeItemService,
  resetUserAvatarConfigService,
  saveUserAvatarConfigService,
} from "@/services/wardrobe-service";
import type {
  AvatarCustomizationDTO,
  OfficeSnapshotDTO,
  RareWardrobeItemId,
} from "@/types/office";

export interface WardrobeActionResult {
  success: boolean;
  data?: OfficeSnapshotDTO;
  purchasedItemId?: RareWardrobeItemId;
  message?: string;
  error?: string;
}

export async function saveAvatarConfigAction(
  input: AvatarCustomizationDTO
): Promise<WardrobeActionResult> {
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
    await saveUserAvatarConfigService(user, activeTeam.id, input);

    const snapshot = await getOfficeSnapshotService(
      user,
      activeTeam.id,
      activeTeam.name
    );

    revalidatePath("/office");

    return {
      success: true,
      message: "Visual do avatar salvo com sucesso!",
      data: snapshot,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível salvar a personalização do avatar.";

    return {
      success: false,
      error: message,
    };
  }
}

export async function purchaseWardrobeItemAction(input: {
  itemId: RareWardrobeItemId;
}): Promise<WardrobeActionResult> {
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
    const { itemId } = await purchaseWardrobeItemService(
      user,
      activeTeam.id,
      input
    );

    const snapshot = await getOfficeSnapshotService(
      user,
      activeTeam.id,
      activeTeam.name
    );

    revalidatePath("/office");

    return {
      success: true,
      purchasedItemId: itemId,
      message: "Item raro desbloqueado com sucesso!",
      data: snapshot,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível concluir o desbloqueio do item.";

    return {
      success: false,
      error: message,
    };
  }
}

export async function resetAvatarConfigAction(): Promise<WardrobeActionResult> {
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
    await resetUserAvatarConfigService(user);

    const snapshot = await getOfficeSnapshotService(
      user,
      activeTeam.id,
      activeTeam.name
    );

    revalidatePath("/office");

    return {
      success: true,
      message: "Visual padrão restaurado com sucesso!",
      data: snapshot,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível restaurar o visual padrão do avatar.";

    return {
      success: false,
      error: message,
    };
  }
}
