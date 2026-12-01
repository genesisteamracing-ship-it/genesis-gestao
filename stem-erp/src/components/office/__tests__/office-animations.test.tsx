import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { JSDOM } from "jsdom";
import { createElement } from "react";
import {
  cleanup,
  configure,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react";
import {
  computeAttendanceStreakDays,
  getAvatarAnimationDelayMs,
  isWithinRecentCompletionWindow,
} from "@/lib/office-layout";
import type { OfficeSnapshotDTO } from "@/types/office";
import { PixelStreakFlame, PixelWorkstationDesk } from "../office-pixel-props";
import { OfficeMemberNode } from "../office-member-node";
import { PixelAvatar } from "../pixel-avatar";
import { useOffice } from "../use-office";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost:3000/office",
});

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class DOMMatrixReadOnlyMock {
  m22 = 1;
}

class IntersectionObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.defineProperty(dom.window, "requestIdleCallback", {
  configurable: true,
  value: () => 0,
});
Object.defineProperty(dom.window, "cancelIdleCallback", {
  configurable: true,
  value: () => {},
});

Object.assign(globalThis, {
  window: dom.window,
  self: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  HTMLFormElement: dom.window.HTMLFormElement,
  SVGElement: dom.window.SVGElement,
  Element: dom.window.Element,
  Node: dom.window.Node,
  ResizeObserver: ResizeObserverMock,
  IntersectionObserver: IntersectionObserverMock,
  DOMMatrixReadOnly: DOMMatrixReadOnlyMock,
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
});

if (typeof globalThis.navigator === "undefined") {
  Object.defineProperty(globalThis, "navigator", {
    value: dom.window.navigator,
    configurable: true,
  });
}

// Evita prettyDOM gigante sobre dezenas de SVGs pixel-art em caso de falha de query
configure({
  getElementError: (message) => new Error(message ?? "Elemento não encontrado"),
});

afterEach(() => {
  cleanup();
});

function makeSnapshot(
  overrides: Partial<OfficeSnapshotDTO> = {}
): OfficeSnapshotDTO {
  return {
    teamId: "team-1",
    teamName: "Equipe Gênesis",
    currentUserId: "u-1",
    canAccessTasks: true,
    generatedAt: "2026-12-01T15:00:00.000Z",
    members: [
      {
        id: "u-1",
        name: "Marina Silva",
        email: "marina@genesis.dev",
        jobTitle: "Engenheira CAD",
        role: "TEAM_LEAD",
        deliveryGroup: "ENGINEERING_CAD",
        status: "WORKING",
        activeTask: {
          id: "t-1",
          title: "Modelagem da asa dianteira",
          description: null,
          deliveryGroup: "ENGINEERING_CAD",
          startDate: "2026-11-20",
          endDate: "2026-12-10",
          status: "IN_PROGRESS",
          role: "R",
          isOverdue: false,
          revision: 0,
        },
        activeTasksCount: 1,
        todoTasksCount: 0,
        doneTasksCount: 2,
        overdueTasksCount: 0,
        tasks: [
          {
            id: "t-1",
            title: "Modelagem da asa dianteira",
            description: null,
            deliveryGroup: "ENGINEERING_CAD",
            startDate: "2026-11-20",
            endDate: "2026-12-10",
            status: "IN_PROGRESS",
            role: "R",
            isOverdue: false,
            revision: 0,
          },
        ],
        lastLoginAt: null,
        isCurrentUser: true,
        streakDays: 3,
        recentlyCompletedAt: null,
      },
      {
        id: "u-2",
        name: "Lucas Mendes",
        email: "lucas@genesis.dev",
        jobTitle: "Operador CNC",
        role: "TEAM_LEAD",
        deliveryGroup: "MANUFACTURING_CNC",
        status: "IDLE",
        activeTask: null,
        activeTasksCount: 0,
        todoTasksCount: 0,
        doneTasksCount: 1,
        overdueTasksCount: 0,
        tasks: [],
        lastLoginAt: null,
        isCurrentUser: false,
        streakDays: 1,
        recentlyCompletedAt: null,
      },
    ],
    summary: {
      totalMembers: 2,
      workingCount: 1,
      overdueCount: 0,
      idleCount: 1,
      totalInProgressTasks: 1,
      totalDoneTasks: 3,
    },
    ...overrides,
  };
}

test("computeAttendanceStreakDays calcula corretamente dias consecutivos ancorados em hoje ou ontem", () => {
  assert.equal(computeAttendanceStreakDays([], "2026-12-01"), 0);
  assert.equal(computeAttendanceStreakDays(["2026-12-01"], "2026-12-01"), 1);
  assert.equal(
    computeAttendanceStreakDays(
      ["2026-12-01", "2026-11-30", "2026-11-29", "2026-11-29"],
      "2026-12-01"
    ),
    3
  );
  // Ancorado em ontem (ainda ativo antes do check-in de hoje)
  assert.equal(
    computeAttendanceStreakDays(["2026-11-30", "2026-11-29"], "2026-12-01"),
    2
  );
  // Quebrado há 2 dias
  assert.equal(
    computeAttendanceStreakDays(["2026-11-29", "2026-11-28"], "2026-12-01"),
    0
  );
  // Interrompido no meio da sequência
  assert.equal(
    computeAttendanceStreakDays(
      ["2026-12-01", "2026-11-30", "2026-11-28"],
      "2026-12-01"
    ),
    2
  );
});

test("getAvatarAnimationDelayMs retorna atraso determinístico entre -2800ms e 0ms", () => {
  const delayA1 = getAvatarAnimationDelayMs("user-alpha");
  const delayA2 = getAvatarAnimationDelayMs("user-alpha");
  const delayB = getAvatarAnimationDelayMs("user-beta");

  assert.equal(delayA1, delayA2);
  assert.ok(delayA1 <= 0 && delayA1 >= -2800);
  assert.ok(delayB <= 0 && delayB >= -2800);
  assert.notEqual(delayA1, delayB);
});

test("isWithinRecentCompletionWindow valida janela recente corretamente", () => {
  const now = "2026-12-01T15:00:00.000Z";
  assert.equal(isWithinRecentCompletionWindow(null, now), false);
  assert.equal(
    isWithinRecentCompletionWindow("2026-12-01T14:58:30.000Z", now),
    true
  );
  assert.equal(
    isWithinRecentCompletionWindow("2026-12-01T14:55:00.000Z", now),
    false
  );
});

test("PixelAvatar aplica micro-animações corretas para WORKING, IDLE, OVERDUE e CELEBRATING", () => {
  const working = render(
    createElement(PixelAvatar, {
      seed: "u-1",
      deliveryGroup: "ENGINEERING_CAD",
      status: "WORKING",
    })
  );
  const workingSvg = working.container.querySelector("svg");
  assert.equal(workingSvg?.getAttribute("data-avatar-state"), "WORKING");
  assert.ok(working.container.querySelector(".office-anim-type-left"));
  assert.ok(working.container.querySelector(".office-anim-type-right"));
  assert.ok(working.container.querySelector('[data-avatar-face-glow="blue"]'));
  assert.ok(working.container.querySelector(".office-anim-face-glow"));
  assert.equal(Boolean(working.container.querySelector(".office-anim-sweat")), false);
  cleanup();

  const idle = render(
    createElement(PixelAvatar, {
      seed: "u-2",
      deliveryGroup: "MANUFACTURING_CNC",
      status: "IDLE",
    })
  );
  const idleSvg = idle.container.querySelector("svg");
  assert.equal(idleSvg?.getAttribute("data-avatar-state"), "IDLE");
  assert.ok(idle.container.querySelector(".office-anim-blink"));
  assert.ok(idle.container.querySelector(".office-anim-steam"));
  assert.equal(
    Boolean(idle.container.querySelector('[data-avatar-face-glow="blue"]')),
    false
  );
  cleanup();

  const overdue = render(
    createElement(PixelAvatar, {
      seed: "u-3",
      deliveryGroup: "PIT_DISPLAY",
      status: "OVERDUE",
    })
  );
  const overdueSvg = overdue.container.querySelector("svg");
  assert.equal(overdueSvg?.getAttribute("data-avatar-state"), "OVERDUE");
  assert.ok(overdue.container.querySelector(".office-anim-sweat"));
  cleanup();

  const celebrating = render(
    createElement(PixelAvatar, {
      seed: "u-1",
      deliveryGroup: "ENGINEERING_CAD",
      status: "WORKING",
      isCelebrating: true,
    })
  );
  const celebratingSvg = celebrating.container.querySelector("svg");
  assert.equal(celebratingSvg?.getAttribute("data-avatar-state"), "CELEBRATING");
  assert.ok(celebratingSvg?.classList.contains("office-anim-celebrate"));
  assert.ok(
    celebrating.container.querySelector('[data-avatar-pose="celebrating-arms"]')
  );
  assert.ok(celebrating.container.querySelector(".office-anim-sparkle"));
});

test("PixelWorkstationDesk renderiza verso estático do monitor sem animação na tela", () => {
  const activeDesk = render(
    createElement(PixelWorkstationDesk, {
      isActive: true,
      animationDelayMs: -450,
    })
  );
  assert.equal(
    activeDesk.container.querySelector("svg")?.getAttribute("data-desk-screen"),
    "active"
  );
  assert.equal(
    Boolean(activeDesk.container.querySelector(".office-anim-screen-glow")),
    false
  );
  assert.equal(
    Boolean(activeDesk.container.querySelector(".office-anim-screen-bar")),
    false
  );
  cleanup();

  const idleDesk = render(
    createElement(PixelWorkstationDesk, {
      isActive: false,
      unoccupied: false,
    })
  );
  assert.equal(
    idleDesk.container.querySelector("svg")?.getAttribute("data-desk-screen"),
    "idle"
  );
  assert.equal(
    Boolean(idleDesk.container.querySelector(".office-anim-screen-glow")),
    false
  );
});

test("PixelStreakFlame renderiza somente para streakDays >= 2 com aria-label acessível", () => {
  const noStreak = render(createElement(PixelStreakFlame, { streakDays: 1 }));
  assert.equal(noStreak.container.innerHTML, "");
  cleanup();

  const activeStreak = render(
    createElement(PixelStreakFlame, { streakDays: 4 })
  );
  const flame = activeStreak.getByRole("img", {
    name: "Sequência ativa: 4 dias",
  });
  assert.equal(flame.getAttribute("data-streak-days"), "4");
  assert.ok(activeStreak.container.querySelector(".office-anim-flame"));
});

function OfficeCelebrationHarness({
  initialSnapshot,
  onRefresh,
  celebrationDurationMs,
}: {
  initialSnapshot: OfficeSnapshotDTO;
  onRefresh?: () => Promise<{
    success: boolean;
    data?: OfficeSnapshotDTO;
    error?: string;
  }>;
  celebrationDurationMs: number;
}) {
  const office = useOffice({
    initialSnapshot,
    pollIntervalMs: 0,
    celebrationDurationMs,
    onRefresh,
  });

  return createElement(
    "div",
    null,
    createElement(
      "button",
      { type: "button", onClick: () => void office.refresh() },
      "Atualizar agora"
    ),
    office.allMembers.map((member) =>
      createElement(OfficeMemberNode, {
        key: member.id,
        id: `member-${member.id}`,
        type: "officeMember",
        data: {
          member,
          isSelected: false,
          isDimmed: false,
          isCelebrating: office.celebratingMemberIds.has(member.id),
          onSelect: () => {},
        },
        selected: false,
        dragging: false,
        draggable: false,
        selectable: true,
        deletable: false,
        isConnectable: false,
        zIndex: 1,
        positionAbsoluteX: 0,
        positionAbsoluteY: 0,
      })
    )
  );
}

test("useOffice + OfficeMemberNode dispara comemoração 'Concluída! +20 pts' ao aumentar doneTasksCount e retorna ao estado normal", async () => {
  const initial = makeSnapshot();
  const updated = makeSnapshot({
    generatedAt: "2026-12-01T15:00:30.000Z",
    members: initial.members.map((member) =>
      member.id === "u-1"
        ? { ...member, doneTasksCount: member.doneTasksCount + 1 }
        : member
    ),
  });

  const view = render(
    createElement(OfficeCelebrationHarness, {
      initialSnapshot: initial,
      celebrationDurationMs: 120,
      onRefresh: async () => ({ success: true, data: updated }),
    })
  );

  // Streak ativo apenas para Marina (3 dias) e oculto para Lucas (1 dia)
  assert.ok(view.getByRole("img", { name: "Sequência ativa: 3 dias" }));
  assert.equal(
    Boolean(view.queryByRole("img", { name: "Sequência ativa: 1 dias" })),
    false
  );
  assert.ok(view.getByText("Modelagem da asa dianteira"));

  // Dispara atualização com nova tarefa concluída
  fireEvent.click(view.getByRole("button", { name: "Atualizar agora" }));

  await waitFor(() => {
    assert.ok(view.getByText("Concluída! +20 pts"));
    assert.ok(
      view.container.querySelector('[data-avatar-state="CELEBRATING"]')
    );
  });

  // Aguarda retorno automático ao estado operacional após expirar a janela
  await waitFor(
    () => {
      assert.equal(Boolean(view.queryByText("Concluída! +20 pts")), false);
      assert.ok(view.getByText("Modelagem da asa dianteira"));
    },
    { timeout: 1500 }
  );
});

test("useOffice + OfficeMemberNode dispara comemoração imediata para recentlyCompletedAt dentro da janela recente", async () => {
  const initial = makeSnapshot({
    generatedAt: "2026-12-01T15:00:00.000Z",
    members: makeSnapshot().members.map((member) =>
      member.id === "u-1"
        ? { ...member, recentlyCompletedAt: "2026-12-01T14:59:10.000Z" }
        : member
    ),
  });

  const view = render(
    createElement(OfficeCelebrationHarness, {
      initialSnapshot: initial,
      celebrationDurationMs: 120,
    })
  );

  assert.ok(view.getByText("Concluída! +20 pts"));

  await waitFor(
    () => {
      assert.equal(Boolean(view.queryByText("Concluída! +20 pts")), false);
    },
    { timeout: 1500 }
  );
});
