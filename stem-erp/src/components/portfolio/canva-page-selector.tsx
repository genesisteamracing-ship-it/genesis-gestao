"use client";

import * as React from "react";
import { tv } from "tailwind-variants";
import { Check, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CanvaSnapshotPageDTO } from "@/types/portfolio";

const pageTileStyles = tv({
  base: "relative flex flex-col items-center gap-1 rounded-lg border p-2 text-xs transition-colors cursor-pointer shrink-0 w-24",
  variants: {
    selected: {
      true: "border-primary bg-primary/10 text-primary font-semibold",
      false: "border-border bg-card text-muted-foreground hover:border-primary/50",
    },
  },
});

interface CanvaPageSelectorProps {
  pages: CanvaSnapshotPageDTO[];
  selectedPages: number[];
  onTogglePage: (pageIndex: number) => void;
  onClearPages: () => void;
}

export function CanvaPageSelector({
  pages,
  selectedPages,
  onTogglePage,
  onClearPages,
}: CanvaPageSelectorProps) {
  if (pages.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <Layers className="h-3.5 w-3.5 text-primary" />
          <span>Páginas em foco ({selectedPages.length || "Todas"})</span>
        </div>
        {selectedPages.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearPages}
            className="h-6 px-2 text-xs"
          >
            Limpar seleção
          </Button>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {pages.map((page) => {
          const isSelected = selectedPages.includes(page.pageIndex);
          return (
            <button
              key={page.pageIndex}
              type="button"
              onClick={() => onTogglePage(page.pageIndex)}
              aria-pressed={isSelected}
              className={pageTileStyles({ selected: isSelected })}
            >
              {isSelected && (
                <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-2.5 w-2.5" />
                </span>
              )}
              {page.thumbnailUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={page.thumbnailUrl}
                  alt={`Miniatura página ${page.pageIndex}`}
                  className="h-14 w-full rounded object-cover border border-border/60"
                />
              ) : (
                <div className="flex h-14 w-full items-center justify-center rounded bg-muted text-[11px] font-medium text-muted-foreground">
                  Pág. {page.pageIndex}
                </div>
              )}
              <span>Pág. {page.pageIndex}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
