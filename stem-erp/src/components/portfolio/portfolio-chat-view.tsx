"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, RefreshCw } from "lucide-react";
import type { UserRole } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { canMutatePortfolio } from "@/lib/portfolio/permissions";
import { getPortfolioAgent } from "@/lib/portfolio/agents/agent.registry";
import { usePortfolioChat } from "@/hooks/portfolio/use-portfolio-chat";
import { CanvaPageSelector } from "./canva-page-selector";
import { ChatMessageList } from "./chat-message-list";
import { ScorecardPanel } from "./scorecard-panel";

interface PortfolioChatViewProps {
  threadId: string;
  teamName: string;
  userRole: UserRole;
}

export function PortfolioChatView({
  threadId,
  teamName,
  userRole,
}: PortfolioChatViewProps) {
  const chat = usePortfolioChat(threadId);
  const canMutate = canMutatePortfolio(userRole);

  if (chat.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (chat.isError || !chat.thread) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-10 text-center">
        <p className="text-sm font-medium text-destructive">
          {chat.error instanceof Error
            ? chat.error.message
            : "Não foi possível carregar esta conversa."}
        </p>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/portfolio">Voltar ao Hub</Link>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => void chat.refetch()}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  const thread = chat.thread;
  const agent = getPortfolioAgent(thread.category);

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <Button asChild variant="outline" size="icon" className="h-8 w-8 shrink-0">
            <Link href="/portfolio" aria-label="Voltar ao Hub de Portfólios">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-semibold text-foreground">
                {thread.title}
              </h2>
              <Badge variant="outline" className="text-[11px]">
                {agent.shortName}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {thread.sourceType === "CANVA"
                ? `${thread.canvaDesignTitle ?? "Design Canva"}${
                    thread.lastCanvaSyncedAt
                      ? ` • Sincronizado em ${new Date(
                          thread.lastCanvaSyncedAt
                        ).toLocaleString("pt-BR")}`
                      : ""
                  }`
                : `PDF v${thread.fallbackPdfVersion} • Temporada ${thread.season}`}
            </p>
          </div>
        </div>

        {thread.sourceType === "CANVA" && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
            {thread.canvaDesignUrl && (
              <Button asChild variant="outline" size="sm" className="w-full sm:w-auto gap-1.5">
                <a
                  href={thread.canvaDesignUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir no Canva
                </a>
              </Button>
            )}
            {canMutate && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={chat.isSyncingCanva}
                onClick={() => chat.syncCanva()}
                className="w-full sm:w-auto gap-1.5"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${chat.isSyncingCanva ? "animate-spin" : ""}`}
                />
                Sincronizar Canva
              </Button>
            )}
          </div>
        )}
      </header>

      {thread.sourceType === "CANVA" && thread.canvaSnapshot && (
        <CanvaPageSelector
          pages={thread.canvaSnapshot.pages}
          selectedPages={chat.selectedPages}
          onTogglePage={chat.togglePage}
          onClearPages={chat.clearPages}
        />
      )}

      <Tabs defaultValue="chat" className="space-y-4">
        <TabsList>
          <TabsTrigger value="chat">
            Chat ({thread.messages.length})
          </TabsTrigger>
          <TabsTrigger value="scorecard">
            Scorecard ({thread.evaluations.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="chat">
          <ChatMessageList
            category={thread.category}
            sourceType={thread.sourceType}
            messages={thread.messages}
            contextStatus={thread.contextStatus}
            selectedPages={chat.selectedPages}
            canMutate={canMutate}
            isStreaming={chat.isStreaming}
            isGeneratingScorecard={chat.isGeneratingScorecard}
            streamStatusLabel={chat.streamStatusLabel}
            streamingDraft={chat.streamingDraft}
            streamingProposals={chat.streamingProposals}
            isUploadingPdfVersion={chat.isUploadingPdfVersion}
            isMutatingProposal={chat.isMutatingProposal}
            onSendMessage={chat.sendMessage}
            onStopGeneration={chat.stopGeneration}
            onUploadPdfVersion={chat.uploadNewPdfVersion}
            onApplyProposal={(proposalId, editedProposedText) =>
              chat.applyProposal({ proposalId, editedProposedText })
            }
            onRejectProposal={chat.rejectProposal}
          />
        </TabsContent>

        <TabsContent value="scorecard">
          <ScorecardPanel
            evaluations={thread.evaluations}
            threadTitle={thread.title}
            teamName={teamName}
            season={thread.season}
            canMutate={canMutate}
            isGenerating={chat.isGeneratingScorecard}
            onGenerate={chat.generateScorecard}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
