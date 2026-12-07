import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computePhaseGeometry,
  deleteGanttPhaseSchema,
  findMatchingPhaseByName,
  GANTT_PHASE_COLOR_OPTIONS,
  normalizePhaseName,
  saveGanttPhaseSchema,
} from "../gantt-phases";
import { taskDay } from "../task-schedule";

describe("gantt-phases", () => {
  it("valida criação de fase com intervalo válido e cor semântica", () => {
    const parsed = saveGanttPhaseSchema.safeParse({
      teamId: "team-1",
      name: "Fase 1 - ONBOARDING",
      startDate: "2026-03-01",
      endDate: "2026-03-20",
      color: "PRIMARY",
    });

    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.name, "Fase 1 - ONBOARDING");
      assert.equal(parsed.data.color, "PRIMARY");
    }
  });

  it("rejeita fase quando endDate é anterior a startDate ou nome muito curto", () => {
    const invalidDates = saveGanttPhaseSchema.safeParse({
      teamId: "team-1",
      name: "Fase 1 - ONBOARDING",
      startDate: "2026-03-20",
      endDate: "2026-03-10",
      color: "PRIMARY",
    });
    assert.equal(invalidDates.success, false);

    const shortName = saveGanttPhaseSchema.safeParse({
      teamId: "team-1",
      name: "A",
      startDate: "2026-03-01",
      endDate: "2026-03-10",
      color: "SUCCESS",
    });
    assert.equal(shortName.success, false);

    const validDelete = deleteGanttPhaseSchema.safeParse({
      id: "phase-1",
      teamId: "team-1",
    });
    assert.equal(validDelete.success, true);
  });

  it("normaliza e encontra fases por nome ignorando caixa e espaços extras", () => {
    assert.equal(
      normalizePhaseName("  Fase 1 -   ONBOARDING  "),
      "fase 1 - onboarding"
    );

    const phases = [
      { id: "p1", name: "Fase 1 - ONBOARDING", endDate: "2026-03-20" },
      { id: "p2", name: "Fase 2 - DESIGN", endDate: "2026-04-30" },
    ];

    const matched = findMatchingPhaseByName(phases, "  fase 1 - onboarding ");
    assert.equal(matched?.id, "p1");
    assert.equal(matched?.endDate, "2026-03-20");
    assert.equal(findMatchingPhaseByName(phases, "Fase inexistente"), null);
  });

  it("calcula geometria horizontal da fase alinhada à escala do Gantt", () => {
    const fromDay = taskDay("2026-03-01");
    const geometry = computePhaseGeometry({
      startDate: "2026-03-03",
      endDate: "2026-03-07",
      fromDay,
      dayWidth: 40,
    });

    assert.deepEqual(geometry, {
      left: 80, // 2 dias * 40
      width: 200, // 5 dias inclusivos * 40
    });

    assert.equal(GANTT_PHASE_COLOR_OPTIONS.length, 8);
  });
});
