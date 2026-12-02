import { TaskStatus, TrainingAttendanceStatus, UserRole } from "@prisma/client";
import {
  computeWardrobeProgress,
  getLockedItemsInConfig,
  purchaseWardrobeItemSchema,
  RARE_ITEM_COSTS,
  resolveWeeklyHighlightWinner,
  saveAvatarConfigSchema,
  type MemberActivityForPoints,
} from "@/lib/avatar-wardrobe";
import { computeAttendanceStreakDays } from "@/lib/office-layout";
import { prisma } from "@/lib/prisma";
import { buildDeskEvolutionProgress } from "@/lib/workstation-desk";
import { getTeamSectorMilestoneProgressService } from "@/services/recurring-milestone-service";
import type { AuthenticatedUserDTO } from "@/types/auth";
import type {
  AvatarCustomizationDTO,
  DeskEvolutionProgressDTO,
  RareWardrobeItemId,
  WardrobeProgressDTO,
  WorkstationDeskLevel,
} from "@/types/office";

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function resolveSeasonYear(todayIso: string): number {
  return Number(todayIso.slice(0, 4)) || new Date().getFullYear();
}

export interface TeamWardrobeState {
  seasonYear: number;
  weeklyHighlightMemberId: string | null;
  progressByUserId: Map<string, WardrobeProgressDTO>;
  avatarConfigByUserId: Map<string, AvatarCustomizationDTO>;
  deskProgressByUserId: Map<string, DeskEvolutionProgressDTO>;
}

export async function computeTeamWardrobeState(
  teamId: string,
  todayIso: string = getTodayIsoDate()
): Promise<TeamWardrobeState> {
  const seasonYear = resolveSeasonYear(todayIso);

  const [
    users,
    doneTasks,
    presentAttendances,
    avatarConfigs,
    purchases,
    sectorMilestonesMap,
  ] = await Promise.all([
    prisma.user.findMany({
      where: { teamId, isActive: true },
      select: { id: true, role: true, deliveryGroup: true },
    }),
    prisma.task.findMany({
      where: {
        teamId,
        status: TaskStatus.DONE,
      },
      select: {
        id: true,
        endDate: true,
        completedAt: true,
        updatedAt: true,
        assignments: {
          where: { role: "R" },
          select: { userId: true, memberKey: true },
        },
      },
    }),
    prisma.trainingAttendance.findMany({
      where: {
        teamId,
        status: TrainingAttendanceStatus.PRESENT,
      },
      select: {
        userId: true,
        date: true,
      },
    }),
    prisma.userAvatarConfig.findMany({
      where: {
        user: { teamId, isActive: true },
      },
    }),
    prisma.avatarWardrobePurchase.findMany({
      where: { teamId, seasonYear },
      select: {
        userId: true,
        itemId: true,
        costPoints: true,
      },
    }),
    getTeamSectorMilestoneProgressService(teamId),
  ]);

  const doneTasksByUser = new Map<
    string,
    Array<{ endDateIso: string; completedDateIso: string }>
  >();
  const attendancesByUser = new Map<string, string[]>();
  const purchasesByUser = new Map<
    string,
    Array<{ itemId: string; costPoints: number }>
  >();

  for (const u of users) {
    doneTasksByUser.set(u.id, []);
    attendancesByUser.set(u.id, []);
    purchasesByUser.set(u.id, []);
  }

  for (const task of doneTasks) {
    const endDateIso = task.endDate.toISOString().slice(0, 10);
    const completedDateIso = (task.completedAt ?? task.updatedAt)
      .toISOString()
      .slice(0, 10);
    const seen = new Set<string>();
    for (const assignment of task.assignments) {
      const targetId = assignment.userId ?? assignment.memberKey;
      if (!targetId || seen.has(targetId)) continue;
      seen.add(targetId);
      const list = doneTasksByUser.get(targetId);
      if (list) {
        list.push({ endDateIso, completedDateIso });
      }
    }
  }

  for (const att of presentAttendances) {
    const list = attendancesByUser.get(att.userId);
    if (list) {
      list.push(att.date.toISOString().slice(0, 10));
    }
  }

  for (const purchase of purchases) {
    const list = purchasesByUser.get(purchase.userId);
    if (list) {
      list.push({ itemId: purchase.itemId, costPoints: purchase.costPoints });
    }
  }

  const activities: MemberActivityForPoints[] = users.map((u) => {
    const dates = attendancesByUser.get(u.id) ?? [];
    return {
      userId: u.id,
      doneTasks: doneTasksByUser.get(u.id) ?? [],
      presentAttendanceDatesIso: dates,
      streakDays: computeAttendanceStreakDays(dates, todayIso),
      purchasedItems: purchasesByUser.get(u.id) ?? [],
    };
  });

  const { winnerUserId, weeklyScoresByUserId } = resolveWeeklyHighlightWinner(
    activities,
    todayIso
  );

  const progressByUserId = new Map<string, WardrobeProgressDTO>();
  for (const activity of activities) {
    const weeklyScore = weeklyScoresByUserId.get(activity.userId) ?? {
      userId: activity.userId,
      weeklyPoints: 0,
      weeklyOnTimeTasks: 0,
      weeklyAttendances: 0,
      streakDays: activity.streakDays,
    };
    progressByUserId.set(
      activity.userId,
      computeWardrobeProgress(
        activity,
        seasonYear,
        weeklyScore,
        winnerUserId === activity.userId
      )
    );
  }

  const avatarConfigByUserId = new Map<string, AvatarCustomizationDTO>();
  for (const cfg of avatarConfigs) {
    const parsed = saveAvatarConfigSchema.safeParse({
      skinTone: cfg.skinTone,
      hairStyle: cfg.hairStyle,
      hairTone: cfg.hairTone,
      eyewear: cfg.eyewear,
      headgear: cfg.headgear,
      uniform: cfg.uniform,
      outfitTone: cfg.outfitTone,
      weeklyHighlight: cfg.weeklyHighlight,
      deskLevel: cfg.deskLevel ?? null,
    });
    if (parsed.success) {
      avatarConfigByUserId.set(cfg.userId, {
        ...parsed.data,
        deskLevel: (parsed.data.deskLevel ?? null) as WorkstationDeskLevel | null,
      });
    }
  }

  const deskProgressByUserId = new Map<string, DeskEvolutionProgressDTO>();
  for (const u of users) {
    const savedConfig = avatarConfigByUserId.get(u.id);
    const sectorMilestones = u.deliveryGroup
      ? (sectorMilestonesMap.get(u.deliveryGroup) ?? [])
      : [];
    deskProgressByUserId.set(
      u.id,
      buildDeskEvolutionProgress({
        role: u.role,
        deliveryGroup: u.deliveryGroup,
        preferredLevel: savedConfig?.deskLevel ?? null,
        sectorMilestones,
      })
    );
  }

  return {
    seasonYear,
    weeklyHighlightMemberId: winnerUserId,
    progressByUserId,
    avatarConfigByUserId,
    deskProgressByUserId,
  };
}

export async function saveUserAvatarConfigService(
  user: AuthenticatedUserDTO,
  teamId: string,
  rawInput: unknown
): Promise<AvatarCustomizationDTO> {
  if (user.role === UserRole.AUDITOR) {
    throw new Error(
      "Acesso negado: o perfil Auditor possui permissão somente de leitura."
    );
  }

  const parsed = saveAvatarConfigSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new Error("Configuração de avatar inválida.");
  }

  const state = await computeTeamWardrobeState(teamId);
  const progress = state.progressByUserId.get(user.id);
  if (!progress) {
    throw new Error(
      "Seu perfil não está vinculado como integrante ativo desta equipe."
    );
  }

  const lockedItems = getLockedItemsInConfig(parsed.data, progress);
  if (lockedItems.length > 0) {
    const first = lockedItems[0];
    if (first.unlockMode === "WEEKLY_HIGHLIGHT") {
      throw new Error(
        "O adorno de Destaque Especial está disponível apenas para o Destaque da Semana."
      );
    }
    throw new Error(
      `Você ainda não desbloqueou o item "${first.label}" (${first.requirementLabel}).`
    );
  }

  const requestedDeskLevel =
    (parsed.data.deskLevel ?? null) as WorkstationDeskLevel | null;
  const deskProgress = state.deskProgressByUserId.get(user.id);
  const maxUnlockedDesk =
    user.role === UserRole.SUPER_ADMIN
      ? 7
      : (deskProgress?.unlockedLevel ?? 1);

  if (requestedDeskLevel !== null && requestedDeskLevel > maxUnlockedDesk) {
    throw new Error(
      `A bancada de Nível ${requestedDeskLevel} ainda não foi desbloqueada pelos marcos do seu setor no Gantt.`
    );
  }

  const sanitizedData: AvatarCustomizationDTO = {
    ...parsed.data,
    deskLevel: requestedDeskLevel,
  };

  await prisma.userAvatarConfig.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      skinTone: sanitizedData.skinTone,
      hairStyle: sanitizedData.hairStyle,
      hairTone: sanitizedData.hairTone,
      eyewear: sanitizedData.eyewear,
      headgear: sanitizedData.headgear,
      uniform: sanitizedData.uniform,
      outfitTone: sanitizedData.outfitTone,
      weeklyHighlight: sanitizedData.weeklyHighlight,
      deskLevel: requestedDeskLevel,
    },
    update: {
      skinTone: sanitizedData.skinTone,
      hairStyle: sanitizedData.hairStyle,
      hairTone: sanitizedData.hairTone,
      eyewear: sanitizedData.eyewear,
      headgear: sanitizedData.headgear,
      uniform: sanitizedData.uniform,
      outfitTone: sanitizedData.outfitTone,
      weeklyHighlight: sanitizedData.weeklyHighlight,
      deskLevel: requestedDeskLevel,
    },
  });

  return sanitizedData;
}

export async function purchaseWardrobeItemService(
  user: AuthenticatedUserDTO,
  teamId: string,
  rawInput: unknown
): Promise<{ itemId: RareWardrobeItemId; costPoints: number }> {
  if (user.role === UserRole.AUDITOR) {
    throw new Error(
      "Acesso negado: o perfil Auditor possui permissão somente de leitura."
    );
  }

  const parsed = purchaseWardrobeItemSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new Error("Este item não está disponível para compra com pontos.");
  }

  const { itemId } = parsed.data;
  const costPoints = RARE_ITEM_COSTS[itemId];
  const state = await computeTeamWardrobeState(teamId);
  const progress = state.progressByUserId.get(user.id);

  if (!progress) {
    throw new Error(
      "Seu perfil não está vinculado como integrante ativo desta equipe."
    );
  }

  if (progress.purchasedItemIds.includes(itemId)) {
    throw new Error("Você já possui este item desbloqueado nesta temporada.");
  }

  if (progress.availablePoints < costPoints) {
    const missing = costPoints - progress.availablePoints;
    throw new Error(
      `Saldo insuficiente: faltam ${missing} pontos para desbloquear este item.`
    );
  }

  await prisma.avatarWardrobePurchase.create({
    data: {
      teamId,
      userId: user.id,
      seasonYear: state.seasonYear,
      itemId,
      costPoints,
    },
  });

  return { itemId, costPoints };
}

export async function resetUserAvatarConfigService(
  user: AuthenticatedUserDTO
): Promise<void> {
  if (user.role === UserRole.AUDITOR) {
    throw new Error(
      "Acesso negado: o perfil Auditor possui permissão somente de leitura."
    );
  }

  await prisma.userAvatarConfig.deleteMany({
    where: { userId: user.id },
  });
}
