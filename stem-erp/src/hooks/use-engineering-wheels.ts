"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  createEngineeringWheelAction,
  deleteEngineeringWheelAction,
  getEngineeringWheelsAction,
  updateEngineeringWheelAction,
} from "@/actions/engineering-wheels";
import {
  MAX_COMPARABLE_WHEELS,
  MIN_COMPARABLE_WHEELS,
} from "@/lib/engineering-wheel-metrics";
import type {
  CreateEngineeringWheelInput,
  UpdateEngineeringWheelInput,
} from "@/lib/validations/engineering-wheel";
import type { EngineeringWheelDTO } from "@/types/engineering";

export interface UseEngineeringWheelsOptions {
  initialWheels?: EngineeringWheelDTO[];
  initialError?: string | null;
  canEdit: boolean;
}

export function useEngineeringWheels({
  initialWheels = [],
  initialError = null,
  canEdit,
}: UseEngineeringWheelsOptions) {
  const [wheels, setWheels] = React.useState<EngineeringWheelDTO[]>(initialWheels);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(
    initialError
  );
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [isComparatorOpen, setIsComparatorOpen] = React.useState<boolean>(false);

  const [isFormOpen, setIsFormOpen] = React.useState<boolean>(false);
  const [editingWheel, setEditingWheel] =
    React.useState<EngineeringWheelDTO | null>(null);
  const [deletingWheel, setDeletingWheel] =
    React.useState<EngineeringWheelDTO | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);

  const refreshWheels = React.useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const result = await getEngineeringWheelsAction();
    if (result.success) {
      setWheels(result.data);
      setSelectedIds((prev) =>
        prev.filter((id) => result.data.some((wheel) => wheel.id === id))
      );
    } else {
      setErrorMessage(result.error);
    }
    setIsLoading(false);
  }, []);

  const filteredWheels = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return wheels;
    }
    return wheels.filter(
      (wheel) =>
        wheel.name.toLowerCase().includes(query) ||
        (wheel.notes?.toLowerCase().includes(query) ?? false)
    );
  }, [wheels, searchQuery]);

  const selectedWheels = React.useMemo(() => {
    const map = new Map(wheels.map((wheel) => [wheel.id, wheel]));
    return selectedIds
      .map((id) => map.get(id))
      .filter((wheel): wheel is EngineeringWheelDTO => Boolean(wheel));
  }, [wheels, selectedIds]);

  const canCompare = selectedWheels.length >= MIN_COMPARABLE_WHEELS;
  const isAtSelectionLimit = selectedIds.length >= MAX_COMPARABLE_WHEELS;

  const toggleWheelSelection = React.useCallback((wheelId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(wheelId)) {
        const next = prev.filter((id) => id !== wheelId);
        if (next.length < MIN_COMPARABLE_WHEELS) {
          setIsComparatorOpen(false);
        }
        return next;
      }

      if (prev.length >= MAX_COMPARABLE_WHEELS) {
        toast.info(
          `Limite de ${MAX_COMPARABLE_WHEELS} rodas simultâneas atingido. Desmarque uma para selecionar outra.`
        );
        return prev;
      }

      return [...prev, wheelId];
    });
  }, []);

  const clearSelection = React.useCallback(() => {
    setSelectedIds([]);
    setIsComparatorOpen(false);
  }, []);

  const openCreateModal = React.useCallback(() => {
    if (!canEdit) return;
    setEditingWheel(null);
    setIsFormOpen(true);
  }, [canEdit]);

  const openEditModal = React.useCallback(
    (wheel: EngineeringWheelDTO) => {
      if (!canEdit) return;
      setEditingWheel(wheel);
      setIsFormOpen(true);
    },
    [canEdit]
  );

  const closeFormModal = React.useCallback(() => {
    setIsFormOpen(false);
    setEditingWheel(null);
  }, []);

  const handleSaveWheel = React.useCallback(
    async (
      payload: CreateEngineeringWheelInput | UpdateEngineeringWheelInput
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!canEdit) {
        return { ok: false, error: "Sem permissão para alterar registros." };
      }

      setIsSubmitting(true);
      try {
        const result = editingWheel
          ? await updateEngineeringWheelAction(editingWheel.id, payload)
          : await createEngineeringWheelAction(payload);

        if (!result.success) {
          toast.error(result.error);
          return { ok: false, error: result.error };
        }

        setWheels((prev) => {
          if (editingWheel) {
            return prev.map((item) =>
              item.id === result.data.id ? result.data : item
            );
          }
          return [result.data, ...prev];
        });

        toast.success(
          editingWheel
            ? "Versão de roda atualizada com sucesso."
            : "Versão de roda cadastrada com sucesso."
        );
        setIsFormOpen(false);
        setEditingWheel(null);
        return { ok: true };
      } finally {
        setIsSubmitting(false);
      }
    },
    [canEdit, editingWheel]
  );

  const handleConfirmDelete = React.useCallback(async () => {
    if (!canEdit || !deletingWheel) return;

    setIsSubmitting(true);
    try {
      const targetId = deletingWheel.id;
      const result = await deleteEngineeringWheelAction(targetId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setWheels((prev) => prev.filter((item) => item.id !== targetId));
      setSelectedIds((prev) => {
        const next = prev.filter((id) => id !== targetId);
        if (next.length < MIN_COMPARABLE_WHEELS) {
          setIsComparatorOpen(false);
        }
        return next;
      });
      toast.success("Versão de roda excluída com sucesso.");
      setDeletingWheel(null);
    } finally {
      setIsSubmitting(false);
    }
  }, [canEdit, deletingWheel]);

  return {
    wheels,
    filteredWheels,
    selectedIds,
    selectedWheels,
    canCompare,
    isAtSelectionLimit,
    isComparatorOpen,
    setIsComparatorOpen,
    searchQuery,
    setSearchQuery,
    isLoading,
    errorMessage,
    isFormOpen,
    editingWheel,
    deletingWheel,
    setDeletingWheel,
    isSubmitting,
    refreshWheels,
    toggleWheelSelection,
    clearSelection,
    openCreateModal,
    openEditModal,
    closeFormModal,
    handleSaveWheel,
    handleConfirmDelete,
  };
}
