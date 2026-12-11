"use client";

import * as React from "react";
import {
  Background,
  BackgroundVariant,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import {
  Building2,
  MapPin,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { OfficeFloorplanLayout } from "@/lib/office-layout";
import type {
  OfficeLocationInfo,
  OfficeMovementDirection,
  OfficePosition,
} from "@/lib/office-movement";
import type { OfficeMemberDTO } from "@/types/office";
import {
  OfficeMemberNode,
  type OfficeMemberNodeData,
} from "./office-member-node";
import { OfficeRoomNode, type OfficeRoomNodeData } from "./office-room-node";
import { OfficeWorldNode, type OfficeWorldNodeData } from "./office-world-node";

const nodeTypes = {
  officeWorld: OfficeWorldNode,
  officeRoom: OfficeRoomNode,
  officeMember: OfficeMemberNode,
};

const EMPTY_EDGES: Edge[] = [];
const FIT_VIEW_OPTIONS = { padding: 0.04 };
const PRO_OPTIONS = { hideAttribution: true };

type AnyOfficeNode = Node<
  OfficeWorldNodeData | OfficeRoomNodeData | OfficeMemberNodeData
>;

export interface OfficeCurrentUserMovement {
  position: OfficePosition | null;
  direction: OfficeMovementDirection;
  isMoving: boolean;
  isRoaming: boolean;
  currentLocation: OfficeLocationInfo | null;
  onResetPosition: () => void;
}

interface OfficeCanvasProps {
  floorplan: OfficeFloorplanLayout;
  filteredMemberIds: Set<string>;
  celebratingMemberIds?: Set<string>;
  pokedSenderIds?: Set<string>;
  pokingMemberIds?: Set<string>;
  isMemberPokeCooldown?: (memberId: string) => boolean;
  canPokeMembers?: boolean;
  onPokeMember?: (member: OfficeMemberDTO) => void;
  hasActiveFilters: boolean;
  selectedMemberId: string | null;
  focusRequestId: number;
  teamName: string;
  activeCount: number;
  totalMembers: number;
  canEditWardrobe?: boolean;
  onOpenWardrobe?: () => void;
  onSelectMember: (memberId: string) => void;
  currentUserMovement?: OfficeCurrentUserMovement;
}

function OfficeCanvasInner({
  floorplan,
  filteredMemberIds,
  celebratingMemberIds,
  pokedSenderIds,
  pokingMemberIds,
  isMemberPokeCooldown,
  canPokeMembers = false,
  onPokeMember,
  hasActiveFilters,
  selectedMemberId,
  focusRequestId,
  teamName,
  activeCount,
  totalMembers,
  canEditWardrobe = false,
  onOpenWardrobe,
  onSelectMember,
  currentUserMovement,
}: OfficeCanvasProps) {
  const { zoomIn, zoomOut, fitView, setCenter } = useReactFlow();

  const staticEnvironmentNodes = React.useMemo<AnyOfficeNode[]>(() => {
    const worldNode: Node<OfficeWorldNodeData> = {
      id: "office-world-backdrop",
      type: "officeWorld",
      position: { x: 0, y: 0 },
      data: { floorplan },
      draggable: false,
      selectable: false,
      focusable: false,
      zIndex: -1,
    };

    const roomNodes: Array<Node<OfficeRoomNodeData>> = floorplan.zones.map(
      (zone) => {
        const isWardrobe = zone.kind === "wardrobe";
        return {
          id: `zone-${zone.id}`,
          type: "officeRoom",
          position: { x: zone.x, y: zone.y },
          data: {
            zone,
            canEditWardrobe: isWardrobe ? canEditWardrobe : undefined,
            onOpenWardrobe: isWardrobe ? onOpenWardrobe : undefined,
          },
          draggable: false,
          selectable: isWardrobe,
          focusable: isWardrobe,
          zIndex: isWardrobe ? 5 : 1,
        };
      }
    );

    return [worldNode, ...roomNodes];
  }, [floorplan, canEditWardrobe, onOpenWardrobe]);

  const colleagueNodes = React.useMemo<Array<Node<OfficeMemberNodeData>>>(() => {
    return floorplan.placements
      .filter((placement) => !placement.member.isCurrentUser)
      .map((placement) => {
        const isSelected = placement.member.id === selectedMemberId;
        return {
          id: `member-${placement.member.id}`,
          type: "officeMember",
          position: { x: placement.x, y: placement.y },
          data: {
            member: placement.member,
            isSelected,
            isDimmed:
              hasActiveFilters && !filteredMemberIds.has(placement.member.id),
            isCelebrating: celebratingMemberIds?.has(placement.member.id) ?? false,
            isRoaming: false,
            isWalking: false,
            facing: "down",
            isPokedSender: pokedSenderIds?.has(placement.member.id) ?? false,
            canPoke: canPokeMembers,
            isPoking: pokingMemberIds?.has(placement.member.id) ?? false,
            isPokeCooldown:
              isMemberPokeCooldown?.(placement.member.id) ?? false,
            onSelect: onSelectMember,
            onPoke: onPokeMember,
          },
          draggable: false,
          selectable: true,
          zIndex: isSelected ? 25 : 12,
        };
      });
  }, [
    floorplan.placements,
    selectedMemberId,
    hasActiveFilters,
    filteredMemberIds,
    celebratingMemberIds,
    pokedSenderIds,
    pokingMemberIds,
    isMemberPokeCooldown,
    canPokeMembers,
    onPokeMember,
    onSelectMember,
  ]);

  const movementPosition = currentUserMovement?.position ?? null;
  const movementIsRoaming = Boolean(currentUserMovement?.isRoaming);
  const movementIsMoving = Boolean(currentUserMovement?.isMoving);
  const movementDirection: OfficeMovementDirection =
    currentUserMovement?.direction ?? "down";

  const currentUserNode = React.useMemo<Node<OfficeMemberNodeData> | null>(() => {
    const placement = floorplan.placements.find(
      (item) => item.member.isCurrentUser
    );
    if (!placement) return null;

    const isSelected = placement.member.id === selectedMemberId;
    const hasMovementPosition = Boolean(movementPosition);
    const nodePosition = movementPosition ?? { x: placement.x, y: placement.y };
    const isRoaming = hasMovementPosition ? movementIsRoaming : false;
    const isWalking = hasMovementPosition ? movementIsMoving : false;
    const facing: OfficeMovementDirection = hasMovementPosition
      ? movementDirection
      : "down";

    return {
      id: `member-${placement.member.id}`,
      type: "officeMember",
      position: nodePosition,
      data: {
        member: placement.member,
        isSelected,
        isDimmed:
          hasActiveFilters && !filteredMemberIds.has(placement.member.id),
        isCelebrating: celebratingMemberIds?.has(placement.member.id) ?? false,
        isRoaming,
        isWalking,
        facing,
        isPokedSender: pokedSenderIds?.has(placement.member.id) ?? false,
        canPoke: false,
        isPoking: false,
        isPokeCooldown: false,
        onSelect: onSelectMember,
        onPoke: onPokeMember,
      },
      draggable: false,
      selectable: true,
      zIndex: isRoaming ? 30 : isSelected ? 25 : 12,
    };
  }, [
    floorplan.placements,
    selectedMemberId,
    hasActiveFilters,
    filteredMemberIds,
    celebratingMemberIds,
    pokedSenderIds,
    onSelectMember,
    onPokeMember,
    movementPosition,
    movementIsRoaming,
    movementIsMoving,
    movementDirection,
  ]);

  const nodes = React.useMemo<AnyOfficeNode[]>(
    () =>
      currentUserNode
        ? [...staticEnvironmentNodes, ...colleagueNodes, currentUserNode]
        : [...staticEnvironmentNodes, ...colleagueNodes],
    [staticEnvironmentNodes, colleagueNodes, currentUserNode]
  );

  const currentUserPositionRef = React.useRef<OfficePosition | null>(
    currentUserMovement?.position ?? null
  );

  React.useEffect(() => {
    currentUserPositionRef.current = currentUserMovement?.position ?? null;
  }, [currentUserMovement?.position]);

  React.useEffect(() => {
    if (!selectedMemberId || focusRequestId === 0) return;
    const placement = floorplan.placements.find(
      (item) => item.member.id === selectedMemberId
    );
    if (!placement) return;

    const currentPosition = currentUserPositionRef.current;
    const targetPos =
      placement.member.isCurrentUser && currentPosition
        ? currentPosition
        : { x: placement.x, y: placement.y };

    setCenter(targetPos.x + 68, targetPos.y + 54, {
      zoom: 1.12,
      duration: 380,
    });
  }, [selectedMemberId, focusRequestId, floorplan.placements, setCenter]);

  return (
    <div className="relative flex h-[540px] sm:h-[660px] lg:h-[740px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      {/* Toolbar superior padronizada */}
      <div className="flex items-center justify-between gap-3 border-b border-border bg-card/95 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-foreground truncate">
              Planta da Equipe — {teamName}
            </p>
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground truncate">
              <span>
                {activeCount} em execução · {totalMembers} integrantes
              </span>
              {currentUserMovement?.currentLocation && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className="inline-flex items-center gap-1 font-semibold text-foreground"
                    data-testid="office-current-location"
                  >
                    <MapPin className="h-3 w-3 shrink-0 text-primary" />
                    <span>{currentUserMovement.currentLocation.label}</span>
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {currentUserMovement?.isRoaming && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-lg cursor-pointer"
              onClick={currentUserMovement.onResetPosition}
              aria-label="Voltar para minha mesa"
              title="Voltar para minha mesa"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg"
            onClick={() => zoomIn({ duration: 200 })}
            aria-label="Aumentar zoom"
            title="Aumentar zoom"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg"
            onClick={() => zoomOut({ duration: 200 })}
            aria-label="Diminuir zoom"
            title="Diminuir zoom"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg"
            onClick={() => fitView({ padding: 0.04, duration: 260 })}
            aria-label="Ajustar visualização"
            title="Ajustar visualização"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Área interativa React Flow */}
      <div
        className="relative flex-1 min-h-0"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--success) 14%, var(--background))",
        }}
      >
        <ReactFlow
          nodes={nodes}
          edges={EMPTY_EDGES}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={FIT_VIEW_OPTIONS}
          minZoom={0.35}
          maxZoom={1.75}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          disableKeyboardA11y
          panOnScroll
          proOptions={PRO_OPTIONS}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1.2}
            color="color-mix(in srgb, var(--success) 25%, var(--border))"
          />
        </ReactFlow>
        {currentUserMovement?.currentLocation && (
          <span className="sr-only" aria-live="polite">
            Localização atual: {currentUserMovement.currentLocation.label}
          </span>
        )}
      </div>
    </div>
  );
}

export function OfficeCanvas(props: OfficeCanvasProps) {
  return (
    <ReactFlowProvider>
      <OfficeCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
