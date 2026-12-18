import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeTextForConflictCheck,
  ProposalConflictError,
} from "../services/canva-edit.service";

describe("CanvaEditService — Conflict Normalization & Errors", () => {
  it("normalizes whitespace when comparing originalText against live Canva element", () => {
    assert.equal(
      normalizeTextForConflictCheck("  Texto   original\n  com quebras  "),
      "Texto original com quebras"
    );
  });

  it("creates 409 ProposalConflictError with machine-readable code", () => {
    const conflict = new ProposalConflictError(
      "CANVA_TEXT_CONFLICT",
      "Texto alterado manualmente."
    );
    assert.equal(conflict.statusCode, 409);
    assert.equal(conflict.code, "CANVA_TEXT_CONFLICT");

    const dup = new ProposalConflictError(
      "PROPOSAL_ALREADY_PROCESSED",
      "Já processada."
    );
    assert.equal(dup.statusCode, 409);
    assert.equal(dup.code, "PROPOSAL_ALREADY_PROCESSED");
  });
});
