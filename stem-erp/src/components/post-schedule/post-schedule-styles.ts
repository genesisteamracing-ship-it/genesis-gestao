import { tv, type VariantProps } from "tailwind-variants";

export const calendarCellStyles = tv({
  slots: {
    cell: "group relative flex min-h-[104px] sm:min-h-[124px] flex-col gap-1 border-b border-r border-border p-1.5 sm:p-2 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
    dayNumber: "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
    eventsList: "flex flex-1 flex-col gap-1 min-w-0",
    moreLabel: "mt-auto text-[10px] font-semibold text-muted-foreground hover:text-foreground",
  },
  variants: {
    isCurrentMonth: {
      true: {
        cell: "bg-card",
        dayNumber: "text-foreground",
      },
      false: {
        cell: "bg-muted/25",
        dayNumber: "text-muted-foreground/60",
      },
    },
    isToday: {
      true: {
        dayNumber: "bg-primary text-primary-foreground",
      },
    },
  },
  defaultVariants: {
    isCurrentMonth: true,
    isToday: false,
  },
});

export const calendarPillStyles = tv({
  base: "flex items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-tight",
  variants: {
    kind: {
      nationalHoliday: "border-warning/30 bg-warning/15 text-foreground",
      customHoliday: "border-secondary-foreground/20 bg-secondary text-secondary-foreground",
      birthday: "border-purple/30 bg-purple/15 text-foreground",
      postIdea: "border-border bg-muted text-muted-foreground",
      postInProduction: "border-primary/30 bg-primary/10 text-foreground",
      postInReview: "border-warning/35 bg-warning/10 text-foreground",
      postScheduled: "border-primary/40 bg-primary/15 text-primary",
      postPublished: "border-success/35 bg-success/15 text-foreground",
    },
  },
  defaultVariants: {
    kind: "postIdea",
  },
});

export const filterChipStyles = tv({
  base: "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
  variants: {
    active: {
      true: "border-primary/40 bg-primary/10 text-primary",
      false: "border-border bg-card text-muted-foreground hover:bg-muted/60",
    },
  },
  defaultVariants: {
    active: true,
  },
});

export const postStatusBadgeStyles = tv({
  base: "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap",
  variants: {
    status: {
      IDEA: "border-border bg-muted text-muted-foreground",
      IN_PRODUCTION: "border-primary/30 bg-primary/10 text-primary",
      IN_REVIEW: "border-warning/35 bg-warning/15 text-foreground",
      SCHEDULED: "border-purple/35 bg-purple/15 text-foreground",
      PUBLISHED: "border-success/35 bg-success/15 text-foreground",
    },
  },
  defaultVariants: {
    status: "IDEA",
  },
});

export type CalendarCellVariants = VariantProps<typeof calendarCellStyles>;
export type CalendarPillVariants = VariantProps<typeof calendarPillStyles>;
export type PostStatusBadgeVariants = VariantProps<typeof postStatusBadgeStyles>;
