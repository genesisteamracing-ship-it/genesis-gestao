import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { JSDOM } from "jsdom";
import { createElement } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
} from "@testing-library/react";
import { buildOfficeFloorplan } from "@/lib/office-layout";
import {
  clampOfficePosition,
  getOfficeWalkableBounds,
  isEditableKeyboardTarget,
  resolveOfficeLocation,
  type OfficeLocationInfo,
  type OfficePosition,
} from "@/lib/office-movement";
import type { OfficeMemberDTO, OfficeSnapshotDTO } from "@/types/office";
import { OfficeView } from "../office-view";
import { useOfficeKeyboardMovement } from "../use-office-keyboard-movement";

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
  KeyboardEvent: dom.window.KeyboardEvent,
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

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
});

function makeMembers(): OfficeMemberDTO[] {
  return [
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
        startDate: "2026-11-01",
        endDate: "2026-11-28",
        status: "IN_PROGRESS",
        role: "R",
        isOverdue: false,
        revision: 0,
      },
      activeTasksCount: 1,
      todoTasksCount: 0,
      doneTasksCount: 2,
      overdueTasksCount: 0,
      tasks: [],
      lastLoginAt: null,
      isCurrentUser: true,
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
    },
  ];
}

function makeSnapshot(): OfficeSnapshotDTO {
  const members = makeMembers();
  return {
    teamId: "team-kb-1",
    teamName: "Equipe Gênesis",
    currentUserId: "u-1",
    canAccessTasks: true,
    generatedAt: "2026-12-01T12:00:00.000Z",
    members,
    summary: {
      totalMembers: 2,
      workingCount: 1,
      overdueCount: 0,
      idleCount: 1,
      totalInProgressTasks: 1,
      totalDoneTasks: 3,
    },
  };
}

test("office-movement: clampOfficePosition respeita limites do mapa e resolveOfficeLocation identifica salas e corredor", () => {
  const floorplan = buildOfficeFloorplan(makeMembers());
  const bounds = getOfficeWalkableBounds(floorplan);

  assert.deepEqual(clampOfficePosition({ x: -120, y: -50 }, floorplan), {
    x: bounds.minX,
    y: bounds.minY,
  });
  assert.deepEqual(
    clampOfficePosition({ x: floorplan.width + 500, y: floorplan.height + 500 }, floorplan),
    { x: bounds.maxX, y: bounds.maxY }
  );

  const cadZone = floorplan.zones.find((z) => z.id === "ENGINEERING_CAD");
  assert.ok(cadZone);
  const inCad = resolveOfficeLocation(
    { x: cadZone.x + 20, y: cadZone.y + 40 },
    floorplan
  );
  assert.equal(inCad.zoneId, "ENGINEERING_CAD");

  const inCorridor = resolveOfficeLocation(
    { x: floorplan.corridor.x + 80, y: floorplan.corridor.y - 30 },
    floorplan
  );
  assert.equal(inCorridor.zoneId, "CORRIDOR");
  assert.equal(inCorridor.label, "Corredor Central");
});

test("useOfficeKeyboardMovement move nas 4 direções, previne scroll e atualiza direção e roaming", () => {
  const floorplan = buildOfficeFloorplan(makeMembers());
  const startPos: OfficePosition = { x: 400, y: 200 };

  const { result } = renderHook(() =>
    useOfficeKeyboardMovement({
      enabled: true,
      initialPosition: startPos,
      floorplan,
      stepPx: 20,
    })
  );

  assert.deepEqual(result.current.position, startPos);
  assert.equal(result.current.isRoaming, false);

  const dispatchArrow = (key: string) => {
    const event = new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      window.dispatchEvent(event);
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true }));
    });
    return event;
  };

  const rightEvt = dispatchArrow("ArrowRight");
  assert.equal(rightEvt.defaultPrevented, true);
  assert.deepEqual(result.current.position, { x: 420, y: 200 });
  assert.equal(result.current.direction, "right");
  assert.equal(result.current.isRoaming, true);

  dispatchArrow("ArrowDown");
  assert.deepEqual(result.current.position, { x: 420, y: 220 });
  assert.equal(result.current.direction, "down");

  dispatchArrow("ArrowLeft");
  assert.deepEqual(result.current.position, { x: 400, y: 220 });
  assert.equal(result.current.direction, "left");

  dispatchArrow("ArrowUp");
  assert.deepEqual(result.current.position, { x: 400, y: 200 });
  assert.equal(result.current.direction, "up");
  assert.equal(result.current.isMoving, false);
});

test("useOfficeKeyboardMovement respeita os limites mínimos e máximos do mapa", () => {
  const floorplan = buildOfficeFloorplan(makeMembers());
  const bounds = getOfficeWalkableBounds(floorplan);

  const { result: topLeft } = renderHook(() =>
    useOfficeKeyboardMovement({
      enabled: true,
      initialPosition: { x: 5, y: 5 },
      floorplan,
      stepPx: 30,
    })
  );

  act(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", cancelable: true })
    );
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft" }));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", cancelable: true })
    );
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowUp" }));
  });

  assert.deepEqual(topLeft.current.position, { x: bounds.minX, y: bounds.minY });

  const { result: bottomRight } = renderHook(() =>
    useOfficeKeyboardMovement({
      enabled: true,
      initialPosition: { x: bounds.maxX - 5, y: bounds.maxY - 5 },
      floorplan,
      stepPx: 30,
    })
  );

  act(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true })
    );
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowRight" }));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", cancelable: true })
    );
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowDown" }));
  });

  assert.deepEqual(bottomRight.current.position, {
    x: bounds.maxX,
    y: bounds.maxY,
  });
});

test("useOfficeKeyboardMovement ignora setas quando o foco está em input, textarea, select ou contenteditable", () => {
  const floorplan = buildOfficeFloorplan(makeMembers());
  const startPos: OfficePosition = { x: 400, y: 200 };

  const { result } = renderHook(() =>
    useOfficeKeyboardMovement({
      enabled: true,
      initialPosition: startPos,
      floorplan,
      stepPx: 20,
    })
  );

  const input = document.createElement("input");
  const textarea = document.createElement("textarea");
  const select = document.createElement("select");
  const editableDiv = document.createElement("div");
  editableDiv.setAttribute("contenteditable", "true");

  document.body.append(input, textarea, select, editableDiv);

  try {
    for (const el of [input, textarea, select, editableDiv]) {
      assert.equal(isEditableKeyboardTarget(el), true);
      const evt = new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        el.dispatchEvent(evt);
      });
      assert.equal(evt.defaultPrevented, false);
      assert.deepEqual(result.current.position, startPos);
    }
  } finally {
    input.remove();
    textarea.remove();
    select.remove();
    editableDiv.remove();
  }
});

test("useOfficeKeyboardMovement atualiza sala ao cruzar fronteira e aplica debounce na persistência", async () => {
  const floorplan = buildOfficeFloorplan(makeMembers());
  const cadZone = floorplan.zones.find((z) => z.id === "ENGINEERING_CAD");
  const wardrobeZone = floorplan.zones.find((z) => z.id === "WARDROBE_ROOM");
  assert.ok(cadZone && wardrobeZone);

  // Começa perto da parede esquerda da Engenharia CAD, pronto para entrar no Vestiário
  const startPos: OfficePosition = { x: cadZone.x - 50, y: cadZone.y + 60 };
  const locationChanges: OfficeLocationInfo[] = [];
  let persistCalls = 0;

  const { result } = renderHook(() =>
    useOfficeKeyboardMovement({
      enabled: true,
      initialPosition: startPos,
      floorplan,
      stepPx: 40,
      persistDebounceMs: 30,
      onLocationChange: (loc) => locationChanges.push(loc),
      onPositionPersist: () => {
        persistCalls += 1;
      },
    })
  );

  assert.equal(result.current.currentLocation?.zoneId, "ENGINEERING_CAD");

  // Dois passos rápidos para a esquerda cruzam para o Vestiário
  act(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", cancelable: true })
    );
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft" }));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", cancelable: true })
    );
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft" }));
  });

  assert.equal(result.current.currentLocation?.zoneId, "WARDROBE_ROOM");
  assert.ok(locationChanges.some((loc) => loc.zoneId === "WARDROBE_ROOM"));

  // Aguarda debounce consolidar os 2 passos em apenas 1 chamada de persistência
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(persistCalls, 1);

  // Reset volta para a posição inicial
  act(() => {
    result.current.resetPosition();
  });
  assert.deepEqual(result.current.position, startPos);
  assert.equal(result.current.isRoaming, false);
});

test("OfficeView integra movimentação por teclado, exibe botão de retorno à mesa e ignora teclas no campo de busca", () => {
  const view = render(
    createElement(OfficeView, {
      initialSnapshot: makeSnapshot(),
      pollIntervalMs: 0,
    })
  );

  const currentMemberBtn = view.container.querySelector<HTMLButtonElement>(
    'button[data-member-id="u-1"]'
  );
  assert.ok(currentMemberBtn);
  assert.equal(currentMemberBtn.getAttribute("data-member-roaming"), "false");

  // Digitar ArrowLeft no campo de busca NÃO deve ativar roaming
  const searchInput = view.getByLabelText("Buscar integrante ou tarefa");
  fireEvent.keyDown(searchInput, { key: "ArrowLeft" });
  assert.equal(currentMemberBtn.getAttribute("data-member-roaming"), "false");

  // Pressionar ArrowLeft fora de inputs move o avatar e ativa modo roaming
  fireEvent.keyDown(window, { key: "ArrowLeft" });
  fireEvent.keyUp(window, { key: "ArrowLeft" });

  assert.equal(currentMemberBtn.getAttribute("data-member-roaming"), "true");
  assert.equal(currentMemberBtn.getAttribute("data-member-facing"), "left");
  assert.ok(view.getByTestId("office-current-location"));

  // Botão "Voltar para minha mesa" restaura posição original
  const resetBtn = view.getByRole("button", { name: "Voltar para minha mesa" });
  fireEvent.click(resetBtn);

  assert.equal(currentMemberBtn.getAttribute("data-member-roaming"), "false");
  assert.equal(
    view.queryByRole("button", { name: "Voltar para minha mesa" }),
    null
  );
});
