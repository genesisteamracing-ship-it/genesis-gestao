import { tv } from "tailwind-variants";

export const charterSectionStyles = tv({
  slots: {
    card: "rounded-2xl border border-border bg-card shadow-2xs overflow-hidden",
    header:
      "flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-3 sm:px-5",
    titleGroup: "flex items-center gap-2.5 min-w-0",
    sectionIndex:
      "inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-primary/10 px-1.5 text-xs font-bold text-primary shrink-0",
    title: "text-sm sm:text-base font-semibold text-foreground truncate",
    body: "p-4 sm:p-5 space-y-4",
    emptyState:
      "rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-xs sm:text-sm text-muted-foreground",
  },
});

export const charterActionBarStyles = tv({
  slots: {
    bar: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs",
    meta: "flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted-foreground min-w-0",
    actions: "flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 shrink-0",
  },
});

export const charterIntegratedCardStyles = tv({
  slots: {
    grid: "grid grid-cols-1 lg:grid-cols-2 gap-4",
    rowList: "divide-y divide-border rounded-xl border border-border bg-background/40",
    rowItem: "flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs sm:text-sm",
    signatureGrid: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3",
    signatureBox:
      "rounded-xl border border-border bg-background/50 p-3.5 flex flex-col justify-between gap-3",
    signatureLine: "h-6 border-b border-border",
  },
});
