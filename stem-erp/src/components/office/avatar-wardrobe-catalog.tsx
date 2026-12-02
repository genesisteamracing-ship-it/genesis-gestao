"use client";

import * as React from "react";
import { Check, Crown, Lock, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getCatalogItemKey,
  HAIR_STYLE_OPTIONS,
  HAIR_TONE_OPTIONS,
  OUTFIT_TONE_OPTIONS,
  SKIN_TONE_OPTIONS,
  WARDROBE_CATALOG,
  type WardrobeCatalogItem,
} from "@/lib/avatar-wardrobe";
import { WORKSTATION_DESK_TIERS } from "@/lib/workstation-desk";
import type {
  AvatarCustomizationDTO,
  DeskEvolutionProgressDTO,
  PixelEyewearId,
  PixelHeadgearId,
  PixelUniformId,
  PixelWeeklyHighlightId,
  RareWardrobeItemId,
  WardrobeProgressDTO,
  WorkstationDeskLevel,
} from "@/types/office";
import {
  wardrobeDialogStyles,
  wardrobeOptionCardStyles,
  wardrobeSwatchStyles,
} from "./wardrobe-styles";

interface AvatarWardrobeCatalogProps {
  draft: AvatarCustomizationDTO;
  progress: WardrobeProgressDTO;
  deskProgress?: DeskEvolutionProgressDTO | null;
  purchasingItemId: RareWardrobeItemId | null;
  onUpdateField: <K extends keyof AvatarCustomizationDTO>(
    field: K,
    value: AvatarCustomizationDTO[K]
  ) => void;
  onPurchaseItem: (itemId: RareWardrobeItemId) => void;
}

function UnlockableItemCard({
  item,
  value,
  isSelected,
  isUnlocked,
  availablePoints,
  isPurchasing,
  onSelect,
  onPurchase,
}: {
  item: WardrobeCatalogItem;
  value: string;
  isSelected: boolean;
  isUnlocked: boolean;
  availablePoints: number;
  isPurchasing: boolean;
  onSelect: () => void;
  onPurchase?: () => void;
}) {
  const styles = wardrobeOptionCardStyles({
    selected: isSelected,
    locked: !isUnlocked,
  });
  const canAfford =
    item.unlockMode === "PURCHASE" &&
    typeof item.costPoints === "number" &&
    availablePoints >= item.costPoints;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-pressed={isSelected}
      data-wardrobe-item={item.id}
      data-locked={!isUnlocked}
      className={styles.card()}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={styles.title()}>{item.label}</span>
        {isUnlocked ? (
          isSelected ? (
            <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
          ) : null
        ) : (
          <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        )}
      </div>

      <span className={styles.meta()}>
        {isUnlocked ? "Desbloqueado" : item.requirementLabel}
      </span>

      {!isUnlocked && item.unlockMode === "PURCHASE" && onPurchase && (
        <Button
          type="button"
          size="sm"
          variant={canAfford ? "default" : "outline"}
          disabled={!canAfford || isPurchasing}
          onClick={(e) => {
            e.stopPropagation();
            onPurchase();
          }}
          className="mt-1 h-7 w-full text-[11px] font-semibold"
          aria-label={`Desbloquear ${item.label} por ${item.costPoints} pontos`}
          data-purchase-item={value}
        >
          {isPurchasing
            ? "Desbloqueando..."
            : `Desbloquear (${item.costPoints} pts)`}
        </Button>
      )}
    </div>
  );
}

export function AvatarWardrobeCatalog({
  draft,
  progress,
  deskProgress = null,
  purchasingItemId,
  onUpdateField,
  onPurchaseItem,
}: AvatarWardrobeCatalogProps) {
  const dialogStyles = wardrobeDialogStyles();
  const unlockedSet = React.useMemo(
    () => new Set(progress.unlockedItemIds),
    [progress.unlockedItemIds]
  );

  const eyewearItems = React.useMemo(
    () => WARDROBE_CATALOG.filter((item) => item.category === "eyewear"),
    []
  );
  const headgearItems = React.useMemo(
    () => WARDROBE_CATALOG.filter((item) => item.category === "headgear"),
    []
  );
  const uniformItems = React.useMemo(
    () => WARDROBE_CATALOG.filter((item) => item.category === "uniform"),
    []
  );
  const highlightItems = React.useMemo(
    () => WARDROBE_CATALOG.filter((item) => item.category === "weeklyHighlight"),
    []
  );

  return (
    <Tabs defaultValue="appearance" className="w-full min-w-0">
      <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-5">
        <TabsTrigger value="appearance" className="text-xs">
          Aparência
        </TabsTrigger>
        <TabsTrigger value="hair" className="text-xs">
          Cabelo
        </TabsTrigger>
        <TabsTrigger value="accessories" className="text-xs">
          Acessório
        </TabsTrigger>
        <TabsTrigger value="uniform" className="text-xs">
          Uniforme
        </TabsTrigger>
        <TabsTrigger value="desk" className="text-xs">
          Bancada
        </TabsTrigger>
      </TabsList>

      <TabsContent value="appearance" className="mt-4 space-y-5">
        <div className="space-y-2">
          <p className={dialogStyles.sectionTitle()}>Tom de Pele</p>
          <div className="flex flex-wrap gap-2">
            {SKIN_TONE_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-label={`Tom de pele ${option.label}`}
                aria-pressed={draft.skinTone === option.id}
                onClick={() => onUpdateField("skinTone", option.id)}
                className={wardrobeSwatchStyles({
                  selected: draft.skinTone === option.id,
                })}
                style={{ backgroundColor: option.cssVar }}
              >
                {draft.skinTone === option.id && (
                  <Check className="h-4 w-4 text-foreground drop-shadow-xs" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-warning" />
            <p className={dialogStyles.sectionTitle()}>Destaque da Semana</p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {highlightItems.map((item) => {
              const value = item.id.split(":")[1] as PixelWeeklyHighlightId;
              const isUnlocked = unlockedSet.has(
                getCatalogItemKey("weeklyHighlight", value)
              );
              const isSelected = draft.weeklyHighlight === value;
              const cardStyles = wardrobeOptionCardStyles({
                selected: isSelected,
                locked: !isUnlocked,
              });
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!isUnlocked}
                  aria-pressed={isSelected}
                  data-wardrobe-item={item.id}
                  onClick={() => onUpdateField("weeklyHighlight", value)}
                  className={cardStyles.card()}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={cardStyles.title()}>{item.label}</span>
                    {value === "crown" ? (
                      <Crown className="h-3.5 w-3.5 text-warning" />
                    ) : value === "star" ? (
                      <Star className="h-3.5 w-3.5 text-warning" />
                    ) : null}
                  </div>
                  <span className={cardStyles.meta()}>
                    {isUnlocked ? "Disponível" : "Bloqueado"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </TabsContent>

      <TabsContent value="hair" className="mt-4 space-y-5">
        <div className="space-y-2">
          <p className={dialogStyles.sectionTitle()}>Cor do Cabelo</p>
          <div className="flex flex-wrap gap-2">
            {HAIR_TONE_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-label={`Cor de cabelo ${option.label}`}
                aria-pressed={draft.hairTone === option.id}
                onClick={() => onUpdateField("hairTone", option.id)}
                className={wardrobeSwatchStyles({
                  selected: draft.hairTone === option.id,
                })}
                style={{ backgroundColor: option.cssVar }}
              >
                {draft.hairTone === option.id && (
                  <Check className="h-4 w-4 text-primary-foreground drop-shadow-xs" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className={dialogStyles.sectionTitle()}>Cabelos</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {HAIR_STYLE_OPTIONS.map((option) => {
              const isSelected = draft.hairStyle === option.id;
              const cardStyles = wardrobeOptionCardStyles({
                selected: isSelected,
                locked: false,
              });
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onUpdateField("hairStyle", option.id)}
                  className={cardStyles.card()}
                >
                  <span className={cardStyles.title()}>{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </TabsContent>

      <TabsContent value="accessories" className="mt-4 space-y-5">
        <div className="space-y-2">
          <p className={dialogStyles.sectionTitle()}>Óculos</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {eyewearItems.map((item) => {
              const value = item.id.split(":")[1] as PixelEyewearId;
              const isPurchase = item.unlockMode === "PURCHASE";
              return (
                <UnlockableItemCard
                  key={item.id}
                  item={item}
                  value={value}
                  isSelected={draft.eyewear === value}
                  isUnlocked={unlockedSet.has(getCatalogItemKey("eyewear", value))}
                  availablePoints={progress.availablePoints}
                  isPurchasing={purchasingItemId === value}
                  onSelect={() => onUpdateField("eyewear", value)}
                  onPurchase={
                    isPurchase
                      ? () => onPurchaseItem(value as RareWardrobeItemId)
                      : undefined
                  }
                />
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className={dialogStyles.sectionTitle()}>Cabeça</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {headgearItems.map((item) => {
              const value = item.id.split(":")[1] as PixelHeadgearId;
              const isPurchase = item.unlockMode === "PURCHASE";
              return (
                <UnlockableItemCard
                  key={item.id}
                  item={item}
                  value={value}
                  isSelected={draft.headgear === value}
                  isUnlocked={unlockedSet.has(
                    getCatalogItemKey("headgear", value)
                  )}
                  availablePoints={progress.availablePoints}
                  isPurchasing={purchasingItemId === value}
                  onSelect={() => onUpdateField("headgear", value)}
                  onPurchase={
                    isPurchase
                      ? () => onPurchaseItem(value as RareWardrobeItemId)
                      : undefined
                  }
                />
              );
            })}
          </div>
        </div>
      </TabsContent>

      <TabsContent value="uniform" className="mt-4 space-y-5">
        <div className="space-y-2">
          <p className={dialogStyles.sectionTitle()}>Cor do Uniforme</p>
          <div className="flex flex-wrap gap-2">
            {OUTFIT_TONE_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-label={`Cor do uniforme ${option.label}`}
                aria-pressed={draft.outfitTone === option.id}
                onClick={() => onUpdateField("outfitTone", option.id)}
                className={wardrobeSwatchStyles({
                  selected: draft.outfitTone === option.id,
                })}
                style={{ backgroundColor: option.cssVar }}
              >
                {draft.outfitTone === option.id && (
                  <Check className="h-4 w-4 text-primary-foreground drop-shadow-xs" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className={dialogStyles.sectionTitle()}>Modelo de Uniforme</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {uniformItems.map((item) => {
              const value = item.id.split(":")[1] as PixelUniformId;
              const isPurchase = item.unlockMode === "PURCHASE";
              return (
                <UnlockableItemCard
                  key={item.id}
                  item={item}
                  value={value}
                  isSelected={draft.uniform === value}
                  isUnlocked={unlockedSet.has(getCatalogItemKey("uniform", value))}
                  availablePoints={progress.availablePoints}
                  isPurchasing={purchasingItemId === value}
                  onSelect={() => onUpdateField("uniform", value)}
                  onPurchase={
                    isPurchase
                      ? () => onPurchaseItem(value as RareWardrobeItemId)
                      : undefined
                  }
                />
              );
            })}
          </div>
        </div>
      </TabsContent>

      <TabsContent value="desk" className="mt-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className={dialogStyles.sectionTitle()}>
            Evolução da Bancada (7 Níveis)
          </p>
          <span className="text-[11px] font-semibold text-muted-foreground">
            {deskProgress?.isSuperAdminOverride
              ? "Modo SuperAdmin · 7/7 liberadas"
              : `${deskProgress?.completedMilestonesCount ?? 0} / 6 marcos do setor`}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {WORKSTATION_DESK_TIERS.map((tier) => {
            const maxUnlocked = deskProgress?.unlockedLevel ?? 1;
            const isUnlocked =
              Boolean(deskProgress?.isSuperAdminOverride) ||
              tier.level <= maxUnlocked;
            const selectedLevel =
              draft.deskLevel ?? deskProgress?.effectiveLevel ?? 1;
            const isSelected = selectedLevel === tier.level;
            const cardStyles = wardrobeOptionCardStyles({
              selected: isSelected,
              locked: !isUnlocked,
            });

            return (
              <button
                key={tier.level}
                type="button"
                aria-pressed={isSelected}
                data-desk-option={tier.level}
                data-locked={!isUnlocked}
                onClick={() =>
                  onUpdateField("deskLevel", tier.level as WorkstationDeskLevel)
                }
                className={cardStyles.card()}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={cardStyles.title()}>
                    Nv. {tier.level} · {tier.title}
                  </span>
                  {isUnlocked ? (
                    isSelected ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                    ) : null
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                </div>
                <span className={cardStyles.meta()}>
                  {isUnlocked
                    ? tier.summary
                    : tier.requiredMilestones === 1
                      ? "1 marco do setor no Gantt"
                      : `${tier.requiredMilestones} marcos do setor no Gantt`}
                </span>
              </button>
            );
          })}
        </div>
      </TabsContent>
    </Tabs>
  );
}
