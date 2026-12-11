import type {
  OfficeFloorplanLayout,
  OfficeZoneId,
} from "@/lib/office-layout";

export type OfficeMovementDirection = "up" | "down" | "left" | "right";

export type OfficeArrowKey =
  | "ArrowUp"
  | "ArrowDown"
  | "ArrowLeft"
  | "ArrowRight";

export interface OfficePosition {
  x: number;
  y: number;
}

export interface OfficeWalkableBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export type OfficeLocationKind =
  | "sector"
  | "wardrobe"
  | "lounge"
  | "corridor"
  | "exterior";

export interface OfficeLocationInfo {
  zoneId: OfficeZoneId | "CORRIDOR" | "EXTERIOR";
  label: string;
  kind: OfficeLocationKind;
}

export const OFFICE_MEMBER_NODE_WIDTH = 136;
export const OFFICE_MEMBER_NODE_HEIGHT = 116;
export const DEFAULT_KEYBOARD_STEP_PX = 20;
export const KEYBOARD_WALK_SPEED_PX_PER_SEC = 240;

export const ARROW_KEY_VECTOR_MAP: Record<
  OfficeArrowKey,
  { dx: number; dy: number; direction: OfficeMovementDirection }
> = {
  ArrowUp: { dx: 0, dy: -1, direction: "up" },
  ArrowDown: { dx: 0, dy: 1, direction: "down" },
  ArrowLeft: { dx: -1, dy: 0, direction: "left" },
  ArrowRight: { dx: 1, dy: 0, direction: "right" },
};

export function isOfficeArrowKey(key: string): key is OfficeArrowKey {
  return (
    key === "ArrowUp" ||
    key === "ArrowDown" ||
    key === "ArrowLeft" ||
    key === "ArrowRight"
  );
}

/**
 * Calcula os limites seguros dentro da planta do escritório onde o nó do avatar
 * pode se movimentar sem ultrapassar as bordas do mapa.
 */
export function getOfficeWalkableBounds(
  floorplan: OfficeFloorplanLayout
): OfficeWalkableBounds {
  const maxX = Math.max(0, floorplan.width - OFFICE_MEMBER_NODE_WIDTH);
  const maxY = Math.max(0, floorplan.height - OFFICE_MEMBER_NODE_HEIGHT);

  return {
    minX: 0,
    maxX,
    minY: 0,
    maxY,
  };
}

/**
 * Garante que uma coordenada permaneça dentro dos limites caminháveis do mapa.
 */
export function clampOfficePosition(
  position: OfficePosition,
  floorplan: OfficeFloorplanLayout
): OfficePosition {
  const bounds = getOfficeWalkableBounds(floorplan);
  return {
    x: Math.min(bounds.maxX, Math.max(bounds.minX, position.x)),
    y: Math.min(bounds.maxY, Math.max(bounds.minY, position.y)),
  };
}

/**
 * Calcula a próxima posição do usuário aplicando um deslocamento (dx, dy)
 * já restrito aos limites da planta do escritório.
 */
export function computeNextOfficePosition(
  position: OfficePosition,
  deltaX: number,
  deltaY: number,
  floorplan: OfficeFloorplanLayout
): OfficePosition {
  return clampOfficePosition(
    {
      x: Math.round(position.x + deltaX),
      y: Math.round(position.y + deltaY),
    },
    floorplan
  );
}

/**
 * Resolve a sala ou ambiente atual com base no ponto central inferior (pés)
 * do avatar dentro da planta do escritório.
 */
export function resolveOfficeLocation(
  position: OfficePosition,
  floorplan: OfficeFloorplanLayout
): OfficeLocationInfo {
  const anchorX = position.x + OFFICE_MEMBER_NODE_WIDTH / 2;
  const anchorY = position.y + OFFICE_MEMBER_NODE_HEIGHT - 24;

  for (const zone of floorplan.zones) {
    const insideX = anchorX >= zone.x && anchorX <= zone.x + zone.width;
    const insideY = anchorY >= zone.y && anchorY <= zone.y + zone.height;
    if (insideX && insideY) {
      return {
        zoneId: zone.id,
        label: zone.label,
        kind: zone.kind,
      };
    }
  }

  const { corridor } = floorplan;
  const corridorMinX = corridor.x - corridor.entranceWidth;
  const corridorMaxX = corridor.x + corridor.width;
  const corridorMinY = corridor.y;
  const corridorMaxY = corridor.y + corridor.height;

  if (
    anchorX >= corridorMinX &&
    anchorX <= corridorMaxX &&
    anchorY >= corridorMinY &&
    anchorY <= corridorMaxY
  ) {
    return {
      zoneId: "CORRIDOR",
      label: "Corredor Central",
      kind: "corridor",
    };
  }

  return {
    zoneId: "EXTERIOR",
    label: "Jardim Externo",
    kind: "exterior",
  };
}

/**
 * Verifica se o alvo do evento de teclado é um campo editável onde as setas
 * devem controlar o cursor de texto/seleção em vez de movimentar o avatar.
 */
export function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false;

  const element = target as {
    tagName?: string;
    isContentEditable?: boolean;
    getAttribute?: (name: string) => string | null;
    closest?: (selector: string) => unknown;
  };

  const tagName = element.tagName?.toUpperCase();
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return true;
  }

  if (element.isContentEditable) {
    return true;
  }

  if (element.getAttribute?.("contenteditable") === "true") {
    return true;
  }

  if (element.getAttribute?.("role") === "textbox") {
    return true;
  }

  if (
    typeof element.closest === "function" &&
    Boolean(
      element.closest(
        'input, textarea, select, [contenteditable="true"], [role="textbox"]'
      )
    )
  ) {
    return true;
  }

  return false;
}

export function isSameOfficePosition(
  a: OfficePosition | null,
  b: OfficePosition | null,
  epsilon = 0.5
): boolean {
  if (!a || !b) return false;
  return Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon;
}
