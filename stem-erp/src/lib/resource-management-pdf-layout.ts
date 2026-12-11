import { ACQUISITION_STRATEGY_LABELS } from "@/lib/constants";
import type { AppLocale } from "@/lib/i18n/locale-types";
import { translateUiText } from "@/lib/i18n/translations";
import { normalizeAcquisitionStrategy } from "@/lib/validations/financial";
import type { BudgetResourceDTO } from "@/types/financial";
import {
  formatCurrencyBRL,
  STATEMENT_PDF_COLORS,
} from "./financial-statement-pdf-layout";

export const RESOURCE_MANAGEMENT_PDF_COLORS = STATEMENT_PDF_COLORS;

export type ResourceManagementRowKind = "RESOURCE" | "FINAL_TOTAL";

export interface ResourceManagementRow {
  kind: ResourceManagementRowKind;
  name: string;
  strategyLabel: string;
  partnerOrMethod: string;
  amountFormatted: string;
}

export interface ResourceManagementPdfData {
  teamDisplayName: string;
  scopeLabel: string;
  resourceCount: number;
  totalPlannedCents: number;
  rows: ResourceManagementRow[];
}

function resolveMonthLabel(
  month: number,
  monthLabels?: Record<number, string>,
  locale: AppLocale = "pt-BR"
): string {
  const raw = monthLabels?.[month] ?? `Mês ${month}`;
  return locale === "en-US" ? translateUiText(raw, locale) : raw;
}

/**
 * Resolve o texto limpo da coluna "PARCEIRO OU MÉTODO":
 * - Recursos Próprios -> nome do método (ex: Rifa, Vendas)
 * - Patrocínio Financeiro / Permuta -> organização do stakeholder (ex: SESI) ou nome do stakeholder
 */
export function resolvePartnerOrMethodText(item: BudgetResourceDTO): string {
  const normalized = normalizeAcquisitionStrategy(item.acquisitionStrategy);

  if (normalized === "OWN_FUNDS_RAFFLE") {
    return item.ownFundsMethodName?.trim() || "—";
  }

  return (
    item.stakeholderOrganization?.trim() ||
    item.stakeholderName?.trim() ||
    "—"
  );
}

/**
 * Constrói os dados enxutos do Relatório de Gestão de Recursos:
 * Colunas: NOME | ESTRATÉGIA | PARCEIRO OU MÉTODO | VALOR
 */
export function buildResourceManagementData({
  resources,
  teamName,
  seasonLabel,
  monthLabels,
  locale = "pt-BR",
}: {
  resources: BudgetResourceDTO[];
  teamName?: string;
  seasonLabel?: string;
  monthLabels?: Record<number, string>;
  locale?: AppLocale;
}): ResourceManagementPdfData {
  const isEn = locale === "en-US";
  const teamDisplayName = teamName?.trim() || "Equipe Gênesis";

  if (resources.length === 0) {
    return {
      teamDisplayName,
      scopeLabel:
        seasonLabel?.trim() ||
        (isEn ? "No planned resources" : "Sem recursos planejados"),
      resourceCount: 0,
      totalPlannedCents: 0,
      rows: [],
    };
  }

  const sorted = [...resources].sort((a, b) =>
    a.resourceName.localeCompare(b.resourceName, "pt-BR")
  );

  let totalPlannedCents = 0;
  let minMonth = Number.POSITIVE_INFINITY;
  let maxMonth = Number.NEGATIVE_INFINITY;

  const rows: ResourceManagementRow[] = sorted.map((item) => {
    totalPlannedCents += item.plannedAmountCents;
    if (item.plannedMonth < minMonth) minMonth = item.plannedMonth;
    if (item.plannedMonth > maxMonth) maxMonth = item.plannedMonth;

    const normalized = normalizeAcquisitionStrategy(item.acquisitionStrategy);
    const rawStrategy = ACQUISITION_STRATEGY_LABELS[normalized] || normalized;
    const strategyLabel = isEn
      ? translateUiText(rawStrategy, locale)
      : rawStrategy;

    return {
      kind: "RESOURCE",
      name: item.resourceName,
      strategyLabel,
      partnerOrMethod: resolvePartnerOrMethodText(item),
      amountFormatted: formatCurrencyBRL(item.plannedAmountCents),
    };
  });

  rows.push({
    kind: "FINAL_TOTAL",
    name: isEn ? "TOTAL" : "TOTAL",
    strategyLabel: "",
    partnerOrMethod: "",
    amountFormatted: formatCurrencyBRL(totalPlannedCents),
  });

  const derivedScope =
    minMonth === maxMonth
      ? resolveMonthLabel(minMonth, monthLabels, locale)
      : `${resolveMonthLabel(minMonth, monthLabels, locale)} ${
          isEn ? "to" : "a"
        } ${resolveMonthLabel(maxMonth, monthLabels, locale)}`;

  return {
    teamDisplayName,
    scopeLabel: seasonLabel?.trim() || derivedScope,
    resourceCount: sorted.length,
    totalPlannedCents,
    rows,
  };
}

export function buildResourceManagementFilename(
  teamName?: string,
  referenceDate: Date = new Date(),
  locale: AppLocale = "pt-BR"
): string {
  const slug = (teamName || "equipe-genesis")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const yyyy = referenceDate.getFullYear();
  const mm = String(referenceDate.getMonth() + 1).padStart(2, "0");
  const dd = String(referenceDate.getDate()).padStart(2, "0");
  const prefix =
    locale === "en-US" ? "resource-management" : "gestao-de-recursos";
  return `${prefix}-${slug || "equipe"}-${yyyy}-${mm}-${dd}.pdf`;
}
