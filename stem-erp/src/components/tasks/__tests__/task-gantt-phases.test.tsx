import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { JSDOM } from "jsdom";
import { createElement } from "react";
import { taskDay } from "@/lib/task-schedule";
import type { TaskPhaseRecord } from "@/types/tasks";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost:3000/tarefas?view=gantt",
});

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class PointerEventMock extends dom.window.MouseEvent {}

Object.assign(globalThis, {
  window: dom.window,
  self: dom.window,
  document: dom.window.document,
  Element: dom.window.Element,
  HTMLElement: dom.window.HTMLElement,
  HTMLButtonElement: dom.window.HTMLButtonElement,
  HTMLFormElement: dom.window.HTMLFormElement,
  HTMLInputElement: dom.window.HTMLInputElement,
  SVGElement: dom.window.SVGElement,
  DocumentFragment: dom.window.DocumentFragment,
  Node: dom.window.Node,
  NodeFilter: dom.window.NodeFilter,
  Event: dom.window.Event,
  CustomEvent: dom.window.CustomEvent,
  MouseEvent: dom.window.MouseEvent,
  PointerEvent: PointerEventMock,
  KeyboardEvent: dom.window.KeyboardEvent,
  MutationObserver: dom.window.MutationObserver,
  ResizeObserver: ResizeObserverMock,
  getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
  requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(cb, 0),
  cancelAnimationFrame: (id: number) => clearTimeout(id),
});

Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: dom.window.navigator,
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { cleanup, configure, fireEvent, render, waitFor } = require("@testing-library/react") as typeof import("@testing-library/react");

configure({ testIdAttribute: "data-testid" });

afterEach(() => {
  cleanup();
});

const SAMPLE_PHASES: TaskPhaseRecord[] = [
  {
    id: "phase-1",
    name: "Fase 1 - ONBOARDING",
    startDate: "2026-03-01",
    endDate: "2026-03-15",
    color: "PRIMARY",
    sortOrder: 0,
  },
];

test("TaskGanttPhaseTrack e TaskGanttPhaseOverlay renderizam linha FASES e faixa translúcida respeitando canEdit", async () => {
  const { TaskGanttPhaseTrack, TaskGanttPhaseOverlay } = await import(
    "../task-gantt-phase-track"
  );

  let selectedPhaseId: string | null = null;
  let addClicked = false;

  const editableView = render(
    createElement(
      "div",
      null,
      createElement(TaskGanttPhaseTrack, {
        phases: SAMPLE_PHASES,
        fromDay: taskDay("2026-03-01"),
        dayWidth: 20,
        ticks: [0, 7, 14],
        labelWidth: 216,
        canEdit: true,
        onAddPhase: () => {
          addClicked = true;
        },
        onSelectPhase: (phase) => {
          selectedPhaseId = phase.id;
        },
      }),
      createElement(TaskGanttPhaseOverlay, {
        phases: SAMPLE_PHASES,
        fromDay: taskDay("2026-03-01"),
        dayWidth: 20,
        labelWidth: 216,
      })
    )
  );

  assert.ok(editableView.getByText("Fases"));
  assert.ok(editableView.getByText("Fase 1 - ONBOARDING"));
  assert.ok(editableView.container.querySelector('[data-phase-overlay="phase-1"]'));

  fireEvent.click(editableView.getByLabelText("Adicionar fase"));
  assert.equal(addClicked, true);

  fireEvent.click(editableView.getByText("Fase 1 - ONBOARDING"));
  assert.equal(selectedPhaseId, "phase-1");

  cleanup();

  // Modo somente leitura (AUDITOR)
  const readonlyView = render(
    createElement(TaskGanttPhaseTrack, {
      phases: SAMPLE_PHASES,
      fromDay: taskDay("2026-03-01"),
      dayWidth: 20,
      ticks: [0, 7, 14],
      labelWidth: 216,
      canEdit: false,
      onAddPhase: () => {},
      onSelectPhase: () => {},
    })
  );

  assert.equal(readonlyView.queryByLabelText("Adicionar fase"), null);
  assert.ok(readonlyView.getByText("Fase 1 - ONBOARDING"));
});

test("TaskGanttPhaseDialog valida intervalo de datas e envia payload correto ao criar fase", async () => {
  const { TaskGanttPhaseDialog } = await import("../task-gantt-phase-dialog");

  let submittedPayload: unknown = null;
  let savedCalled = false;

  const view = render(
    createElement(TaskGanttPhaseDialog, {
      open: true,
      onOpenChange: () => {},
      teamId: "team-1",
      defaultStartDate: "2026-03-01",
      defaultEndDate: "2026-03-20",
      onSaved: () => {
        savedCalled = true;
      },
      onSubmitPhase: async (input) => {
        submittedPayload = input;
        return { ok: true };
      },
    })
  );

  fireEvent.change(view.getByLabelText("Nome da Fase"), {
    target: { value: "Fase 1 - ONBOARDING" },
  });
  fireEvent.change(view.getByLabelText("Data de Início"), {
    target: { value: "2026-03-25" },
  });
  fireEvent.change(view.getByLabelText("Data de Término"), {
    target: { value: "2026-03-10" },
  });

  fireEvent.submit(view.getByLabelText("Nome da Fase").closest("form")!);
  assert.ok(
    view.getByText(/data de término deve ser igual ou posterior/i)
  );
  assert.equal(submittedPayload, null);

  fireEvent.change(view.getByLabelText("Data de Término"), {
    target: { value: "2026-03-30" },
  });
  fireEvent.click(view.getByRole("radio", { name: "Verde" }));
  fireEvent.submit(view.getByLabelText("Nome da Fase").closest("form")!);

  await waitFor(() => {
    assert.equal(savedCalled, true);
  });

  assert.deepEqual(submittedPayload, {
    teamId: "team-1",
    name: "Fase 1 - ONBOARDING",
    startDate: "2026-03-25",
    endDate: "2026-03-30",
    color: "SUCCESS",
  });
});
