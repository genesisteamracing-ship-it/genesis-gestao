import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCanvaAuthorizeUrl,
  CanvaReconnectRequiredError,
  generatePkcePair,
} from "../services/canva-mcp.service";

describe("CanvaMcpService — PKCE & OAuth URL", () => {
  it("generates valid PKCE pair and state", () => {
    const pair = generatePkcePair();
    assert.ok(pair.codeVerifier.length >= 43);
    assert.ok(pair.codeChallenge.length >= 43);
    assert.equal(pair.state.length, 48);
    assert.notEqual(pair.codeVerifier, pair.codeChallenge);
  });

  it("builds Canva authorize URL with S256 PKCE parameters", () => {
    process.env.CANVA_CLIENT_ID = "test_client_id";
    process.env.CANVA_REDIRECT_URI = "http://localhost:3000/api/portfolio/canva/callback";

    const url = new URL(
      buildCanvaAuthorizeUrl({
        state: "abc123",
        codeChallenge: "challenge_xyz",
      })
    );

    assert.equal(url.searchParams.get("client_id"), "test_client_id");
    assert.equal(url.searchParams.get("code_challenge"), "challenge_xyz");
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    assert.equal(url.searchParams.get("state"), "abc123");
  });

  it("exposes CANVA_RECONNECT_REQUIRED code on reconnect error", () => {
    const err = new CanvaReconnectRequiredError();
    assert.equal(err.code, "CANVA_RECONNECT_REQUIRED");
  });
});
