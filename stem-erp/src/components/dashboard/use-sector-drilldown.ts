"use client";

import * as React from "react";
import type {
  BudgetResourceDTO,
  DeliveryGroupScheduleRow,
  TransactionDTO,
} from "@/types/financial";

export type SectorDrilldownMode = "PLANNED" | "REALIZED";

export interface SectorDrilldownSelection {
  mode: SectorDrilldownMode;
  deliveryGroup: DeliveryGroupScheduleRow["deliveryGroup"];
  sectorLabel: string;
  month: number | null;
}

export const DRILLDOWN_PAGE_SIZE = 10;

export function filterPlannedBySector(
  budgetResources: BudgetResourceDTO[],
  deliveryGroup: DeliveryGroupScheduleRow["deliveryGroup"],
  month: number | null = null
): { items: BudgetResourceDTO[]; totalCents: number } {
  const items = budgetResources
    .filter(
      (item) =>
        item.deliveryGroup === deliveryGroup &&
        (month === null || item.plannedMonth === month)
    )
    .sort((a, b) => {
      if (a.plannedMonth !== b.plannedMonth) {
        return a.plannedMonth - b.plannedMonth;
      }
      return a.code.localeCompare(b.code, "pt-BR");
    });

  const totalCents = items.reduce(
    (acc, item) => acc + item.plannedAmountCents,
    0
  );

  return { items, totalCents };
}

export function filterRealizedBySector(
  transactions: TransactionDTO[],
  deliveryGroup: DeliveryGroupScheduleRow["deliveryGroup"],
  month: number | null = null
): { items: TransactionDTO[]; totalCents: number } {
  const items = transactions
    .filter(
      (tx) =>
        tx.deliveryGroup === deliveryGroup &&
        tx.type === "APPLICATION" &&
        (month === null || tx.referenceMonth === month)
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalCents = items.reduce((acc, tx) => acc + tx.amountCents, 0);

  return { items, totalCents };
}

export function useSectorDrilldown({
  budgetResources,
  transactions,
}: {
  budgetResources: BudgetResourceDTO[];
  transactions: TransactionDTO[];
}) {
  const [selection, setSelection] =
    React.useState<SectorDrilldownSelection | null>(null);
  const [pageIndex, setPageIndex] = React.useState(0);

  const openDrilldown = React.useCallback(
    (
      mode: SectorDrilldownMode,
      deliveryGroup: DeliveryGroupScheduleRow["deliveryGroup"],
      sectorLabel: string,
      month: number | null = null
    ) => {
      setPageIndex(0);
      setSelection({ mode, deliveryGroup, sectorLabel, month });
    },
    []
  );

  const closeDrilldown = React.useCallback(() => {
    setSelection(null);
    setPageIndex(0);
  }, []);

  const clearMonthFilter = React.useCallback(() => {
    setPageIndex(0);
    setSelection((prev) => (prev ? { ...prev, month: null } : null));
  }, []);

  const plannedData = React.useMemo(() => {
    if (!selection || selection.mode !== "PLANNED") {
      return { items: [] as BudgetResourceDTO[], totalCents: 0 };
    }
    return filterPlannedBySector(
      budgetResources,
      selection.deliveryGroup,
      selection.month
    );
  }, [budgetResources, selection]);

  const realizedData = React.useMemo(() => {
    if (!selection || selection.mode !== "REALIZED") {
      return { items: [] as TransactionDTO[], totalCents: 0 };
    }
    return filterRealizedBySector(
      transactions,
      selection.deliveryGroup,
      selection.month
    );
  }, [transactions, selection]);

  const totalItems =
    selection?.mode === "PLANNED"
      ? plannedData.items.length
      : realizedData.items.length;
  const pageCount = Math.max(1, Math.ceil(totalItems / DRILLDOWN_PAGE_SIZE));
  const safePageIndex = Math.min(pageIndex, pageCount - 1);

  const paginatedPlannedItems = React.useMemo(
    () =>
      plannedData.items.slice(
        safePageIndex * DRILLDOWN_PAGE_SIZE,
        (safePageIndex + 1) * DRILLDOWN_PAGE_SIZE
      ),
    [plannedData.items, safePageIndex]
  );

  const paginatedRealizedItems = React.useMemo(
    () =>
      realizedData.items.slice(
        safePageIndex * DRILLDOWN_PAGE_SIZE,
        (safePageIndex + 1) * DRILLDOWN_PAGE_SIZE
      ),
    [realizedData.items, safePageIndex]
  );

  const startRow =
    totalItems === 0 ? 0 : safePageIndex * DRILLDOWN_PAGE_SIZE + 1;
  const endRow = Math.min(
    (safePageIndex + 1) * DRILLDOWN_PAGE_SIZE,
    totalItems
  );
  const formattedEndRow =
    endRow > 0 && endRow < 10 ? `0${endRow}` : String(endRow);

  return {
    selection,
    isOpen: selection !== null,
    openDrilldown,
    closeDrilldown,
    clearMonthFilter,
    plannedItems: paginatedPlannedItems,
    realizedItems: paginatedRealizedItems,
    totalItems,
    totalCents:
      selection?.mode === "PLANNED"
        ? plannedData.totalCents
        : realizedData.totalCents,
    pageIndex: safePageIndex,
    pageCount,
    setPageIndex,
    startRow,
    formattedEndRow,
    canPreviousPage: safePageIndex > 0,
    canNextPage: safePageIndex < pageCount - 1,
  };
}
