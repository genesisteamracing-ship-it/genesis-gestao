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
import type {
  AvatarCustomizationDTO,
  OfficeMemberDTO,
  OfficeSnapshotDTO,
  WardrobeProgressDTO,
} from "@/types/office";
import { PixelAvatar } from "../pixel-avatar";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost:3000/office",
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

function makeMember(
  overrides: Partial<OfficeMemberDTO> = {}
): OfficeMemberDTO {
  return {
    id: "user-1",
    name: "Marina Silva",
    email: "marina@genesis.dev",
    jobTitle: "Engenharia",
    role: "TEAM_LEAD",
    deliveryGroup: "ENGINEERING_CAD",
    status: "IDLE",
    activeTask: null,
    activeTasksCount: 0,
    todoTasksCount: 0,
    doneTasksCount: 5,
    overdueTasksCount: 0,
    tasks: [],
    lastLoginAt: null,
    isCurrentUser: true,
    avatarConfig: null,
    isWeeklyHighlight: false,
    ...overrides,
  };
}

function makeProgress(
  overrides: Partial<WardrobeProgressDTO> = {}
): WardrobeProgressDTO {
  return {
    seasonYear: 2026,
    totalEarnedPoints: 180,
    spentPoints: 0,
    availablePoints: 180,
    level: 3,
    nextLevelPoints: 240,
    doneTasksCount: 5,
    onTimeTasksCount: 3,
    attendanceCount: 3,
    weeklyPoints: 60,
    isWeeklyHighlight: true,
    unlockedItemIds: [
      "eyewear:none",
      "eyewear:safety_shades",
      "headgear:none",
      "headgear:team_cap",
      "headgear:pit_headset",
      "uniform:standard",
      "uniform:engineering_shirt",
      "weeklyHighlight:none",
      "weeklyHighlight:crown",
      "weeklyHighlight:star",
    ],
    purchasedItemIds: [],
    ...overrides,
  };
}

function makeConfig(
  overrides: Partial<AvatarCustomizationDTO> = {}
): AvatarCustomizationDTO {
  return {
    skinTone: "skin_5",
    hairStyle: "curly",
    hairTone: "black",
    eyewear: "safety_shades",
    headgear: "team_cap",
    uniform: "engineering_shirt",
    outfitTone: "success",
    weeklyHighlight: "crown",
    ...overrides,
  };
}

test("PixelAvatar renderiza tom de pele, combinação óculos + boné, uniformes especiais e fallback por seed", () => {
  const { container, rerender } = render(
    createElement(PixelAvatar, {
      seed: "user-1",
      deliveryGroup: "ENGINEERING_CAD",
      status: "WORKING",
      customConfig: makeConfig(),
      isWeeklyHighlight: true,
    })
  );

  const svg = container.querySelector("svg");
  assert.ok(svg);
  assert.equal(svg.getAttribute("data-avatar-skin"), "skin_5");
  assert.equal(svg.getAttribute("data-avatar-eyewear"), "safety_shades");
  assert.equal(svg.getAttribute("data-avatar-headgear"), "team_cap");
  assert.equal(svg.getAttribute("data-avatar-uniform"), "engineering_shirt");
  assert.equal(svg.getAttribute("data-avatar-highlight"), "crown");
  assert.ok(container.querySelector('[data-avatar-eyewear-layer="safety_shades"]'));
  assert.ok(container.querySelector('[data-avatar-headgear-layer="team_cap"]'));
  assert.ok(container.querySelector('[data-avatar-highlight-layer="crown"]'));

  // Capacete de corrida sobrepõe óculos e cabelo; sem Destaque da Semana oculta a coroa automaticamente
  rerender(
    createElement(PixelAvatar, {
      seed: "user-1",
      deliveryGroup: "ENGINEERING_CAD",
      status: "IDLE",
      customConfig: makeConfig({
        headgear: "racing_helmet",
        uniform: "pilot_suit",
        weeklyHighlight: "crown",
      }),
      isWeeklyHighlight: false,
    })
  );

  const updatedSvg = container.querySelector("svg");
  assert.equal(updatedSvg?.getAttribute("data-avatar-eyewear"), "covered");
  assert.equal(updatedSvg?.getAttribute("data-avatar-headgear"), "racing_helmet");
  assert.equal(updatedSvg?.getAttribute("data-avatar-uniform"), "pilot_suit");
  assert.equal(updatedSvg?.getAttribute("data-avatar-highlight"), "none");
  assert.equal(
    container.querySelector('[data-avatar-highlight-layer="crown"]'),
    null
  );

  // Fallback por seed quando customConfig é null
  rerender(
    createElement(PixelAvatar, {
      seed: "user-2",
      deliveryGroup: "MARKETING_SPONSOR",
      status: "IDLE",
      customConfig: null,
      isWeeklyHighlight: false,
    })
  );
  assert.equal(
    container.querySelector("svg")?.getAttribute("data-avatar-skin"),
    "default"
  );

  // Novos itens: Visor VR + Jaqueta de Paddock + Black Power + Capacete Campeão cobrindo óculos
  rerender(
    createElement(PixelAvatar, {
      seed: "user-3",
      deliveryGroup: "ENGINEERING_CAD",
      status: "IDLE",
      customConfig: makeConfig({
        hairStyle: "afro",
        eyewear: "vr_visor",
        headgear: "beanie",
        uniform: "paddock_jacket",
      }),
      isWeeklyHighlight: false,
    })
  );
  assert.ok(container.querySelector('[data-avatar-eyewear-layer="vr_visor"]'));
  assert.ok(container.querySelector('[data-avatar-headgear-layer="beanie"]'));
  assert.ok(container.querySelector('[data-avatar-uniform-detail="paddock_jacket"]'));

  rerender(
    createElement(PixelAvatar, {
      seed: "user-3",
      deliveryGroup: "ENGINEERING_CAD",
      status: "IDLE",
      customConfig: makeConfig({
        eyewear: "vr_visor",
        headgear: "champion_helmet",
        uniform: "lab_coat",
      }),
      isWeeklyHighlight: false,
    })
  );
  assert.equal(
    container.querySelector("svg")?.getAttribute("data-avatar-eyewear"),
    "covered"
  );
  assert.ok(container.querySelector('[data-avatar-headgear-layer="champion_helmet"]'));
  assert.ok(container.querySelector('[data-avatar-uniform-detail="lab_coat"]'));
});

test("AvatarWardrobeDialog atualiza pré-visualização, bloqueia salvamento de item travado, compra item raro e salva", async () => {
  const { AvatarWardrobeDialog } = await import("../avatar-wardrobe-dialog");
  const savedPayloads: AvatarCustomizationDTO[] = [];
  let purchasedId: string | null = null;
  let resetCalled = false;

  const baseSnapshot: OfficeSnapshotDTO = {
    teamId: "team-1",
    teamName: "Equipe Gênesis",
    currentUserId: "user-1",
    canAccessTasks: true,
    canEditWardrobe: true,
    generatedAt: "2026-12-01T12:00:00.000Z",
    members: [makeMember({ avatarConfig: makeConfig() })],
    summary: {
      totalMembers: 1,
      workingCount: 0,
      overdueCount: 0,
      idleCount: 1,
      totalInProgressTasks: 0,
      totalDoneTasks: 5,
    },
    currentUserWardrobe: makeProgress(),
  };

  const { findByLabelText, getByRole } = render(
    createElement(AvatarWardrobeDialog, {
      open: true,
      onOpenChange: () => {},
      member: makeMember({ avatarConfig: makeConfig() }),
      progress: makeProgress(),
      onSnapshotUpdated: () => {},
      saveAction: async (input) => {
        savedPayloads.push(input);
        return { success: true, data: baseSnapshot };
      },
      purchaseAction: async ({ itemId }) => {
        purchasedId = itemId;
        return { success: true, purchasedItemId: itemId, data: baseSnapshot };
      },
      resetAction: async () => {
        resetCalled = true;
        return { success: true, data: baseSnapshot };
      },
    })
  );

  // Troca tom de pele e verifica pré-visualização imediata
  const skin6Button = await findByLabelText("Tom de pele Tom 6");
  fireEvent.click(skin6Button);
  assert.equal(
    document.querySelector('[data-avatar-skin="skin_6"]')?.getAttribute("data-avatar-skin"),
    "skin_6"
  );

  // Salva configuração válida
  fireEvent.click(getByRole("button", { name: "Salvar Avatar" }));
  await waitFor(() => {
    assert.equal(savedPayloads.length, 1);
  });
  assert.equal(savedPayloads[0]?.skinTone, "skin_6");

  // Restaura padrão
  fireEvent.click(getByRole("button", { name: /Restaurar padrão/i }));
  await waitFor(() => {
    assert.equal(resetCalled, true);
  });

  // Verifica as 5 abas na ordem solicitada no navbar
  const tabs = Array.from(document.querySelectorAll('[role="tab"]')).map((el) =>
    el.textContent?.trim()
  );
  assert.deepEqual(tabs, [
    "Aparência",
    "Cabelo",
    "Acessório",
    "Uniforme",
    "Bancada",
  ]);

  // Abre aba Cabelo e valida que "Cor do Cabelo" aparece antes de "Cabelos" e inclui estilos longos
  const hairTab = getByRole("tab", { name: "Cabelo" });
  fireEvent.mouseDown(hairTab);
  fireEvent.click(hairTab);

  await waitFor(() => {
    assert.ok(document.querySelector('[aria-label="Cor de cabelo Preto"]'));
  });
  const hairHeadings = Array.from(
    document.querySelectorAll('[role="tabpanel"][data-state="active"] p')
  ).map((el) => el.textContent?.trim());
  assert.deepEqual(hairHeadings, ["Cor do Cabelo", "Cabelos"]);

  const longWavyButton = getByRole("button", { name: "Longo Ondulado" });
  fireEvent.click(longWavyButton);
  assert.equal(
    document.querySelector('[data-avatar-hair="long_wavy"]')?.getAttribute("data-avatar-hair"),
    "long_wavy"
  );
  assert.ok(getByRole("button", { name: "Longo Liso" }));
  assert.ok(getByRole("button", { name: "Longo Cacheado" }));
  assert.ok(getByRole("button", { name: "Maria-Chiquinha" }));
  assert.ok(getByRole("button", { name: "Tranças Longas" }));
  assert.ok(getByRole("button", { name: "Coque Alto" }));

  // Abre aba Uniforme e valida que "Cor do Uniforme" aparece antes de "Modelo de Uniforme"
  const uniformTab = getByRole("tab", { name: "Uniforme" });
  fireEvent.mouseDown(uniformTab);
  fireEvent.click(uniformTab);

  await waitFor(() => {
    assert.ok(
      document.querySelector('[data-wardrobe-item="uniform:standard"]')
    );
  });
  const uniformHeadings = Array.from(
    document.querySelectorAll('[role="tabpanel"][data-state="active"] p')
  ).map((el) => el.textContent?.trim());
  assert.deepEqual(uniformHeadings, ["Cor do Uniforme", "Modelo de Uniforme"]);

  // Abre aba Acessório, seleciona Capacete de Corrida bloqueado -> botão Salvar desabilitado -> compra item raro
  const accessoriesTab = getByRole("tab", { name: "Acessório" });
  fireEvent.mouseDown(accessoriesTab);
  fireEvent.click(accessoriesTab);

  await waitFor(() => {
    assert.ok(
      document.querySelector('[data-wardrobe-item="headgear:racing_helmet"]')
    );
  });
  const helmetCard = document.querySelector(
    '[data-wardrobe-item="headgear:racing_helmet"]'
  );
  assert.ok(helmetCard);
  fireEvent.click(helmetCard);

  const saveBtn = getByRole("button", {
    name: "Salvar Avatar",
  }) as HTMLButtonElement;
  assert.equal(saveBtn.disabled, true);

  const purchaseBtn = document.querySelector(
    '[data-purchase-item="racing_helmet"]'
  );
  assert.ok(purchaseBtn);
  fireEvent.click(purchaseBtn);

  await waitFor(() => {
    assert.equal(purchasedId, "racing_helmet");
  });
});
