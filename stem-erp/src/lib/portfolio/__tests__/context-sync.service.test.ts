import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import {
  computeContextHash,
  isGeminiFileExpiringSoon,
  resolveGeminiUploadPayload,
} from "../services/context-sync.service";
import { XLSX_MIME_TYPE } from "../schemas";

describe("ContextSyncService — Expiration & Hash", () => {
  it("detects Gemini Files API expiration with 60-minute safety margin", () => {
    const now = 1_700_000_000_000;
    const in30Min = new Date(now + 30 * 60 * 1000);
    const in2Hours = new Date(now + 2 * 60 * 60 * 1000);
    const expired = new Date(now - 10_000);

    assert.equal(isGeminiFileExpiringSoon(null, now), true);
    assert.equal(isGeminiFileExpiringSoon(expired, now), true);
    assert.equal(isGeminiFileExpiringSoon(in30Min, now), true);
    assert.equal(isGeminiFileExpiringSoon(in2Hours, now), false);
  });

  it("computes deterministic contextHash independent of input order", () => {
    const docsA = [
      { id: "doc_2", sha256Hash: "b".repeat(64) },
      { id: "doc_1", sha256Hash: "a".repeat(64) },
    ];
    const docsB = [
      { id: "doc_1", sha256Hash: "a".repeat(64) },
      { id: "doc_2", sha256Hash: "b".repeat(64) },
    ];
    const docsChanged = [
      { id: "doc_1", sha256Hash: "a".repeat(64) },
      { id: "doc_2", sha256Hash: "c".repeat(64) },
    ];

    assert.equal(computeContextHash(docsA), computeContextHash(docsB));
    assert.notEqual(computeContextHash(docsA), computeContextHash(docsChanged));
  });

  it("converts .xlsx spreadsheets to structured UTF-8 text/plain for Gemini Files API", () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ["Critério", "Pontuação Máxima"],
      ["Identidade Visual", 20],
      ["Patrocínio e ROI", 30],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, "Rubrica Enterprise");
    const xlsxBuffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

    const prepared = resolveGeminiUploadPayload({
      buffer: xlsxBuffer,
      mimeType: XLSX_MIME_TYPE,
      title: "Rubrica Oficial 2026",
    });

    assert.equal(prepared.mimeType, "text/plain");
    const text = prepared.buffer.toString("utf8");
    assert.ok(text.includes("## Aba: Rubrica Enterprise"));
    assert.ok(text.includes("Identidade Visual,20"));
    assert.ok(text.includes("Patrocínio e ROI,30"));
  });
});
