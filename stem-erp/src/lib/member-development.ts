import type { DevelopmentLevel, UserRole } from "@prisma/client";
import type {
  DevelopmentGoalDTO,
  DevelopmentLevelKey,
  DevelopmentLevelProgressDTO,
  DevelopmentOverviewStatsDTO,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";

export const DEVELOPMENT_LEVEL_ORDER: readonly DevelopmentLevelKey[] = [
  "INTRODUCTION",
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
] as const;

export interface DevelopmentLevelMeta {
  key: DevelopmentLevelKey;
  label: string;
  shortLabel: string;
  order: number;
}

export const DEVELOPMENT_LEVEL_META: Record<
  DevelopmentLevelKey,
  DevelopmentLevelMeta
> = {
  INTRODUCTION: {
    key: "INTRODUCTION",
    label: "Introdução",
    shortLabel: "Introdução",
    order: 0,
  },
  BEGINNER: {
    key: "BEGINNER",
    label: "Inicial",
    shortLabel: "Inicial",
    order: 1,
  },
  INTERMEDIATE: {
    key: "INTERMEDIATE",
    label: "Intermediário",
    shortLabel: "Intermediário",
    order: 2,
  },
  ADVANCED: {
    key: "ADVANCED",
    label: "Avançado",
    shortLabel: "Avançado",
    order: 3,
  },
};

export function getDevelopmentLevelLabel(level: DevelopmentLevelKey): string {
  return DEVELOPMENT_LEVEL_META[level]?.label ?? "Introdução";
}

export function getDevelopmentLevelOrder(level: DevelopmentLevelKey): number {
  return DEVELOPMENT_LEVEL_META[level]?.order ?? 0;
}

export function getNextDevelopmentLevel(
  level: DevelopmentLevelKey
): DevelopmentLevelKey | null {
  const idx = DEVELOPMENT_LEVEL_ORDER.indexOf(level);
  if (idx < 0 || idx >= DEVELOPMENT_LEVEL_ORDER.length - 1) {
    return null;
  }
  return DEVELOPMENT_LEVEL_ORDER[idx + 1];
}

export function canManageMemberDevelopment(role: UserRole): boolean {
  return (
    role === "SUPER_ADMIN" ||
    role === "TEAM_COACH" ||
    role === "TEAM_LEAD"
  );
}

export interface GoalProgressCalculationInput {
  level: DevelopmentLevel;
  tasks: ReadonlyArray<{ isCompleted: boolean }>;
}

export interface ComputedMemberProgression {
  currentLevel: DevelopmentLevelKey;
  nextLevel: DevelopmentLevelKey | null;
  hasCompletedAllLevels: boolean;
  levels: DevelopmentLevelProgressDTO[];
  currentLevelProgressPercent: number;
  currentLevelCompletedTasks: number;
  currentLevelTotalTasks: number;
  totalGoals: number;
  totalTasks: number;
  completedTasks: number;
  overallProgressPercent: number;
}

/**
 * Calcula automaticamente o nível atual do membro com base na conclusão de 100%
 * das tarefas cadastradas em cada nível (Introdução -> Inicial -> Intermediário -> Avançado).
 * Um nível só é considerado concluído quando possui ao menos 1 tarefa cadastrada e todas concluídas,
 * e o integrante só avança para o nível seguinte quando concluir pelo menos 1 tarefa nele
 * (evitando exibir "0%" de um nível ainda não iniciado).
 */
export function computeMemberDevelopmentProgression(
  goals: ReadonlyArray<GoalProgressCalculationInput>
): ComputedMemberProgression {
  const byLevel = new Map<
    DevelopmentLevelKey,
    {
      totalGoals: number;
      completedGoals: number;
      totalTasks: number;
      completedTasks: number;
    }
  >();

  for (const level of DEVELOPMENT_LEVEL_ORDER) {
    byLevel.set(level, {
      totalGoals: 0,
      completedGoals: 0,
      totalTasks: 0,
      completedTasks: 0,
    });
  }

  for (const goal of goals) {
    const bucket = byLevel.get(goal.level);
    if (!bucket) continue;

    const goalTotal = goal.tasks.length;
    const goalCompleted = goal.tasks.filter((t) => t.isCompleted).length;
    bucket.totalGoals += 1;
    bucket.totalTasks += goalTotal;
    bucket.completedTasks += goalCompleted;
    if (goalTotal > 0 && goalCompleted === goalTotal) {
      bucket.completedGoals += 1;
    }
  }

  let currentLevelIndex = 0;
  let unlockedMaxIndex = 0;
  let hasCompletedAllLevels = false;

  for (let i = 0; i < DEVELOPMENT_LEVEL_ORDER.length; i += 1) {
    const levelKey = DEVELOPMENT_LEVEL_ORDER[i];
    const bucket = byLevel.get(levelKey)!;
    const isLevelCompleted =
      bucket.totalTasks > 0 && bucket.completedTasks === bucket.totalTasks;

    if (isLevelCompleted) {
      if (i < DEVELOPMENT_LEVEL_ORDER.length - 1) {
        unlockedMaxIndex = i + 1;
        const nextBucket = byLevel.get(DEVELOPMENT_LEVEL_ORDER[i + 1])!;
        if (nextBucket.completedTasks > 0) {
          currentLevelIndex = i + 1;
        } else {
          currentLevelIndex = i;
          break;
        }
      } else {
        unlockedMaxIndex = i;
        currentLevelIndex = i;
        hasCompletedAllLevels = true;
      }
    } else {
      currentLevelIndex = i;
      break;
    }
  }

  const currentLevel = DEVELOPMENT_LEVEL_ORDER[currentLevelIndex];
  const nextLevel = hasCompletedAllLevels
    ? null
    : getNextDevelopmentLevel(currentLevel);

  const levels: DevelopmentLevelProgressDTO[] = DEVELOPMENT_LEVEL_ORDER.map(
    (levelKey, index) => {
      const bucket = byLevel.get(levelKey)!;
      const progressPercent =
        bucket.totalTasks > 0
          ? Math.round((bucket.completedTasks / bucket.totalTasks) * 100)
          : 0;
      const isLevelCompleted =
        bucket.totalTasks > 0 && bucket.completedTasks === bucket.totalTasks;

      return {
        level: levelKey,
        label: DEVELOPMENT_LEVEL_META[levelKey].label,
        order: index,
        totalGoals: bucket.totalGoals,
        completedGoals: bucket.completedGoals,
        totalTasks: bucket.totalTasks,
        completedTasks: bucket.completedTasks,
        progressPercent,
        isLevelCompleted,
        isCurrentLevel: levelKey === currentLevel,
        isUnlocked: index <= unlockedMaxIndex,
      };
    }
  );

  const currentBucket = byLevel.get(currentLevel)!;
  const currentLevelProgressPercent =
    currentBucket.totalTasks > 0
      ? Math.round(
          (currentBucket.completedTasks / currentBucket.totalTasks) * 100
        )
      : 0;

  let totalGoals = 0;
  let totalTasks = 0;
  let completedTasks = 0;
  for (const bucket of byLevel.values()) {
    totalGoals += bucket.totalGoals;
    totalTasks += bucket.totalTasks;
    completedTasks += bucket.completedTasks;
  }

  const overallProgressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    currentLevel,
    nextLevel,
    hasCompletedAllLevels,
    levels,
    currentLevelProgressPercent,
    currentLevelCompletedTasks: currentBucket.completedTasks,
    currentLevelTotalTasks: currentBucket.totalTasks,
    totalGoals,
    totalTasks,
    completedTasks,
    overallProgressPercent,
  };
}

export function computeGoalProgress(
  tasks: ReadonlyArray<{ isCompleted: boolean }>
): {
  totalTasks: number;
  completedTasks: number;
  progressPercent: number;
  isCompleted: boolean;
} {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.isCompleted).length;
  const progressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const isCompleted = totalTasks > 0 && completedTasks === totalTasks;

  return {
    totalTasks,
    completedTasks,
    progressPercent,
    isCompleted,
  };
}

export function computeDevelopmentOverviewStats(
  members: ReadonlyArray<MemberDevelopmentSummaryDTO>
): DevelopmentOverviewStatsDTO {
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

  for (const member of members) {
    levelCounts[member.currentLevel] += 1;
    totalGoals += member.totalGoals;
    totalTasks += member.totalTasks;
    completedTasks += member.completedTasks;
    progressSum += member.currentLevelProgressPercent;
  }

  const averageProgressPercent =
    members.length > 0 ? Math.round(progressSum / members.length) : 0;

  return {
    totalMembers: members.length,
    totalGoals,
    totalTasks,
    completedTasks,
    averageProgressPercent,
    levelCounts,
  };
}

export function filterGoalsByLevel(
  goals: ReadonlyArray<DevelopmentGoalDTO>,
  level: DevelopmentLevelKey
): DevelopmentGoalDTO[] {
  return goals.filter((goal) => goal.level === level);
}
