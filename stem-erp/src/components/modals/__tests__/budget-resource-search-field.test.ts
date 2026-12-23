import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  filterBudgetResourcesByQuery,
  formatBudgetResourceDisplay,
} from "../budget-resource-search-field";
import type { BudgetResourceDTO } from "@/types/financial";

function makeResource(
  overrides: Partial<BudgetResourceDTO> & {
    id: string;
    code: string;
    resourceName: string;
    categoryName: string;
    plannedAmountCents: number;
  }
): BudgetResourceDTO {
  return {
    deliveryGroup: "ENGINEERING_CAD",
    categoryId: "cat-1",
    classification: "ESSENTIAL",
    acquisitionStrategy: "OWN_FUNDS_RAFFLE",
    allocatedTo: "Maria",
    plannedMonth: 1,
    utilizationForecast: 100,
    realizedAmountCents: 0,
    transactionsCount: 0,
    createdAt: "2026-10-01T12:00:00.000Z",
    ...overrides,
  };
}

describe("BudgetResourceSearchField (pesquisa de item do orçamento por nome)", () => {
  const resources: BudgetResourceDTO[] = [
    makeResource({
      id: "b1",
      code: "ORC-001",
      resourceName: "Rolamentos Cerâmicos ABEC-9",
      categoryName: "Usinagem",
      plannedAmountCents: 45000,
    }),
    makeResource({
      id: "b2",
      code: "ORC-002",
      resourceName: "Camisetas Polo da Equipe",
      categoryName: "Uniformes",
      plannedAmountCents: 120000,
    }),
    makeResource({
      id: "b3",
      code: "ORC-003",
      resourceName: "Filamento PLA Preto",
      categoryName: "Prototipagem",
      plannedAmountCents: 25000,
    }),
  ];

  it("deve retornar todos os itens quando a busca estiver vazia", () => {
    assert.equal(filterBudgetResourcesByQuery(resources, "").length, 3);
    assert.equal(filterBudgetResourcesByQuery(resources, "   ").length, 3);
  });

  it("deve filtrar pelo nome ignorando acentos e maiúsculas/minúsculas", () => {
    const result = filterBudgetResourcesByQuery(resources, "ceramicos");
    assert.equal(result.length, 1);
    assert.equal(result[0].id, "b1");
  });

  it("deve filtrar também pelo código ou categoria", () => {
    assert.equal(filterBudgetResourcesByQuery(resources, "ORC-002")[0].id, "b2");
    assert.equal(
      filterBudgetResourcesByQuery(resources, "prototipagem")[0].id,
      "b3"
    );
  });

  it("deve formatar o rótulo de exibição com código, nome e valor", () => {
    const label = formatBudgetResourceDisplay(resources[0]);
    assert.match(label, /^ORC-001: Rolamentos Cerâmicos ABEC-9/);
    assert.match(label, /450,00/);
  });
});
