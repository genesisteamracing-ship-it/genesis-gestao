import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeMemberDevelopmentProgression } from "../member-development";
import {
  buildMemberDevelopmentPdfData,
  buildMemberDevelopmentPdfFilename,
  buildTeamDevelopmentPdfData,
  buildTeamDevelopmentPdfFilename,
  DEVELOPMENT_LEVEL_PDF_STYLES,
  formatDevelopmentDueDate,
  getDevelopmentLevelPdfLabel,
} from "../member-development-pdf-layout";
import type {
  DevelopmentGoalDTO,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";

function makeGoal(
  overrides: Partial<DevelopmentGoalDTO> & {
    id: string;
    memberId: string;
    level: DevelopmentGoalDTO["level"];
    title: string;
  },
): DevelopmentGoalDTO {
  const tasks = overrides.tasks ?? [];
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.isCompleted).length;
  const progressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    teamId: "team-1",
    description: null,
    dueDate: null,
    sortOrder: 0,
    createdById: "coach-1",
    createdByName: "Técnico",
    totalTasks,
    completedTasks,
    progressPercent,
    isCompleted: totalTasks > 0 && completedTasks === totalTasks,
    createdAt: "2026-04-01T12:00:00.000Z",
    updatedAt: "2026-04-01T12:00:00.000Z",
    ...overrides,
    tasks,
  };
}

function makeMember(
  id: string,
  name: string,
  goals: DevelopmentGoalDTO[] = [],
  deliveryGroup: MemberDevelopmentSummaryDTO["deliveryGroup"] = "ENGINEERING_CAD",
): MemberDevelopmentSummaryDTO {
  const progression = computeMemberDevelopmentProgression(goals);
  return {
    memberId: id,
    name,
    email: `${id}@genesis.com`,
    role: "TEAM_LEAD",
    deliveryGroup,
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

describe("Member Development PDF Layout", () => {
  it("monta dados individuais com os 4 níveis, metas e tarefas ordenadas em pt-BR", () => {
    const goalIntro = makeGoal({
      id: "g-1",
      memberId: "m-1",
      level: "INTRODUCTION",
      title: "Onboarding Técnico",
      description: "Conhecer o regulamento oficial",
      dueDate: "2026-08-15",
      sortOrder: 0,
      tasks: [
        {
          id: "t-2",
          goalId: "g-1",
          title: "Configurar CAD",
          description: null,
          isCompleted: true,
          completedAt: "2026-04-10T10:00:00.000Z",
          completedById: "coach-1",
          completedByName: "Técnico",
          sortOrder: 1,
          createdAt: "2026-04-01T12:00:00.000Z",
          updatedAt: "2026-04-10T10:00:00.000Z",
        },
        {
          id: "t-1",
          goalId: "g-1",
          title: "Ler regulamento",
          description: "Capítulos 1 a 4",
          isCompleted: true,
          completedAt: "2026-04-05T10:00:00.000Z",
          completedById: "coach-1",
          completedByName: "Técnico",
          sortOrder: 0,
          createdAt: "2026-04-01T12:00:00.000Z",
          updatedAt: "2026-04-05T10:00:00.000Z",
        },
      ],
    });

    const goalBeginner = makeGoal({
      id: "g-2",
      memberId: "m-1",
      level: "BEGINNER",
      title: "Modelagem Básica",
      dueDate: "2026-09-01",
      sortOrder: 0,
      tasks: [
        {
          id: "t-3",
          goalId: "g-2",
          title: "Criar chassi inicial",
          description: null,
          isCompleted: false,
          completedAt: null,
          completedById: null,
          completedByName: null,
          sortOrder: 0,
          createdAt: "2026-04-02T12:00:00.000Z",
          updatedAt: "2026-04-02T12:00:00.000Z",
        },
      ],
    });

    const member = makeMember("m-1", "Lucas Silva", [goalIntro, goalBeginner]);
    const pdfData = buildMemberDevelopmentPdfData({
      member,
      teamName: "Equipe Gênesis",
      locale: "pt-BR",
    });

    assert.equal(pdfData.teamDisplayName, "Equipe Gênesis");
    assert.equal(pdfData.memberName, "Lucas Silva");
    assert.equal(pdfData.currentLevel, "INTRODUCTION");
    assert.equal(pdfData.currentLevelBadgeLabel, "Introdução");
    assert.equal(pdfData.totalGoals, 2);
    assert.equal(pdfData.completedTasks, 2);
    assert.equal(pdfData.totalTasks, 3);
    assert.equal(pdfData.levels.length, 4);

    const introLevel = pdfData.levels[0];
    assert.equal(introLevel.label, "Introdução");
    assert.equal(introLevel.goals.length, 1);
    assert.equal(introLevel.goals[0].dueDateLabel, "15/08/2026");
    assert.deepEqual(
      introLevel.goals[0].tasks.map((t) => t.title),
      ["Ler regulamento", "Configurar CAD"],
    );
  });

  it("monta dados gerais da equipe com KPIs, distribuição por nível e metas consolidadas", () => {
    const m1 = makeMember(
      "m-1",
      "Ana Costa",
      [
        makeGoal({
          id: "g-1",
          memberId: "m-1",
          level: "INTRODUCTION",
          title: "Fundamentos",
          dueDate: "2026-07-20",
          tasks: [
            {
              id: "t-1",
              goalId: "g-1",
              title: "Tarefa 1",
              description: null,
              isCompleted: false,
              completedAt: null,
              completedById: null,
              completedByName: null,
              sortOrder: 0,
              createdAt: "2026-04-01T12:00:00.000Z",
              updatedAt: "2026-04-01T12:00:00.000Z",
            },
          ],
        }),
      ],
      "MARKETING_SPONSOR",
    );

    const m2 = makeMember("m-2", "Bruno Lima", [], null);

    const teamData = buildTeamDevelopmentPdfData({
      members: [m1, m2],
      teamName: "Equipe Gênesis",
      locale: "pt-BR",
    });

    assert.equal(teamData.totalMembers, 2);
    assert.equal(teamData.totalGoals, 1);
    assert.equal(teamData.totalTasks, 1);
    assert.equal(teamData.completedTasks, 0);
    assert.equal(teamData.scopeLabel, "Todos os participantes");
    assert.equal(teamData.memberRows.length, 2);
    assert.equal(teamData.memberRows[1].sectorLabel, "Sem setor");
    assert.equal(teamData.goalRows.length, 1);
    assert.equal(teamData.goalRows[0].dueDateLabel, "20/07/2026");
    assert.equal(teamData.levelCounts[0].count, 2);
  });

  it("localiza rótulos, datas e nomes de arquivo em pt-BR e en-US", () => {
    const refDate = new Date(2026, 4, 9); // 2026-05-09

    assert.equal(getDevelopmentLevelPdfLabel("INTERMEDIATE", "pt-BR"), "Intermediário");
    assert.equal(getDevelopmentLevelPdfLabel("INTERMEDIATE", "en-US"), "Intermediate");

    assert.equal(formatDevelopmentDueDate("2026-08-15", "pt-BR"), "15/08/2026");
    assert.equal(formatDevelopmentDueDate("2026-08-15", "en-US"), "08/15/2026");
    assert.equal(formatDevelopmentDueDate(null, "pt-BR"), null);

    assert.equal(
      buildTeamDevelopmentPdfFilename("Equipe Gênesis", refDate, "pt-BR"),
      "desenvolvimento-participantes-equipe-genesis-2026-05-09.pdf",
    );
    assert.equal(
      buildTeamDevelopmentPdfFilename("Equipe Gênesis", refDate, "en-US"),
      "team-development-report-equipe-genesis-2026-05-09.pdf",
    );
    assert.equal(
      buildMemberDevelopmentPdfFilename("João Pedro", "Equipe Gênesis", refDate, "pt-BR"),
      "desenvolvimento-participante-joao-pedro-equipe-genesis-2026-05-09.pdf",
    );
    assert.equal(
      buildMemberDevelopmentPdfFilename("João Pedro", "Equipe Gênesis", refDate, "en-US"),
      "member-development-report-joao-pedro-equipe-genesis-2026-05-09.pdf",
    );

    assert.ok(DEVELOPMENT_LEVEL_PDF_STYLES.ADVANCED.border.length === 3);
  });
});
