import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeMemberDevelopmentProgression } from "@/lib/member-development";
import {
  buildDevelopmentPdfData,
  buildDevelopmentPdfFilename,
} from "@/lib/development-pdf-layout";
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
    jobTitle: "Engenheiro CAD",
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

describe("development-pdf-layout", () => {
  it("gera linhas ordenadas por nível e inclui integrantes sem metas", () => {
    const memberWithGoals = makeMember("m1", "Ana Costa", [
      {
        id: "g2",
        teamId: "team-1",
        memberId: "m1",
        level: "INTERMEDIATE",
        title: "Simulação CFD",
        description: null,
        dueDate: "2026-08-15",
        sortOrder: 1,
        createdById: "admin-1",
        createdByName: "Admin",
        createdAt: "2026-05-01T10:00:00.000Z",
        updatedAt: "2026-05-01T10:00:00.000Z",
        totalTasks: 1,
        completedTasks: 0,
        progressPercent: 0,
        isCompleted: false,
        tasks: [
          {
            id: "t2",
            goalId: "g2",
            title: "Rodar túnel de vento",
            description: null,
            isCompleted: false,
            completedAt: null,
            completedById: null,
            completedByName: null,
            sortOrder: 0,
            createdAt: "2026-05-01T10:00:00.000Z",
            updatedAt: "2026-05-01T10:00:00.000Z",
          },
        ],
      },
      {
        id: "g1",
        teamId: "team-1",
        memberId: "m1",
        level: "INTRODUCTION",
        title: "Fundamentos CAD",
        description: null,
        dueDate: null,
        sortOrder: 0,
        createdById: "admin-1",
        createdByName: "Admin",
        createdAt: "2026-05-01T10:00:00.000Z",
        updatedAt: "2026-05-02T10:00:00.000Z",
        totalTasks: 2,
        completedTasks: 2,
        progressPercent: 100,
        isCompleted: true,
        tasks: [
          {
            id: "t1a",
            goalId: "g1",
            title: "Esboço 2D",
            description: null,
            isCompleted: true,
            completedAt: "2026-05-01T10:00:00.000Z",
            completedById: "admin-1",
            completedByName: "Admin",
            sortOrder: 0,
            createdAt: "2026-05-01T10:00:00.000Z",
            updatedAt: "2026-05-01T10:00:00.000Z",
          },
          {
            id: "t1b",
            goalId: "g1",
            title: "Extrusão 3D",
            description: null,
            isCompleted: true,
            completedAt: "2026-05-02T10:00:00.000Z",
            completedById: "admin-1",
            completedByName: "Admin",
            sortOrder: 1,
            createdAt: "2026-05-01T10:00:00.000Z",
            updatedAt: "2026-05-02T10:00:00.000Z",
          },
        ],
      },
    ]);

    const memberWithoutGoals = makeMember("m2", "Bruno Lima", []);

    const pdfData = buildDevelopmentPdfData({
      members: [memberWithGoals, memberWithoutGoals],
      teamName: "Equipe Gênesis",
    });

    assert.equal(pdfData.totalMembers, 2);
    assert.equal(pdfData.totalGoals, 2);
    assert.equal(pdfData.totalTasks, 3);
    assert.equal(pdfData.completedTasks, 2);
    assert.equal(pdfData.rows.length, 3);

    // Ordenação por nível: INTRODUCTION antes de INTERMEDIATE
    assert.equal(pdfData.rows[0].goalTitle, "Fundamentos CAD");
    assert.deepEqual(pdfData.rows[0].tasksLines, [
      "[x] Esboço 2D",
      "[x] Extrusão 3D",
    ]);
    assert.equal(pdfData.rows[1].goalTitle, "Simulação CFD");
    assert.equal(pdfData.rows[1].goalDueDateLabel, "15/08/2026");

    // Integrante sem metas aparece com linha informativa
    assert.equal(pdfData.rows[2].memberName, "Bruno Lima");
    assert.equal(pdfData.rows[2].hasGoals, false);
    assert.equal(pdfData.rows[2].goalTitle, "Sem metas cadastradas");
  });

  it("gera nome de arquivo normalizado para equipe ou integrante específico", () => {
    const date = new Date("2026-12-15T12:00:00.000Z");
    assert.equal(
      buildDevelopmentPdfFilename("Equipe Gênesis", date),
      "metas-desenvolvimento-equipe-genesis-2026-12-15.pdf"
    );
    assert.equal(
      buildDevelopmentPdfFilename("Equipe Gênesis", date, "João Silva"),
      "metas-desenvolvimento-joao-silva-2026-12-15.pdf"
    );
  });
});
