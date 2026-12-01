import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CHARTER_FIELD_LIMITS,
  parseStoredBulletList,
  parseStoredEvaluationCriteria,
  parseStoredMemberResponsibilities,
  saveProjectCharterSchema,
} from "../project-charter";

describe("saveProjectCharterSchema", () => {
  it("normaliza e descarta bullets e linhas de critérios completamente vazias", () => {
    const result = saveProjectCharterSchema.safeParse({
      memberResponsibilities: {
        "u-1": "  Gestão geral e cronograma  ",
        "u-2": "   ",
      },
      projectDescription: "  Desenvolvimento do carro STEM Racing  ",
      projectJustification: "  Competição nacional  ",
      keyMilestones: "  Protótipo em Outubro  ",
      evaluationCriteria: [
        {
          id: "row-1",
          acceptanceCriteria: "  Portfolios  ",
          testingAndEvaluation: "  Documentação completa  ",
          deliveryDate: "  Up to three weeks before the competition.  ",
          responsibleDepartment: "  All Departments  ",
          reviewApprovalAndAcceptance: "  Team Manager  ",
        },
        {
          id: "row-empty",
          acceptanceCriteria: "   ",
          testingAndEvaluation: "",
          deliveryDate: " ",
          responsibleDepartment: "",
          reviewApprovalAndAcceptance: "",
        },
      ],
      assumptions: ["  Apoio do laboratório  ", "   ", ""],
      constraints: ["", "  Regulamento técnico vigente  "],
      resources: ["  Fresadora CNC  ", "   "],
    });

    assert.equal(result.success, true);
    if (!result.success) return;

    assert.deepEqual(result.data.memberResponsibilities, {
      "u-1": "Gestão geral e cronograma",
    });
    assert.equal(
      result.data.projectDescription,
      "Desenvolvimento do carro STEM Racing"
    );
    assert.equal(result.data.evaluationCriteria.length, 1);
    assert.equal(result.data.evaluationCriteria[0]?.acceptanceCriteria, "Portfolios");
    assert.deepEqual(result.data.assumptions, ["Apoio do laboratório"]);
    assert.deepEqual(result.data.constraints, ["Regulamento técnico vigente"]);
    assert.deepEqual(result.data.resources, ["Fresadora CNC"]);
  });

  it("permite salvar rascunho parcialmente preenchido com campos vazios", () => {
    const result = saveProjectCharterSchema.safeParse({
      memberResponsibilities: {},
      projectDescription: "Rascunho inicial",
      projectJustification: "",
      keyMilestones: "",
      evaluationCriteria: [],
      assumptions: [],
      constraints: [],
      resources: [],
    });

    assert.equal(result.success, true);
    if (!result.success) return;
    assert.equal(result.data.projectDescription, "Rascunho inicial");
    assert.deepEqual(result.data.evaluationCriteria, []);
  });

  it("rejeita campos acima dos limites de tamanho definidos no data-model", () => {
    const overBullet = "a".repeat(CHARTER_FIELD_LIMITS.BULLET_ITEM + 1);
    const bulletRes = saveProjectCharterSchema.safeParse({
      memberResponsibilities: {},
      projectDescription: "",
      projectJustification: "",
      keyMilestones: "",
      evaluationCriteria: [],
      assumptions: [overBullet],
      constraints: [],
      resources: [],
    });
    assert.equal(bulletRes.success, false);

    const overAcceptance = "x".repeat(
      CHARTER_FIELD_LIMITS.ACCEPTANCE_CRITERIA + 1
    );
    const critRes = saveProjectCharterSchema.safeParse({
      memberResponsibilities: {},
      projectDescription: "",
      projectJustification: "",
      keyMilestones: "",
      evaluationCriteria: [
        {
          id: "c1",
          acceptanceCriteria: overAcceptance,
          testingAndEvaluation: "ok",
          deliveryDate: "ok",
          responsibleDepartment: "ok",
          reviewApprovalAndAcceptance: "ok",
        },
      ],
      assumptions: [],
      constraints: [],
      resources: [],
    });
    assert.equal(critRes.success, false);
  });

  it("hidrata valores JSON armazenados de forma resiliente", () => {
    assert.deepEqual(parseStoredMemberResponsibilities(null), {});
    assert.deepEqual(
      parseStoredMemberResponsibilities({ u1: "  Liderança  ", u2: " ", u3: 123 }),
      { u1: "Liderança" }
    );
    assert.deepEqual(parseStoredBulletList([" Item 1 ", "", 42, "Item 2"]), [
      "Item 1",
      "Item 2",
    ]);
    const criteria = parseStoredEvaluationCriteria([
      { acceptanceCriteria: " Visual Identity ", deliveryDate: " 1 month " },
      { acceptanceCriteria: "   " },
      "invalid",
    ]);
    assert.equal(criteria.length, 1);
    assert.equal(criteria[0]?.id, "criterion-1");
    assert.equal(criteria[0]?.acceptanceCriteria, "Visual Identity");
    assert.equal(criteria[0]?.deliveryDate, "1 month");
  });
});
