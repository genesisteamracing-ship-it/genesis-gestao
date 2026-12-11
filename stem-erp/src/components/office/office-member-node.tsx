"use client";

import * as React from "react";
import type { Node, NodeProps } from "@xyflow/react";
import { AlertTriangle, Coffee, Hand, Loader2, Pencil, Sparkles } from "lucide-react";
import { getAvatarAnimationDelayMs } from "@/lib/office-layout";
import type { OfficeMovementDirection } from "@/lib/office-movement";
import type { OfficeMemberDTO } from "@/types/office";
import {
  PixelStreakFlame,
  PixelWorkstationChair,
  PixelWorkstationDesk,
} from "./office-pixel-props";
import {
  officeDeskNodeStyles,
  officePokeButtonStyles,
  officeRaciBadgeStyles,
} from "./office-styles";
import { PixelAvatar } from "./pixel-avatar";

export type OfficeMemberNodeData = {
  member: OfficeMemberDTO;
  isSelected: boolean;
  isDimmed: boolean;
  isCelebrating?: boolean;
  isRoaming?: boolean;
  isWalking?: boolean;
  facing?: OfficeMovementDirection;
  isPokedSender?: boolean;
  canPoke?: boolean;
  isPoking?: boolean;
  isPokeCooldown?: boolean;
  onSelect: (memberId: string) => void;
  onPoke?: (member: OfficeMemberDTO) => void;
};

export type OfficeMemberNodeType = Node<OfficeMemberNodeData, "officeMember">;

const SECTOR_ACCENT_VAR: Record<string, string> = {
  ENGINEERING_CAD: "var(--primary)",
  MANUFACTURING_CNC: "var(--warning)",
  PIT_DISPLAY: "var(--purple)",
  MARKETING_SPONSOR: "var(--magenta)",
  PROJECT_MANAGEMENT: "var(--success)",
  SOCIAL_PROJECT: "var(--peach)",
};

export const OfficeMemberNode = React.memo(function OfficeMemberNode({
  data,
}: NodeProps<OfficeMemberNodeType>) {
  const {
    member,
    isSelected,
    isDimmed,
    isCelebrating = false,
    isRoaming = false,
    isWalking = false,
    facing = "down",
    isPokedSender = false,
    canPoke = false,
    isPoking = false,
    isPokeCooldown = false,
    onSelect,
    onPoke,
  } = data;
  const styles = officeDeskNodeStyles({
    status: member.status,
    selected: isSelected,
    dimmed: isDimmed,
    celebrating: isCelebrating,
    roaming: isRoaming,
    poked: isPokedSender && !isCelebrating,
  });

  const isActive = member.status === "WORKING" || member.status === "OVERDUE";
  const isOverdue = member.status === "OVERDUE";
  const showPokeAction = Boolean(canPoke && !member.isCurrentUser && onPoke);
  const animationDelayMs = React.useMemo(
    () => getAvatarAnimationDelayMs(member.id),
    [member.id],
  );

  const firstName = member.name.split(" ")[0] ?? member.name;
  const activeRole = member.activeTask?.role ?? member.tasks[0]?.role ?? null;
  const regularTaskLabel = member.activeTask
    ? member.activeTask.title
    : member.todoTasksCount > 0
      ? `${member.todoTasksCount} na fila`
      : "Disponível";
  const bubbleLabel = isCelebrating
    ? "Concluída! +20 pts"
    : isPokedSender
      ? "Cutucou você!"
      : regularTaskLabel;

  return (
    <div className="group/node relative">
      <button
        type="button"
        onClick={() => onSelect(member.id)}
        className={styles.card()}
        aria-label={`${member.name} — ${bubbleLabel}`}
        aria-pressed={isSelected}
        data-member-id={member.id}
        data-member-roaming={isRoaming ? "true" : "false"}
        data-member-walking={isWalking ? "true" : "false"}
        data-member-facing={facing}
      >
        {/* Balão de fala/alerta estilo quadrinhos acima da cabeça */}
        <div className={styles.speechBubble()} title={bubbleLabel}>
          {isCelebrating ? (
            <Sparkles className="h-3 w-3 shrink-0" />
          ) : isPokedSender ? (
            <Hand className="h-3 w-3 shrink-0" />
          ) : isOverdue ? (
            <AlertTriangle className="h-3 w-3 shrink-0" />
          ) : isActive ? (
            <Pencil className="h-2.5 w-2.5 shrink-0 text-warning" />
          ) : (
            <Coffee className="h-2.5 w-2.5 shrink-0" />
          )}
          <span className="truncate max-w-[122px]">{bubbleLabel}</span>
          {!isCelebrating && !isPokedSender && member.activeTasksCount > 1 && (
            <span className="shrink-0 rounded bg-primary/20 px-1 text-[9px] font-black text-primary">
              +{member.activeTasksCount - 1}
            </span>
          )}
          <span className={styles.speechTail()} aria-hidden="true" />
        </div>

        {/* Estação Pixel-Art direto no piso (Avatar + Bancada 2.5D sem caixa externa) */}
        <div className={styles.stage()}>
          <span className={styles.selectionRing()} aria-hidden="true" />

          {/* Encosto da cadeira ergonômica evoluindo conforme o nível */}
          {!isRoaming && (
            <PixelWorkstationChair
              level={member.deskLevel ?? 1}
              sectorAccent={
                member.deliveryGroup
                  ? (SECTOR_ACCENT_VAR[member.deliveryGroup] ?? "var(--primary)")
                  : "var(--primary)"
              }
              className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 opacity-90"
            />
          )}

          <div
            className={`relative z-10 transition-transform duration-150 group-hover:-translate-y-0.5 ${
              isRoaming ? "mt-2" : "-mt-5"
            }`}
          >
            <PixelAvatar
              seed={member.id}
              deliveryGroup={member.deliveryGroup}
              status={member.status}
              isCelebrating={isCelebrating}
              isWalking={isWalking}
              facing={facing}
              customConfig={member.avatarConfig ?? null}
              isWeeklyHighlight={Boolean(member.isWeeklyHighlight)}
              size={48}
            />
          </div>

          {!isRoaming && (
            <PixelWorkstationDesk
              isActive={isActive}
              isOverdue={isOverdue}
              isCelebrating={isCelebrating}
              level={member.deskLevel ?? 1}
              sectorAccent={
                member.deliveryGroup
                  ? (SECTOR_ACCENT_VAR[member.deliveryGroup] ?? "var(--primary)")
                  : "var(--primary)"
              }
              animationDelayMs={animationDelayMs}
              className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 z-20"
            />
          )}
        </div>

        {/* Plaqueta estilo RPG nos pés com papel RACI + Nome + Streak */}
        <div className={styles.nameTag()}>
          {activeRole ? (
            <span className={officeRaciBadgeStyles({ role: activeRole })}>
              {activeRole}
            </span>
          ) : (
            <span className={styles.statusDot()} />
          )}
          <span className="truncate">{firstName}</span>
          <PixelStreakFlame streakDays={member.streakDays ?? 0} />
          {member.isCurrentUser && (
            <span className="text-[8px] font-black uppercase text-primary">
              VOCÊ
            </span>
          )}
        </div>
      </button>

      {showPokeAction && onPoke && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onPoke(member);
          }}
          disabled={isPoking || isPokeCooldown}
          aria-label={`Cutucar ${member.name}`}
          title={
            isPokeCooldown
              ? `Aguarde antes de cutucar ${firstName} novamente`
              : `Cutucar ${firstName}`
          }
          className={officePokeButtonStyles({
            size: "node",
            visible: isSelected || isPoking ? "always" : "hover",
            cooldown: isPokeCooldown,
            className: "absolute right-1 top-5 z-30",
          })}
        >
          {isPoking ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Hand className="h-3 w-3" />
          )}
        </button>
      )}
    </div>
  );
});
