"use client";

import * as React from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Hand,
  List,
  Loader2,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react";
import type {
  OfficeAcknowledgePokesActionResult,
  OfficePendingPokesActionResult,
  OfficePokeActionResult,
} from "@/actions/office-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DELIVERY_GROUP_SHORT_LABELS } from "@/lib/constants";
import type { OfficeMemberDTO, OfficeSnapshotDTO } from "@/types/office";
import { AvatarWardrobeDialog } from "./avatar-wardrobe-dialog";
import { OfficeCanvas } from "./office-canvas";
import { OfficeHudPanel } from "./office-hud-panel";
import { PixelStreakFlame } from "./office-pixel-props";
import { OfficePokeBanner } from "./office-poke-banner";
import {
  officePokeButtonStyles,
  officeStatusBadgeStyles,
} from "./office-styles";
import { PixelAvatar } from "./pixel-avatar";
import { useOffice } from "./use-office";
import { useOfficeKeyboardMovement } from "./use-office-keyboard-movement";
import { useOfficePoke } from "./use-office-poke";

const STATUS_LABELS = {
  WORKING: "Em execução",
  OVERDUE: "Em atraso",
  IDLE: "Disponível",
} as const;

export interface OfficeViewProps {
  initialSnapshot: OfficeSnapshotDTO | null;
  initialError?: string | null;
  isLoadingInitial?: boolean;
  onRefresh?: () => Promise<{
    success: boolean;
    data?: OfficeSnapshotDTO;
    error?: string;
  }>;
  onMarkAttendance?: () => Promise<{
    success: boolean;
    data?: OfficeSnapshotDTO;
    message?: string;
    alreadyMarked?: boolean;
    error?: string;
  }>;
  onSendPoke?: (recipientId: string) => Promise<OfficePokeActionResult>;
  onFetchPendingPokes?: () => Promise<OfficePendingPokesActionResult>;
  onAcknowledgePokes?: (
    pokeIds: string[]
  ) => Promise<OfficeAcknowledgePokesActionResult>;
  pollIntervalMs?: number;
  pokePollIntervalMs?: number;
  celebrationDurationMs?: number;
}

export function OfficeView({
  initialSnapshot,
  initialError = null,
  isLoadingInitial = false,
  onRefresh,
  onMarkAttendance,
  onSendPoke,
  onFetchPendingPokes,
  onAcknowledgePokes,
  pollIntervalMs = 30000,
  pokePollIntervalMs,
  celebrationDurationMs,
}: OfficeViewProps) {
  const office = useOffice({
    initialSnapshot,
    initialError,
    isLoadingInitial,
    onRefresh,
    onMarkAttendance,
    pollIntervalMs,
    celebrationDurationMs,
  });

  const canPokeMembers = office.snapshot?.canPokeMembers !== false;

  const poke = useOfficePoke({
    currentUserId: office.snapshot?.currentUserId ?? null,
    canPokeMembers,
    initialPendingPokes: office.snapshot?.pendingPokes,
    onSendPoke,
    onFetchPendingPokes,
    onAcknowledgePokes,
    pollIntervalMs: pokePollIntervalMs ?? (pollIntervalMs === 0 ? 0 : undefined),
  });

  const { sendPoke } = poke;
  const handlePokeMember = React.useCallback(
    (member: OfficeMemberDTO) => {
      void sendPoke({ id: member.id, name: member.name });
    },
    [sendPoke]
  );

  const { selectMember } = office;
  const handleSelectMemberFromCanvas = React.useCallback(
    (memberId: string) => {
      selectMember(memberId, false);
    },
    [selectMember]
  );

  const [isWardrobeOpen, setIsWardrobeOpen] = React.useState(false);

  const currentUserMember = React.useMemo(
    () =>
      office.snapshot?.members.find((member) => member.isCurrentUser) ?? null,
    [office.snapshot]
  );

  const currentUserInitialPosition = React.useMemo(() => {
    const placement = office.floorplan.placements.find(
      (item) => item.member.isCurrentUser
    );
    return placement ? { x: placement.x, y: placement.y } : null;
  }, [office.floorplan.placements]);

  const movementStorageKey = office.snapshot
    ? `office-pos:${office.snapshot.teamId}:${office.snapshot.currentUserId}`
    : null;

  const keyboardMovement = useOfficeKeyboardMovement({
    enabled:
      office.viewMode === "canvas" &&
      !isWardrobeOpen &&
      !office.isLoading &&
      Boolean(currentUserInitialPosition),
    initialPosition: currentUserInitialPosition,
    floorplan: office.floorplan,
    storageKey: movementStorageKey,
  });

  const currentUserMovement = React.useMemo(
    () => ({
      position: keyboardMovement.position,
      direction: keyboardMovement.direction,
      isMoving: keyboardMovement.isMoving,
      isRoaming: keyboardMovement.isRoaming,
      currentLocation: keyboardMovement.currentLocation,
      onResetPosition: keyboardMovement.resetPosition,
    }),
    [
      keyboardMovement.currentLocation,
      keyboardMovement.direction,
      keyboardMovement.isMoving,
      keyboardMovement.isRoaming,
      keyboardMovement.position,
      keyboardMovement.resetPosition,
    ]
  );

  const canEditWardrobe = Boolean(
    office.snapshot?.canEditWardrobe &&
      office.snapshot?.currentUserWardrobe &&
      currentUserMember
  );

  const handleOpenWardrobe = React.useCallback(() => {
    if (!canEditWardrobe) return;
    setIsWardrobeOpen(true);
  }, [canEditWardrobe]);

  if (office.isLoading) {
    return (
      <section aria-label="Carregando escritório virtual" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-9 w-56 rounded-xl" />
          <Skeleton className="h-9 w-28 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-[580px] w-full rounded-2xl" />
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <Skeleton className="h-18 rounded-xl" />
              <Skeleton className="h-18 rounded-xl" />
              <Skeleton className="h-18 rounded-xl" />
              <Skeleton className="h-18 rounded-xl" />
            </div>
            <Skeleton className="h-56 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        </div>
      </section>
    );
  }

  if (office.error && !office.snapshot) {
    return (
      <Card className="rounded-2xl border border-destructive/30 bg-card shadow-xs">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="space-y-1 max-w-md">
            <h2 className="text-base font-bold text-foreground">
              Não foi possível carregar o escritório virtual
            </h2>
            <p className="text-xs text-muted-foreground">{office.error}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void office.refresh()}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Tentar novamente
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!office.snapshot || office.allMembers.length === 0) {
    return (
      <Card className="rounded-2xl border border-border bg-card shadow-xs">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Users className="h-6 w-6" />
          </div>
          <div className="space-y-1 max-w-md">
            <h2 className="text-base font-bold text-foreground">
              Nenhum integrante ativo na equipe
            </h2>
            <p className="text-xs text-muted-foreground">
              Cadastre integrantes ativos para visualizar suas estações e tarefas em tempo real.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const activeCount =
    office.snapshot.summary.workingCount + office.snapshot.summary.overdueCount;

  return (
    <section className="space-y-4">
      {/* Barra superior: Alternador de Visualização (Canvas / Lista) + Atualização */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Modo de visualização do escritório"
          className="inline-flex items-center rounded-xl border border-border bg-card p-1 shadow-2xs w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={office.viewMode === "canvas"}
            onClick={() => office.setViewMode("canvas")}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              office.viewMode === "canvas"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Escritório (Canvas)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={office.viewMode === "list"}
            onClick={() => office.setViewMode("list")}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              office.viewMode === "list"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Lista</span>
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center w-full sm:w-auto">
          {office.snapshot.canMarkAttendance !== false && (
            <Button
              type="button"
              variant={
                office.snapshot.hasMarkedAttendanceToday ? "outline" : "default"
              }
              size="sm"
              onClick={() => void office.markAttendance()}
              disabled={
                office.isMarkingAttendance ||
                Boolean(office.snapshot.hasMarkedAttendanceToday)
              }
              className="h-9 gap-1.5 text-xs font-semibold w-full sm:w-auto cursor-pointer"
            >
              {office.isMarkingAttendance ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : office.snapshot.hasMarkedAttendanceToday ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              ) : (
                <UserCheck className="h-3.5 w-3.5" />
              )}
              <span>
                {office.isMarkingAttendance
                  ? "Marcando..."
                  : office.snapshot.hasMarkedAttendanceToday
                    ? "Presença marcada hoje"
                    : "Marcar Presença"}
              </span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void office.refresh()}
            disabled={office.isRefreshing}
            className="h-9 gap-1.5 text-xs font-semibold w-full sm:w-auto cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${office.isRefreshing ? "animate-spin" : ""}`}
            />
            <span>Atualizar agora</span>
          </Button>
        </div>
      </div>

      {/* Notificações de cutucadas recebidas */}
      <OfficePokeBanner
        pokes={poke.incomingPokes}
        onDismiss={poke.dismissIncomingPoke}
        onFocusSender={(senderId) => office.selectMember(senderId, true)}
      />

      {/* Layout Principal: Escritório + HUD Lateral */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px] items-start">
        <div className="min-w-0">
          {office.viewMode === "canvas" ? (
            <OfficeCanvas
              floorplan={office.floorplan}
              filteredMemberIds={office.filteredMemberIds}
              celebratingMemberIds={office.celebratingMemberIds}
              pokedSenderIds={poke.highlightedSenderIds}
              pokingMemberIds={poke.pokingMemberIds}
              isMemberPokeCooldown={poke.isMemberOnCooldown}
              canPokeMembers={canPokeMembers}
              onPokeMember={handlePokeMember}
              hasActiveFilters={office.hasActiveFilters}
              selectedMemberId={office.selectedMemberId}
              focusRequestId={office.focusRequestId}
              teamName={office.snapshot.teamName}
              activeCount={activeCount}
              totalMembers={office.snapshot.summary.totalMembers}
              canEditWardrobe={canEditWardrobe}
              onOpenWardrobe={canEditWardrobe ? handleOpenWardrobe : undefined}
              onSelectMember={handleSelectMemberFromCanvas}
              currentUserMovement={currentUserMovement}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {office.filteredMembers.map((member) => {
                const isSelected = office.selectedMemberId === member.id;
                const isCelebrating = office.celebratingMemberIds.has(member.id);
                const isPoking = poke.isMemberPoking(member.id);
                const isOnCooldown = poke.isMemberOnCooldown(member.id);
                return (
                  <div
                    key={member.id}
                    className={`relative flex items-start gap-3 rounded-2xl border bg-card p-4 shadow-xs transition-all ${
                      isSelected
                        ? "border-primary ring-2 ring-primary/30"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => office.selectMember(member.id, false)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left cursor-pointer focus-visible:outline-none"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/50">
                        <PixelAvatar
                          seed={member.id}
                          deliveryGroup={member.deliveryGroup}
                          status={member.status}
                          isCelebrating={isCelebrating}
                          customConfig={member.avatarConfig ?? null}
                          isWeeklyHighlight={Boolean(member.isWeeklyHighlight)}
                          size={40}
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="text-sm font-bold text-foreground truncate">
                              {member.name}
                            </p>
                            <PixelStreakFlame streakDays={member.streakDays ?? 0} />
                          </div>
                          <span
                            className={officeStatusBadgeStyles({
                              status: member.status,
                            })}
                          >
                            {isCelebrating
                              ? "Concluída! +20 pts"
                              : STATUS_LABELS[member.status]}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {member.deliveryGroup
                            ? DELIVERY_GROUP_SHORT_LABELS[member.deliveryGroup]
                            : "Geral"}
                          {member.jobTitle ? ` · ${member.jobTitle}` : ""}
                        </p>
                        <p className="pt-1 text-xs font-semibold text-foreground truncate">
                          {member.activeTask
                            ? member.activeTask.title
                            : "Nenhuma tarefa em execução"}
                        </p>
                      </div>
                    </button>

                    {canPokeMembers && !member.isCurrentUser && (
                      <button
                        type="button"
                        onClick={() => handlePokeMember(member)}
                        disabled={isPoking || isOnCooldown}
                        aria-label={`Cutucar ${member.name}`}
                        title={`Cutucar ${member.name}`}
                        className={officePokeButtonStyles({
                          size: "list",
                          visible: "always",
                          cooldown: isOnCooldown,
                          className: "shrink-0 self-center",
                        })}
                      >
                        {isPoking ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Hand className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <OfficeHudPanel
          summary={office.snapshot.summary}
          members={office.filteredMembers}
          selectedMember={office.selectedMember}
          canAccessTasks={office.snapshot.canAccessTasks}
          canEditWardrobe={canEditWardrobe}
          onOpenWardrobe={canEditWardrobe ? handleOpenWardrobe : undefined}
          canPokeMembers={canPokeMembers}
          isMemberPoking={poke.isMemberPoking}
          getMemberPokeCooldownSeconds={poke.getCooldownSeconds}
          onPokeMember={handlePokeMember}
          search={office.search}
          onSearchChange={office.setSearch}
          sectorFilter={office.sectorFilter}
          onSectorFilterChange={office.setSectorFilter}
          statusFilter={office.statusFilter}
          onStatusFilterChange={office.setStatusFilter}
          hasActiveFilters={office.hasActiveFilters}
          onClearFilters={office.clearFilters}
          onSelectMember={office.selectMember}
        />
      </div>

      <AvatarWardrobeDialog
        open={isWardrobeOpen}
        onOpenChange={setIsWardrobeOpen}
        member={currentUserMember}
        progress={office.snapshot.currentUserWardrobe ?? null}
        deskProgress={office.snapshot.currentUserDeskProgress ?? null}
        onSnapshotUpdated={office.applySnapshot}
      />
    </section>
  );
}
