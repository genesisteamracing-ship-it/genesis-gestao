"use client";

import * as React from "react";
import { toast } from "sonner";
import { saveProjectCharterAction } from "@/actions/project-charter.actions";
import { getStoredLocale } from "@/lib/i18n/locale-types";
import type {
  EvaluationCriterionItem,
  ProjectCharterBundleDTO,
  SaveProjectCharterInput,
} from "@/types/project-charter";

function buildInitialFormState(
  bundle: ProjectCharterBundleDTO
): SaveProjectCharterInput {
  return {
    memberResponsibilities: { ...bundle.charter.memberResponsibilities },
    projectDescription: bundle.charter.projectDescription,
    projectJustification: bundle.charter.projectJustification,
    keyMilestones: bundle.charter.keyMilestones,
    evaluationCriteria: bundle.charter.evaluationCriteria.map((item) => ({
      ...item,
    })),
    assumptions: [...bundle.charter.assumptions],
    constraints: [...bundle.charter.constraints],
    resources: [...bundle.charter.resources],
  };
}

function createEmptyCriterion(): EvaluationCriterionItem {
  const uniqueId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `criterion-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id: uniqueId,
    acceptanceCriteria: "",
    testingAndEvaluation: "",
    deliveryDate: "",
    responsibleDepartment: "",
    reviewApprovalAndAcceptance: "",
  };
}

export interface UseProjectCharterParams {
  initialBundle: ProjectCharterBundleDTO;
  isReadOnly: boolean;
  onExportPdf?: (
    mergedBundle: ProjectCharterBundleDTO
  ) => Promise<void>;
}

export function useProjectCharter({
  initialBundle,
  isReadOnly,
  onExportPdf,
}: UseProjectCharterParams) {
  const [form, setForm] = React.useState<SaveProjectCharterInput>(() =>
    buildInitialFormState(initialBundle)
  );
  const [savedUpdatedAt, setSavedUpdatedAt] = React.useState<string | null>(
    initialBundle.charter.updatedAt
  );
  const [isDirty, setIsDirty] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const updateField = React.useCallback(
    <K extends keyof SaveProjectCharterInput>(
      key: K,
      value: SaveProjectCharterInput[K]
    ) => {
      if (isReadOnly) return;
      setForm((prev) => ({ ...prev, [key]: value }));
      setIsDirty(true);
      setSaveError(null);
    },
    [isReadOnly]
  );

  const updateMemberResponsibility = React.useCallback(
    (memberId: string, value: string) => {
      if (isReadOnly) return;
      setForm((prev) => ({
        ...prev,
        memberResponsibilities: {
          ...prev.memberResponsibilities,
          [memberId]: value,
        },
      }));
      setIsDirty(true);
      setSaveError(null);
    },
    [isReadOnly]
  );

  const addEvaluationCriterion = React.useCallback(() => {
    if (isReadOnly) return;
    setForm((prev) => ({
      ...prev,
      evaluationCriteria: [...prev.evaluationCriteria, createEmptyCriterion()],
    }));
    setIsDirty(true);
    setSaveError(null);
  }, [isReadOnly]);

  const updateEvaluationCriterion = React.useCallback(
    (
      id: string,
      field: keyof Omit<EvaluationCriterionItem, "id">,
      value: string
    ) => {
      if (isReadOnly) return;
      setForm((prev) => ({
        ...prev,
        evaluationCriteria: prev.evaluationCriteria.map((row) =>
          row.id === id ? { ...row, [field]: value } : row
        ),
      }));
      setIsDirty(true);
      setSaveError(null);
    },
    [isReadOnly]
  );

  const removeEvaluationCriterion = React.useCallback(
    (id: string) => {
      if (isReadOnly) return;
      setForm((prev) => ({
        ...prev,
        evaluationCriteria: prev.evaluationCriteria.filter(
          (row) => row.id !== id
        ),
      }));
      setIsDirty(true);
      setSaveError(null);
    },
    [isReadOnly]
  );

  const addBulletItem = React.useCallback(
    (listKey: "assumptions" | "constraints" | "resources") => {
      if (isReadOnly) return;
      setForm((prev) => ({
        ...prev,
        [listKey]: [...prev[listKey], ""],
      }));
      setIsDirty(true);
      setSaveError(null);
    },
    [isReadOnly]
  );

  const updateBulletItem = React.useCallback(
    (
      listKey: "assumptions" | "constraints" | "resources",
      index: number,
      value: string
    ) => {
      if (isReadOnly) return;
      setForm((prev) => ({
        ...prev,
        [listKey]: prev[listKey].map((item, idx) =>
          idx === index ? value : item
        ),
      }));
      setIsDirty(true);
      setSaveError(null);
    },
    [isReadOnly]
  );

  const removeBulletItem = React.useCallback(
    (listKey: "assumptions" | "constraints" | "resources", index: number) => {
      if (isReadOnly) return;
      setForm((prev) => ({
        ...prev,
        [listKey]: prev[listKey].filter((_, idx) => idx !== index),
      }));
      setIsDirty(true);
      setSaveError(null);
    },
    [isReadOnly]
  );

  const handleSave = React.useCallback(async () => {
    if (isReadOnly || isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const result = await saveProjectCharterAction(form);
      if (!result.success) {
        setSaveError(result.error);
        toast.error(result.error);
        return;
      }
      setForm({
        memberResponsibilities: { ...result.data.memberResponsibilities },
        projectDescription: result.data.projectDescription,
        projectJustification: result.data.projectJustification,
        keyMilestones: result.data.keyMilestones,
        evaluationCriteria: result.data.evaluationCriteria.map((item) => ({
          ...item,
        })),
        assumptions: [...result.data.assumptions],
        constraints: [...result.data.constraints],
        resources: [...result.data.resources],
      });
      setSavedUpdatedAt(result.data.updatedAt);
      setIsDirty(false);
      toast.success("Project Charter salvo com sucesso.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Erro inesperado ao salvar o Project Charter.";
      setSaveError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }, [form, isReadOnly, isSaving]);

  const handleExportPdf = React.useCallback(async () => {
    if (isExporting || !onExportPdf) return;
    setIsExporting(true);
    try {
      const mergedBundle: ProjectCharterBundleDTO = {
        ...initialBundle,
        charter: {
          ...initialBundle.charter,
          ...form,
          updatedAt: savedUpdatedAt,
        },
      };
      await onExportPdf(mergedBundle);
      const locale = getStoredLocale();
      toast.success(
        locale === "en-US"
          ? "Project Charter PDF generated successfully."
          : "PDF do Project Charter gerado com sucesso."
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Não foi possível gerar o PDF do Project Charter.";
      toast.error(message);
    } finally {
      setIsExporting(false);
    }
  }, [form, initialBundle, isExporting, onExportPdf, savedUpdatedAt]);

  return {
    form,
    savedUpdatedAt,
    isDirty,
    isSaving,
    isExporting,
    saveError,
    updateField,
    updateMemberResponsibility,
    addEvaluationCriterion,
    updateEvaluationCriterion,
    removeEvaluationCriterion,
    addBulletItem,
    updateBulletItem,
    removeBulletItem,
    handleSave,
    handleExportPdf,
  };
}
