import assert from "node:assert/strict";
import test from "node:test";
import { DeliveryGroup, TaskStatus, UserRole } from "@prisma/client";
import type { AuthenticatedUserDTO } from "@/types/auth";
import {
  getHeaderNotificationsService,
  type HeaderNotificationsRepository,
} from "../notification-service";

const mockUser: AuthenticatedUserDTO = {
  id: "user-1",
  sessionId: "sess-1",
  name: "Marina Silva",
  email: "marina@genesis.dev",
  jobTitle: "Engenheira CAD",
  role: UserRole.TEAM_LEAD,
  teamId: "team-1",
  teamName: "Equipe Gênesis",
  deliveryGroup: DeliveryGroup.ENGINEERING_CAD,
  permissions: {
    finance: true,
    roi: true,
    communication: true,
    team: true,
  },
};

test("getHeaderNotificationsService agrega cutucadas e tarefas em atraso do usuário logado", async () => {
  const repo: HeaderNotificationsRepository = {
    findRecentPokes: async () => [
      {
        id: "poke-1",
        senderId: "user-2",
        createdAt: new Date("2026-12-11T14:00:00.000Z"),
        readAt: null,
        sender: { name: "João" },
      },
      {
        id: "poke-2",
        senderId: "user-3",
        createdAt: new Date("2026-12-11T13:00:00.000Z"),
        readAt: new Date("2026-12-11T13:05:00.000Z"),
        sender: { name: "Ana" },
      },
    ],
    findActiveTeamTasks: async () => [
      {
        id: "task-overdue-assigned",
        title: "Revisar asa dianteira",
        endDate: new Date("2026-12-09T00:00:00.000Z"),
        status: TaskStatus.IN_PROGRESS,
        deliveryGroup: DeliveryGroup.ENGINEERING_CAD,
        creatorUserId: "user-2",
        assignments: [{ userId: "user-1", role: "R" }],
      },
      {
        id: "task-overdue-creator-fallback",
        title: "Fechar orçamento CNC",
        endDate: new Date("2026-12-10T00:00:00.000Z"),
        status: TaskStatus.TODO,
        deliveryGroup: DeliveryGroup.MANUFACTURING_CNC,
        creatorUserId: "user-1",
        assignments: [],
      },
      {
        id: "task-overdue-other-user",
        title: "Postar no Instagram",
        endDate: new Date("2026-12-08T00:00:00.000Z"),
        status: TaskStatus.IN_PROGRESS,
        deliveryGroup: DeliveryGroup.MARKETING_SPONSOR,
        creatorUserId: "user-2",
        assignments: [{ userId: "user-2", role: "R" }],
      },
      {
        id: "task-not-overdue",
        title: "Validar protótipo",
        endDate: new Date("2026-12-20T00:00:00.000Z"),
        status: TaskStatus.IN_PROGRESS,
        deliveryGroup: DeliveryGroup.ENGINEERING_CAD,
        creatorUserId: "user-1",
        assignments: [{ userId: "user-1", role: "A" }],
      },
      {
        id: "task-done",
        title: "Tarefa já concluída",
        endDate: new Date("2026-12-01T00:00:00.000Z"),
        status: TaskStatus.DONE,
        deliveryGroup: DeliveryGroup.ENGINEERING_CAD,
        creatorUserId: "user-1",
        assignments: [{ userId: "user-1", role: "R" }],
      },
    ],
  };

  const result = await getHeaderNotificationsService(mockUser, "team-1", {
    repo,
    now: new Date("2026-12-11T15:00:00.000Z"),
  });

  assert.equal(result.pokes.length, 2);
  assert.equal(result.pokes[0]?.message, "João cutucou você");
  assert.equal(result.pokes[0]?.isUnread, true);
  assert.equal(result.pokes[1]?.isUnread, false);

  assert.equal(result.overdueTasks.length, 2);
  assert.deepEqual(
    result.overdueTasks.map((task) => task.id),
    ["task-overdue-assigned", "task-overdue-creator-fallback"]
  );
  assert.equal(result.unreadPokesCount, 1);
  assert.equal(result.overdueTasksCount, 2);
  assert.equal(result.totalBadgeCount, 3);
});
