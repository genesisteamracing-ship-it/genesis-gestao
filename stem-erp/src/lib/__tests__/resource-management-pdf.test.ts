import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { BudgetResourceDTO } from "@/types/financial";
import { formatCurrencyBRL } from "../financial-statement-pdf-layout";
import {
  buildAcquisitionPlanText,
  buildResourceManagementData,
  buildResourceManagementFilename,
} from "../resource-management-pdf-layout";

function makeResource(
  overrides: Partial<BudgetResourceDTO> = {}
): BudgetResourceDTO {
  return {
    id: "res-1",
    code: "ORC-001",
    deliveryGroup: "MANUFACTURING_CNC",
    categoryId: "cat-1",
    categoryName: "Matéria-Prima",
    resourceName: "Blocos de Poliuretano Oficial",
    classification: "ESSENTIAL",
    acquisitionStrategy: "OWN_FUNDS_RAFFLE",
    ownFundsMethodId: "method-1",
    ownFundsMethodName: "Rifa",
    stakeholderId: null,
    stakeholderName: null,
    stakeholderOrganization: null,
    allocatedTo: "Carlos Eduardo",
    plannedMonth: 1,
    utilizationForecast: 100,
    plannedAmountCents: 150000,
    realizedAmountCents: 0,
    transactionsCount: 0,
    createdAt: "2026-05-01T12:00:00.000Z",
    ...overrides,
  };
}

describe("Gestão de Recursos PDF (buildResourceManagementData)", () => {
  it("retorna estrutura vazia quando não há recursos planejados", () => {
    const data = buildResourceManagementData({
      resources: [],
      teamName: "Equipe Gênesis",
    });

    assert.equal(data.resourceCount, 0);
    assert.equal(data.categoryCount, 0);
    assert.equal(data.totalPlannedCents, 0);
    assert.deepEqual(data.rows, []);
    assert.deepEqual(data.strategySummaries, []);
  });

  it("monta corretamente o plano de aquisição para Recursos Próprios, Patrocínio e Permuta", () => {
    const ownFundsWithMethod = makeResource({
      acquisitionStrategy: "OWN_FUNDS_RAFFLE",
      ownFundsMethodName: "Rifa",
    });
    assert.equal(
      buildAcquisitionPlanText(ownFundsWithMethod, "pt-BR"),
      "Método: Rifa"
    );

    const ownFundsLegacy = makeResource({
      acquisitionStrategy: "DIRECT_PURCHASE",
      ownFundsMethodName: null,
    });
    assert.equal(
      buildAcquisitionPlanText(ownFundsLegacy, "pt-BR"),
      "Método: A definir"
    );

    const sponsorResource = makeResource({
      acquisitionStrategy: "FINANCIAL_SPONSOR",
      ownFundsMethodName: null,
      stakeholderName: "Mariana Silva",
      stakeholderOrganization: "Bosch Brasil",
    });
    assert.equal(
      buildAcquisitionPlanText(sponsorResource, "pt-BR"),
      "Patrocinador: Bosch Brasil (Mariana Silva)"
    );

    const barterResource = makeResource({
      acquisitionStrategy: "BARTER_PARTNERSHIP",
      ownFundsMethodName: null,
      stakeholderName: "Usinagem Alpha",
      stakeholderOrganization: null,
    });
    assert.equal(
      buildAcquisitionPlanText(barterResource, "pt-BR"),
      "Parceiro: Usinagem Alpha"
    );
  });

  it("agrupa por categoria, detalha categoria + estratégia + plano e gera resumo estratégico", () => {
    const resources: BudgetResourceDTO[] = [
      makeResource({
        id: "r1",
        code: "ORC-002",
        categoryName: "Uniformes",
        deliveryGroup: "MARKETING_SPONSOR",
        resourceName: "Camisas Polo da Equipe",
        acquisitionStrategy: "FINANCIAL_SPONSOR",
        ownFundsMethodName: null,
        stakeholderOrganization: "SENAI",
        stakeholderName: "João Lima",
        plannedMonth: 2,
        plannedAmountCents: 100000,
      }),
      makeResource({
        id: "r2",
        code: "ORC-001",
        categoryName: "Matéria-Prima",
        deliveryGroup: "MANUFACTURING_CNC",
        resourceName: "Blocos de Poliuretano",
        acquisitionStrategy: "OWN_FUNDS_RAFFLE",
        ownFundsMethodName: "Vendas",
        plannedMonth: 1,
        plannedAmountCents: 120000,
      }),
      makeResource({
        id: "r3",
        code: "ORC-003",
        categoryName: "Matéria-Prima",
        deliveryGroup: "MANUFACTURING_CNC",
        resourceName: "Usinagem CNC 5 Eixos",
        acquisitionStrategy: "BARTER_PARTNERSHIP",
        ownFundsMethodName: null,
        stakeholderOrganization: "Haas Automation",
        stakeholderName: "Pedro",
        plannedMonth: 2,
        plannedAmountCents: 80000,
      }),
    ];

    const data = buildResourceManagementData({
      resources,
      teamName: "Equipe Gênesis",
      seasonLabel: "Temporada 2026/2027",
      monthLabels: { 1: "Out/26", 2: "Nov/26" },
    });

    assert.equal(data.categoryCount, 2);
    assert.equal(data.resourceCount, 3);
    assert.equal(data.totalPlannedCents, 300000);

    // Primeira categoria em ordem alfabética: Matéria-Prima
    assert.equal(data.rows[0].kind, "CATEGORY_HEADER");
    assert.equal(data.rows[0].resourcePrimary, "Categoria: Matéria-Prima");

    assert.equal(data.rows[1].kind, "RESOURCE");
    assert.equal(data.rows[1].categoryLabel, "Matéria-Prima");
    assert.equal(data.rows[1].strategyLabel, "Recursos Próprios");
    assert.equal(data.rows[1].acquisitionPlan, "Método: Vendas");

    assert.equal(data.rows[2].kind, "RESOURCE");
    assert.equal(data.rows[2].categoryLabel, "Matéria-Prima");
    assert.equal(data.rows[2].strategyLabel, "Permuta / Parceria Técnica");
    assert.equal(
      data.rows[2].acquisitionPlan,
      "Parceiro: Haas Automation (Pedro)"
    );

    assert.equal(data.rows[3].kind, "CATEGORY_SUBTOTAL");
    assert.equal(data.rows[3].plannedFormatted, formatCurrencyBRL(200000));

    // Segunda categoria: Uniformes
    assert.equal(data.rows[4].kind, "CATEGORY_HEADER");
    assert.equal(data.rows[5].kind, "RESOURCE");
    assert.equal(data.rows[5].strategyLabel, "Patrocínio Financeiro");
    assert.equal(
      data.rows[5].acquisitionPlan,
      "Patrocinador: SENAI (João Lima)"
    );
    assert.equal(data.rows[6].kind, "CATEGORY_SUBTOTAL");
    assert.equal(data.rows[6].plannedFormatted, formatCurrencyBRL(100000));

    // Resumo estratégico
    assert.equal(data.strategySummaries.length, 3);
    assert.equal(data.strategySummaries[0].strategy, "OWN_FUNDS_RAFFLE");
    assert.equal(data.strategySummaries[1].strategy, "FINANCIAL_SPONSOR");
    assert.equal(data.strategySummaries[2].strategy, "BARTER_PARTNERSHIP");

    const finalRow = data.rows[data.rows.length - 1];
    assert.equal(finalRow.kind, "FINAL_TOTAL");
    assert.equal(finalRow.plannedFormatted, formatCurrencyBRL(300000));
  });

  it("gera rótulos em inglês e nomes de arquivo sanitizados para PT-BR e EN-US", () => {
    const fixedDate = new Date(2026, 4, 15);
    assert.equal(
      buildResourceManagementFilename("Equipe Gênesis", fixedDate, "pt-BR"),
      "gestao-de-recursos-equipe-genesis-2026-05-15.pdf"
    );
    assert.equal(
      buildResourceManagementFilename("Equipe Gênesis", fixedDate, "en-US"),
      "resource-management-equipe-genesis-2026-05-15.pdf"
    );

    const dataEn = buildResourceManagementData({
      resources: [
        makeResource({
          categoryName: "Raw Material",
          acquisitionStrategy: "OWN_FUNDS_RAFFLE",
          ownFundsMethodName: "Raffle",
        }),
      ],
      teamName: "Equipe Gênesis",
      locale: "en-US",
    });

    assert.equal(dataEn.rows[0].resourcePrimary, "Category: Raw Material");
    assert.equal(dataEn.rows[1].strategyLabel, "Own Funds");
    assert.equal(dataEn.rows[1].acquisitionPlan, "Method: Raffle");
  });
});
