import { MilestoneCheckStatus, UserRole, type DeliveryGroup } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  createRecurringMilestoneSchema,
  isGanttMilestoneCompleted,
  parseDefaultCriteriaJson,
  updateRecurringMilestoneSchema,
} from "@/lib/workstation-desk";
import type { AuthenticatedUserDTO } from "@/types/auth";
import type { SectorMilestoneProgressItemDTO } from "@/types/office";
import type { RecurringSectorMilestoneDTO } from "@/types/recurring-milestones";

function assertSuperAdmin(user: AuthenticatedUserDTO): void {
  if (user.role !== UserRole.SUPER_ADMIN) {
    throw new Error(
      "Acesso negado: apenas o SuperAdmin pode gerenciar Marcos Recorrentes."
    );
  }
}

function serializeRecurringMilestone(row: {
  id: string;
  deliveryGroup: DeliveryGroup;
  title: string;
  description: string | null;
  defaultCriteria: unknown;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}): RecurringSectorMilestoneDTO {
  return {
    id: row.id,
    deliveryGroup: row.deliveryGroup,
    title: row.title,
    description: row.description,
    defaultCriteria: parseDefaultCriteriaJson(row.defaultCriteria),
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listRecurringMilestonesService(
  user: AuthenticatedUserDTO
): Promise<RecurringSectorMilestoneDTO[]> {
  assertSuperAdmin(user);

  const rows = await prisma.recurringSectorMilestone.findMany({
    orderBy: [{ deliveryGroup: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return rows.map(serializeRecurringMilestone);
}

/**
 * Garante de forma idempotente que todo marco recorrente ativo possua
 * uma instância correspondente no Gantt da equipe.
 */
export async function syncRecurringMilestonesForTeamService(
  teamId: string
): Promise<void> {
  const [activeTemplates, existingGanttMilestones, team] =
    await prisma.$transaction([
      prisma.recurringSectorMilestone.findMany({
        where: { isActive: true },
        orderBy: [{ deliveryGroup: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.ganttMilestone.findMany({
        where: {
          teamId,
          recurringMilestoneId: { not: null },
        },
        select: {
          id: true,
          recurringMilestoneId: true,
        },
      }),
      prisma.team.findUnique({
        where: { id: teamId },
        select: { seasonEndDate: true },
      }),
    ]);

  if (activeTemplates.length === 0) return;

  const existingByTemplateId = new Set(
    existingGanttMilestones
      .map((item) => item.recurringMilestoneId)
      .filter((id): id is string => Boolean(id))
  );

  const missing = activeTemplates.filter(
    (template) => !existingByTemplateId.has(template.id)
  );
  if (missing.length === 0) return;

  const defaultTargetDate =
    team?.seasonEndDate ??
    new Date(Date.UTC(new Date().getUTCFullYear(), 11, 15));

  for (const template of missing) {
    const criteriaTitles = parseDefaultCriteriaJson(template.defaultCriteria);
    const effectiveCriteria =
      criteriaTitles.length > 0 ? criteriaTitles : [template.title];

    await prisma.ganttMilestone.create({
      data: {
        teamId,
        title: template.title,
        description: template.description,
        targetDate: defaultTargetDate,
        creatorKey: "recurring-system",
        creatorName: "Marco Recorrente",
        recurringMilestoneId: template.id,
        deliveryGroup: template.deliveryGroup,
        criteria: {
          create: effectiveCriteria.map((criterionTitle, index) => ({
            title: criterionTitle,
            sortOrder: index,
          })),
        },
      },
    });
  }
}

export async function getTeamSectorMilestoneProgressService(
  teamId: string
): Promise<Map<DeliveryGroup, SectorMilestoneProgressItemDTO[]>> {
  await syncRecurringMilestonesForTeamService(teamId);

  const [templates, ganttMilestones] = await prisma.$transaction([
    prisma.recurringSectorMilestone.findMany({
      where: { isActive: true },
      orderBy: [{ deliveryGroup: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        deliveryGroup: true,
        title: true,
      },
    }),
    prisma.ganttMilestone.findMany({
      where: {
        teamId,
        recurringMilestoneId: { not: null },
      },
      select: {
        id: true,
        recurringMilestoneId: true,
        criteria: { select: { id: true } },
        tasks: { select: { taskId: true } },
        checks: { select: { status: true } },
      },
    }),
  ]);

  const ganttByTemplateId = new Map(
    ganttMilestones
      .filter((item) => Boolean(item.recurringMilestoneId))
      .map((item) => [item.recurringMilestoneId as string, item])
  );

  const result = new Map<DeliveryGroup, SectorMilestoneProgressItemDTO[]>();

  for (const template of templates) {
    const linked = ganttByTemplateId.get(template.id);
    const isCompleted = linked
      ? isGanttMilestoneCompleted({
          criteriaCount: linked.criteria.length,
          taskCount: linked.tasks.length,
          doneChecksCount: linked.checks.filter(
            (check) => check.status === MilestoneCheckStatus.APPROVED
          ).length,
          totalChecksCount: linked.checks.length,
        })
      : false;

    const list = result.get(template.deliveryGroup) ?? [];
    list.push({
      recurringMilestoneId: template.id,
      title: template.title,
      deliveryGroup: template.deliveryGroup,
      isCompleted,
    });
    result.set(template.deliveryGroup, list);
  }

  return result;
}

export async function createRecurringMilestoneService(
  user: AuthenticatedUserDTO,
  rawInput: unknown
): Promise<RecurringSectorMilestoneDTO> {
  assertSuperAdmin(user);

  const parsed = createRecurringMilestoneSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Dados inválidos.";
    throw new Error(firstIssue);
  }

  const countInSector = await prisma.recurringSectorMilestone.count({
    where: { deliveryGroup: parsed.data.deliveryGroup },
  });

  const created = await prisma.recurringSectorMilestone.create({
    data: {
      deliveryGroup: parsed.data.deliveryGroup,
      title: parsed.data.title,
      description: parsed.data.description || null,
      defaultCriteria: parsed.data.defaultCriteria,
      isActive: parsed.data.isActive,
      sortOrder: countInSector,
      createdById: user.id,
    },
  });

  if (created.isActive) {
    const activeTeams = await prisma.team.findMany({
      where: { isActive: true },
      select: { id: true },
    });
    for (const team of activeTeams) {
      await syncRecurringMilestonesForTeamService(team.id);
    }
  }

  return serializeRecurringMilestone(created);
}

export async function updateRecurringMilestoneService(
  user: AuthenticatedUserDTO,
  rawInput: unknown
): Promise<RecurringSectorMilestoneDTO> {
  assertSuperAdmin(user);

  const parsed = updateRecurringMilestoneSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Dados inválidos.";
    throw new Error(firstIssue);
  }

  const updated = await prisma.recurringSectorMilestone.update({
    where: { id: parsed.data.id },
    data: {
      deliveryGroup: parsed.data.deliveryGroup,
      title: parsed.data.title,
      description: parsed.data.description || null,
      defaultCriteria: parsed.data.defaultCriteria,
      isActive: parsed.data.isActive,
    },
  });

  await prisma.ganttMilestone.updateMany({
    where: { recurringMilestoneId: updated.id },
    data: {
      title: updated.title,
      description: updated.description,
      deliveryGroup: updated.deliveryGroup,
    },
  });

  if (updated.isActive) {
    const activeTeams = await prisma.team.findMany({
      where: { isActive: true },
      select: { id: true },
    });
    for (const team of activeTeams) {
      await syncRecurringMilestonesForTeamService(team.id);
    }
  }

  return serializeRecurringMilestone(updated);
}

export async function toggleRecurringMilestoneStatusService(
  user: AuthenticatedUserDTO,
  id: string
): Promise<RecurringSectorMilestoneDTO> {
  assertSuperAdmin(user);

  const existing = await prisma.recurringSectorMilestone.findUnique({
    where: { id },
  });
  if (!existing) {
    throw new Error("Marco recorrente não encontrado.");
  }

  const updated = await prisma.recurringSectorMilestone.update({
    where: { id },
    data: { isActive: !existing.isActive },
  });

  if (updated.isActive) {
    const activeTeams = await prisma.team.findMany({
      where: { isActive: true },
      select: { id: true },
    });
    for (const team of activeTeams) {
      await syncRecurringMilestonesForTeamService(team.id);
    }
  }

  return serializeRecurringMilestone(updated);
}

export async function deleteRecurringMilestoneService(
  user: AuthenticatedUserDTO,
  id: string
): Promise<void> {
  assertSuperAdmin(user);

  await prisma.recurringSectorMilestone.delete({
    where: { id },
  });
}
