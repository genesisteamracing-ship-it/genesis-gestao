import { tv } from "tailwind-variants";

export const levelBadgeStyles = tv({
  base: "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  variants: {
    level: {
      INTRODUCTION: "border-border bg-muted text-muted-foreground",
      BEGINNER: "border-border bg-secondary text-secondary-foreground",
      INTERMEDIATE: "border-primary/30 bg-primary/10 text-primary",
      ADVANCED: "border-primary bg-primary text-primary-foreground",
    },
  },
  defaultVariants: {
    level: "INTRODUCTION",
  },
});

export const levelStepCardStyles = tv({
  slots: {
    root: "group relative flex flex-col justify-between gap-2 rounded-xl border p-3.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    header: "flex items-center justify-between gap-2",
    stepNumber:
      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold border",
    title: "text-sm font-semibold truncate",
    meta: "text-xs text-muted-foreground",
  },
  variants: {
    state: {
      completed: {
        root: "border-primary/40 bg-primary/5 hover:bg-primary/10",
        stepNumber: "border-primary bg-primary text-primary-foreground",
        title: "text-foreground",
      },
      current: {
        root: "border-primary bg-card shadow-xs ring-1 ring-primary/20",
        stepNumber: "border-primary bg-primary/15 text-primary",
        title: "text-foreground",
      },
      upcoming: {
        root: "border-border bg-card/60 hover:bg-muted/40",
        stepNumber: "border-border bg-muted text-muted-foreground",
        title: "text-muted-foreground",
      },
    },
    selected: {
      true: {
        root: "ring-2 ring-primary ring-offset-1 ring-offset-background",
      },
      false: {},
    },
  },
  defaultVariants: {
    state: "upcoming",
    selected: false,
  },
});

export const goalCardStyles = tv({
  slots: {
    root: "rounded-xl border border-border bg-card shadow-2xs overflow-hidden transition-colors",
    header:
      "flex flex-col sm:flex-row sm:items-start justify-between gap-3 p-4 border-b border-border/70 bg-muted/20",
    body: "p-4 space-y-2.5",
    taskRow:
      "flex items-start justify-between gap-3 rounded-lg border border-border/70 bg-background px-3 py-2.5 transition-colors hover:bg-muted/40",
    taskCheckBtn:
      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  },
  variants: {
    completed: {
      true: {
        root: "border-primary/35",
        taskRow: "bg-muted/30 border-border/50",
        taskCheckBtn: "border-primary bg-primary text-primary-foreground",
      },
      false: {
        taskCheckBtn:
          "border-border bg-card text-transparent hover:border-primary/70",
      },
    },
  },
  defaultVariants: {
    completed: false,
  },
});
