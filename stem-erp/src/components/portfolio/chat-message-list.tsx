"use client";

import * as React from "react";
import { tv } from "tailwind-variants";
import { AlertTriangle, Send, Sparkles, Square, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type {
  CanvaEditProposalDTO,
  PortfolioCategory,
  PortfolioContextStatusDTO,
  PortfolioMessageDTO,
} from "@/types/portfolio";
import { getPortfolioAgent } from "@/lib/portfolio/agents/agent.registry";
import { CanvaEditProposalCard } from "./canva-edit-proposal-card";

const bubbleStyles = tv({
  base: "rounded-xl border p-3.5 text-sm leading-relaxed whitespace-pre-wrap",
  variants: {
    role: {
      USER: "ml-auto max-w-[90%] border-primary/30 bg-primary/10 text-foreground sm:max-w-[80%]",
      ASSISTANT: "mr-auto max-w-[95%] border-border bg-card text-foreground sm:max-w-[88%]",
      SYSTEM: "mx-auto max-w-full border-border bg-muted/50 text-xs text-muted-foreground text-center",
    },
  },
});

interface ChatMessageListProps {
  category: PortfolioCategory;
  sourceType: "CANVA" | "PDF_UPLOAD";
  messages: PortfolioMessageDTO[];
  contextStatus: PortfolioContextStatusDTO;
  selectedPages: number[];
  canMutate: boolean;
  isStreaming: boolean;
  isGeneratingScorecard?: boolean;
  streamStatusLabel: string | null;
  streamingDraft: string;
  streamingProposals: CanvaEditProposalDTO[];
  isUploadingPdfVersion: boolean;
  isMutatingProposal: boolean;
  onSendMessage: (content: string) => Promise<void>;
  onStopGeneration: () => void;
  onUploadPdfVersion: (file: File) => Promise<unknown>;
  onApplyProposal: (proposalId: string, editedText: string) => Promise<unknown>;
  onRejectProposal: (proposalId: string) => Promise<unknown>;
}

export function ChatMessageList({
  category,
  sourceType,
  messages,
  contextStatus,
  selectedPages,
  canMutate,
  isStreaming,
  isGeneratingScorecard = false,
  streamStatusLabel,
  streamingDraft,
  streamingProposals,
  isUploadingPdfVersion,
  isMutatingProposal,
  onSendMessage,
  onStopGeneration,
  onUploadPdfVersion,
  onApplyProposal,
  onRejectProposal,
}: ChatMessageListProps) {
  const [draft, setDraft] = React.useState("");
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const agent = getPortfolioAgent(category);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !canMutate || isStreaming) return;
    const text = draft.trim();
    setDraft("");
    await onSendMessage(text);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await onUploadPdfVersion(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="flex flex-col gap-4">
      {!contextStatus.hasActiveRubric && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-foreground"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            Nenhuma rubrica oficial ativa para <strong>{agent.shortName}</strong> nesta temporada. A conversa continua liberada usando boas práticas gerais.
          </span>
        </div>
      )}

      {canMutate && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={isStreaming || isGeneratingScorecard}
            onClick={() => void onSendMessage("/analise")}
            className="h-auto py-1.5 text-xs gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isGeneratingScorecard ? "Executando /analise..." : "/analise (Salvar na tabela)"}
          </Button>
          {agent.quickPrompts.map((qp) => (
            <Button
              key={qp.id}
              type="button"
              variant="outline"
              size="sm"
              disabled={isStreaming || isGeneratingScorecard}
              onClick={() => void onSendMessage(qp.prompt)}
              className="h-auto py-1.5 text-xs"
            >
              {qp.label}
            </Button>
          ))}
        </div>
      )}

      <div className="space-y-3 min-h-[260px]">
        {messages.length === 0 && !isStreaming && (
          <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center">
            <p className="text-sm font-medium text-foreground">
              Conversa pronta com {agent.name}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Use um atalho acima ou faça uma pergunta sobre páginas específicas do portfólio.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className="space-y-2">
            <div className={bubbleStyles({ role: msg.role })}>
              {msg.role !== "SYSTEM" && (
                <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {msg.role === "USER" ? msg.authorName ?? "Integrante" : agent.shortName}
                  </span>
                  {msg.referencedPages.length > 0 && (
                    <span>Págs. {msg.referencedPages.join(", ")}</span>
                  )}
                </div>
              )}
              <div>{msg.content}</div>
            </div>

            {msg.editProposals.length > 0 && (
              <div className="space-y-2 sm:max-w-[88%]">
                {msg.editProposals.map((prop) => (
                  <CanvaEditProposalCard
                    key={prop.id}
                    proposal={prop}
                    canMutate={canMutate}
                    isBusy={isMutatingProposal}
                    onApply={onApplyProposal}
                    onReject={onRejectProposal}
                  />
                ))}
              </div>
            )}
          </div>
        ))}

        {isStreaming && (
          <div className="space-y-2">
            <div className={bubbleStyles({ role: "ASSISTANT" })}>
              <p className="mb-1 text-[11px] font-semibold text-primary">
                {streamStatusLabel ?? "Gerando resposta..."}
              </p>
              <div>{streamingDraft || "..."}</div>
            </div>
            {streamingProposals.map((prop) => (
              <CanvaEditProposalCard
                key={prop.id}
                proposal={prop}
                canMutate={canMutate}
                isBusy={isMutatingProposal}
                onApply={onApplyProposal}
                onReject={onRejectProposal}
              />
            ))}
          </div>
        )}
      </div>

      {canMutate ? (
        <form onSubmit={handleSubmit} className="space-y-2 rounded-xl border border-border bg-card p-3">
          <Textarea
            aria-label="Mensagem para o agente avaliador"
            placeholder={
              selectedPages.length > 0
                ? `Pergunte sobre as páginas ${selectedPages.join(", ")} ou digite /analise para salvar um Scorecard na tabela...`
                : "Converse com o agente ou digite /analise para gerar e salvar uma análise na tabela..."
            }
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            disabled={isStreaming || isGeneratingScorecard}
          />

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              {sourceType === "PDF_UPLOAD" && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileSelected}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isUploadingPdfVersion || isStreaming}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-auto gap-1.5 text-xs"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {isUploadingPdfVersion ? "Enviando..." : "Subir nova versão PDF"}
                  </Button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isStreaming ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={onStopGeneration}
                  className="w-full sm:w-auto gap-1.5"
                >
                  <Square className="h-3.5 w-3.5" />
                  Parar geração
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="sm"
                  disabled={!draft.trim()}
                  className="w-full sm:w-auto gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" />
                  Enviar
                </Button>
              )}
            </div>
          </div>
        </form>
      ) : (
        <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-center text-xs text-muted-foreground">
          Modo somente leitura (Auditor).
        </p>
      )}
    </div>
  );
}
