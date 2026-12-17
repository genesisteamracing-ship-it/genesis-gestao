import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import { DEVELOPMENT_LEVEL_ORDER } from "@/lib/member-development";
import type {
  DevelopmentLevelKey,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";

export interface DevelopmentPortfolioLevelCell {
  percent: number;
  completedTasks: number;
  totalTasks: number;
  label: string;
  hasTasks: boolean;
  isCompleted: boolean;
}

export interface DevelopmentPortfolioPdfRow {
  memberId: string;
  memberName: string;
  memberRoleLabel: string;
  sectorLabel: string;
  currentLevel: DevelopmentLevelKey;
  currentLevelLabel: string;
  levels: Record<DevelopmentLevelKey, DevelopmentPortfolioLevelCell>;
  totalGoals: number;
  completedTasks: number;
  totalTasks: number;
  overallProgressPercent: number;
}

export interface DevelopmentPortfolioPdfData {
  teamDisplayName: string;
  filterLabel: string;
  totalMembers: number;
  totalGoals: number;
  totalTasks: number;
  completedTasks: number;
  averageProgressPercent: number;
  levelCounts: Record<DevelopmentLevelKey, number>;
  rows: DevelopmentPortfolioPdfRow[];
}

export interface BuildDevelopmentPortfolioPdfDataParams {
  members: MemberDevelopmentSummaryDTO[];
  teamName?: string;
  filterLabel?: string;
}

function slugifySegment(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function buildDevelopmentPortfolioPdfFilename(
  teamName: string,
  now: Date = new Date()
): string {
  const datePart = now.toISOString().slice(0, 10);
  const slug = slugifySegment(teamName || "equipe");
  return `tabela-portfolio-desenvolvimento-${slug || "equipe"}-${datePart}.pdf`;
}

export function buildDevelopmentPortfolioPdfData({
  members,
  teamName,
  filterLabel = "Todos os integrantes",
}: BuildDevelopmentPortfolioPdfDataParams): DevelopmentPortfolioPdfData {
  const teamDisplayName = teamName?.trim() || "Equipe Gênesis";
  const levelCounts: Record<DevelopmentLevelKey, number> = {
    INTRODUCTION: 0,
    BEGINNER: 0,
    INTERMEDIATE: 0,
    ADVANCED: 0,
  };

  let totalGoals = 0;
  let totalTasks = 0;
  let completedTasks = 0;
  let progressSum = 0;

  const sortedMembers = [...members].sort((a, b) =>
    a.name.localeCompare(b.name, "pt-BR")
  );

  const rows: DevelopmentPortfolioPdfRow[] = sortedMembers.map((member) => {
    levelCounts[member.currentLevel] += 1;
    totalGoals += member.totalGoals;
    totalTasks += member.totalTasks;
    completedTasks += member.completedTasks;
    progressSum += member.overallProgressPercent;

    const levels = {} as Record<
      DevelopmentLevelKey,
      DevelopmentPortfolioLevelCell
    >;

    for (const key of DEVELOPMENT_LEVEL_ORDER) {
      const info = member.levels.find((item) => item.level === key);
      const lvlTotal = info?.totalTasks ?? 0;
      const lvlCompleted = info?.completedTasks ?? 0;
      const percent = info?.progressPercent ?? 0;
      const hasTasks = lvlTotal > 0;
      const isCompleted = hasTasks && lvlCompleted === lvlTotal;

      levels[key] = {
        percent,
        completedTasks: lvlCompleted,
        totalTasks: lvlTotal,
        label: hasTasks ? `${percent}%` : "—",
        hasTasks,
        isCompleted,
      };
    }

    return {
      memberId: member.memberId,
      memberName: member.name,
      memberRoleLabel: member.jobTitle?.trim() || member.email,
      sectorLabel: member.deliveryGroup
        ? DELIVERY_GROUP_LABELS[member.deliveryGroup]
        : "—",
      currentLevel: member.currentLevel,
      currentLevelLabel: member.hasCompletedAllLevels
        ? "Avançado · 100%"
        : member.currentLevelLabel,
      levels,
      totalGoals: member.totalGoals,
      completedTasks: member.completedTasks,
      totalTasks: member.totalTasks,
      overallProgressPercent: member.overallProgressPercent,
    };
  });

  const totalMembers = rows.length;
  const averageProgressPercent =
    totalMembers > 0 ? Math.round(progressSum / totalMembers) : 0;

  return {
    teamDisplayName,
    filterLabel,
    totalMembers,
    totalGoals,
    totalTasks,
    completedTasks,
    averageProgressPercent,
    levelCounts,
    rows,
  };
}
