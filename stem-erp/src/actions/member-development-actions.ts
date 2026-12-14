"use server";

import { revalidatePath } from "next/cache";
import { requireModuleAccess } from "@/services/auth-service";
import {
  createDevelopmentGoalService,
  createDevelopmentTaskService,
  deleteDevelopmentGoalService,
  deleteDevelopmentTaskService,
  getMemberDevelopmentPageDataService,
  toggleDevelopmentTaskService,
  updateDevelopmentGoalService,
  updateDevelopmentTaskService,
} from "@/services/member-development-service";
import {
  createDevelopmentGoalSchema,
  createDevelopmentTaskSchema,
  deleteDevelopmentGoalSchema,
  deleteDevelopmentTaskSchema,
  toggleDevelopmentTaskSchema,
  updateDevelopmentGoalSchema,
  updateDevelopmentTaskSchema,
  type CreateDevelopmentGoalInput,
  type CreateDevelopmentTaskInput,
  type DeleteDevelopmentGoalInput,
  type DeleteDevelopmentTaskInput,
  type ToggleDevelopmentTaskInput,
  type UpdateDevelopmentGoalInput,
  type UpdateDevelopmentTaskInput,
} from "@/lib/validations/member-development";
import type {
  LevelProgressionResultDTO,
  MemberDevelopmentPageDataDTO,
} from "@/types/member-development";

export interface DevelopmentActionResponse<T = undefined> {
  success: boolean;
  message: string;
  data?: T;
  progression?: LevelProgressionResultDTO;
}

export async function getMemberDevelopmentDataAction(): Promise<
  DevelopmentActionResponse<MemberDevelopmentPageDataDTO>
> {
  try {
    const actor = await requireModuleAccess("development");
    const data = await getMemberDevelopmentPageDataService(actor);
    return {
      success: true,
      message: "Dados carregados com sucesso.",
      data,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Erro ao carregar dados de desenvolvimento.",
    };
  }
}

export async function createDevelopmentGoalAction(
  input: CreateDevelopmentGoalInput
): Promise<DevelopmentActionResponse<MemberDevelopmentPageDataDTO>> {
  try {
    const actor = await requireModuleAccess("development");
    const parsed = createDevelopmentGoalSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
      };
    }

    const { progression } = await createDevelopmentGoalService(
      actor,
      parsed.data
    );
    const data = await getMemberDevelopmentPageDataService(actor);
    revalidatePath("/desenvolvimento");

    return {
      success: true,
      message: "Meta cadastrada com sucesso.",
      data,
      progression,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Não foi possível cadastrar a meta.",
    };
  }
}

export async function updateDevelopmentGoalAction(
  input: UpdateDevelopmentGoalInput
): Promise<DevelopmentActionResponse<MemberDevelopmentPageDataDTO>> {
  try {
    const actor = await requireModuleAccess("development");
    const parsed = updateDevelopmentGoalSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
      };
    }

    const { progression } = await updateDevelopmentGoalService(
      actor,
      parsed.data
    );
    const data = await getMemberDevelopmentPageDataService(actor);
    revalidatePath("/desenvolvimento");

    return {
      success: true,
      message: "Meta atualizada com sucesso.",
      data,
      progression,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a meta.",
    };
  }
}

export async function deleteDevelopmentGoalAction(
  input: DeleteDevelopmentGoalInput
): Promise<DevelopmentActionResponse<MemberDevelopmentPageDataDTO>> {
  try {
    const actor = await requireModuleAccess("development");
    const parsed = deleteDevelopmentGoalSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "ID da meta inválido.",
      };
    }

    const { progression } = await deleteDevelopmentGoalService(
      actor,
      parsed.data
    );
    const data = await getMemberDevelopmentPageDataService(actor);
    revalidatePath("/desenvolvimento");

    return {
      success: true,
      message: "Meta excluída com sucesso.",
      data,
      progression,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Não foi possível excluir a meta.",
    };
  }
}

export async function createDevelopmentTaskAction(
  input: CreateDevelopmentTaskInput
): Promise<DevelopmentActionResponse<MemberDevelopmentPageDataDTO>> {
  try {
    const actor = await requireModuleAccess("development");
    const parsed = createDevelopmentTaskSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
      };
    }

    const { progression } = await createDevelopmentTaskService(
      actor,
      parsed.data
    );
    const data = await getMemberDevelopmentPageDataService(actor);
    revalidatePath("/desenvolvimento");

    return {
      success: true,
      message: "Tarefa adicionada com sucesso.",
      data,
      progression,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Não foi possível adicionar a tarefa.",
    };
  }
}

export async function updateDevelopmentTaskAction(
  input: UpdateDevelopmentTaskInput
): Promise<DevelopmentActionResponse<MemberDevelopmentPageDataDTO>> {
  try {
    const actor = await requireModuleAccess("development");
    const parsed = updateDevelopmentTaskSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
      };
    }

    await updateDevelopmentTaskService(actor, parsed.data);
    const data = await getMemberDevelopmentPageDataService(actor);
    revalidatePath("/desenvolvimento");

    return {
      success: true,
      message: "Tarefa atualizada com sucesso.",
      data,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a tarefa.",
    };
  }
}

export async function toggleDevelopmentTaskAction(
  input: ToggleDevelopmentTaskInput
): Promise<DevelopmentActionResponse<MemberDevelopmentPageDataDTO>> {
  try {
    const actor = await requireModuleAccess("development");
    const parsed = toggleDevelopmentTaskSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
      };
    }

    const { progression } = await toggleDevelopmentTaskService(
      actor,
      parsed.data
    );
    const data = await getMemberDevelopmentPageDataService(actor);
    revalidatePath("/desenvolvimento");

    return {
      success: true,
      message: parsed.data.isCompleted
        ? "Tarefa marcada como concluída."
        : "Tarefa reaberta.",
      data,
      progression,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o status da tarefa.",
    };
  }
}

export async function deleteDevelopmentTaskAction(
  input: DeleteDevelopmentTaskInput
): Promise<DevelopmentActionResponse<MemberDevelopmentPageDataDTO>> {
  try {
    const actor = await requireModuleAccess("development");
    const parsed = deleteDevelopmentTaskSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "ID da tarefa inválido.",
      };
    }

    const { progression } = await deleteDevelopmentTaskService(
      actor,
      parsed.data
    );
    const data = await getMemberDevelopmentPageDataService(actor);
    revalidatePath("/desenvolvimento");

    return {
      success: true,
      message: "Tarefa excluída com sucesso.",
      data,
      progression,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Não foi possível excluir a tarefa.",
    };
  }
}
