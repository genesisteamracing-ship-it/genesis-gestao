import { tv, type VariantProps } from "tailwind-variants";

export const notificationBellStyles = tv({
  slots: {
    trigger:
      "relative h-9 w-9 shrink-0 rounded-lg border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer transition-colors",
    counter:
      "pointer-events-none absolute -top-1.5 -right-1.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-extrabold leading-none text-destructive-foreground shadow-xs ring-2 ring-card",
    popover: "w-[calc(100vw-2rem)] sm:w-96 p-0 overflow-hidden",
    header:
      "flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-3",
    body: "max-h-[400px] overflow-y-auto divide-y divide-border/70",
    sectionHeader:
      "flex items-center justify-between bg-muted/40 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground",
    item: "flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50",
    itemIcon:
      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
    empty:
      "flex flex-col items-center justify-center gap-2 px-6 py-10 text-center",
  },
  variants: {
    kind: {
      poke: {
        itemIcon: "bg-primary/15 text-primary",
      },
      overdue: {
        itemIcon: "bg-destructive/15 text-destructive",
      },
    },
    unread: {
      true: {
        item: "bg-primary/5",
      },
      false: {},
    },
  },
  defaultVariants: {
    kind: "poke",
    unread: false,
  },
});

export type NotificationBellStyleVariants = VariantProps<
  typeof notificationBellStyles
>;
