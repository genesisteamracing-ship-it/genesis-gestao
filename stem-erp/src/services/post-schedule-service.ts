import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getBrazilianNationalHolidays } from "@/lib/brazilian-holidays";
import {
  buildMemberBirthdaysForYear,
  formatDateToIsoCalendar,
  parseIsoDateToUtcNoon,
  projectAnnualDateToYear,
} from "@/lib/post-schedule-utils";
import type {
  CreateCustomHolidayInput,
  CreateScheduledPostInput,
  UpdateCustomHolidayInput,
  UpdateScheduledPostInput,
} from "@/lib/validations/post-schedule";
import type { AuthenticatedUserDTO } from "@/types/auth";
import type {
  CustomHolidayDTO,
  PostScheduleDataDTO,
  ScheduledPostDTO,
} from "@/types/post-schedule";

async function resolveActiveTeamContext(
  user: AuthenticatedUserDTO,
  fallbackYear: number
): Promise<{ teamId: string; season: string }> {
  const teamId = user.teamId;

  if (!teamId && user.role === UserRole.SUPER_ADMIN) {
    const firstTeam = await prisma.team.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
      select: { id: true, season: true },
    });
    if (firstTeam) {
      return {
        teamId: firstTeam.id,
        season: firstTeam.season?.trim() || String(fallbackYear),
      };
    }
  }

  if (!teamId) {
    throw new Error("Nenhuma equipe ativa encontrada para carregar o Post Schedule.");
  }

  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { id: true, season: true },
  });

  if (!team) {
    throw new Error("Equipe ativa não encontrada.");
  }

  return {
    teamId: team.id,
    season: team.season?.trim() || String(fallbackYear),
  };
}

function mapScheduledPostToDTO(post: {
  id: string;
  teamId: string;
  season: string;
  title: string;
  description: string | null;
  scheduledDate: Date;
  scheduledTime: string | null;
  channel: ScheduledPostDTO["channel"];
  format: ScheduledPostDTO["format"];
  status: ScheduledPostDTO["status"];
  assigneeId: string | null;
  assignee: { name: string } | null;
  referenceUrl: string | null;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
}): ScheduledPostDTO {
  return {
    id: post.id,
    teamId: post.teamId,
    season: post.season,
    title: post.title,
    description: post.description,
    scheduledDate: formatDateToIsoCalendar(post.scheduledDate),
    scheduledTime: post.scheduledTime,
    channel: post.channel,
    format: post.format,
    status: post.status,
    assigneeId: post.assigneeId,
    assigneeName: post.assignee?.name ?? null,
    referenceUrl: post.referenceUrl,
    createdById: post.createdById,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  };
}

function mapCustomHolidayToDTO(
  holiday: {
    id: string;
    teamId: string;
    name: string;
    date: Date;
    isRecurring: boolean;
    notes: string | null;
    createdAt: Date;
  },
  targetYear: number
): CustomHolidayDTO {
  const isoDate = formatDateToIsoCalendar(holiday.date);
  const projectedDate = holiday.isRecurring
    ? projectAnnualDateToYear(isoDate, targetYear) ?? isoDate
    : isoDate;

  return {
    id: holiday.id,
    teamId: holiday.teamId,
    name: holiday.name,
    date: isoDate,
    projectedDate,
    isRecurring: holiday.isRecurring,
    notes: holiday.notes,
    createdAt: holiday.createdAt.toISOString(),
  };
}

export async function getPostScheduleDataService(
  user: AuthenticatedUserDTO,
  year: number
): Promise<PostScheduleDataDTO> {
  const { teamId, season } = await resolveActiveTeamContext(user, year);

  const [rawPosts, rawCustomHolidays, rawTeamMembers] = await Promise.all([
    prisma.scheduledPost.findMany({
      where: { teamId, season },
      include: {
        assignee: { select: { name: true } },
      },
      orderBy: [{ scheduledDate: "asc" }, { scheduledTime: "asc" }, { createdAt: "asc" }],
    }),
    prisma.customHoliday.findMany({
      where: { teamId },
      orderBy: [{ date: "asc" }, { name: "asc" }],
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
        role: true,
        isActive: true,
        birthDate: true,
        deliveryGroup: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const nationalHolidays = getBrazilianNationalHolidays(year);
  const birthdays = buildMemberBirthdaysForYear(rawTeamMembers, year);

  const customHolidays = rawCustomHolidays
    .map((holiday) => mapCustomHolidayToDTO(holiday, year))
    .filter((holiday) => {
      if (holiday.isRecurring) return true;
      return holiday.date.startsWith(`${year}-`);
    });

  return {
    year,
    season,
    posts: rawPosts.map(mapScheduledPostToDTO),
    customHolidays,
    nationalHolidays,
    birthdays,
    members: rawTeamMembers.map((m) => ({
      id: m.id,
      name: m.name,
      deliveryGroup: m.deliveryGroup,
    })),
    canWrite: user.role !== UserRole.AUDITOR,
  };
}

export async function createScheduledPostService(
  user: AuthenticatedUserDTO,
  input: CreateScheduledPostInput
): Promise<ScheduledPostDTO> {
  const fallbackYear = Number(input.scheduledDate.slice(0, 4)) || new Date().getFullYear();
  const { teamId, season } = await resolveActiveTeamContext(user, fallbackYear);

  let validAssigneeId: string | null = null;
  if (input.assigneeId) {
    const member = await prisma.user.findFirst({
      where: { id: input.assigneeId, teamId, isActive: true },
      select: { id: true },
    });
    if (!member) {
      throw new Error("O responsável selecionado não pertence à equipe ativa.");
    }
    validAssigneeId = member.id;
  }

  const created = await prisma.scheduledPost.create({
    data: {
      teamId,
      season,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      scheduledDate: parseIsoDateToUtcNoon(input.scheduledDate),
      scheduledTime: input.scheduledTime?.trim() || null,
      channel: input.channel,
      format: input.format,
      status: input.status,
      assigneeId: validAssigneeId,
      referenceUrl: input.referenceUrl?.trim() || null,
      createdById: user.id,
    },
    include: {
      assignee: { select: { name: true } },
    },
  });

  return mapScheduledPostToDTO(created);
}

export async function updateScheduledPostService(
  user: AuthenticatedUserDTO,
  input: UpdateScheduledPostInput
): Promise<ScheduledPostDTO> {
  const fallbackYear = Number(input.scheduledDate.slice(0, 4)) || new Date().getFullYear();
  const { teamId } = await resolveActiveTeamContext(user, fallbackYear);

  const existing = await prisma.scheduledPost.findFirst({
    where: { id: input.id, teamId },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("Post não encontrado ou sem permissão de acesso.");
  }

  let validAssigneeId: string | null = null;
  if (input.assigneeId) {
    const member = await prisma.user.findFirst({
      where: { id: input.assigneeId, teamId, isActive: true },
      select: { id: true },
    });
    if (!member) {
      throw new Error("O responsável selecionado não pertence à equipe ativa.");
    }
    validAssigneeId = member.id;
  }

  const updated = await prisma.scheduledPost.update({
    where: { id: existing.id },
    data: {
      title: input.title.trim(),
      description: input.description?.trim() || null,
      scheduledDate: parseIsoDateToUtcNoon(input.scheduledDate),
      scheduledTime: input.scheduledTime?.trim() || null,
      channel: input.channel,
      format: input.format,
      status: input.status,
      assigneeId: validAssigneeId,
      referenceUrl: input.referenceUrl?.trim() || null,
    },
    include: {
      assignee: { select: { name: true } },
    },
  });

  return mapScheduledPostToDTO(updated);
}

export async function deleteScheduledPostService(
  user: AuthenticatedUserDTO,
  id: string
): Promise<void> {
  const { teamId } = await resolveActiveTeamContext(user, new Date().getFullYear());

  const existing = await prisma.scheduledPost.findFirst({
    where: { id, teamId },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("Post não encontrado ou já foi removido.");
  }

  await prisma.scheduledPost.delete({ where: { id: existing.id } });
}

export async function createCustomHolidayService(
  user: AuthenticatedUserDTO,
  input: CreateCustomHolidayInput
): Promise<CustomHolidayDTO> {
  const targetYear = Number(input.date.slice(0, 4)) || new Date().getFullYear();
  const { teamId } = await resolveActiveTeamContext(user, targetYear);

  const created = await prisma.customHoliday.create({
    data: {
      teamId,
      name: input.name.trim(),
      date: parseIsoDateToUtcNoon(input.date),
      isRecurring: input.isRecurring,
      notes: input.notes?.trim() || null,
      createdById: user.id,
    },
  });

  return mapCustomHolidayToDTO(created, targetYear);
}

export async function updateCustomHolidayService(
  user: AuthenticatedUserDTO,
  input: UpdateCustomHolidayInput
): Promise<CustomHolidayDTO> {
  const targetYear = Number(input.date.slice(0, 4)) || new Date().getFullYear();
  const { teamId } = await resolveActiveTeamContext(user, targetYear);

  const existing = await prisma.customHoliday.findFirst({
    where: { id: input.id, teamId },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("Data comemorativa não encontrada.");
  }

  const updated = await prisma.customHoliday.update({
    where: { id: existing.id },
    data: {
      name: input.name.trim(),
      date: parseIsoDateToUtcNoon(input.date),
      isRecurring: input.isRecurring,
      notes: input.notes?.trim() || null,
    },
  });

  return mapCustomHolidayToDTO(updated, targetYear);
}

export async function deleteCustomHolidayService(
  user: AuthenticatedUserDTO,
  id: string
): Promise<void> {
  const { teamId } = await resolveActiveTeamContext(user, new Date().getFullYear());

  const existing = await prisma.customHoliday.findFirst({
    where: { id, teamId },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("Data comemorativa não encontrada ou já foi removida.");
  }

  await prisma.customHoliday.delete({ where: { id: existing.id } });
}
