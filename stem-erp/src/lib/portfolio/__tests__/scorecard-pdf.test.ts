import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildScorecardPdfFilename,
  computeScorecardSummary,
} from "../scorecard-pdf-layout";

describe("Scorecard PDF Layout", () => {
  it("calculates percentage, status label and high priority count", () => {
    const summary = computeScorecardSummary({
      totalScore: 88,
      maxScore: 100,
      criteriaBreakdown: [
        {
          code: "E1",
          title: "Marca",
          score: 18,
          maxScore: 20,
          evidencePages: [1],
          strengths: ["Consistente"],
          gaps: [],
        },
      ],
      priorityActions: [
        {
          priority: "HIGH",
          page: 3,
          action: "Adicionar ROI",
          expectedGain: "+5 pts",
        },
        {
          priority: "LOW",
          action: "Ajustar legenda",
          expectedGain: "+1 pt",
        },
      ],
    });

    assert.equal(summary.percentage, 88);
    assert.equal(summary.statusLabel, "Nível World Finals");
    assert.equal(summary.totalCriteria, 1);
    assert.equal(summary.highPriorityCount, 1);
  });

  it("generates sanitized PDF filename", () => {
    const filename = buildScorecardPdfFilename({
      threadTitle: "Revisão Enterprise — Nacional!",
      versionLabel: "PDF v2",
    });
    assert.equal(filename, "scorecard-revisao-enterprise-nacional-pdf-v2.pdf");
  });
});
