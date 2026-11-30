"use client";

import * as React from "react";
import {
  removeJustifiedAbsenceAction,
  upsertJustifiedAbsenceAction,
} from "@/actions/attendance-actions";
import { useAttendanceReports } from "@/hooks/use-attendance-reports";
import {
  buildAttendanceAnalytics,
  buildMonthlyDailyAttendanceSeries,
  getAvailableAttendanceMonths,
} from "@/lib/training-attendance";
import type {
  IndividualAttendanceReportInput,
  RemoveJustifiedAbsenceInput,
  UpsertJustifiedAbsenceInput,
} from "@/lib/validations/attendance";
import type {
  AttendanceAnalyticsDTO,
  AttendancePeriodFilter,
  AttendanceTrackedMemberDTO,
  MemberAttendanceSummaryDTO,
  TrainingAttendanceRecordDTO,
} from "@/types/attendance";
import type { OfficeAttendanceDTO } from "@/types/office";

export type AttendanceViewTab = "daily" | "members";

export interface JustifiedAbsenceDialogState {
  open: boolean;
  initialMemberId: string;
  initialDate: string;
  initialNotes: string;
  isEditing: boolean;
}

export interface UseAttendanceViewParams {
  members: AttendanceTrackedMemberDTO[];
  attendances: OfficeAttendanceDTO[];
  todayIso?: string;
  teamName?: string;
  seasonLabel?: string;
  onExportIndividualPdfOverride?: (params: {
    memberSummary: MemberAttendanceSummaryDTO;
    period: AttendancePeriodFilter;
  }) => Promise<void> | void;
  onExportIndividualCsvOverride?: (params: {
    memberSummary: MemberAttendanceSummaryDTO;
    period: AttendancePeriodFilter;
  }) => Promise<void> | void;
  onExportTeamPdfOverride?: (params: {
    analytics: AttendanceAnalyticsDTO;
    period: AttendancePeriodFilter;
  }) => Promise<void> | void;
  onUpsertJustifiedAbsenceOverride?: (
    input: UpsertJustifiedAbsenceInput
  ) => Promise<{ success: boolean; error?: string }>;
  onRemoveJustifiedAbsenceOverride?: (
    input: RemoveJustifiedAbsenceInput
  ) => Promise<{ success: boolean; error?: string }>;
}

const CLOSED_JUSTIFIED_DIALOG: JustifiedAbsenceDialogState = {
  open: false,
  initialMemberId: "",
  initialDate: "",
  initialNotes: "",
  isEditing: false,
};

export function useAttendanceView({
  members,
  attendances,
  todayIso,
  teamName,
  seasonLabel,
  onExportIndividualPdfOverride,
  onExportIndividualCsvOverride,
  onExportTeamPdfOverride,
  onUpsertJustifiedAbsenceOverride,
  onRemoveJustifiedAbsenceOverride,
}: UseAttendanceViewParams) {
  const [period, setPeriod] = React.useState<AttendancePeriodFilter>("ALL");
  const [activeTab, setActiveTab] = React.useState<AttendanceViewTab>("daily");
  const [isIndividualDialogOpen, setIsIndividualDialogOpen] =
    React.useState(false);

  const [optimisticOverrides, setOptimisticOverrides] = React.useState<
    Record<string, OfficeAttendanceDTO | null>
  >({});

  const localAttendances = React.useMemo(() => {
    const entries = new Map<string, OfficeAttendanceDTO>();
    for (const item of attendances) {
      entries.set(`${item.userId}:${item.date}`, item);
    }
    for (const [key, override] of Object.entries(optimisticOverrides)) {
      if (override === null) {
        entries.delete(key);
      } else {
        entries.set(key, override);
      }
    }
    return Array.from(entries.values());
  }, [attendances, optimisticOverrides]);

  const allTrainingDates = React.useMemo(
    () =>
      Array.from(new Set(localAttendances.map((item) => item.date))).sort(
        (a, b) => b.localeCompare(a)
      ),
    [localAttendances]
  );

  const availableChartMonths = React.useMemo(
    () => getAvailableAttendanceMonths(allTrainingDates, todayIso),
    [allTrainingDates, todayIso]
  );

  const defaultChartMonth = React.useMemo(() => {
    if (todayIso && /^\d{4}-\d{2}-\d{2}$/.test(todayIso)) {
      return todayIso.slice(0, 7);
    }
    return availableChartMonths[0]?.value ?? new Date().toISOString().slice(0, 7);
  }, [availableChartMonths, todayIso]);

  const [selectedChartMonth, setSelectedChartMonth] =
    React.useState<string>(defaultChartMonth);

  const resolvedChartMonth = React.useMemo(() => {
    const exists = availableChartMonths.some(
      (option) => option.value === selectedChartMonth
    );
    return exists ? selectedChartMonth : defaultChartMonth;
  }, [availableChartMonths, defaultChartMonth, selectedChartMonth]);

  const analytics = React.useMemo(
    () =>
      buildAttendanceAnalytics({
        members,
        attendances: localAttendances,
        period,
        todayIso,
      }),
    [localAttendances, members, period, todayIso]
  );

  const monthlyDailySeries = React.useMemo(
    () =>
      buildMonthlyDailyAttendanceSeries({
        members,
        attendances: localAttendances,
        monthKey: resolvedChartMonth,
      }),
    [localAttendances, members, resolvedChartMonth]
  );

  const [justifiedDialog, setJustifiedDialog] =
    React.useState<JustifiedAbsenceDialogState>(CLOSED_JUSTIFIED_DIALOG);
  const [isSavingJustification, setIsSavingJustification] =
    React.useState(false);
  const [justificationError, setJustificationError] = React.useState<
    string | null
  >(null);

  const openCreateJustifiedDialog = React.useCallback(() => {
    setJustificationError(null);
    setJustifiedDialog({
      open: true,
      initialMemberId: "",
      initialDate: allTrainingDates[0] ?? "",
      initialNotes: "",
      isEditing: false,
    });
  }, [allTrainingDates]);

  const openJustifiedDialogForRecord = React.useCallback(
    (record: TrainingAttendanceRecordDTO) => {
      setJustificationError(null);
      setJustifiedDialog({
        open: true,
        initialMemberId: record.userId,
        initialDate: record.date,
        initialNotes: record.notes ?? "",
        isEditing: record.status === "JUSTIFIED_ABSENCE",
      });
    },
    []
  );

  const setJustifiedDialogOpen = React.useCallback((open: boolean) => {
    if (!open) {
      setJustificationError(null);
      setJustifiedDialog(CLOSED_JUSTIFIED_DIALOG);
    }
  }, []);

  const handleUpsertJustifiedAbsence = React.useCallback(
    async (values: UpsertJustifiedAbsenceInput) => {
      setIsSavingJustification(true);
      setJustificationError(null);
      try {
        const result = onUpsertJustifiedAbsenceOverride
          ? await onUpsertJustifiedAbsenceOverride(values)
          : await upsertJustifiedAbsenceAction(values);

        if (!result.success) {
          setJustificationError(
            result.error ?? "Não foi possível salvar a falta justificada."
          );
          return;
        }

        const memberMeta = members.find((m) => m.id === values.userId);
        const nowIso = new Date().toISOString();
        const cleanNotes = values.notes?.trim() ? values.notes.trim() : null;
        const recordKey = `${values.userId}:${values.date}`;

        setOptimisticOverrides((prev) => ({
          ...prev,
          [recordKey]: {
            id: `justified:${values.date}:${values.userId}`,
            userId: values.userId,
            userName: memberMeta?.name ?? "Integrante",
            deliveryGroup: memberMeta?.deliveryGroup ?? null,
            jobTitle: memberMeta?.jobTitle ?? null,
            date: values.date,
            status: "JUSTIFIED_ABSENCE",
            checkedAt: nowIso,
            notes: cleanNotes,
            justifiedByName: null,
            justifiedAt: nowIso,
          },
        }));

        setJustifiedDialog(CLOSED_JUSTIFIED_DIALOG);
      } catch {
        setJustificationError(
          "Não foi possível salvar a falta justificada. Tente novamente."
        );
      } finally {
        setIsSavingJustification(false);
      }
    },
    [members, onUpsertJustifiedAbsenceOverride]
  );

  const handleRemoveJustifiedAbsence = React.useCallback(
    async (values: RemoveJustifiedAbsenceInput) => {
      setIsSavingJustification(true);
      setJustificationError(null);
      try {
        const result = onRemoveJustifiedAbsenceOverride
          ? await onRemoveJustifiedAbsenceOverride(values)
          : await removeJustifiedAbsenceAction(values);

        if (!result.success) {
          setJustificationError(
            result.error ?? "Não foi possível remover a falta justificada."
          );
          return;
        }

        const recordKey = `${values.userId}:${values.date}`;
        setOptimisticOverrides((prev) => ({
          ...prev,
          [recordKey]: null,
        }));
        setJustifiedDialog(CLOSED_JUSTIFIED_DIALOG);
      } catch {
        setJustificationError(
          "Não foi possível remover a falta justificada. Tente novamente."
        );
      } finally {
        setIsSavingJustification(false);
      }
    },
    [onRemoveJustifiedAbsenceOverride]
  );

  const reports = useAttendanceReports({
    analytics,
    allMembers: members,
    rawAttendances: localAttendances,
    currentPeriod: period,
    todayIso,
    teamName,
    seasonLabel,
    onExportIndividualPdfOverride,
    onExportIndividualCsvOverride,
    onExportTeamPdfOverride,
  });

  const handleIndividualDialogSubmit = React.useCallback(
    async (values: IndividualAttendanceReportInput) => {
      if (values.format === "CSV") {
        await reports.handleExportIndividualCsv(values.memberId, values.period);
        return;
      }
      await reports.handleExportIndividualPdf(values.memberId, values.period);
    },
    [reports]
  );

  return {
    period,
    setPeriod,
    activeTab,
    setActiveTab,
    isIndividualDialogOpen,
    setIsIndividualDialogOpen,
    analytics,
    allTrainingDates,
    selectedChartMonth: resolvedChartMonth,
    setSelectedChartMonth,
    availableChartMonths,
    monthlyDailySeries,
    justifiedDialog,
    setJustifiedDialogOpen,
    openCreateJustifiedDialog,
    openJustifiedDialogForRecord,
    isSavingJustification,
    justificationError,
    handleUpsertJustifiedAbsence,
    handleRemoveJustifiedAbsence,
    reports,
    handleIndividualDialogSubmit,
  };
}
