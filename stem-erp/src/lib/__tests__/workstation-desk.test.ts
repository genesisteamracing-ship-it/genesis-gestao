import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildDeskEvolutionProgress,
  computeUnlockedDeskLevel,
  createRecurringMilestoneSchema,
  getWorkstationDeskTier,
  isGanttMilestoneCompleted,
  resolveEffectiveDeskLevel,
  WORKSTATION_DESK_TIERS,
} from "@/lib/workstation-desk";

describe("workstation-desk pure rules", () => {
  it("define exatamente 7 níveis com os títulos canônicos esperados", () => {
    assert.equal(WORKSTATION_DESK_TIERS.length, 7);
    assert.deepEqual(
      WORKSTATION_DESK_TIERS.map((tier) => tier.title),
      [
        "Calouro",
        "Colaborador",
        "Titular",
        "Especialista",
        "Referência",
        "Lenda da Temporada",
        "Mestre Gênesis",
      ]
    );
    assert.equal(getWorkstationDeskTier(6).title, "Lenda da Temporada");
    assert.equal(getWorkstationDeskTier(7).title, "Mestre Gênesis");
  });

  it("calcula desbloqueio acumulativo por marcos concluídos do setor (0..6+) e libera tudo para SUPER_ADMIN", () => {
    assert.equal(
      computeUnlockedDeskLevel({
        role: "TEAM_LEAD",
        deliveryGroup: "ENGINEERING_CAD",
        completedMilestonesForSector: 0,
      }),
      1
    );
    assert.equal(
      computeUnlockedDeskLevel({
        role: "TEAM_LEAD",
        deliveryGroup: "ENGINEERING_CAD",
        completedMilestonesForSector: 3,
      }),
      4
    );
    assert.equal(
      computeUnlockedDeskLevel({
        role: "TEAM_LEAD",
        deliveryGroup: "MARKETING_SPONSOR",
        completedMilestonesForSector: 8,
      }),
      7
    );
    // Integrante sem setor permanece no Nível 1
    assert.equal(
      computeUnlockedDeskLevel({
        role: "TEAM_LEAD",
        deliveryGroup: null,
        completedMilestonesForSector: 5,
      }),
      1
    );
    // SuperAdmin sempre tem todos os 7 níveis desbloqueados
    assert.equal(
      computeUnlockedDeskLevel({
        role: "SUPER_ADMIN",
        deliveryGroup: null,
        completedMilestonesForSector: 0,
      }),
      7
    );
  });

  it("resolve nível efetivo respeitando limite desbloqueado e fallback automático", () => {
    assert.equal(resolveEffectiveDeskLevel(4, null), 4);
    assert.equal(resolveEffectiveDeskLevel(4, 2), 2);
    assert.equal(resolveEffectiveDeskLevel(4, 7), 4);
    assert.equal(resolveEffectiveDeskLevel(7, 6), 6);
  });

  it("avalia conclusão de marco do Gantt e monta progresso completo do setor", () => {
    assert.equal(
      isGanttMilestoneCompleted({
        criteriaCount: 2,
        taskCount: 2,
        doneChecksCount: 4,
        totalChecksCount: 4,
      }),
      true
    );
    assert.equal(
      isGanttMilestoneCompleted({
        criteriaCount: 2,
        taskCount: 2,
        doneChecksCount: 3,
        totalChecksCount: 4,
      }),
      false
    );
    assert.equal(
      isGanttMilestoneCompleted({
        criteriaCount: 0,
        taskCount: 1,
        doneChecksCount: 0,
        totalChecksCount: 0,
      }),
      false
    );

    const progress = buildDeskEvolutionProgress({
      role: "TEAM_LEAD",
      deliveryGroup: "ENGINEERING_CAD",
      preferredLevel: null,
      sectorMilestones: [
        {
          recurringMilestoneId: "m1",
          title: "Marco 1",
          deliveryGroup: "ENGINEERING_CAD",
          isCompleted: false,
        },
        {
          recurringMilestoneId: "m2",
          title: "Marco 2 (fora de ordem)",
          deliveryGroup: "ENGINEERING_CAD",
          isCompleted: true,
        },
        {
          recurringMilestoneId: "m3",
          title: "Marco 3",
          deliveryGroup: "ENGINEERING_CAD",
          isCompleted: true,
        },
      ],
    });

    assert.equal(progress.completedMilestonesCount, 2);
    assert.equal(progress.unlockedLevel, 3);
    assert.equal(progress.effectiveLevel, 3);
    assert.equal(progress.currentTitle, "Titular");
    assert.equal(progress.isSuperAdminOverride, false);
  });

  it("valida schema Zod de criação de marco recorrente", () => {
    assert.equal(
      createRecurringMilestoneSchema.safeParse({
        deliveryGroup: "ENGINEERING_CAD",
        title: "Aprovação do Protótipo CAD",
        description: "Entrega oficial do modelo 3D",
        defaultCriteria: ["Revisão técnica aprovada"],
        isActive: true,
      }).success,
      true
    );

    assert.equal(
      createRecurringMilestoneSchema.safeParse({
        deliveryGroup: null,
        phaseName: "Fase 1 - ONBOARDING",
        title: "Conclusão do Onboarding",
        description: "Marco global para todos os setores",
        defaultCriteria: ["Onboarding finalizado"],
        isActive: true,
      }).success,
      true
    );

    assert.equal(
      createRecurringMilestoneSchema.safeParse({
        deliveryGroup: "ENGINEERING_CAD",
        title: "Ab",
        defaultCriteria: [],
      }).success,
      false
    );
  });
});
