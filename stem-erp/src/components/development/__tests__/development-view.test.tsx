import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { JSDOM } from "jsdom";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { computeMemberDevelopmentProgression } from "@/lib/member-development";
import type {
  DevelopmentGoalDTO,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";
import { DevelopmentMembersTable } from "../development-members-table";
import { MemberDevelopmentDetail } from "../member-development-detail";

function installDom() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost:3000/desenvolvimento",
  });
  Object.defineProperty(globalThis, "window", {
    value: dom.window,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "document", {
    value: dom.window.document,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "navigator", {
    value: dom.window.navigator,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "HTMLElement", {
    value: dom.window.HTMLElement,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "HTMLFormElement", {
    value: dom.window.HTMLFormElement,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "Element", {
    value: dom.window.Element,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "Node", {
    value: dom.window.Node,
    configurable: true,
    writable: true,
  });
  return dom;
}

function makeSampleMember(
  index: number,
  goals: DevelopmentGoalDTO[] = []
): MemberDevelopmentSummaryDTO {
  const progression = computeMemberDevelopmentProgression(goals);
  return {
    memberId: `member-${index}`,
    name: `Integrante #${index}`,
    email: `membro${index}@genesis.com`,
    role: "TEAM_LEAD",
    deliveryGroup: "ENGINEERING_CAD",
    jobTitle: "Engenheiro CAD",
    currentLevel: progression.currentLevel,
    currentLevelLabel:
      progression.levels.find((l) => l.level === progression.currentLevel)
        ?.label ?? "Introdução",
    nextLevel: progression.nextLevel,
    nextLevelLabel: progression.nextLevel
      ? (progression.levels.find((l) => l.level === progression.nextLevel)
          ?.label ?? null)
      : null,
    hasCompletedAllLevels: progression.hasCompletedAllLevels,
    currentLevelProgressPercent: progression.currentLevelProgressPercent,
    currentLevelCompletedTasks: progression.currentLevelCompletedTasks,
    currentLevelTotalTasks: progression.currentLevelTotalTasks,
    totalGoals: progression.totalGoals,
    totalTasks: progression.totalTasks,
    completedTasks: progression.completedTasks,
    overallProgressPercent: progression.overallProgressPercent,
    levels: progression.levels,
    goals,
  };
}

describe("Development UI components", () => {
  let dom: JSDOM;

  beforeEach(() => {
    dom = installDom();
  });

  afterEach(() => {
    cleanup();
    dom.window.close();
  });

  it("renderiza tabela de integrantes com paginação fixa em 10 e empty state", () => {
    const members = Array.from({ length: 10 }, (_, idx) =>
      makeSampleMember(idx + 1)
    );
    let requestedPage = 1;

    const { getByText, getByLabelText, rerender } = render(
      React.createElement(DevelopmentMembersTable, {
        members,
        totalFiltered: 12,
        currentPage: 1,
        totalPages: 2,
        startRow: 1,
        endRow: 10,
        searchTerm: "",
        onSearchTermChange: () => {},
        levelFilter: "ALL",
        onLevelFilterChange: () => {},
        sectorFilter: "ALL",
        onSectorFilterChange: () => {},
        onPageChange: (page: number) => {
          requestedPage = page;
        },
        onSelectMember: () => {},
        onCreateGoalForMember: () => {},
        canManage: true,
      })
    );

    assert.ok(getByText("Mostrando 1-10 de 12 integrantes"));
    assert.ok(getByText("Página 1 de 2"));

    fireEvent.click(getByLabelText("Próxima página"));
    assert.equal(requestedPage, 2);

    rerender(
      React.createElement(DevelopmentMembersTable, {
        members: [],
        totalFiltered: 0,
        currentPage: 1,
        totalPages: 1,
        startRow: 0,
        endRow: 0,
        searchTerm: "inexistente",
        onSearchTermChange: () => {},
        levelFilter: "ALL",
        onLevelFilterChange: () => {},
        sectorFilter: "ALL",
        onSectorFilterChange: () => {},
        onPageChange: () => {},
        onSelectMember: () => {},
        onCreateGoalForMember: () => {},
        canManage: true,
      })
    );

    assert.ok(getByText("Nenhum integrante encontrado"));
  });

  it("renderiza os 4 níveis no detalhe do membro e dispara toggle de tarefa para gestor", () => {
    const goal: DevelopmentGoalDTO = {
      id: "goal-1",
      teamId: "team-1",
      memberId: "member-1",
      level: "INTRODUCTION",
      title: "Onboarding Técnico",
      description: "Conhecer o regulamento e ferramentas",
      dueDate: "2026-08-15",
      sortOrder: 0,
      createdById: "coach-1",
      createdByName: "Técnico",
      totalTasks: 1,
      completedTasks: 0,
      progressPercent: 0,
      isCompleted: false,
      createdAt: "2026-04-01T12:00:00.000Z",
      updatedAt: "2026-04-01T12:00:00.000Z",
      tasks: [
        {
          id: "task-1",
          goalId: "goal-1",
          title: "Ler regulamento técnico",
          description: null,
          isCompleted: false,
          completedAt: null,
          completedById: null,
          completedByName: null,
          sortOrder: 0,
          createdAt: "2026-04-01T12:00:00.000Z",
          updatedAt: "2026-04-01T12:00:00.000Z",
        },
      ],
    };

    const member = makeSampleMember(1, [goal]);
    let toggled: { taskId: string; next: boolean } | null = null;

    const { getByRole, getByLabelText, queryByText } = render(
      React.createElement(MemberDevelopmentDetail, {
        member,
        canManage: true,
        showBackButton: true,
        activeLevelTab: "INTRODUCTION",
        mutatingTaskId: null,
        onBack: () => {},
        onSelectLevelTab: () => {},
        onCreateGoal: () => {},
        onEditGoal: () => {},
        onDeleteGoal: () => {},
        onCreateTask: () => {},
        onEditTask: () => {},
        onToggleTask: (taskId: string, next: boolean) => {
          toggled = { taskId, next };
        },
        onDeleteTask: () => {},
      })
    );

    assert.ok(getByRole("tab", { name: /Introdução/i }));
    assert.ok(getByRole("tab", { name: /Inicial/i }));
    assert.ok(getByRole("tab", { name: /Intermediário/i }));
    assert.ok(getByRole("tab", { name: /Avançado/i }));
    assert.ok(queryByText("Onboarding Técnico"));

    fireEvent.click(getByLabelText("Concluir tarefa Ler regulamento técnico"));
    assert.deepEqual(toggled, { taskId: "task-1", next: true });
  });

  it("oculta ações de gestão quando canManage é false (modo somente leitura) mas mantém Exportar PDF", () => {
    const member = makeSampleMember(1, []);
    let exportedMemberId: string | null = null;
    const { queryByText, getByRole } = render(
      React.createElement(MemberDevelopmentDetail, {
        member,
        canManage: false,
        showBackButton: false,
        activeLevelTab: "INTRODUCTION",
        mutatingTaskId: null,
        onBack: () => {},
        onSelectLevelTab: () => {},
        onExportPdf: (target: MemberDevelopmentSummaryDTO) => {
          exportedMemberId = target.memberId;
        },
        onCreateGoal: () => {},
        onEditGoal: () => {},
        onDeleteGoal: () => {},
        onCreateTask: () => {},
        onEditTask: () => {},
        onToggleTask: () => {},
        onDeleteTask: () => {},
      })
    );

    assert.equal(queryByText("Nova Meta"), null);
    const exportBtn = getByRole("button", { name: /Exportar PDF/i });
    fireEvent.click(exportBtn);
    assert.equal(exportedMemberId, "member-1");
  });
});
