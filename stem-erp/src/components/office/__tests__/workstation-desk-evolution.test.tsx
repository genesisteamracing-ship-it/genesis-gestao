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
  DeskEvolutionProgressDTO,
  OfficeMemberDTO,
  OfficeSnapshotDTO,
  WardrobeProgressDTO,
  WorkstationDeskLevel,
} from "@/types/office";
import {
  PixelWorkstationChair,
  PixelWorkstationDesk,
} from "../office-pixel-props";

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

test("PixelWorkstationDesk e PixelWorkstationChair renderizam os 7 níveis distintos sem animação na carcaça", () => {
  const levels: WorkstationDeskLevel[] = [1, 2, 3, 4, 5, 6, 7];

  for (const level of levels) {
    const desk = render(
      createElement(PixelWorkstationDesk, {
        level,
        isActive: true,
        sectorAccent: "var(--primary)",
      })
    );
    const deskSvg = desk.container.querySelector("svg");
    assert.equal(deskSvg?.getAttribute("data-desk-level"), String(level));
    assert.ok(
      desk.container.querySelector(`[data-desk-tier-art="level-${level}"]`)
    );
    assert.equal(
      Boolean(desk.container.querySelector(".office-anim-screen-glow")),
      false
    );
    if (level === 7) {
      assert.ok(desk.container.querySelector('[data-desk-genesis-emblem="true"]'));
      assert.ok(desk.container.querySelector(".office-anim-trophy-gleam"));
    }
    cleanup();

    const chair = render(
      createElement(PixelWorkstationChair, {
        level,
        sectorAccent: "var(--primary)",
      })
    );
    assert.equal(
      chair.container.querySelector("svg")?.getAttribute("data-chair-level"),
      String(level)
    );
    cleanup();
  }
});

test("Aba Bancada no AvatarWardrobeDialog bloqueia níveis não atingidos para integrante comum e libera os 7 níveis para SuperAdmin sem compra", async () => {
  const { AvatarWardrobeDialog } = await import("../avatar-wardrobe-dialog");
  const savedPayloads: AvatarCustomizationDTO[] = [];

  const member: OfficeMemberDTO = {
    id: "u-1",
    name: "Ana Souza",
    email: "ana@genesis.dev",
    jobTitle: "Engenharia",
    role: "TEAM_LEAD",
    deliveryGroup: "ENGINEERING_CAD",
    status: "IDLE",
    activeTask: null,
    activeTasksCount: 0,
    todoTasksCount: 0,
    doneTasksCount: 2,
    overdueTasksCount: 0,
    tasks: [],
    lastLoginAt: null,
    isCurrentUser: true,
    avatarConfig: null,
    deskLevel: 2,
    deskTitle: "Colaborador",
  };

  const wardrobeProgress: WardrobeProgressDTO = {
    seasonYear: 2026,
    totalEarnedPoints: 80,
    spentPoints: 0,
    availablePoints: 80,
    level: 2,
    nextLevelPoints: 140,
    doneTasksCount: 2,
    onTimeTasksCount: 2,
    attendanceCount: 2,
    weeklyPoints: 30,
    isWeeklyHighlight: false,
    unlockedItemIds: ["eyewear:none", "headgear:none", "uniform:standard", "weeklyHighlight:none"],
    purchasedItemIds: [],
  };

  const commonDeskProgress: DeskEvolutionProgressDTO = {
    unlockedLevel: 2,
    effectiveLevel: 2,
    preferredLevel: null,
    currentTitle: "Colaborador",
    completedMilestonesCount: 1,
    totalConfiguredMilestones: 6,
    isSuperAdminOverride: false,
    sectorMilestones: [],
  };

  const snapshot: OfficeSnapshotDTO = {
    teamId: "team-1",
    teamName: "Equipe Gênesis",
    currentUserId: "u-1",
    canAccessTasks: true,
    canEditWardrobe: true,
    generatedAt: "2026-12-01T12:00:00.000Z",
    members: [member],
    summary: {
      totalMembers: 1,
      workingCount: 0,
      overdueCount: 0,
      idleCount: 1,
      totalInProgressTasks: 0,
      totalDoneTasks: 2,
    },
    currentUserWardrobe: wardrobeProgress,
    currentUserDeskProgress: commonDeskProgress,
  };

  // 1) Integrante comum: Nível 7 bloqueado, sem nenhum botão de compra
  const { getByRole, rerender } = render(
    createElement(AvatarWardrobeDialog, {
      open: true,
      onOpenChange: () => {},
      member,
      progress: wardrobeProgress,
      deskProgress: commonDeskProgress,
      onSnapshotUpdated: () => {},
      saveAction: async (input) => {
        savedPayloads.push(input);
        return { success: true, data: snapshot };
      },
    })
  );

  const deskTab = getByRole("tab", { name: "Bancada" });
  fireEvent.mouseDown(deskTab);
  fireEvent.click(deskTab);

  await waitFor(() => {
    assert.ok(document.querySelector('[data-desk-option="7"]'));
  });

  // Garante que não existe nenhum botão de compra na aba Bancada
  assert.equal(document.querySelectorAll("[data-purchase-item]").length, 0);

  const lvl7Common = document.querySelector('[data-desk-option="7"]');
  assert.equal(lvl7Common?.getAttribute("data-locked"), "true");
  fireEvent.click(lvl7Common!);

  const saveBtnCommon = getByRole("button", {
    name: "Salvar Avatar",
  }) as HTMLButtonElement;
  assert.equal(saveBtnCommon.disabled, true);

  // 2) SuperAdmin: todos os 7 níveis liberados e salvamento do Nível 7 permitido
  const superAdminDeskProgress: DeskEvolutionProgressDTO = {
    ...commonDeskProgress,
    unlockedLevel: 7,
    effectiveLevel: 7,
    currentTitle: "Mestre Gênesis",
    isSuperAdminOverride: true,
  };

  rerender(
    createElement(AvatarWardrobeDialog, {
      open: true,
      onOpenChange: () => {},
      member: { ...member, role: "SUPER_ADMIN" },
      progress: wardrobeProgress,
      deskProgress: superAdminDeskProgress,
      onSnapshotUpdated: () => {},
      saveAction: async (input) => {
        savedPayloads.push(input);
        return { success: true, data: snapshot };
      },
    })
  );

  const lvl7Admin = document.querySelector('[data-desk-option="7"]');
  assert.equal(lvl7Admin?.getAttribute("data-locked"), "false");
  fireEvent.click(lvl7Admin!);

  assert.equal(
    document.querySelector("[data-wardrobe-level]")?.textContent?.trim(),
    "Nv. 7"
  );

  const saveBtnAdmin = getByRole("button", {
    name: "Salvar Avatar",
  }) as HTMLButtonElement;
  assert.equal(saveBtnAdmin.disabled, false);
  fireEvent.click(saveBtnAdmin);

  await waitFor(() => {
    assert.equal(savedPayloads.length, 1);
  });
  assert.equal(savedPayloads[0]?.deskLevel, 7);
});
