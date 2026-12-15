import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildRaciPdfData,
  buildRaciPdfFilename,
  chunkRaciColumns,
} from "@/lib/raci-pdf-layout";
import type { TaskPerson, TaskRecord } from "@/types/tasks";

const alice: TaskPerson = { key: "u-alice", name: "Alice", available: true };
const bruno: TaskPerson = { key: "u-bruno", name: "Bruno", available: true };
const carla: TaskPerson = { key: "u-carla", name: "Carla", available: false };

const sampleTasks: TaskRecord[] = [
  {
    id: "t1",
    title: "Modelagem da Asa Dianteira",
    description: null,
    deliveryGroup: "ENGINEERING_CAD",
    startDate: "2026-05-01",
    endDate: "2026-05-10",
    status: "IN_PROGRESS",
    completedAt: null,
    cancelledAt: null,
    revision: 1,
    roles: [
      { person: alice, role: "R" },
      { person: bruno, role: "A" },
      { person: alice, role: "C" },
      { person: carla, role: "I" },
    ],
  },
  {
    id: "t2",
    title: "Aprovação de Orçamento",
    description: null,
    deliveryGroup: "PROJECT_MANAGEMENT",
    startDate: "2026-05-11",
    endDate: "2026-05-15",
    status: "TODO",
    completedAt: null,
    cancelledAt: null,
    revision: 1,
    roles: [{ person: bruno, role: "A" }],
  },
];

describe("raci-pdf-layout", () => {
  it("monta colunas de integrantes, ordena papéis RACI e sinaliza tarefas sem executor", () => {
    const data = buildRaciPdfData({
      tasks: sampleTasks,
      members: [alice, bruno],
      teamName: "Equipe Gênesis",
    });

    assert.equal(data.totalTasks, 2);
    assert.equal(data.totalPeople, 3);
    assert.equal(data.tasksWithoutExecutor, 1);

    assert.equal(data.columns[2].name, "Carla");
    assert.equal(data.columns[2].headerLabel, "Carla (indisp.)");

    assert.deepEqual(data.rows[0].rolesByPersonKey["u-alice"], ["R", "C"]);
    assert.deepEqual(data.rows[0].rolesByPersonKey["u-bruno"], ["A"]);
    assert.deepEqual(data.rows[0].rolesByPersonKey["u-carla"], ["I"]);
    assert.equal(data.rows[0].missingExecutor, false);
    assert.equal(data.rows[1].missingExecutor, true);
  });

  it("divide colunas em blocos horizontais quando ultrapassa o limite por página", () => {
    const cols = Array.from({ length: 12 }, (_, idx) => ({
      key: `u-${idx}`,
      name: `Membro ${idx + 1}`,
      available: true,
      headerLabel: `Membro ${idx + 1}`,
    }));

    const chunks = chunkRaciColumns(cols, 9);
    assert.equal(chunks.length, 2);
    assert.equal(chunks[0].length, 9);
    assert.equal(chunks[1].length, 3);
  });

  it("gera nome de arquivo normalizado para Matriz RACI", () => {
    const date = new Date("2026-12-15T12:00:00.000Z");
    assert.equal(
      buildRaciPdfFilename("Equipe Gênesis", date),
      "matriz-raci-equipe-genesis-2026-12-15.pdf"
    );
  });
});
