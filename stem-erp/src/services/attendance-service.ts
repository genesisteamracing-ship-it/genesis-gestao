import { prisma } from "@/lib/prisma";
import { canManageJustifiedAbsences } from "@/lib/attendance-permissions";
import type { AuthenticatedUserDTO } from "@/types/auth";
import type {
  RemoveJustifiedAbsenceInput,
  UpsertJustifiedAbsenceInput,
} from "@/lib/validations/attendance";

export class AttendanceServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AttendanceServiceError";
  }
}

function toUtcDateOnly(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function assertCanManageJustifiedAbsences(actor: AuthenticatedUserDTO): void {
  if (!canManageJustifiedAbsences(actor)) {
    throw new AttendanceServiceError(
      "Apenas gestores e administradores podem gerenciar faltas justificadas."
    );
  }
}

export async function upsertJustifiedAbsenceService(
  actor: AuthenticatedUserDTO,
  teamId: string,
  input: UpsertJustifiedAbsenceInput
): Promise<{ recordId: string }> {
  assertCanManageJustifiedAbsences(actor);

  const member = await prisma.user.findFirst({
    where: {
      id: input.userId,
      teamId,
      isActive: true,
    },
    select: { id: true, role: true },
  });

  if (!member || member.role === "AUDITOR") {
    throw new AttendanceServiceError(
      "Integrante não encontrado ou não pertence à equipe ativa."
    );
  }

  const dateOnly = toUtcDateOnly(input.date);

  const trainingCountOnDate = await prisma.trainingAttendance.count({
    where: {
      teamId,
      date: dateOnly,
    },
  });

  if (trainingCountOnDate === 0) {
    throw new AttendanceServiceError(
      "Não há treino registrado para a equipe na data informada."
    );
  }

  const existing = await prisma.trainingAttendance.findUnique({
    where: {
      teamId_userId_date: {
        teamId,
        userId: input.userId,
        date: dateOnly,
      },
    },
    select: { id: true, status: true },
  });

  if (existing && existing.status === "PRESENT") {
    throw new AttendanceServiceError(
      "Este integrante já possui presença registrada nesta data."
    );
  }

  const cleanNotes = input.notes?.trim() ? input.notes.trim().slice(0, 300) : null;
  const now = new Date();

  if (existing) {
    const updated = await prisma.trainingAttendance.update({
      where: { id: existing.id },
      data: {
        status: "JUSTIFIED_ABSENCE",
        notes: cleanNotes,
        justifiedById: actor.id,
        justifiedAt: now,
      },
      select: { id: true },
    });
    return { recordId: updated.id };
  }

  const created = await prisma.trainingAttendance.create({
    data: {
      teamId,
      userId: input.userId,
      date: dateOnly,
      status: "JUSTIFIED_ABSENCE",
      notes: cleanNotes,
      justifiedById: actor.id,
      justifiedAt: now,
    },
    select: { id: true },
  });

  return { recordId: created.id };
}

export async function removeJustifiedAbsenceService(
  actor: AuthenticatedUserDTO,
  teamId: string,
  input: RemoveJustifiedAbsenceInput
): Promise<void> {
  assertCanManageJustifiedAbsences(actor);

  const dateOnly = toUtcDateOnly(input.date);

  const existing = await prisma.trainingAttendance.findUnique({
    where: {
      teamId_userId_date: {
        teamId,
        userId: input.userId,
        date: dateOnly,
      },
    },
    select: { id: true, status: true },
  });

  if (!existing || existing.status !== "JUSTIFIED_ABSENCE") {
    throw new AttendanceServiceError(
      "Falta justificada não encontrada para este integrante nesta data."
    );
  }

  await prisma.trainingAttendance.delete({
    where: { id: existing.id },
  });
}
