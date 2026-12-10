import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildComparisonChartData,
  buildInertiaComparisonData,
  calculateWheelMetrics,
  computeComparisonHighlights,
  normalizeWheelName,
  parseTachometerPaste,
} from "../engineering-wheel-metrics";
import type { EngineeringWheelDTO } from "@/types/engineering";

describe("engineering-wheel-metrics", () => {
  it("normaliza nome da roda removendo espaços e ignorando maiúsculas", () => {
    assert.equal(normalizeWheelName("  Roda V1 - Delrin  "), "roda v1 - delrin");
  });

  it("calcula pico de RPM, duração e taxa média de decaimento mesmo com pontos fora de ordem", () => {
    const metrics = calculateWheelMetrics([
      { timeSeconds: 4, rpm: 8000 },
      { timeSeconds: 0, rpm: 10000 },
      { timeSeconds: 2, rpm: 12000 },
      { timeSeconds: 6, rpm: 6000 },
    ]);

    assert.equal(metrics.peakRpm, 12000);
    assert.equal(metrics.spinDurationSec, 6);
    // Pico em t=2 (12000) até t=6 (6000) => (12000 - 6000) / (6 - 2) = 1500 RPM/s
    assert.equal(metrics.decayRateRpmPerSec, 1500);
  });

  it("retorna decaimento 0 quando o pico ocorre no último ponto registrado", () => {
    const metrics = calculateWheelMetrics([
      { timeSeconds: 0, rpm: 5000 },
      { timeSeconds: 2, rpm: 9000 },
      { timeSeconds: 5, rpm: 11000 },
    ]);

    assert.equal(metrics.peakRpm, 11000);
    assert.equal(metrics.spinDurationSec, 5);
    assert.equal(metrics.decayRateRpmPerSec, 0);
  });

  it("lança erro com menos de 2 pontos ou duração zero", () => {
    assert.throws(() => calculateWheelMetrics([{ timeSeconds: 0, rpm: 1000 }]));
    assert.throws(() =>
      calculateWheelMetrics([
        { timeSeconds: 2, rpm: 1000 },
        { timeSeconds: 2, rpm: 800 },
      ])
    );
  });

  it("interpreta colagem em lote com cabeçalho, ponto e vírgula, vírgula decimal e tabulação", () => {
    const raw = [
      "Tempo (s);RPM",
      "0;12000",
      "1,5;10500",
      "3.0\t9000",
      "linha invalida",
      "4.5, 7500",
    ].join("\n");

    const parsed = parseTachometerPaste(raw);
    assert.deepEqual(parsed.invalidLines, [5]);
    assert.equal(parsed.readings.length, 4);
    assert.deepEqual(parsed.readings[0], { timeSeconds: 0, rpm: 12000 });
    assert.deepEqual(parsed.readings[1], { timeSeconds: 1.5, rpm: 10500 });
    assert.deepEqual(parsed.readings[2], { timeSeconds: 3, rpm: 9000 });
    assert.deepEqual(parsed.readings[3], { timeSeconds: 4.5, rpm: 7500 });
  });

  it("constrói série comparativa preservando null após fim da captura mais curta", () => {
    const base: Omit<EngineeringWheelDTO, "id" | "name" | "readings"> = {
      teamId: "team-1",
      notes: null,
      weightGrams: 18,
      diameterMm: 32,
      momentOfInertiaGmm2: 2600,
      imageUrl: "https://example.supabase.co/storage/v1/object/public/engineering-assets/a.jpg",
      imagePath: "team-1/wheels/a.jpg",
      peakRpm: 12000,
      decayRateRpmPerSec: 1000,
      spinDurationSec: 4,
      createdAt: "2026-12-07T00:00:00.000Z",
      updatedAt: "2026-12-07T00:00:00.000Z",
    };

    const w1: EngineeringWheelDTO = {
      ...base,
      id: "w1",
      name: "Roda V1",
      readings: [
        { timeSeconds: 0, rpm: 12000 },
        { timeSeconds: 2, rpm: 10000 },
      ],
    };
    const w2: EngineeringWheelDTO = {
      ...base,
      id: "w2",
      name: "Roda V2",
      weightGrams: 16,
      momentOfInertiaGmm2: 2150,
      peakRpm: 13000,
      decayRateRpmPerSec: 800,
      readings: [
        { timeSeconds: 0, rpm: 13000 },
        { timeSeconds: 4, rpm: 9800 },
      ],
    };

    const chart = buildComparisonChartData([w1, w2]);
    assert.deepEqual(chart, [
      { timeSeconds: 0, w1: 12000, w2: 13000 },
      { timeSeconds: 2, w1: 10000, w2: null },
      { timeSeconds: 4, w1: null, w2: 9800 },
    ]);

    const highlights = computeComparisonHighlights([w1, w2]);
    assert.deepEqual(highlights.bestPeakRpmIds, ["w2"]);
    assert.deepEqual(highlights.bestDecayIds, ["w2"]);
    assert.deepEqual(highlights.bestWeightIds, ["w2"]);
    assert.deepEqual(highlights.bestInertiaIds, ["w2"]);

    const inertiaSeries = buildInertiaComparisonData([
      w1,
      { ...w2, id: "w3", name: "Roda V3", momentOfInertiaGmm2: null },
      w2,
    ]);
    assert.equal(inertiaSeries.length, 2);
    assert.equal(inertiaSeries[0]?.id, "w1");
    assert.equal(inertiaSeries[0]?.colorIndex, 0);
    assert.equal(inertiaSeries[1]?.id, "w2");
    assert.equal(inertiaSeries[1]?.colorIndex, 2);
  });
});
