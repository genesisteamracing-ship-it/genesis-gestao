import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  calculateEndDateFromPertTe,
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

test("calcula TE PERT ((O + 4M + P) / 6) e data de término a partir da data de início", () => {
  assert.equal(computePertExpectedDays(2, 4, 9), 4.5);
  assert.equal(computePertExpectedDays(1, 2, 3), 2);
  assert.equal(computePertExpectedDays(null, 4, 9), null);
  assert.equal(computePertExpectedDays(0, 4, 9), null);
  assert.equal(computePertExpectedDays(1.5, 4, 9), null);
  assert.equal(computePertExpectedDays(5, 4, 9), null);
  assert.equal(computePertExpectedDays(2, 10, 9), null);

  // TE = (2 + 16 + 9) / 6 = 4.5 -> Math.ceil(4.5) = 5 dias -> 2026-11-28 + 5 = 2026-12-03
  assert.equal(calculateEndDateFromPertTe("2026-11-28", 2, 4, 9), "2026-12-03");
  // TE = (1 + 8 + 3) / 6 = 2 -> 2026-12-30 + 2 = 2027-01-01
  assert.equal(calculateEndDateFromPertTe("2026-12-30", 1, 2, 3), "2027-01-01");
  // TE = (1 + 4 + 1) / 6 = 1 -> 2024-02-28 + 1 = 2024-02-29 (ano bissexto)
  assert.equal(calculateEndDateFromPertTe("2024-02-28", 1, 1, 1), "2024-02-29");
  assert.equal(calculateEndDateFromPertTe("2025-02-29", 1, 2, 3), null);
  assert.equal(calculateEndDateFromPertTe("2026-11-28", 2, null, 9), null);
  assert.equal(calculateEndDateFromPertTe("2026-11-28", 5, 4, 9), null);
});
