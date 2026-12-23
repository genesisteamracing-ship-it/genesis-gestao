import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  filterPlannedBySector,
  filterRealizedBySector,
} from "../use-sector-drilldown";
import type { BudgetResourceDTO, TransactionDTO } from "@/types/financial";

function makeResource(
  overrides: Partial<BudgetResourceDTO> & {
    id: string;
    code: string;
    deliveryGroup: BudgetResourceDTO["deliveryGroup"];
    plannedMonth: number;
    plannedAmountCents: number;
  }
): BudgetResourceDTO {
  return {
    categoryId: "cat-1",
    categoryName: "Prototipagem",
    resourceName: "Filamento PLA",
    classification: "ESSENTIAL",
    acquisitionStrategy: "OWN_FUNDS_RAFFLE",
    allocatedTo: "Ana",
    utilizationForecast: 100,
    realizedAmountCents: 0,
    transactionsCount: 0,
    createdAt: "2026-10-01T12:00:00.000Z",
    ...overrides,
  };
}

function makeTransaction(
  overrides: Partial<TransactionDTO> & {
    id: string;
    deliveryGroup: TransactionDTO["deliveryGroup"];
    type: TransactionDTO["type"];
    referenceMonth: number;
    amountCents: number;
    date: string;
  }
): TransactionDTO {
  return {
    categoryId: "cat-1",
    categoryName: "Usinagem",
    budgetResourceId: null,
    budgetResourceCode: null,
    budgetResourceName: null,
    acquisitionStrategy: null,
    description: "Compra de material",
    trackingMethod: "NFE",
    documentRef: "NF-100",
    sponsorId: null,
    sponsorName: null,
    sponsorTier: null,
    createdAt: "2026-10-01T12:00:00.000Z",
    ...overrides,
  };
}

describe("Drill-down Planejado e Realizado por Setor", () => {
  const resources: BudgetResourceDTO[] = [
    makeResource({
      id: "r2",
      code: "ORC-002",
      deliveryGroup: "ENGINEERING_CAD",
      plannedMonth: 2,
      plannedAmountCents: 50000,
    }),
    makeResource({
      id: "r1",
      code: "ORC-001",
      deliveryGroup: "ENGINEERING_CAD",
      plannedMonth: 1,
      plannedAmountCents: 120000,
    }),
    makeResource({
      id: "r3",
      code: "ORC-003",
      deliveryGroup: "MARKETING_SPONSOR",
      plannedMonth: 1,
      plannedAmountCents: 80000,
    }),
  ];

  const transactions: TransactionDTO[] = [
    makeTransaction({
      id: "t1",
      deliveryGroup: "ENGINEERING_CAD",
      type: "APPLICATION",
      referenceMonth: 1,
      amountCents: 40000,
      date: "2026-10-05T12:00:00.000Z",
    }),
    makeTransaction({
      id: "t2",
      deliveryGroup: "ENGINEERING_CAD",
      type: "APPLICATION",
      referenceMonth: 2,
      amountCents: 60000,
      date: "2026-11-10T12:00:00.000Z",
    }),
    makeTransaction({
      id: "t3",
      deliveryGroup: "ENGINEERING_CAD",
      type: "ORIGIN",
      referenceMonth: 1,
      amountCents: 300000,
      date: "2026-10-02T12:00:00.000Z",
    }),
    makeTransaction({
      id: "t4",
      deliveryGroup: "MARKETING_SPONSOR",
      type: "APPLICATION",
      referenceMonth: 1,
      amountCents: 25000,
      date: "2026-10-08T12:00:00.000Z",
    }),
  ];

  it("deve filtrar apenas recursos planejados do setor selecionado ordenados por mês e código", () => {
    const result = filterPlannedBySector(resources, "ENGINEERING_CAD");
    assert.equal(result.items.length, 2);
    assert.equal(result.items[0].code, "ORC-001");
    assert.equal(result.items[1].code, "ORC-002");
    assert.equal(result.totalCents, 170000);

    const monthOnly = filterPlannedBySector(resources, "ENGINEERING_CAD", 2);
    assert.equal(monthOnly.items.length, 1);
    assert.equal(monthOnly.items[0].code, "ORC-002");
    assert.equal(monthOnly.totalCents, 50000);
  });

  it("deve filtrar apenas lançamentos de aplicação (realizado) do setor selecionado", () => {
    const result = filterRealizedBySector(transactions, "ENGINEERING_CAD");
    assert.equal(result.items.length, 2);
    assert.equal(result.items[0].id, "t2"); // mais recente primeiro
    assert.equal(result.items[1].id, "t1");
    assert.equal(result.totalCents, 100000);

    const monthOnly = filterRealizedBySector(
      transactions,
      "ENGINEERING_CAD",
      1
    );
    assert.equal(monthOnly.items.length, 1);
    assert.equal(monthOnly.items[0].id, "t1");
    assert.equal(monthOnly.totalCents, 40000);
  });
});
