import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ProjectCharterBundleDTO } from "@/types/project-charter";
import {
  buildProjectCharterPdfData,
  buildProjectCharterPdfFilename,
  filterCharterMembers,
} from "../project-charter-pdf-layout";

function buildFixtureBundle(): ProjectCharterBundleDTO {
  return {
    team: {
      id: "team-1",
      name: "Equipe Gênesis",
      schoolOrOrg: "SENAI",
      seasonLabel: "2025/2026",
      monthLabels: { 1: "Ago/2025", 2: "Set/2025" },
    },
    charter: {
      id: "charter-1",
      teamId: "team-1",
      seasonLabel: "2025/2026",
      memberResponsibilities: {
        "u-lead": "Coordenação geral da equipe e gestão do cronograma",
        "u-super": "Não deve aparecer nunca",
      },
      projectDescription: "Desenvolvimento dos carros A e B para a temporada.",
      projectJustification: "Representar a instituição na etapa nacional.",
      keyMilestones: "Revisão crítica em Novembro; entrega final em Janeiro.",
      evaluationCriteria: [
        {
          id: "c-1",
          acceptanceCriteria: "Technical Compliance of Cars A and B",
          testingAndEvaluation: "Conformidade integral ao regulamento.",
          deliveryDate: "Up to three weeks before the competition.",
          responsibleDepartment: "Engineering",
          reviewApprovalAndAcceptance: "Team Technician and Team Manager.",
        },
        {
          id: "c-empty",
          acceptanceCriteria: "   ",
          testingAndEvaluation: "",
          deliveryDate: "",
          responsibleDepartment: "",
          reviewApprovalAndAcceptance: "",
        },
      ],
      assumptions: ["Laboratório CNC disponível", "   "],
      constraints: ["", "Orçamento teto aprovado"],
      resources: ["Fresadora CNC", "Software CAD"],
      updatedAt: "2026-11-30T15:00:00.000Z",
    },
    members: [
      {
        id: "u-super",
        name: "Admin Global",
        roleLabel: "Superadmin",
        userRole: "SUPER_ADMIN",
      },
      {
        id: "u-lead",
        name: "Ana Clara",
        roleLabel: "Gestora da Equipe",
        userRole: "TEAM_LEAD",
      },
      {
        id: "u-fin",
        name: "Bruno Silva",
        roleLabel: "",
        userRole: "FINANCE_MANAGER",
      },
    ],
    risks: [],
    stakeholders: [],
    budgetResources: [
      {
        id: "b-1",
        code: "ORC-001",
        deliveryGroup: "MANUFACTURING_CNC",
        categoryId: "cat-1",
        categoryName: "Matéria-Prima",
        resourceName: "Blocos de Poliuretano",
        classification: "ESSENTIAL",
        acquisitionStrategy: "DIRECT_PURCHASE",
        allocatedTo: "Manufatura",
        plannedMonth: 1,
        utilizationForecast: 100,
        plannedAmountCents: 125000,
        realizedAmountCents: 0,
        transactionsCount: 0,
        createdAt: "2026-11-30T00:00:00.000Z",
      },
    ],
  };
}

describe("project-charter-pdf-layout", () => {
  it("exclui rigorosamente usuários SUPER_ADMIN em filterCharterMembers e aplica fallback de cargo", () => {
    const bundle = buildFixtureBundle();
    const filtered = filterCharterMembers(bundle.members, "pt-BR");

    assert.equal(filtered.length, 2);
    assert.equal(
      filtered.some((m) => m.userRole === "SUPER_ADMIN"),
      false
    );
    assert.equal(filtered[0]?.name, "Ana Clara");
    assert.equal(filtered[1]?.roleLabel, "Membro da Equipe");

    const filteredEn = filterCharterMembers(bundle.members, "en-US");
    assert.equal(filteredEn[1]?.roleLabel, "Team Member");
  });

  it("monta todas as 13 seções na ordem exata, sem SUPER_ADMIN e sem itens vazios", () => {
    const data = buildProjectCharterPdfData(buildFixtureBundle(), "pt-BR");

    assert.equal(data.sectionTitles.length, 13);
    assert.equal(data.sectionTitles[0], "1. Integrantes e Suas Funções");
    assert.equal(data.sectionTitles[4], "5. Critérios de Avaliação");
    assert.equal(data.sectionTitles[12], "13. Assinaturas e Aprovação");

    assert.equal(data.members.length, 2);
    assert.equal(data.signatures.length, 2);
    assert.equal(
      data.members.some((m) => m.name === "Admin Global"),
      false
    );
    assert.equal(
      data.signatures.some((m) => m.name === "Admin Global"),
      false
    );
    assert.equal(
      data.members[0]?.responsibility,
      "Coordenação geral da equipe e gestão do cronograma"
    );

    assert.equal(data.evaluationCriteria.length, 1);
    assert.deepEqual(data.assumptions, ["Laboratório CNC disponível"]);
    assert.deepEqual(data.constraints, ["Orçamento teto aprovado"]);
    assert.deepEqual(data.resources, ["Fresadora CNC", "Software CAD"]);
    assert.equal(data.budget.totalPlannedCents, 125000);
  });

  it("gera títulos das 13 seções e nome do arquivo em inglês quando locale é en-US", () => {
    const bundle = buildFixtureBundle();
    const dataEn = buildProjectCharterPdfData(bundle, "en-US");

    assert.equal(dataEn.sectionTitles[0], "1. Members and Their Roles");
    assert.equal(dataEn.sectionTitles[1], "2. Project Description");
    assert.equal(dataEn.sectionTitles[4], "5. Evaluation Criteria");
    assert.equal(dataEn.sectionTitles[10], "11. Resources");
    assert.equal(dataEn.sectionTitles[11], "12. Budget");
    assert.equal(dataEn.sectionTitles[12], "13. Signatures and Approval");

    const ptFile = buildProjectCharterPdfFilename(
      "Equipe Gênesis",
      "2025/2026",
      "pt-BR"
    );
    const enFile = buildProjectCharterPdfFilename(
      "Equipe Gênesis",
      "2025/2026",
      "en-US"
    );
    assert.equal(ptFile, "project-charter-equipe-genesis-2025-2026.pdf");
    assert.equal(enFile, "project-charter-equipe-genesis-2025-2026-en.pdf");
  });
});
