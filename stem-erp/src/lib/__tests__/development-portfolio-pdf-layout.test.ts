import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeMemberDevelopmentProgression } from "@/lib/member-development";
import {
  buildDevelopmentPortfolioPdfData,
  buildDevelopmentPortfolioPdfFilename,
} from "@/lib/development-portfolio-pdf-layout";
import type {
  DevelopmentGoalDTO,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";

function makeMember(
  id: string,
  name: string,
  goals: DevelopmentGoalDTO[] = []
): MemberDevelopmentSummaryDTO {
  const progression = computeMemberDevelopmentProgression(goals);
  return {
    memberId: id,
    name,
    email: `${id}@genesis.com`,
    role: "TEAM_LEAD",
    deliveryGroup: "ENGINEERING_CAD",
    jobTitle: "Engenheiro de Design",
    currentLevel: progression.currentLevel,
    currentLevelLabel:
      progression.levels.find((l) => l.level === progression.currentLevel)
        ?.label ?? "Introdução",
    nextLevel: progression.nextLevel,
    nextLevelLabel: progression.nextLevel
      ? (progression.levels.find((l) => l.level === progression.nextLevel)
          ?.label ?? null)
      : null,
    hasCompletedAllLevels: progression.hasCompletedAllLevels,
    currentLevelProgressPercent: progression.currentLevelProgressPercent,
    currentLevelCompletedTasks: progression.currentLevelCompletedTasks,
    currentLevelTotalTasks: progression.currentLevelTotalTasks,
    totalGoals: progression.totalGoals,
    totalTasks: progression.totalTasks,
    completedTasks: progression.completedTasks,
    overallProgressPercent: progression.overallProgressPercent,
    levels: progression.levels,
    goals,
  };
}

function makeGoal(
  id: string,
  memberId: string,
  level: DevelopmentGoalDTO["level"],
  tasksCompleted: boolean[]
): DevelopmentGoalDTO {
  const totalTasks = tasksCompleted.length;
  const completedTasks = tasksCompleted.filter(Boolean).length;
  return {
    id,
    teamId: "team-1",
    memberId,
    level,
    title: `Meta ${level}`,
    description: null,
    dueDate: null,
    sortOrder: 0,
    createdById: "admin-1",
    createdByName: "Admin",
    createdAt: "2026-05-01T10:00:00.000Z",
    updatedAt: "2026-05-01T10:00:00.000Z",
    totalTasks,
    completedTasks,
    progressPercent:
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    isCompleted: totalTasks > 0 && completedTasks === totalTasks,
    tasks: tasksCompleted.map((isCompleted, idx) => ({
      id: `${id}-t${idx}`,
      goalId: id,
      title: `Tarefa ${idx + 1}`,
      description: null,
      isCompleted,
      completedAt: isCompleted ? "2026-05-01T10:00:00.000Z" : null,
      completedById: isCompleted ? "admin-1" : null,
      completedByName: isCompleted ? "Admin" : null,
      sortOrder: idx,
      createdAt: "2026-05-01T10:00:00.000Z",
      updatedAt: "2026-05-01T10:00:00.000Z",
    })),
  };
}

describe("development-portfolio-pdf-layout", () => {
  it("monta matriz de 1 linha por integrante com progresso por nível e respeita nível anterior quando 0% no avançado", () => {
    const memberIntermediateDone = makeMember("m1", "Carlos Silva", [
      makeGoal("g1", "m1", "INTRODUCTION", [true, true]),
      makeGoal("g2", "m1", "BEGINNER", [true, true]),
      makeGoal("g3", "m1", "INTERMEDIATE", [true, true]),
      makeGoal("g4", "m1", "ADVANCED", [false, false]),
    ]);

    const memberAdvancedStarted = makeMember("m2", "Ana Costa", [
      makeGoal("g5", "m2", "INTRODUCTION", [true]),
      makeGoal("g6", "m2", "BEGINNER", [true]),
      makeGoal("g7", "m2", "INTERMEDIATE", [true]),
      makeGoal("g8", "m2", "ADVANCED", [true, false]),
    ]);

    const data = buildDevelopmentPortfolioPdfData({
      members: [memberIntermediateDone, memberAdvancedStarted],
      teamName: "Equipe Gênesis",
    });

    assert.equal(data.totalMembers, 2);
    assert.equal(data.rows.length, 2);

    // Ordenação alfabética: Ana Costa primeiro, Carlos Silva depois
    assert.equal(data.rows[0].memberName, "Ana Costa");
    assert.equal(data.rows[0].currentLevel, "ADVANCED");
    assert.equal(data.rows[0].levels.ADVANCED.label, "50%");

    assert.equal(data.rows[1].memberName, "Carlos Silva");
    assert.equal(data.rows[1].currentLevel, "INTERMEDIATE");
    assert.equal(data.rows[1].levels.INTERMEDIATE.label, "100%");
    assert.equal(data.rows[1].levels.ADVANCED.label, "0%");

    assert.equal(data.levelCounts.INTERMEDIATE, 1);
    assert.equal(data.levelCounts.ADVANCED, 1);
  });

  it("gera nome de arquivo padronizado para tabela do portfólio", () => {
    const date = new Date("2026-12-17T12:00:00.000Z");
    assert.equal(
      buildDevelopmentPortfolioPdfFilename("Equipe Gênesis", date),
      "tabela-portfolio-desenvolvimento-equipe-genesis-2026-12-17.pdf"
    );
  });
});
