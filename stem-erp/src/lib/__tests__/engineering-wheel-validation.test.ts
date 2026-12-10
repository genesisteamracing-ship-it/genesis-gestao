import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createEngineeringWheelSchema } from "../validations/engineering-wheel";

const VALID_INPUT = {
  name: "Roda V1 - Delrin",
  weightGrams: 18.4,
  diameterMm: 32.5,
  momentOfInertiaGmm2: 2450.5,
  notes: "Rolamento cerâmico lubrificado",
  imageUrl:
    "https://demo.supabase.co/storage/v1/object/public/engineering-assets/t1/wheels/w1.webp",
  imagePath: "t1/wheels/w1.webp",
  readings: [
    { timeSeconds: 0, rpm: 12000 },
    { timeSeconds: 2.5, rpm: 9500 },
  ],
};

describe("engineering-wheel validation schema", () => {
  it("aceita payload completo e válido", () => {
    const parsed = createEngineeringWheelSchema.safeParse(VALID_INPUT);
    assert.equal(parsed.success, true);
  });

  it("rejeita cadastro sem foto obrigatória", () => {
    const parsed = createEngineeringWheelSchema.safeParse({
      ...VALID_INPUT,
      imageUrl: "",
      imagePath: "",
    });
    assert.equal(parsed.success, false);
  });

  it("rejeita peso ou diâmetro menores ou iguais a zero", () => {
    const zeroWeight = createEngineeringWheelSchema.safeParse({
      ...VALID_INPUT,
      weightGrams: 0,
    });
    const negDiameter = createEngineeringWheelSchema.safeParse({
      ...VALID_INPUT,
      diameterMm: -10,
    });
    assert.equal(zeroWeight.success, false);
    assert.equal(negDiameter.success, false);
  });

  it("rejeita menos de 2 leituras ou tempos duplicados", () => {
    const onePoint = createEngineeringWheelSchema.safeParse({
      ...VALID_INPUT,
      readings: [{ timeSeconds: 0, rpm: 10000 }],
    });
    const duplicateTime = createEngineeringWheelSchema.safeParse({
      ...VALID_INPUT,
      readings: [
        { timeSeconds: 1, rpm: 10000 },
        { timeSeconds: 1, rpm: 9500 },
      ],
    });
    assert.equal(onePoint.success, false);
    assert.equal(duplicateTime.success, false);
  });

  it("aceita momento de inércia nulo/omitido e rejeita valores menores ou iguais a zero", () => {
    const withNull = createEngineeringWheelSchema.safeParse({
      ...VALID_INPUT,
      momentOfInertiaGmm2: null,
    });
    const withoutField = createEngineeringWheelSchema.safeParse({
      ...VALID_INPUT,
      momentOfInertiaGmm2: undefined,
    });
    const zeroInertia = createEngineeringWheelSchema.safeParse({
      ...VALID_INPUT,
      momentOfInertiaGmm2: 0,
    });
    const negativeInertia = createEngineeringWheelSchema.safeParse({
      ...VALID_INPUT,
      momentOfInertiaGmm2: -150,
    });

    assert.equal(withNull.success, true);
    assert.equal(withoutField.success, true);
    if (withoutField.success) {
      assert.equal(withoutField.data.momentOfInertiaGmm2, null);
    }
    assert.equal(zeroInertia.success, false);
    assert.equal(negativeInertia.success, false);
  });
});
