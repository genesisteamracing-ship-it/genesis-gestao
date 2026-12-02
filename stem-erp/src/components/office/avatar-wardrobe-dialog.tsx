"use client";

import * as React from "react";
import { RotateCcw, Shirt } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { WardrobeActionResult } from "@/actions/wardrobe-actions";
import { getWorkstationDeskTier } from "@/lib/workstation-desk";
import type {
  AvatarCustomizationDTO,
  DeskEvolutionProgressDTO,
  OfficeMemberDTO,
  OfficeSnapshotDTO,
  RareWardrobeItemId,
  WardrobeProgressDTO,
} from "@/types/office";
import { AvatarWardrobeCatalog } from "./avatar-wardrobe-catalog";
import { PixelWorkstationDesk } from "./office-pixel-props";
import { PixelAvatar } from "./pixel-avatar";
import { useAvatarWardrobe } from "./use-avatar-wardrobe";
import { wardrobeDialogStyles } from "./wardrobe-styles";

interface AvatarWardrobeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: OfficeMemberDTO | null;
  progress: WardrobeProgressDTO | null;
  deskProgress?: DeskEvolutionProgressDTO | null;
  onSnapshotUpdated: (snapshot: OfficeSnapshotDTO) => void;
  saveAction?: (input: AvatarCustomizationDTO) => Promise<WardrobeActionResult>;
  purchaseAction?: (input: {
    itemId: RareWardrobeItemId;
  }) => Promise<WardrobeActionResult>;
  resetAction?: () => Promise<WardrobeActionResult>;
}

export function AvatarWardrobeDialog({
  open,
  onOpenChange,
  member,
  progress,
  deskProgress = null,
  onSnapshotUpdated,
  saveAction,
  purchaseAction,
  resetAction,
}: AvatarWardrobeDialogProps) {
  const styles = wardrobeDialogStyles();
  const handleClose = React.useCallback(
    () => onOpenChange(false),
    [onOpenChange]
  );

  const {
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
  } = useAvatarWardrobe({
    open,
    member,
    progress,
    deskProgress,
    onSnapshotUpdated,
    onClose: handleClose,
    saveAction,
    purchaseAction,
    resetAction,
  });

  if (!member || !progress) {
    return null;
  }

  const previewTier = getWorkstationDeskTier(previewDeskLevel);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          closeAndDiscard();
        } else {
          onOpenChange(true);
        }
      }}
    >
      <DialogContent className={styles.content()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Shirt className="h-5 w-5 text-primary" />
            <span>Vestiário do Personagem</span>
          </DialogTitle>
          <DialogDescription>
            Personalize seu avatar e equipe itens desbloqueados na temporada{" "}
            {progress.seasonYear}.
          </DialogDescription>
        </DialogHeader>

        <div className={styles.layout()}>
          <div className={styles.previewCard()}>
            <div className="flex flex-col items-center gap-2">
              <div className={styles.avatarStage()}>
                <PixelAvatar
                  seed={member.id}
                  deliveryGroup={member.deliveryGroup}
                  status="IDLE"
                  customConfig={draft}
                  isWeeklyHighlight={progress.isWeeklyHighlight}
                  size={120}
                />
              </div>
              <p className="text-sm font-bold text-foreground text-center">
                {member.name}
              </p>
              <p className="text-[11px] font-semibold text-primary">
                Nv. {previewTier.level} · {previewTier.title}
              </p>
              <div className="pt-1 [--pixel-ink:var(--foreground)] dark:[--pixel-ink:var(--background)]">
                <PixelWorkstationDesk
                  level={previewDeskLevel}
                  isActive
                  className="mx-auto"
                />
              </div>
            </div>

            <div className={styles.statsRow()}>
              <div className={styles.statBox()}>
                <span className="text-[10px] font-medium text-muted-foreground">
                  Nível
                </span>
                <span
                  data-wardrobe-level={previewTier.level}
                  className="text-sm font-extrabold text-foreground"
                >
                  Nv. {previewTier.level}
                </span>
              </div>
              <div className={styles.statBox()}>
                <span className="text-[10px] font-medium text-muted-foreground">
                  Saldo
                </span>
                <span className="text-sm font-extrabold text-primary">
                  {progress.availablePoints} pts
                </span>
              </div>
            </div>

            {hasCustomSaved && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={isResetting || isSaving}
                className="w-full gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>
                  {isResetting ? "Restaurando..." : "Restaurar padrão"}
                </span>
              </Button>
            )}
          </div>

          <div className="min-w-0 space-y-3">
            <AvatarWardrobeCatalog
              draft={draft}
              progress={progress}
              deskProgress={deskProgress}
              purchasingItemId={purchasingItemId}
              onUpdateField={updateField}
              onPurchaseItem={handlePurchase}
            />

            {hasLockedSelection && (
              <p
                role="status"
                className="rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs font-medium text-foreground"
              >
                Pré-visualização bloqueada:{" "}
                {[
                  ...lockedItems.map((item) => item.label),
                  ...(isSelectedDeskLocked
                    ? [`Bancada ${previewTier.title} (Nv. ${previewTier.level})`]
                    : []),
                ].join(", ")}
                . Desbloqueie antes de salvar.
              </p>
            )}

            {errorMessage && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {errorMessage}
              </p>
            )}
          </div>
        </div>

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={closeAndDiscard}
            disabled={isSaving || isResetting}
            className="w-full sm:w-auto"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={hasLockedSelection || isSaving || isResetting}
            className="w-full sm:w-auto"
          >
            {isSaving ? "Salvando..." : "Salvar Avatar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
