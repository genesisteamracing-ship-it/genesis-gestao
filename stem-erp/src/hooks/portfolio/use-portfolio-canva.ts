"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  disconnectCanvaAccount,
  getCanvaConnectionStatus,
  searchCanvaDesignsApi,
} from "@/services/portfolio/portfolio-canva.service";

export function usePortfolioCanva() {
  const queryClient = useQueryClient();
  const [designQuery, setDesignQuery] = React.useState("");

  const statusQuery = useQuery({
    queryKey: ["portfolio-canva-status"],
    queryFn: getCanvaConnectionStatus,
  });

  const designsQuery = useQuery({
    queryKey: ["portfolio-canva-designs", designQuery],
    queryFn: () => searchCanvaDesignsApi(designQuery.trim() || undefined),
    enabled: Boolean(statusQuery.data?.connected),
    retry: false,
  });

  const disconnectMutation = useMutation({
    mutationFn: disconnectCanvaAccount,
    onSuccess: () => {
      toast.success("Conta Canva desconectada.");
      queryClient.invalidateQueries({ queryKey: ["portfolio-canva-status"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio-canva-designs"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return {
    status: statusQuery.data,
    isLoadingStatus: statusQuery.isLoading,
    designs: designsQuery.data ?? [],
    isLoadingDesigns: designsQuery.isLoading,
    designsError: designsQuery.error as (Error & { code?: string }) | null,
    designQuery,
    setDesignQuery,
    refetchDesigns: designsQuery.refetch,
    disconnect: disconnectMutation.mutate,
    isDisconnecting: disconnectMutation.isPending,
  };
}
