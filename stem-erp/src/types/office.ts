import type { DeliveryGroup, TaskStatus, UserRole } from "@prisma/client";

export type OfficeMemberStatus = "WORKING" | "OVERDUE" | "IDLE";

export type OfficeTaskRole = "A" | "R" | "C" | "I";

export type PixelSkinTone =
  | "skin_1"
  | "skin_2"
  | "skin_3"
  | "skin_4"
  | "skin_5"
  | "skin_6";

export type PixelAvatarHairStyle =
  | "short"
  | "spiky"
  | "bob"
  | "ponytail"
  | "curly"
  | "long_straight"
  | "long_wavy"
  | "long_curly"
  | "twin_tails"
  | "braids"
  | "bun"
  | "side_swept"
  | "undercut"
  | "afro"
  | "long_ponytail"
  | "half_up"
  | "dreads"
  | "bald";

export type PixelAvatarHairTone =
  | "black"
  | "brown"
  | "blonde"
  | "ginger"
  | "primary"
  | "purple"
  | "magenta"
  | "success";

export type PixelAvatarOutfitTone =
  | "primary"
  | "success"
  | "warning"
  | "purple"
  | "magenta"
  | "peach"
  | "chart-4";

export type PixelEyewearId =
  | "none"
  | "round_glasses"
  | "square_glasses"
  | "safety_shades"
  | "aviator_shades"
  | "welding_goggles"
  | "vr_visor";

export type PixelHeadgearId =
  | "none"
  | "beanie"
  | "sport_visor"
  | "hair_bow"
  | "headband"
  | "team_cap"
  | "forehead_goggles"
  | "pit_headset"
  | "studio_headphones"
  | "racing_helmet"
  | "champion_helmet";

export type PixelUniformId =
  | "standard"
  | "sponsor_polo"
  | "mechanic_vest"
  | "lab_coat"
  | "engineering_shirt"
  | "bomber_jacket"
  | "pitch_blazer"
  | "team_hoodie"
  | "retro_racing"
  | "paddock_jacket"
  | "pilot_suit";

export type PixelWeeklyHighlightId = "none" | "crown" | "star";

export type RareWardrobeItemId =
  | "vr_visor"
  | "racing_helmet"
  | "champion_helmet"
  | "retro_racing"
  | "paddock_jacket"
  | "pilot_suit";

export type WorkstationDeskLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface WorkstationDeskTierInfo {
  level: WorkstationDeskLevel;
  title: string;
  requiredMilestones: number;
  summary: string;
}

export interface SectorMilestoneProgressItemDTO {
  recurringMilestoneId: string;
  title: string;
  deliveryGroup: DeliveryGroup;
  isCompleted: boolean;
}

export interface DeskEvolutionProgressDTO {
  unlockedLevel: WorkstationDeskLevel;
  effectiveLevel: WorkstationDeskLevel;
  preferredLevel: WorkstationDeskLevel | null;
  currentTitle: string;
  completedMilestonesCount: number;
  totalConfiguredMilestones: number;
  isSuperAdminOverride: boolean;
  sectorMilestones: SectorMilestoneProgressItemDTO[];
}

export interface AvatarCustomizationDTO {
  skinTone: PixelSkinTone;
  hairStyle: PixelAvatarHairStyle;
  hairTone: PixelAvatarHairTone;
  eyewear: PixelEyewearId;
  headgear: PixelHeadgearId;
  uniform: PixelUniformId;
  outfitTone: PixelAvatarOutfitTone;
  weeklyHighlight: PixelWeeklyHighlightId;
  deskLevel?: WorkstationDeskLevel | null;
}

export interface WardrobeProgressDTO {
  seasonYear: number;
  totalEarnedPoints: number;
  spentPoints: number;
  availablePoints: number;
  level: number;
  nextLevelPoints: number | null;
  doneTasksCount: number;
  onTimeTasksCount: number;
  attendanceCount: number;
  weeklyPoints: number;
  isWeeklyHighlight: boolean;
  unlockedItemIds: string[];
  purchasedItemIds: RareWardrobeItemId[];
}

export interface OfficeTaskItemDTO {
  id: string;
  title: string;
  description: string | null;
  deliveryGroup: DeliveryGroup;
  startDate: string;
  endDate: string;
  status: TaskStatus;
  role: OfficeTaskRole;
  isOverdue: boolean;
  revision: number;
}

export interface OfficeMemberDTO {
  id: string;
  name: string;
  email: string;
  jobTitle: string | null;
  role: UserRole;
  deliveryGroup: DeliveryGroup | null;
  status: OfficeMemberStatus;
  activeTask: OfficeTaskItemDTO | null;
  activeTasksCount: number;
  todoTasksCount: number;
  doneTasksCount: number;
  overdueTasksCount: number;
  tasks: OfficeTaskItemDTO[];
  lastLoginAt: string | null;
  isCurrentUser: boolean;
  streakDays?: number;
  recentlyCompletedAt?: string | null;
  avatarConfig?: AvatarCustomizationDTO | null;
  isWeeklyHighlight?: boolean;
  deskLevel?: WorkstationDeskLevel;
  deskTitle?: string;
}

export interface OfficeSummaryDTO {
  totalMembers: number;
  workingCount: number;
  overdueCount: number;
  idleCount: number;
  totalInProgressTasks: number;
  totalDoneTasks: number;
}

export type OfficeAttendanceRecordStatus = "PRESENT" | "JUSTIFIED_ABSENCE";

export interface OfficeAttendanceDTO {
  id: string;
  userId: string;
  userName: string;
  deliveryGroup: DeliveryGroup | null;
  jobTitle: string | null;
  date: string; // YYYY-MM-DD
  status?: OfficeAttendanceRecordStatus;
  checkedAt: string; // ISO
  notes: string | null;
  justifiedByName?: string | null;
  justifiedAt?: string | null;
}

export interface OfficePokeDTO {
  id: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  createdAt: string;
}

export interface OfficeSnapshotDTO {
  teamId: string;
  teamName: string;
  currentUserId: string;
  canAccessTasks: boolean;
  canMarkAttendance?: boolean;
  hasMarkedAttendanceToday?: boolean;
  todayIso?: string;
  attendances?: OfficeAttendanceDTO[];
  generatedAt: string;
  members: OfficeMemberDTO[];
  summary: OfficeSummaryDTO;
  currentUserWardrobe?: WardrobeProgressDTO | null;
  currentUserDeskProgress?: DeskEvolutionProgressDTO | null;
  canEditWardrobe?: boolean;
  canPokeMembers?: boolean;
  pendingPokes?: OfficePokeDTO[];
  weeklyHighlightMemberId?: string | null;
}
