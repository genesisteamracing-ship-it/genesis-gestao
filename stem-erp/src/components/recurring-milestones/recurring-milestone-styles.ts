import { tv, type VariantProps } from "tailwind-variants";

export const recurringMilestoneBadgeStyles = tv({
  base: "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
  variants: {
    active: {
      true: "bg-success/15 text-success",
      false: "bg-muted text-muted-foreground",
    },
  },
  defaultVariants: {
    active: true,
  },
});

export type RecurringMilestoneBadgeVariants = VariantProps<
  typeof recurringMilestoneBadgeStyles
>;
