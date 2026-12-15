import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import {
  DEVELOPMENT_LEVEL_META,
  DEVELOPMENT_LEVEL_ORDER,
} from "@/lib/member-development";
import type {
  DevelopmentLevelKey,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";
import {
  STATEMENT_PDF_COLORS,
  type RgbColor,
} from "./financial-statement-pdf-layout";

export const DEVELOPMENT_PDF_COLORS = STATEMENT_PDF_COLORS;

export const DEVELOPMENT_LEVEL_PDF_BADGES: Record<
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
    border: [29, 95, 214],
    text: [15, 61, 140],
  },
  INTERMEDIATE: {
    fill: [255, 251, 235],
    border: [217, 119, 6],
    text: [180, 83, 9],
  },
  ADVANCED: {
    fill: [236, 253, 245],
    border: [5, 150, 105],
    text: [4, 120, 87],
  },
};

export interface DevelopmentPdfRow {
  memberId: string;
  memberName: string;
  memberSubtitle: string;
  memberLevel: DevelopmentLevelKey;
  memberLevelLabel: string;
  goalTitle: string;
  goalLevel: DevelopmentLevelKey | null;
  goalLevelLabel: string;
  goalDueDateLabel: string | null;
  tasksLines: string[];
  progressLabel: string;
  progressPercent: number;
  hasGoals: boolean;
}

export interface DevelopmentPdfData {
  teamDisplayName: string;
  filterLabel: string;
  focusedMemberName: string | null;
  totalMembers: number;
  totalGoals: number;
  totalTasks: number;
  completedTasks: number;
  averageProgressPercent: number;
  rows: DevelopmentPdfRow[];
}

export interface BuildDevelopmentPdfDataParams {
  members: MemberDevelopmentSummaryDTO[];
  teamName?: string;
  filterLabel?: string;
  focusedMemberName?: string | null;
}

function formatDueDateBr(dateIso: string | null): string | null {
  if (!dateIso) return null;
  const [year, month, day] = dateIso.split("-");
  if (!year || !month || !day) return dateIso;
  return `${day}/${month}/${year}`;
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

export function buildDevelopmentPdfFilename(
  teamName: string,
  now: Date = new Date(),
  focusedMemberName?: string | null
): string {
  const datePart = now.toISOString().slice(0, 10);
  const targetSlug = slugifySegment(focusedMemberName || teamName || "equipe");
  return `metas-desenvolvimento-${targetSlug || "equipe"}-${datePart}.pdf`;
}

export function buildDevelopmentPdfData({
  members,
  teamName,
  filterLabel = "Todos os integrantes",
  focusedMemberName = null,
}: BuildDevelopmentPdfDataParams): DevelopmentPdfData {
  const teamDisplayName = teamName?.trim() || "Equipe Gênesis";
  const rows: DevelopmentPdfRow[] = [];

  let totalGoals = 0;
  let totalTasks = 0;
  let completedTasks = 0;
  let progressSum = 0;

  const levelRank = (level: DevelopmentLevelKey): number =>
    DEVELOPMENT_LEVEL_ORDER.indexOf(level);

  for (const member of members) {
    totalGoals += member.totalGoals;
    totalTasks += member.totalTasks;
    completedTasks += member.completedTasks;
    progressSum += member.overallProgressPercent;

    const sectorLabel = member.deliveryGroup
      ? DELIVERY_GROUP_LABELS[member.deliveryGroup]
      : null;
    const memberSubtitle = [member.jobTitle, sectorLabel]
      .filter((item): item is string => Boolean(item && item.trim()))
      .join(" · ") || member.email;

    if (member.goals.length === 0) {
      rows.push({
        memberId: member.memberId,
        memberName: member.name,
        memberSubtitle,
        memberLevel: member.currentLevel,
        memberLevelLabel: member.currentLevelLabel,
        goalTitle: "Sem metas cadastradas",
        goalLevel: null,
        goalLevelLabel: "—",
        goalDueDateLabel: null,
        tasksLines: ["—"],
        progressLabel: "0/0 (0%)",
        progressPercent: 0,
        hasGoals: false,
      });
      continue;
    }

    const sortedGoals = [...member.goals].sort((a, b) => {
      const diff = levelRank(a.level) - levelRank(b.level);
      if (diff !== 0) return diff;
      return a.title.localeCompare(b.title, "pt-BR");
    });

    for (const goal of sortedGoals) {
      const tasksLines =
        goal.tasks.length > 0
          ? goal.tasks.map(
              (task) => `${task.isCompleted ? "[x]" : "[ ]"} ${task.title}`
            )
          : ["Sem tarefas cadastradas"];

      rows.push({
        memberId: member.memberId,
        memberName: member.name,
        memberSubtitle,
        memberLevel: member.currentLevel,
        memberLevelLabel: member.currentLevelLabel,
        goalTitle: goal.title,
        goalLevel: goal.level,
        goalLevelLabel: DEVELOPMENT_LEVEL_META[goal.level].label,
        goalDueDateLabel: formatDueDateBr(goal.dueDate),
        tasksLines,
        progressLabel: `${goal.completedTasks}/${goal.totalTasks} (${goal.progressPercent}%)`,
        progressPercent: goal.progressPercent,
        hasGoals: true,
      });
    }
  }

  const totalMembers = members.length;
  const averageProgressPercent =
    totalMembers > 0 ? Math.round(progressSum / totalMembers) : 0;

  return {
    teamDisplayName,
    filterLabel,
    focusedMemberName,
    totalMembers,
    totalGoals,
    totalTasks,
    completedTasks,
    averageProgressPercent,
    rows,
  };
}
