"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Settings,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  PortfolioCategory,
  PortfolioThreadStatus,
  PortfolioThreadSummaryDTO,
} from "@/types/portfolio";
import { PORTFOLIO_PAGE_SIZE } from "@/lib/portfolio/schemas";

const CATEGORY_LABELS: Record<PortfolioCategory, string> = {
  PROJECT_MANAGEMENT: "Gestão de Projetos",
  ENTERPRISE: "Empreendimento",
  ENGINEERING: "Engenharia",
  SOCIAL_PROJECT: "Projeto Social",
};

interface ThreadsTableProps {
  items: PortfolioThreadSummaryDTO[];
  total: number;
  page: number;
  isLoading: boolean;
  isError: boolean;
  canArchive: boolean;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onToggleArchive: (threadId: string, nextStatus: PortfolioThreadStatus) => void;
}

export function ThreadsTable({
  items,
  total,
  page,
  isLoading,
  isError,
  canArchive,
  onPageChange,
  onRetry,
  onToggleArchive,
}: ThreadsTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2 rounded-xl border border-border bg-card p-4">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-11 w-full" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-8 text-center">
        <p className="text-sm font-medium text-destructive">
          Não foi possível carregar as análises da equipe.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          Tentar novamente
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-10 text-center">
        <MessageSquare className="h-8 w-8 text-muted-foreground/60" />
        <p className="text-sm font-medium text-foreground">
          Nenhuma análise encontrada
        </p>
        <p className="text-xs text-muted-foreground">
          Inicie uma nova análise escolhendo um dos 4 agentes especialistas.
        </p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / PORTFOLIO_PAGE_SIZE));
  const startRow = (page - 1) * PORTFOLIO_PAGE_SIZE + 1;
  const formattedEndRow = Math.min(page * PORTFOLIO_PAGE_SIZE, total);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Portfólio / Conversa</TableHead>
              <TableHead>Agente</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead>Último Scorecard</TableHead>
              <TableHead>Mensagens</TableHead>
              <TableHead className="w-16 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((thread) => (
              <TableRow key={thread.id}>
                <TableCell className="font-medium">
                  <Link
                    href={`/portfolio/${thread.id}`}
                    className="text-foreground hover:text-primary hover:underline"
                  >
                    {thread.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {thread.season} • {thread.createdByName ?? "Equipe"}
                  </p>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {CATEGORY_LABELS[thread.category]}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {thread.sourceType === "CANVA"
                    ? "Canva"
                    : `PDF v${thread.fallbackPdfVersion}`}
                </TableCell>
                <TableCell>
                  {thread.latestScore ? (
                    <Badge variant="outline" className="text-xs font-semibold">
                      {thread.latestScore.totalScore.toFixed(1)} /{" "}
                      {thread.latestScore.maxScore.toFixed(0)}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {thread.messagesCount}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-lg border-border/80 bg-card hover:bg-muted/80 hover:text-foreground"
                        aria-label={`Ações para ${thread.title}`}
                      >
                        <Settings className="h-4 w-4 text-foreground transition-transform duration-200 hover:rotate-45" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem asChild className="cursor-pointer gap-2 text-xs font-medium">
                        <Link href={`/portfolio/${thread.id}`}>
                          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Abrir Chat</span>
                        </Link>
                      </DropdownMenuItem>
                      {canArchive && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() =>
                              onToggleArchive(
                                thread.id,
                                thread.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE"
                              )
                            }
                            className="cursor-pointer gap-2 text-xs font-medium"
                          >
                            {thread.status === "ACTIVE" ? (
                              <>
                                <Archive className="h-3.5 w-3.5 text-muted-foreground" />
                                <span>Arquivar</span>
                              </>
                            ) : (
                              <>
                                <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" />
                                <span>Reativar</span>
                              </>
                            )}
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 px-1 pt-1 sm:flex-row">
        <p className="text-center text-xs font-medium text-muted-foreground sm:text-left sm:text-sm">
          Mostrando {startRow}-{formattedEndRow} de {total} análises
        </p>

        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap text-xs font-medium text-muted-foreground sm:text-sm">
            Página {page} de {totalPages}
          </span>
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-border bg-card shadow-2xs">
            <button
              type="button"
              onClick={() => onPageChange(1)}
              disabled={page <= 1}
              aria-label="Primeira página"
              title="Primeira página"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              aria-label="Página anterior"
              title="Página anterior"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              aria-label="Próxima página"
              title="Próxima página"
              className="flex h-8 w-8 cursor-pointer items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onPageChange(totalPages)}
              disabled={page >= totalPages}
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
