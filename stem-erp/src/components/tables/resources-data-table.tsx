"use client";

import * as React from "react";
import { flexRender, type ColumnDef } from "@tanstack/react-table";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  Download,
  FileText,
  Filter,
  Loader2,
  RotateCcw,
  Search,
} from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import { useDynamicTranslations } from "@/hooks/use-dynamic-translations";
import {
  ACQUISITION_STRATEGY_LABELS,
  DELIVERY_GROUP_LABELS,
  RESOURCE_CLASSIFICATION_LABELS,
} from "@/lib/constants";
import { translateUiText } from "@/lib/i18n/translations";
import {
  acquisitionStrategyValues,
  deliveryGroupValues,
  resourceClassificationValues,
} from "@/lib/validations/financial";
import { formatCurrencyFromCents } from "@/lib/utils";
import {
  useSeasonMonthLabel,
  useSeasonMonths,
} from "@/providers/season-provider";
import type {
  BudgetResourceDTO,
  CategoryDTO,
  DeliveryGroupScheduleRow,
  OwnFundsMethodDTO,
  SponsorStakeholderOptionDTO,
  TeamMemberOptionDTO,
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
import { useResourcesTable } from "@/components/tables/use-resources-table";
import { ResourceRowActions } from "@/components/tables/resource-row-actions";

interface ResourcesDataTableProps {
  resources: BudgetResourceDTO[];
  schedule?: DeliveryGroupScheduleRow[];
  categories?: CategoryDTO[];
  ownFundsMethods?: OwnFundsMethodDTO[];
  sponsorStakeholders?: SponsorStakeholderOptionDTO[];
  teamMembers?: TeamMemberOptionDTO[];
  teamName?: string;
  seasonLabel?: string;
  isLoading?: boolean;
}

function getStrategyBadgeVariant(
  strategy: BudgetResourceDTO["acquisitionStrategy"]
): BadgeProps["variant"] {
  switch (strategy) {
    case "FINANCIAL_SPONSOR":
      return "success";
    case "BARTER_PARTNERSHIP":
      return "warning";
    case "DIRECT_PURCHASE":
    case "OWN_FUNDS_RAFFLE":
      return "magenta";
    default:
      return "secondary";
  }
}

function getClassificationBadgeVariant(
  classification: BudgetResourceDTO["classification"]
): BadgeProps["variant"] {
  return classification === "ESSENTIAL" ? "default" : "outline";
}

export function ResourcesDataTable({
  resources,
  schedule = [],
  categories = [],
  ownFundsMethods = [],
  sponsorStakeholders = [],
  teamMembers = [],
  teamName,
  seasonLabel,
  isLoading = false,
}: ResourcesDataTableProps) {
  const { locale } = useLocale();
  const isEn = locale === "en-US";
  const seasonMonths = useSeasonMonths();
  const getMonthLabel = useSeasonMonthLabel();

  const dynamicResourceTexts = React.useMemo(
    () =>
      resources.flatMap((item) => [
        item.resourceName,
        item.categoryName,
        item.allocatedTo,
      ]),
    [resources]
  );

  const { translate: translateResourceText } = useDynamicTranslations(
    dynamicResourceTexts,
    "Budget Planning table (planned resources, categories, and owners)"
  );

  const monthLabels = React.useMemo<Record<number, string>>(
    () =>
      Object.fromEntries(seasonMonths.map((month) => [month.index, month.label])),
    [seasonMonths]
  );

  const columns = React.useMemo<ColumnDef<BudgetResourceDTO>[]>(
    () => [
      {
        accessorKey: "code",
        header: "ID",
        cell: ({ row }) => (
          <span className="font-mono text-sm font-semibold text-foreground">
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: "resourceName",
        header: isEn ? "RESOURCE" : "RECURSO",
        cell: ({ row }) => (
          <div className="space-y-0.5">
            <div className="font-semibold text-foreground">
              {translateResourceText(row.original.resourceName)}
            </div>
            <div className="text-xs text-muted-foreground">
              {isEn ? "Owner" : "Responsável"}:{" "}
              {translateResourceText(row.original.allocatedTo)}
            </div>
            {row.original.createdByName && (
              <div className="text-[11px] text-muted-foreground/80">
                {isEn ? "Created by" : "Lançado por"}:{" "}
                {row.original.createdByName}
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "deliveryGroup",
        header: isEn ? "GROUP & CATEGORY" : "GRUPO & CATEGORIA",
        filterFn: "equalsString",
        cell: ({ row }) => (
          <div className="space-y-0.5">
            <div className="font-medium text-foreground">
              {translateUiText(
                DELIVERY_GROUP_LABELS[row.original.deliveryGroup],
                locale
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {translateResourceText(row.original.categoryName)}
            </div>
          </div>
        ),
      },
      {
        id: "plannedMonth",
        accessorFn: (row) => String(row.plannedMonth),
        header: isEn ? "SCHEDULE" : "CRONOGRAMA",
        filterFn: "equalsString",
        cell: ({ row }) => (
          <div className="text-sm text-foreground">
            {getMonthLabel(row.original.plannedMonth)}{" "}
            <span className="text-xs text-muted-foreground">
              ({row.original.utilizationForecast}% {isEn ? "usage" : "uso"})
            </span>
          </div>
        ),
      },
      {
        accessorKey: "plannedAmountCents",
        header: "ORÇADO / REALIZADO",
        cell: ({ row }) => {
          const planned = row.original.plannedAmountCents;
          const realized = row.original.realizedAmountCents;
          const exceeded = realized > planned;
          return (
            <div className="space-y-0.5 font-mono text-xs">
              <div className="font-bold text-foreground">
                {formatCurrencyFromCents(planned)}
              </div>
              <div
                className={`text-[11px] ${
                  exceeded
                    ? "font-semibold text-destructive"
                    : realized > 0
                    ? "text-success"
                    : "text-muted-foreground/60"
                }`}
              >
                Real: {formatCurrencyFromCents(realized)}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "classification",
        header: isEn ? "CLASSIFICATION" : "CLASSIFICAÇÃO",
        filterFn: "equalsString",
        cell: ({ row }) => {
          const classification = row.original.classification;
          return (
            <Badge
              variant={getClassificationBadgeVariant(classification)}
              className="min-w-[88px]"
            >
              {translateUiText(
                RESOURCE_CLASSIFICATION_LABELS[classification],
                locale
              )}
            </Badge>
          );
        },
      },
      {
        accessorKey: "acquisitionStrategy",
        header: "STATUS / AQUISIÇÃO",
        filterFn: "equalsString",
        cell: ({ row }) => {
          const strategy = row.original.acquisitionStrategy;
          const detail =
            strategy === "OWN_FUNDS_RAFFLE" || strategy === "DIRECT_PURCHASE"
              ? row.original.ownFundsMethodName
              : row.original.stakeholderOrganization ||
                row.original.stakeholderName;
          return (
            <div className="space-y-1">
              <Badge
                variant={getStrategyBadgeVariant(strategy)}
                className="min-w-[140px]"
              >
                {translateUiText(ACQUISITION_STRATEGY_LABELS[strategy], locale)}
              </Badge>
              {detail && (
                <div className="text-xs text-muted-foreground truncate max-w-[180px]">
                  {detail}
                </div>
              )}
            </div>
          );
        },
      },
      {
        id: "actions",
        header: "AÇÕES",
        cell: ({ row }) => (
          <ResourceRowActions
            resource={row.original}
            categories={categories}
            ownFundsMethods={ownFundsMethods}
            sponsorStakeholders={sponsorStakeholders}
            teamMembers={teamMembers}
          />
        ),
      },
    ],
    [
      categories,
      ownFundsMethods,
      sponsorStakeholders,
      teamMembers,
      getMonthLabel,
      isEn,
      locale,
      translateResourceText,
    ]
  );

  const {
    table,
    globalFilter,
    setGlobalFilter,
    selectedMonth,
    selectedDeliveryGroup,
    selectedStrategy,
    selectedClassification,
    totalFiltered,
    startRow,
    formattedEndRow,
    handleExportCsv,
    triggerPdf,
    isExportingPdf,
    triggerResourceManagementPdf,
    isExportingResourceManagementPdf,
    triggerSectorExpenditurePdf,
    isExportingSectorExpenditurePdf,
    resetFilters,
  } = useResourcesTable(resources, columns, {
    teamName,
    seasonLabel,
    monthLabels,
    schedule,
    locale,
  });

  if (isLoading) {
    return <StateView state="loading" />;
  }

  return (
    <div id="tabela-recursos" className="space-y-4">
      {/* 1. Busca rápida + Exportação */}
      <div className="flex w-full flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
          <Input
            placeholder="Buscar recurso ou código..."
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
          <Button
            variant="outline"
            onClick={triggerResourceManagementPdf}
            disabled={isExportingResourceManagementPdf || totalFiltered === 0}
            className="h-10 sm:h-11 w-full sm:w-auto rounded-xl border-border bg-card font-semibold text-foreground hover:bg-muted px-4"
          >
            {isExportingResourceManagementPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ClipboardList className="h-4 w-4" />
            )}
            <span>
              {isExportingResourceManagementPdf
                ? "Exportando..."
                : "PDF Gestão de Recursos"}
            </span>
          </Button>
          {schedule.length > 0 && (
            <Button
              variant="outline"
              onClick={triggerSectorExpenditurePdf}
              disabled={isExportingSectorExpenditurePdf}
              className="h-10 sm:h-11 w-full sm:w-auto rounded-xl border-border bg-card font-semibold text-foreground hover:bg-muted px-4"
            >
              {isExportingSectorExpenditurePdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <BarChart3 className="h-4 w-4 text-primary" />
              )}
              <span>
                {isExportingSectorExpenditurePdf
                  ? isEn
                    ? "Exporting..."
                    : "Exportando..."
                  : isEn
                    ? "PDF Planned vs. Actual"
                    : "PDF Planejado x Realizado"}
              </span>
            </Button>
          )}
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
                .getColumn("plannedMonth")
                ?.setFilterValue(val === "ALL" ? undefined : val)
            }
          >
            <SelectTrigger className="h-10 lg:h-full w-full rounded-none border-0 bg-transparent px-3 py-2 text-xs font-bold text-foreground shadow-none focus:ring-0">
              <SelectValue placeholder="Mês" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os Meses</SelectItem>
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

        <div className="flex-1 min-w-[150px] rounded-lg lg:rounded-none border lg:border-0 lg:border-r border-border bg-card">
          <Select
            value={selectedClassification}
            onValueChange={(val) =>
              table
                .getColumn("classification")
                ?.setFilterValue(val === "ALL" ? undefined : val)
            }
          >
            <SelectTrigger className="h-10 lg:h-full w-full rounded-none border-0 bg-transparent px-3 py-2 text-xs font-bold text-foreground shadow-none focus:ring-0">
              <SelectValue placeholder="Classificação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todas as Classificações</SelectItem>
              {resourceClassificationValues.map((classification) => (
                <SelectItem key={classification} value={classification}>
                  {RESOURCE_CLASSIFICATION_LABELS[classification]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 min-w-[160px] rounded-lg lg:rounded-none border lg:border-0 lg:border-r border-border bg-card">
          <Select
            value={selectedStrategy}
            onValueChange={(val) =>
              table
                .getColumn("acquisitionStrategy")
                ?.setFilterValue(val === "ALL" ? undefined : val)
            }
          >
            <SelectTrigger className="h-10 lg:h-full w-full rounded-none border-0 bg-transparent px-3 py-2 text-xs font-bold text-foreground shadow-none focus:ring-0">
              <SelectValue placeholder="Tipo de Aquisição" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Status / Aquisição</SelectItem>
              {acquisitionStrategyValues.map((strategy) => (
                <SelectItem key={strategy} value={strategy}>
                  {ACQUISITION_STRATEGY_LABELS[strategy]}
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
                    <TableCell key={cell.id} className="px-6 py-4 text-sm text-foreground">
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
                    title="Nenhum recurso encontrado"
                    description="Não há recursos cadastrados correspondentes aos filtros selecionados."
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* 4. Paginação Responsiva */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 pt-1">
        <p className="text-xs sm:text-sm font-medium text-muted-foreground text-center sm:text-left">
          Mostrando {startRow}-{formattedEndRow} de {totalFiltered} recursos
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
