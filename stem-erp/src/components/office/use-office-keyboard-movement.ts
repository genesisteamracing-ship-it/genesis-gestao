"use client";

import * as React from "react";
import type { OfficeFloorplanLayout } from "@/lib/office-layout";
import {
  ARROW_KEY_VECTOR_MAP,
  clampOfficePosition,
  DEFAULT_KEYBOARD_STEP_PX,
  isEditableKeyboardTarget,
  isOfficeArrowKey,
  isSameOfficePosition,
  KEYBOARD_WALK_SPEED_PX_PER_SEC,
  resolveOfficeLocation,
  type OfficeArrowKey,
  type OfficeLocationInfo,
  type OfficeMovementDirection,
  type OfficePosition,
} from "@/lib/office-movement";

export interface UseOfficeKeyboardMovementOptions {
  enabled: boolean;
  initialPosition: OfficePosition | null;
  floorplan: OfficeFloorplanLayout;
  stepPx?: number;
  speedPxPerSec?: number;
  persistDebounceMs?: number;
  storageKey?: string | null;
  onPositionPersist?: (
    position: OfficePosition,
    location: OfficeLocationInfo
  ) => void;
  onLocationChange?: (location: OfficeLocationInfo) => void;
}

export interface UseOfficeKeyboardMovementResult {
  position: OfficePosition | null;
  direction: OfficeMovementDirection;
  isMoving: boolean;
  isRoaming: boolean;
  currentLocation: OfficeLocationInfo | null;
  resetPosition: () => void;
}

function readStoredPosition(storageKey: string | null | undefined): OfficePosition | null {
  if (!storageKey || typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      "x" in parsed &&
      "y" in parsed &&
      typeof (parsed as { x: unknown }).x === "number" &&
      typeof (parsed as { y: unknown }).y === "number" &&
      Number.isFinite((parsed as { x: number }).x) &&
      Number.isFinite((parsed as { y: number }).y)
    ) {
      return {
        x: (parsed as { x: number }).x,
        y: (parsed as { y: number }).y,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredPosition(
  storageKey: string | null | undefined,
  position: OfficePosition | null
): void {
  if (!storageKey || typeof window === "undefined") return;
  try {
    if (position === null) {
      window.sessionStorage.removeItem(storageKey);
    } else {
      window.sessionStorage.setItem(storageKey, JSON.stringify(position));
    }
  } catch {
    // Ignora falhas de quota/privacidade do sessionStorage
  }
}

function computeDirectionVector(pressedKeys: Set<OfficeArrowKey>): {
  dx: number;
  dy: number;
  direction: OfficeMovementDirection | null;
} {
  let dx = 0;
  let dy = 0;
  let lastDirection: OfficeMovementDirection | null = null;

  for (const key of pressedKeys) {
    const vec = ARROW_KEY_VECTOR_MAP[key];
    dx += vec.dx;
    dy += vec.dy;
    lastDirection = vec.direction;
  }

  return { dx, dy, direction: lastDirection };
}

export function useOfficeKeyboardMovement({
  enabled,
  initialPosition,
  floorplan,
  stepPx = DEFAULT_KEYBOARD_STEP_PX,
  speedPxPerSec = KEYBOARD_WALK_SPEED_PX_PER_SEC,
  persistDebounceMs = 250,
  storageKey = null,
  onPositionPersist,
  onLocationChange,
}: UseOfficeKeyboardMovementOptions): UseOfficeKeyboardMovementResult {
  const [customPosition, setCustomPosition] =
    React.useState<OfficePosition | null>(() => readStoredPosition(storageKey));
  const [direction, setDirection] =
    React.useState<OfficeMovementDirection>("down");
  const [isMoving, setIsMoving] = React.useState<boolean>(false);

  const effectivePosition = React.useMemo<OfficePosition | null>(() => {
    if (customPosition) {
      return clampOfficePosition(customPosition, floorplan);
    }
    return initialPosition ? clampOfficePosition(initialPosition, floorplan) : null;
  }, [customPosition, floorplan, initialPosition]);

  const currentLocation = React.useMemo<OfficeLocationInfo | null>(() => {
    if (!effectivePosition) return null;
    return resolveOfficeLocation(effectivePosition, floorplan);
  }, [effectivePosition, floorplan]);

  const isRoaming = React.useMemo<boolean>(() => {
    if (!customPosition || !effectivePosition || !initialPosition) return false;
    return !isSameOfficePosition(
      effectivePosition,
      clampOfficePosition(initialPosition, floorplan)
    );
  }, [customPosition, effectivePosition, floorplan, initialPosition]);

  const pressedKeysRef = React.useRef<Set<OfficeArrowKey>>(new Set());
  const positionRef = React.useRef<OfficePosition | null>(effectivePosition);
  const floorplanRef = React.useRef<OfficeFloorplanLayout>(floorplan);
  const rafIdRef = React.useRef<number | null>(null);
  const lastFrameTimeRef = React.useRef<number | null>(null);
  const lastZoneIdRef = React.useRef<OfficeLocationInfo["zoneId"] | null>(
    currentLocation?.zoneId ?? null
  );
  const persistTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const onPositionPersistRef = React.useRef(onPositionPersist);
  const onLocationChangeRef = React.useRef(onLocationChange);

  React.useEffect(() => {
    positionRef.current = effectivePosition;
  }, [effectivePosition]);

  React.useEffect(() => {
    floorplanRef.current = floorplan;
  }, [floorplan]);

  React.useEffect(() => {
    onPositionPersistRef.current = onPositionPersist;
  }, [onPositionPersist]);

  React.useEffect(() => {
    onLocationChangeRef.current = onLocationChange;
  }, [onLocationChange]);

  const schedulePersist = React.useCallback(
    (nextPosition: OfficePosition, nextLocation: OfficeLocationInfo) => {
      if (persistTimerRef.current !== null) {
        clearTimeout(persistTimerRef.current);
      }

      persistTimerRef.current = setTimeout(() => {
        persistTimerRef.current = null;
        writeStoredPosition(storageKey, nextPosition);
        onPositionPersistRef.current?.(nextPosition, nextLocation);
      }, persistDebounceMs);
    },
    [persistDebounceMs, storageKey]
  );

  const commitPosition = React.useCallback(
    (nextPosition: OfficePosition) => {
      const current = positionRef.current;
      if (current && isSameOfficePosition(current, nextPosition, 0.01)) {
        return;
      }

      positionRef.current = nextPosition;
      setCustomPosition(nextPosition);

      const nextLocation = resolveOfficeLocation(
        nextPosition,
        floorplanRef.current
      );
      if (lastZoneIdRef.current !== nextLocation.zoneId) {
        lastZoneIdRef.current = nextLocation.zoneId;
        onLocationChangeRef.current?.(nextLocation);
      }

      schedulePersist(nextPosition, nextLocation);
    },
    [schedulePersist]
  );

  const clearMovementRefs = React.useCallback(() => {
    pressedKeysRef.current.clear();
    if (rafIdRef.current !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafIdRef.current);
    }
    rafIdRef.current = null;
    lastFrameTimeRef.current = null;
  }, []);

  const stopMovementLoop = React.useCallback(() => {
    clearMovementRefs();
    setIsMoving(false);
  }, [clearMovementRefs]);

  const resetPosition = React.useCallback(() => {
    stopMovementLoop();
    if (persistTimerRef.current !== null) {
      clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    setCustomPosition(null);
    setDirection("down");
    writeStoredPosition(storageKey, null);

    if (initialPosition) {
      const clampedInitial = clampOfficePosition(
        initialPosition,
        floorplanRef.current
      );
      positionRef.current = clampedInitial;
      const initialLoc = resolveOfficeLocation(
        clampedInitial,
        floorplanRef.current
      );
      if (lastZoneIdRef.current !== initialLoc.zoneId) {
        lastZoneIdRef.current = initialLoc.zoneId;
        onLocationChangeRef.current?.(initialLoc);
      }
    }
  }, [initialPosition, stopMovementLoop, storageKey]);

  React.useEffect(() => {
    if (!enabled) {
      clearMovementRefs();
      return;
    }

    const runAnimationStep = (timestamp: number) => {
      if (pressedKeysRef.current.size === 0 || !positionRef.current) {
        rafIdRef.current = null;
        lastFrameTimeRef.current = null;
        return;
      }

      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = timestamp;
      } else {
        const dtSeconds = Math.min(
          Math.max((timestamp - lastFrameTimeRef.current) / 1000, 0),
          0.05
        );
        lastFrameTimeRef.current = timestamp;

        const { dx, dy } = computeDirectionVector(pressedKeysRef.current);
        if ((dx !== 0 || dy !== 0) && dtSeconds > 0) {
          const factor = dx !== 0 && dy !== 0 ? Math.SQRT1_2 : 1;
          const deltaX = dx * factor * speedPxPerSec * dtSeconds;
          const deltaY = dy * factor * speedPxPerSec * dtSeconds;
          const next = clampOfficePosition(
            {
              x: Math.round(positionRef.current.x + deltaX),
              y: Math.round(positionRef.current.y + deltaY),
            },
            floorplanRef.current
          );
          commitPosition(next);
        }
      }

      if (typeof requestAnimationFrame === "function") {
        const nextId = requestAnimationFrame(runAnimationStep);
        rafIdRef.current = nextId > 0 ? nextId : null;
      } else {
        rafIdRef.current = null;
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOfficeArrowKey(event.key)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (
        isEditableKeyboardTarget(event.target) ||
        isEditableKeyboardTarget(document.activeElement)
      ) {
        return;
      }
      if (!positionRef.current) return;

      event.preventDefault();

      const key = event.key;
      const wasAlreadyPressed = pressedKeysRef.current.has(key);
      pressedKeysRef.current.add(key);

      const { dx, dy, direction: nextDir } = computeDirectionVector(
        pressedKeysRef.current
      );
      if (nextDir) {
        setDirection(nextDir);
      }
      setIsMoving(true);

      // Aplica passo imediato no pressionamento inicial ou em repeat caso o rAF não esteja ativo
      if (!wasAlreadyPressed || (event.repeat && rafIdRef.current === null)) {
        const factor = dx !== 0 && dy !== 0 ? Math.SQRT1_2 : 1;
        const next = clampOfficePosition(
          {
            x: Math.round(positionRef.current.x + dx * factor * stepPx),
            y: Math.round(positionRef.current.y + dy * factor * stepPx),
          },
          floorplanRef.current
        );
        commitPosition(next);
      }

      if (
        rafIdRef.current === null &&
        typeof requestAnimationFrame === "function"
      ) {
        lastFrameTimeRef.current = null;
        const id = requestAnimationFrame(runAnimationStep);
        rafIdRef.current = id > 0 ? id : null;
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (!isOfficeArrowKey(event.key)) return;
      pressedKeysRef.current.delete(event.key);

      if (pressedKeysRef.current.size === 0) {
        if (
          rafIdRef.current !== null &&
          typeof cancelAnimationFrame === "function"
        ) {
          cancelAnimationFrame(rafIdRef.current);
        }
        rafIdRef.current = null;
        lastFrameTimeRef.current = null;
        setIsMoving(false);
      }
    };

    const handleWindowBlur = () => {
      stopMovementLoop();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
      clearMovementRefs();
    };
  }, [clearMovementRefs, commitPosition, enabled, speedPxPerSec, stepPx, stopMovementLoop]);

  React.useEffect(() => {
    return () => {
      if (persistTimerRef.current !== null) {
        clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
    };
  }, []);

  return {
    position: effectivePosition,
    direction,
    isMoving: enabled && isMoving,
    isRoaming,
    currentLocation,
    resetPosition,
  };
}
