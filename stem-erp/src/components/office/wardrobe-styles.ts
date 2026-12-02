import { tv, type VariantProps } from "tailwind-variants";

export const wardrobeDialogStyles = tv({
  slots: {
    content:
      "w-[calc(100vw-2rem)] max-h-[92dvh] overflow-y-auto sm:max-w-4xl lg:max-w-5xl p-4 sm:p-6",
    layout: "grid grid-cols-1 gap-6 md:grid-cols-[260px_1fr] lg:grid-cols-[280px_1fr]",
    previewCard:
      "flex flex-col items-center justify-between gap-4 rounded-xl border border-border bg-muted/40 p-5",
    avatarStage:
      "flex h-40 w-40 items-center justify-center rounded-2xl border border-border bg-card shadow-2xs",
    statsRow: "grid w-full grid-cols-2 gap-2",
    statBox:
      "flex flex-col items-center rounded-lg border border-border bg-card px-2 py-1.5 text-center",
    sectionTitle:
      "text-xs font-semibold uppercase tracking-wider text-muted-foreground",
  },
});

export const wardrobeSwatchStyles = tv({
  base: "relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  variants: {
    selected: {
      true: "border-primary scale-105 ring-2 ring-primary/30",
      false: "border-border hover:scale-105",
    },
  },
  defaultVariants: {
    selected: false,
  },
});

export const wardrobeOptionCardStyles = tv({
  slots: {
    card: "relative flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    title: "text-xs font-semibold text-foreground leading-tight",
    meta: "text-[11px] font-medium text-muted-foreground leading-tight",
  },
  variants: {
    selected: {
      true: {
        card: "border-primary bg-primary/10 ring-1 ring-primary/40",
      },
      false: {
        card: "border-border bg-card hover:bg-muted/60",
      },
    },
    locked: {
      true: {
        card: "border-dashed border-border/90 bg-muted/40",
        title: "text-muted-foreground",
      },
      false: {},
    },
  },
  compoundVariants: [
    {
      selected: true,
      locked: true,
      class: {
        card: "border-warning bg-warning/10 ring-1 ring-warning/40",
      },
    },
  ],
  defaultVariants: {
    selected: false,
    locked: false,
  },
});

export type WardrobeSwatchVariants = VariantProps<typeof wardrobeSwatchStyles>;
export type WardrobeOptionCardVariants = VariantProps<
  typeof wardrobeOptionCardStyles
>;
