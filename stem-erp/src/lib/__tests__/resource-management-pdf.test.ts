import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ACQUISITION_STRATEGY_LABELS } from "@/lib/constants";
import type { BudgetResourceDTO } from "@/types/financial";
import { formatCurrencyBRL } from "../financial-statement-pdf-layout";
import {
  buildResourceManagementData,
  buildResourceManagementFilename,
  resolvePartnerOrMethodText,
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
    resourceName: "Máscara",
    classification: "ESSENTIAL",
    acquisitionStrategy: "BARTER_PARTNERSHIP",
    ownFundsMethodId: null,
    ownFundsMethodName: null,
    stakeholderId: "stk-1",
    stakeholderName: "João Lima",
    stakeholderOrganization: "SESI",
    allocatedTo: "Carlos Eduardo",
    plannedMonth: 1,
    utilizationForecast: 100,
    plannedAmountCents: 24000,
    realizedAmountCents: 0,
    transactionsCount: 0,
    createdAt: "2026-05-01T12:00:00.000Z",
    ...overrides,
  };
}

describe("Gestão de Recursos PDF (buildResourceManagementData)", () => {
  it("usa o rótulo simplificado 'Permuta' para BARTER_PARTNERSHIP", () => {
    assert.equal(ACQUISITION_STRATEGY_LABELS.BARTER_PARTNERSHIP, "Permuta");
  });

  it("retorna estrutura vazia quando não há recursos planejados", () => {
    const data = buildResourceManagementData({
      resources: [],
      teamName: "Equipe Gênesis",
    });

    assert.equal(data.resourceCount, 0);
    assert.equal(data.totalPlannedCents, 0);
    assert.deepEqual(data.rows, []);
  });

  it("resolve corretamente a coluna Parceiro ou Método sem prefixos redundantes", () => {
    assert.equal(
      resolvePartnerOrMethodText(
        makeResource({
          acquisitionStrategy: "BARTER_PARTNERSHIP",
          stakeholderOrganization: "SESI",
          stakeholderName: "João Lima",
        })
      ),
      "SESI"
    );

    assert.equal(
      resolvePartnerOrMethodText(
        makeResource({
          acquisitionStrategy: "FINANCIAL_SPONSOR",
          stakeholderOrganization: null,
          stakeholderName: "Usinagem Alpha",
        })
      ),
      "Usinagem Alpha"
    );

    assert.equal(
      resolvePartnerOrMethodText(
        makeResource({
          acquisitionStrategy: "OWN_FUNDS_RAFFLE",
          ownFundsMethodName: "Rifa",
          stakeholderOrganization: null,
          stakeholderName: null,
        })
      ),
      "Rifa"
    );

    assert.equal(
      resolvePartnerOrMethodText(
        makeResource({
          acquisitionStrategy: "DIRECT_PURCHASE",
          ownFundsMethodName: null,
          stakeholderOrganization: null,
          stakeholderName: null,
        })
      ),
      "—"
    );
  });

  it("gera linhas enxutas com Nome, Estratégia, Parceiro ou Método e Valor + Total", () => {
    const resources: BudgetResourceDTO[] = [
      makeResource({
        id: "r1",
        resourceName: "Máscara",
        acquisitionStrategy: "BARTER_PARTNERSHIP",
        stakeholderOrganization: "SESI",
        plannedAmountCents: 24000,
      }),
      makeResource({
        id: "r2",
        resourceName: "Blocos de Poliuretano",
        acquisitionStrategy: "OWN_FUNDS_RAFFLE",
        ownFundsMethodName: "Vendas",
        stakeholderOrganization: null,
        stakeholderName: null,
        plannedAmountCents: 120000,
      }),
      makeResource({
        id: "r3",
        resourceName: "Uniformes",
        acquisitionStrategy: "FINANCIAL_SPONSOR",
        stakeholderOrganization: "SENAI",
        plannedAmountCents: 100000,
      }),
    ];

    const data = buildResourceManagementData({
      resources,
      teamName: "Equipe Gênesis",
      seasonLabel: "Temporada 2026/2027",
    });

    assert.equal(data.resourceCount, 3);
    assert.equal(data.totalPlannedCents, 244000);
    // 3 recursos + 1 linha TOTAL
    assert.equal(data.rows.length, 4);

    assert.equal(data.rows[0].kind, "RESOURCE");
    assert.equal(data.rows[0].name, "Blocos de Poliuretano");
    assert.equal(data.rows[0].strategyLabel, "Recursos Próprios");
    assert.equal(data.rows[0].partnerOrMethod, "Vendas");
    assert.equal(data.rows[0].amountFormatted, formatCurrencyBRL(120000));

    assert.equal(data.rows[1].name, "Máscara");
    assert.equal(data.rows[1].strategyLabel, "Permuta");
    assert.equal(data.rows[1].partnerOrMethod, "SESI");
    assert.equal(data.rows[1].amountFormatted, formatCurrencyBRL(24000));

    assert.equal(data.rows[2].name, "Uniformes");
    assert.equal(data.rows[2].strategyLabel, "Patrocínio Financeiro");
    assert.equal(data.rows[2].partnerOrMethod, "SENAI");
    assert.equal(data.rows[2].amountFormatted, formatCurrencyBRL(100000));

    assert.equal(data.rows[3].kind, "FINAL_TOTAL");
    assert.equal(data.rows[3].name, "TOTAL");
    assert.equal(data.rows[3].amountFormatted, formatCurrencyBRL(244000));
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
          resourceName: "Mask",
          acquisitionStrategy: "BARTER_PARTNERSHIP",
          stakeholderOrganization: "SESI",
          plannedAmountCents: 24000,
        }),
      ],
      teamName: "Equipe Gênesis",
      locale: "en-US",
    });

    assert.equal(dataEn.rows[0].strategyLabel, "Barter");
    assert.equal(dataEn.rows[0].partnerOrMethod, "SESI");
  });
});
