"use server";

import { revalidatePath } from "next/cache";
import { requireAuthUser } from "@/services/auth-service";
import { resolveActiveTeam } from "@/services/financial-service";
import {
  AttendanceServiceError,
  removeJustifiedAbsenceService,
  upsertJustifiedAbsenceService,
} from "@/services/attendance-service";
import {
  removeJustifiedAbsenceSchema,
  upsertJustifiedAbsenceSchema,
  type RemoveJustifiedAbsenceInput,
  type UpsertJustifiedAbsenceInput,
} from "@/lib/validations/attendance";

export type UpsertJustifiedAbsenceActionResult =
  | { success: true; recordId: string }
  | { success: false; error: string };

export type RemoveJustifiedAbsenceActionResult =
  | { success: true }
  | { success: false; error: string };

export async function upsertJustifiedAbsenceAction(
  input: UpsertJustifiedAbsenceInput
): Promise<UpsertJustifiedAbsenceActionResult> {
  try {
    const user = await requireAuthUser();
    const { activeTeam } = await resolveActiveTeam(user);

    const parsed = upsertJustifiedAbsenceSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ??
          "Dados inválidos para registrar falta justificada.",
      };
    }

    const result = await upsertJustifiedAbsenceService(
      user,
      activeTeam.id,
      parsed.data
    );

    revalidatePath("/presenca");
    revalidatePath("/office");

    return { success: true, recordId: result.recordId };
  } catch (error) {
    if (error instanceof AttendanceServiceError) {
      return { success: false, error: error.message };
    }
    return {
      success: false,
      error: "Não foi possível salvar a falta justificada. Tente novamente.",
    };
  }
}

export async function removeJustifiedAbsenceAction(
  input: RemoveJustifiedAbsenceInput
): Promise<RemoveJustifiedAbsenceActionResult> {
  try {
    const user = await requireAuthUser();
    const { activeTeam } = await resolveActiveTeam(user);

    const parsed = removeJustifiedAbsenceSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ??
          "Dados inválidos para remover falta justificada.",
      };
    }

    await removeJustifiedAbsenceService(user, activeTeam.id, parsed.data);

    revalidatePath("/presenca");
    revalidatePath("/office");

    return { success: true };
  } catch (error) {
    if (error instanceof AttendanceServiceError) {
      return { success: false, error: error.message };
    }
    return {
      success: false,
      error: "Não foi possível remover a falta justificada. Tente novamente.",
    };
  }
}
