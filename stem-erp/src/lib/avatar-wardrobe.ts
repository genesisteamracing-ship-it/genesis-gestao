import { z } from "zod";
import type {
  AvatarCustomizationDTO,
  PixelAvatarHairStyle,
  PixelAvatarHairTone,
  PixelAvatarOutfitTone,
  PixelEyewearId,
  PixelHeadgearId,
  PixelSkinTone,
  PixelUniformId,
  PixelWeeklyHighlightId,
  RareWardrobeItemId,
  WardrobeProgressDTO,
} from "@/types/office";

export const SKIN_TONE_VALUES: readonly PixelSkinTone[] = [
  "skin_1",
  "skin_2",
  "skin_3",
  "skin_4",
  "skin_5",
  "skin_6",
] as const;

export const HAIR_STYLE_VALUES: readonly PixelAvatarHairStyle[] = [
  "short",
  "spiky",
  "bob",
  "ponytail",
  "curly",
  "long_straight",
  "long_wavy",
  "long_curly",
  "twin_tails",
  "braids",
  "bun",
  "bald",
] as const;

export const HAIR_TONE_VALUES: readonly PixelAvatarHairTone[] = [
  "black",
  "brown",
  "blonde",
  "ginger",
  "primary",
  "purple",
  "magenta",
  "success",
] as const;

export const OUTFIT_TONE_VALUES: readonly PixelAvatarOutfitTone[] = [
  "primary",
  "success",
  "warning",
  "purple",
  "magenta",
  "peach",
  "chart-4",
] as const;

export const EYEWEAR_VALUES: readonly PixelEyewearId[] = [
  "none",
  "safety_shades",
] as const;

export const HEADGEAR_VALUES: readonly PixelHeadgearId[] = [
  "none",
  "team_cap",
  "pit_headset",
  "racing_helmet",
] as const;

export const UNIFORM_VALUES: readonly PixelUniformId[] = [
  "standard",
  "engineering_shirt",
  "team_hoodie",
  "pilot_suit",
] as const;

export const WEEKLY_HIGHLIGHT_VALUES: readonly PixelWeeklyHighlightId[] = [
  "none",
  "crown",
  "star",
] as const;

export const RARE_ITEM_VALUES: readonly RareWardrobeItemId[] = [
  "racing_helmet",
  "pilot_suit",
] as const;

export const WARDROBE_POINTS_RULES = {
  TASK_DONE: 20,
  TASK_ON_TIME_BONUS: 10,
  ATTENDANCE_PRESENT: 10,
} as const;

export const LEVEL_THRESHOLDS: ReadonlyArray<{ level: number; minPoints: number }> = [
  { level: 1, minPoints: 0 },
  { level: 2, minPoints: 60 },
  { level: 3, minPoints: 140 },
  { level: 4, minPoints: 240 },
  { level: 5, minPoints: 360 },
];

export type WardrobeUnlockMode = "FREE" | "MILESTONE" | "PURCHASE" | "WEEKLY_HIGHLIGHT";

export type WardrobeItemCategory = "eyewear" | "headgear" | "uniform" | "weeklyHighlight";

export interface WardrobeCatalogItem {
  id: string;
  category: WardrobeItemCategory;
  label: string;
  unlockMode: WardrobeUnlockMode;
  costPoints?: number;
  requirementLabel: string;
}

export const WARDROBE_CATALOG: readonly WardrobeCatalogItem[] = [
  {
    id: "eyewear:none",
    category: "eyewear",
    label: "Sem óculos",
    unlockMode: "FREE",
    requirementLabel: "Liberado",
  },
  {
    id: "eyewear:safety_shades",
    category: "eyewear",
    label: "Óculos de Proteção",
    unlockMode: "MILESTONE",
    requirementLabel: "2 entregas no prazo ou Nível 2",
  },
  {
    id: "headgear:none",
    category: "headgear",
    label: "Sem acessório",
    unlockMode: "FREE",
    requirementLabel: "Liberado",
  },
  {
    id: "headgear:team_cap",
    category: "headgear",
    label: "Boné da Equipe",
    unlockMode: "MILESTONE",
    requirementLabel: "3 presenças ou Nível 2",
  },
  {
    id: "headgear:pit_headset",
    category: "headgear",
    label: "Headset Pit-Wall",
    unlockMode: "MILESTONE",
    requirementLabel: "5 tarefas concluídas ou Nível 3",
  },
  {
    id: "headgear:racing_helmet",
    category: "headgear",
    label: "Capacete de Corrida",
    unlockMode: "PURCHASE",
    costPoints: 120,
    requirementLabel: "Item raro • 120 pts",
  },
  {
    id: "uniform:standard",
    category: "uniform",
    label: "Camisa da Equipe",
    unlockMode: "FREE",
    requirementLabel: "Liberado",
  },
  {
    id: "uniform:engineering_shirt",
    category: "uniform",
    label: "Camisa de Engenharia",
    unlockMode: "MILESTONE",
    requirementLabel: "3 entregas no prazo ou Nível 3",
  },
  {
    id: "uniform:team_hoodie",
    category: "uniform",
    label: "Moletom da Equipe",
    unlockMode: "MILESTONE",
    requirementLabel: "5 presenças ou Nível 4",
  },
  {
    id: "uniform:pilot_suit",
    category: "uniform",
    label: "Macacão de Piloto",
    unlockMode: "PURCHASE",
    costPoints: 150,
    requirementLabel: "Item raro • 150 pts",
  },
  {
    id: "weeklyHighlight:none",
    category: "weeklyHighlight",
    label: "Nenhum",
    unlockMode: "FREE",
    requirementLabel: "Liberado",
  },
  {
    id: "weeklyHighlight:crown",
    category: "weeklyHighlight",
    label: "Coroa Discreta",
    unlockMode: "WEEKLY_HIGHLIGHT",
    requirementLabel: "Destaque da Semana",
  },
  {
    id: "weeklyHighlight:star",
    category: "weeklyHighlight",
    label: "Estrela Discreta",
    unlockMode: "WEEKLY_HIGHLIGHT",
    requirementLabel: "Destaque da Semana",
  },
] as const;

export const RARE_ITEM_COSTS: Record<RareWardrobeItemId, number> = {
  racing_helmet: 120,
  pilot_suit: 150,
};

export const SKIN_TONE_OPTIONS: ReadonlyArray<{
  id: PixelSkinTone;
  label: string;
  cssVar: string;
}> = [
  { id: "skin_1", label: "Tom 1", cssVar: "var(--avatar-skin-1)" },
  { id: "skin_2", label: "Tom 2", cssVar: "var(--avatar-skin-2)" },
  { id: "skin_3", label: "Tom 3", cssVar: "var(--avatar-skin-3)" },
  { id: "skin_4", label: "Tom 4", cssVar: "var(--avatar-skin-4)" },
  { id: "skin_5", label: "Tom 5", cssVar: "var(--avatar-skin-5)" },
  { id: "skin_6", label: "Tom 6", cssVar: "var(--avatar-skin-6)" },
];

export const HAIR_STYLE_OPTIONS: ReadonlyArray<{
  id: PixelAvatarHairStyle;
  label: string;
}> = [
  { id: "short", label: "Curto" },
  { id: "spiky", label: "Espetado" },
  { id: "bob", label: "Médio" },
  { id: "ponytail", label: "Rabo de Cavalo" },
  { id: "curly", label: "Cacheado" },
  { id: "long_straight", label: "Longo Liso" },
  { id: "long_wavy", label: "Longo Ondulado" },
  { id: "long_curly", label: "Longo Cacheado" },
  { id: "twin_tails", label: "Maria-Chiquinha" },
  { id: "braids", label: "Tranças Longas" },
  { id: "bun", label: "Coque Alto" },
  { id: "bald", label: "Raspado" },
];

export const HAIR_TONE_OPTIONS: ReadonlyArray<{
  id: PixelAvatarHairTone;
  label: string;
  cssVar: string;
}> = [
  { id: "black", label: "Preto", cssVar: "var(--avatar-hair-black)" },
  { id: "brown", label: "Castanho", cssVar: "var(--avatar-hair-brown)" },
  { id: "blonde", label: "Loiro", cssVar: "var(--avatar-hair-blonde)" },
  { id: "ginger", label: "Ruivo", cssVar: "var(--avatar-hair-ginger)" },
  { id: "primary", label: "Azul", cssVar: "var(--primary)" },
  { id: "purple", label: "Roxo", cssVar: "var(--purple)" },
  { id: "magenta", label: "Magenta", cssVar: "var(--magenta)" },
  { id: "success", label: "Esmeralda", cssVar: "var(--success)" },
];

export const OUTFIT_TONE_OPTIONS: ReadonlyArray<{
  id: PixelAvatarOutfitTone;
  label: string;
  cssVar: string;
}> = [
  { id: "primary", label: "Azul", cssVar: "var(--primary)" },
  { id: "success", label: "Verde", cssVar: "var(--success)" },
  { id: "warning", label: "Laranja", cssVar: "var(--warning)" },
  { id: "purple", label: "Roxo", cssVar: "var(--purple)" },
  { id: "magenta", label: "Magenta", cssVar: "var(--magenta)" },
  { id: "peach", label: "Coral", cssVar: "var(--peach)" },
  { id: "chart-4", label: "Índigo", cssVar: "var(--chart-4)" },
];

export const saveAvatarConfigSchema = z.object({
  skinTone: z.enum(SKIN_TONE_VALUES as [PixelSkinTone, ...PixelSkinTone[]]),
  hairStyle: z.enum(
    HAIR_STYLE_VALUES as [PixelAvatarHairStyle, ...PixelAvatarHairStyle[]]
  ),
  hairTone: z.enum(
    HAIR_TONE_VALUES as [PixelAvatarHairTone, ...PixelAvatarHairTone[]]
  ),
  eyewear: z.enum(EYEWEAR_VALUES as [PixelEyewearId, ...PixelEyewearId[]]),
  headgear: z.enum(HEADGEAR_VALUES as [PixelHeadgearId, ...PixelHeadgearId[]]),
  uniform: z.enum(UNIFORM_VALUES as [PixelUniformId, ...PixelUniformId[]]),
  outfitTone: z.enum(
    OUTFIT_TONE_VALUES as [PixelAvatarOutfitTone, ...PixelAvatarOutfitTone[]]
  ),
  weeklyHighlight: z.enum(
    WEEKLY_HIGHLIGHT_VALUES as [
      PixelWeeklyHighlightId,
      ...PixelWeeklyHighlightId[],
    ]
  ),
  deskLevel: z
    .union([
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
      z.literal(6),
      z.literal(7),
    ])
    .nullable()
    .optional(),
});

export const purchaseWardrobeItemSchema = z.object({
  itemId: z.enum(RARE_ITEM_VALUES as [RareWardrobeItemId, ...RareWardrobeItemId[]]),
});

export interface MemberActivityForPoints {
  userId: string;
  doneTasks: Array<{
    endDateIso: string;
    completedDateIso: string;
  }>;
  presentAttendanceDatesIso: string[];
  streakDays: number;
  purchasedItems: Array<{
    itemId: string;
    costPoints: number;
  }>;
}

export function getLevelFromPoints(totalEarnedPoints: number): {
  level: number;
  nextLevelPoints: number | null;
} {
  let currentLevel = 1;
  let nextLevelPoints: number | null = null;

  for (let idx = 0; idx < LEVEL_THRESHOLDS.length; idx += 1) {
    const tier = LEVEL_THRESHOLDS[idx];
    if (totalEarnedPoints >= tier.minPoints) {
      currentLevel = tier.level;
      const next = LEVEL_THRESHOLDS[idx + 1];
      nextLevelPoints = next ? next.minPoints : null;
    }
  }

  return { level: currentLevel, nextLevelPoints };
}

function getIsoDateDaysAgo(referenceIso: string, daysAgo: number): string {
  const [year, month, day] = referenceIso.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day - daysAgo));
  return dt.toISOString().slice(0, 10);
}

export interface MemberWeeklyScore {
  userId: string;
  weeklyPoints: number;
  weeklyOnTimeTasks: number;
  weeklyAttendances: number;
  streakDays: number;
}

export function computeMemberWeeklyScore(
  activity: MemberActivityForPoints,
  todayIso: string
): MemberWeeklyScore {
  const windowStartIso = getIsoDateDaysAgo(todayIso, 6);

  let weeklyPoints = 0;
  let weeklyOnTimeTasks = 0;

  for (const task of activity.doneTasks) {
    if (task.completedDateIso >= windowStartIso && task.completedDateIso <= todayIso) {
      weeklyPoints += WARDROBE_POINTS_RULES.TASK_DONE;
      if (task.completedDateIso <= task.endDateIso) {
        weeklyPoints += WARDROBE_POINTS_RULES.TASK_ON_TIME_BONUS;
        weeklyOnTimeTasks += 1;
      }
    }
  }

  let weeklyAttendances = 0;
  for (const dateIso of activity.presentAttendanceDatesIso) {
    if (dateIso >= windowStartIso && dateIso <= todayIso) {
      weeklyPoints += WARDROBE_POINTS_RULES.ATTENDANCE_PRESENT;
      weeklyAttendances += 1;
    }
  }

  return {
    userId: activity.userId,
    weeklyPoints,
    weeklyOnTimeTasks,
    weeklyAttendances,
    streakDays: activity.streakDays,
  };
}

export function resolveWeeklyHighlightWinner(
  activities: MemberActivityForPoints[],
  todayIso: string
): {
  winnerUserId: string | null;
  weeklyScoresByUserId: Map<string, MemberWeeklyScore>;
} {
  const weeklyScoresByUserId = new Map<string, MemberWeeklyScore>();
  const scored = activities.map((activity) => {
    const score = computeMemberWeeklyScore(activity, todayIso);
    weeklyScoresByUserId.set(activity.userId, score);
    return score;
  });

  const eligible = scored.filter((item) => item.weeklyPoints > 0);
  if (eligible.length === 0) {
    return { winnerUserId: null, weeklyScoresByUserId };
  }

  eligible.sort((a, b) => {
    if (b.weeklyPoints !== a.weeklyPoints) return b.weeklyPoints - a.weeklyPoints;
    if (b.weeklyOnTimeTasks !== a.weeklyOnTimeTasks) {
      return b.weeklyOnTimeTasks - a.weeklyOnTimeTasks;
    }
    if (b.weeklyAttendances !== a.weeklyAttendances) {
      return b.weeklyAttendances - a.weeklyAttendances;
    }
    if (b.streakDays !== a.streakDays) return b.streakDays - a.streakDays;
    return a.userId.localeCompare(b.userId);
  });

  return {
    winnerUserId: eligible[0]?.userId ?? null,
    weeklyScoresByUserId,
  };
}

export function computeWardrobeProgress(
  activity: MemberActivityForPoints,
  seasonYear: number,
  weeklyScore: MemberWeeklyScore,
  isWeeklyHighlight: boolean
): WardrobeProgressDTO {
  const doneTasksCount = activity.doneTasks.length;
  const onTimeTasksCount = activity.doneTasks.filter(
    (task) => task.completedDateIso <= task.endDateIso
  ).length;
  const attendanceCount = activity.presentAttendanceDatesIso.length;

  const totalEarnedPoints =
    doneTasksCount * WARDROBE_POINTS_RULES.TASK_DONE +
    onTimeTasksCount * WARDROBE_POINTS_RULES.TASK_ON_TIME_BONUS +
    attendanceCount * WARDROBE_POINTS_RULES.ATTENDANCE_PRESENT;

  const purchasedItemIds = activity.purchasedItems
    .map((item) => item.itemId)
    .filter((id): id is RareWardrobeItemId =>
      (RARE_ITEM_VALUES as readonly string[]).includes(id)
    );

  const spentPoints = activity.purchasedItems.reduce(
    (acc, item) => acc + Math.max(0, item.costPoints),
    0
  );
  const availablePoints = Math.max(0, totalEarnedPoints - spentPoints);
  const { level, nextLevelPoints } = getLevelFromPoints(totalEarnedPoints);

  const unlockedSet = new Set<string>([
    "eyewear:none",
    "headgear:none",
    "uniform:standard",
    "weeklyHighlight:none",
  ]);

  if (onTimeTasksCount >= 2 || level >= 2) {
    unlockedSet.add("eyewear:safety_shades");
  }
  if (attendanceCount >= 3 || level >= 2) {
    unlockedSet.add("headgear:team_cap");
  }
  if (doneTasksCount >= 5 || level >= 3) {
    unlockedSet.add("headgear:pit_headset");
  }
  if (onTimeTasksCount >= 3 || level >= 3) {
    unlockedSet.add("uniform:engineering_shirt");
  }
  if (attendanceCount >= 5 || level >= 4) {
    unlockedSet.add("uniform:team_hoodie");
  }

  if (purchasedItemIds.includes("racing_helmet")) {
    unlockedSet.add("headgear:racing_helmet");
  }
  if (purchasedItemIds.includes("pilot_suit")) {
    unlockedSet.add("uniform:pilot_suit");
  }

  if (isWeeklyHighlight) {
    unlockedSet.add("weeklyHighlight:crown");
    unlockedSet.add("weeklyHighlight:star");
  }

  return {
    seasonYear,
    totalEarnedPoints,
    spentPoints,
    availablePoints,
    level,
    nextLevelPoints,
    doneTasksCount,
    onTimeTasksCount,
    attendanceCount,
    weeklyPoints: weeklyScore.weeklyPoints,
    isWeeklyHighlight,
    unlockedItemIds: Array.from(unlockedSet),
    purchasedItemIds,
  };
}

export function getCatalogItemKey(
  category: WardrobeItemCategory,
  value: string
): string {
  return `${category}:${value}`;
}

export function getLockedItemsInConfig(
  config: AvatarCustomizationDTO,
  progress: WardrobeProgressDTO
): WardrobeCatalogItem[] {
  const unlocked = new Set(progress.unlockedItemIds);
  const keys = [
    getCatalogItemKey("eyewear", config.eyewear),
    getCatalogItemKey("headgear", config.headgear),
    getCatalogItemKey("uniform", config.uniform),
    getCatalogItemKey("weeklyHighlight", config.weeklyHighlight),
  ];

  const locked: WardrobeCatalogItem[] = [];
  for (const key of keys) {
    if (!unlocked.has(key)) {
      const found = WARDROBE_CATALOG.find((item) => item.id === key);
      if (found) locked.push(found);
    }
  }

  return locked;
}

export function sanitizeStoredAvatarConfig(
  raw: Partial<AvatarCustomizationDTO> | null | undefined,
  fallback: AvatarCustomizationDTO
): AvatarCustomizationDTO {
  if (!raw) return fallback;
  const parsed = saveAvatarConfigSchema.safeParse({
    skinTone: raw.skinTone ?? fallback.skinTone,
    hairStyle: raw.hairStyle ?? fallback.hairStyle,
    hairTone: raw.hairTone ?? fallback.hairTone,
    eyewear: raw.eyewear ?? fallback.eyewear,
    headgear: raw.headgear ?? fallback.headgear,
    uniform: raw.uniform ?? fallback.uniform,
    outfitTone: raw.outfitTone ?? fallback.outfitTone,
    weeklyHighlight: raw.weeklyHighlight ?? fallback.weeklyHighlight,
  });

  return parsed.success ? parsed.data : fallback;
}
