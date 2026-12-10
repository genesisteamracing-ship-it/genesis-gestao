"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ImageOff,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { EngineeringWheelDTO } from "@/types/engineering";
import { WheelRowActions } from "./wheel-row-actions";
import { wheelPageStyles, wheelSelectBoxStyles } from "./wheel-styles";

export interface WheelsTableProps {
  wheels: EngineeringWheelDTO[];
  selectedIds: string[];
  isAtSelectionLimit: boolean;
  canEdit: boolean;
  onToggleSelect: (wheelId: string) => void;
  onEdit: (wheel: EngineeringWheelDTO) => void;
  onDelete: (wheel: EngineeringWheelDTO) => void;
}

function WheelThumbnail({ src, alt }: { src: string; alt: string }) {
  const [hasError, setHasError] = React.useState(false);
  const styles = wheelPageStyles();

  if (!src || hasError) {
    return (
      <div className={styles.thumbFallback()} aria-label="Imagem indisponível">
        <ImageOff className="h-4 w-4" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
      className={styles.thumb()}
    />
  );
}

export function WheelsTable({
  wheels,
  selectedIds,
  isAtSelectionLimit,
  canEdit,
  onToggleSelect,
  onEdit,
  onDelete,
}: WheelsTableProps) {
  const styles = wheelPageStyles();

  const columns = React.useMemo<ColumnDef<EngineeringWheelDTO>[]>(() => {
    const baseCols: ColumnDef<EngineeringWheelDTO>[] = [
      {
        id: "select",
        header: () => <span className="sr-only">Selecionar</span>,
        cell: ({ row }) => {
          const wheel = row.original;
          const isSelected = selectedIds.includes(wheel.id);
          const isDisabled = !isSelected && isAtSelectionLimit;

          return (
            <button
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              aria-label={`Selecionar ${wheel.name} para comparação`}
              disabled={isDisabled}
              title={
                isDisabled
                  ? "Limite máximo de 6 rodas selecionadas atingido"
                  : `Selecionar ${wheel.name}`
              }
              onClick={() => onToggleSelect(wheel.id)}
              className={wheelSelectBoxStyles({ checked: isSelected })}
            >
              {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          );
        },
      },
      {
        accessorKey: "name",
        header: "Versão da Roda",
        cell: ({ row }) => {
          const wheel = row.original;
          return (
            <div className="flex min-w-0 items-center gap-3">
              <WheelThumbnail src={wheel.imageUrl} alt={wheel.name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {wheel.name}
                </p>
                {wheel.notes && (
                  <p className="truncate text-xs text-muted-foreground max-w-[240px]">
                    {wheel.notes}
                  </p>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "weightGrams",
        header: "Peso",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums text-foreground">
            {row.original.weightGrams.toLocaleString("pt-BR")} g
          </span>
        ),
      },
      {
        accessorKey: "diameterMm",
        header: "Diâmetro",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums text-foreground">
            {row.original.diameterMm.toLocaleString("pt-BR")} mm
          </span>
        ),
      },
      {
        accessorKey: "momentOfInertiaGmm2",
        header: "Inércia",
        cell: ({ row }) => {
          const inertia = row.original.momentOfInertiaGmm2;
          return (
            <span className="text-sm tabular-nums text-foreground">
              {inertia != null
                ? `${inertia.toLocaleString("pt-BR")} g·mm²`
                : "—"}
            </span>
          );
        },
      },
      {
        accessorKey: "peakRpm",
        header: "RPM Máx",
        cell: ({ row }) => (
          <span className="text-sm font-medium tabular-nums text-foreground">
            {row.original.peakRpm.toLocaleString("pt-BR")}
          </span>
        ),
      },
      {
        accessorKey: "decayRateRpmPerSec",
        header: "Decaimento",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums text-muted-foreground">
            {row.original.decayRateRpmPerSec.toLocaleString("pt-BR")} RPM/s
          </span>
        ),
      },
      {
        accessorKey: "spinDurationSec",
        header: "Captura",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums text-muted-foreground">
            {row.original.spinDurationSec.toLocaleString("pt-BR")} s
          </span>
        ),
      },
    ];

    if (canEdit) {
      baseCols.push({
        id: "actions",
        header: () => <span className="sr-only">Ações</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <WheelRowActions
              wheel={row.original}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </div>
        ),
      });
    }

    return baseCols;
  }, [
    canEdit,
    isAtSelectionLimit,
    onDelete,
    onEdit,
    onToggleSelect,
    selectedIds,
  ]);

  const table = useReactTable({
    data: wheels,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: 10,
      },
    },
  });

  const totalFiltered = wheels.length;
  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const startRow = totalFiltered === 0 ? 0 : pageIndex * pageSize + 1;
  const formattedEndRow = Math.min(totalFiltered, (pageIndex + 1) * pageSize);

  return (
    <div className="space-y-3">
      <div className={styles.tableCard()}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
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
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 px-1 pt-1 sm:flex-row">
        <p className="text-center text-xs font-medium text-muted-foreground sm:text-left sm:text-sm">
          Mostrando {startRow}-{formattedEndRow} de {totalFiltered} rodas
        </p>

        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap text-xs font-medium text-muted-foreground sm:text-sm">
            Página {pageIndex + 1} de {Math.max(1, table.getPageCount())}
          </span>
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-border bg-card shadow-2xs">
            <button
              type="button"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              aria-label="Primeira página"
              title="Primeira página"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Página anterior"
              title="Página anterior"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Próxima página"
              title="Próxima página"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              aria-label="Última página"
              title="Última página"
              className="flex h-8 w-8 cursor-pointer items-center justify-center text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
