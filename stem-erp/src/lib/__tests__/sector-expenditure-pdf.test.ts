import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildSectorExpenditureFilename,
  buildSectorExpenditurePdfData,
  computeNiceAxisTicks,
  formatSectorPdfCurrency,
  SECTOR_EXPENDITURE_PDF_COLORS,
} from "../sector-expenditure-pdf-layout";
import { STATEMENT_PDF_COLORS } from "../financial-statement-pdf-layout";
import type { DeliveryGroupScheduleRow } from "@/types/financial";

function makeScheduleRow(
  overrides: Partial<DeliveryGroupScheduleRow> & {
    deliveryGroup: DeliveryGroupScheduleRow["deliveryGroup"];
    label: string;
    totalPlannedCents: number;
    totalRealizedCents: number;
  }
): DeliveryGroupScheduleRow {
  const varianceCents =
    overrides.totalPlannedCents - overrides.totalRealizedCents;
  const executionPercentage =
    overrides.totalPlannedCents > 0
      ? Math.round(
          (overrides.totalRealizedCents / overrides.totalPlannedCents) * 100
        )
      : 0;

  return {
    months: [],
    varianceCents,
    executionPercentage,
    status: varianceCents < 0 ? "DESTRUCTIVE" : "OK",
    statusLabel: varianceCents < 0 ? "Orçamento Estourado" : "Dentro do Orçamento",
    ...overrides,
  };
}

describe("PDF Planejado x Realizado por Setor (sector-expenditure-pdf-layout)", () => {
  const sampleSchedule: DeliveryGroupScheduleRow[] = [
    makeScheduleRow({
      deliveryGroup: "ENGINEERING_CAD",
      label: "Engenharia & CAD",
      totalPlannedCents: 1800000,
      totalRealizedCents: 1720000,
    }),
    makeScheduleRow({
      deliveryGroup: "MANUFACTURING_CNC",
      label: "Manufatura & CNC",
      totalPlannedCents: 900000,
      totalRealizedCents: 960000,
    }),
    makeScheduleRow({
      deliveryGroup: "MARKETING_SPONSOR",
      label: "Marketing & Patrocínio",
      totalPlannedCents: 420000,
      totalRealizedCents: 380000,
    }),
  ];

  it("deve usar a paleta oficial Azul e Amarelo da Equipe Gênesis nas barras", () => {
    assert.deepEqual(
      SECTOR_EXPENDITURE_PDF_COLORS.plannedBar,
      STATEMENT_PDF_COLORS.brandBlue
    );
    assert.deepEqual(
      SECTOR_EXPENDITURE_PDF_COLORS.realizedBar,
      STATEMENT_PDF_COLORS.brandYellow
    );
  });

  it("deve calcular totais, variacao, execucao e ticks limpos do eixo Y em pt-BR", () => {
    const data = buildSectorExpenditurePdfData({
      schedule: sampleSchedule,
      teamName: "Equipe Gênesis",
      seasonLabel: "Temporada 2026/2027",
      locale: "pt-BR",
    });

    assert.equal(data.bannerTitle, "Planejado x Realizado por Setor");
    assert.equal(data.legendPlannedLabel, "Planejado");
    assert.equal(data.legendRealizedLabel, "Realizado");
    assert.equal(data.yAxisLabel, "GASTO");
    assert.equal(data.xAxisLabel, "SETOR");
    assert.equal(data.totalPlannedCents, 3120000);
    assert.equal(data.totalRealizedCents, 3060000);
    assert.equal(data.totalVarianceCents, 60000);
    assert.equal(data.totalExecutionPercentage, 98);
    assert.equal(data.yAxisTicksCents.length, 5);
    assert.equal(data.yAxisTicksCents[0], 0);
    assert.equal(data.yAxisMaxCents, 2000000); // R$ 20.000,00 (com 4 intervalos de R$ 5.000,00)
    assert.equal(data.items[0].label, "Engenharia & CAD");
  });

  it("deve traduzir todos os textos, setores e nome de arquivo para ingles (en-US)", () => {
    const fixedDate = new Date(2026, 11, 23);
    const data = buildSectorExpenditurePdfData({
      schedule: sampleSchedule,
      teamName: "Equipe Gênesis",
      seasonLabel: "Season 2026/2027",
      locale: "en-US",
    });

    assert.equal(data.bannerTitle, "Planned vs. Actual Expenditure");
    assert.equal(data.legendPlannedLabel, "Estimate");
    assert.equal(data.legendRealizedLabel, "Real");
    assert.equal(data.yAxisLabel, "EXPENDITURE");
    assert.equal(data.xAxisLabel, "SECTOR");
    assert.equal(data.items[0].label, "Engineering & CAD");
    assert.equal(data.items[1].label, "Manufacturing & CNC");
    assert.equal(data.items[2].label, "Marketing & Sponsorship");
    assert.equal(formatSectorPdfCurrency(150000, "en-US"), "R$ 1,500.00");
    assert.equal(
      buildSectorExpenditureFilename("Equipe Gênesis", fixedDate, "en-US"),
      "planned-vs-actual-sector-equipe-genesis-2026-12-23.pdf"
    );
    assert.equal(
      buildSectorExpenditureFilename("Equipe Gênesis", fixedDate, "pt-BR"),
      "planejado-vs-realizado-setor-equipe-genesis-2026-12-23.pdf"
    );
  });

  it("deve gerar escala padrao quando todos os valores forem zero", () => {
    const { maxCents, ticksCents } = computeNiceAxisTicks(0, 4);
    assert.equal(maxCents, 100000);
    assert.deepEqual(ticksCents, [0, 25000, 50000, 75000, 100000]);
  });
});
