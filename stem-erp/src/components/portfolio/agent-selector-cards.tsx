"use client";

import * as React from "react";
import { tv } from "tailwind-variants";
import { Award, Briefcase, Cpu, HeartHandshake } from "lucide-react";
import type { PortfolioCategory } from "@/types/portfolio";
import { PORTFOLIO_AGENT_LIST } from "@/lib/portfolio/agents/agent.registry";

const agentCardStyles = tv({
  slots: {
    card: "group flex flex-col justify-between rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/60 hover:shadow-xs cursor-pointer",
    iconWrap: "flex h-9 w-9 items-center justify-center rounded-lg border border-border",
    title: "mt-3 text-sm font-semibold text-foreground",
    desc: "mt-1 text-xs text-muted-foreground line-clamp-2",
  },
  variants: {
    active: {
      true: {
        card: "border-primary bg-primary/5 ring-1 ring-primary/30",
      },
      false: {},
    },
    tone: {
      primary: { iconWrap: "bg-primary/10 text-primary" },
      warning: { iconWrap: "bg-warning/10 text-warning" },
      purple: { iconWrap: "bg-purple/10 text-purple" },
      success: { iconWrap: "bg-success/10 text-success" },
    },
  },
});

const AGENT_ICONS: Record<
  PortfolioCategory,
  React.ComponentType<{ className?: string }>
> = {
  PROJECT_MANAGEMENT: Briefcase,
  ENTERPRISE: Award,
  ENGINEERING: Cpu,
  SOCIAL_PROJECT: HeartHandshake,
};

interface AgentSelectorCardsProps {
  selected: PortfolioCategory | "ALL";
  onSelect: (category: PortfolioCategory | "ALL") => void;
}

export function AgentSelectorCards({
  selected,
  onSelect,
}: AgentSelectorCardsProps) {
  return (
    <section aria-label="Agentes avaliadores especialistas" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {PORTFOLIO_AGENT_LIST.map((agent) => {
        const Icon = AGENT_ICONS[agent.category];
        const isActive = selected === agent.category;
        const styles = agentCardStyles({ active: isActive, tone: agent.badgeTone });

        return (
          <button
            key={agent.category}
            type="button"
            onClick={() => onSelect(isActive ? "ALL" : agent.category)}
            aria-pressed={isActive}
            className={styles.card()}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={styles.iconWrap()}>
                <Icon className="h-4 w-4" />
              </span>
              {isActive && (
                <span className="text-[11px] font-semibold text-primary">
                  Filtrado
                </span>
              )}
            </div>
            <div>
              <h3 className={styles.title()}>{agent.shortName}</h3>
              <p className={styles.desc()}>{agent.description}</p>
            </div>
          </button>
        );
      })}
    </section>
  );
}
