import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildMemberBirthdaysForYear,
  buildMonthlyCalendarBuckets,
  isValidIsoCalendarDate,
  projectAnnualDateToYear,
} from "../post-schedule-utils";

describe("post-schedule-utils", () => {
  it("valida datas calendário YYYY-MM-DD reais e rejeita datas impossíveis", () => {
    assert.equal(isValidIsoCalendarDate("2024-02-29"), true);
    assert.equal(isValidIsoCalendarDate("2026-02-29"), false);
    assert.equal(isValidIsoCalendarDate("2026-13-01"), false);
    assert.equal(isValidIsoCalendarDate("21/04/2026"), false);
  });

  it("projeta 29/02 para 28/02 em anos não bissextos e mantém 29/02 em anos bissextos", () => {
    assert.equal(projectAnnualDateToYear("2004-02-29", 2026), "2026-02-28");
    assert.equal(projectAnnualDateToYear("2004-02-29", 2028), "2028-02-29");
    assert.equal(projectAnnualDateToYear("2005-07-14", 2026), "2026-07-14");
  });

  it("exclui SUPER_ADMIN, inativos e membros sem data de aniversário", () => {
    const birthdays = buildMemberBirthdaysForYear(
      [
        {
          id: "u-super",
          name: "Super Admin",
          role: "SUPER_ADMIN",
          isActive: true,
          birthDate: "1990-05-10",
          deliveryGroup: null,
        },
        {
          id: "u-inactive",
          name: "Ex Membro",
          role: "TEAM_LEAD",
          isActive: false,
          birthDate: "2006-05-11",
          deliveryGroup: null,
        },
        {
          id: "u-null",
          name: "Sem Data",
          role: "TEAM_LEAD",
          isActive: true,
          birthDate: null,
          deliveryGroup: null,
        },
        {
          id: "u-active",
          name: "Ana Clara",
          role: "TEAM_LEAD",
          isActive: true,
          birthDate: "2008-05-15",
          deliveryGroup: "MARKETING_SPONSOR",
        },
      ],
      2026
    );

    assert.equal(birthdays.length, 1);
    assert.equal(birthdays[0].userId, "u-active");
    assert.equal(birthdays[0].memberName, "Ana Clara");
    assert.equal(birthdays[0].date, "2026-05-15");
  });

  it("monta matriz mensal múltipla de 7 agregando feriados, aniversários e posts no dia exato", () => {
    const buckets = buildMonthlyCalendarBuckets({
      year: 2026,
      month: 3, // Abril (0-based)
      todayIso: "2026-04-21",
      nationalHolidays: [
        { id: "h1", name: "Tiradentes", date: "2026-04-21", kind: "NATIONAL" },
      ],
      customHolidays: [
        {
          id: "c1",
          teamId: "t1",
          name: "Aniversário da Escola",
          date: "2020-04-21",
          projectedDate: "2026-04-21",
          isRecurring: true,
          notes: null,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      birthdays: [
        {
          userId: "u1",
          memberName: "Lucas",
          date: "2026-04-21",
          deliveryGroup: "MARKETING_SPONSOR",
        },
      ],
      posts: [
        {
          id: "p1",
          teamId: "t1",
          season: "2025/2026",
          title: "Reels de Tiradentes",
          description: null,
          scheduledDate: "2026-04-21",
          scheduledTime: "18:00",
          channel: "INSTAGRAM",
          format: "REELS_SHORT",
          status: "SCHEDULED",
          assigneeId: "u1",
          assigneeName: "Lucas",
          referenceUrl: null,
          createdById: "u1",
          createdAt: "2026-04-01T00:00:00.000Z",
          updatedAt: "2026-04-01T00:00:00.000Z",
        },
      ],
    });

    assert.equal(buckets.length % 7, 0);
    const april21 = buckets.find((b) => b.date === "2026-04-21");
    assert.ok(april21);
    assert.equal(april21.isToday, true);
    assert.equal(april21.nationalHolidays.length, 1);
    assert.equal(april21.customHolidays.length, 1);
    assert.equal(april21.birthdays.length, 1);
    assert.equal(april21.posts.length, 1);
  });
});
