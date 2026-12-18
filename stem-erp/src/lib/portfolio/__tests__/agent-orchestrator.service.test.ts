import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildSlidingWindowHistory,
  MODEL_FAST,
  MODEL_PRO,
  selectPortfolioModel,
  wrapPortfolioContentForPrompt,
} from "../services/agent-orchestrator.service";

describe("AgentOrchestratorService — Pure Helpers", () => {
  it("selects fast model for CHAT and pro model for DEEP_REVIEW/SCORECARD", () => {
    assert.equal(selectPortfolioModel("CHAT"), MODEL_FAST);
    assert.equal(selectPortfolioModel("DEEP_REVIEW"), MODEL_PRO);
    assert.equal(selectPortfolioModel("SCORECARD"), MODEL_PRO);
  });

  it("applies sliding window keeping last N messages and summarizing older ones", () => {
    const messages = Array.from({ length: 20 }, (_, i) => ({
      role: i % 2 === 0 ? "USER" : "ASSISTANT",
      content: `Mensagem de teste número ${i + 1}`,
    }));

    const result = buildSlidingWindowHistory(messages, null, 14);
    assert.equal(result.recent.length, 14);
    assert.equal(result.recent[0]?.content, "Mensagem de teste número 7");
    assert.ok(result.summaryPrefix?.includes("Mensagem de teste número 1"));
  });

  it("wraps Canva snapshot inside <portfolio_content> filtering referenced pages", () => {
    const xml = wrapPortfolioContentForPrompt({
      sourceType: "CANVA",
      referencedPages: [2],
      fallbackPdfVersion: 1,
      snapshot: {
        designId: "DAF1",
        title: "Enterprise 2026",
        pageCount: 2,
        syncedAt: new Date().toISOString(),
        pages: [
          {
            pageIndex: 1,
            thumbnailUrl: null,
            textSummary: "Capa",
            elements: [{ elementId: "el_1", text: "Capa do portfólio" }],
          },
          {
            pageIndex: 2,
            thumbnailUrl: null,
            textSummary: "ROI",
            elements: [{ elementId: "el_2", text: "Tabela de ROI 320%" }],
          },
        ],
      },
    });

    assert.ok(xml.startsWith("<portfolio_content "));
    assert.ok(xml.endsWith("</portfolio_content>"));
    assert.ok(xml.includes('id="el_2"'));
    assert.equal(xml.includes('id="el_1"'), false);
  });
});
