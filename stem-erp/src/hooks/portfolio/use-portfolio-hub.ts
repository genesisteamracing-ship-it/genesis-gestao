"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { PortfolioCategory, PortfolioThreadStatus } from "@/types/portfolio";
import {
  createPortfolioThreadApi,
  listPortfolioThreads,
  updatePortfolioThreadApi,
  uploadThreadPortfolioPdf,
} from "@/services/portfolio/portfolio-chat.service";

export function usePortfolioHub(defaultSeason?: string) {
  const queryClient = useQueryClient();
  const [category, setCategory] = React.useState<PortfolioCategory | "ALL">("ALL");
  const [status, setStatus] = React.useState<PortfolioThreadStatus>("ACTIVE");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);

  const threadsQuery = useQuery({
    queryKey: [
      "portfolio-threads",
      { category, season: defaultSeason, status, search, page },
    ],
    queryFn: () =>
      listPortfolioThreads({
        category: category === "ALL" ? undefined : category,
        season: defaultSeason,
        status,
        search: search.trim() || undefined,
        page,
      }),
  });

  const createThreadMutation = useMutation({
    mutationFn: async (input: {
      title: string;
      category: PortfolioCategory;
      season: string;
      sourceType: "CANVA" | "PDF_UPLOAD";
      canvaDesignId?: string | null;
      canvaDesignTitle?: string | null;
      canvaDesignUrl?: string | null;
      pdfFile?: File | null;
    }) => {
      let fallbackPdfStoragePath: string | null = null;
      if (input.sourceType === "PDF_UPLOAD") {
        if (!input.pdfFile) {
          throw new Error("Selecione um arquivo PDF para continuar.");
        }
        fallbackPdfStoragePath = await uploadThreadPortfolioPdf({
          file: input.pdfFile,
          category: input.category,
        });
      }

      return createPortfolioThreadApi({
        title: input.title,
        category: input.category,
        season: input.season,
        sourceType: input.sourceType,
        canvaDesignId: input.canvaDesignId,
        canvaDesignTitle: input.canvaDesignTitle,
        canvaDesignUrl: input.canvaDesignUrl,
        fallbackPdfStoragePath,
      });
    },
    onSuccess: () => {
      toast.success("Análise de portfólio criada.");
      queryClient.invalidateQueries({ queryKey: ["portfolio-threads"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const archiveMutation = useMutation({
    mutationFn: ({
      threadId,
      nextStatus,
    }: {
      threadId: string;
      nextStatus: PortfolioThreadStatus;
    }) => updatePortfolioThreadApi(threadId, { status: nextStatus }),
    onSuccess: (_data, vars) => {
      toast.success(
        vars.nextStatus === "ARCHIVED"
          ? "Conversa arquivada."
          : "Conversa reativada."
      );
      queryClient.invalidateQueries({ queryKey: ["portfolio-threads"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return {
    category,
    setCategory: (next: PortfolioCategory | "ALL") => {
      setCategory(next);
      setPage(1);
    },
    status,
    setStatus: (next: PortfolioThreadStatus) => {
      setStatus(next);
      setPage(1);
    },
    search,
    setSearch: (next: string) => {
      setSearch(next);
      setPage(1);
    },
    page,
    setPage,
    data: threadsQuery.data,
    isLoading: threadsQuery.isLoading,
    isError: threadsQuery.isError,
    error: threadsQuery.error,
    refetch: threadsQuery.refetch,
    createThread: createThreadMutation.mutateAsync,
    isCreating: createThreadMutation.isPending,
    toggleArchive: archiveMutation.mutate,
  };
}
