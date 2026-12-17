import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import type { AppLocale } from "@/lib/i18n/locale-types";
import { translateUiText } from "@/lib/i18n/translations";
import {
  computeDevelopmentOverviewStats,
  DEVELOPMENT_LEVEL_ORDER,
} from "@/lib/member-development";
import type {
  DevelopmentGoalDTO,
  DevelopmentLevelKey,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";
import {
  STATEMENT_PDF_COLORS,
  type RgbColor,
} from "./financial-statement-pdf-layout";

export const DEVELOPMENT_PDF_COLORS = {
  ...STATEMENT_PDF_COLORS,
  progressTrack: [226, 232, 240] as RgbColor,
  progressFill: [29, 95, 214] as RgbColor,
  progressCompleted: [5, 150, 105] as RgbColor,
  taskDoneText: [100, 116, 139] as RgbColor,
  taskDoneFill: [236, 253, 245] as RgbColor,
  taskDoneBorder: [5, 150, 105] as RgbColor,
} as const;

export const DEVELOPMENT_LEVEL_PDF_STYLES: Record<
  DevelopmentLevelKey,
  { fill: RgbColor; border: RgbColor; text: RgbColor }
> = {
  INTRODUCTION: {
    fill: [241, 245, 249],
    border: [148, 163, 184],
    text: [51, 65, 85],
  },
  BEGINNER: {
    fill: [239, 246, 255],
    border: [59, 130, 246],
    text: [29, 78, 216],
  },
  INTERMEDIATE: {
    fill: [254, 249, 195],
    border: [202, 138, 4],
    text: [133, 77, 14],
  },
  ADVANCED: {
    fill: [236, 253, 245],
    border: [5, 150, 105],
    text: [4, 120, 87],
  },
};

const LEVEL_LABELS_PT: Record<DevelopmentLevelKey, string> = {
  INTRODUCTION: "Introdução",
  BEGINNER: "Inicial",
  INTERMEDIATE: "Intermediário",
  ADVANCED: "Avançado",
};

const LEVEL_LABELS_EN: Record<DevelopmentLevelKey, string> = {
  INTRODUCTION: "Introduction",
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export function getDevelopmentLevelPdfLabel(
  level: DevelopmentLevelKey,
  locale: AppLocale = "pt-BR",
): string {
  return locale === "en-US"
    ? LEVEL_LABELS_EN[level] ?? "Introduction"
    : LEVEL_LABELS_PT[level] ?? "Introdução";
}

function slugifyText(value: string | undefined, fallback: string): string {
  const slug = (value || fallback)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || fallback;
}

function formatDateStamp(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function formatDevelopmentDueDate(
  dateIso: string | null,
  locale: AppLocale = "pt-BR",
): string | null {
  if (!dateIso) return null;
  const [year, month, day] = dateIso.split("-");
  if (!year || !month || !day) return dateIso;
  return locale === "en-US"
    ? `${month}/${day}/${year}`
    : `${day}/${month}/${year}`;
}

export function resolveDevelopmentSectorLabel(
  deliveryGroup: MemberDevelopmentSummaryDTO["deliveryGroup"],
  locale: AppLocale = "pt-BR",
): string {
  if (!deliveryGroup) {
    return locale === "en-US" ? "Unassigned" : "Sem setor";
  }
  const raw = DELIVERY_GROUP_LABELS[deliveryGroup] ?? deliveryGroup;
  return locale === "en-US" ? translateUiText(raw, locale) : raw;
}

export interface MemberDevelopmentPdfTaskRow {
  id: string;
  title: string;
  description: string | null;
  isCompleted: boolean;
}

export interface MemberDevelopmentPdfGoalRow {
  id: string;
  level: DevelopmentLevelKey;
  levelLabel: string;
  title: string;
  description: string | null;
  dueDateLabel: string | null;
  completedTasks: number;
  totalTasks: number;
  progressPercent: number;
  isCompleted: boolean;
  tasks: MemberDevelopmentPdfTaskRow[];
}

export interface MemberDevelopmentPdfLevelSummary {
  level: DevelopmentLevelKey;
  label: string;
  order: number;
  totalGoals: number;
  completedGoals: number;
  totalTasks: number;
  completedTasks: number;
  progressPercent: number;
  isLevelCompleted: boolean;
  isCurrentLevel: boolean;
  goals: MemberDevelopmentPdfGoalRow[];
}

export interface MemberDevelopmentPdfData {
  teamDisplayName: string;
  memberName: string;
  memberEmail: string;
  jobTitleLabel: string;
  sectorLabel: string;
  currentLevel: DevelopmentLevelKey;
  currentLevelBadgeLabel: string;
  hasCompletedAllLevels: boolean;
  currentLevelProgressPercent: number;
  currentLevelCompletedTasks: number;
  currentLevelTotalTasks: number;
  totalGoals: number;
  totalTasks: number;
  completedTasks: number;
  overallProgressPercent: number;
  levels: MemberDevelopmentPdfLevelSummary[];
}

export interface TeamDevelopmentMemberPdfRow {
  memberId: string;
  name: string;
  jobTitleLabel: string;
  sectorLabel: string;
  currentLevel: DevelopmentLevelKey;
  currentLevelLabel: string;
  hasCompletedAllLevels: boolean;
  currentLevelProgressPercent: number;
  currentLevelTasksLabel: string;
  totalGoals: number;
  completedTasks: number;
  totalTasks: number;
  overallProgressPercent: number;
}

export interface TeamDevelopmentGoalOverviewRow {
  memberName: string;
  level: DevelopmentLevelKey;
  levelLabel: string;
  goalTitle: string;
  dueDateLabel: string;
  tasksLabel: string;
  progressPercent: number;
  isCompleted: boolean;
}

export interface TeamDevelopmentPdfData {
  teamDisplayName: string;
  scopeLabel: string;
  totalMembers: number;
  totalGoals: number;
  totalTasks: number;
  completedTasks: number;
  averageProgressPercent: number;
  levelCounts: Array<{
    level: DevelopmentLevelKey;
    label: string;
    count: number;
  }>;
  memberRows: TeamDevelopmentMemberPdfRow[];
  goalRows: TeamDevelopmentGoalOverviewRow[];
}

function mapGoalToPdfRow(
  goal: DevelopmentGoalDTO,
  locale: AppLocale,
): MemberDevelopmentPdfGoalRow {
  return {
    id: goal.id,
    level: goal.level,
    levelLabel: getDevelopmentLevelPdfLabel(goal.level, locale),
    title: goal.title,
    description: goal.description?.trim() || null,
    dueDateLabel: formatDevelopmentDueDate(goal.dueDate, locale),
    completedTasks: goal.completedTasks,
    totalTasks: goal.totalTasks,
    progressPercent: goal.progressPercent,
    isCompleted: goal.isCompleted,
    tasks: [...goal.tasks]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((task) => ({
        id: task.id,
        title: task.title,
        description: task.description?.trim() || null,
        isCompleted: task.isCompleted,
      })),
  };
}

export function buildMemberDevelopmentPdfData({
  member,
  teamName,
  locale = "pt-BR",
}: {
  member: MemberDevelopmentSummaryDTO;
  teamName?: string;
  locale?: AppLocale;
}): MemberDevelopmentPdfData {
  const isEn = locale === "en-US";
  const teamDisplayName = teamName?.trim() || "Equipe Gênesis";
  const currentLevelText = getDevelopmentLevelPdfLabel(
    member.currentLevel,
    locale,
  );
  const currentLevelBadgeLabel = member.hasCompletedAllLevels
    ? isEn
      ? `${currentLevelText} · Complete`
      : `${currentLevelText} · Completo`
    : currentLevelText;

  const levels: MemberDevelopmentPdfLevelSummary[] =
    DEVELOPMENT_LEVEL_ORDER.map((levelKey, index) => {
      const levelStats = member.levels.find((item) => item.level === levelKey);
      const levelGoals = member.goals
        .filter((goal) => goal.level === levelKey)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((goal) => mapGoalToPdfRow(goal, locale));

      return {
        level: levelKey,
        label: getDevelopmentLevelPdfLabel(levelKey, locale),
        order: levelStats?.order ?? index,
        totalGoals: levelStats?.totalGoals ?? levelGoals.length,
        completedGoals: levelStats?.completedGoals ?? 0,
        totalTasks: levelStats?.totalTasks ?? 0,
        completedTasks: levelStats?.completedTasks ?? 0,
        progressPercent: levelStats?.progressPercent ?? 0,
        isLevelCompleted: levelStats?.isLevelCompleted ?? false,
        isCurrentLevel: levelStats?.isCurrentLevel ?? member.currentLevel === levelKey,
        goals: levelGoals,
      };
    });

  return {
    teamDisplayName,
    memberName: member.name,
    memberEmail: member.email || "—",
    jobTitleLabel: member.jobTitle?.trim() || (isEn ? "Member" : "Integrante"),
    sectorLabel: resolveDevelopmentSectorLabel(member.deliveryGroup, locale),
    currentLevel: member.currentLevel,
    currentLevelBadgeLabel,
    hasCompletedAllLevels: member.hasCompletedAllLevels,
    currentLevelProgressPercent: member.currentLevelProgressPercent,
    currentLevelCompletedTasks: member.currentLevelCompletedTasks,
    currentLevelTotalTasks: member.currentLevelTotalTasks,
    totalGoals: member.totalGoals,
    totalTasks: member.totalTasks,
    completedTasks: member.completedTasks,
    overallProgressPercent: member.overallProgressPercent,
    levels,
  };
}

export function buildTeamDevelopmentPdfData({
  members,
  teamName,
  scopeLabel,
  locale = "pt-BR",
}: {
  members: readonly MemberDevelopmentSummaryDTO[];
  teamName?: string;
  scopeLabel?: string;
  locale?: AppLocale;
}): TeamDevelopmentPdfData {
  const isEn = locale === "en-US";
  const teamDisplayName = teamName?.trim() || "Equipe Gênesis";
  const stats = computeDevelopmentOverviewStats(members);

  const memberRows: TeamDevelopmentMemberPdfRow[] = members.map((member) => {
    const levelLabel = getDevelopmentLevelPdfLabel(member.currentLevel, locale);
    return {
      memberId: member.memberId,
      name: member.name,
      jobTitleLabel: member.jobTitle?.trim() || (isEn ? "Member" : "Integrante"),
      sectorLabel: resolveDevelopmentSectorLabel(member.deliveryGroup, locale),
      currentLevel: member.currentLevel,
      currentLevelLabel: member.hasCompletedAllLevels
        ? isEn
          ? `${levelLabel} · Done`
          : `${levelLabel} · Completo`
        : levelLabel,
      hasCompletedAllLevels: member.hasCompletedAllLevels,
      currentLevelProgressPercent: member.currentLevelProgressPercent,
      currentLevelTasksLabel: `${member.currentLevelCompletedTasks}/${member.currentLevelTotalTasks}`,
      totalGoals: member.totalGoals,
      completedTasks: member.completedTasks,
      totalTasks: member.totalTasks,
      overallProgressPercent: member.overallProgressPercent,
    };
  });

  const goalRows: TeamDevelopmentGoalOverviewRow[] = [];
  for (const member of members) {
    const orderedGoals = [...member.goals].sort((a, b) => {
      const levelDiff =
        DEVELOPMENT_LEVEL_ORDER.indexOf(a.level) -
        DEVELOPMENT_LEVEL_ORDER.indexOf(b.level);
      if (levelDiff !== 0) return levelDiff;
      return a.sortOrder - b.sortOrder;
    });

    for (const goal of orderedGoals) {
      goalRows.push({
        memberName: member.name,
        level: goal.level,
        levelLabel: getDevelopmentLevelPdfLabel(goal.level, locale),
        goalTitle: goal.title,
        dueDateLabel: formatDevelopmentDueDate(goal.dueDate, locale) ?? "—",
        tasksLabel: `${goal.completedTasks}/${goal.totalTasks}`,
        progressPercent: goal.progressPercent,
        isCompleted: goal.isCompleted,
      });
    }
  }

  return {
    teamDisplayName,
    scopeLabel:
      scopeLabel?.trim() ||
      (isEn ? "All participants" : "Todos os participantes"),
    totalMembers: stats.totalMembers,
    totalGoals: stats.totalGoals,
    totalTasks: stats.totalTasks,
    completedTasks: stats.completedTasks,
    averageProgressPercent: stats.averageProgressPercent,
    levelCounts: DEVELOPMENT_LEVEL_ORDER.map((level) => ({
      level,
      label: getDevelopmentLevelPdfLabel(level, locale),
      count: stats.levelCounts[level],
    })),
    memberRows,
    goalRows,
  };
}

export function buildMemberDevelopmentPdfFilename(
  memberName: string,
  teamName?: string,
  date: Date = new Date(),
  locale: AppLocale = "pt-BR",
): string {
  const memberSlug = slugifyText(memberName, "participante");
  const teamSlug = slugifyText(teamName, "equipe-genesis");
  const prefix =
    locale === "en-US"
      ? "member-development-report"
      : "desenvolvimento-participante";
  return `${prefix}-${memberSlug}-${teamSlug}-${formatDateStamp(date)}.pdf`;
}

export function buildTeamDevelopmentPdfFilename(
  teamName?: string,
  date: Date = new Date(),
  locale: AppLocale = "pt-BR",
): string {
  const teamSlug = slugifyText(teamName, "equipe-genesis");
  const prefix =
    locale === "en-US"
      ? "team-development-report"
      : "desenvolvimento-participantes";
  return `${prefix}-${teamSlug}-${formatDateStamp(date)}.pdf`;
}
