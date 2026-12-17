import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canManageMemberDevelopment,
  computeGoalProgress,
  computeMemberDevelopmentProgression,
  getDevelopmentLevelLabel,
} from "../member-development";
import {
  createDevelopmentGoalSchema,
  createDevelopmentTaskSchema,
  toggleDevelopmentTaskSchema,
} from "../validations/member-development";

describe("member-development progression engine", () => {
  it("mantém o membro em INTRODUCTION quando não há metas ou tarefas cadastradas", () => {
    const result = computeMemberDevelopmentProgression([]);
    assert.equal(result.currentLevel, "INTRODUCTION");
    assert.equal(result.nextLevel, "BEGINNER");
    assert.equal(result.hasCompletedAllLevels, false);
    assert.equal(result.currentLevelProgressPercent, 0);
  });

  it("não promove de nível quando a meta existe mas não possui tarefas", () => {
    const result = computeMemberDevelopmentProgression([
      { level: "INTRODUCTION", tasks: [] },
    ]);
    assert.equal(result.currentLevel, "INTRODUCTION");
    assert.equal(result.levels[0].isLevelCompleted, false);
  });

  it("promove automaticamente de Introdução para Inicial ao concluir 100% das tarefas de múltiplas metas", () => {
    const result = computeMemberDevelopmentProgression([
      {
        level: "INTRODUCTION",
        tasks: [{ isCompleted: true }, { isCompleted: true }],
      },
      {
        level: "INTRODUCTION",
        tasks: [{ isCompleted: true }],
      },
      {
        level: "BEGINNER",
        tasks: [{ isCompleted: true }, { isCompleted: false }],
      },
    ]);

    assert.equal(result.currentLevel, "BEGINNER");
    assert.equal(result.nextLevel, "INTERMEDIATE");
    assert.equal(result.levels[0].isLevelCompleted, true);
    assert.equal(result.currentLevelProgressPercent, 50);
    assert.equal(result.currentLevelCompletedTasks, 1);
    assert.equal(result.currentLevelTotalTasks, 2);
  });

  it("bloqueia avanço para Intermediário se faltar 1 tarefa em qualquer meta do nível Inicial", () => {
    const result = computeMemberDevelopmentProgression([
      { level: "INTRODUCTION", tasks: [{ isCompleted: true }] },
      { level: "BEGINNER", tasks: [{ isCompleted: true }] },
      { level: "BEGINNER", tasks: [{ isCompleted: false }] },
      { level: "INTERMEDIATE", tasks: [{ isCompleted: true }] },
    ]);

    assert.equal(result.currentLevel, "BEGINNER");
    assert.equal(result.levels[1].progressPercent, 50);
  });

  it("mantém o nível anterior (100%) quando o próximo nível tem 0% de tarefas concluídas e avança ao concluir ao menos 1 tarefa", () => {
    const zeroAdvanced = computeMemberDevelopmentProgression([
      { level: "INTRODUCTION", tasks: [{ isCompleted: true }] },
      { level: "BEGINNER", tasks: [{ isCompleted: true }] },
      { level: "INTERMEDIATE", tasks: [{ isCompleted: true }] },
      {
        level: "ADVANCED",
        tasks: [{ isCompleted: false }, { isCompleted: false }],
      },
    ]);

    assert.equal(zeroAdvanced.currentLevel, "INTERMEDIATE");
    assert.equal(zeroAdvanced.currentLevelProgressPercent, 100);
    assert.equal(zeroAdvanced.nextLevel, "ADVANCED");
    assert.equal(zeroAdvanced.levels[3].isUnlocked, true);

    const startedAdvanced = computeMemberDevelopmentProgression([
      { level: "INTRODUCTION", tasks: [{ isCompleted: true }] },
      { level: "BEGINNER", tasks: [{ isCompleted: true }] },
      { level: "INTERMEDIATE", tasks: [{ isCompleted: true }] },
      {
        level: "ADVANCED",
        tasks: [{ isCompleted: true }, { isCompleted: false }],
      },
    ]);

    assert.equal(startedAdvanced.currentLevel, "ADVANCED");
    assert.equal(startedAdvanced.currentLevelProgressPercent, 50);
  });

  it("atinge ADVANCED com hasCompletedAllLevels=true quando todos os 4 níveis estão 100% concluídos", () => {
    const result = computeMemberDevelopmentProgression([
      { level: "INTRODUCTION", tasks: [{ isCompleted: true }] },
      { level: "BEGINNER", tasks: [{ isCompleted: true }] },
      { level: "INTERMEDIATE", tasks: [{ isCompleted: true }] },
      { level: "ADVANCED", tasks: [{ isCompleted: true }, { isCompleted: true }] },
    ]);

    assert.equal(result.currentLevel, "ADVANCED");
    assert.equal(result.nextLevel, null);
    assert.equal(result.hasCompletedAllLevels, true);
    assert.equal(result.overallProgressPercent, 100);
  });

  it("retorna labels corretos em português para os 4 níveis", () => {
    assert.equal(getDevelopmentLevelLabel("INTRODUCTION"), "Introdução");
    assert.equal(getDevelopmentLevelLabel("BEGINNER"), "Inicial");
    assert.equal(getDevelopmentLevelLabel("INTERMEDIATE"), "Intermediário");
    assert.equal(getDevelopmentLevelLabel("ADVANCED"), "Avançado");
  });

  it("calcula progresso individual de meta corretamente", () => {
    const progress = computeGoalProgress([
      { isCompleted: true },
      { isCompleted: false },
      { isCompleted: true },
    ]);
    assert.equal(progress.totalTasks, 3);
    assert.equal(progress.completedTasks, 2);
    assert.equal(progress.progressPercent, 67);
    assert.equal(progress.isCompleted, false);
  });

  it("restringe gestão de metas e tarefas a SUPER_ADMIN, TEAM_COACH e TEAM_LEAD", () => {
    assert.equal(canManageMemberDevelopment("SUPER_ADMIN"), true);
    assert.equal(canManageMemberDevelopment("TEAM_COACH"), true);
    assert.equal(canManageMemberDevelopment("TEAM_LEAD"), true);
    assert.equal(canManageMemberDevelopment("FINANCE_MANAGER"), false);
    assert.equal(canManageMemberDevelopment("AUDITOR"), false);
  });
});

describe("member-development Zod schemas", () => {
  it("valida criação de meta com tarefas iniciais", () => {
    const parsed = createDevelopmentGoalSchema.safeParse({
      memberId: "user-1",
      level: "INTRODUCTION",
      title: "Fundamentos de CAD",
      description: "Primeiros passos no Fusion 360",
      dueDate: "2026-06-30",
      initialTasks: [{ title: "Criar esboço 2D" }],
    });
    assert.equal(parsed.success, true);
  });

  it("rejeita meta com título curto demais ou data inválida", () => {
    const parsed = createDevelopmentGoalSchema.safeParse({
      memberId: "user-1",
      level: "BEGINNER",
      title: "AB",
      dueDate: "30/06/2026",
    });
    assert.equal(parsed.success, false);
  });

  it("valida criação e alternância de tarefa", () => {
    assert.equal(
      createDevelopmentTaskSchema.safeParse({
        goalId: "goal-1",
        title: "Simular asa dianteira no CFD",
      }).success,
      true
    );
    assert.equal(
      toggleDevelopmentTaskSchema.safeParse({
        taskId: "task-1",
        isCompleted: true,
      }).success,
      true
    );
  });
});
