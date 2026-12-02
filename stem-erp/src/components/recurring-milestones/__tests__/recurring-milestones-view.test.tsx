import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { JSDOM } from "jsdom";
import { createElement } from "react";
import { cleanup, configure, fireEvent, render } from "@testing-library/react";
import type { RecurringSectorMilestoneDTO } from "@/types/recurring-milestones";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost:3000/marcos-recorrentes",
});

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class PointerEventMock extends dom.window.MouseEvent {}

Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  Element: dom.window.Element,
  HTMLElement: dom.window.HTMLElement,
  HTMLButtonElement: dom.window.HTMLButtonElement,
  HTMLFormElement: dom.window.HTMLFormElement,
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

configure({ testIdAttribute: "data-testid" });

afterEach(() => {
  cleanup();
});

function makeItem(index: number): RecurringSectorMilestoneDTO {
  return {
    id: `rm-${index}`,
    deliveryGroup:
      index === 1
        ? null
        : index % 2 === 0
          ? "ENGINEERING_CAD"
          : "MARKETING_SPONSOR",
    phaseName: index === 1 ? "Fase 1 - ONBOARDING" : null,
    title: `Marco Recorrente ${index}`,
    description: `Descrição do marco ${index}`,
    defaultCriteria: ["Critério A"],
    isActive: true,
    sortOrder: index,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
  };
}

test("RecurringMilestonesView exibe estado vazio, paginação fixa em 10 com 4 controles e menu engrenagem", async () => {
  const { RecurringMilestonesView } = await import(
    "../recurring-milestones-view"
  );

  // Estado vazio
  const empty = render(
    createElement(RecurringMilestonesView, { initialItems: [] })
  );
  assert.ok(empty.getByText(/Nenhum marco recorrente cadastrado/i));
  assert.ok(empty.getByText("Mostrando 0-0 de 0 marcos"));
  cleanup();

  // 12 itens -> página 1 mostra 1-10, página 2 mostra 11-12
  const items = Array.from({ length: 12 }, (_, idx) => makeItem(idx + 1));
  const view = render(
    createElement(RecurringMilestonesView, { initialItems: items })
  );

  assert.ok(view.getByText("Mostrando 1-10 de 12 marcos"));
  assert.ok(view.getByText("Página 1 de 2"));
  assert.ok(view.getByText("Todos os setores"));
  assert.ok(view.getByText("Fase 1 - ONBOARDING"));
  assert.ok(view.getByLabelText("Ações para Marco Recorrente 1"));
  assert.ok(view.getByLabelText("Primeira página"));
  assert.ok(view.getByLabelText("Página anterior"));
  assert.ok(view.getByLabelText("Próxima página"));
  assert.ok(view.getByLabelText("Última página"));

  fireEvent.click(view.getByLabelText("Próxima página"));
  assert.ok(view.getByText("Mostrando 11-12 de 12 marcos"));
  assert.ok(view.getByText("Página 2 de 2"));
});
