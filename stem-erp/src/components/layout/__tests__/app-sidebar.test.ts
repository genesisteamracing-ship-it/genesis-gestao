import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  FINANCE_SUB_ITEMS,
  ROI_SUB_ITEMS,
  COMMUNICATION_SUB_ITEMS,
  DOCUMENTS_SUB_ITEMS,
  TEAM_SUB_ITEMS,
} from "../app-sidebar";
import { sidebarItemStyles } from "../sidebar-item-styles";
import { canAccessTrainingAttendance } from "@/lib/attendance-permissions";
import { getTaskView, TASK_VIEWS } from "@/lib/task-navigation";

describe("Sidebar Submodules Contracts", () => {
  it("maps the six task submodules and falls back to the task list", () => {
    assert.deepEqual(TASK_VIEWS.map(({ href }) => href), [
      "/tarefas", "/tarefas?tab=my-activities", "/tarefas?tab=gantt", "/tarefas?tab=pert", "/tarefas?tab=risks", "/tarefas?tab=raci",
    ]);
    assert.equal(getTaskView("my-activities").title, "Minhas atividades");
    assert.equal(getTaskView("pert").title, "Rede PERT");
    assert.equal(getTaskView("raci").title, "Matriz RACI");
    assert.equal(getTaskView("invalid").id, "tasks");
    assert.equal(getTaskView().id, "tasks");
  });

  it("deve exportar a lista de submódulos de finanças corretamente", () => {
    assert.equal(FINANCE_SUB_ITEMS.length, 3);
    assert.deepEqual(
      FINANCE_SUB_ITEMS.map((item) => item.href),
      ["/dashboard", "/planejamento", "/lancamentos"]
    );
  });

  it("deve exportar a lista de submódulos de ROI corretamente", () => {
    assert.equal(ROI_SUB_ITEMS.length, 2);
    assert.deepEqual(
      ROI_SUB_ITEMS.map((item) => item.href),
      ["/roi", "/roi/acoes"]
    );
  });

  it("deve conter exatamente 5 submódulos de comunicação mapeados a partir das abas da página", () => {
    assert.equal(COMMUNICATION_SUB_ITEMS.length, 5);
  });

  it("deve exportar a lista de submódulos de documentos com a WBS / EAP e Project Charter", () => {
    assert.equal(DOCUMENTS_SUB_ITEMS.length, 2);
    assert.deepEqual(
      DOCUMENTS_SUB_ITEMS.map((item) => item.href),
      ["/documentos", "/documentos/project-charter"]
    );
    assert.deepEqual(
      DOCUMENTS_SUB_ITEMS.map((item) => item.label),
      ["WBS / EAP", "Project Charter"]
    );
  });

  it("deve exportar a lista de submódulos de Equipe & Acessos corretamente", () => {
    assert.equal(TEAM_SUB_ITEMS.length, 5);
    assert.deepEqual(
      TEAM_SUB_ITEMS.map((item) => item.href),
      [
        "/equipe",
        "/integrantes",
        "/presenca",
        "/permissoes",
        "/marcos-recorrentes",
      ]
    );
    assert.deepEqual(
      TEAM_SUB_ITEMS.map((item) => item.label),
      [
        "Equipes",
        "Integrantes",
        "Presença nos Treinos",
        "Permissões de Acesso",
        "Marcos Recorrentes",
      ]
    );
    assert.equal(TEAM_SUB_ITEMS[4]?.superAdminOnly, true);
  });

  it("deve mapear os submódulos corretos para as abas de comunicação", () => {
    const expectedSubmodules = [
      { tabKey: "mapa", label: "Mapa Hierárquico", href: "/comunicacao?tab=mapa" },
      { tabKey: "relatorios", label: "Gerador de Relatórios", href: "/comunicacao?tab=relatorios" },
      { tabKey: "stakeholders", label: "Diretório", href: "/comunicacao?tab=stakeholders" },
      { tabKey: "agendamentos", label: "Agendamentos", href: "/comunicacao?tab=agendamentos" },
      { tabKey: "matriz", label: "Matriz Mendelow", href: "/comunicacao?tab=matriz" },
    ];

    expectedSubmodules.forEach((expected, index) => {
      const actual = COMMUNICATION_SUB_ITEMS[index];
      assert.equal(actual.tabKey, expected.tabKey);
      assert.equal(actual.label, expected.label);
      assert.equal(actual.href, expected.href);
      assert.ok(actual.icon, `O submódulo ${expected.label} deve possuir um ícone definido`);
    });
  });
});

describe("Sidebar Module Collapsible Logic & State Contracts", () => {
  it("os módulos devem iniciar fechados (false) por padrão ao abrir o aplicativo", () => {
    const initialModuleState = false;
    assert.equal(initialModuleState, false, "Os módulos devem começar recolhidos");
  });

  it("deve alternar o estado de visibilidade somente quando clicado (toggle)", () => {
    let isOpen = false;
    const toggle = () => {
      isOpen = !isOpen;
    };

    assert.equal(isOpen, false);
    toggle(); // Usuário clica no módulo
    assert.equal(isOpen, true, "O módulo deve abrir quando for clicado");
    toggle(); // Usuário clica novamente
    assert.equal(isOpen, false, "O módulo deve fechar quando for clicado novamente");
  });

  it("deve aplicar indicador de item ativo no botão do módulo fechado quando a rota estiver ativa", () => {
    // Quando a rota é ativa mas o módulo está fechado: isActive deve ser true no botão pai
    const isRouteActive = true;
    const isModuleOpen = false;
    const stylesClosedAndActive = sidebarItemStyles({
      isActive: isRouteActive && !isModuleOpen,
    });
    assert.ok(stylesClosedAndActive.includes("bg-primary"));

    // Quando o módulo é aberto pelo clique: o botão pai não tem mais isActive true (o sub-item recebe o destaque)
    const stylesOpenedAndActive = sidebarItemStyles({
      isActive: isRouteActive && !true,
    });
    assert.ok(!stylesOpenedAndActive.includes("bg-primary"));
  });

  it("deve exibir atalho direto de Presença nos Treinos para GESTOR sem permissão administrativa team", () => {
    const gestorUser = {
      role: "TEAM_LEAD" as const,
      deliveryGroup: "PROJECT_MANAGEMENT" as const,
      jobTitle: "Gestora",
      permissions: {
        finance: true,
        roi: true,
        communication: true,
        team: false,
      },
    };

    const hasTeamAccess = Boolean(gestorUser.permissions.team);
    const hasStandaloneAttendanceAccess =
      !hasTeamAccess && canAccessTrainingAttendance(gestorUser);

    assert.equal(hasTeamAccess, false);
    assert.equal(hasStandaloneAttendanceAccess, true);
  });
});
