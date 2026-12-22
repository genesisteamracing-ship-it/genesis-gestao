import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "crypto";
import { decryptSecret, encryptSecret } from "../crypto";
import {
  canAccessTeamResource,
  canArchivePortfolioThread,
  canEditContextDocument,
  canManageCanvaConnection,
  canManageGlobalContext,
  canManageTeamContext,
  canMutatePortfolio,
} from "../permissions";
import {
  applyCanvaProposalSchema,
  contextUploadUrlRequestSchema,
  createPortfolioThreadSchema,
  MAX_PORTFOLIO_PDF_BYTES,
  proposeCanvaEditToolSchema,
  structuredScorecardSchema,
} from "../schemas";
import {
  checkPortfolioRateLimit,
  resetPortfolioRateLimitsForTests,
} from "../rate-limit";
import {
  getPortfolioAgent,
  PORTFOLIO_AGENT_LIST,
} from "../agents/agent.registry";

describe("Portfolio Foundation — Crypto (AES-256-GCM)", () => {
  it("encrypts and decrypts OAuth tokens with random IV", () => {
    const keyHex = randomBytes(32).toString("hex");
    const secret = "canva_oauth_access_token_xyz_123456";
    const encryptedA = encryptSecret(secret, keyHex);
    const encryptedB = encryptSecret(secret, keyHex);

    assert.notEqual(encryptedA, encryptedB);
    assert.equal(encryptedA.split(":").length, 3);
    assert.equal(decryptSecret(encryptedA, keyHex), secret);
    assert.equal(decryptSecret(encryptedB, keyHex), secret);
  });

  it("rejects tampered ciphertext or invalid key", () => {
    const keyHex = randomBytes(32).toString("hex");
    const encrypted = encryptSecret("token-secreto", keyHex);
    const tampered = `${encrypted.slice(0, -2)}AA`;

    assert.throws(() => decryptSecret(tampered, keyHex));
    assert.throws(() => encryptSecret("abc", "short-key"));
  });
});

describe("Portfolio Foundation — RBAC Permissions", () => {
  it("enforces strict read-only for AUDITOR and team isolation", () => {
    assert.equal(canMutatePortfolio("AUDITOR"), false);
    assert.equal(canMutatePortfolio("TEAM_LEAD"), true);
    assert.equal(canManageGlobalContext("SUPER_ADMIN"), true);
    assert.equal(canManageGlobalContext("TEAM_COACH"), false);
    assert.equal(canManageTeamContext("TEAM_COACH"), true);
    assert.equal(canManageTeamContext("TEAM_LEAD"), false);
    assert.equal(canManageCanvaConnection("TEAM_COACH"), true);
    assert.equal(canManageCanvaConnection("FINANCE_MANAGER"), false);
    assert.equal(canArchivePortfolioThread("TEAM_COACH"), true);
    assert.equal(canArchivePortfolioThread("TEAM_LEAD"), false);

    assert.equal(
      canEditContextDocument({
        actor: { id: "u1", role: "TEAM_COACH", teamId: "team-a" },
        docTeamId: null,
      }).allowed,
      false
    );

    assert.equal(
      canEditContextDocument({
        actor: { id: "u1", role: "TEAM_COACH", teamId: "team-a" },
        docTeamId: "team-a",
      }).allowed,
      true
    );

    assert.equal(
      canAccessTeamResource({
        actor: { id: "u2", role: "TEAM_LEAD", teamId: "team-a" },
        resourceTeamId: "team-b",
      }),
      false
    );
  });
});

describe("Portfolio Foundation — Zod Schemas", () => {
  it("validates PDF upload constraints (application/pdf and <= 50MB)", () => {
    const valid = contextUploadUrlRequestSchema.safeParse({
      fileName: "rubrica.pdf",
      mimeType: "application/pdf",
      fileSizeBytes: 1024 * 1024,
      category: "ENTERPRISE",
    });
    assert.equal(valid.success, true);

    const tooBig = contextUploadUrlRequestSchema.safeParse({
      fileName: "enorme.pdf",
      mimeType: "application/pdf",
      fileSizeBytes: MAX_PORTFOLIO_PDF_BYTES + 1,
      category: "ENTERPRISE",
    });
    assert.equal(tooBig.success, false);

    const validXlsx = contextUploadUrlRequestSchema.safeParse({
      fileName: "rubrica.xlsx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      fileSizeBytes: 512 * 1024,
      category: "ENTERPRISE",
    });
    assert.equal(validXlsx.success, true);

    const wrongMime = contextUploadUrlRequestSchema.safeParse({
      fileName: "foto.png",
      mimeType: "image/png",
      fileSizeBytes: 1000,
      category: "ENGINEERING",
    });
    assert.equal(wrongMime.success, false);
  });

  it("enforces sourceType-specific fields on createPortfolioThreadSchema", () => {
    const missingCanva = createPortfolioThreadSchema.safeParse({
      title: "Revisão Enterprise",
      category: "ENTERPRISE",
      season: "2026/2027",
      sourceType: "CANVA",
    });
    assert.equal(missingCanva.success, false);

    const validPdf = createPortfolioThreadSchema.safeParse({
      title: "Revisão Engenharia",
      category: "ENGINEERING",
      season: "2026/2027",
      sourceType: "PDF_UPLOAD",
      fallbackPdfStoragePath: "threads/team1/ENGINEERING/file.pdf",
    });
    assert.equal(validPdf.success, true);
  });

  it("validates Canva HITL tool call and structured scorecard schemas", () => {
    const proposal = proposeCanvaEditToolSchema.safeParse({
      pageIndex: 3,
      elementId: "el_123",
      operationType: "REPLACE_TEXT",
      originalText: "Texto antigo",
      proposedText: "Texto revisado com métricas de ROI",
      reason: "Atende critério E3 da rubrica Enterprise.",
    });
    assert.equal(proposal.success, true);

    const applyEdit = applyCanvaProposalSchema.safeParse({
      editedProposedText: "Texto ajustado manualmente",
    });
    assert.equal(applyEdit.success, true);

    const scorecard = structuredScorecardSchema.safeParse({
      totalScore: 84.5,
      maxScore: 100,
      criteriaBreakdown: [
        {
          code: "E1",
          title: "Identidade de Marca",
          score: 18,
          maxScore: 20,
          evidencePages: [1, 2],
          strengths: ["Manual de marca consistente"],
          gaps: ["Faltou métrica de recall"],
        },
      ],
      priorityActions: [
        {
          priority: "HIGH",
          page: 4,
          action: "Adicionar tabela de ROI por patrocinador",
          expectedGain: "+4 pts",
        },
      ],
    });
    assert.equal(scorecard.success, true);
  });
});

describe("Portfolio Foundation — Rate Limit & Agent Registry", () => {
  it("blocks requests exceeding window limit and resets after window", () => {
    resetPortfolioRateLimitsForTests();
    const base = 1_700_000_000_000;

    const r1 = checkPortfolioRateLimit({
      key: "chat:u1",
      limit: 2,
      windowMs: 60_000,
      nowMs: base,
    });
    const r2 = checkPortfolioRateLimit({
      key: "chat:u1",
      limit: 2,
      windowMs: 60_000,
      nowMs: base + 1000,
    });
    const r3 = checkPortfolioRateLimit({
      key: "chat:u1",
      limit: 2,
      windowMs: 60_000,
      nowMs: base + 2000,
    });
    const r4 = checkPortfolioRateLimit({
      key: "chat:u1",
      limit: 2,
      windowMs: 60_000,
      nowMs: base + 61_000,
    });

    assert.equal(r1.allowed, true);
    assert.equal(r2.allowed, true);
    assert.equal(r3.allowed, false);
    assert.ok(r3.retryAfterSeconds > 0);
    assert.equal(r4.allowed, true);
  });

  it("exposes all 4 fixed specialist agents with quick prompts and injection guard", () => {
    assert.equal(PORTFOLIO_AGENT_LIST.length, 4);
    for (const category of [
      "PROJECT_MANAGEMENT",
      "ENTERPRISE",
      "ENGINEERING",
      "SOCIAL_PROJECT",
    ] as const) {
      const agent = getPortfolioAgent(category);
      assert.equal(agent.category, category);
      assert.ok(agent.quickPrompts.length >= 3);
      assert.ok(agent.systemPrompt.includes("<portfolio_content>"));
    }
  });
});
