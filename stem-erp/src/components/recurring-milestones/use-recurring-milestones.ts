"use client";

import * as React from "react";
import type { DeliveryGroup } from "@prisma/client";
import { toast } from "sonner";
import {
  createRecurringMilestoneAction,
  deleteRecurringMilestoneAction,
  toggleRecurringMilestoneStatusAction,
  updateRecurringMilestoneAction,
  type RecurringMilestoneActionResult,
} from "@/actions/recurring-milestone-actions";
import type {
  CreateRecurringMilestoneInput,
  UpdateRecurringMilestoneInput,
} from "@/lib/workstation-desk";
import type { RecurringSectorMilestoneDTO } from "@/types/recurring-milestones";

const PAGE_SIZE = 10;

interface UseRecurringMilestonesParams {
  initialItems: RecurringSectorMilestoneDTO[];
  createAction?: (
    input: CreateRecurringMilestoneInput
  ) => Promise<RecurringMilestoneActionResult>;
  updateAction?: (
    input: UpdateRecurringMilestoneInput
  ) => Promise<RecurringMilestoneActionResult>;
  toggleAction?: (id: string) => Promise<RecurringMilestoneActionResult>;
  deleteAction?: (id: string) => Promise<RecurringMilestoneActionResult<null>>;
}

export type RecurringSectorFilterValue = DeliveryGroup | "ALL" | "ALL_SECTORS";

export function useRecurringMilestones({
  initialItems,
  createAction = createRecurringMilestoneAction,
  updateAction = updateRecurringMilestoneAction,
  toggleAction = toggleRecurringMilestoneStatusAction,
  deleteAction = deleteRecurringMilestoneAction,
}: UseRecurringMilestonesParams) {
  const [items, setItems] =
    React.useState<RecurringSectorMilestoneDTO[]>(initialItems);
  const [sectorFilter, setSectorFilter] =
    React.useState<RecurringSectorFilterValue>("ALL");
  const [search, setSearch] = React.useState("");
  const [pageIndex, setPageIndex] = React.useState(0);
  const [isMutating, setIsMutating] = React.useState(false);

  const filteredItems = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (sectorFilter === "ALL_SECTORS") {
        if (item.deliveryGroup !== null) return false;
      } else if (sectorFilter !== "ALL") {
        if (item.deliveryGroup !== null && item.deliveryGroup !== sectorFilter) {
          return false;
        }
      }
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query) ||
        (item.phaseName ?? "").toLowerCase().includes(query)
      );
    });
  }, [items, sectorFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const pageItems = React.useMemo(() => {
    const start = safePageIndex * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, safePageIndex]);

  const startRow = filteredItems.length === 0 ? 0 : safePageIndex * PAGE_SIZE + 1;
  const endRow = Math.min(
    (safePageIndex + 1) * PAGE_SIZE,
    filteredItems.length
  );

  const handleCreate = React.useCallback(
    async (input: CreateRecurringMilestoneInput): Promise<boolean> => {
      setIsMutating(true);
      try {
        const result = await createAction(input);
        if (!result.success || !result.data) {
          toast.error(result.error ?? "Não foi possível criar o marco.");
          return false;
        }
        setItems((prev) => [...prev, result.data!]);
        toast.success(result.message ?? "Marco recorrente criado!");
        return true;
      } finally {
        setIsMutating(false);
      }
    },
    [createAction]
  );

  const handleUpdate = React.useCallback(
    async (input: UpdateRecurringMilestoneInput): Promise<boolean> => {
      setIsMutating(true);
      try {
        const result = await updateAction(input);
        if (!result.success || !result.data) {
          toast.error(result.error ?? "Não foi possível atualizar o marco.");
          return false;
        }
        setItems((prev) =>
          prev.map((item) => (item.id === result.data!.id ? result.data! : item))
        );
        toast.success(result.message ?? "Marco recorrente atualizado!");
        return true;
      } finally {
        setIsMutating(false);
      }
    },
    [updateAction]
  );

  const handleToggle = React.useCallback(
    async (id: string) => {
      setIsMutating(true);
      try {
        const result = await toggleAction(id);
        if (!result.success || !result.data) {
          toast.error(result.error ?? "Não foi possível alterar o status.");
          return;
        }
        setItems((prev) =>
          prev.map((item) => (item.id === result.data!.id ? result.data! : item))
        );
        toast.success(result.message ?? "Status atualizado!");
      } finally {
        setIsMutating(false);
      }
    },
    [toggleAction]
  );

  const handleDelete = React.useCallback(
    async (id: string) => {
      setIsMutating(true);
      try {
        const result = await deleteAction(id);
        if (!result.success) {
          toast.error(result.error ?? "Não foi possível excluir o marco.");
          return;
        }
        setItems((prev) => prev.filter((item) => item.id !== id));
        toast.success(result.message ?? "Marco recorrente excluído!");
      } finally {
        setIsMutating(false);
      }
    },
    [deleteAction]
  );

  return {
    items,
    filteredItems,
    pageItems,
    sectorFilter,
    setSectorFilter: (value: RecurringSectorFilterValue) => {
      setSectorFilter(value);
      setPageIndex(0);
    },
    search,
    setSearch: (value: string) => {
      setSearch(value);
      setPageIndex(0);
    },
    pageIndex: safePageIndex,
    totalPages,
    startRow,
    endRow,
    canPreviousPage: safePageIndex > 0,
    canNextPage: safePageIndex < totalPages - 1,
    goFirstPage: () => setPageIndex(0),
    goPreviousPage: () => setPageIndex((p) => Math.max(0, p - 1)),
    goNextPage: () => setPageIndex((p) => Math.min(totalPages - 1, p + 1)),
    goLastPage: () => setPageIndex(totalPages - 1),
    isMutating,
    handleCreate,
    handleUpdate,
    handleToggle,
    handleDelete,
  };
}
