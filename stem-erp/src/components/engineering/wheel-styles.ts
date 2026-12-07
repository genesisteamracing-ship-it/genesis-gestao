import { tv } from "tailwind-variants";

export const ENGINEERING_SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--primary)",
] as const;

export const wheelPageStyles = tv({
  slots: {
    root: "space-y-6",
    toolbar:
      "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
    searchWrap: "relative w-full sm:max-w-sm",
    actionsGroup: "flex flex-col gap-2 sm:flex-row sm:items-center",
    selectionBanner:
      "flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between",
    tableCard:
      "overflow-hidden rounded-2xl border border-border bg-card shadow-2xs",
    thumb:
      "h-11 w-11 shrink-0 rounded-lg border border-border bg-muted object-cover",
    thumbFallback:
      "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground",
  },
});

export const wheelSelectBoxStyles = tv({
  base: "flex h-5 w-5 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
  variants: {
    checked: {
      true: "border-primary bg-primary text-primary-foreground",
      false: "border-border bg-background hover:border-foreground/40",
    },
  },
  defaultVariants: {
    checked: false,
  },
});

export const comparatorStyles = tv({
  slots: {
    section: "space-y-6 rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-2xs",
    header:
      "flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between",
    chartGrid: "grid grid-cols-1 gap-6 xl:grid-cols-2",
    chartCard: "rounded-xl border border-border bg-background/60 p-4",
    chartTitle: "mb-3 text-sm font-semibold text-foreground",
    cardsGrid: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3",
    wheelCard:
      "flex flex-col gap-3 rounded-xl border border-border bg-background p-4",
    wheelPhoto:
      "h-36 w-full rounded-lg border border-border bg-muted object-cover",
    metricRow:
      "flex items-center justify-between text-xs border-b border-border/60 py-1.5 last:border-b-0",
  },
});

export const metricHighlightStyles = tv({
  base: "font-semibold tabular-nums",
  variants: {
    best: {
      true: "text-primary",
      false: "text-foreground",
    },
  },
  defaultVariants: {
    best: false,
  },
});
