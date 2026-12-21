"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { CanvaEditProposalDTO } from "@/types/portfolio";
import {
  applyCanvaProposalApi,
  generateScorecardApi,
  getPortfolioThreadDetail,
  rejectCanvaProposalApi,
  streamPortfolioMessage,
  syncThreadCanvaApi,
  updatePortfolioThreadApi,
  uploadThreadPortfolioPdf,
} from "@/services/portfolio/portfolio-chat.service";

export function usePortfolioChat(threadId: string) {
  const queryClient = useQueryClient();
  const [selectedPages, setSelectedPages] = React.useState<number[]>([]);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [streamStatusLabel, setStreamStatusLabel] = React.useState<string | null>(
    null
  );
  const [streamingDraft, setStreamingDraft] = React.useState("");
  const [streamingProposals, setStreamingProposals] = React.useState<
    CanvaEditProposalDTO[]
  >([]);
  const abortRef = React.useRef<AbortController | null>(null);

  const threadQuery = useQuery({
    queryKey: ["portfolio-thread", threadId],
    queryFn: () => getPortfolioThreadDetail(threadId),
    refetchInterval: isStreaming ? false : 15_000,
  });

  const togglePage = React.useCallback((pageIndex: number) => {
    setSelectedPages((prev) =>
      prev.includes(pageIndex)
        ? prev.filter((p) => p !== pageIndex)
        : [...prev, pageIndex].sort((a, b) => a - b)
    );
  }, []);

  const stopGeneration = React.useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setStreamStatusLabel(null);
  }, []);

  const scorecardMutation = useMutation({
    mutationFn: (focusNote?: string) => generateScorecardApi(threadId, focusNote),
    onSuccess: (ev) => {
      toast.success(
        `Análise salva na tabela: ${ev.totalScore.toFixed(1)}/${ev.maxScore.toFixed(0)} pts.`
      );
      queryClient.invalidateQueries({ queryKey: ["portfolio-thread", threadId] });
      queryClient.invalidateQueries({ queryKey: ["portfolio-threads"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const sendMessage = React.useCallback(
    async (content: string, mode: "CHAT" | "DEEP_REVIEW" = "CHAT") => {
      const trimmed = content.trim();
      if (!trimmed || isStreaming) return;

      const analiseMatch = trimmed.match(/^\/an[aá]lise(?:\s+([\s\S]+))?$/i);
      if (analiseMatch) {
        const focusNote = analiseMatch[1]?.trim();
        await scorecardMutation.mutateAsync(focusNote);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);
      setStreamingDraft("");
      setStreamingProposals([]);
      setStreamStatusLabel("Iniciando análise...");

      try {
        await streamPortfolioMessage({
          threadId,
          content: trimmed,
          referencedPages: selectedPages,
          mode,
          signal: controller.signal,
          onEvent: (ev) => {
            if (ev.type === "status") {
              setStreamStatusLabel(ev.label);
            } else if (ev.type === "delta") {
              setStreamingDraft((prev) => prev + ev.text);
            } else if (ev.type === "proposal") {
              setStreamingProposals((prev) => [...prev, ev.proposal]);
            } else if (ev.type === "error") {
              toast.error(ev.message);
            }
          },
        });
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          toast.error(
            err instanceof Error ? err.message : "Erro ao enviar mensagem."
          );
        }
      } finally {
        abortRef.current = null;
        setIsStreaming(false);
        setStreamStatusLabel(null);
        setStreamingDraft("");
        setStreamingProposals([]);
        queryClient.invalidateQueries({
          queryKey: ["portfolio-thread", threadId],
        });
      }
    },
    [isStreaming, queryClient, scorecardMutation, selectedPages, threadId]
  );

  const syncCanvaMutation = useMutation({
    mutationFn: () => syncThreadCanvaApi(threadId),
    onSuccess: () => {
      toast.success("Design sincronizado com o Canva.");
      queryClient.invalidateQueries({ queryKey: ["portfolio-thread", threadId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const uploadNewPdfVersionMutation = useMutation({
    mutationFn: async (file: File) => {
      const category = threadQuery.data?.category;
      if (!category) throw new Error("Conversa ainda não carregada.");
      const storagePath = await uploadThreadPortfolioPdf({ file, category });
      return updatePortfolioThreadApi(threadId, {
        fallbackPdfStoragePath: storagePath,
      });
    },
    onSuccess: (res) => {
      toast.success(`Nova versão enviada: PDF v${res.fallbackPdfVersion}.`);
      queryClient.invalidateQueries({ queryKey: ["portfolio-thread", threadId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const applyProposalMutation = useMutation({
    mutationFn: ({
      proposalId,
      editedProposedText,
    }: {
      proposalId: string;
      editedProposedText?: string;
    }) => applyCanvaProposalApi(proposalId, editedProposedText),
    onSuccess: () => {
      toast.success("Alteração aplicada com sucesso no Canva.");
      queryClient.invalidateQueries({ queryKey: ["portfolio-thread", threadId] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
      queryClient.invalidateQueries({ queryKey: ["portfolio-thread", threadId] });
    },
  });

  const rejectProposalMutation = useMutation({
    mutationFn: (proposalId: string) => rejectCanvaProposalApi(proposalId),
    onSuccess: () => {
      toast.success("Proposta descartada.");
      queryClient.invalidateQueries({ queryKey: ["portfolio-thread", threadId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return {
    thread: threadQuery.data,
    isLoading: threadQuery.isLoading,
    isError: threadQuery.isError,
    error: threadQuery.error,
    refetch: threadQuery.refetch,
    selectedPages,
    togglePage,
    clearPages: () => setSelectedPages([]),
    isStreaming,
    streamStatusLabel,
    streamingDraft,
    streamingProposals,
    sendMessage,
    stopGeneration,
    syncCanva: syncCanvaMutation.mutate,
    isSyncingCanva: syncCanvaMutation.isPending,
    uploadNewPdfVersion: uploadNewPdfVersionMutation.mutateAsync,
    isUploadingPdfVersion: uploadNewPdfVersionMutation.isPending,
    generateScorecard: scorecardMutation.mutateAsync,
    isGeneratingScorecard: scorecardMutation.isPending,
    applyProposal: applyProposalMutation.mutateAsync,
    rejectProposal: rejectProposalMutation.mutateAsync,
    isMutatingProposal:
      applyProposalMutation.isPending || rejectProposalMutation.isPending,
  };
}
