"use client";

import { ChevronDown, FileDown, FileText, Loader2, Table2 } from "lucide-react";
import { tv, type VariantProps } from "tailwind-variants";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const exportTriggerStyles = tv({
  base: "w-full sm:w-auto gap-2 text-xs font-semibold cursor-pointer shrink-0 shadow-2xs",
  variants: {
    size: {
      default: "",
      sm: "h-8",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

export interface DevelopmentPdfExportMenuProps
  extends VariantProps<typeof exportTriggerStyles> {
  disabled: boolean;
  isExporting: boolean;
  className?: string;
  onExportPortfolioTable: () => void;
  onExportDetailedReport: () => void;
}

export function DevelopmentPdfExportMenu({
  disabled,
  isExporting,
  size,
  className,
  onExportPortfolioTable,
  onExportDetailedReport,
}: DevelopmentPdfExportMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled || isExporting}
          className={exportTriggerStyles({ size, className })}
          aria-label="Exportar PDF de desenvolvimento"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <FileDown className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isExporting ? "Exportando..." : "Exportar PDF"}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuItem
          onClick={onExportPortfolioTable}
          className="cursor-pointer gap-2 text-xs font-medium"
        >
          <Table2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>Tabela para Portfólio (Resumo)</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={onExportDetailedReport}
          className="cursor-pointer gap-2 text-xs font-medium"
        >
          <FileText
            className="h-3.5 w-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          <span>Relatório Completo (Metas e Tarefas)</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
