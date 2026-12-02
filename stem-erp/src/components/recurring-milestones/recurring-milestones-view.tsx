"use client";

import * as React from "react";
import type { DeliveryGroup } from "@prisma/client";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Pencil,
  Plus,
  Power,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import type { RecurringMilestoneActionResult } from "@/actions/recurring-milestone-actions";
import { DELIVERY_GROUP_SHORT_LABELS } from "@/lib/constants";
import type {
  CreateRecurringMilestoneInput,
  UpdateRecurringMilestoneInput,
} from "@/lib/workstation-desk";
import type { RecurringSectorMilestoneDTO } from "@/types/recurring-milestones";
import { RecurringMilestoneDialog } from "./recurring-milestone-dialog";
import { recurringMilestoneBadgeStyles } from "./recurring-milestone-styles";
import {
  useRecurringMilestones,
  type RecurringSectorFilterValue,
} from "./use-recurring-milestones";

const SECTORS = Object.keys(DELIVERY_GROUP_SHORT_LABELS) as DeliveryGroup[];

export interface RecurringMilestonesViewProps {
  initialItems: RecurringSectorMilestoneDTO[];
  availablePhaseNames?: string[];
  createAction?: (
    input: CreateRecurringMilestoneInput
  ) => Promise<RecurringMilestoneActionResult>;
  updateAction?: (
    input: UpdateRecurringMilestoneInput
  ) => Promise<RecurringMilestoneActionResult>;
  toggleAction?: (id: string) => Promise<RecurringMilestoneActionResult>;
  deleteAction?: (id: string) => Promise<RecurringMilestoneActionResult<null>>;
}

export function RecurringMilestonesView({
  initialItems,
  availablePhaseNames = [],
  createAction,
  updateAction,
  toggleAction,
  deleteAction,
}: RecurringMilestonesViewProps) {
  const vm = useRecurringMilestones({
    initialItems,
    createAction,
    updateAction,
    toggleAction,
    deleteAction,
  });

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingItem, setEditingItem] =
    React.useState<RecurringSectorMilestoneDTO | null>(null);

  const openCreate = () => {
    setEditingItem(null);
    setDialogOpen(true);
  };

  const openEdit = (item: RecurringSectorMilestoneDTO) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={vm.search}
              onChange={(e) => vm.setSearch(e.target.value)}
              placeholder="Buscar marco recorrente..."
              aria-label="Buscar marco recorrente"
              className="pl-9"
            />
          </div>

          <Select
            value={vm.sectorFilter}
            onValueChange={(value) =>
              vm.setSectorFilter(value as RecurringSectorFilterValue)
            }
          >
            <SelectTrigger
              aria-label="Filtrar por setor"
              className="w-full sm:w-56"
            >
              <SelectValue placeholder="Todos os filtros" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos</SelectItem>
              <SelectItem value="ALL_SECTORS">Todos os setores</SelectItem>
              {SECTORS.map((sector) => (
                <SelectItem key={sector} value={sector}>
                  {DELIVERY_GROUP_SHORT_LABELS[sector]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="w-full gap-1.5 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Novo Marco</span>
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Setor</TableHead>
              <TableHead>Marco Recorrente</TableHead>
              <TableHead className="hidden sm:table-cell">Fase</TableHead>
              <TableHead className="hidden md:table-cell">Critérios</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[72px] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vm.pageItems.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Award className="h-8 w-8 text-muted-foreground/60" />
                    <p className="font-medium text-foreground">
                      Nenhum marco recorrente cadastrado
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              vm.pageItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="text-xs font-semibold text-foreground whitespace-nowrap">
                    {item.deliveryGroup
                      ? DELIVERY_GROUP_SHORT_LABELS[item.deliveryGroup]
                      : "Todos os setores"}
                  </TableCell>
                  <TableCell className="min-w-[200px]">
                    <p className="text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                    {item.description && (
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {item.description}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-xs font-medium text-muted-foreground sm:table-cell whitespace-nowrap">
                    {item.phaseName ?? "—"}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {item.defaultCriteria.length > 0
                      ? `${item.defaultCriteria.length} critério(s)`
                      : "Padrão (1)"}
                  </TableCell>
                  <TableCell>
                    <span
                      className={recurringMilestoneBadgeStyles({
                        active: item.isActive,
                      })}
                    >
                      {item.isActive ? "Ativo" : "Inativo"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 rounded-lg border-border/80 bg-card hover:bg-muted/80 hover:text-foreground"
                          aria-label={`Ações para ${item.title}`}
                        >
                          <Settings className="h-4 w-4 text-foreground transition-transform duration-200 hover:rotate-45" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem
                          className="cursor-pointer gap-2 text-xs font-medium"
                          onClick={() => openEdit(item)}
                        >
                          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Editar</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer gap-2 text-xs font-medium"
                          onClick={() => void vm.handleToggle(item.id)}
                        >
                          <Power className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{item.isActive ? "Desativar" : "Ativar"}</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="cursor-pointer gap-2 text-xs font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
                          onClick={() => void vm.handleDelete(item.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Excluir</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Rodapé de paginação universal (fixa em 10 + 4 controles) */}
      <div className="flex flex-col items-center justify-between gap-3 px-1 pt-1 sm:flex-row">
        <p className="text-center text-xs font-medium text-muted-foreground sm:text-left sm:text-sm">
          Mostrando {vm.startRow}-{vm.endRow} de {vm.filteredItems.length} marcos
        </p>

        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap text-xs font-medium text-muted-foreground sm:text-sm">
            Página {vm.pageIndex + 1} de {vm.totalPages}
          </span>
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-border bg-card shadow-2xs">
            <button
              type="button"
              onClick={vm.goFirstPage}
              disabled={!vm.canPreviousPage}
              aria-label="Primeira página"
              title="Primeira página"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={vm.goPreviousPage}
              disabled={!vm.canPreviousPage}
              aria-label="Página anterior"
              title="Página anterior"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={vm.goNextPage}
              disabled={!vm.canNextPage}
              aria-label="Próxima página"
              title="Próxima página"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={vm.goLastPage}
              disabled={!vm.canNextPage}
              aria-label="Última página"
              title="Última página"
              className="flex h-8 w-8 cursor-pointer items-center justify-center text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <RecurringMilestoneDialog
        key={`${editingItem?.id ?? "new"}-${dialogOpen ? "open" : "closed"}`}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingItem={editingItem}
        availablePhaseNames={availablePhaseNames}
        isSubmitting={vm.isMutating}
        onCreate={vm.handleCreate}
        onUpdate={vm.handleUpdate}
      />
    </section>
  );
}
