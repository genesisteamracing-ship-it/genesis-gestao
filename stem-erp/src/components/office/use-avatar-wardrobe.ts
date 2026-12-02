"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  purchaseWardrobeItemAction,
  resetAvatarConfigAction,
  saveAvatarConfigAction,
  type WardrobeActionResult,
} from "@/actions/wardrobe-actions";
import {
  getLockedItemsInConfig,
  type WardrobeCatalogItem,
} from "@/lib/avatar-wardrobe";
import { getDefaultAvatarCustomization } from "@/lib/office-layout";
import type {
  AvatarCustomizationDTO,
  DeskEvolutionProgressDTO,
  OfficeMemberDTO,
  OfficeSnapshotDTO,
  RareWardrobeItemId,
  WardrobeProgressDTO,
  WorkstationDeskLevel,
} from "@/types/office";

interface UseAvatarWardrobeParams {
  open: boolean;
  member: OfficeMemberDTO | null;
  progress: WardrobeProgressDTO | null;
  deskProgress?: DeskEvolutionProgressDTO | null;
  onSnapshotUpdated: (snapshot: OfficeSnapshotDTO) => void;
  onClose: () => void;
  saveAction?: (input: AvatarCustomizationDTO) => Promise<WardrobeActionResult>;
  purchaseAction?: (input: {
    itemId: RareWardrobeItemId;
  }) => Promise<WardrobeActionResult>;
  resetAction?: () => Promise<WardrobeActionResult>;
}

function buildInitialConfig(
  member: OfficeMemberDTO | null,
  deskProgress?: DeskEvolutionProgressDTO | null
): AvatarCustomizationDTO {
  if (!member) {
    return {
      ...getDefaultAvatarCustomization("default", null),
      deskLevel: null,
    };
  }
  const base = member.avatarConfig
    ? { ...member.avatarConfig }
    : getDefaultAvatarCustomization(member.id, member.deliveryGroup);
  return {
    ...base,
    deskLevel:
      member.avatarConfig?.deskLevel ?? deskProgress?.preferredLevel ?? null,
  };
}

export function useAvatarWardrobe({
  open,
  member,
  progress,
  deskProgress = null,
  onSnapshotUpdated,
  onClose,
  saveAction = saveAvatarConfigAction,
  purchaseAction = purchaseWardrobeItemAction,
  resetAction = resetAvatarConfigAction,
}: UseAvatarWardrobeParams) {
  const initialConfig = React.useMemo(
    () => buildInitialConfig(member, deskProgress),
    [member, deskProgress]
  );
  const [draftOverride, setDraftOverride] =
    React.useState<AvatarCustomizationDTO | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [isResetting, setIsResetting] = React.useState(false);
  const [purchasingItemId, setPurchasingItemId] =
    React.useState<RareWardrobeItemId | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const draft = open ? (draftOverride ?? initialConfig) : initialConfig;

  const closeAndDiscard = React.useCallback(() => {
    setDraftOverride(null);
    setErrorMessage(null);
    onClose();
  }, [onClose]);

  const lockedItems = React.useMemo<WardrobeCatalogItem[]>(() => {
    if (!progress) return [];
    return getLockedItemsInConfig(draft, progress);
  }, [draft, progress]);

  const previewDeskLevel: WorkstationDeskLevel =
    (draft.deskLevel ?? deskProgress?.effectiveLevel ?? 1) as WorkstationDeskLevel;
  const maxUnlockedDeskLevel = deskProgress?.unlockedLevel ?? 1;
  const isSelectedDeskLocked =
    draft.deskLevel != null && draft.deskLevel > maxUnlockedDeskLevel;

  const hasLockedSelection = lockedItems.length > 0 || isSelectedDeskLocked;
  const hasCustomSaved = Boolean(member?.avatarConfig);

  const updateField = React.useCallback(
    <K extends keyof AvatarCustomizationDTO>(
      field: K,
      value: AvatarCustomizationDTO[K]
    ) => {
      setErrorMessage(null);
      setDraftOverride((prev) => ({ ...(prev ?? initialConfig), [field]: value }));
    },
    [initialConfig]
  );

  const handleSave = React.useCallback(async () => {
    if (hasLockedSelection || isSaving) return;
    setIsSaving(true);
    setErrorMessage(null);

    try {
      const result = await saveAction(draft);
      if (!result.success) {
        const message =
          result.error ?? "Não foi possível salvar a personalização do avatar.";
        setErrorMessage(message);
        toast.error(message);
        return;
      }

      if (result.data) {
        onSnapshotUpdated(result.data);
      }
      toast.success(result.message ?? "Visual do avatar salvo com sucesso!");
      closeAndDiscard();
    } catch {
      const message = "Erro inesperado ao salvar a personalização do avatar.";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }, [
    closeAndDiscard,
    draft,
    hasLockedSelection,
    isSaving,
    onSnapshotUpdated,
    saveAction,
  ]);

  const handlePurchase = React.useCallback(
    async (itemId: RareWardrobeItemId) => {
      if (purchasingItemId) return;
      setPurchasingItemId(itemId);
      setErrorMessage(null);

      try {
        const result = await purchaseAction({ itemId });
        if (!result.success) {
          const message =
            result.error ?? "Não foi possível desbloquear este item raro.";
          setErrorMessage(message);
          toast.error(message);
          return;
        }

        if (result.data) {
          onSnapshotUpdated(result.data);
        }
        toast.success(result.message ?? "Item raro desbloqueado com sucesso!");
      } catch {
        const message = "Erro inesperado ao desbloquear o item raro.";
        setErrorMessage(message);
        toast.error(message);
      } finally {
        setPurchasingItemId(null);
      }
    },
    [onSnapshotUpdated, purchaseAction, purchasingItemId]
  );

  const handleReset = React.useCallback(async () => {
    if (isResetting || !hasCustomSaved) return;
    setIsResetting(true);
    setErrorMessage(null);

    try {
      const result = await resetAction();
      if (!result.success) {
        const message =
          result.error ?? "Não foi possível restaurar o visual padrão.";
        setErrorMessage(message);
        toast.error(message);
        return;
      }

      if (result.data) {
        onSnapshotUpdated(result.data);
      }
      toast.success(result.message ?? "Visual padrão restaurado!");
      closeAndDiscard();
    } catch {
      const message = "Erro inesperado ao restaurar o visual padrão.";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsResetting(false);
    }
  }, [closeAndDiscard, hasCustomSaved, isResetting, onSnapshotUpdated, resetAction]);

  return {
    draft,
    lockedItems,
    previewDeskLevel,
    isSelectedDeskLocked,
    hasLockedSelection,
    hasCustomSaved,
    isSaving,
    isResetting,
    purchasingItemId,
    errorMessage,
    updateField,
    handleSave,
    handlePurchase,
    handleReset,
    closeAndDiscard,
  };
}
