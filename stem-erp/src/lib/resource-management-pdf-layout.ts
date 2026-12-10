import {
  ACQUISITION_STRATEGY_LABELS,
  DELIVERY_GROUP_LABELS,
  RESOURCE_CLASSIFICATION_LABELS,
} from "@/lib/constants";
import type { AppLocale } from "@/lib/i18n/locale-types";
import { translateUiText } from "@/lib/i18n/translations";
import { normalizeAcquisitionStrategy } from "@/lib/validations/financial";
import type { BudgetResourceDTO } from "@/types/financial";
import {
  formatCurrencyBRL,
  STATEMENT_PDF_COLORS,
} from "./financial-statement-pdf-layout";

export const RESOURCE_MANAGEMENT_PDF_COLORS = STATEMENT_PDF_COLORS;

export type ResourceManagementRowKind =
  | "CATEGORY_HEADER"
  | "RESOURCE"
  | "CATEGORY_SUBTOTAL"
  | "STRATEGY_SUMMARY_HEADER"
  | "STRATEGY_SUMMARY_ROW"
  | "FINAL_TOTAL";

export interface ResourceManagementRow {
  kind: ResourceManagementRowKind;
  code: string;
  categoryLabel: string;
  resourcePrimary: string;
  resourceSecondary: string;
  strategyLabel: string;
  acquisitionPlan: string;
  plannedFormatted: string;
}

export interface StrategySummaryItem {
  strategy: "OWN_FUNDS_RAFFLE" | "FINANCIAL_SPONSOR" | "BARTER_PARTNERSHIP";
  strategyLabel: string;
  resourceCount: number;
  totalPlannedCents: number;
}

export interface ResourceManagementPdfData {
  teamDisplayName: string;
  scopeLabel: string;
  categoryCount: number;
  resourceCount: number;
  totalPlannedCents: number;
  strategySummaries: StrategySummaryItem[];
  rows: ResourceManagementRow[];
}

const STRATEGY_ORDER: Record<
  "OWN_FUNDS_RAFFLE" | "FINANCIAL_SPONSOR" | "BARTER_PARTNERSHIP",
  number
> = {
  OWN_FUNDS_RAFFLE: 0,
  FINANCIAL_SPONSOR: 1,
  BARTER_PARTNERSHIP: 2,
};

function resolveMonthLabel(
  month: number,
  monthLabels?: Record<number, string>,
  locale: AppLocale = "pt-BR"
): string {
  const raw = monthLabels?.[month] ?? `Mês ${month}`;
  return locale === "en-US" ? translateUiText(raw, locale) : raw;
}

function formatStakeholderDetail(item: BudgetResourceDTO): string | null {
  const org = item.stakeholderOrganization?.trim();
  const name = item.stakeholderName?.trim();
  if (org && name && org.toLowerCase() !== name.toLowerCase()) {
    return `${org} (${name})`;
  }
  return org || name || null;
}

/**
 * Monta o texto descritivo do plano de aquisição de um recurso,
 * combinando a estratégia escolhida com o método (Recursos Próprios)
 * ou o stakeholder patrocinador (Patrocínio Financeiro / Permuta).
 */
export function buildAcquisitionPlanText(
  item: BudgetResourceDTO,
  locale: AppLocale = "pt-BR"
): string {
  const isEn = locale === "en-US";
  const normalized = normalizeAcquisitionStrategy(item.acquisitionStrategy);

  if (normalized === "OWN_FUNDS_RAFFLE") {
    const methodName = item.ownFundsMethodName?.trim();
    if (methodName) {
      return isEn
        ? `Method: ${methodName}`
        : `Método: ${methodName}`;
    }
    return isEn ? "Method: To be defined" : "Método: A definir";
  }

  const stakeholderDetail = formatStakeholderDetail(item);
  if (normalized === "FINANCIAL_SPONSOR") {
    if (stakeholderDetail) {
      return isEn
        ? `Sponsor: ${stakeholderDetail}`
        : `Patrocinador: ${stakeholderDetail}`;
    }
    return isEn ? "Sponsor: To be defined" : "Patrocinador: A definir";
  }

  if (stakeholderDetail) {
    return isEn
      ? `Partner: ${stakeholderDetail}`
      : `Parceiro: ${stakeholderDetail}`;
  }
  return isEn ? "Partner: To be defined" : "Parceiro: A definir";
}

/**
 * Constrói os dados estruturados do Relatório de Gestão de Recursos:
 * - Agrupa os recursos por Categoria orçamentária
 * - Exibe, para cada recurso, sua Categoria, Estratégia e Plano de Aquisição (método ou patrocinador)
 * - Adiciona subtotais por categoria e um resumo consolidado por estratégia ao final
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
      categoryCount: 0,
      resourceCount: 0,
      totalPlannedCents: 0,
      strategySummaries: [],
      rows: [],
    };
  }

  const sorted = [...resources].sort((a, b) => {
    const catDiff = a.categoryName.localeCompare(b.categoryName, "pt-BR");
    if (catDiff !== 0) return catDiff;
    if (a.plannedMonth !== b.plannedMonth) {
      return a.plannedMonth - b.plannedMonth;
    }
    return a.code.localeCompare(b.code, "pt-BR");
  });

  let totalPlannedCents = 0;
  let minMonth = Number.POSITIVE_INFINITY;
  let maxMonth = Number.NEGATIVE_INFINITY;

  const strategyMap = new Map<
    "OWN_FUNDS_RAFFLE" | "FINANCIAL_SPONSOR" | "BARTER_PARTNERSHIP",
    { count: number; totalCents: number }
  >();

  const categoryGroups = new Map<string, BudgetResourceDTO[]>();
  for (const item of sorted) {
    totalPlannedCents += item.plannedAmountCents;
    if (item.plannedMonth < minMonth) minMonth = item.plannedMonth;
    if (item.plannedMonth > maxMonth) maxMonth = item.plannedMonth;

    const normalized = normalizeAcquisitionStrategy(item.acquisitionStrategy);
    const prevStrat = strategyMap.get(normalized) ?? { count: 0, totalCents: 0 };
    strategyMap.set(normalized, {
      count: prevStrat.count + 1,
      totalCents: prevStrat.totalCents + item.plannedAmountCents,
    });

    const groupList = categoryGroups.get(item.categoryName) ?? [];
    groupList.push(item);
    categoryGroups.set(item.categoryName, groupList);
  }

  const rows: ResourceManagementRow[] = [];

  for (const [categoryName, items] of categoryGroups.entries()) {
    let categoryPlannedCents = 0;
    const uniqueSectors = Array.from(
      new Set(
        items.map((item) => {
          const raw =
            DELIVERY_GROUP_LABELS[item.deliveryGroup] || item.deliveryGroup;
          return isEn ? translateUiText(raw, locale) : raw;
        })
      )
    );

    rows.push({
      kind: "CATEGORY_HEADER",
      code: "",
      categoryLabel: categoryName,
      resourcePrimary: `${isEn ? "Category" : "Categoria"}: ${categoryName}`,
      resourceSecondary: `${uniqueSectors.join(" / ")} • ${items.length} ${
        isEn
          ? items.length === 1
            ? "resource"
            : "resources"
          : items.length === 1
            ? "recurso"
            : "recursos"
      }`,
      strategyLabel: "",
      acquisitionPlan: "",
      plannedFormatted: "",
    });

    for (const item of items) {
      categoryPlannedCents += item.plannedAmountCents;
      const normalized = normalizeAcquisitionStrategy(item.acquisitionStrategy);
      const rawStrategyLabel =
        ACQUISITION_STRATEGY_LABELS[normalized] || normalized;
      const strategyLabel = isEn
        ? translateUiText(rawStrategyLabel, locale)
        : rawStrategyLabel;

      const rawClassification =
        RESOURCE_CLASSIFICATION_LABELS[item.classification] ||
        item.classification;
      const classificationLabel = isEn
        ? translateUiText(rawClassification, locale)
        : rawClassification;

      const allocatedLabel = isEn
        ? translateUiText(item.allocatedTo, locale)
        : item.allocatedTo;

      const monthLabel = resolveMonthLabel(
        item.plannedMonth,
        monthLabels,
        locale
      );

      rows.push({
        kind: "RESOURCE",
        code: item.code,
        categoryLabel: categoryName,
        resourcePrimary: item.resourceName,
        resourceSecondary: [
          classificationLabel,
          monthLabel,
          `${isEn ? "Owner" : "Resp."}: ${allocatedLabel}`,
        ].join(" • "),
        strategyLabel,
        acquisitionPlan: buildAcquisitionPlanText(item, locale),
        plannedFormatted: formatCurrencyBRL(item.plannedAmountCents),
      });
    }

    rows.push({
      kind: "CATEGORY_SUBTOTAL",
      code: "",
      categoryLabel: categoryName,
      resourcePrimary: `Subtotal • ${categoryName}`,
      resourceSecondary: "",
      strategyLabel: "",
      acquisitionPlan: "",
      plannedFormatted: formatCurrencyBRL(categoryPlannedCents),
    });
  }

  const strategySummaries: StrategySummaryItem[] = Array.from(
    strategyMap.entries()
  )
    .sort(([a], [b]) => STRATEGY_ORDER[a] - STRATEGY_ORDER[b])
    .map(([strategy, stats]) => {
      const rawLabel = ACQUISITION_STRATEGY_LABELS[strategy] || strategy;
      return {
        strategy,
        strategyLabel: isEn ? translateUiText(rawLabel, locale) : rawLabel,
        resourceCount: stats.count,
        totalPlannedCents: stats.totalCents,
      };
    });

  rows.push({
    kind: "STRATEGY_SUMMARY_HEADER",
    code: "",
    categoryLabel: "",
    resourcePrimary: isEn
      ? "Acquisition Strategy Summary"
      : "Resumo por Estratégia de Aquisição",
    resourceSecondary: "",
    strategyLabel: "",
    acquisitionPlan: "",
    plannedFormatted: "",
  });

  for (const summary of strategySummaries) {
    rows.push({
      kind: "STRATEGY_SUMMARY_ROW",
      code: "",
      categoryLabel: "",
      resourcePrimary: summary.strategyLabel,
      resourceSecondary: "",
      strategyLabel: `${summary.resourceCount} ${
        isEn
          ? summary.resourceCount === 1
            ? "resource"
            : "resources"
          : summary.resourceCount === 1
            ? "recurso"
            : "recursos"
      }`,
      acquisitionPlan: "",
      plannedFormatted: formatCurrencyBRL(summary.totalPlannedCents),
    });
  }

  rows.push({
    kind: "FINAL_TOTAL",
    code: "",
    categoryLabel: "",
    resourcePrimary: isEn
      ? "T O T A L   R E S O U R C E S"
      : "T O T A L   G E S T Ã O   D E   R E C U R S O S",
    resourceSecondary: "",
    strategyLabel: "",
    acquisitionPlan: "",
    plannedFormatted: formatCurrencyBRL(totalPlannedCents),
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
    categoryCount: categoryGroups.size,
    resourceCount: sorted.length,
    totalPlannedCents,
    strategySummaries,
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
