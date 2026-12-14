import type { DeliveryGroup, DevelopmentLevel, UserRole } from "@prisma/client";

export type DevelopmentLevelKey = DevelopmentLevel;

export interface DevelopmentTaskDTO {
  id: string;
  goalId: string;
  title: string;
  description: string | null;
  isCompleted: boolean;
  completedAt: string | null;
  completedById: string | null;
  completedByName: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface DevelopmentGoalDTO {
  id: string;
  teamId: string;
  memberId: string;
  level: DevelopmentLevelKey;
  title: string;
  description: string | null;
  dueDate: string | null;
  sortOrder: number;
  createdById: string | null;
  createdByName: string | null;
  tasks: DevelopmentTaskDTO[];
  totalTasks: number;
  completedTasks: number;
  progressPercent: number;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DevelopmentLevelProgressDTO {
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
  isUnlocked: boolean;
}

export interface MemberDevelopmentSummaryDTO {
  memberId: string;
  name: string;
  email: string;
  role: UserRole;
  deliveryGroup: DeliveryGroup | null;
  jobTitle: string | null;
  currentLevel: DevelopmentLevelKey;
  currentLevelLabel: string;
  nextLevel: DevelopmentLevelKey | null;
  nextLevelLabel: string | null;
  hasCompletedAllLevels: boolean;
  currentLevelProgressPercent: number;
  currentLevelCompletedTasks: number;
  currentLevelTotalTasks: number;
  totalGoals: number;
  totalTasks: number;
  completedTasks: number;
  overallProgressPercent: number;
  levels: DevelopmentLevelProgressDTO[];
  goals: DevelopmentGoalDTO[];
}

export interface DevelopmentOverviewStatsDTO {
  totalMembers: number;
  totalGoals: number;
  totalTasks: number;
  completedTasks: number;
  averageProgressPercent: number;
  levelCounts: Record<DevelopmentLevelKey, number>;
}

export interface MemberDevelopmentPageDataDTO {
  teamId: string;
  teamName: string;
  canManage: boolean;
  currentUserId: string;
  members: MemberDevelopmentSummaryDTO[];
  stats: DevelopmentOverviewStatsDTO;
}

export interface LevelProgressionResultDTO {
  memberId: string;
  previousLevel: DevelopmentLevelKey;
  currentLevel: DevelopmentLevelKey;
  levelChanged: boolean;
  promoted: boolean;
  hasCompletedAllLevels: boolean;
}
