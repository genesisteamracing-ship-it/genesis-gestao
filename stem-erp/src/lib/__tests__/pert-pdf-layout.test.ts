import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import {
  buildPertPdfFilename,
  computePertPdfLayout,
} from "../pert-pdf-layout";
import type { TaskEdge, TaskRecord } from "@/types/tasks";

function makeTask(partial: Partial<TaskRecord> & { id: string; title: string }): TaskRecord {
  return {
    id: partial.id,
    title: partial.title,
    description: null,
    deliveryGroup: partial.deliveryGroup ?? "ENGINEERING_CAD",
    startDate: partial.startDate ?? "2026-11-01",
    endDate: partial.endDate ?? "2026-11-05",
    baselineStartDate: partial.baselineStartDate ?? "2026-11-01",
    baselineEndDate: partial.baselineEndDate ?? "2026-11-05",
    isAtRisk: false,
    isCritical: partial.isCritical ?? false,
    optimisticDays: partial.optimisticDays ?? 2,
    mostLikelyDays: partial.mostLikelyDays ?? 4,
    pessimisticDays: partial.pessimisticDays ?? 6,
    status: partial.status ?? "TODO",
    completedAt: null,
    cancelledAt: null,
    revision: 0,
    roles: [],
  };
}

describe("pert-pdf-layout", () => {
  it("gera nomes de arquivo padronizados em pt-BR e en-US", () => {
    const fixedDate = new Date(2026, 10, 30); // 2026-11-30
    assert.equal(
      buildPertPdfFilename("Equipe Gênesis", fixedDate, "pt-BR"),
      "rede-pert-equipe-genesis-2026-11-30.pdf",
    );
    assert.equal(
      buildPertPdfFilename("Equipe Gênesis", fixedDate, "en-US"),
      "pert-network-equipe-genesis-2026-11-30.pdf",
    );
  });

  it("calcula coordenadas, caminho crítico, arestas e tabela detalhada sem sobreposição", () => {
    const tasks: TaskRecord[] = [
      makeTask({ id: "t1", title: "Projeto CAD", optimisticDays: 2, mostLikelyDays: 4, pessimisticDays: 6 }),
      makeTask({ id: "t2", title: "Usinagem CNC", optimisticDays: 4, mostLikelyDays: 6, pessimisticDays: 8 }),
      makeTask({ id: "t3", title: "Pintura", optimisticDays: 1, mostLikelyDays: 2, pessimisticDays: 3 }),
      makeTask({ id: "t4", title: "Montagem Final", optimisticDays: 2, mostLikelyDays: 3, pessimisticDays: 4 }),
    ];
    const edges: TaskEdge[] = [
      { predecessorId: "t1", successorId: "t2" },
      { predecessorId: "t1", successorId: "t3" },
      { predecessorId: "t2", successorId: "t4" },
      { predecessorId: "t3", successorId: "t4" },
    ];

    const layout = computePertPdfLayout({
      tasks,
      edges,
      teamName: "Equipe Gênesis",
      highlightCriticalOnly: true,
      locale: "pt-BR",
    });

    assert.equal(layout.hasCycle, false);
    assert.equal(layout.nodes.length, 4);
    assert.equal(layout.edges.length, 4);
    assert.equal(layout.tableRows.length, 4);

    // Caminho crítico esperado: t1 (4d) -> t2 (6d) -> t4 (3d) = 13d; t3 (2d) tem folga
    const nodeT2 = layout.nodes.find((n) => n.taskId === "t2");
    const nodeT3 = layout.nodes.find((n) => n.taskId === "t3");
    assert.ok(nodeT2 && nodeT3);
    assert.equal(nodeT2.isCritical, true);
    assert.equal(nodeT2.dimmed, false);
    assert.equal(nodeT3.isCritical, false);
    assert.equal(nodeT3.dimmed, true);

    // Arestas críticas
    const criticalEdges = layout.edges.filter((e) => e.isCritical);
    assert.equal(criticalEdges.length, 2);

    // Nós dentro da área do canvas
    for (const node of layout.nodes) {
      assert.ok(node.x >= layout.canvas.x);
      assert.ok(node.x + node.width <= layout.canvas.x + layout.canvas.width + 0.1);
      assert.ok(node.y >= layout.canvas.y);
      assert.ok(node.y + node.height <= layout.canvas.y + layout.canvas.height + 0.1);
    }
  });

  it("sinaliza ciclo quando existe dependência circular", () => {
    const tasks: TaskRecord[] = [
      makeTask({ id: "a", title: "A" }),
      makeTask({ id: "b", title: "B" }),
    ];
    const edges: TaskEdge[] = [
      { predecessorId: "a", successorId: "b" },
      { predecessorId: "b", successorId: "a" },
    ];
    const layout = computePertPdfLayout({ tasks, edges });
    assert.equal(layout.hasCycle, true);
    assert.equal(layout.nodes.length, 0);
  });

  it("expande a página do diagrama dinamicamente para muitas frentes paralelas sem cortar nenhum nó e posiciona KPIs na página da tabela", () => {
    const tasks: TaskRecord[] = Array.from({ length: 21 }, (_, idx) =>
      makeTask({
        id: `parallel-${idx + 1}`,
        title: `Atividade Paralela ${idx + 1}`,
        optimisticDays: 1,
        mostLikelyDays: 2,
        pessimisticDays: 3,
      }),
    );

    const layout = computePertPdfLayout({
      tasks,
      edges: [],
      teamName: "Gênesis Racing",
      locale: "pt-BR",
    });

    assert.equal(layout.hasCycle, false);
    assert.equal(layout.nodes.length, 21);
    assert.ok(layout.diagramPage.heightMm > 210);
    assert.ok(layout.tableStartY > layout.kpiY + 12);
    assert.ok(
      layout.canvas.y + layout.canvas.height <= layout.diagramPage.heightMm - 15,
    );

    for (const node of layout.nodes) {
      assert.ok(node.x >= layout.canvas.x);
      assert.ok(node.x + node.width <= layout.canvas.x + layout.canvas.width + 0.1);
      assert.ok(node.y >= layout.canvas.y);
      assert.ok(node.y + node.height <= layout.canvas.y + layout.canvas.height + 0.1);
    }
  });
});
