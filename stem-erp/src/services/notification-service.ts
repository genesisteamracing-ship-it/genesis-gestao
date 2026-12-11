import { TaskStatus } from "@prisma/client";
import { formatOfficePokeMessage } from "@/lib/office-poke";
import { prisma } from "@/lib/prisma";
import type { AuthenticatedUserDTO } from "@/types/auth";
import type {
  HeaderNotificationsSnapshotDTO,
  HeaderOverdueTaskNotificationDTO,
  HeaderPokeNotificationDTO,
} from "@/types/notifications";
import type { OfficeTaskRole } from "@/types/office";

const RECENT_POKES_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_HEADER_POKES = 15;
const MAX_HEADER_OVERDUE_TASKS = 20;

export interface HeaderNotificationPokeRecord {
  id: string;
  senderId: string;
  createdAt: Date;
  readAt: Date | null;
  sender: {
    name: string;
  };
}

export interface HeaderNotificationTaskRecord {
  id: string;
  title: string;
  endDate: Date;
  status: TaskStatus;
  deliveryGroup: HeaderOverdueTaskNotificationDTO["deliveryGroup"];
  creatorUserId: string | null;
  assignments: Array<{
    userId: string | null;
    role: string;
  }>;
}

export interface HeaderNotificationsRepository {
  findRecentPokes: (params: {
    teamId: string;
    recipientId: string;
    since: Date;
    limit: number;
  }) => Promise<HeaderNotificationPokeRecord[]>;
  findActiveTeamTasks: (
    teamId: string
  ) => Promise<HeaderNotificationTaskRecord[]>;
}

const defaultRepository: HeaderNotificationsRepository = {
  findRecentPokes: async ({ teamId, recipientId, since, limit }) => {
    try {
      return await prisma.officePoke.findMany({
        where: {
          teamId,
          recipientId,
          OR: [{ readAt: null }, { createdAt: { gte: since } }],
        },
        select: {
          id: true,
          senderId: true,
          createdAt: true,
          readAt: true,
          sender: { select: { name: true } },
        },
        orderBy: [{ createdAt: "desc" }],
        take: limit,
      });
    } catch (error) {
      if (isMissingOfficePokeTableError(error)) {
        return [];
      }
      throw error;
    }
  },
  findActiveTeamTasks: async (teamId) =>
    prisma.task.findMany({
      where: {
        teamId,
        status: { in: [TaskStatus.TODO, TaskStatus.IN_PROGRESS] },
      },
      select: {
        id: true,
        title: true,
        endDate: true,
        status: true,
        deliveryGroup: true,
        creatorUserId: true,
        assignments: {
          select: {
            userId: true,
            role: true,
          },
        },
      },
      orderBy: [{ endDate: "asc" }, { title: "asc" }],
    }),
};

function isMissingOfficePokeTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? (error as { code?: unknown }).code : undefined;
  return code === "P2021";
}

function getTodayIsoDate(now: Date): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeTaskRole(role: string | undefined): OfficeTaskRole | null {
  if (role === "R" || role === "A" || role === "C" || role === "I") {
    return role;
  }
  return null;
}

export async function getHeaderNotificationsService(
  user: AuthenticatedUserDTO,
  teamId: string,
  options?: {
    repo?: HeaderNotificationsRepository;
    now?: Date;
  }
): Promise<HeaderNotificationsSnapshotDTO> {
  const repo = options?.repo ?? defaultRepository;
  const now = options?.now ?? new Date();
  const todayIso = getTodayIsoDate(now);
  const since = new Date(now.getTime() - RECENT_POKES_WINDOW_MS);

  const [pokeRecords, taskRecords] = await Promise.all([
    repo.findRecentPokes({
      teamId,
      recipientId: user.id,
      since,
      limit: MAX_HEADER_POKES,
    }),
    repo.findActiveTeamTasks(teamId),
  ]);

  const pokes: HeaderPokeNotificationDTO[] = pokeRecords.map((record) => ({
    id: record.id,
    senderId: record.senderId,
    senderName: record.sender.name,
    message: formatOfficePokeMessage(record.sender.name),
    createdAt: record.createdAt.toISOString(),
    isUnread: record.readAt === null,
  }));

  const overdueTasks: HeaderOverdueTaskNotificationDTO[] = [];
  for (const task of taskRecords) {
    if (
      task.status === TaskStatus.DONE ||
      task.status === TaskStatus.CANCELLED
    ) {
      continue;
    }

    const endDateIso = task.endDate.toISOString().slice(0, 10);
    if (endDateIso >= todayIso) {
      continue;
    }

    const userAssignment = task.assignments.find(
      (assignment) => assignment.userId === user.id
    );
    const isFallbackCreator =
      task.assignments.length === 0 && task.creatorUserId === user.id;

    if (!userAssignment && !isFallbackCreator) {
      continue;
    }

    overdueTasks.push({
      id: task.id,
      title: task.title,
      endDate: endDateIso,
      status: task.status,
      role: normalizeTaskRole(userAssignment?.role),
      deliveryGroup: task.deliveryGroup,
    });

    if (overdueTasks.length >= MAX_HEADER_OVERDUE_TASKS) {
      break;
    }
  }

  const unreadPokesCount = pokes.filter((poke) => poke.isUnread).length;
  const overdueTasksCount = overdueTasks.length;

  return {
    pokes,
    overdueTasks,
    unreadPokesCount,
    overdueTasksCount,
    totalBadgeCount: unreadPokesCount + overdueTasksCount,
    generatedAt: now.toISOString(),
  };
}
