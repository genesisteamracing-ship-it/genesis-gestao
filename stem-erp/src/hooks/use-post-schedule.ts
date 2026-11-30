"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  createCustomHolidayAction,
  createScheduledPostAction,
  deleteCustomHolidayAction,
  deleteScheduledPostAction,
  getPostScheduleDataAction,
  updateCustomHolidayAction,
  updateScheduledPostAction,
} from "@/actions/post-schedule-actions";
import {
  buildMonthlyCalendarBuckets,
  getTodayIsoDate,
} from "@/lib/post-schedule-utils";
import type {
  CreateCustomHolidayInput,
  CreateScheduledPostInput,
  UpdateCustomHolidayInput,
  UpdateScheduledPostInput,
} from "@/lib/validations/post-schedule";
import type {
  CalendarDayBucketDTO,
  CustomHolidayDTO,
  PostChannel,
  PostScheduleDataDTO,
  PostStatus,
  ScheduledPostDTO,
} from "@/types/post-schedule";

interface UsePostScheduleOptions {
  initialData: PostScheduleDataDTO;
}

export function usePostSchedule({ initialData }: UsePostScheduleOptions) {
  const now = React.useMemo(() => new Date(), []);
  const todayIso = React.useMemo(() => getTodayIsoDate(now), [now]);

  const [data, setData] = React.useState<PostScheduleDataDTO>(initialData);
  const [currentYear, setCurrentYear] = React.useState<number>(initialData.year);
  const [currentMonth, setCurrentMonth] = React.useState<number>(now.getMonth());
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);

  // Filtros de visualização do calendário
  const [showHolidays, setShowHolidays] = React.useState<boolean>(true);
  const [showBirthdays, setShowBirthdays] = React.useState<boolean>(true);
  const [showPosts, setShowPosts] = React.useState<boolean>(true);

  // Filtros da aba Cronograma (Tabela)
  const [searchTerm, setSearchTerm] = React.useState<string>("");
  const [statusFilter, setStatusFilter] = React.useState<PostStatus | "ALL">("ALL");
  const [channelFilter, setChannelFilter] = React.useState<PostChannel | "ALL">("ALL");

  // Modais
  const [selectedDayDate, setSelectedDayDate] = React.useState<string | null>(null);
  const [isPostFormOpen, setIsPostFormOpen] = React.useState<boolean>(false);
  const [editingPost, setEditingPost] = React.useState<ScheduledPostDTO | null>(null);
  const [prefilledDate, setPrefilledDate] = React.useState<string>(todayIso);
  const [isHolidayDialogOpen, setIsHolidayDialogOpen] = React.useState<boolean>(false);

  const loadYearData = React.useCallback(async (targetYear: number) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await getPostScheduleDataAction({ year: targetYear });
      if (!response.success || !response.data) {
        setErrorMessage(response.message || "Falha ao carregar o Post Schedule.");
        return;
      }
      setData(response.data);
    } catch {
      setErrorMessage("Erro de comunicação ao carregar o Post Schedule.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const navigateMonth = React.useCallback(
    (delta: number) => {
      const nextDate = new Date(Date.UTC(currentYear, currentMonth + delta, 1, 12, 0, 0));
      const nextYear = nextDate.getUTCFullYear();
      const nextMonth = nextDate.getUTCMonth();
      setCurrentMonth(nextMonth);
      if (nextYear !== currentYear) {
        setCurrentYear(nextYear);
        void loadYearData(nextYear);
      }
    },
    [currentYear, currentMonth, loadYearData]
  );

  const goToToday = React.useCallback(() => {
    const targetYear = now.getFullYear();
    setCurrentMonth(now.getMonth());
    if (targetYear !== currentYear) {
      setCurrentYear(targetYear);
      void loadYearData(targetYear);
    }
  }, [now, currentYear, loadYearData]);

  const calendarBuckets = React.useMemo(
    () =>
      buildMonthlyCalendarBuckets({
        year: currentYear,
        month: currentMonth,
        todayIso,
        nationalHolidays: showHolidays ? data.nationalHolidays : [],
        customHolidays: showHolidays ? data.customHolidays : [],
        birthdays: showBirthdays ? data.birthdays : [],
        posts: showPosts ? data.posts : [],
      }),
    [currentYear, currentMonth, todayIso, data, showHolidays, showBirthdays, showPosts]
  );

  const selectedDayBucket: CalendarDayBucketDTO | null = React.useMemo(() => {
    if (!selectedDayDate) return null;
    return calendarBuckets.find((b) => b.date === selectedDayDate) ?? null;
  }, [selectedDayDate, calendarBuckets]);

  const filteredPosts = React.useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return data.posts.filter((post) => {
      if (statusFilter !== "ALL" && post.status !== statusFilter) return false;
      if (channelFilter !== "ALL" && post.channel !== channelFilter) return false;
      if (!term) return true;
      return (
        post.title.toLowerCase().includes(term) ||
        (post.description ?? "").toLowerCase().includes(term) ||
        (post.assigneeName ?? "").toLowerCase().includes(term)
      );
    });
  }, [data.posts, searchTerm, statusFilter, channelFilter]);

  const openCreatePost = React.useCallback(
    (date?: string) => {
      setEditingPost(null);
      setPrefilledDate(date ?? todayIso);
      setIsPostFormOpen(true);
    },
    [todayIso]
  );

  const openEditPost = React.useCallback((post: ScheduledPostDTO) => {
    setEditingPost(post);
    setPrefilledDate(post.scheduledDate);
    setIsPostFormOpen(true);
  }, []);

  const handleSavePost = React.useCallback(
    async (
      values: CreateScheduledPostInput | UpdateScheduledPostInput
    ): Promise<boolean> => {
      setIsSubmitting(true);
      try {
        const isEdit = "id" in values && Boolean(values.id);
        const response = isEdit
          ? await updateScheduledPostAction(values as UpdateScheduledPostInput)
          : await createScheduledPostAction(values as CreateScheduledPostInput);

        if (!response.success) {
          toast.error(response.message);
          return false;
        }

        toast.success(response.message);
        setIsPostFormOpen(false);
        setEditingPost(null);
        await loadYearData(currentYear);
        return true;
      } catch {
        toast.error("Erro inesperado ao salvar o post.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [currentYear, loadYearData]
  );

  const handleDeletePost = React.useCallback(
    async (postId: string): Promise<void> => {
      setIsSubmitting(true);
      try {
        const response = await deleteScheduledPostAction({ id: postId });
        if (!response.success) {
          toast.error(response.message);
          return;
        }
        toast.success(response.message);
        await loadYearData(currentYear);
      } catch {
        toast.error("Erro ao excluir post.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [currentYear, loadYearData]
  );

  const handleSaveCustomHoliday = React.useCallback(
    async (
      values: CreateCustomHolidayInput | UpdateCustomHolidayInput
    ): Promise<boolean> => {
      setIsSubmitting(true);
      try {
        const isEdit = "id" in values && Boolean(values.id);
        const response = isEdit
          ? await updateCustomHolidayAction(values as UpdateCustomHolidayInput)
          : await createCustomHolidayAction(values as CreateCustomHolidayInput);

        if (!response.success) {
          toast.error(response.message);
          return false;
        }
        toast.success(response.message);
        await loadYearData(currentYear);
        return true;
      } catch {
        toast.error("Erro ao salvar data comemorativa.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [currentYear, loadYearData]
  );

  const handleDeleteCustomHoliday = React.useCallback(
    async (holiday: CustomHolidayDTO): Promise<void> => {
      setIsSubmitting(true);
      try {
        const response = await deleteCustomHolidayAction({ id: holiday.id });
        if (!response.success) {
          toast.error(response.message);
          return;
        }
        toast.success(response.message);
        await loadYearData(currentYear);
      } catch {
        toast.error("Erro ao excluir data comemorativa.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [currentYear, loadYearData]
  );

  return {
    data,
    currentYear,
    currentMonth,
    isLoading,
    errorMessage,
    isSubmitting,
    showHolidays,
    setShowHolidays,
    showBirthdays,
    setShowBirthdays,
    showPosts,
    setShowPosts,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    channelFilter,
    setChannelFilter,
    calendarBuckets,
    selectedDayBucket,
    setSelectedDayDate,
    filteredPosts,
    isPostFormOpen,
    setIsPostFormOpen,
    editingPost,
    prefilledDate,
    isHolidayDialogOpen,
    setIsHolidayDialogOpen,
    navigateMonth,
    goToToday,
    retryLoad: () => loadYearData(currentYear),
    openCreatePost,
    openEditPost,
    handleSavePost,
    handleDeletePost,
    handleSaveCustomHoliday,
    handleDeleteCustomHoliday,
  };
}
