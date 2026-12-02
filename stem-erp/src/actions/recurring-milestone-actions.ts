"use server";

import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import type {
  CreateRecurringMilestoneInput,
  UpdateRecurringMilestoneInput,
} from "@/lib/workstation-desk";
import { requireAuthUser } from "@/services/auth-service";
import {
  createRecurringMilestoneService,
  deleteRecurringMilestoneService,
  listRecurringMilestonesService,
  toggleRecurringMilestoneStatusService,
  updateRecurringMilestoneService,
} from "@/services/recurring-milestone-service";
import type { RecurringSectorMilestoneDTO } from "@/types/recurring-milestones";

export interface RecurringMilestoneActionResult<T = RecurringSectorMilestoneDTO> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

function revalidateMilestonePaths() {
  revalidatePath("/marcos-recorrentes");
  revalidatePath("/tarefas");
  revalidatePath("/office");
}

export async function listRecurringMilestonesAction(): Promise<
  RecurringMilestoneActionResult<RecurringSectorMilestoneDTO[]>
> {
  try {
    const user = await requireAuthUser();
    if (user.role !== UserRole.SUPER_ADMIN) {
      return {
        success: false,
        error:
          "Acesso negado: apenas o SuperAdmin pode acessar Marcos Recorrentes.",
      };
    }

    const data = await listRecurringMilestonesService(user);
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os marcos recorrentes.",
    };
  }
}

export async function createRecurringMilestoneAction(
  input: CreateRecurringMilestoneInput
): Promise<RecurringMilestoneActionResult> {
  try {
    const user = await requireAuthUser();
    const created = await createRecurringMilestoneService(user, input);
    revalidateMilestonePaths();
    return {
      success: true,
      data: created,
      message: "Marco recorrente criado e sincronizado no Gantt!",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível criar o marco recorrente.",
    };
  }
}

export async function updateRecurringMilestoneAction(
  input: UpdateRecurringMilestoneInput
): Promise<RecurringMilestoneActionResult> {
  try {
    const user = await requireAuthUser();
    const updated = await updateRecurringMilestoneService(user, input);
    revalidateMilestonePaths();
    return {
      success: true,
      data: updated,
      message: "Marco recorrente atualizado com sucesso!",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o marco recorrente.",
    };
  }
}

export async function toggleRecurringMilestoneStatusAction(
  id: string
): Promise<RecurringMilestoneActionResult> {
  try {
    const user = await requireAuthUser();
    const updated = await toggleRecurringMilestoneStatusService(user, id);
    revalidateMilestonePaths();
    return {
      success: true,
      data: updated,
      message: updated.isActive
        ? "Marco recorrente ativado!"
        : "Marco recorrente desativado.",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível alterar o status do marco recorrente.",
    };
  }
}

export async function deleteRecurringMilestoneAction(
  id: string
): Promise<RecurringMilestoneActionResult<null>> {
  try {
    const user = await requireAuthUser();
    await deleteRecurringMilestoneService(user, id);
    revalidateMilestonePaths();
    return {
      success: true,
      data: null,
      message: "Marco recorrente excluído com sucesso!",
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o marco recorrente.",
    };
  }
}
