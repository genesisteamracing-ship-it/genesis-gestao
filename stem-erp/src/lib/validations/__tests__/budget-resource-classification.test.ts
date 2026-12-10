import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RESOURCE_CLASSIFICATION_LABELS } from "@/lib/constants";
import { translateUiText } from "@/lib/i18n/translations";
import {
  createBudgetResourceSchema,
  resourceClassificationValues,
  updateBudgetResourceSchema,
} from "../financial";

const validBasePayload = {
  deliveryGroup: "MANUFACTURING_CNC",
  categoryId: "cat-1",
  resourceName: "Blocos de Poliuretano Oficial",
  acquisitionStrategy: "OWN_FUNDS_RAFFLE",
  allocatedTo: "Líder de Manufatura",
  plannedMonth: 1,
  utilizationForecast: 100,
  plannedAmountCents: 120000,
} as const;

describe("Classificação de Recursos do Orçamento (ESSENTIAL / OPTIONAL)", () => {
  it("aceita classificação ESSENTIAL explicitamente na criação", () => {
    const parsed = createBudgetResourceSchema.safeParse({
      ...validBasePayload,
      classification: "ESSENTIAL",
    });

    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.classification, "ESSENTIAL");
    }
  });

  it("aceita classificação OPTIONAL explicitamente na criação e na edição", () => {
    const createParsed = createBudgetResourceSchema.safeParse({
      ...validBasePayload,
      classification: "OPTIONAL",
    });
    assert.equal(createParsed.success, true);
    if (createParsed.success) {
      assert.equal(createParsed.data.classification, "OPTIONAL");
    }

    const updateParsed = updateBudgetResourceSchema.safeParse({
      id: "res-1",
      ...validBasePayload,
      classification: "OPTIONAL",
    });
    assert.equal(updateParsed.success, true);
    if (updateParsed.success) {
      assert.equal(updateParsed.data.classification, "OPTIONAL");
    }
  });

  it("aplica ESSENTIAL como padrão quando classificação não é enviada", () => {
    const parsed = createBudgetResourceSchema.safeParse(validBasePayload);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.classification, "ESSENTIAL");
    }
  });

  it("rejeita valores fora do domínio ESSENTIAL / OPTIONAL", () => {
    const parsed = createBudgetResourceSchema.safeParse({
      ...validBasePayload,
      classification: "HIGH_PRIORITY",
    });
    assert.equal(parsed.success, false);
  });

  it("expõe rótulos em PT-BR e traduções em EN-US para todas as classificações", () => {
    assert.deepEqual([...resourceClassificationValues], ["ESSENTIAL", "OPTIONAL"]);
    assert.equal(RESOURCE_CLASSIFICATION_LABELS.ESSENTIAL, "Essencial");
    assert.equal(RESOURCE_CLASSIFICATION_LABELS.OPTIONAL, "Opcional");
    assert.equal(
      translateUiText(RESOURCE_CLASSIFICATION_LABELS.ESSENTIAL, "en-US"),
      "Essential"
    );
    assert.equal(
      translateUiText(RESOURCE_CLASSIFICATION_LABELS.OPTIONAL, "en-US"),
      "Optional"
    );
  });
});
