import type {
  EngineeringWheelDTO,
  EngineeringWheelMetricsDTO,
  EngineeringWheelReadingDTO,
  WheelComparisonHighlightDTO,
} from "@/types/engineering";

export const MAX_COMPARABLE_WHEELS = 6;
export const MIN_COMPARABLE_WHEELS = 2;

export function normalizeWheelName(name: string): string {
  return name.trim().toLowerCase();
}

export function sortReadingsByTime(
  readings: ReadonlyArray<EngineeringWheelReadingDTO>
): EngineeringWheelReadingDTO[] {
  return [...readings]
    .map((point) => ({
      ...(point.id ? { id: point.id } : {}),
      timeSeconds: Number(point.timeSeconds),
      rpm: Number(point.rpm),
    }))
    .sort((a, b) => a.timeSeconds - b.timeSeconds);
}

export function calculateWheelMetrics(
  readings: ReadonlyArray<EngineeringWheelReadingDTO>
): EngineeringWheelMetricsDTO {
  if (readings.length < 2) {
    throw new Error(
      "Informe pelo menos 2 leituras do tacômetro para calcular as métricas."
    );
  }

  const sorted = sortReadingsByTime(readings);
  const firstPoint = sorted[0];
  const lastPoint = sorted[sorted.length - 1];
  const duration = lastPoint.timeSeconds - firstPoint.timeSeconds;

  if (duration <= 0) {
    throw new Error(
      "As leituras do tacômetro precisam ter pelo menos dois instantes de tempo distintos."
    );
  }

  // Encontra o ponto de pico (em empate, utiliza o último ponto com o RPM máximo)
  let peakPoint = sorted[0];
  for (const point of sorted) {
    if (point.rpm >= peakPoint.rpm) {
      peakPoint = point;
    }
  }

  const decayDeltaTime = lastPoint.timeSeconds - peakPoint.timeSeconds;
  const rawDecayRate =
    decayDeltaTime > 0 ? (peakPoint.rpm - lastPoint.rpm) / decayDeltaTime : 0;

  return {
    peakRpm: Number(peakPoint.rpm.toFixed(2)),
    spinDurationSec: Number(duration.toFixed(3)),
    decayRateRpmPerSec: Number(Math.max(0, rawDecayRate).toFixed(2)),
  };
}

export interface TachometerPasteResult {
  readings: EngineeringWheelReadingDTO[];
  invalidLines: number[];
}

function parseLocaleNumber(token: string): number {
  const cleaned = token.trim().replace(",", ".");
  if (!cleaned) {
    return Number.NaN;
  }
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : Number.NaN;
}

export function parseTachometerPaste(rawText: string): TachometerPasteResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((line, index) => ({ text: line.trim(), lineNumber: index + 1 }))
    .filter((entry) => entry.text.length > 0);

  const readings: EngineeringWheelReadingDTO[] = [];
  const invalidLines: number[] = [];

  for (const { text, lineNumber } of lines) {
    // Ignora cabeçalho opcional (ex.: "tempo;rpm" ou "Tempo (s), RPM")
    if (
      lineNumber === 1 &&
      /[a-zA-Z]/.test(text) &&
      !/^\d/.test(text)
    ) {
      continue;
    }

    let parts: string[] = [];
    if (text.includes(";")) {
      parts = text.split(";").map((p) => p.trim());
    } else if (text.includes("\t")) {
      parts = text.split("\t").map((p) => p.trim());
    } else if (text.includes(",")) {
      const commaParts = text.split(",").map((p) => p.trim());
      if (commaParts.length === 2) {
        parts = commaParts;
      } else {
        parts = text.split(/\s+/).map((p) => p.trim());
      }
    } else {
      parts = text.split(/\s+/).map((p) => p.trim());
    }

    if (parts.length !== 2) {
      invalidLines.push(lineNumber);
      continue;
    }

    const timeSeconds = parseLocaleNumber(parts[0]);
    const rpm = parseLocaleNumber(parts[1]);

    if (
      Number.isNaN(timeSeconds) ||
      Number.isNaN(rpm) ||
      timeSeconds < 0 ||
      rpm < 0
    ) {
      invalidLines.push(lineNumber);
      continue;
    }

    readings.push({ timeSeconds, rpm });
  }

  return {
    readings: sortReadingsByTime(readings),
    invalidLines,
  };
}

export interface ComparisonCurvePoint {
  timeSeconds: number;
  [wheelId: string]: number | null;
}

export function buildComparisonChartData(
  wheels: ReadonlyArray<EngineeringWheelDTO>
): ComparisonCurvePoint[] {
  const uniqueTimes = new Set<number>();
  const wheelMaps = new Map<string, Map<number, number>>();

  for (const wheel of wheels) {
    const readingMap = new Map<number, number>();
    for (const point of wheel.readings) {
      const t = Number(point.timeSeconds);
      uniqueTimes.add(t);
      readingMap.set(t, Number(point.rpm));
    }
    wheelMaps.set(wheel.id, readingMap);
  }

  const sortedTimes = Array.from(uniqueTimes).sort((a, b) => a - b);

  return sortedTimes.map((timeSeconds) => {
    const row: ComparisonCurvePoint = { timeSeconds };
    for (const wheel of wheels) {
      const val = wheelMaps.get(wheel.id)?.get(timeSeconds);
      row[wheel.id] = val !== undefined ? val : null;
    }
    return row;
  });
}

export interface WheelInertiaPoint {
  id: string;
  name: string;
  momentOfInertiaGmm2: number;
  weightGrams: number;
  diameterMm: number;
  peakRpm: number;
  decayRateRpmPerSec: number;
  colorIndex: number;
}

export function buildInertiaComparisonData(
  wheels: ReadonlyArray<EngineeringWheelDTO>
): WheelInertiaPoint[] {
  const result: WheelInertiaPoint[] = [];

  wheels.forEach((wheel, index) => {
    if (
      wheel.momentOfInertiaGmm2 !== null &&
      Number.isFinite(wheel.momentOfInertiaGmm2) &&
      wheel.momentOfInertiaGmm2 > 0
    ) {
      result.push({
        id: wheel.id,
        name: wheel.name,
        momentOfInertiaGmm2: wheel.momentOfInertiaGmm2,
        weightGrams: wheel.weightGrams,
        diameterMm: wheel.diameterMm,
        peakRpm: wheel.peakRpm,
        decayRateRpmPerSec: wheel.decayRateRpmPerSec,
        colorIndex: index,
      });
    }
  });

  return result;
}

export function computeComparisonHighlights(
  wheels: ReadonlyArray<EngineeringWheelDTO>
): WheelComparisonHighlightDTO {
  if (wheels.length === 0) {
    return {
      bestPeakRpmIds: [],
      bestDecayIds: [],
      bestWeightIds: [],
      bestInertiaIds: [],
    };
  }

  const maxPeak = Math.max(...wheels.map((w) => w.peakRpm));
  const minDecay = Math.min(...wheels.map((w) => w.decayRateRpmPerSec));
  const minWeight = Math.min(...wheels.map((w) => w.weightGrams));

  const wheelsWithInertia = wheels.filter(
    (w): w is EngineeringWheelDTO & { momentOfInertiaGmm2: number } =>
      w.momentOfInertiaGmm2 !== null && w.momentOfInertiaGmm2 > 0
  );
  const minInertia =
    wheelsWithInertia.length > 0
      ? Math.min(...wheelsWithInertia.map((w) => w.momentOfInertiaGmm2))
      : null;

  return {
    bestPeakRpmIds: wheels
      .filter((w) => w.peakRpm === maxPeak)
      .map((w) => w.id),
    bestDecayIds: wheels
      .filter((w) => w.decayRateRpmPerSec === minDecay)
      .map((w) => w.id),
    bestWeightIds: wheels
      .filter((w) => w.weightGrams === minWeight)
      .map((w) => w.id),
    bestInertiaIds:
      minInertia !== null
        ? wheelsWithInertia
            .filter((w) => w.momentOfInertiaGmm2 === minInertia)
            .map((w) => w.id)
        : [],
  };
}
