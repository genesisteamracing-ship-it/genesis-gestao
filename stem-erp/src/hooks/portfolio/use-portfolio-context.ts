"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ContextDocType, PortfolioCategory } from "@/types/portfolio";
import {
  deleteContextDocument,
  listContextDocuments,
  toggleContextDocumentActive,
  uploadAndCreateContextDocument,
} from "@/services/portfolio/portfolio-context.service";

export function usePortfolioContext(defaultSeason?: string) {
  const queryClient = useQueryClient();
  const [category, setCategory] = React.useState<PortfolioCategory | "ALL">("ALL");
  const [docType, setDocType] = React.useState<ContextDocType | "ALL">("ALL");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);

  const queryKey = [
    "portfolio-context",
    { category, docType, season: defaultSeason, search, page },
  ] as const;

  const query = useQuery({
    queryKey,
    queryFn: () =>
      listContextDocuments({
        category: category === "ALL" ? undefined : category,
        docType: docType === "ALL" ? undefined : docType,
        season: defaultSeason,
        search: search.trim() || undefined,
        page,
      }),
  });

  const uploadMutation = useMutation({
    mutationFn: uploadAndCreateContextDocument,
    onSuccess: () => {
      toast.success("Documento de contexto cadastrado e ativado.");
      queryClient.invalidateQueries({ queryKey: ["portfolio-context"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ docId, isActive }: { docId: string; isActive: boolean }) =>
      toggleContextDocumentActive(docId, isActive),
    onSuccess: (doc) => {
      toast.success(
        doc.isActive ? "Documento ativado no contexto." : "Documento desativado."
      );
      queryClient.invalidateQueries({ queryKey: ["portfolio-context"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteContextDocument,
    onSuccess: () => {
      toast.success("Documento removido com sucesso.");
      queryClient.invalidateQueries({ queryKey: ["portfolio-context"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return {
    category,
    setCategory: (next: PortfolioCategory | "ALL") => {
      setCategory(next);
      setPage(1);
    },
    docType,
    setDocType: (next: ContextDocType | "ALL") => {
      setDocType(next);
      setPage(1);
    },
    search,
    setSearch: (next: string) => {
      setSearch(next);
      setPage(1);
    },
    page,
    setPage,
    data: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    uploadDocument: uploadMutation.mutateAsync,
    isUploading: uploadMutation.isPending,
    toggleActive: toggleMutation.mutate,
    deleteDocument: deleteMutation.mutate,
  };
}
