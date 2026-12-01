import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildPertPdfFilename,
  computePertPdfLayout,
  PERT_PDF_PAGE,
} from "../pert-pdf-layout";
import type { TaskEdge, TaskRecord } from "@/types/tasks";

function makeTask(
  id: string,
  title: string,
  startDate: string,
  endDate: string,
  pert?: { o: number; m: number; p: number },
): TaskRecord {
  return {
    id,
    title,
    description: null,
    deliveryGroup: "ENGINEERING_CAD",
    startDate,
    endDate,
    status: "TODO",
    completedAt: null,
    cancelledAt: null,
    revision: 0,
    optimisticDays: pert?.o ?? null,
    mostLikelyDays: pert?.m ?? null,
    pessimisticDays: pert?.p ?? null,
    roles: [],
  };
}

describe("PERT PDF Layout Engine (computePertPdfLayout)", () => {
  it("retorna layout vazio quando não há tarefas ou quando há ciclo", () => {
    const empty = computePertPdfLayout({ tasks: [], edges: [] });
    assert.equal(empty.pageCount, 0);
    assert.equal(empty.nodes.length, 0);

    const cyclic = computePertPdfLayout({
      tasks: [
        makeTask("A", "A", "2026-05-01", "2026-05-03"),
        makeTask("B", "B", "2026-05-04", "2026-05-06"),
      ],
      edges: [
        { predecessorId: "A", successorId: "B" },
        { predecessorId: "B", successorId: "A" },
      ],
    });
    assert.equal(cyclic.hasCycle, true);
    assert.equal(cyclic.pageCount, 0);
  });

  it("separa conectores em trilhas distintas e usa bypass superior para saltos de coluna", () => {
    const tasks: TaskRecord[] = [
      makeTask("A", "Início", "2026-05-01", "2026-05-04", { o: 2, m: 3, p: 4 }), // Te=3
      makeTask("B", "Crítica", "2026-05-04", "2026-05-10", { o: 4, m: 5, p: 9 }), // Te=6
      makeTask("C", "Paralela", "2026-05-04", "2026-05-06", { o: 1, m: 2, p: 3 }), // Te=2
      makeTask("D", "Final", "2026-05-10", "2026-05-13", { o: 2, m: 3, p: 4 }), // Te=3
    ];
    const edges: TaskEdge[] = [
      { predecessorId: "A", successorId: "B" },
      { predecessorId: "A", successorId: "C" },
      { predecessorId: "B", successorId: "D" },
      { predecessorId: "C", successorId: "D" },
      { predecessorId: "A", successorId: "D" }, // pula a coluna 1 (B/C)
    ];

    const layout = computePertPdfLayout({
      tasks,
      edges,
      teamName: "Equipe Gênesis",
    });

    assert.equal(layout.pageCount, 1);
    assert.equal(layout.nodes.length, 4);
    assert.equal(layout.connectors.length, 5);
    assert.ok(layout.criticalPathSummary?.includes("[A] Início"));
    assert.ok(layout.criticalPathSummary?.includes("[B] Crítica"));
    assert.ok(layout.criticalPathSummary?.includes("[D] Final"));

    const edgeAB = layout.connectors.find((c) => c.id === "A->B")!;
    const edgeAC = layout.connectors.find((c) => c.id === "A->C")!;
    const edgeAD = layout.connectors.find((c) => c.id === "A->D")!;

    assert.equal(edgeAB.isCritical, true);
    assert.equal(edgeAC.isCritical, false);
    assert.notEqual(edgeAB.points[0].y, edgeAC.points[0].y, "Saídas do mesmo nó devem ter Y distintos");
    assert.notEqual(edgeAB.points[1].x, edgeAC.points[1].x, "Trilhas no mesmo corredor devem ter X distintos");

    // Salto A -> D deve usar 6 pontos passando acima dos nós intermediários
    assert.equal(edgeAD.points.length, 6);
    const minNodeY = Math.min(...layout.nodes.map((n) => n.y));
    assert.ok(edgeAD.points[2].y < minNodeY, "Canal de bypass deve passar acima dos nós");

    assert.ok(layout.pageWidth >= PERT_PDF_PAGE.minWidth);
    assert.ok(layout.pageHeight >= PERT_PDF_PAGE.minHeight);
  });

  it("gera nome de arquivo sanitizado para o PDF da Rede PERT", () => {
    assert.equal(
      buildPertPdfFilename("Equipe Gênesis #1", new Date(2026, 10, 25)),
      "pert-caminho-critico-equipe-genesis-1-2026-11-25.pdf",
    );
    assert.equal(
      buildPertPdfFilename("Equipe Gênesis", new Date(2026, 10, 25), "en-US"),
      "pert-critical-path-equipe-genesis-2026-11-25.pdf",
    );
  });
});
