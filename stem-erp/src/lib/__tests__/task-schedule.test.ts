import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  calculateEndDateFromPert,
  calculateEndDateFromPessimistic,
  computePertDurationDays,
  computePertExpectedDays,
  createsCycle,
  missingLinks,
  parseTaskDate,
  scheduleConflict,
  taskDay,
} from "../task-schedule";

test("validates calendar dates and uses inclusive calendar days", () => {
  assert.equal(parseTaskDate("2025-02-29"), null);
  assert.equal(parseTaskDate("2024-02-29")?.toISOString().slice(0, 10), "2024-02-29");
  assert.equal(taskDay("2025-01-01") - taskDay("2024-12-31"), 1);
  assert.equal(scheduleConflict("2024-12-31", "2025-01-01"), false);
  assert.equal(scheduleConflict("2024-12-31", "2024-12-31"), true);
});

test("detects reverse reachability and preserves missing path steps", () => {
  const edges = [{ predecessorId: "a", successorId: "b" }, { predecessorId: "b", successorId: "c" }];
  assert.equal(createsCycle(edges, "c", "a"), true);
  assert.equal(createsCycle(edges, "a", "c"), false);
  assert.equal(createsCycle(edges, "a", "a"), true);
  assert.deepEqual(missingLinks(["a", "b", "c"], edges.slice(0, 1)), [edges[1]]);
});

test("calcula média PERT Te = (O + M + P) / 3 e data de término a partir da data de início", () => {
  assert.equal(computePertExpectedDays(4, 5, 9), 6);
  assert.equal(computePertExpectedDays(2, 4, 9), 5);
  assert.equal(computePertExpectedDays(1, 2, 3), 2);
  assert.equal(computePertExpectedDays(null, 4, 9), null);
  assert.equal(computePertExpectedDays(0, 4, 9), null);
  assert.equal(computePertExpectedDays(1.5, 4, 9), null);
  assert.equal(computePertExpectedDays(5, 4, 9), null);
  assert.equal(computePertExpectedDays(2, 10, 9), null);

  assert.equal(computePertDurationDays(4, 5, 9), 6);
  assert.equal(computePertDurationDays(2, 4, 10), 5); // 16/3 = 5.33 -> 5
  assert.equal(computePertDurationDays(2, 5, 10), 6); // 17/3 = 5.67 -> 6

  assert.equal(calculateEndDateFromPert("2026-05-01", 4, 5, 9), "2026-05-07");
  assert.equal(calculateEndDateFromPert("2026-11-28", 2, 4, 9), "2026-12-03");
  assert.equal(calculateEndDateFromPert("2026-12-30", 1, 2, 3), "2027-01-01");
  assert.equal(calculateEndDateFromPert("2024-02-28", 1, 1, 1), "2024-02-29");
  assert.equal(calculateEndDateFromPert("2025-02-29", 1, 2, 3), null);
  assert.equal(calculateEndDateFromPert("2026-11-28", 2, null, 9), null);
});

test("calcula data de término pessimista somando pessimisticDays à data de início", () => {
  assert.equal(calculateEndDateFromPessimistic("2026-11-20", 9), "2026-11-29");
  assert.equal(calculateEndDateFromPessimistic("2026-11-28", 9), "2026-12-07");
  assert.equal(calculateEndDateFromPessimistic("2026-11-20", 1), "2026-11-21");
  assert.equal(calculateEndDateFromPessimistic("2026-11-20", 0), null);
  assert.equal(calculateEndDateFromPessimistic("2026-11-20", 1.5), null);
  assert.equal(calculateEndDateFromPessimistic("2026-11-20", null), null);
  assert.equal(calculateEndDateFromPessimistic("2025-02-29", 9), null);
});
