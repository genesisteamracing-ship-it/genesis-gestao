"use server";

import { revalidatePath } from "next/cache";
import { Prisma, UserRole } from "@prisma/client";
import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import { hasModuleAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { buildSeasonMonths, parseSeasonDate } from "@/lib/season";
import {
  parseStoredBulletList,
  parseStoredEvaluationCriteria,
  parseStoredMemberResponsibilities,
  saveProjectCharterSchema,
} from "@/lib/validations/project-charter";
import { requireAuthUser } from "@/services/auth-service";
import { getStakeholders } from "@/services/communication-service";
import {
  getDashboardMetricsService,
  resolveActiveTeam,
} from "@/services/financial-service";
import type {
  ProjectCharterBundleDTO,
  ProjectCharterDataDTO,
  ProjectCharterMemberDTO,
  SaveProjectCharterInput,
} from "@/types/project-charter";
import type { RiskItemDTO } from "@/types/risks";

export type ProjectCharterActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

function resolveSeasonKey(season: string | null | undefined): string {
  const clean = season?.trim();
  return clean && clean.length > 0 ? clean : "DEFAULT";
}

function resolveMemberRoleLabel(
  jobTitle: string | null,
  deliveryGroup: keyof typeof DELIVERY_GROUP_LABELS | null
): string {
  const cleanTitle = jobTitle?.trim();
  if (cleanTitle) return cleanTitle;
  if (deliveryGroup && DELIVERY_GROUP_LABELS[deliveryGroup]) {
    return DELIVERY_GROUP_LABELS[deliveryGroup];
  }
  return "Membro da Equipe";
}

function mapCharterRowToDTO(
  row: {
    id: string;
    teamId: string;
    seasonLabel: string;
    memberResponsibilities: Prisma.JsonValue;
    projectDescription: string;
    projectJustification: string;
    keyMilestones: string;
    evaluationCriteria: Prisma.JsonValue;
    assumptions: Prisma.JsonValue;
    constraints: Prisma.JsonValue;
    resources: Prisma.JsonValue;
    updatedAt: Date;
  } | null,
  teamId: string,
  seasonLabel: string
): ProjectCharterDataDTO {
  if (!row) {
    return {
      id: null,
      teamId,
      seasonLabel,
      memberResponsibilities: {},
      projectDescription: "",
      projectJustification: "",
      keyMilestones: "",
      evaluationCriteria: [],
      assumptions: [],
      constraints: [],
      resources: [],
      updatedAt: null,
    };
  }

  return {
    id: row.id,
    teamId: row.teamId,
    seasonLabel: row.seasonLabel,
    memberResponsibilities: parseStoredMemberResponsibilities(
      row.memberResponsibilities
    ),
    projectDescription: row.projectDescription,
    projectJustification: row.projectJustification,
    keyMilestones: row.keyMilestones,
    evaluationCriteria: parseStoredEvaluationCriteria(row.evaluationCriteria),
    assumptions: parseStoredBulletList(row.assumptions),
    constraints: parseStoredBulletList(row.constraints),
    resources: parseStoredBulletList(row.resources),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getProjectCharterBundleAction(): Promise<
  ProjectCharterActionResult<ProjectCharterBundleDTO>
> {
  try {
    const user = await requireAuthUser();
    if (!hasModuleAccess(user.permissions, "documents")) {
      return {
        success: false,
        error: "Você não tem permissão para acessar o módulo de Documentos.",
      };
    }

    const metrics = await getDashboardMetricsService(user);
    const activeTeam = metrics.activeTeam;
    const teamId = activeTeam.id;
    const seasonLabel = resolveSeasonKey(activeTeam.season.label);

    const [charterRow, rawMembers, rawRisks, stakeholders] = await Promise.all([
      prisma.projectCharter.findUnique({
        where: {
          teamId_seasonLabel: {
            teamId,
            seasonLabel,
          },
        },
      }),
      prisma.user.findMany({
        where: {
          teamId,
          isActive: true,
          role: { not: UserRole.SUPER_ADMIN },
        },
        select: {
          id: true,
          name: true,
          jobTitle: true,
          deliveryGroup: true,
          role: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.riskItem.findMany({
        where: { teamId },
        include: {
          _count: { select: { reviews: true } },
        },
        orderBy: [{ priorityScore: "desc" }, { createdAt: "desc" }],
      }),
      getStakeholders(teamId),
    ]);

    const members: ProjectCharterMemberDTO[] = rawMembers
      .filter((member) => member.role !== UserRole.SUPER_ADMIN)
      .map((member) => ({
        id: member.id,
        name: member.name,
        roleLabel: resolveMemberRoleLabel(
          member.jobTitle,
          member.deliveryGroup
        ),
        userRole: member.role,
      }));

    const risks: RiskItemDTO[] = rawRisks.map((row) => ({
      id: row.id,
      teamId: row.teamId,
      season: row.season,
      entryType: row.entryType,
      title: row.title,
      description: row.description,
      sector: row.sector,
      probability: row.probability,
      consequence: row.consequence,
      priorityScore: row.priorityScore,
      priorityLevel: row.priorityLevel,
      proactiveStrategy: row.proactiveStrategy,
      contingencyPlan: row.contingencyPlan,
      observations: row.observations,
      evidenceNotes: row.evidenceNotes,
      evidenceUrl: row.evidenceUrl,
      status: row.status,
      ownerName: row.ownerName,
      ownerUserId: row.ownerUserId,
      reviewsCount: row._count.reviews,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));

    const monthLabels: Record<number, string> = {};
    const seasonStart = parseSeasonDate(activeTeam.season.startDate);
    const seasonEnd = parseSeasonDate(activeTeam.season.endDate);
    if (seasonStart && seasonEnd) {
      for (const month of buildSeasonMonths(seasonStart, seasonEnd)) {
        monthLabels[month.index] = month.label;
      }
    }

    return {
      success: true,
      data: {
        team: {
          id: teamId,
          name: activeTeam.name,
          schoolOrOrg: activeTeam.schoolOrOrg ?? null,
          seasonLabel,
          monthLabels,
        },
        charter: mapCharterRowToDTO(charterRow, teamId, seasonLabel),
        members,
        risks,
        stakeholders,
        budgetResources: metrics.budgetResources,
      },
    };
  } catch (error) {
    console.error("[getProjectCharterBundleAction] Erro:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível carregar o Project Charter.",
    };
  }
}

export async function saveProjectCharterAction(
  rawInput: SaveProjectCharterInput
): Promise<ProjectCharterActionResult<ProjectCharterDataDTO>> {
  try {
    const user = await requireAuthUser();
    if (!hasModuleAccess(user.permissions, "documents")) {
      return {
        success: false,
        error: "Você não tem permissão para acessar o módulo de Documentos.",
      };
    }

    if (user.role === UserRole.AUDITOR) {
      return {
        success: false,
        error: "Usuários com perfil Auditor possuem acesso somente leitura.",
      };
    }

    const parsed = saveProjectCharterSchema.safeParse(rawInput);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return {
        success: false,
        error:
          firstIssue?.message ??
          "Revise os campos preenchidos antes de salvar o Project Charter.",
      };
    }

    const { activeTeam } = await resolveActiveTeam(user);
    const teamRecord = await prisma.team.findUnique({
      where: { id: activeTeam.id },
      select: { id: true, season: true },
    });

    if (!teamRecord) {
      return { success: false, error: "Equipe ativa não encontrada." };
    }

    const seasonLabel = resolveSeasonKey(teamRecord.season);
    const data = parsed.data;

    const saved = await prisma.projectCharter.upsert({
      where: {
        teamId_seasonLabel: {
          teamId: teamRecord.id,
          seasonLabel,
        },
      },
      create: {
        teamId: teamRecord.id,
        seasonLabel,
        memberResponsibilities:
          data.memberResponsibilities as unknown as Prisma.InputJsonValue,
        projectDescription: data.projectDescription,
        projectJustification: data.projectJustification,
        keyMilestones: data.keyMilestones,
        evaluationCriteria:
          data.evaluationCriteria as unknown as Prisma.InputJsonValue,
        assumptions: data.assumptions as unknown as Prisma.InputJsonValue,
        constraints: data.constraints as unknown as Prisma.InputJsonValue,
        resources: data.resources as unknown as Prisma.InputJsonValue,
        updatedById: user.id,
      },
      update: {
        memberResponsibilities:
          data.memberResponsibilities as unknown as Prisma.InputJsonValue,
        projectDescription: data.projectDescription,
        projectJustification: data.projectJustification,
        keyMilestones: data.keyMilestones,
        evaluationCriteria:
          data.evaluationCriteria as unknown as Prisma.InputJsonValue,
        assumptions: data.assumptions as unknown as Prisma.InputJsonValue,
        constraints: data.constraints as unknown as Prisma.InputJsonValue,
        resources: data.resources as unknown as Prisma.InputJsonValue,
        updatedById: user.id,
      },
    });

    revalidatePath("/documentos/project-charter");

    return {
      success: true,
      data: mapCharterRowToDTO(saved, teamRecord.id, seasonLabel),
    };
  } catch (error) {
    console.error("[saveProjectCharterAction] Erro:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível salvar o Project Charter.",
    };
  }
}
