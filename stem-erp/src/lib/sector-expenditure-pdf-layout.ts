import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import type { AppLocale } from "@/lib/i18n/locale-types";
import { translateUiText } from "@/lib/i18n/translations";
import type { DeliveryGroupScheduleRow } from "@/types/financial";
import {
  STATEMENT_PDF_COLORS,
  type RgbColor,
} from "./financial-statement-pdf-layout";

/**
 * Paleta oficial Azul e Amarelo da Equipe Gênesis para o gráfico Planejado x Realizado.
 */
export const SECTOR_EXPENDITURE_PDF_COLORS = {
  ...STATEMENT_PDF_COLORS,
  plannedBar: STATEMENT_PDF_COLORS.brandBlue, // Azul Gênesis (#1D5FD6)
  realizedBar: STATEMENT_PDF_COLORS.brandYellow, // Amarelo Ouro Gênesis (#F5D01A)
  realizedBarStroke: [184, 146, 10] as RgbColor, // Contorno ouro escuro para contraste no papel branco
  gridLine: [148, 163, 184] as RgbColor, // Linhas horizontais limpas
  axisLine: [71, 85, 105] as RgbColor, // Linha de base do eixo X
  summaryHeaderBg: [241, 245, 249] as RgbColor,
  summaryTotalBg: [239, 246, 255] as RgbColor,
} as const;

export interface SectorExpenditureBarItem {
  deliveryGroup: DeliveryGroupScheduleRow["deliveryGroup"];
  label: string;
  axisLabel: string;
  plannedCents: number;
  realizedCents: number;
  varianceCents: number;
  executionPercentage: number;
}

export interface SectorExpenditurePdfData {
  teamDisplayName: string;
  seasonLabel: string;
  bannerTitle: string;
  chartTitle: string;
  legendPlannedLabel: string;
  legendRealizedLabel: string;
  yAxisLabel: string;
  xAxisLabel: string;
  items: SectorExpenditureBarItem[];
  totalPlannedCents: number;
  totalRealizedCents: number;
  totalVarianceCents: number;
  totalExecutionPercentage: number;
  yAxisMaxCents: number;
  yAxisTicksCents: number[];
}

export function formatSectorPdfCurrency(
  cents: number,
  locale: AppLocale = "pt-BR"
): string {
  const value = cents / 100;
  if (locale === "en-US") {
    const sign = value < 0 ? "-" : "";
    const formatted = Math.abs(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${sign}R$ ${formatted}`;
  }

  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/**
 * Calcula um teto "bonito" e 4 divisões uniformes para o eixo Y (0 até maxCents),
 * garantindo leitura limpa similar a gráficos executivos (ex: 0, 5k, 10k, 15k, 20k).
 */
export function computeNiceAxisTicks(
  rawMaxCents: number,
  intervals = 4
): { maxCents: number; ticksCents: number[] } {
  const safeIntervals = Math.max(1, intervals);
  const rawMaxReais = Math.max(0, rawMaxCents) / 100;

  if (rawMaxReais <= 0) {
    const stepCents = 25000; // R$ 250,00 -> teto R$ 1.000,00
    const ticksCents = Array.from(
      { length: safeIntervals + 1 },
      (_, idx) => idx * stepCents
    );
    return {
      maxCents: stepCents * safeIntervals,
      ticksCents,
    };
  }

  // Adiciona ~10% de respiro no topo para a barra maior não encostar no teto
  const paddedMaxReais = rawMaxReais * 1.1;
  const roughStep = paddedMaxReais / safeIntervals;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;

  let niceNormalized: number;
  if (normalized <= 1) niceNormalized = 1;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 2.5) niceNormalized = 2.5;
  else if (normalized <= 5) niceNormalized = 5;
  else niceNormalized = 10;

  const stepReais = niceNormalized * magnitude;
  const stepCents = Math.max(100, Math.round(stepReais * 100));
  const ticksCents = Array.from(
    { length: safeIntervals + 1 },
    (_, idx) => idx * stepCents
  );

  return {
    maxCents: stepCents * safeIntervals,
    ticksCents,
  };
}

export function buildSectorExpenditurePdfData({
  schedule,
  teamName,
  seasonLabel,
  locale = "pt-BR",
}: {
  schedule: DeliveryGroupScheduleRow[];
  teamName?: string;
  seasonLabel?: string;
  locale?: AppLocale;
}): SectorExpenditurePdfData {
  const isEn = locale === "en-US";
  const teamDisplayName = teamName?.trim() || "Equipe Gênesis";
  const resolvedSeason =
    seasonLabel?.trim() || (isEn ? "Current Season" : "Temporada Atual");

  const items: SectorExpenditureBarItem[] = schedule.map((row) => {
    const baseLabel = DELIVERY_GROUP_LABELS[row.deliveryGroup] || row.label;
    const translatedLabel = isEn
      ? translateUiText(baseLabel, locale)
      : baseLabel;

    return {
      deliveryGroup: row.deliveryGroup,
      label: translatedLabel,
      axisLabel: translatedLabel.toUpperCase(),
      plannedCents: row.totalPlannedCents,
      realizedCents: row.totalRealizedCents,
      varianceCents: row.varianceCents,
      executionPercentage: row.executionPercentage,
    };
  });

  const totalPlannedCents = items.reduce(
    (acc, item) => acc + item.plannedCents,
    0
  );
  const totalRealizedCents = items.reduce(
    (acc, item) => acc + item.realizedCents,
    0
  );
  const totalVarianceCents = totalPlannedCents - totalRealizedCents;
  const totalExecutionPercentage =
    totalPlannedCents > 0
      ? Math.round((totalRealizedCents / totalPlannedCents) * 100)
      : totalRealizedCents > 0
        ? 100
        : 0;

  const maxBarCents = items.reduce(
    (max, item) => Math.max(max, item.plannedCents, item.realizedCents),
    0
  );
  const { maxCents: yAxisMaxCents, ticksCents: yAxisTicksCents } =
    computeNiceAxisTicks(maxBarCents, 4);

  return {
    teamDisplayName,
    seasonLabel: resolvedSeason,
    bannerTitle: isEn
      ? "Planned vs. Actual Expenditure"
      : "Planejado x Realizado por Setor",
    chartTitle: isEn
      ? `${teamDisplayName} — Expenditure by Sector`
      : `${teamDisplayName} — Gastos por Setor`,
    legendPlannedLabel: isEn ? "Estimate" : "Planejado",
    legendRealizedLabel: isEn ? "Real" : "Realizado",
    yAxisLabel: isEn ? "EXPENDITURE" : "GASTO",
    xAxisLabel: isEn ? "SECTOR" : "SETOR",
    items,
    totalPlannedCents,
    totalRealizedCents,
    totalVarianceCents,
    totalExecutionPercentage,
    yAxisMaxCents,
    yAxisTicksCents,
  };
}

export function buildSectorExpenditureFilename(
  teamName?: string,
  now: Date = new Date(),
  locale: AppLocale = "pt-BR"
): string {
  const datePart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
  const slug = (teamName || "equipe-genesis")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const prefix =
    locale === "en-US"
      ? "planned-vs-actual-sector"
      : "planejado-vs-realizado-setor";

  return `${prefix}-${slug || "equipe"}-${datePart}.pdf`;
}
