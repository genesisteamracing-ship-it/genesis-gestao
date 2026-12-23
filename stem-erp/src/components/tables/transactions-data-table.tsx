"use client";

import * as React from "react";
import { flexRender, type ColumnDef } from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  FileText,
  Filter,
  Loader2,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  DELIVERY_GROUP_LABELS,
  TRACKING_METHOD_LABELS,
} from "@/lib/constants";
import {
  deliveryGroupValues,
  trackingMethodValues,
} from "@/lib/validations/financial";
import { formatCurrencyFromCents, formatDateBR } from "@/lib/utils";
import {
  useSeasonMonthLabel,
  useSeasonMonths,
} from "@/providers/season-provider";
import type {
  BudgetResourceDTO,
  CategoryDTO,
  TransactionDTO,
} from "@/types/financial";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StateView } from "@/components/ui/state-view";
import { useTransactionsTable } from "@/components/tables/use-transactions-table";
import { TransactionRowActions } from "@/components/tables/transaction-row-actions";

interface TransactionsDataTableProps {
  transactions: TransactionDTO[];
  categories?: CategoryDTO[];
  budgetResources?: BudgetResourceDTO[];
  teamName?: string;
  isLoading?: boolean;
}

function getTrackingBadgeVariant(
  method: TransactionDTO["trackingMethod"]
): BadgeProps["variant"] {
  switch (method) {
    case "NFE":
      return "success";
    case "SPONSOR_CONTRACT":
      return "purple";
    case "BANK_PIX_STATEMENT":
      return "warning";
    case "RECEIPT":
      return "magenta";
    default:
      return "secondary";
  }
}

export function TransactionsDataTable({
  transactions,
  categories = [],
  budgetResources = [],
  teamName,
  isLoading = false,
}: TransactionsDataTableProps) {
  const seasonMonths = useSeasonMonths();
  const getMonthLabel = useSeasonMonthLabel();

  const columns = React.useMemo<ColumnDef<TransactionDTO>[]>(
    () => [
      {
        id: "code",
        accessorFn: (row) =>
          row.documentRef ?? row.budgetResourceCode ?? row.id.slice(0, 6),
        header: "ID / REF",
        cell: ({ row }) => (
          <span className="font-mono text-sm font-semibold text-foreground">
            {row.original.documentRef ??
              row.original.budgetResourceCode ??
              row.original.id.slice(0, 7).toUpperCase()}
          </span>
        ),
      },
      {
        accessorKey: "description",
        header: "DESCRIÇÃO",
        cell: ({ row }) => (
          <div className="space-y-0.5">
            <div className="font-semibold text-foreground">
              {row.original.description}
            </div>
            {row.original.budgetResourceCode && (
              <div className="text-xs text-muted-foreground">
                Vínculo: {row.original.budgetResourceCode} |{" "}
                {row.original.budgetResourceName}
              </div>
            )}
            {row.original.createdByName && (
              <div className="text-[11px] text-muted-foreground/80">
                Lançado por: {row.original.createdByName}
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "deliveryGroup",
        header: "GRUPO & CATEGORIA",
        filterFn: "equalsString",
        cell: ({ row }) => (
          <div className="space-y-0.5">
            <div className="font-medium text-foreground">
              {DELIVERY_GROUP_LABELS[row.original.deliveryGroup]}
            </div>
            <div className="text-xs text-muted-foreground">
              {row.original.categoryName}
            </div>
          </div>
        ),
      },
      {
        id: "referenceMonth",
        accessorFn: (row) => String(row.referenceMonth),
        header: "DATA",
        filterFn: "equalsString",
        cell: ({ row }) => (
          <div className="space-y-0.5">
            <div className="text-sm font-medium text-foreground">
              {formatDateBR(row.original.date)}
            </div>
            <div className="text-xs text-muted-foreground">
              {getMonthLabel(row.original.referenceMonth)}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "type",
        header: "TIPO / VALOR",
        filterFn: "equalsString",
        cell: ({ row }) => {
          const isOrigin = row.original.type === "ORIGIN";
          return (
            <div className="space-y-0.5">
              <div
                className={`font-mono text-sm font-bold ${
                  isOrigin ? "text-success" : "text-destructive"
                }`}
              >
                {isOrigin ? "+" : "-"}{" "}
                {formatCurrencyFromCents(row.original.amountCents)}
              </div>
              <div className="text-xs text-muted-foreground">
                {isOrigin ? "Origem (Receita)" : "Aplicação (Despesa)"}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "trackingMethod",
        header: "STATUS / COMPROVANTE",
        filterFn: "equalsString",
        cell: ({ row }) => (
          <Badge
            variant={getTrackingBadgeVariant(row.original.trackingMethod)}
            className="min-w-[140px]"
          >
            {TRACKING_METHOD_LABELS[row.original.trackingMethod]}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: "AÇÕES",
        cell: ({ row }) => (
          <TransactionRowActions
            transaction={row.original}
            categories={categories}
            budgetResources={budgetResources}
          />
        ),
      },
    ],
    [categories, budgetResources, getMonthLabel]
  );

  const {
    table,
    globalFilter,
    setGlobalFilter,
    selectedMonth,
    selectedDeliveryGroup,
    selectedTrackingMethod,
    totalFiltered,
    startRow,
    formattedEndRow,
    handleExportCsv,
    triggerPdf,
    isExportingPdf,
    resetFilters,
  } = useTransactionsTable(transactions, columns, teamName);

  if (isLoading) {
    return <StateView state="loading" />;
  }

  return (
    <div id="tabela-lancamentos" className="space-y-4">
      {/* 1. Busca rápida + Exportação */}
      <div className="flex w-full flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
          <Input
            placeholder="Buscar descrição ou NF-e..."
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="h-11 w-full rounded-xl border-input bg-card pl-10 text-sm"
          />
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 shrink-0">
          <Button
            variant="outline"
            onClick={handleExportCsv}
            className="h-10 sm:h-11 w-full sm:w-auto rounded-xl border-border bg-card font-semibold text-foreground hover:bg-muted px-4"
          >
            <Download className="h-4 w-4" />
            <span>Exportar CSV</span>
          </Button>
          <Button
            variant="outline"
            onClick={triggerPdf}
            disabled={isExportingPdf || totalFiltered === 0}
            className="h-10 sm:h-11 w-full sm:w-auto rounded-xl border-border bg-card font-semibold text-foreground hover:bg-muted px-4"
          >
            {isExportingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            <span>{isExportingPdf ? "Exportando..." : "Relatório PDF"}</span>
          </Button>
        </div>
      </div>

      {/* 2. Barra de Filtros Responsiva */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center w-full gap-2 lg:gap-0 overflow-hidden rounded-xl border border-border bg-muted/40 p-2 lg:p-0 shadow-2xs">
        <div className="hidden lg:flex items-center justify-center border-r border-border bg-card px-4 py-3 shrink-0">
          <Filter className="h-4 w-4 text-foreground" />
        </div>

        <div className="hidden lg:flex items-center border-r border-border bg-card px-4 py-3 text-xs font-bold text-foreground uppercase tracking-wider shrink-0">
          Filtros
        </div>

        <div className="flex-1 min-w-[130px] rounded-lg lg:rounded-none border lg:border-0 lg:border-r border-border bg-card">
          <Select
            value={selectedMonth}
            onValueChange={(val) =>
              table
                .getColumn("referenceMonth")
                ?.setFilterValue(val === "ALL" ? undefined : val)
            }
          >
            <SelectTrigger className="h-10 lg:h-full w-full rounded-none border-0 bg-transparent px-3 py-2 text-xs font-bold text-foreground shadow-none focus:ring-0">
              <SelectValue placeholder="Data / Mês" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Data / Mês</SelectItem>
              {seasonMonths.map((m) => (
                <SelectItem key={m.index} value={String(m.index)}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 min-w-[160px] rounded-lg lg:rounded-none border lg:border-0 lg:border-r border-border bg-card">
          <Select
            value={selectedDeliveryGroup}
            onValueChange={(val) =>
              table
                .getColumn("deliveryGroup")
                ?.setFilterValue(val === "ALL" ? undefined : val)
            }
          >
            <SelectTrigger className="h-10 lg:h-full w-full rounded-none border-0 bg-transparent px-3 py-2 text-xs font-bold text-foreground shadow-none focus:ring-0">
              <SelectValue placeholder="Grupo de Entrega" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Grupo de Entrega</SelectItem>
              {deliveryGroupValues.map((group) => (
                <SelectItem key={group} value={group}>
                  {DELIVERY_GROUP_LABELS[group]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 min-w-[160px] rounded-lg lg:rounded-none border lg:border-0 lg:border-r border-border bg-card sm:col-span-2 lg:col-span-1">
          <Select
            value={selectedTrackingMethod}
            onValueChange={(val) =>
              table
                .getColumn("trackingMethod")
                ?.setFilterValue(val === "ALL" ? undefined : val)
            }
          >
            <SelectTrigger className="h-10 lg:h-full w-full rounded-none border-0 bg-transparent px-3 py-2 text-xs font-bold text-foreground shadow-none focus:ring-0">
              <SelectValue placeholder="Comprovante" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Status / Comprovante</SelectItem>
              {trackingMethodValues.map((method) => (
                <SelectItem key={method} value={method}>
                  {TRACKING_METHOD_LABELS[method]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="flex items-center justify-center gap-2 rounded-lg lg:rounded-none bg-card px-4 py-2.5 lg:py-3 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 cursor-pointer shrink-0 border lg:border-0 border-border sm:col-span-2 lg:col-span-1"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Resetar Filtros</span>
        </button>
      </div>

      {/* 3. Tabela com Rolagem Suave */}
      <div className="relative w-full overflow-x-auto rounded-2xl border border-border bg-card shadow-[0_6px_24px_-4px_rgba(16,24,40,0.03)]">
        <Table>
          <TableHeader className="bg-muted/40 border-b border-border">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-muted/40">
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="h-12 px-6 py-3.5 text-xs font-extrabold uppercase tracking-wider text-foreground"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="border-b border-border/50 hover:bg-muted/30"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className="px-6 py-4 text-sm text-foreground"
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="p-8 text-center"
                >
                  <StateView
                    state="empty"
                    title="Nenhum lançamento encontrado"
                    description="Não há transações no livro caixa para os filtros aplicados."
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* 4. Paginação */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 pt-1">
        <p className="text-xs sm:text-sm font-medium text-muted-foreground text-center sm:text-left">
          Mostrando {startRow}-{formattedEndRow} de {totalFiltered} lançamentos
        </p>

        <div className="flex items-center gap-2">
          <span className="text-xs sm:text-sm font-medium text-muted-foreground whitespace-nowrap">
            Página {table.getState().pagination.pageIndex + 1} de{" "}
            {Math.max(1, table.getPageCount())}
          </span>
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-border bg-card shadow-2xs">
            <button
              type="button"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              aria-label="Primeira página"
              title="Primeira página"
              className="flex h-8 w-8 items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Página anterior"
              title="Página anterior"
              className="flex h-8 w-8 items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Próxima página"
              title="Próxima página"
              className="flex h-8 w-8 items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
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
  );
}
