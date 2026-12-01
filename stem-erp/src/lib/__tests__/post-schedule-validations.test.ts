import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createCustomHolidaySchema,
  createScheduledPostSchema,
} from "../validations/post-schedule";
import {
  createMemberSchema,
  updateMemberAccessSchema,
} from "../validations/auth";

describe("post-schedule-validations", () => {
  it("valida criação de ScheduledPost com campos válidos e rejeita horário/URL inválidos", () => {
    const ok = createScheduledPostSchema.safeParse({
      title: "Teaser do Carro 2026",
      scheduledDate: "2026-05-10",
      scheduledTime: "19:30",
      channel: "INSTAGRAM",
      format: "REELS_SHORT",
      status: "SCHEDULED",
      assigneeId: "user-1",
      description: "Legenda oficial de lançamento",
      referenceUrl: "https://drive.google.com/file/d/123",
    });
    assert.equal(ok.success, true);

    const badTime = createScheduledPostSchema.safeParse({
      title: "Post com hora errada",
      scheduledDate: "2026-05-10",
      scheduledTime: "25:99",
      channel: "INSTAGRAM",
      format: "STORIES",
      status: "IDEA",
    });
    assert.equal(badTime.success, false);

    const badUrl = createScheduledPostSchema.safeParse({
      title: "Post com URL inválida",
      scheduledDate: "2026-05-10",
      channel: "LINKEDIN",
      format: "TEXT_ARTICLE",
      status: "IDEA",
      referenceUrl: "javascript:alert(1)",
    });
    assert.equal(badUrl.success, false);
  });

  it("valida criação de CustomHoliday", () => {
    const ok = createCustomHolidaySchema.safeParse({
      name: "Feriado Municipal",
      date: "2026-08-15",
      isRecurring: true,
      notes: "Preparar post comemorativo",
    });
    assert.equal(ok.success, true);

    const invalid = createCustomHolidaySchema.safeParse({
      name: "A",
      date: "2026-02-30",
      isRecurring: true,
    });
    assert.equal(invalid.success, false);
  });

  it("exige birthDate para usuários não-Superadmin e dispensa para SUPER_ADMIN", () => {
    const memberWithoutBirthDate = createMemberSchema.safeParse({
      name: "Maria Silva",
      email: "maria@genesis.com",
      password: "Password1",
      teamId: "team-1",
      role: "TEAM_LEAD",
      deliveryGroup: "MARKETING_SPONSOR",
      jobTitle: "Social Media",
      birthDate: "",
    });
    assert.equal(memberWithoutBirthDate.success, false);

    const memberWithValidBirthDate = createMemberSchema.safeParse({
      name: "Maria Silva",
      email: "maria@genesis.com",
      password: "Password1",
      teamId: "team-1",
      role: "TEAM_LEAD",
      deliveryGroup: "MARKETING_SPONSOR",
      jobTitle: "Social Media",
      birthDate: "2007-09-12",
    });
    assert.equal(memberWithValidBirthDate.success, true);

    const superAdminWithoutBirthDate = createMemberSchema.safeParse({
      name: "Admin Global",
      email: "admin@genesis.com",
      password: "Password1",
      teamId: "team-1",
      role: "SUPER_ADMIN",
      deliveryGroup: "PROJECT_MANAGEMENT",
      jobTitle: "Administrador",
      birthDate: null,
    });
    assert.equal(superAdminWithoutBirthDate.success, true);

    const editLegacyMemberMissingBirthDate = updateMemberAccessSchema.safeParse({
      userId: "user-legacy",
      name: "João Legacy",
      email: "joao@genesis.com",
      teamId: "team-1",
      role: "AUDITOR",
      deliveryGroup: "PROJECT_MANAGEMENT",
      jobTitle: "Auditor",
      birthDate: null,
      isActive: true,
    });
    assert.equal(editLegacyMemberMissingBirthDate.success, false);

    const editSuperAdminMissingBirthDate = updateMemberAccessSchema.safeParse({
      userId: "user-super",
      name: "Super Admin",
      email: "super@genesis.com",
      teamId: "team-1",
      role: "SUPER_ADMIN",
      deliveryGroup: "PROJECT_MANAGEMENT",
      jobTitle: "SuperAdmin",
      birthDate: null,
      isActive: true,
    });
    assert.equal(editSuperAdminMissingBirthDate.success, true);
  });
});
