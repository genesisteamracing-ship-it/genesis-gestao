"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  Receipt,
  X,
} from "lucide-react";
import { tv } from "tailwind-variants";
import { useLocale } from "@/components/i18n/locale-provider";
import {
  ACQUISITION_STRATEGY_LABELS,
  TRACKING_METHOD_LABELS,
} from "@/lib/constants";
import { translateUiText } from "@/lib/i18n/translations";
import { formatCurrencyFromCents, formatDateBR } from "@/lib/utils";
import { useSeasonMonthLabel } from "@/providers/season-provider";
import type { BudgetResourceDTO, TransactionDTO } from "@/types/financial";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StateView } from "@/components/ui/state-view";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SectorDrilldownSelection } from "./use-sector-drilldown";

const drilldownHeaderStyles = tv({
  slots: {
    iconWrap: "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
    totalValue: "font-mono text-sm sm:text-base font-bold",
  },
  variants: {
    mode: {
      PLANNED: {
        iconWrap: "bg-primary/15 text-primary",
        totalValue: "text-primary",
      },
      REALIZED: {
        iconWrap: "bg-warning/15 text-warning",
        totalValue: "text-foreground",
      },
    },
  },
  defaultVariants: {
    mode: "PLANNED",
  },
});

interface SectorDrilldownDialogProps {
  open: boolean;
  selection: SectorDrilldownSelection | null;
  plannedItems: BudgetResourceDTO[];
  realizedItems: TransactionDTO[];
  totalItems: number;
  totalCents: number;
  pageIndex: number;
  pageCount: number;
  startRow: number;
  formattedEndRow: string;
  canPreviousPage: boolean;
  canNextPage: boolean;
  onPageChange: (page: number) => void;
  onClearMonthFilter: () => void;
  onOpenChange: (open: boolean) => void;
}

export function SectorDrilldownDialog({
  open,
  selection,
  plannedItems,
  realizedItems,
  totalItems,
  totalCents,
  pageIndex,
  pageCount,
  startRow,
  formattedEndRow,
  canPreviousPage,
  canNextPage,
  onPageChange,
  onClearMonthFilter,
  onOpenChange,
}: SectorDrilldownDialogProps) {
  const { locale } = useLocale();
  const isEn = locale === "en-US";
  const getMonthLabel = useSeasonMonthLabel();

  if (!selection) return null;

  const isPlanned = selection.mode === "PLANNED";
  const styles = drilldownHeaderStyles({ mode: selection.mode });
  const translatedSector = isEn
    ? translateUiText(selection.sectorLabel, locale)
    : selection.sectorLabel;
  const titlePrefix = isPlanned
    ? isEn
      ? "Planned"
      : "Planejado"
    : isEn
      ? "Actual"
      : "Realizado";
  const entityLabel = isPlanned
    ? isEn
      ? "resources"
      : "recursos"
    : isEn
      ? "transactions"
      : "lançamentos";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader className="border-b border-border pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pr-6">
            <div className="flex items-center gap-3 min-w-0">
              <div className={styles.iconWrap()}>
                {isPlanned ? (
                  <ClipboardList className="h-4 w-4" />
                ) : (
                  <Receipt className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base sm:text-lg font-bold text-foreground truncate">
                  {titlePrefix} — {translatedSector}
                </DialogTitle>
                {selection.month !== null && (
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-xs font-medium text-muted-foreground">
                      {isEn ? "Month:" : "Mês:"}{" "}
                      {getMonthLabel(selection.month)}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={onClearMonthFilter}
                      className="h-6 px-1.5 text-xs text-primary hover:text-primary"
                    >
                      <X className="h-3 w-3 mr-0.5" />
                      <span>{isEn ? "All months" : "Todos os meses"}</span>
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 shrink-0">
              <span className="text-xs font-semibold text-muted-foreground">
                {isEn ? "Total:" : "Total:"}
              </span>
              <span className={styles.totalValue()}>
                {formatCurrencyFromCents(totalCents)}
              </span>
            </div>
          </div>
        </DialogHeader>

        {totalItems === 0 ? (
          <div className="py-6">
            <StateView
              state="empty"
              title={
                isPlanned
                  ? isEn
                    ? "No planned resources in this sector"
                    : "Nenhum recurso planejado neste setor"
                  : isEn
                    ? "No actual expenses in this sector"
                    : "Nenhum gasto realizado neste setor"
              }
              description={
                selection.month !== null
                  ? isEn
                    ? "Try clearing the month filter to view all items for this sector."
                    : "Limpe o filtro de mês para visualizar todos os registros deste setor."
                  : undefined
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative w-full overflow-x-auto rounded-xl border border-border">
              {isPlanned ? (
                <Table>
                  <TableHeader className="bg-muted [&_tr]:border-0">
                    <TableRow className="hover:bg-muted">
                      <TableHead className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-foreground whitespace-nowrap">
                        {isEn ? "Code" : "Código"}
                      </TableHead>
                      <TableHead className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-foreground whitespace-nowrap">
                        {isEn ? "Resource & Category" : "Recurso & Categoria"}
                      </TableHead>
                      <TableHead className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-foreground whitespace-nowrap">
                        {isEn ? "Month" : "Mês"}
                      </TableHead>
                      <TableHead className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-foreground whitespace-nowrap">
                        {isEn ? "Acquisition" : "Aquisição"}
                      </TableHead>
                      <TableHead className="py-3 px-3 text-right text-xs font-bold uppercase tracking-wider text-foreground whitespace-nowrap">
                        {isEn ? "Planned" : "Planejado"}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {plannedItems.map((item) => (
                      <TableRow
                        key={item.id}
                        className="border-b border-border/60 hover:bg-muted/30"
                      >
                        <TableCell className="py-3 px-3 font-mono text-xs font-semibold text-foreground whitespace-nowrap">
                          {item.code}
                        </TableCell>
                        <TableCell className="py-3 px-3 min-w-[200px]">
                          <div className="text-xs sm:text-sm font-semibold text-foreground">
                            {item.resourceName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {item.categoryName} • {item.allocatedTo}
                          </div>
                          {item.createdByName && (
                            <div className="text-[11px] text-muted-foreground/80">
                              {isEn ? "Created by" : "Lançado por"}:{" "}
                              {item.createdByName}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-xs text-foreground whitespace-nowrap">
                          {getMonthLabel(item.plannedMonth)}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-xs text-muted-foreground whitespace-nowrap">
                          {translateUiText(
                            ACQUISITION_STRATEGY_LABELS[
                              item.acquisitionStrategy
                            ],
                            locale
                          )}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-right font-mono text-xs sm:text-sm font-bold text-foreground whitespace-nowrap">
                          {formatCurrencyFromCents(item.plannedAmountCents)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <Table>
                  <TableHeader className="bg-muted [&_tr]:border-0">
                    <TableRow className="hover:bg-muted">
                      <TableHead className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-foreground whitespace-nowrap">
                        {isEn ? "Date" : "Data"}
                      </TableHead>
                      <TableHead className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-foreground whitespace-nowrap">
                        {isEn
                          ? "Description & Category"
                          : "Descrição & Categoria"}
                      </TableHead>
                      <TableHead className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-foreground whitespace-nowrap">
                        {isEn ? "Month" : "Mês"}
                      </TableHead>
                      <TableHead className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-foreground whitespace-nowrap">
                        {isEn ? "Document" : "Comprovante"}
                      </TableHead>
                      <TableHead className="py-3 px-3 text-right text-xs font-bold uppercase tracking-wider text-foreground whitespace-nowrap">
                        {isEn ? "Actual" : "Realizado"}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {realizedItems.map((tx) => (
                      <TableRow
                        key={tx.id}
                        className="border-b border-border/60 hover:bg-muted/30"
                      >
                        <TableCell className="py-3 px-3 font-mono text-xs text-foreground whitespace-nowrap">
                          {formatDateBR(tx.date)}
                        </TableCell>
                        <TableCell className="py-3 px-3 min-w-[200px]">
                          <div className="text-xs sm:text-sm font-semibold text-foreground">
                            {tx.description}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {tx.categoryName}
                            {tx.budgetResourceCode
                              ? ` • ${tx.budgetResourceCode}`
                              : ""}
                          </div>
                          {tx.createdByName && (
                            <div className="text-[11px] text-muted-foreground/80">
                              {isEn ? "Created by" : "Lançado por"}:{" "}
                              {tx.createdByName}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-xs text-foreground whitespace-nowrap">
                          {getMonthLabel(tx.referenceMonth)}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-xs text-muted-foreground whitespace-nowrap">
                          <div>
                            {translateUiText(
                              TRACKING_METHOD_LABELS[tx.trackingMethod],
                              locale
                            )}
                          </div>
                          {tx.documentRef && (
                            <div className="font-mono text-[11px]">
                              {tx.documentRef}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="py-3 px-3 text-right font-mono text-xs sm:text-sm font-bold text-foreground whitespace-nowrap">
                          {formatCurrencyFromCents(tx.amountCents)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

            {/* Paginação Padrão (10 itens fixos e 4 controles) */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 pt-1">
              <p className="text-xs sm:text-sm font-medium text-muted-foreground text-center sm:text-left">
                {isEn
                  ? `Showing ${startRow}-${formattedEndRow} of ${totalItems} ${entityLabel}`
                  : `Mostrando ${startRow}-${formattedEndRow} de ${totalItems} ${entityLabel}`}
              </p>

              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-medium text-muted-foreground whitespace-nowrap">
                  {isEn
                    ? `Page ${pageIndex + 1} of ${pageCount}`
                    : `Página ${pageIndex + 1} de ${pageCount}`}
                </span>
                <div className="inline-flex items-center overflow-hidden rounded-lg border border-border bg-card shadow-2xs">
                  <button
                    type="button"
                    onClick={() => onPageChange(0)}
                    disabled={!canPreviousPage}
                    aria-label="Primeira página"
                    title="Primeira página"
                    className="flex h-8 w-8 items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPageChange(Math.max(0, pageIndex - 1))}
                    disabled={!canPreviousPage}
                    aria-label="Página anterior"
                    title="Página anterior"
                    className="flex h-8 w-8 items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onPageChange(Math.min(pageCount - 1, pageIndex + 1))
                    }
                    disabled={!canNextPage}
                    aria-label="Próxima página"
                    title="Próxima página"
                    className="flex h-8 w-8 items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPageChange(pageCount - 1)}
                    disabled={!canNextPage}
                    aria-label="Última página"
                    title="Última página"
                    className="flex h-8 w-8 items-center justify-center text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
