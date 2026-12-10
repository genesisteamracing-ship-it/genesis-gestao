import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ACQUISITION_STRATEGY_LABELS } from "@/lib/constants";
import {
  acquisitionStrategyValues,
  createBudgetResourceSchema,
  createOwnFundsMethodSchema,
  isSponsorAcquisitionStrategy,
  normalizeAcquisitionStrategy,
  updateBudgetResourceSchema,
} from "../financial";

const validBasePayload = {
  deliveryGroup: "MANUFACTURING_CNC",
  categoryId: "cat-1",
  resourceName: "Blocos de Poliuretano Oficial",
  classification: "ESSENTIAL",
  allocatedTo: "Líder de Manufatura",
  plannedMonth: 1,
  utilizationForecast: 100,
  plannedAmountCents: 120000,
} as const;

describe("Estratégia de Aquisição: Recursos Próprios (Métodos) e Patrocínio/Permuta (Stakeholders)", () => {
  it("expõe apenas as 3 estratégias consolidadas sem Compra Direta", () => {
    assert.deepEqual(
      [...acquisitionStrategyValues],
      ["OWN_FUNDS_RAFFLE", "FINANCIAL_SPONSOR", "BARTER_PARTNERSHIP"]
    );
    assert.equal(
      ACQUISITION_STRATEGY_LABELS.OWN_FUNDS_RAFFLE,
      "Recursos Próprios"
    );
    assert.equal(
      ACQUISITION_STRATEGY_LABELS.DIRECT_PURCHASE,
      "Recursos Próprios"
    );
  });

  it("normaliza estratégia legada DIRECT_PURCHASE para OWN_FUNDS_RAFFLE", () => {
    assert.equal(
      normalizeAcquisitionStrategy("DIRECT_PURCHASE"),
      "OWN_FUNDS_RAFFLE"
    );
    assert.equal(
      normalizeAcquisitionStrategy("OWN_FUNDS_RAFFLE"),
      "OWN_FUNDS_RAFFLE"
    );
    assert.equal(
      normalizeAcquisitionStrategy("FINANCIAL_SPONSOR"),
      "FINANCIAL_SPONSOR"
    );
    assert.equal(
      normalizeAcquisitionStrategy("BARTER_PARTNERSHIP"),
      "BARTER_PARTNERSHIP"
    );
  });

  it("identifica corretamente estratégias vinculadas a stakeholder patrocinador", () => {
    assert.equal(isSponsorAcquisitionStrategy("FINANCIAL_SPONSOR"), true);
    assert.equal(isSponsorAcquisitionStrategy("BARTER_PARTNERSHIP"), true);
    assert.equal(isSponsorAcquisitionStrategy("OWN_FUNDS_RAFFLE"), false);
  });

  it("rejeita DIRECT_PURCHASE em novos cadastros de planejamento", () => {
    const parsed = createBudgetResourceSchema.safeParse({
      ...validBasePayload,
      acquisitionStrategy: "DIRECT_PURCHASE",
    });
    assert.equal(parsed.success, false);
  });

  it("aceita Recursos Próprios com método cadastrado (ownFundsMethodId)", () => {
    const parsed = createBudgetResourceSchema.safeParse({
      ...validBasePayload,
      acquisitionStrategy: "OWN_FUNDS_RAFFLE",
      ownFundsMethodId: "method-rifa-1",
      stakeholderId: null,
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.ownFundsMethodId, "method-rifa-1");
      assert.equal(parsed.data.stakeholderId, null);
    }
  });

  it("aceita Patrocínio Financeiro e Permuta com stakeholderId na criação e edição", () => {
    const sponsorParsed = createBudgetResourceSchema.safeParse({
      ...validBasePayload,
      acquisitionStrategy: "FINANCIAL_SPONSOR",
      stakeholderId: "stk-1",
      ownFundsMethodId: null,
    });
    assert.equal(sponsorParsed.success, true);
    if (sponsorParsed.success) {
      assert.equal(sponsorParsed.data.stakeholderId, "stk-1");
    }

    const barterParsed = updateBudgetResourceSchema.safeParse({
      id: "res-1",
      ...validBasePayload,
      acquisitionStrategy: "BARTER_PARTNERSHIP",
      stakeholderId: "stk-2",
      ownFundsMethodId: null,
    });
    assert.equal(barterParsed.success, true);
    if (barterParsed.success) {
      assert.equal(barterParsed.data.stakeholderId, "stk-2");
    }
  });

  it("valida criação de novo método de Recursos Próprios", () => {
    assert.equal(createOwnFundsMethodSchema.safeParse({ name: "Rifa" }).success, true);
    assert.equal(
      createOwnFundsMethodSchema.safeParse({ name: "  Vendas de Doces  " }).success,
      true
    );
    assert.equal(createOwnFundsMethodSchema.safeParse({ name: "A" }).success, false);
    assert.equal(createOwnFundsMethodSchema.safeParse({ name: "   " }).success, false);
  });
});
