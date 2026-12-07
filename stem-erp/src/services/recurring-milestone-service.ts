import { MilestoneCheckStatus, UserRole, type DeliveryGroup } from "@prisma/client";
import { normalizePhaseName } from "@/lib/gantt-phases";
import { prisma } from "@/lib/prisma";
import {
  createRecurringMilestoneSchema,
  DELIVERY_GROUP_VALUES,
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
  deliveryGroup: DeliveryGroup | null;
  phaseName: string | null;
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
    phaseName: row.phaseName,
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
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return rows.map(serializeRecurringMilestone);
}

export async function listAvailablePhaseNamesService(
  user: AuthenticatedUserDTO
): Promise<string[]> {
  assertSuperAdmin(user);

  const [teamPhases, templatePhases] = await prisma.$transaction([
    prisma.ganttPhase.findMany({
      select: { name: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.recurringSectorMilestone.findMany({
      where: { phaseName: { not: null } },
      select: { phaseName: true },
    }),
  ]);

  const seen = new Map<string, string>();
  for (const row of teamPhases) {
    const key = normalizePhaseName(row.name);
    if (key && !seen.has(key)) seen.set(key, row.name.trim());
  }
  for (const row of templatePhases) {
    if (!row.phaseName) continue;
    const key = normalizePhaseName(row.phaseName);
    if (key && !seen.has(key)) seen.set(key, row.phaseName.trim());
  }

  return Array.from(seen.values());
}

/**
 * Garante de forma idempotente que todo marco recorrente ativo possua
 * uma instância correspondente no Gantt da equipe e permaneça posicionado
 * no final da fase vinculada quando ela existir na equipe.
 */
export async function syncRecurringMilestonesForTeamService(
  teamId: string
): Promise<void> {
  const [activeTemplates, existingGanttMilestones, teamPhases, team] =
    await prisma.$transaction([
      prisma.recurringSectorMilestone.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.ganttMilestone.findMany({
        where: {
          teamId,
          recurringMilestoneId: { not: null },
        },
        select: {
          id: true,
          recurringMilestoneId: true,
          phaseId: true,
          targetDate: true,
          deliveryGroup: true,
        },
      }),
      prisma.ganttPhase.findMany({
        where: { teamId },
        select: {
          id: true,
          name: true,
          endDate: true,
        },
        orderBy: [{ sortOrder: "asc" }, { startDate: "asc" }],
      }),
      prisma.team.findUnique({
        where: { id: teamId },
        select: { seasonEndDate: true },
      }),
    ]);

  if (activeTemplates.length === 0) return;

  const phaseByNormalizedName = new Map(
    teamPhases.map((phase) => [normalizePhaseName(phase.name), phase])
  );

  const existingByTemplateId = new Map(
    existingGanttMilestones
      .filter((item): item is typeof item & { recurringMilestoneId: string } =>
        Boolean(item.recurringMilestoneId)
      )
      .map((item) => [item.recurringMilestoneId, item])
  );

  const defaultTargetDate =
    team?.seasonEndDate ??
    new Date(Date.UTC(new Date().getUTCFullYear(), 11, 15));

  for (const template of activeTemplates) {
    const matchedPhase = template.phaseName
      ? phaseByNormalizedName.get(normalizePhaseName(template.phaseName)) ?? null
      : null;

    const existing = existingByTemplateId.get(template.id);

    if (!existing) {
      const criteriaTitles = parseDefaultCriteriaJson(template.defaultCriteria);
      const effectiveCriteria =
        criteriaTitles.length > 0 ? criteriaTitles : [template.title];

      await prisma.ganttMilestone.create({
        data: {
          teamId,
          title: template.title,
          description: template.description,
          targetDate: matchedPhase ? matchedPhase.endDate : defaultTargetDate,
          phaseId: matchedPhase ? matchedPhase.id : null,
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
      continue;
    }

    const needsDeliveryGroupSync =
      existing.deliveryGroup !== template.deliveryGroup;
    const needsPhaseSync =
      matchedPhase !== null &&
      (existing.phaseId !== matchedPhase.id ||
        existing.targetDate.toISOString().slice(0, 10) !==
          matchedPhase.endDate.toISOString().slice(0, 10));

    if (needsDeliveryGroupSync || needsPhaseSync) {
      await prisma.ganttMilestone.update({
        where: { id: existing.id },
        data: {
          deliveryGroup: template.deliveryGroup,
          ...(matchedPhase
            ? {
                phaseId: matchedPhase.id,
                targetDate: matchedPhase.endDate,
              }
            : {}),
        },
      });
    }
  }
}

export async function getTeamSectorMilestoneProgressService(
  teamId: string
): Promise<Map<DeliveryGroup, SectorMilestoneProgressItemDTO[]>> {
  await syncRecurringMilestonesForTeamService(teamId);

  const [templates, ganttMilestones] = await prisma.$transaction([
    prisma.recurringSectorMilestone.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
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

    const targetSectors: readonly DeliveryGroup[] = template.deliveryGroup
      ? [template.deliveryGroup]
      : DELIVERY_GROUP_VALUES;

    for (const sector of targetSectors) {
      const list = result.get(sector) ?? [];
      list.push({
        recurringMilestoneId: template.id,
        title: template.title,
        deliveryGroup: sector,
        isCompleted,
      });
      result.set(sector, list);
    }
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
      phaseName: parsed.data.phaseName || null,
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

  const nextPhaseName = parsed.data.phaseName || null;

  const updated = await prisma.recurringSectorMilestone.update({
    where: { id: parsed.data.id },
    data: {
      deliveryGroup: parsed.data.deliveryGroup,
      phaseName: nextPhaseName,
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
      ...(nextPhaseName === null ? { phaseId: null } : {}),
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
