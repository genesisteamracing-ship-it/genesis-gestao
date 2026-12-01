import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeMemberWeeklyScore,
  computeWardrobeProgress,
  getLevelFromPoints,
  getLockedItemsInConfig,
  purchaseWardrobeItemSchema,
  resolveWeeklyHighlightWinner,
  saveAvatarConfigSchema,
  type MemberActivityForPoints,
} from "@/lib/avatar-wardrobe";
import type { AvatarCustomizationDTO } from "@/types/office";

function makeBaseConfig(
  overrides: Partial<AvatarCustomizationDTO> = {}
): AvatarCustomizationDTO {
  return {
    skinTone: "skin_3",
    hairStyle: "short",
    hairTone: "brown",
    eyewear: "none",
    headgear: "none",
    uniform: "standard",
    outfitTone: "primary",
    weeklyHighlight: "none",
    ...overrides,
  };
}

describe("avatar-wardrobe pure rules", () => {
  it("calcula pontos da temporada, níveis e saldo disponível sem reduzir nível após compras", () => {
    const activity: MemberActivityForPoints = {
      userId: "u1",
      doneTasks: [
        { endDateIso: "2026-11-28", completedDateIso: "2026-11-27" }, // +30
        { endDateIso: "2026-11-29", completedDateIso: "2026-11-29" }, // +30
        { endDateIso: "2026-11-20", completedDateIso: "2026-11-22" }, // +20 (atrasada)
        { endDateIso: "2026-12-01", completedDateIso: "2026-11-30" }, // +30
        { endDateIso: "2026-12-02", completedDateIso: "2026-12-01" }, // +30
      ], // total tasks = 140 pts (5 done, 4 on-time)
      presentAttendanceDatesIso: [
        "2026-11-25",
        "2026-11-26",
        "2026-11-27",
        "2026-11-30",
        "2026-12-01",
      ], // +50 pts
      streakDays: 2,
      purchasedItems: [{ itemId: "racing_helmet", costPoints: 120 }],
    };

    const weekly = computeMemberWeeklyScore(activity, "2026-12-01");
    const progress = computeWardrobeProgress(activity, 2026, weekly, false);

    assert.equal(progress.totalEarnedPoints, 190);
    assert.equal(progress.spentPoints, 120);
    assert.equal(progress.availablePoints, 70);
    assert.equal(progress.level, 3); // 190 >= 140 (Nível 3 mantido mesmo após gastar 120 pts)
    assert.equal(progress.nextLevelPoints, 240);
    assert.equal(progress.doneTasksCount, 5);
    assert.equal(progress.onTimeTasksCount, 4);
    assert.equal(progress.attendanceCount, 5);

    // Itens liberados por conquistas + compra do capacete
    assert.ok(progress.unlockedItemIds.includes("eyewear:safety_shades"));
    assert.ok(progress.unlockedItemIds.includes("headgear:team_cap"));
    assert.ok(progress.unlockedItemIds.includes("headgear:pit_headset"));
    assert.ok(progress.unlockedItemIds.includes("headgear:racing_helmet"));
    assert.ok(progress.unlockedItemIds.includes("uniform:engineering_shirt"));
    assert.ok(progress.unlockedItemIds.includes("uniform:team_hoodie"));

    // Item raro ainda não comprado e destaque semanal sem título permanecem bloqueados
    assert.equal(progress.unlockedItemIds.includes("uniform:pilot_suit"), false);
    assert.equal(progress.unlockedItemIds.includes("weeklyHighlight:crown"), false);
  });

  it("identifica itens bloqueados em uma configuração de avatar", () => {
    const beginner: MemberActivityForPoints = {
      userId: "u-new",
      doneTasks: [],
      presentAttendanceDatesIso: [],
      streakDays: 0,
      purchasedItems: [],
    };
    const weekly = computeMemberWeeklyScore(beginner, "2026-12-01");
    const progress = computeWardrobeProgress(beginner, 2026, weekly, false);

    assert.equal(getLockedItemsInConfig(makeBaseConfig(), progress).length, 0);

    const locked = getLockedItemsInConfig(
      makeBaseConfig({
        eyewear: "safety_shades",
        headgear: "racing_helmet",
        uniform: "pilot_suit",
        weeklyHighlight: "crown",
      }),
      progress
    );

    assert.equal(locked.length, 4);
    assert.deepEqual(
      locked.map((item) => item.id),
      [
        "eyewear:safety_shades",
        "headgear:racing_helmet",
        "uniform:pilot_suit",
        "weeklyHighlight:crown",
      ]
    );
  });

  it("calcula Destaque da Semana automaticamente com desempate determinístico e null sem atividade", () => {
    const empty = resolveWeeklyHighlightWinner(
      [
        {
          userId: "u1",
          doneTasks: [],
          presentAttendanceDatesIso: [],
          streakDays: 0,
          purchasedItems: [],
        },
      ],
      "2026-12-01"
    );
    assert.equal(empty.winnerUserId, null);

    // Empate em pontos semanais (30 pts cada): u2 vence por ter entrega no prazo (1 vs 0)
    const tie = resolveWeeklyHighlightWinner(
      [
        {
          userId: "u1",
          doneTasks: [
            { endDateIso: "2026-11-28", completedDateIso: "2026-11-30" }, // +20 (atrasada)
          ],
          presentAttendanceDatesIso: ["2026-12-01"], // +10 -> total 30
          streakDays: 3,
          purchasedItems: [],
        },
        {
          userId: "u2",
          doneTasks: [
            { endDateIso: "2026-12-02", completedDateIso: "2026-12-01" }, // +30 (no prazo)
          ],
          presentAttendanceDatesIso: [],
          streakDays: 1,
          purchasedItems: [],
        },
      ],
      "2026-12-01"
    );

    assert.equal(tie.winnerUserId, "u2");
  });

  it("valida schemas Zod para salvamento e compra de itens raros", () => {
    assert.equal(saveAvatarConfigSchema.safeParse(makeBaseConfig()).success, true);
    assert.equal(
      saveAvatarConfigSchema.safeParse({
        ...makeBaseConfig(),
        skinTone: "invalid_skin",
      }).success,
      false
    );

    assert.equal(
      purchaseWardrobeItemSchema.safeParse({ itemId: "racing_helmet" }).success,
      true
    );
    assert.equal(
      purchaseWardrobeItemSchema.safeParse({ itemId: "pilot_suit" }).success,
      true
    );
    assert.equal(
      purchaseWardrobeItemSchema.safeParse({ itemId: "team_cap" }).success,
      false
    );
    assert.equal(getLevelFromPoints(360).level, 5);
    assert.equal(getLevelFromPoints(360).nextLevelPoints, null);
  });
});
