import { Prisma, type DevelopmentLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  canManageMemberDevelopment,
  computeDevelopmentOverviewStats,
  computeGoalProgress,
  computeMemberDevelopmentProgression,
  getDevelopmentLevelLabel,
  getDevelopmentLevelOrder,
} from "@/lib/member-development";
import { resolveActiveTeam } from "@/services/financial-service";
import type { AuthenticatedUserDTO } from "@/types/auth";
import type {
  DevelopmentGoalDTO,
  DevelopmentTaskDTO,
  LevelProgressionResultDTO,
  MemberDevelopmentPageDataDTO,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";
import type {
  CreateDevelopmentGoalInput,
  CreateDevelopmentTaskInput,
  DeleteDevelopmentGoalInput,
  DeleteDevelopmentTaskInput,
  ToggleDevelopmentTaskInput,
  UpdateDevelopmentGoalInput,
  UpdateDevelopmentTaskInput,
} from "@/lib/validations/member-development";

function parseDateOnlyToUtc(dateStr?: string | null): Date | null {
  if (!dateStr || !dateStr.trim()) return null;
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function formatDateOnlyIso(date: Date | null): string | null {
  if (!date) return null;
  return date.toISOString().slice(0, 10);
}

function assertManagerRole(actor: AuthenticatedUserDTO): void {
  if (!canManageMemberDevelopment(actor.role)) {
    throw new Error(
      "Apenas Técnico, Líder, Gestor Financeiro ou Administrador podem gerenciar metas e tarefas de desenvolvimento."
    );
  }
}

async function resolveTeamIdForActor(
  actor: AuthenticatedUserDTO
): Promise<{ teamId: string; teamName: string }> {
  const { activeTeam } = await resolveActiveTeam(actor);
  if (!activeTeam) {
    throw new Error("Nenhuma equipe ativa encontrada para este usuário.");
  }
  return { teamId: activeTeam.id, teamName: activeTeam.name };
}

async function recalculateAndSyncMemberLevel(
  tx: Prisma.TransactionClient,
  memberId: string
): Promise<LevelProgressionResultDTO> {
  const member = await tx.user.findUnique({
    where: { id: memberId },
    select: {
      id: true,
      developmentLevel: true,
      developmentGoals: {
        select: {
          level: true,
          tasks: {
            select: {
              isCompleted: true,
            },
          },
        },
      },
    },
  });

  if (!member) {
    throw new Error("Integrante não encontrado.");
  }

  const previousLevel: DevelopmentLevel = member.developmentLevel;
  const progression = computeMemberDevelopmentProgression(
    member.developmentGoals
  );
  const currentLevel = progression.currentLevel;

  if (previousLevel !== currentLevel) {
    await tx.user.update({
      where: { id: memberId },
      data: { developmentLevel: currentLevel },
    });
  }

  return {
    memberId,
    previousLevel,
    currentLevel,
    levelChanged: previousLevel !== currentLevel,
    promoted:
      getDevelopmentLevelOrder(currentLevel) >
      getDevelopmentLevelOrder(previousLevel),
    hasCompletedAllLevels: progression.hasCompletedAllLevels,
  };
}

export async function getMemberDevelopmentPageDataService(
  actor: AuthenticatedUserDTO
): Promise<MemberDevelopmentPageDataDTO> {
  const { teamId, teamName } = await resolveTeamIdForActor(actor);
  const canManage = canManageMemberDevelopment(actor.role);

  const memberWhere: Prisma.UserWhereInput = canManage
    ? {
        teamId,
        isActive: true,
        role: { not: "SUPER_ADMIN" },
      }
    : {
        id: actor.id,
      };

  const users = await prisma.user.findMany({
    where: memberWhere,
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      deliveryGroup: true,
      jobTitle: true,
      developmentLevel: true,
      developmentGoals: {
        where: { teamId },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          teamId: true,
          memberId: true,
          level: true,
          title: true,
          description: true,
          dueDate: true,
          sortOrder: true,
          createdById: true,
          createdBy: { select: { name: true } },
          createdAt: true,
          updatedAt: true,
          tasks: {
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            select: {
              id: true,
              goalId: true,
              title: true,
              description: true,
              isCompleted: true,
              completedAt: true,
              completedById: true,
              completedBy: { select: { name: true } },
              sortOrder: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      },
    },
  });

  const members: MemberDevelopmentSummaryDTO[] = users.map((user) => {
    const goals: DevelopmentGoalDTO[] = user.developmentGoals.map((goal) => {
      const tasks: DevelopmentTaskDTO[] = goal.tasks.map((task) => ({
        id: task.id,
        goalId: task.goalId,
        title: task.title,
        description: task.description,
        isCompleted: task.isCompleted,
        completedAt: task.completedAt ? task.completedAt.toISOString() : null,
        completedById: task.completedById,
        completedByName: task.completedBy?.name ?? null,
        sortOrder: task.sortOrder,
        createdAt: task.createdAt.toISOString(),
        updatedAt: task.updatedAt.toISOString(),
      }));

      const goalProgress = computeGoalProgress(tasks);

      return {
        id: goal.id,
        teamId: goal.teamId,
        memberId: goal.memberId,
        level: goal.level,
        title: goal.title,
        description: goal.description,
        dueDate: formatDateOnlyIso(goal.dueDate),
        sortOrder: goal.sortOrder,
        createdById: goal.createdById,
        createdByName: goal.createdBy?.name ?? null,
        tasks,
        totalTasks: goalProgress.totalTasks,
        completedTasks: goalProgress.completedTasks,
        progressPercent: goalProgress.progressPercent,
        isCompleted: goalProgress.isCompleted,
        createdAt: goal.createdAt.toISOString(),
        updatedAt: goal.updatedAt.toISOString(),
      };
    });

    const progression = computeMemberDevelopmentProgression(goals);

    return {
      memberId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      deliveryGroup: user.deliveryGroup,
      jobTitle: user.jobTitle,
      currentLevel: progression.currentLevel,
      currentLevelLabel: getDevelopmentLevelLabel(progression.currentLevel),
      nextLevel: progression.nextLevel,
      nextLevelLabel: progression.nextLevel
        ? getDevelopmentLevelLabel(progression.nextLevel)
        : null,
      hasCompletedAllLevels: progression.hasCompletedAllLevels,
      currentLevelProgressPercent: progression.currentLevelProgressPercent,
      currentLevelCompletedTasks: progression.currentLevelCompletedTasks,
      currentLevelTotalTasks: progression.currentLevelTotalTasks,
      totalGoals: progression.totalGoals,
      totalTasks: progression.totalTasks,
      completedTasks: progression.completedTasks,
      overallProgressPercent: progression.overallProgressPercent,
      levels: progression.levels,
      goals,
    };
  });

  const stats = computeDevelopmentOverviewStats(members);

  return {
    teamId,
    teamName,
    canManage,
    currentUserId: actor.id,
    members,
    stats,
  };
}

export async function createDevelopmentGoalService(
  actor: AuthenticatedUserDTO,
  input: CreateDevelopmentGoalInput
): Promise<{ goalId: string; progression: LevelProgressionResultDTO }> {
  assertManagerRole(actor);
  const { teamId } = await resolveTeamIdForActor(actor);

  const member = await prisma.user.findFirst({
    where: {
      id: input.memberId,
      teamId,
      isActive: true,
    },
    select: { id: true },
  });

  if (!member) {
    throw new Error("Integrante não encontrado na equipe ativa.");
  }

  return prisma.$transaction(async (tx) => {
    const existingCount = await tx.memberDevelopmentGoal.count({
      where: {
        teamId,
        memberId: input.memberId,
        level: input.level,
      },
    });

    const initialTasks = (input.initialTasks ?? [])
      .map((t) => ({
        title: t.title.trim(),
        description: t.description?.trim() || null,
      }))
      .filter((t) => t.title.length >= 2);

    const created = await tx.memberDevelopmentGoal.create({
      data: {
        teamId,
        memberId: input.memberId,
        level: input.level,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        dueDate: parseDateOnlyToUtc(input.dueDate),
        sortOrder: existingCount,
        createdById: actor.id,
        tasks:
          initialTasks.length > 0
            ? {
                create: initialTasks.map((task, idx) => ({
                  title: task.title,
                  description: task.description,
                  sortOrder: idx,
                })),
              }
            : undefined,
      },
      select: { id: true },
    });

    const progression = await recalculateAndSyncMemberLevel(tx, input.memberId);

    return {
      goalId: created.id,
      progression,
    };
  });
}

export async function updateDevelopmentGoalService(
  actor: AuthenticatedUserDTO,
  input: UpdateDevelopmentGoalInput
): Promise<{ progression: LevelProgressionResultDTO }> {
  assertManagerRole(actor);
  const { teamId } = await resolveTeamIdForActor(actor);

  const existing = await prisma.memberDevelopmentGoal.findFirst({
    where: {
      id: input.goalId,
      teamId,
    },
    select: { id: true, memberId: true },
  });

  if (!existing) {
    throw new Error("Meta de desenvolvimento não encontrada.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.memberDevelopmentGoal.update({
      where: { id: existing.id },
      data: {
        level: input.level,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        dueDate: parseDateOnlyToUtc(input.dueDate),
      },
    });

    const progression = await recalculateAndSyncMemberLevel(
      tx,
      existing.memberId
    );
    return { progression };
  });
}

export async function deleteDevelopmentGoalService(
  actor: AuthenticatedUserDTO,
  input: DeleteDevelopmentGoalInput
): Promise<{ progression: LevelProgressionResultDTO }> {
  assertManagerRole(actor);
  const { teamId } = await resolveTeamIdForActor(actor);

  const existing = await prisma.memberDevelopmentGoal.findFirst({
    where: {
      id: input.goalId,
      teamId,
    },
    select: { id: true, memberId: true },
  });

  if (!existing) {
    throw new Error("Meta de desenvolvimento não encontrada.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.memberDevelopmentGoal.delete({
      where: { id: existing.id },
    });

    const progression = await recalculateAndSyncMemberLevel(
      tx,
      existing.memberId
    );
    return { progression };
  });
}

export async function createDevelopmentTaskService(
  actor: AuthenticatedUserDTO,
  input: CreateDevelopmentTaskInput
): Promise<{ taskId: string; progression: LevelProgressionResultDTO }> {
  assertManagerRole(actor);
  const { teamId } = await resolveTeamIdForActor(actor);

  const goal = await prisma.memberDevelopmentGoal.findFirst({
    where: {
      id: input.goalId,
      teamId,
    },
    select: { id: true, memberId: true },
  });

  if (!goal) {
    throw new Error("Meta de desenvolvimento não encontrada.");
  }

  return prisma.$transaction(async (tx) => {
    const existingCount = await tx.memberDevelopmentTask.count({
      where: { goalId: goal.id },
    });

    const task = await tx.memberDevelopmentTask.create({
      data: {
        goalId: goal.id,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        sortOrder: existingCount,
      },
      select: { id: true },
    });

    const progression = await recalculateAndSyncMemberLevel(tx, goal.memberId);

    return {
      taskId: task.id,
      progression,
    };
  });
}

export async function updateDevelopmentTaskService(
  actor: AuthenticatedUserDTO,
  input: UpdateDevelopmentTaskInput
): Promise<{ taskId: string }> {
  assertManagerRole(actor);
  const { teamId } = await resolveTeamIdForActor(actor);

  const existing = await prisma.memberDevelopmentTask.findFirst({
    where: {
      id: input.taskId,
      goal: { teamId },
    },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("Tarefa de desenvolvimento não encontrada.");
  }

  await prisma.memberDevelopmentTask.update({
    where: { id: existing.id },
    data: {
      title: input.title.trim(),
      description: input.description?.trim() || null,
    },
  });

  return { taskId: existing.id };
}

export async function toggleDevelopmentTaskService(
  actor: AuthenticatedUserDTO,
  input: ToggleDevelopmentTaskInput
): Promise<{ progression: LevelProgressionResultDTO }> {
  assertManagerRole(actor);
  const { teamId } = await resolveTeamIdForActor(actor);

  const existing = await prisma.memberDevelopmentTask.findFirst({
    where: {
      id: input.taskId,
      goal: { teamId },
    },
    select: {
      id: true,
      goal: { select: { memberId: true } },
    },
  });

  if (!existing) {
    throw new Error("Tarefa de desenvolvimento não encontrada.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.memberDevelopmentTask.update({
      where: { id: existing.id },
      data: {
        isCompleted: input.isCompleted,
        completedAt: input.isCompleted ? new Date() : null,
        completedById: input.isCompleted ? actor.id : null,
      },
    });

    const progression = await recalculateAndSyncMemberLevel(
      tx,
      existing.goal.memberId
    );
    return { progression };
  });
}

export async function deleteDevelopmentTaskService(
  actor: AuthenticatedUserDTO,
  input: DeleteDevelopmentTaskInput
): Promise<{ progression: LevelProgressionResultDTO }> {
  assertManagerRole(actor);
  const { teamId } = await resolveTeamIdForActor(actor);

  const existing = await prisma.memberDevelopmentTask.findFirst({
    where: {
      id: input.taskId,
      goal: { teamId },
    },
    select: {
      id: true,
      goal: { select: { memberId: true } },
    },
  });

  if (!existing) {
    throw new Error("Tarefa de desenvolvimento não encontrada.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.memberDevelopmentTask.delete({
      where: { id: existing.id },
    });

    const progression = await recalculateAndSyncMemberLevel(
      tx,
      existing.goal.memberId
    );
    return { progression };
  });
}
