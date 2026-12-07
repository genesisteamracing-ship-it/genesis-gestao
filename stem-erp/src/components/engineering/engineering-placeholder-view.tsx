"use client";

import Link from "next/link";
import { ArrowRight, Wrench } from "lucide-react";
import { tv } from "tailwind-variants";
import { Button } from "@/components/ui/button";

const placeholderStyles = tv({
  slots: {
    container:
      "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center shadow-2xs",
    iconWrapper:
      "mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-foreground",
    title: "text-base font-semibold text-foreground sm:text-lg",
    description: "mt-2 max-w-md text-sm text-muted-foreground",
    actionWrapper: "mt-6",
  },
});

export interface EngineeringPlaceholderViewProps {
  componentLabel: string;
  description: string;
}

export function EngineeringPlaceholderView({
  componentLabel,
  description,
}: EngineeringPlaceholderViewProps) {
  const styles = placeholderStyles();

  return (
    <section
      aria-label={`Preparação do módulo ${componentLabel}`}
      className={styles.container()}
    >
      <div className={styles.iconWrapper()}>
        <Wrench className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className={styles.title()}>{componentLabel} em preparação</h2>
      <p className={styles.description()}>{description}</p>
      <div className={styles.actionWrapper()}>
        <Button asChild variant="outline" className="gap-2">
          <Link href="/engenharia/rodas">
            <span>Ir para Rodas</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
