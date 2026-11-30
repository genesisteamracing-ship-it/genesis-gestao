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
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Pencil,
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
import { formatIsoDateBr } from "@/lib/post-schedule-utils";
import { postChannelValues, postStatusValues } from "@/lib/validations/post-schedule";
import {
  POST_CHANNEL_LABELS,
  POST_FORMAT_LABELS,
  POST_STATUS_LABELS,
  type PostChannel,
  type PostStatus,
  type ScheduledPostDTO,
} from "@/types/post-schedule";
import { postStatusBadgeStyles } from "./post-schedule-styles";

interface PostScheduleTableProps {
  posts: ScheduledPostDTO[];
  canWrite: boolean;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: PostStatus | "ALL";
  onStatusFilterChange: (value: PostStatus | "ALL") => void;
  channelFilter: PostChannel | "ALL";
  onChannelFilterChange: (value: PostChannel | "ALL") => void;
  onCreatePost: () => void;
  onEditPost: (post: ScheduledPostDTO) => void;
  onDeletePost: (postId: string) => void;
}

export function PostScheduleTable({
  posts,
  canWrite,
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  channelFilter,
  onChannelFilterChange,
  onCreatePost,
  onEditPost,
  onDeletePost,
}: PostScheduleTableProps) {
  const columns = React.useMemo<ColumnDef<ScheduledPostDTO>[]>(() => {
    const base: ColumnDef<ScheduledPostDTO>[] = [
      {
        accessorKey: "scheduledDate",
        header: "Data",
        cell: ({ row }) => (
          <div className="whitespace-nowrap">
            <p className="text-xs sm:text-sm font-semibold text-foreground tabular-nums">
              {formatIsoDateBr(row.original.scheduledDate)}
            </p>
            {row.original.scheduledTime && (
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {row.original.scheduledTime}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: "title",
        header: "Post",
        cell: ({ row }) => (
          <div className="min-w-0 max-w-[280px]">
            <p className="truncate text-xs sm:text-sm font-semibold text-foreground">
              {row.original.title}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {POST_FORMAT_LABELS[row.original.format]}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "channel",
        header: "Canal",
        cell: ({ row }) => (
          <span className="text-xs font-medium text-foreground whitespace-nowrap">
            {POST_CHANNEL_LABELS[row.original.channel]}
          </span>
        ),
      },
      {
        accessorKey: "assigneeName",
        header: "Responsável",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {row.original.assigneeName ?? "—"}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <span className={postStatusBadgeStyles({ status: row.original.status })}>
            {POST_STATUS_LABELS[row.original.status]}
          </span>
        ),
      },
    ];

    if (canWrite) {
      base.push({
        id: "actions",
        header: () => <span className="sr-only">Ações</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-lg border-border/80 bg-card hover:bg-muted/80 hover:text-foreground"
                  aria-label={`Ações para ${row.original.title}`}
                >
                  <Settings className="h-4 w-4 text-foreground transition-transform duration-200 hover:rotate-45" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem
                  className="cursor-pointer gap-2 text-xs font-medium"
                  onClick={() => onEditPost(row.original)}
                >
                  <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Editar</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer gap-2 text-xs font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
                  onClick={() => onDeletePost(row.original.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Excluir</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      });
    }

    return base;
  }, [canWrite, onEditPost, onDeletePost]);

  const table = useReactTable({
    data: posts,
    columns,
    initialState: { pagination: { pageSize: 10, pageIndex: 0 } },
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const totalFiltered = posts.length;
  const pageIndex = table.getState().pagination.pageIndex;
  const startRow = totalFiltered === 0 ? 0 : pageIndex * 10 + 1;
  const formattedEndRow = Math.min((pageIndex + 1) * 10, totalFiltered);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar post por título ou responsável..."
            aria-label="Buscar post"
            className="h-9 pl-9 text-xs sm:text-sm"
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(val) => onStatusFilterChange(val as PostStatus | "ALL")}
        >
          <SelectTrigger className="h-9 w-full sm:w-44 text-xs sm:text-sm" aria-label="Filtrar por status">
            <SelectValue placeholder="Todos os Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os Status</SelectItem>
            {postStatusValues.map((st) => (
              <SelectItem key={st} value={st}>
                {POST_STATUS_LABELS[st]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={channelFilter}
          onValueChange={(val) => onChannelFilterChange(val as PostChannel | "ALL")}
        >
          <SelectTrigger className="h-9 w-full sm:w-44 text-xs sm:text-sm" aria-label="Filtrar por canal">
            <SelectValue placeholder="Todos os Canais" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os Canais</SelectItem>
            {postChannelValues.map((ch) => (
              <SelectItem key={ch} value={ch}>
                {POST_CHANNEL_LABELS[ch]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {totalFiltered === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <CalendarPlus className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-sm font-semibold text-foreground">
            Nenhum post no cronograma
          </p>
          {canWrite && (
            <Button
              type="button"
              size="sm"
              className="mt-4"
              onClick={onCreatePost}
            >
              + Novo Post
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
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

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 pt-1">
            <p className="text-xs sm:text-sm font-medium text-muted-foreground text-center sm:text-left">
              Mostrando {startRow}-{formattedEndRow} de {totalFiltered} posts
            </p>

            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-medium text-muted-foreground whitespace-nowrap">
                Página {pageIndex + 1} de {Math.max(1, table.getPageCount())}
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
        </>
      )}
    </div>
  );
}
