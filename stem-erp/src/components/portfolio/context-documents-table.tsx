"use client";

import * as React from "react";
import { tv } from "tailwind-variants";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  Power,
  RefreshCw,
  Settings,
  Trash2,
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
  ContextDocType,
  PortfolioCategory,
  PortfolioContextDocumentDTO,
} from "@/types/portfolio";
import { PORTFOLIO_PAGE_SIZE } from "@/lib/portfolio/schemas";

const statusBadgeStyles = tv({
  base: "text-[11px] font-medium",
  variants: {
    active: {
      true: "bg-success/15 text-success border-success/30",
      false: "bg-muted text-muted-foreground border-border",
    },
  },
});

const CATEGORY_LABELS: Record<PortfolioCategory, string> = {
  PROJECT_MANAGEMENT: "Gestão de Projetos",
  ENTERPRISE: "Empreendimento",
  ENGINEERING: "Engenharia",
  SOCIAL_PROJECT: "Projeto Social",
};

const DOC_TYPE_LABELS: Record<ContextDocType, string> = {
  RUBRIC: "Rubrica",
  BENCHMARK: "Benchmark",
  REGULATION: "Regulamento",
  TEMPLATE: "Modelo",
};

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface ContextDocumentsTableProps {
  items: PortfolioContextDocumentDTO[];
  total: number;
  page: number;
  isLoading: boolean;
  isError: boolean;
  canManage: boolean;
  isSuperAdmin: boolean;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onToggleActive: (docId: string, nextActive: boolean) => void;
  onDelete: (docId: string) => void;
}

export function ContextDocumentsTable({
  items,
  total,
  page,
  isLoading,
  isError,
  canManage,
  isSuperAdmin,
  onPageChange,
  onRetry,
  onToggleActive,
  onDelete,
}: ContextDocumentsTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2 rounded-xl border border-border bg-card p-4">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-8 text-center">
        <p className="text-sm font-medium text-destructive">
          Não foi possível carregar os documentos de contexto.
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
        <FileText className="h-8 w-8 text-muted-foreground/60" />
        <p className="text-sm font-medium text-foreground">
          Nenhum documento de contexto encontrado
        </p>
        <p className="text-xs text-muted-foreground">
          Cadastre rubricas, regulamentos ou benchmarks para orientar os agentes.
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
              <TableHead>Documento</TableHead>
              <TableHead>Disciplina</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Temporada</TableHead>
              <TableHead>Tamanho</TableHead>
              <TableHead>Status</TableHead>
              {canManage && <TableHead className="w-16 text-right">Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((doc) => {
              const canEditRow = canManage && (!doc.isGlobal || isSuperAdmin);
              return (
                <TableRow key={doc.id}>
                  <TableCell className="font-medium text-foreground">
                    <div className="flex flex-col">
                      <span>{doc.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {doc.isGlobal ? "Global" : "Equipe"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {CATEGORY_LABELS[doc.category]}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {DOC_TYPE_LABELS[doc.docType]}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {doc.season}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatFileSize(doc.fileSizeBytes)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusBadgeStyles({ active: doc.isActive })}>
                      {doc.isActive ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      {canEditRow ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 rounded-lg border-border/80 bg-card hover:bg-muted/80 hover:text-foreground"
                              aria-label={`Ações para ${doc.title}`}
                            >
                              <Settings className="h-4 w-4 text-foreground transition-transform duration-200 hover:rotate-45" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                              onClick={() => onToggleActive(doc.id, !doc.isActive)}
                              className="cursor-pointer gap-2 text-xs font-medium"
                            >
                              <Power className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>{doc.isActive ? "Desativar" : "Ativar"}</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onDelete(doc.id)}
                              className="cursor-pointer gap-2 text-xs font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Excluir</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 px-1 pt-1 sm:flex-row">
        <p className="text-center text-xs font-medium text-muted-foreground sm:text-left sm:text-sm">
          Mostrando {startRow}-{formattedEndRow} de {total} documentos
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
