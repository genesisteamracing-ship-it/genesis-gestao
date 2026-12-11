import assert from "node:assert/strict";
import test, { afterEach, before } from "node:test";
import { DeliveryGroup, TaskStatus } from "@prisma/client";
import { JSDOM } from "jsdom";
import { createElement } from "react";
import type { HeaderNotificationsActionResult } from "@/actions/notification-actions";
import type { HeaderNotificationsSnapshotDTO } from "@/types/notifications";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost:3000/dashboard",
});

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.assign(globalThis, {
  window: dom.window,
  self: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  SVGElement: dom.window.SVGElement,
  Element: dom.window.Element,
  Node: dom.window.Node,
  NodeFilter: dom.window.NodeFilter,
  Event: dom.window.Event,
  CustomEvent: dom.window.CustomEvent,
  getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
  ResizeObserver: ResizeObserverMock,
  PointerEvent: dom.window.MouseEvent,
  requestAnimationFrame: (cb: FrameRequestCallback) =>
    setTimeout(() => cb(Date.now()), 0),
  cancelAnimationFrame: (id: number) => clearTimeout(id),
});

if (typeof globalThis.navigator === "undefined") {
  Object.defineProperty(globalThis, "navigator", {
    value: dom.window.navigator,
    configurable: true,
  });
}

let rtl: typeof import("@testing-library/react");
let NotificationBell: (typeof import("../notification-bell"))["NotificationBell"];

before(async () => {
  rtl = await import("@testing-library/react");
  ({ NotificationBell } = await import("../notification-bell"));
  rtl.configure({
    getElementError: (message) =>
      new Error(message ?? "Elemento não encontrado"),
  });
});

afterEach(() => {
  rtl?.cleanup();
});

const populatedSnapshot: HeaderNotificationsSnapshotDTO = {
  pokes: [
    {
      id: "poke-1",
      senderId: "u-2",
      senderName: "João",
      message: "João cutucou você",
      createdAt: "2026-12-11T14:00:00.000Z",
      isUnread: true,
    },
  ],
  overdueTasks: [
    {
      id: "task-1",
      title: "Revisar asa dianteira",
      endDate: "2026-12-09",
      status: TaskStatus.IN_PROGRESS,
      role: "R",
      deliveryGroup: DeliveryGroup.ENGINEERING_CAD,
    },
  ],
  unreadPokesCount: 1,
  overdueTasksCount: 1,
  totalBadgeCount: 2,
  generatedAt: "2026-12-11T14:10:00.000Z",
};

test("NotificationBell exibe contador, cutucadas e tarefas em atraso e permite marcar cutucadas como lidas", async () => {
  const markedIds: string[][] = [];

  const view = rtl.render(
    createElement(NotificationBell, {
      userId: "u-1",
      defaultOpen: true,
      pollIntervalMs: 0,
      initialSnapshot: populatedSnapshot,
      onMarkPokesRead: async (pokeIds) => {
        markedIds.push(pokeIds);
        return { success: true, acknowledgedCount: pokeIds.length };
      },
    })
  );

  assert.equal(view.getByTestId("notification-bell-counter").textContent, "2");

  await rtl.waitFor(() => {
    assert.ok(view.getByText("João cutucou você"));
    assert.ok(view.getByText("Revisar asa dianteira"));
  });

  rtl.fireEvent.click(view.getByRole("button", { name: "Marcar lidas" }));

  await rtl.waitFor(() => {
    assert.deepEqual(markedIds, [["poke-1"]]);
    assert.equal(view.getByTestId("notification-bell-counter").textContent, "1");
  });
});

test("NotificationBell cobre estados Loading, Error com retry e Empty State", async () => {
  // Loading state
  const loadingView = rtl.render(
    createElement(NotificationBell, {
      userId: "u-1",
      defaultOpen: true,
      pollIntervalMs: 0,
      isLoadingInitial: true,
      onFetch: async () =>
        new Promise<HeaderNotificationsActionResult>(() => {}),
    })
  );
  assert.ok(loadingView.getByLabelText("Carregando notificações"));
  rtl.cleanup();

  // Error state + retry -> Empty state
  let fetchCount = 0;
  const errorView = rtl.render(
    createElement(NotificationBell, {
      userId: "u-1",
      defaultOpen: true,
      pollIntervalMs: 0,
      initialError: "Erro ao consultar servidor.",
      onFetch: async () => {
        fetchCount += 1;
        return {
          success: true,
          data: {
            pokes: [],
            overdueTasks: [],
            unreadPokesCount: 0,
            overdueTasksCount: 0,
            totalBadgeCount: 0,
            generatedAt: "2026-12-11T14:15:00.000Z",
          },
        };
      },
    })
  );

  assert.ok(errorView.getByText("Erro ao consultar servidor."));

  rtl.fireEvent.click(errorView.getByRole("button", { name: "Tentar novamente" }));
  await rtl.waitFor(() => {
    assert.equal(fetchCount, 1);
    assert.ok(errorView.getByText("Nenhuma notificação pendente"));
  });
});
