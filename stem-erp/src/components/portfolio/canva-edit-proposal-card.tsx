"use client";

import * as React from "react";
import { tv } from "tailwind-variants";
import { Check, X, AlertTriangle, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { CanvaEditProposalDTO } from "@/types/portfolio";

const proposalCardStyles = tv({
  slots: {
    root: "rounded-xl border border-border bg-card p-3.5 space-y-3",
    badge: "text-[11px] font-semibold",
  },
  variants: {
    status: {
      PENDING: { badge: "bg-warning/15 text-warning border-warning/30" },
      APPLIED: { badge: "bg-success/15 text-success border-success/30" },
      REJECTED: { badge: "bg-muted text-muted-foreground border-border" },
      FAILED: { badge: "bg-destructive/15 text-destructive border-destructive/30" },
    },
  },
});

const STATUS_LABELS: Record<CanvaEditProposalDTO["status"], string> = {
  PENDING: "Pendente",
  APPLIED: "Aplicada",
  REJECTED: "Descartada",
  FAILED: "Conflito / Falha",
};

interface CanvaEditProposalCardProps {
  proposal: CanvaEditProposalDTO;
  canMutate: boolean;
  isBusy: boolean;
  onApply: (proposalId: string, editedProposedText: string) => Promise<unknown>;
  onReject: (proposalId: string) => Promise<unknown>;
}

export function CanvaEditProposalCard({
  proposal,
  canMutate,
  isBusy,
  onApply,
  onReject,
}: CanvaEditProposalCardProps) {
  const [editedText, setEditedText] = React.useState(proposal.proposedText);
  const styles = proposalCardStyles({ status: proposal.status });
  const isPending = proposal.status === "PENDING";

  return (
    <article className={styles.root()}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary shrink-0" />
          <span className="text-xs font-semibold text-foreground">
            Proposta de Edição no Canva — Página {proposal.pageIndex}
          </span>
        </div>
        <Badge variant="outline" className={styles.badge()}>
          {STATUS_LABELS[proposal.status]}
        </Badge>
      </div>

      <p className="text-xs text-muted-foreground">{proposal.reason}</p>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase text-muted-foreground">
            Antes (Original)
          </span>
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 text-xs text-foreground whitespace-pre-wrap">
            {proposal.originalText}
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase text-muted-foreground">
            Depois (Editável antes de aplicar)
          </span>
          {isPending && canMutate ? (
            <Textarea
              aria-label={`Texto proposto para página ${proposal.pageIndex}`}
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              rows={3}
              className="border-success/40 bg-success/5 text-xs"
            />
          ) : (
            <div className="rounded-lg border border-success/30 bg-success/5 p-2.5 text-xs text-foreground whitespace-pre-wrap">
              {proposal.proposedText}
            </div>
          )}
        </div>
      </div>

      {proposal.status === "FAILED" && proposal.errorMessage && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{proposal.errorMessage}</span>
        </div>
      )}

      {proposal.status === "APPLIED" && proposal.appliedAt && (
        <p className="text-[11px] text-muted-foreground">
          Aplicada por {proposal.appliedByName ?? "Integrante"} em{" "}
          {new Date(proposal.appliedAt).toLocaleString("pt-BR")}
        </p>
      )}

      {isPending && canMutate && (
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => void onReject(proposal.id)}
            className="w-full sm:w-auto gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            Descartar
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isBusy || !editedText.trim()}
            onClick={() => void onApply(proposal.id, editedText.trim())}
            className="w-full sm:w-auto gap-1.5"
          >
            <Check className="h-3.5 w-3.5" />
            Aplicar no Canva
          </Button>
        </div>
      )}
    </article>
  );
}
