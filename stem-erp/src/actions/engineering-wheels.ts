"use server";

import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromSession } from "@/services/auth-service";
import { resolveActiveTeam } from "@/services/financial-service";
import {
  calculateWheelMetrics,
  normalizeWheelName,
  sortReadingsByTime,
} from "@/lib/engineering-wheel-metrics";
import { deleteEngineeringImage } from "@/lib/supabase-storage";
import {
  createEngineeringWheelSchema,
  updateEngineeringWheelSchema,
  type CreateEngineeringWheelInput,
  type UpdateEngineeringWheelInput,
} from "@/lib/validations/engineering-wheel";
import type {
  EngineeringActionResult,
  EngineeringWheelDTO,
} from "@/types/engineering";

function mapWheelToDTO(wheel: {
  id: string;
  teamId: string;
  name: string;
  notes: string | null;
  weightGrams: number;
  diameterMm: number;
  momentOfInertiaGmm2: number | null;
  imageUrl: string;
  imagePath: string;
  peakRpm: number;
  decayRateRpmPerSec: number;
  spinDurationSec: number;
  createdAt: Date;
  updatedAt: Date;
  readings: Array<{ id: string; timeSeconds: number; rpm: number }>;
}): EngineeringWheelDTO {
  return {
    id: wheel.id,
    teamId: wheel.teamId,
    name: wheel.name,
    notes: wheel.notes,
    weightGrams: wheel.weightGrams,
    diameterMm: wheel.diameterMm,
    momentOfInertiaGmm2: wheel.momentOfInertiaGmm2,
    imageUrl: wheel.imageUrl,
    imagePath: wheel.imagePath,
    peakRpm: wheel.peakRpm,
    decayRateRpmPerSec: wheel.decayRateRpmPerSec,
    spinDurationSec: wheel.spinDurationSec,
    readings: sortReadingsByTime(wheel.readings),
    createdAt: wheel.createdAt.toISOString(),
    updatedAt: wheel.updatedAt.toISOString(),
  };
}

async function resolveSessionContext(): Promise<
  | { ok: true; teamId: string; role: UserRole }
  | { ok: false; error: string }
> {
  const user = await getCurrentUserFromSession();
  if (!user) {
    return {
      ok: false,
      error: "Sessão expirada. Faça login novamente para continuar.",
    };
  }

  const { activeTeam } = await resolveActiveTeam(user);
  if (!activeTeam?.id) {
    return {
      ok: false,
      error: "Nenhuma equipe ativa encontrada para este usuário.",
    };
  }

  return { ok: true, teamId: activeTeam.id, role: user.role };
}

export async function getEngineeringWheelsAction(): Promise<
  EngineeringActionResult<EngineeringWheelDTO[]>
> {
  try {
    const ctx = await resolveSessionContext();
    if (!ctx.ok) {
      return { success: false, error: ctx.error };
    }

    const wheels = await prisma.engineeringWheel.findMany({
      where: { teamId: ctx.teamId },
      include: {
        readings: {
          orderBy: { timeSeconds: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return {
      success: true,
      data: wheels.map(mapWheelToDTO),
    };
  } catch (error) {
    console.error("[engineering-wheels] Erro ao listar rodas:", error);
    return {
      success: false,
      error: "Não foi possível carregar as versões de rodas da equipe.",
    };
  }
}

export async function createEngineeringWheelAction(
  input: CreateEngineeringWheelInput
): Promise<EngineeringActionResult<EngineeringWheelDTO>> {
  try {
    const ctx = await resolveSessionContext();
    if (!ctx.ok) {
      return { success: false, error: ctx.error };
    }

    if (ctx.role === UserRole.AUDITOR) {
      return {
        success: false,
        error: "Perfil Auditor não possui permissão para cadastrar rodas.",
      };
    }

    const parsed = createEngineeringWheelSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revise os campos obrigatórios da roda.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data = parsed.data;
    const expectedPrefix = `${ctx.teamId}/wheels/`;
    if (!data.imagePath.startsWith(expectedPrefix)) {
      return {
        success: false,
        error: "A referência da foto enviada não pertence à equipe ativa.",
      };
    }

    const normalizedName = normalizeWheelName(data.name);
    const existing = await prisma.engineeringWheel.findUnique({
      where: {
        teamId_normalizedName: {
          teamId: ctx.teamId,
          normalizedName,
        },
      },
      select: { id: true },
    });

    if (existing) {
      return {
        success: false,
        error: `Já existe uma versão de roda cadastrada com o nome "${data.name}".`,
      };
    }

    const sortedReadings = sortReadingsByTime(data.readings);
    const metrics = calculateWheelMetrics(sortedReadings);

    const created = await prisma.engineeringWheel.create({
      data: {
        teamId: ctx.teamId,
        name: data.name,
        normalizedName,
        notes: data.notes,
        weightGrams: data.weightGrams,
        diameterMm: data.diameterMm,
        momentOfInertiaGmm2: data.momentOfInertiaGmm2 ?? null,
        imageUrl: data.imageUrl,
        imagePath: data.imagePath,
        peakRpm: metrics.peakRpm,
        decayRateRpmPerSec: metrics.decayRateRpmPerSec,
        spinDurationSec: metrics.spinDurationSec,
        readings: {
          create: sortedReadings.map((point) => ({
            timeSeconds: point.timeSeconds,
            rpm: point.rpm,
          })),
        },
      },
      include: {
        readings: { orderBy: { timeSeconds: "asc" } },
      },
    });

    revalidatePath("/engenharia/rodas");
    return { success: true, data: mapWheelToDTO(created) };
  } catch (error) {
    console.error("[engineering-wheels] Erro ao cadastrar roda:", error);
    return {
      success: false,
      error: "Não foi possível salvar a versão da roda. Tente novamente.",
    };
  }
}

export async function updateEngineeringWheelAction(
  wheelId: string,
  input: UpdateEngineeringWheelInput
): Promise<EngineeringActionResult<EngineeringWheelDTO>> {
  try {
    const ctx = await resolveSessionContext();
    if (!ctx.ok) {
      return { success: false, error: ctx.error };
    }

    if (ctx.role === UserRole.AUDITOR) {
      return {
        success: false,
        error: "Perfil Auditor não possui permissão para editar rodas.",
      };
    }

    const parsed = updateEngineeringWheelSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revise os campos obrigatórios da roda.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const existing = await prisma.engineeringWheel.findFirst({
      where: { id: wheelId, teamId: ctx.teamId },
      select: { id: true, imagePath: true },
    });

    if (!existing) {
      return {
        success: false,
        error: "Versão de roda não encontrada para esta equipe.",
      };
    }

    const data = parsed.data;
    const expectedPrefix = `${ctx.teamId}/wheels/`;
    if (!data.imagePath.startsWith(expectedPrefix)) {
      return {
        success: false,
        error: "A referência da foto enviada não pertence à equipe ativa.",
      };
    }

    const normalizedName = normalizeWheelName(data.name);
    const duplicate = await prisma.engineeringWheel.findFirst({
      where: {
        teamId: ctx.teamId,
        normalizedName,
        NOT: { id: wheelId },
      },
      select: { id: true },
    });

    if (duplicate) {
      return {
        success: false,
        error: `Já existe outra versão de roda com o nome "${data.name}".`,
      };
    }

    const sortedReadings = sortReadingsByTime(data.readings);
    const metrics = calculateWheelMetrics(sortedReadings);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.engineeringWheelReading.deleteMany({
        where: { wheelId },
      });

      return tx.engineeringWheel.update({
        where: { id: wheelId },
        data: {
          name: data.name,
          normalizedName,
          notes: data.notes,
          weightGrams: data.weightGrams,
          diameterMm: data.diameterMm,
          momentOfInertiaGmm2: data.momentOfInertiaGmm2 ?? null,
          imageUrl: data.imageUrl,
          imagePath: data.imagePath,
          peakRpm: metrics.peakRpm,
          decayRateRpmPerSec: metrics.decayRateRpmPerSec,
          spinDurationSec: metrics.spinDurationSec,
          readings: {
            create: sortedReadings.map((point) => ({
              timeSeconds: point.timeSeconds,
              rpm: point.rpm,
            })),
          },
        },
        include: {
          readings: { orderBy: { timeSeconds: "asc" } },
        },
      });
    });

    if (existing.imagePath !== data.imagePath) {
      await deleteEngineeringImage(existing.imagePath);
    }

    revalidatePath("/engenharia/rodas");
    return { success: true, data: mapWheelToDTO(updated) };
  } catch (error) {
    console.error("[engineering-wheels] Erro ao atualizar roda:", error);
    return {
      success: false,
      error: "Não foi possível atualizar a versão da roda. Tente novamente.",
    };
  }
}

export async function deleteEngineeringWheelAction(
  wheelId: string
): Promise<EngineeringActionResult<{ id: string }>> {
  try {
    const ctx = await resolveSessionContext();
    if (!ctx.ok) {
      return { success: false, error: ctx.error };
    }

    if (ctx.role === UserRole.AUDITOR) {
      return {
        success: false,
        error: "Perfil Auditor não possui permissão para excluir rodas.",
      };
    }

    const existing = await prisma.engineeringWheel.findFirst({
      where: { id: wheelId, teamId: ctx.teamId },
      select: { id: true, imagePath: true },
    });

    if (!existing) {
      return {
        success: false,
        error: "Versão de roda não encontrada para esta equipe.",
      };
    }

    await prisma.engineeringWheel.delete({
      where: { id: wheelId },
    });

    await deleteEngineeringImage(existing.imagePath);

    revalidatePath("/engenharia/rodas");
    return { success: true, data: { id: wheelId } };
  } catch (error) {
    console.error("[engineering-wheels] Erro ao excluir roda:", error);
    return {
      success: false,
      error: "Não foi possível excluir a versão da roda. Tente novamente.",
    };
  }
}
