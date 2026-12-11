"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  getHeaderNotificationsAction,
  markHeaderPokesReadAction,
  type HeaderNotificationsActionResult,
  type MarkHeaderPokesReadActionResult,
} from "@/actions/notification-actions";
import {
  NOTIFICATIONS_UPDATED_EVENT,
  playNotificationSound,
} from "@/lib/notification-sound";
import type { HeaderNotificationsSnapshotDTO } from "@/types/notifications";

const DEFAULT_POLL_INTERVAL_MS = 15_000;

export interface UseHeaderNotificationsOptions {
  userId: string | null;
  pollIntervalMs?: number;
  initialSnapshot?: HeaderNotificationsSnapshotDTO | null;
  initialError?: string | null;
  isLoadingInitial?: boolean;
  onFetch?: () => Promise<HeaderNotificationsActionResult>;
  onMarkPokesRead?: (
    pokeIds: string[]
  ) => Promise<MarkHeaderPokesReadActionResult>;
}

export function useHeaderNotifications({
  userId,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
  initialSnapshot = null,
  initialError = null,
  isLoadingInitial = initialSnapshot === null && initialError === null,
  onFetch,
  onMarkPokesRead,
}: UseHeaderNotificationsOptions) {
  const [snapshot, setSnapshot] =
    React.useState<HeaderNotificationsSnapshotDTO | null>(initialSnapshot);
  const [isLoading, setIsLoading] = React.useState<boolean>(isLoadingInitial);
  const [error, setError] = React.useState<string | null>(initialError);
  const [isMarkingRead, setIsMarkingRead] = React.useState<boolean>(false);

  const seenUnreadPokeIdsRef = React.useRef<Set<string>>(
    new Set(
      (initialSnapshot?.pokes ?? [])
        .filter((poke) => poke.isUnread)
        .map((poke) => poke.id)
    )
  );
  const hasLoadedOnceRef = React.useRef<boolean>(initialSnapshot !== null);

  const fetchHandler = onFetch ?? getHeaderNotificationsAction;
  const markReadHandler = onMarkPokesRead ?? markHeaderPokesReadAction;

  const refresh = React.useCallback(
    async (options?: { silent?: boolean }) => {
      if (!userId) return;
      if (!options?.silent) {
        setIsLoading(true);
      }

      try {
        const result = await fetchHandler();
        if (!result.success || !result.data) {
          setError(result.error ?? "Não foi possível carregar as notificações.");
          return;
        }

        const nextData = result.data;
        const newlyArrivedUnread = nextData.pokes.filter(
          (poke) => poke.isUnread && !seenUnreadPokeIdsRef.current.has(poke.id)
        );

        for (const poke of newlyArrivedUnread) {
          seenUnreadPokeIdsRef.current.add(poke.id);
        }

        const isOnOfficeRoute =
          typeof window !== "undefined" &&
          window.location.pathname.startsWith("/office");

        if (
          hasLoadedOnceRef.current &&
          newlyArrivedUnread.length > 0 &&
          !isOnOfficeRoute
        ) {
          playNotificationSound("poke");
          for (const poke of newlyArrivedUnread) {
            toast(poke.message);
          }
        }

        hasLoadedOnceRef.current = true;
        setSnapshot(nextData);
        setError(null);
      } catch {
        setError("Falha de conexão ao carregar notificações.");
      } finally {
        setIsLoading(false);
      }
    },
    [fetchHandler, userId]
  );

  React.useEffect(() => {
    if (!userId || initialSnapshot !== null || initialError !== null) return;
    let active = true;
    void fetchHandler()
      .then((result) => {
        if (!active) return;
        if (!result.success || !result.data) {
          setError(result.error ?? "Não foi possível carregar as notificações.");
          return;
        }
        const nextData = result.data;
        for (const poke of nextData.pokes) {
          if (poke.isUnread) {
            seenUnreadPokeIdsRef.current.add(poke.id);
          }
        }
        hasLoadedOnceRef.current = true;
        setSnapshot(nextData);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError("Falha de conexão ao carregar notificações.");
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetchHandler, initialError, initialSnapshot, userId]);

  React.useEffect(() => {
    if (!userId || !pollIntervalMs || pollIntervalMs <= 0) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refresh({ silent: true });
      }
    }, pollIntervalMs);

    return () => window.clearInterval(timer);
  }, [pollIntervalMs, refresh, userId]);

  React.useEffect(() => {
    if (!userId || typeof window === "undefined") return;
    const handleUpdated = () => {
      void refresh({ silent: true });
    };
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
    return () =>
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
  }, [refresh, userId]);

  const markPokesAsRead = React.useCallback(
    async (pokeIds?: string[]) => {
      const targetIds =
        pokeIds ??
        (snapshot?.pokes.filter((poke) => poke.isUnread).map((poke) => poke.id) ??
          []);
      if (targetIds.length === 0 || isMarkingRead) return;

      setIsMarkingRead(true);
      try {
        const result = await markReadHandler(targetIds);
        if (!result.success) {
          toast.error(
            result.error ?? "Não foi possível marcar notificações como lidas."
          );
          return;
        }

        const readSet = new Set(targetIds);
        setSnapshot((prev) => {
          if (!prev) return prev;
          const updatedPokes = prev.pokes.map((poke) =>
            readSet.has(poke.id) ? { ...poke, isUnread: false } : poke
          );
          const unreadPokesCount = updatedPokes.filter((p) => p.isUnread).length;
          return {
            ...prev,
            pokes: updatedPokes,
            unreadPokesCount,
            totalBadgeCount: unreadPokesCount + prev.overdueTasksCount,
          };
        });
      } catch {
        toast.error("Falha de conexão ao atualizar notificações.");
      } finally {
        setIsMarkingRead(false);
      }
    },
    [isMarkingRead, markReadHandler, snapshot]
  );

  return {
    snapshot,
    isLoading,
    error,
    isMarkingRead,
    refresh,
    markPokesAsRead,
  };
}
