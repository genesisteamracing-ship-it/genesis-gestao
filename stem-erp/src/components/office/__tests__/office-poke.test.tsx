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
import type { OfficeMemberDTO, OfficeSnapshotDTO } from "@/types/office";
import { OfficeMemberNode } from "../office-member-node";
import { OfficeView } from "../office-view";
import { useOfficePoke } from "../use-office-poke";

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

configure({
  getElementError: (message) => new Error(message ?? "Elemento não encontrado"),
});

afterEach(() => {
  cleanup();
});

function makeMembers(): [OfficeMemberDTO, OfficeMemberDTO] {
  const current: OfficeMemberDTO = {
    id: "u-1",
    name: "Marina Silva",
    email: "marina@genesis.dev",
    jobTitle: "Engenheira CAD",
    role: "TEAM_LEAD",
    deliveryGroup: "ENGINEERING_CAD",
    status: "WORKING",
    activeTask: {
      id: "t-1",
      title: "Modelagem da asa",
      description: null,
      deliveryGroup: "ENGINEERING_CAD",
      startDate: "2026-12-01",
      endDate: "2026-12-20",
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
  };

  const colleague: OfficeMemberDTO = {
    id: "u-2",
    name: "João",
    email: "joao@genesis.dev",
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
  };

  return [current, colleague];
}

function makeSnapshot(
  overrides: Partial<OfficeSnapshotDTO> = {}
): OfficeSnapshotDTO {
  const members = makeMembers();
  return {
    teamId: "team-1",
    teamName: "Equipe Gênesis",
    currentUserId: "u-1",
    canAccessTasks: true,
    canPokeMembers: true,
    pendingPokes: [],
    generatedAt: "2026-12-11T14:00:00.000Z",
    members,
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

test("OfficeMemberNode exibe botão de cutucar apenas para colegas e nunca para o próprio usuário", () => {
  const [current, colleague] = makeMembers();
  let pokedId: string | null = null;

  const selfView = render(
    createElement(OfficeMemberNode, {
      id: "member-u-1",
      type: "officeMember",
      data: {
        member: current,
        isSelected: true,
        isDimmed: false,
        canPoke: true,
        onSelect: () => {},
        onPoke: (m) => {
          pokedId = m.id;
        },
      },
      selected: true,
      isConnectable: false,
      dragging: false,
      zIndex: 1,
      positionAbsoluteX: 0,
      positionAbsoluteY: 0,
      selectable: true,
      deletable: false,
      draggable: false,
    })
  );

  assert.equal(selfView.queryByLabelText(/Cutucar Marina Silva/i), null);
  cleanup();

  const colleagueView = render(
    createElement(OfficeMemberNode, {
      id: "member-u-2",
      type: "officeMember",
      data: {
        member: colleague,
        isSelected: true,
        isDimmed: false,
        canPoke: true,
        onSelect: () => {},
        onPoke: (m) => {
          pokedId = m.id;
        },
      },
      selected: true,
      isConnectable: false,
      dragging: false,
      zIndex: 1,
      positionAbsoluteX: 0,
      positionAbsoluteY: 0,
      selectable: true,
      deletable: false,
      draggable: false,
    })
  );

  const pokeButton = colleagueView.getByRole("button", {
    name: "Cutucar João",
  });
  fireEvent.click(pokeButton);
  assert.equal(pokedId, "u-2");
});

test("OfficeView envia cutucada com estado de carregamento e aplica cooldown sem permitir auto-cutucada", async () => {
  const sentTo: string[] = [];
  let resolvePoke!: () => void;

  const view = render(
    createElement(OfficeView, {
      initialSnapshot: makeSnapshot(),
      pollIntervalMs: 0,
      pokePollIntervalMs: 0,
      onSendPoke: async (recipientId: string) => {
        sentTo.push(recipientId);
        await new Promise<void>((resolve) => {
          resolvePoke = resolve;
        });
        return {
          success: true,
          message: "Você cutucou João!",
          data: {
            id: "poke-1",
            senderId: "u-1",
            senderName: "Marina Silva",
            recipientId,
            createdAt: "2026-12-11T14:00:00.000Z",
          },
        };
      },
    })
  );

  // Por padrão o usuário atual (Marina Silva, WORKING) está selecionado — não deve haver botão de auto-cutucada
  assert.equal(view.queryByRole("button", { name: "Cutucar Marina Silva" }), null);

  // Seleciona o colega João na lista do HUD
  const joaoMatches = view.getAllByText("João");
  fireEvent.click(joaoMatches[joaoMatches.length - 1]);

  // Deve exibir botão de cutucar para João no HUD
  const hudPokeBtn = view
    .getAllByRole("button", { name: "Cutucar João" })
    .find((btn) => btn.textContent?.includes("Cutucar"));
  assert.ok(hudPokeBtn, "Botão Cutucar no painel do integrante deve existir");

  fireEvent.click(hudPokeBtn);

  // Enquanto pendente, exibe loading ("Cutucando...") e fica desabilitado
  await waitFor(() => {
    assert.ok(view.getByText("Cutucando..."));
    assert.equal(hudPokeBtn.hasAttribute("disabled"), true);
  });

  resolvePoke();

  // Após concluir, entra em cooldown ("Cutucado (Xs)") e continua desabilitado
  await waitFor(() => {
    assert.equal(sentTo.length, 1);
    assert.equal(sentTo[0], "u-2");
    assert.ok(view.getByText(/Cutucado \(\d+s\)/));
    assert.equal(hudPokeBtn.hasAttribute("disabled"), true);
  });
});

test("OfficeView exibe notificação exata '<Fulano> cutucou você', confirma leitura e permite dispensar", async () => {
  const acknowledged: string[][] = [];

  const view = render(
    createElement(OfficeView, {
      initialSnapshot: makeSnapshot({
        pendingPokes: [
          {
            id: "poke-42",
            senderId: "u-2",
            senderName: "João",
            recipientId: "u-1",
            createdAt: "2026-12-11T14:05:00.000Z",
          },
        ],
      }),
      pollIntervalMs: 0,
      pokePollIntervalMs: 0,
      onAcknowledgePokes: async (pokeIds: string[]) => {
        acknowledged.push(pokeIds);
        return { success: true, acknowledgedCount: pokeIds.length };
      },
    })
  );

  // Deve renderizar a mensagem exata "João cutucou você"
  await waitFor(() => {
    assert.ok(view.getByText("João cutucou você"));
    assert.equal(acknowledged.length, 1);
    assert.deepEqual(acknowledged[0], ["poke-42"]);
  });

  // Permite dispensar a notificação
  fireEvent.click(
    view.getByRole("button", {
      name: "Dispensar notificação: João cutucou você",
    })
  );
  assert.equal(view.queryByText("João cutucou você"), null);
});

test("useOfficePoke trata erro ao enviar cutucada e bloqueia auto-cutucada diretamente", async () => {
  let sendCalls = 0;

  function PokeHarness() {
    const poke = useOfficePoke({
      currentUserId: "u-1",
      canPokeMembers: true,
      pollIntervalMs: 0,
      onSendPoke: async () => {
        sendCalls += 1;
        return { success: false, error: "Serviço temporariamente indisponível." };
      },
    });

    return createElement(
      "div",
      null,
      createElement(
        "button",
        {
          type: "button",
          onClick: () => void poke.sendPoke({ id: "u-1", name: "Marina Silva" }),
        },
        "Self"
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () => void poke.sendPoke({ id: "u-2", name: "João" }),
        },
        "Colleague"
      ),
      createElement("span", { "data-testid": "err" }, poke.lastError ?? "")
    );
  }

  const view = render(createElement(PokeHarness));

  fireEvent.click(view.getByText("Self"));
  await waitFor(() => {
    assert.equal(sendCalls, 0);
    assert.equal(
      view.getByTestId("err").textContent,
      "Você não pode cutucar a si mesmo."
    );
  });

  fireEvent.click(view.getByText("Colleague"));
  await waitFor(() => {
    assert.equal(sendCalls, 1);
    assert.equal(
      view.getByTestId("err").textContent,
      "Serviço temporariamente indisponível."
    );
  });
});
