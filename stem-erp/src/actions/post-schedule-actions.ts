"use server";

import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { requireModuleAccess } from "@/services/auth-service";
import {
  createCustomHolidayService,
  createScheduledPostService,
  deleteCustomHolidayService,
  deleteScheduledPostService,
  getPostScheduleDataService,
  updateCustomHolidayService,
  updateScheduledPostService,
} from "@/services/post-schedule-service";
import {
  createCustomHolidaySchema,
  createScheduledPostSchema,
  deleteCustomHolidaySchema,
  deleteScheduledPostSchema,
  updateCustomHolidaySchema,
  updateScheduledPostSchema,
  type CreateCustomHolidayInput,
  type CreateScheduledPostInput,
  type DeleteCustomHolidayInput,
  type DeleteScheduledPostInput,
  type UpdateCustomHolidayInput,
  type UpdateScheduledPostInput,
} from "@/lib/validations/post-schedule";
import type { ActionResponse } from "./financial-actions";
import type {
  CustomHolidayDTO,
  PostScheduleDataDTO,
  ScheduledPostDTO,
} from "@/types/post-schedule";

function assertCanWrite(role: UserRole): ActionResponse<never> | null {
  if (role === UserRole.AUDITOR) {
    return {
      success: false,
      message: "Perfil Auditor possui acesso somente leitura no Post Schedule.",
    };
  }
  return null;
}

export async function getPostScheduleDataAction(input: {
  year: number;
}): Promise<ActionResponse<PostScheduleDataDTO>> {
  const user = await requireModuleAccess("postSchedule");

  const safeYear =
    Number.isInteger(input.year) && input.year >= 2000 && input.year <= 2100
      ? input.year
      : new Date().getFullYear();

  try {
    const data = await getPostScheduleDataService(user, safeYear);
    return {
      success: true,
      message: "Dados do Post Schedule carregados.",
      data,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível carregar o Post Schedule.";
    return { success: false, message };
  }
}

export async function createScheduledPostAction(
  rawData: CreateScheduledPostInput
): Promise<ActionResponse<ScheduledPostDTO>> {
  const user = await requireModuleAccess("postSchedule");
  const blocked = assertCanWrite(user.role);
  if (blocked) return blocked;

  const parsed = createScheduledPostSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      message: "Verifique os campos obrigatórios do post.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const created = await createScheduledPostService(user, parsed.data);
    revalidatePath("/post-schedule");
    return {
      success: true,
      message: "Post agendado no cronograma.",
      data: created,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao agendar post.";
    return { success: false, message };
  }
}

export async function updateScheduledPostAction(
  rawData: UpdateScheduledPostInput
): Promise<ActionResponse<ScheduledPostDTO>> {
  const user = await requireModuleAccess("postSchedule");
  const blocked = assertCanWrite(user.role);
  if (blocked) return blocked;

  const parsed = updateScheduledPostSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      message: "Verifique os campos do post antes de salvar.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const updated = await updateScheduledPostService(user, parsed.data);
    revalidatePath("/post-schedule");
    return {
      success: true,
      message: "Post atualizado com sucesso.",
      data: updated,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao atualizar post.";
    return { success: false, message };
  }
}

export async function deleteScheduledPostAction(
  rawData: DeleteScheduledPostInput
): Promise<ActionResponse> {
  const user = await requireModuleAccess("postSchedule");
  const blocked = assertCanWrite(user.role);
  if (blocked) return blocked;

  const parsed = deleteScheduledPostSchema.safeParse(rawData);
  if (!parsed.success) {
    return { success: false, message: "Identificador do post inválido." };
  }

  try {
    await deleteScheduledPostService(user, parsed.data.id);
    revalidatePath("/post-schedule");
    return {
      success: true,
      message: "Post removido do cronograma.",
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao remover post.";
    return { success: false, message };
  }
}

export async function createCustomHolidayAction(
  rawData: CreateCustomHolidayInput
): Promise<ActionResponse<CustomHolidayDTO>> {
  const user = await requireModuleAccess("postSchedule");
  const blocked = assertCanWrite(user.role);
  if (blocked) return blocked;

  const parsed = createCustomHolidaySchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      message: "Verifique o nome e a data informados.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const created = await createCustomHolidayService(user, parsed.data);
    revalidatePath("/post-schedule");
    return {
      success: true,
      message: "Data comemorativa adicionada ao calendário.",
      data: created,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao cadastrar data comemorativa.";
    return { success: false, message };
  }
}

export async function updateCustomHolidayAction(
  rawData: UpdateCustomHolidayInput
): Promise<ActionResponse<CustomHolidayDTO>> {
  const user = await requireModuleAccess("postSchedule");
  const blocked = assertCanWrite(user.role);
  if (blocked) return blocked;

  const parsed = updateCustomHolidaySchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      message: "Verifique os campos da data comemorativa.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const updated = await updateCustomHolidayService(user, parsed.data);
    revalidatePath("/post-schedule");
    return {
      success: true,
      message: "Data comemorativa atualizada.",
      data: updated,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao atualizar data comemorativa.";
    return { success: false, message };
  }
}

export async function deleteCustomHolidayAction(
  rawData: DeleteCustomHolidayInput
): Promise<ActionResponse> {
  const user = await requireModuleAccess("postSchedule");
  const blocked = assertCanWrite(user.role);
  if (blocked) return blocked;

  const parsed = deleteCustomHolidaySchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      message: "Identificador da data comemorativa inválido.",
    };
  }

  try {
    await deleteCustomHolidayService(user, parsed.data.id);
    revalidatePath("/post-schedule");
    return {
      success: true,
      message: "Data comemorativa removida.",
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao remover data comemorativa.";
    return { success: false, message };
  }
}
