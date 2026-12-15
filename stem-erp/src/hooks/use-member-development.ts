"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  createDevelopmentGoalAction,
  createDevelopmentTaskAction,
  deleteDevelopmentGoalAction,
  deleteDevelopmentTaskAction,
  getMemberDevelopmentDataAction,
  toggleDevelopmentTaskAction,
  updateDevelopmentGoalAction,
  updateDevelopmentTaskAction,
} from "@/actions/member-development-actions";
import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import { exportDevelopmentToPdf } from "@/lib/development-pdf-export";
import { getDevelopmentLevelLabel } from "@/lib/member-development";
import type {
  CreateDevelopmentGoalInput,
  CreateDevelopmentTaskInput,
  UpdateDevelopmentGoalInput,
  UpdateDevelopmentTaskInput,
} from "@/lib/validations/member-development";
import type {
  DevelopmentGoalDTO,
  DevelopmentLevelKey,
  DevelopmentTaskDTO,
  LevelProgressionResultDTO,
  MemberDevelopmentPageDataDTO,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";

const PAGE_SIZE = 10;

export interface UseMemberDevelopmentParams {
  initialData: MemberDevelopmentPageDataDTO;
}

export function useMemberDevelopment({
  initialData,
}: UseMemberDevelopmentParams) {
  const [data, setData] = useState<MemberDevelopmentPageDataDTO>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mutatingTaskId, setMutatingTaskId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Filtros da visão geral de membros (para gestores)
  const [searchTerm, setSearchTerm] = useState("");
  const [levelFilter, setLevelFilter] = useState<DevelopmentLevelKey | "ALL">(
    "ALL"
  );
  const [sectorFilter, setSectorFilter] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  // Membro selecionado (para somente-leitura, abre direto no próprio usuário)
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(
    () =>
      initialData.canManage
        ? null
        : (initialData.members[0]?.memberId ?? null)
  );
  const [activeLevelTab, setActiveLevelTab] =
    useState<DevelopmentLevelKey>("INTRODUCTION");

  // Estado dos modais
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<DevelopmentGoalDTO | null>(
    null
  );
  const [goalTargetMemberId, setGoalTargetMemberId] = useState<string>("");
  const [goalDefaultLevel, setGoalDefaultLevel] =
    useState<DevelopmentLevelKey>("INTRODUCTION");

  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [taskTargetGoalId, setTaskTargetGoalId] = useState<string>("");
  const [editingTask, setEditingTask] = useState<DevelopmentTaskDTO | null>(
    null
  );

  const notifyProgression = useCallback(
    (progression?: LevelProgressionResultDTO) => {
      if (!progression) return;
      if (progression.levelChanged && progression.promoted) {
        toast.success(
          `Nível atualizado automaticamente para ${getDevelopmentLevelLabel(progression.currentLevel)}!`
        );
      } else if (progression.levelChanged) {
        toast.info(
          `Nível recalculado para ${getDevelopmentLevelLabel(progression.currentLevel)}.`
        );
      }
    },
    []
  );

  const filteredMembers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return data.members.filter((member) => {
      if (levelFilter !== "ALL" && member.currentLevel !== levelFilter) {
        return false;
      }
      if (sectorFilter !== "ALL" && member.deliveryGroup !== sectorFilter) {
        return false;
      }
      if (!term) return true;
      return (
        member.name.toLowerCase().includes(term) ||
        member.email.toLowerCase().includes(term) ||
        (member.jobTitle ?? "").toLowerCase().includes(term)
      );
    });
  }, [data.members, searchTerm, levelFilter, sectorFilter]);

  const totalFiltered = filteredMembers.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedMembers = useMemo(() => {
    const start = (validCurrentPage - 1) * PAGE_SIZE;
    return filteredMembers.slice(start, start + PAGE_SIZE);
  }, [filteredMembers, validCurrentPage]);

  const startRow =
    totalFiltered === 0 ? 0 : (validCurrentPage - 1) * PAGE_SIZE + 1;
  const endRow = Math.min(validCurrentPage * PAGE_SIZE, totalFiltered);

  const selectedMember: MemberDevelopmentSummaryDTO | null = useMemo(() => {
    if (!selectedMemberId) return null;
    return (
      data.members.find((m) => m.memberId === selectedMemberId) ?? null
    );
  }, [data.members, selectedMemberId]);

  const handleSelectMember = useCallback(
    (member: MemberDevelopmentSummaryDTO) => {
      setSelectedMemberId(member.memberId);
      setActiveLevelTab(member.currentLevel);
    },
    []
  );

  const handleBackToOverview = useCallback(() => {
    if (!data.canManage) return;
    setSelectedMemberId(null);
  }, [data.canManage]);

  const handleRefresh = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await getMemberDevelopmentDataAction();
      if (!result.success || !result.data) {
        setErrorMessage(result.message);
        return;
      }
      setData(result.data);
    } catch {
      setErrorMessage("Falha ao atualizar os dados de desenvolvimento.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const openCreateGoalDialog = useCallback(
    (memberId: string, level: DevelopmentLevelKey) => {
      setEditingGoal(null);
      setGoalTargetMemberId(memberId);
      setGoalDefaultLevel(level);
      setGoalDialogOpen(true);
    },
    []
  );

  const openEditGoalDialog = useCallback((goal: DevelopmentGoalDTO) => {
    setEditingGoal(goal);
    setGoalTargetMemberId(goal.memberId);
    setGoalDefaultLevel(goal.level);
    setGoalDialogOpen(true);
  }, []);

  const openCreateTaskDialog = useCallback((goalId: string) => {
    setEditingTask(null);
    setTaskTargetGoalId(goalId);
    setTaskDialogOpen(true);
  }, []);

  const openEditTaskDialog = useCallback((task: DevelopmentTaskDTO) => {
    setEditingTask(task);
    setTaskTargetGoalId(task.goalId);
    setTaskDialogOpen(true);
  }, []);

  const handleCreateGoal = useCallback(
    async (input: CreateDevelopmentGoalInput) => {
      setIsSubmitting(true);
      try {
        const result = await createDevelopmentGoalAction(input);
        if (!result.success || !result.data) {
          toast.error(result.message);
          return false;
        }
        setData(result.data);
        setGoalDialogOpen(false);
        toast.success(result.message);
        notifyProgression(result.progression);
        return true;
      } catch {
        toast.error("Erro inesperado ao cadastrar a meta.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [notifyProgression]
  );

  const handleUpdateGoal = useCallback(
    async (input: UpdateDevelopmentGoalInput) => {
      setIsSubmitting(true);
      try {
        const result = await updateDevelopmentGoalAction(input);
        if (!result.success || !result.data) {
          toast.error(result.message);
          return false;
        }
        setData(result.data);
        setGoalDialogOpen(false);
        toast.success(result.message);
        notifyProgression(result.progression);
        return true;
      } catch {
        toast.error("Erro inesperado ao atualizar a meta.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [notifyProgression]
  );

  const handleDeleteGoal = useCallback(
    async (goalId: string) => {
      setIsSubmitting(true);
      try {
        const result = await deleteDevelopmentGoalAction({ goalId });
        if (!result.success || !result.data) {
          toast.error(result.message);
          return;
        }
        setData(result.data);
        toast.success(result.message);
        notifyProgression(result.progression);
      } catch {
        toast.error("Erro inesperado ao excluir a meta.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [notifyProgression]
  );

  const handleCreateTask = useCallback(
    async (input: CreateDevelopmentTaskInput) => {
      setIsSubmitting(true);
      try {
        const result = await createDevelopmentTaskAction(input);
        if (!result.success || !result.data) {
          toast.error(result.message);
          return false;
        }
        setData(result.data);
        setTaskDialogOpen(false);
        toast.success(result.message);
        notifyProgression(result.progression);
        return true;
      } catch {
        toast.error("Erro inesperado ao adicionar a tarefa.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [notifyProgression]
  );

  const handleUpdateTask = useCallback(
    async (input: UpdateDevelopmentTaskInput) => {
      setIsSubmitting(true);
      try {
        const result = await updateDevelopmentTaskAction(input);
        if (!result.success || !result.data) {
          toast.error(result.message);
          return false;
        }
        setData(result.data);
        setTaskDialogOpen(false);
        toast.success(result.message);
        return true;
      } catch {
        toast.error("Erro inesperado ao atualizar a tarefa.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const handleToggleTask = useCallback(
    async (taskId: string, nextCompleted: boolean) => {
      setMutatingTaskId(taskId);
      try {
        const result = await toggleDevelopmentTaskAction({
          taskId,
          isCompleted: nextCompleted,
        });
        if (!result.success || !result.data) {
          toast.error(result.message);
          return;
        }
        setData(result.data);
        if (result.progression?.levelChanged && result.progression.promoted) {
          setActiveLevelTab(result.progression.currentLevel);
        }
        notifyProgression(result.progression);
      } catch {
        toast.error("Erro inesperado ao atualizar a tarefa.");
      } finally {
        setMutatingTaskId(null);
      }
    },
    [notifyProgression]
  );

  const handleDeleteTask = useCallback(
    async (taskId: string) => {
      setMutatingTaskId(taskId);
      try {
        const result = await deleteDevelopmentTaskAction({ taskId });
        if (!result.success || !result.data) {
          toast.error(result.message);
          return;
        }
        setData(result.data);
        toast.success(result.message);
        notifyProgression(result.progression);
      } catch {
        toast.error("Erro inesperado ao excluir a tarefa.");
      } finally {
        setMutatingTaskId(null);
      }
    },
    [notifyProgression]
  );

  const handleExportPdf = useCallback(async () => {
    const targetMembers = selectedMember ? [selectedMember] : filteredMembers;
    if (targetMembers.length === 0) {
      toast.error("Não há integrantes ou metas para exportar.");
      return;
    }

    const filterParts: string[] = [];
    if (selectedMember) {
      filterParts.push(`Trilha de ${selectedMember.name}`);
    } else {
      if (levelFilter !== "ALL") {
        filterParts.push(`Nível: ${getDevelopmentLevelLabel(levelFilter)}`);
      }
      if (sectorFilter !== "ALL") {
        const sectorLabel =
          DELIVERY_GROUP_LABELS[
            sectorFilter as keyof typeof DELIVERY_GROUP_LABELS
          ] ?? sectorFilter;
        filterParts.push(`Setor: ${sectorLabel}`);
      }
      if (searchTerm.trim()) {
        filterParts.push(`Busca: "${searchTerm.trim()}"`);
      }
    }

    try {
      setIsExportingPdf(true);
      const { filename } = await exportDevelopmentToPdf({
        members: targetMembers,
        teamName: data.teamName,
        filterLabel:
          filterParts.length > 0
            ? filterParts.join(" · ")
            : "Todos os integrantes",
        focusedMemberName: selectedMember?.name ?? null,
      });
      toast.success(`PDF de metas exportado: ${filename}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível gerar o PDF de metas."
      );
    } finally {
      setIsExportingPdf(false);
    }
  }, [
    selectedMember,
    filteredMembers,
    levelFilter,
    sectorFilter,
    searchTerm,
    data.teamName,
  ]);

  return {
    data,
    isLoading,
    errorMessage,
    isSubmitting,
    isExportingPdf,
    mutatingTaskId,
    filteredMembers,
    handleExportPdf,
    searchTerm,
    setSearchTerm: (val: string) => {
      setSearchTerm(val);
      setCurrentPage(1);
    },
    levelFilter,
    setLevelFilter: (val: DevelopmentLevelKey | "ALL") => {
      setLevelFilter(val);
      setCurrentPage(1);
    },
    sectorFilter,
    setSectorFilter: (val: string) => {
      setSectorFilter(val);
      setCurrentPage(1);
    },
    currentPage: validCurrentPage,
    setCurrentPage,
    totalFiltered,
    totalPages,
    startRow,
    endRow,
    paginatedMembers,
    selectedMember,
    activeLevelTab,
    setActiveLevelTab,
    handleSelectMember,
    handleBackToOverview,
    handleRefresh,
    goalDialogOpen,
    setGoalDialogOpen,
    editingGoal,
    goalTargetMemberId,
    goalDefaultLevel,
    openCreateGoalDialog,
    openEditGoalDialog,
    taskDialogOpen,
    setTaskDialogOpen,
    taskTargetGoalId,
    editingTask,
    openCreateTaskDialog,
    openEditTaskDialog,
    handleCreateGoal,
    handleUpdateGoal,
    handleDeleteGoal,
    handleCreateTask,
    handleUpdateTask,
    handleToggleTask,
    handleDeleteTask,
  };
}
