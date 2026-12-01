import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import type { TaskEdge, TaskRecord, TaskRisk } from "@/types/tasks";
import {
  buildRiskPathPdfFilename,
  computeRiskPathDiagramLayout,
  filterRiskPathBySector,
  RISK_PATH_START_NODE_ID,
} from "../risk-path-diagram-layout";

function makeTask(
  partial: Partial<TaskRecord> & { id: string; title: string }
): TaskRecord {
  return {
    id: partial.id,
    title: partial.title,
    description: null,
    deliveryGroup: partial.deliveryGroup ?? "ENGINEERING_CAD",
    startDate: partial.startDate ?? "2026-11-01",
    endDate: partial.endDate ?? "2026-11-06",
    baselineStartDate: partial.baselineStartDate ?? "2026-11-01",
    baselineEndDate: partial.baselineEndDate ?? "2026-11-06",
    isAtRisk: false,
    isCritical: false,
    optimisticDays: partial.optimisticDays ?? 3,
    mostLikelyDays: partial.mostLikelyDays ?? 5,
    pessimisticDays: partial.pessimisticDays ?? 7,
    status: partial.status ?? "TODO",
    completedAt: null,
    cancelledAt: null,
    revision: 0,
    roles: [],
  };
}

describe("risk-path-diagram-layout", () => {
  it("gera nomes de arquivo padronizados em pt-BR e en-US", () => {
    const fixedDate = new Date(2026, 10, 30);
    assert.equal(
      buildRiskPathPdfFilename(
        "Equipe Gênesis",
        "Atraso de Manufatura",
        fixedDate,
        "pt-BR"
      ),
      "caminho-de-risco-equipe-genesis-atraso-de-manufatura-2026-11-30.pdf"
    );
    assert.equal(
      buildRiskPathPdfFilename(
        "Equipe Gênesis",
        "Manufacturing Delay",
        fixedDate,
        "en-US"
      ),
      "risk-path-equipe-genesis-manufacturing-delay-2026-11-30.pdf"
    );
  });

  it("gera nó START/INÍCIO, destaca apenas o caminho selecionado e formata duração em PT e EN", () => {
    const tasks: TaskRecord[] = [
      makeTask({ id: "t1", title: "Design do Carro", optimisticDays: 1, mostLikelyDays: 1, pessimisticDays: 1 }),
      makeTask({ id: "t2", title: "Identidade Visual", optimisticDays: 6, mostLikelyDays: 6, pessimisticDays: 6 }),
      makeTask({ id: "t3", title: "Captação de Patrocínio", optimisticDays: 10, mostLikelyDays: 10, pessimisticDays: 10 }),
      makeTask({ id: "t4", title: "Submissão Eletrônica", optimisticDays: 2, mostLikelyDays: 2, pessimisticDays: 2 }),
    ];
    const edges: TaskEdge[] = [
      { predecessorId: "t1", successorId: "t4" },
      { predecessorId: "t2", successorId: "t3" },
      { predecessorId: "t3", successorId: "t4" },
    ];
    const selectedRisk: TaskRisk = {
      id: "risk-1",
      name: "Caminho Crítico de Portfólio",
      reason: "Dependência direta de patrocínio",
      taskIds: ["t2", "t3", "t4"],
      missing: [],
      revision: 0,
    };

    const layoutPt = computeRiskPathDiagramLayout({
      tasks,
      edges,
      selectedRisk,
      teamName: "Equipe Gênesis",
      locale: "pt-BR",
    });

    assert.equal(layoutPt.hasCycle, false);
    const startNode = layoutPt.nodes.find((n) => n.id === RISK_PATH_START_NODE_ID);
    assert.ok(startNode);
    assert.equal(startNode.title, "INÍCIO");
    assert.equal(startNode.isHighlighted, true);
    assert.equal(startNode.level, 0);

    const nodeT1 = layoutPt.nodes.find((n) => n.id === "t1");
    const nodeT2 = layoutPt.nodes.find((n) => n.id === "t2");
    const nodeT3 = layoutPt.nodes.find((n) => n.id === "t3");
    const nodeT4 = layoutPt.nodes.find((n) => n.id === "t4");
    assert.ok(nodeT1 && nodeT2 && nodeT3 && nodeT4);

    assert.equal(nodeT1.isHighlighted, false);
    assert.equal(nodeT1.durationLabel, "1 dia");
    assert.equal(nodeT2.isHighlighted, true);
    assert.equal(nodeT2.durationLabel, "6 dias");
    assert.equal(nodeT3.isHighlighted, true);
    assert.equal(nodeT4.isHighlighted, true);
    assert.equal(layoutPt.totalPathDaysLabel, "18 dias");

    // Arestas destacadas: START -> t2, t2 -> t3, t3 -> t4
    const highlightedEdges = layoutPt.edges.filter((e) => e.isHighlighted);
    assert.equal(highlightedEdges.length, 3);
    assert.deepEqual(
      highlightedEdges.map((e) => `${e.sourceId}->${e.targetId}`),
      [`${RISK_PATH_START_NODE_ID}->t2`, "t2->t3", "t3->t4"]
    );

    // Verifica idioma inglês
    const layoutEn = computeRiskPathDiagramLayout({
      tasks,
      edges,
      selectedRisk,
      teamName: "Equipe Gênesis",
      locale: "en-US",
    });
    const startEn = layoutEn.nodes.find((n) => n.id === RISK_PATH_START_NODE_ID);
    const t1En = layoutEn.nodes.find((n) => n.id === "t1");
    const t2En = layoutEn.nodes.find((n) => n.id === "t2");
    assert.equal(startEn?.title, "START");
    assert.equal(t1En?.durationLabel, "1 day");
    assert.equal(t2En?.durationLabel, "6 days");
    assert.equal(layoutEn.totalPathDaysLabel, "18 days");
  });

  it("expande a página dinamicamente para 25 ramos paralelos sem cortar nenhum nó nem invadir o rodapé", () => {
    const tasks: TaskRecord[] = [
      ...Array.from({ length: 25 }, (_, i) =>
        makeTask({
          id: `branch-${i + 1}`,
          title: `Frente Paralela ${i + 1}`,
          optimisticDays: 2,
          mostLikelyDays: 4,
          pessimisticDays: 6,
        })
      ),
      makeTask({ id: "merge-final", title: "Submissão Final" }),
    ];
    const edges: TaskEdge[] = Array.from({ length: 25 }, (_, i) => ({
      predecessorId: `branch-${i + 1}`,
      successorId: "merge-final",
    }));
    const selectedRisk: TaskRisk = {
      id: "risk-big",
      name: "Convergência Crítica",
      reason: "Múltiplas frentes convergindo",
      taskIds: ["branch-1", "merge-final"],
      missing: [],
      revision: 0,
    };

    const layout = computeRiskPathDiagramLayout({
      tasks,
      edges,
      selectedRisk,
      teamName: "Gênesis Racing",
      locale: "pt-BR",
    });

    assert.equal(layout.hasCycle, false);
    assert.equal(layout.nodes.length, 27); // START + 25 branches + merge-final
    assert.ok(layout.page.heightMm > 210);
    assert.ok(layout.canvas.y + layout.canvas.height <= layout.page.heightMm - 15);

    for (const node of layout.nodes) {
      assert.ok(node.x >= layout.canvas.x);
      assert.ok(node.x + node.width <= layout.canvas.x + layout.canvas.width + 0.1);
      assert.ok(node.y >= layout.canvas.y);
      assert.ok(node.y + node.height <= layout.canvas.y + layout.canvas.height + 0.1);
    }
  });

  it("separa trilhas verticais no mesmo corredor e usa bypass superior para saltos de coluna", () => {
    const tasks: TaskRecord[] = [
      makeTask({ id: "t1", title: "Raiz 1" }),
      makeTask({ id: "t2", title: "Raiz 2" }),
      makeTask({ id: "t3", title: "Meio 1" }),
      makeTask({ id: "t4", title: "Meio 2" }),
      makeTask({ id: "t5", title: "Final" }),
    ];
    const edges: TaskEdge[] = [
      { predecessorId: "t1", successorId: "t3" },
      { predecessorId: "t1", successorId: "t4" },
      { predecessorId: "t2", successorId: "t3" },
      { predecessorId: "t2", successorId: "t4" },
      { predecessorId: "t3", successorId: "t5" },
      { predecessorId: "t4", successorId: "t5" },
      { predecessorId: "t1", successorId: "t5" }, // salto de coluna (col 1 -> col 3)
    ];

    const layout = computeRiskPathDiagramLayout({
      tasks,
      edges,
      selectedRisk: null,
      teamName: "Gênesis Racing",
    });

    const e13 = layout.edges.find((e) => e.id === "t1->t3")!;
    const e14 = layout.edges.find((e) => e.id === "t1->t4")!;
    const e23 = layout.edges.find((e) => e.id === "t2->t3")!;
    const e24 = layout.edges.find((e) => e.id === "t2->t4")!;
    const e15 = layout.edges.find((e) => e.id === "t1->t5")!;

    // Portas de saída de t1 devem ter Y separados
    assert.notEqual(e13.startY, e14.startY);

    // Todas as arestas verticais no mesmo corredor (col 1 -> col 2) devem ter midX exclusivos
    const corridorMidXs = [e13, e14, e23, e24]
      .filter((e) => e.points.length === 4)
      .map((e) => e.points[1].x);
    assert.equal(new Set(corridorMidXs).size, corridorMidXs.length, "Cada seta vertical deve ter sua própria trilha midX");

    // Salto t1 -> t5 deve usar 6 pontos passando acima da grade de nós (sem atravessar caixas)
    assert.equal(e15.points.length, 6);
    const minNodeY = Math.min(...layout.nodes.map((n) => n.y));
    assert.ok(e15.points[2].y < minNodeY, "Canal de bypass deve passar acima dos nós");
  });

  it("sinaliza ciclo quando há dependência circular", () => {
    const tasks: TaskRecord[] = [
      makeTask({ id: "a", title: "A" }),
      makeTask({ id: "b", title: "B" }),
    ];
    const edges: TaskEdge[] = [
      { predecessorId: "a", successorId: "b" },
      { predecessorId: "b", successorId: "a" },
    ];

    const layout = computeRiskPathDiagramLayout({
      tasks,
      edges,
      selectedRisk: null,
    });
    assert.equal(layout.hasCycle, true);
    assert.equal(layout.nodes.length, 0);
  });

  it("filtra tarefas, arestas, caminho destacado, subtítulo e nome do PDF por setor", () => {
    const tasks: TaskRecord[] = [
      makeTask({
        id: "eng-1",
        title: "Chassi CAD",
        deliveryGroup: "ENGINEERING_CAD",
        optimisticDays: 4,
        mostLikelyDays: 4,
        pessimisticDays: 4,
      }),
      makeTask({
        id: "eng-2",
        title: "Simulação CFD",
        deliveryGroup: "ENGINEERING_CAD",
        optimisticDays: 3,
        mostLikelyDays: 3,
        pessimisticDays: 3,
      }),
      makeTask({
        id: "mkt-1",
        title: "Identidade Visual",
        deliveryGroup: "MARKETING_SPONSOR",
        optimisticDays: 5,
        mostLikelyDays: 5,
        pessimisticDays: 5,
      }),
    ];
    const edges: TaskEdge[] = [
      { predecessorId: "eng-1", successorId: "eng-2" },
      { predecessorId: "eng-2", successorId: "mkt-1" },
    ];
    const selectedRisk: TaskRisk = {
      id: "risk-sector",
      name: "Entrega Geral",
      reason: "Dependência entre áreas",
      taskIds: ["eng-1", "eng-2", "mkt-1"],
      missing: [],
      revision: 0,
    };

    // Filtro por Engenharia / CAD
    const engFiltered = filterRiskPathBySector({
      tasks,
      edges,
      selectedRisk,
      sector: "ENGINEERING_CAD",
    });
    assert.deepEqual(
      engFiltered.tasks.map((t) => t.id),
      ["eng-1", "eng-2"]
    );
    assert.deepEqual(
      engFiltered.edges.map((e) => `${e.predecessorId}->${e.successorId}`),
      ["eng-1->eng-2"]
    );
    assert.deepEqual(engFiltered.selectedRisk?.taskIds, ["eng-1", "eng-2"]);

    const engLayout = computeRiskPathDiagramLayout({
      tasks: engFiltered.tasks,
      edges: engFiltered.edges,
      selectedRisk: engFiltered.selectedRisk,
      teamName: "Equipe Gênesis",
      sectorLabel: "Engenharia / CAD",
      includeTaskIds: engFiltered.eligibleTaskIds,
      locale: "pt-BR",
    });
    assert.equal(engLayout.nodes.length, 3); // START + eng-1 + eng-2
    assert.equal(engLayout.totalPathDaysLabel, "7 dias");
    assert.ok(engLayout.subtitle.includes("Setor: Engenharia / CAD"));

    // Filtro por Marketing (tarefa ligada apenas a outro setor continua visível no diagrama)
    const mktFiltered = filterRiskPathBySector({
      tasks,
      edges,
      selectedRisk,
      sector: "MARKETING_SPONSOR",
    });
    const mktLayout = computeRiskPathDiagramLayout({
      tasks: mktFiltered.tasks,
      edges: mktFiltered.edges,
      selectedRisk: mktFiltered.selectedRisk,
      teamName: "Equipe Gênesis",
      sectorLabel: "Marketing & Patrocínio",
      includeTaskIds: mktFiltered.eligibleTaskIds,
      locale: "pt-BR",
    });
    assert.equal(mktLayout.nodes.length, 2); // START + mkt-1
    assert.equal(mktLayout.totalPathDaysLabel, "5 dias");

    // Nome do PDF inclui slug do setor quando filtrado
    const fixedDate = new Date(2026, 11, 1);
    assert.equal(
      buildRiskPathPdfFilename(
        "Equipe Gênesis",
        "Entrega Geral",
        fixedDate,
        "pt-BR",
        "Engenharia / CAD"
      ),
      "caminho-de-risco-equipe-genesis-entrega-geral-engenharia-cad-2026-12-01.pdf"
    );
    assert.equal(
      buildRiskPathPdfFilename(
        "Equipe Gênesis",
        "General Delivery",
        fixedDate,
        "en-US",
        "Engineering / CAD"
      ),
      "risk-path-equipe-genesis-general-delivery-engineering-cad-2026-12-01.pdf"
    );
  });
});
