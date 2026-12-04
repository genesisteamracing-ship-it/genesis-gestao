import { Prisma, TaskStatus, UserRole } from "@prisma/client";
import { syncRecurringMilestonesForTeamService } from "@/services/recurring-milestone-service";
import {
  normalizePhaseName,
  type DeleteGanttPhaseInput,
  type SaveGanttPhaseInput,
} from "@/lib/gantt-phases";
import { prisma } from "@/lib/prisma";
import { canManageTask } from "@/lib/task-permissions";
import {
  calculateEndDateFromPert,
  calculateEndDateFromPessimistic,
  createsCycle,
  missingLinks,
  parseTaskDate,
} from "@/lib/task-schedule";
import type {
  CreateTaskInput,
  DeleteMilestoneInput,
  DeleteTaskInput,
  EdgeInput,
  EditTaskInput,
  ReorderTasksInput,
  RescheduleTaskInput,
  RiskPathInput,
  SaveMilestoneInput,
  UpdateMilestoneCheckInput,
  UpdateMyTaskStatusInput,
} from "@/lib/validations/tasks";
import type { AuthenticatedUserDTO } from "@/types/auth";
import type { TaskPerson, TaskWorkspace } from "@/types/tasks";

type Scope = {
  teamId: string;
  actorId: string;
  actorRole: UserRole;
  actorJobTitle: string | null;
  canEdit: boolean;
};
export class TaskError extends Error {}

export async function resolveTaskScope(user: AuthenticatedUserDTO | null): Promise<Scope | null> {
  if (!user?.permissions.tasks || !user.teamId) return null;
  const [team, actor] = await Promise.all([
    prisma.team.findFirst({ where: { id: user.teamId, isActive: true }, select: { id: true } }),
    prisma.user.findFirst({
      where: { id: user.id, isActive: true },
      select: { id: true, teamId: true, role: true, jobTitle: true, canAccessTasks: true },
    }),
  ]);
  if (!team || !actor) return null;
  if (actor.role !== UserRole.SUPER_ADMIN && (actor.teamId !== team.id || !actor.canAccessTasks)) return null;
  return {
    teamId: team.id,
    actorId: actor.id,
    actorRole: actor.role,
    actorJobTitle: actor.jobTitle,
    canEdit: actor.role !== UserRole.AUDITOR && user.role !== UserRole.AUDITOR,
  };
}

function requireWrite(scope: Scope, teamId: string) {
  if (!scope.canEdit) throw new TaskError("Você tem acesso somente para consulta.");
  if (scope.teamId !== teamId) throw new TaskError("A equipe ativa mudou. Recarregue a página.");
}

async function requireActiveEditor(tx: Prisma.TransactionClient, scope: Scope) {
  const [team, actor] = await Promise.all([
    tx.team.findFirst({ where: { id: scope.teamId, isActive: true }, select: { id: true } }),
    tx.user.findFirst({
      where: {
        id: scope.actorId,
        isActive: true,
        OR: [
          { role: UserRole.SUPER_ADMIN },
          { teamId: scope.teamId, role: { not: UserRole.AUDITOR }, canAccessTasks: true },
        ],
      },
      select: { id: true, name: true, role: true, jobTitle: true },
    }),
  ]);
  if (!team || !actor) throw new TaskError("Seu acesso à equipe mudou. Recarregue a página.");
  return actor;
}

const memberSelect = { id: true, name: true, isActive: true, teamId: true } as const;
type LiveMember = Prisma.UserGetPayload<{ select: typeof memberSelect }>;

function person(teamId: string, key: string, name: string, live: LiveMember | null, isGlobalAuthor = false): TaskPerson {
  const current = live && (isGlobalAuthor || live.teamId === teamId) ? live : null;
  return { key, name: current?.name ?? name, available: current?.isActive ?? false };
}

export async function getTaskWorkspace({
  teamId,
  actorId,
  actorRole,
  actorJobTitle,
  canEdit,
}: Scope): Promise<TaskWorkspace> {
  await syncRecurringMilestonesForTeamService(teamId);

  const [members, tasks, edges, paths, phases, milestones] = await prisma.$transaction([
    prisma.user.findMany({ where: { teamId, isActive: true }, select: memberSelect, orderBy: [{ name: "asc" }, { id: "asc" }] }),
    prisma.task.findMany({
      where: { teamId }, orderBy: [{ sortOrder: "asc" }, { startDate: "asc" }, { title: "asc" }, { id: "asc" }],
      include: {
        creator: { select: { ...memberSelect, role: true } },
        assignments: { include: { user: { select: memberSelect } }, orderBy: [{ role: "asc" }, { memberKey: "asc" }] },
      },
    }),
    prisma.taskDependency.findMany({ where: { teamId }, select: { predecessorId: true, successorId: true } }),
    prisma.riskPath.findMany({ where: { teamId }, orderBy: [{ name: "asc" }, { id: "asc" }], include: { steps: { orderBy: { position: "asc" } } } }),
    prisma.ganttPhase.findMany({
      where: { teamId },
      orderBy: [{ sortOrder: "asc" }, { startDate: "asc" }, { id: "asc" }],
    }),
    prisma.ganttMilestone.findMany({
      where: { teamId },
      orderBy: [{ targetDate: "asc" }, { title: "asc" }, { id: "asc" }],
      include: {
        criteria: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
        tasks: { orderBy: { createdAt: "asc" }, select: { taskId: true } },
        checks: true,
      },
    }),
  ], { isolationLevel: "RepeatableRead" });
  return {
    teamId, currentUserId: actorId, canEdit, edges,
    members: members.map((member) => person(teamId, member.id, member.name, member)),
    tasks: tasks.map((task) => ({
      id: task.id, title: task.title, description: task.description, deliveryGroup: task.deliveryGroup,
      startDate: task.startDate.toISOString().slice(0, 10), endDate: task.endDate.toISOString().slice(0, 10),
      baselineStartDate: (task.baselineStartDate ?? task.startDate).toISOString().slice(0, 10),
      baselineEndDate: (task.baselineEndDate ?? task.endDate).toISOString().slice(0, 10),
      isAtRisk: task.isAtRisk,
      isCritical: task.isCritical,
      optimisticDays: task.optimisticDays,
      mostLikelyDays: task.mostLikelyDays,
      pessimisticDays: task.pessimisticDays,
      status: task.status,
      completedAt: task.completedAt ? task.completedAt.toISOString() : null,
      cancelledAt: task.cancelledAt ? task.cancelledAt.toISOString() : null,
      revision: task.revision,
      canManage:
        canEdit &&
        canManageTask(
          { id: actorId, role: actorRole, jobTitle: actorJobTitle },
          task.creatorUserId ?? task.creatorKey,
        ),
      roles: [
        {
          role: "A",
          person: person(
            teamId, task.creatorKey, task.creatorName, task.creator,
            task.creator?.role === UserRole.SUPER_ADMIN,
          ),
        },
        ...task.assignments.map((row) => ({ role: row.role, person: person(teamId, row.memberKey, row.memberName, row.user) })),
      ],
    })),
    paths: paths.map(({ id, name, reason, revision, steps }) => {
      const taskIds = steps.map((step) => step.taskId);
      return { id, name, reason, revision, taskIds, missing: missingLinks(taskIds, edges) };
    }),
    phases: phases.map((phase) => ({
      id: phase.id,
      name: phase.name,
      startDate: phase.startDate.toISOString().slice(0, 10),
      endDate: phase.endDate.toISOString().slice(0, 10),
      color: phase.color,
      sortOrder: phase.sortOrder,
    })),
    milestones: milestones.map((milestone) => ({
      id: milestone.id,
      title: milestone.title,
      description: milestone.description,
      targetDate: milestone.targetDate.toISOString().slice(0, 10),
      phaseId: milestone.phaseId,
      recurringMilestoneId: milestone.recurringMilestoneId,
      deliveryGroup: milestone.deliveryGroup,
      revision: milestone.revision,
      criteria: milestone.criteria.map((criterion) => ({
        id: criterion.id,
        title: criterion.title,
        sortOrder: criterion.sortOrder,
      })),
      taskIds: milestone.tasks.map((link) => link.taskId),
      checks: milestone.checks.map((check) => ({
        criterionId: check.criterionId,
        taskId: check.taskId,
        status: check.status,
        notes: check.notes,
        checkedByName: check.checkedByName,
        checkedAt: check.checkedAt ? check.checkedAt.toISOString() : null,
      })),
    })),
  };
}

async function serializable<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(operation, { isolationLevel: "Serializable" });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2034") throw error;
    }
  }
  throw new TaskError("Os dados mudaram ao mesmo tempo. Recarregue e tente novamente.");
}

export async function saveTask(scope: Scope, input: CreateTaskInput | EditTaskInput): Promise<string> {
  requireWrite(scope, input.teamId);
  const { teamId } = scope;
  return serializable(async (tx) => {
    const actor = await requireActiveEditor(tx, scope);
    const startDate = parseTaskDate(input.startDate);
    const derivedPertEnd = calculateEndDateFromPert(
      input.startDate,
      input.optimisticDays,
      input.mostLikelyDays,
      input.pessimisticDays,
    );
    if (!("id" in input) && !derivedPertEnd) {
      throw new TaskError("Preencha as estimativas PERT (O, M e P) para calcular a data de término.");
    }
    const effectiveEndIso = derivedPertEnd ?? input.endDate;
    const endDate = parseTaskDate(effectiveEndIso);
    if (!startDate || !endDate || endDate < startDate) {
      throw new TaskError("Informe um intervalo de datas válido.");
    }
    const fields = {
      title: input.title,
      description: input.description || null,
      deliveryGroup: input.deliveryGroup,
      startDate,
      endDate,
      optimisticDays: input.optimisticDays ?? null,
      mostLikelyDays: input.mostLikelyDays ?? null,
      pessimisticDays: input.pessimisticDays ?? null,
    };
    let taskId: string;
    if ("id" in input) {
      taskId = input.id;
      const current = await tx.task.findFirst({
        where: { id: taskId, teamId, revision: input.revision },
        select: {
          status: true,
          creatorUserId: true,
          creatorKey: true,
          startDate: true,
          endDate: true,
          baselineStartDate: true,
          baselineEndDate: true,
        },
      });
      if (!current) throw new TaskError("Tarefa não encontrada ou atualizada. Recarregue a página.");
      if (!canManageTask(actor, current.creatorUserId ?? current.creatorKey)) {
        throw new TaskError(
          "Somente o criador da tarefa, a gestora de projetos, técnico ou administrador podem alterar esta tarefa.",
        );
      }
      const nextBaselineStart = input.baselineStartDate
        ? parseTaskDate(input.baselineStartDate)
        : (current.baselineStartDate ?? current.startDate);
      const nextBaselineEnd = input.baselineEndDate
        ? parseTaskDate(input.baselineEndDate)
        : (current.baselineEndDate ?? current.endDate);
      if (!nextBaselineStart || !nextBaselineEnd || nextBaselineEnd < nextBaselineStart) {
        throw new TaskError("Informe um intervalo de linha de base válido.");
      }
      const { count } = await tx.task.updateMany({
        where: { id: taskId, teamId, revision: input.revision },
        data: {
          ...fields,
          baselineStartDate: nextBaselineStart,
          baselineEndDate: nextBaselineEnd,
          ...(input.isAtRisk !== undefined ? { isAtRisk: input.isAtRisk } : {}),
          ...(input.isCritical !== undefined ? { isCritical: input.isCritical } : {}),
          status: input.status,
          ...buildStatusTimestamps(input.status, current.status),
          revision: { increment: 1 },
        },
      });
      if (!count) throw new TaskError("Tarefa não encontrada ou atualizada. Recarregue a página.");
    } else {
      const last = await tx.task.aggregate({ where: { teamId }, _max: { sortOrder: true } });
      const sortOrder = (last._max.sortOrder ?? -1) + 1;
      const derivedPessimisticEnd = calculateEndDateFromPessimistic(
        input.startDate,
        input.pessimisticDays,
      );
      const initialBaselineEnd =
        (derivedPessimisticEnd ? parseTaskDate(derivedPessimisticEnd) : null) ?? endDate;
      const task = await tx.task.create({
        data: {
          ...fields,
          baselineStartDate: startDate,
          baselineEndDate: initialBaselineEnd,
          isAtRisk: input.isAtRisk ?? false,
          isCritical: input.isCritical ?? false,
          teamId,
          sortOrder,
          creatorKey: scope.actorId,
          creatorName: actor.name,
          creatorUserId: scope.actorId,
        },
        select: { id: true },
      });
      taskId = task.id;
    }

    const old = await tx.taskAssignment.findMany({ where: { teamId, taskId } });
    const key = (row: { memberKey: string; role: string }) => JSON.stringify([row.memberKey, row.role]);
    const currentKeys = new Set(old.map(key));
    const nextKeys = new Set(input.assignments.map(key));
    const additions = input.assignments.filter((row) => !currentKeys.has(key(row)));
    const people = await tx.user.findMany({
      where: { id: { in: additions.map((row) => row.memberKey) }, teamId, isActive: true },
      select: { id: true, name: true },
    });
    const names = new Map(people.map((row) => [row.id, row.name]));
    const newRows = additions.map((row) => {
      const name = names.get(row.memberKey);
      if (!name) throw new TaskError("Escolha um integrante ativo desta equipe para cada novo papel.");
      return { ...row, teamId, taskId, userId: row.memberKey, memberName: name };
    });
    const removals = old.filter((row) => !nextKeys.has(key(row))).map(({ memberKey, role }) => ({ memberKey, role }));
    if (removals.length) await tx.taskAssignment.deleteMany({ where: { teamId, taskId, OR: removals } });
    if (newRows.length) await tx.taskAssignment.createMany({ data: newRows });
    return taskId;
  });
}

function buildStatusTimestamps(nextStatus: TaskStatus, currentStatus?: TaskStatus) {
  if (nextStatus === TaskStatus.DONE) {
    return {
      completedAt: currentStatus === TaskStatus.DONE ? undefined : new Date(),
      cancelledAt: null,
    };
  }
  if (nextStatus === TaskStatus.CANCELLED) {
    return {
      completedAt: null,
      cancelledAt: currentStatus === TaskStatus.CANCELLED ? undefined : new Date(),
    };
  }
  return { completedAt: null, cancelledAt: null };
}

export async function updateTaskStatus(scope: Scope, input: UpdateMyTaskStatusInput): Promise<void> {
  requireWrite(scope, input.teamId);
  await serializable(async (tx) => {
    await requireActiveEditor(tx, scope);
    const existing = await tx.task.findFirst({
      where: { id: input.taskId, teamId: scope.teamId },
      select: { id: true, status: true, revision: true },
    });
    if (!existing) throw new TaskError("Tarefa não encontrada.");
    if (existing.revision !== input.revision) {
      throw new TaskError("A tarefa foi atualizada por outro integrante. Recarregue para ver a versão atual.");
    }
    const timestamps = buildStatusTimestamps(input.status, existing.status);
    const { count } = await tx.task.updateMany({
      where: { id: input.taskId, teamId: scope.teamId, revision: input.revision },
      data: {
        status: input.status,
        ...timestamps,
        revision: { increment: 1 },
      },
    });
    if (!count) {
      throw new TaskError("A tarefa foi atualizada por outro integrante. Recarregue para ver a versão atual.");
    }
  });
}

export async function deleteTask(scope: Scope, input: DeleteTaskInput): Promise<void> {
  requireWrite(scope, input.teamId);
  await serializable(async (tx) => {
    const actor = await requireActiveEditor(tx, scope);
    const existing = await tx.task.findFirst({
      where: { id: input.id, teamId: scope.teamId },
      select: { creatorUserId: true, creatorKey: true },
    });
    if (!existing) throw new TaskError("Tarefa não encontrada.");
    if (!canManageTask(actor, existing.creatorUserId ?? existing.creatorKey)) {
      throw new TaskError(
        "Somente o criador da tarefa, a gestora de projetos, técnico ou administrador podem excluir esta tarefa.",
      );
    }
    const { count } = await tx.task.deleteMany({
      where: { id: input.id, teamId: scope.teamId },
    });
    if (!count) throw new TaskError("Tarefa não encontrada.");
  });
}

export async function changeDependency(scope: Scope, input: EdgeInput, add: boolean) {
  requireWrite(scope, input.teamId);
  const { teamId } = scope;
  const { predecessorId, successorId } = input;
  const edge = { teamId, predecessorId, successorId };
  await serializable(async (tx) => {
    await requireActiveEditor(tx, scope);
    if (!add) {
      await tx.taskDependency.deleteMany({ where: edge });
      return;
    }
    const count = await tx.task.count({ where: { teamId, id: { in: [predecessorId, successorId] } } });
    if (count !== 2) throw new TaskError("Escolha duas tarefas diferentes da sua equipe.");
    const edges = await tx.taskDependency.findMany({ where: { teamId } });
    if (edges.some((item) => item.predecessorId === predecessorId && item.successorId === successorId)) {
      throw new TaskError("Esta dependência já existe.");
    }
    if (createsCycle(edges, predecessorId, successorId)) throw new TaskError("Esta dependência criaria um ciclo.");
    await tx.taskDependency.create({ data: edge });
  });
}

export async function saveRiskPath(scope: Scope, input: RiskPathInput) {
  requireWrite(scope, input.teamId);
  const { teamId } = scope;
  await serializable(async (tx) => {
    await requireActiveEditor(tx, scope);
    const count = await tx.task.count({ where: { teamId, id: { in: input.taskIds } } });
    if (input.taskIds.length < 2 || count !== input.taskIds.length) throw new TaskError("Escolha tarefas diferentes da sua equipe.");
    const edges = await tx.taskDependency.findMany({ where: { teamId } });
    if (missingLinks(input.taskIds, edges).length) throw new TaskError("Cada etapa precisa depender diretamente da anterior.");
    const fields = { name: input.name, reason: input.reason };
    let pathId: string;
    if (input.edit) {
      pathId = input.edit.id;
      const { count } = await tx.riskPath.updateMany({
        where: { id: pathId, teamId, revision: input.edit.revision },
        data: { ...fields, revision: { increment: 1 } },
      });
      if (!count) throw new TaskError("Caminho não encontrado ou atualizado. Recarregue a página.");
      await tx.riskPathStep.deleteMany({ where: { teamId, pathId } });
    } else {
      ({ id: pathId } = await tx.riskPath.create({ data: { ...fields, teamId }, select: { id: true } }));
    }
    await tx.riskPathStep.createMany({ data: input.taskIds.map((taskId, position) => ({ teamId, pathId, taskId, position })) });
  });
}

export async function rescheduleTask(scope: Scope, input: RescheduleTaskInput) {
  requireWrite(scope, input.teamId);
  const { teamId } = scope;
  await serializable(async (tx) => {
    const actor = await requireActiveEditor(tx, scope);
    const startDate = parseTaskDate(input.startDate);
    const endDate = parseTaskDate(input.endDate);
    if (!startDate || !endDate || endDate < startDate) {
      throw new TaskError("Informe um intervalo de datas válido.");
    }
    const current = await tx.task.findFirst({
      where: { id: input.taskId, teamId, revision: input.revision },
      select: {
        creatorUserId: true,
        creatorKey: true,
        startDate: true,
        endDate: true,
        baselineStartDate: true,
        baselineEndDate: true,
      },
    });
    if (!current) throw new TaskError("Tarefa não encontrada ou atualizada. Recarregue a página.");
    if (!canManageTask(actor, current.creatorUserId ?? current.creatorKey)) {
      throw new TaskError(
        "Somente o criador da tarefa, a gestora de projetos, técnico ou administrador podem alterar esta tarefa.",
      );
    }
    const { count } = await tx.task.updateMany({
      where: { id: input.taskId, teamId, revision: input.revision },
      data: {
        startDate,
        endDate,
        baselineStartDate: current.baselineStartDate ?? current.startDate,
        baselineEndDate: current.baselineEndDate ?? current.endDate,
        revision: { increment: 1 },
      },
    });
    if (!count) throw new TaskError("Tarefa não encontrada ou atualizada. Recarregue a página.");
  });
}

export async function reorderTasks(scope: Scope, input: ReorderTasksInput) {
  requireWrite(scope, input.teamId);
  const { teamId } = scope;
  await serializable(async (tx) => {
    await requireActiveEditor(tx, scope);
    const allTasks = await tx.task.findMany({
      where: { teamId },
      orderBy: [{ sortOrder: "asc" }, { startDate: "asc" }, { title: "asc" }, { id: "asc" }],
      select: { id: true },
    });
    const allIds = new Set(allTasks.map((t) => t.id));
    if (input.taskIds.some((id) => !allIds.has(id))) {
      throw new TaskError("Algumas tarefas selecionadas não pertencem à equipe ativa.");
    }
    const subsetSet = new Set(input.taskIds);
    let subsetIndex = 0;
    const mergedOrder = allTasks.map((task) => {
      if (subsetSet.has(task.id)) {
        const nextId = input.taskIds[subsetIndex];
        subsetIndex += 1;
        return nextId;
      }
      return task.id;
    });
    await Promise.all(
      mergedOrder.map((id, index) =>
        tx.task.updateMany({ where: { id, teamId }, data: { sortOrder: index } }),
      ),
    );
  });
}

export async function saveMilestone(scope: Scope, input: SaveMilestoneInput): Promise<string> {
  requireWrite(scope, input.teamId);
  const { teamId } = scope;
  const parsedTargetDate = parseTaskDate(input.targetDate);
  if (!parsedTargetDate) throw new TaskError("Informe uma data válida para o marco.");

  return serializable(async (tx) => {
    const actor = await requireActiveEditor(tx, scope);

    let effectiveTargetDate = parsedTargetDate;
    let effectivePhaseId: string | null | undefined = input.phaseId;
    if (input.phaseId) {
      const linkedPhase = await tx.ganttPhase.findFirst({
        where: { id: input.phaseId, teamId },
        select: { id: true, endDate: true },
      });
      if (!linkedPhase) {
        throw new TaskError("Fase vinculada não encontrada nesta equipe.");
      }
      effectivePhaseId = linkedPhase.id;
      effectiveTargetDate = linkedPhase.endDate;
    }

    if (input.taskIds.length > 0) {
      const taskCount = await tx.task.count({
        where: { teamId, id: { in: input.taskIds } },
      });
      if (taskCount !== input.taskIds.length) {
        throw new TaskError("Algumas tarefas selecionadas não pertencem à equipe ativa.");
      }
    }

    let milestoneId: string;
    if (input.id) {
      milestoneId = input.id;
      const { count } = await tx.ganttMilestone.updateMany({
        where: { id: milestoneId, teamId, revision: input.revision ?? 0 },
        data: {
          title: input.title,
          description: input.description || null,
          targetDate: effectiveTargetDate,
          ...(effectivePhaseId !== undefined ? { phaseId: effectivePhaseId } : {}),
          revision: { increment: 1 },
        },
      });
      if (!count) {
        throw new TaskError("Marco não encontrado ou atualizado. Recarregue a página.");
      }

      const existingCriteria = await tx.milestoneCriterion.findMany({
        where: { teamId, milestoneId },
        select: { id: true },
      });
      const existingCriteriaIds = new Set(existingCriteria.map((item) => item.id));
      const keptCriterionIds = new Set(
        input.criteria
          .map((item) => item.id)
          .filter((criterionId): criterionId is string => Boolean(criterionId && existingCriteriaIds.has(criterionId))),
      );

      const removedCriteriaIds = existingCriteria
        .map((item) => item.id)
        .filter((criterionId) => !keptCriterionIds.has(criterionId));
      if (removedCriteriaIds.length > 0) {
        await tx.milestoneCriterion.deleteMany({
          where: { teamId, milestoneId, id: { in: removedCriteriaIds } },
        });
      }

      for (const [sortOrder, criterion] of input.criteria.entries()) {
        if (criterion.id && existingCriteriaIds.has(criterion.id)) {
          await tx.milestoneCriterion.updateMany({
            where: { id: criterion.id, teamId, milestoneId },
            data: { title: criterion.title, sortOrder },
          });
        } else {
          await tx.milestoneCriterion.create({
            data: { teamId, milestoneId, title: criterion.title, sortOrder },
          });
        }
      }

      const existingLinks = await tx.milestoneTask.findMany({
        where: { teamId, milestoneId },
        select: { taskId: true },
      });
      const existingTaskIds = new Set(existingLinks.map((link) => link.taskId));
      const nextTaskIds = new Set(input.taskIds);

      const removedTaskIds = existingLinks
        .map((link) => link.taskId)
        .filter((taskId) => !nextTaskIds.has(taskId));
      if (removedTaskIds.length > 0) {
        await tx.milestoneCriterionCheck.deleteMany({
          where: { teamId, milestoneId, taskId: { in: removedTaskIds } },
        });
        await tx.milestoneTask.deleteMany({
          where: { teamId, milestoneId, taskId: { in: removedTaskIds } },
        });
      }

      const addedTaskIds = input.taskIds.filter((taskId) => !existingTaskIds.has(taskId));
      if (addedTaskIds.length > 0) {
        await tx.milestoneTask.createMany({
          data: addedTaskIds.map((taskId) => ({ teamId, milestoneId, taskId })),
        });
      }
    } else {
      const created = await tx.ganttMilestone.create({
        data: {
          teamId,
          title: input.title,
          description: input.description || null,
          targetDate: effectiveTargetDate,
          phaseId: effectivePhaseId ?? null,
          creatorKey: scope.actorId,
          creatorName: actor.name,
          creatorUserId: scope.actorId,
        },
        select: { id: true },
      });
      milestoneId = created.id;

      await tx.milestoneCriterion.createMany({
        data: input.criteria.map((criterion, sortOrder) => ({
          teamId,
          milestoneId,
          title: criterion.title,
          sortOrder,
        })),
      });

      if (input.taskIds.length > 0) {
        await tx.milestoneTask.createMany({
          data: input.taskIds.map((taskId) => ({ teamId, milestoneId, taskId })),
        });
      }
    }

    return milestoneId;
  });
}

export async function deleteMilestone(scope: Scope, input: DeleteMilestoneInput): Promise<void> {
  requireWrite(scope, input.teamId);
  await serializable(async (tx) => {
    await requireActiveEditor(tx, scope);
    const { count } = await tx.ganttMilestone.deleteMany({
      where: { id: input.id, teamId: scope.teamId },
    });
    if (!count) throw new TaskError("Marco não encontrado.");
  });
}

export async function updateMilestoneCheck(
  scope: Scope,
  input: UpdateMilestoneCheckInput,
): Promise<void> {
  requireWrite(scope, input.teamId);
  const { teamId } = scope;

  await serializable(async (tx) => {
    const actor = await requireActiveEditor(tx, scope);

    const [criterion, link] = await Promise.all([
      tx.milestoneCriterion.findFirst({
        where: { id: input.criterionId, milestoneId: input.milestoneId, teamId },
        select: { id: true },
      }),
      tx.milestoneTask.findFirst({
        where: { milestoneId: input.milestoneId, taskId: input.taskId, teamId },
        select: { taskId: true },
      }),
    ]);

    if (!criterion || !link) {
      throw new TaskError("Marco, critério ou tarefa vinculada não encontrados.");
    }

    const nextNotes = input.notes?.trim() ? input.notes.trim() : null;
    const isPending = input.status === "PENDING";

    await tx.milestoneCriterionCheck.upsert({
      where: {
        teamId_milestoneId_criterionId_taskId: {
          teamId,
          milestoneId: input.milestoneId,
          criterionId: input.criterionId,
          taskId: input.taskId,
        },
      },
      update: {
        status: input.status,
        notes: nextNotes,
        checkedByName: actor.name,
        checkedAt: isPending ? null : new Date(),
      },
      create: {
        teamId,
        milestoneId: input.milestoneId,
        criterionId: input.criterionId,
        taskId: input.taskId,
        status: input.status,
        notes: nextNotes,
        checkedByName: actor.name,
        checkedAt: isPending ? null : new Date(),
      },
    });
  });
}

export async function saveGanttPhase(
  scope: Scope,
  input: SaveGanttPhaseInput,
): Promise<string> {
  requireWrite(scope, input.teamId);
  const { teamId } = scope;
  const startDate = parseTaskDate(input.startDate);
  const endDate = parseTaskDate(input.endDate);
  if (!startDate || !endDate || startDate > endDate) {
    throw new TaskError("Informe um intervalo de datas válido para a fase.");
  }

  return serializable(async (tx) => {
    await requireActiveEditor(tx, scope);

    let savedPhaseId: string;
    if (input.id) {
      const existing = await tx.ganttPhase.findFirst({
        where: { id: input.id, teamId },
        select: { id: true },
      });
      if (!existing) {
        throw new TaskError("Fase não encontrada nesta equipe.");
      }

      await tx.ganttPhase.update({
        where: { id: existing.id },
        data: {
          name: input.name,
          startDate,
          endDate,
          color: input.color,
          ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        },
      });
      savedPhaseId = existing.id;
    } else {
      const existingCount = await tx.ganttPhase.count({ where: { teamId } });
      const created = await tx.ganttPhase.create({
        data: {
          teamId,
          name: input.name,
          startDate,
          endDate,
          color: input.color,
          sortOrder: input.sortOrder ?? existingCount,
        },
        select: { id: true },
      });
      savedPhaseId = created.id;
    }

    const normalizedSavedName = normalizePhaseName(input.name);
    const teamMilestones = await tx.ganttMilestone.findMany({
      where: { teamId },
      select: {
        id: true,
        phaseId: true,
        recurringMilestone: { select: { phaseName: true } },
      },
    });

    const milestoneIdsToSync = teamMilestones
      .filter((item) => {
        if (item.phaseId === savedPhaseId) return true;
        const recurringPhaseName = item.recurringMilestone?.phaseName;
        return (
          Boolean(recurringPhaseName) &&
          normalizePhaseName(recurringPhaseName) === normalizedSavedName
        );
      })
      .map((item) => item.id);

    if (milestoneIdsToSync.length > 0) {
      await tx.ganttMilestone.updateMany({
        where: { teamId, id: { in: milestoneIdsToSync } },
        data: {
          phaseId: savedPhaseId,
          targetDate: endDate,
        },
      });
    }

    return savedPhaseId;
  });
}

export async function deleteGanttPhase(
  scope: Scope,
  input: DeleteGanttPhaseInput,
): Promise<void> {
  requireWrite(scope, input.teamId);
  await serializable(async (tx) => {
    await requireActiveEditor(tx, scope);
    const { count } = await tx.ganttPhase.deleteMany({
      where: { id: input.id, teamId: scope.teamId },
    });
    if (!count) throw new TaskError("Fase não encontrada.");
  });
}
