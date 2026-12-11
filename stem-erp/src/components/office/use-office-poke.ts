"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  acknowledgeOfficePokesAction,
  getUnreadOfficePokesAction,
  sendOfficePokeAction,
  type OfficeAcknowledgePokesActionResult,
  type OfficePendingPokesActionResult,
  type OfficePokeActionResult,
} from "@/actions/office-actions";
import {
  dispatchNotificationsUpdated,
  playNotificationSound,
} from "@/lib/notification-sound";
import {
  canPokeOfficeMember,
  formatOfficePokeMessage,
  formatOfficePokeSentMessage,
  getRemainingPokeCooldownMs,
  OFFICE_POKE_COOLDOWN_MS,
  OFFICE_POKE_HIGHLIGHT_DURATION_MS,
  OFFICE_POKE_POLL_INTERVAL_MS,
} from "@/lib/office-poke";
import type { OfficePokeDTO } from "@/types/office";

export interface UseOfficePokeOptions {
  currentUserId: string | null;
  canPokeMembers?: boolean;
  initialPendingPokes?: OfficePokeDTO[];
  onSendPoke?: (recipientId: string) => Promise<OfficePokeActionResult>;
  onFetchPendingPokes?: () => Promise<OfficePendingPokesActionResult>;
  onAcknowledgePokes?: (
    pokeIds: string[]
  ) => Promise<OfficeAcknowledgePokesActionResult>;
  pollIntervalMs?: number;
  cooldownMs?: number;
  highlightDurationMs?: number;
}

export function useOfficePoke({
  currentUserId,
  canPokeMembers = true,
  initialPendingPokes,
  onSendPoke,
  onFetchPendingPokes,
  onAcknowledgePokes,
  pollIntervalMs = OFFICE_POKE_POLL_INTERVAL_MS,
  cooldownMs = OFFICE_POKE_COOLDOWN_MS,
  highlightDurationMs = OFFICE_POKE_HIGHLIGHT_DURATION_MS,
}: UseOfficePokeOptions) {
  const [pokingMemberIds, setPokingMemberIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const [cooldownUntilByMemberId, setCooldownUntilByMemberId] = React.useState<
    Record<string, number>
  >({});
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());
  const [incomingPokes, setIncomingPokes] = React.useState<OfficePokeDTO[]>([]);
  const [highlightedSenderIds, setHighlightedSenderIds] = React.useState<
    Set<string>
  >(() => new Set());
  const [lastError, setLastError] = React.useState<string | null>(null);

  const seenPokeIdsRef = React.useRef<Set<string>>(new Set());
  const highlightTimersRef = React.useRef<
    Map<string, ReturnType<typeof setTimeout>>
  >(new Map());

  const sendHandler = onSendPoke ?? sendOfficePokeAction;
  const fetchPendingHandler = onFetchPendingPokes ?? getUnreadOfficePokesAction;
  const acknowledgeHandler = onAcknowledgePokes ?? acknowledgeOfficePokesAction;

  const scheduleSenderHighlightExpiration = React.useCallback(
    (senderId: string) => {
      const existing = highlightTimersRef.current.get(senderId);
      if (existing) {
        clearTimeout(existing);
      }

      const timer = setTimeout(() => {
        highlightTimersRef.current.delete(senderId);
        setHighlightedSenderIds((prev) => {
          if (!prev.has(senderId)) return prev;
          const next = new Set(prev);
          next.delete(senderId);
          return next;
        });
      }, highlightDurationMs);

      highlightTimersRef.current.set(senderId, timer);
    },
    [highlightDurationMs]
  );

  React.useEffect(() => {
    const timers = highlightTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const hasActiveCooldowns = React.useMemo(
    () =>
      Object.values(cooldownUntilByMemberId).some((until) => until > nowMs),
    [cooldownUntilByMemberId, nowMs]
  );

  React.useEffect(() => {
    if (!hasActiveCooldowns) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setCooldownUntilByMemberId((prev) => {
        let changed = false;
        const next: Record<string, number> = {};
        for (const [memberId, until] of Object.entries(prev)) {
          if (until > current) {
            next[memberId] = until;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [hasActiveCooldowns]);

  const consumePokes = React.useCallback(
    (pokes: OfficePokeDTO[]) => {
      if (!pokes.length) return;

      const unseen = pokes.filter((poke) => !seenPokeIdsRef.current.has(poke.id));
      if (unseen.length === 0) return;

      for (const poke of unseen) {
        seenPokeIdsRef.current.add(poke.id);
        toast(formatOfficePokeMessage(poke.senderName));
      }
      playNotificationSound("poke");
      dispatchNotificationsUpdated();

      setIncomingPokes((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const additions = unseen.filter((item) => !existingIds.has(item.id));
        return [...additions, ...prev].slice(0, 5);
      });

      setHighlightedSenderIds((prev) => {
        const next = new Set(prev);
        for (const poke of unseen) {
          next.add(poke.senderId);
        }
        return next;
      });

      for (const senderId of new Set(unseen.map((poke) => poke.senderId))) {
        scheduleSenderHighlightExpiration(senderId);
      }

      void acknowledgeHandler(unseen.map((poke) => poke.id)).catch(() => {
        // Mantém estado local já consumido sem interromper a UI
      });
    },
    [acknowledgeHandler, scheduleSenderHighlightExpiration]
  );

  React.useEffect(() => {
    if (initialPendingPokes && initialPendingPokes.length > 0) {
      consumePokes(initialPendingPokes);
    }
  }, [initialPendingPokes, consumePokes]);

  const pollPendingPokes = React.useCallback(async () => {
    if (!currentUserId) return;
    try {
      const result = await fetchPendingHandler();
      if (result.success && result.data && result.data.length > 0) {
        consumePokes(result.data);
      }
    } catch {
      // Falhas transitórias de polling são ignoradas silenciosamente
    }
  }, [consumePokes, currentUserId, fetchPendingHandler]);

  React.useEffect(() => {
    if (!currentUserId || !pollIntervalMs || pollIntervalMs <= 0) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void pollPendingPokes();
      }
    }, pollIntervalMs);

    return () => window.clearInterval(timer);
  }, [currentUserId, pollIntervalMs, pollPendingPokes]);

  const getCooldownSeconds = React.useCallback(
    (memberId: string): number => {
      const remainingMs = getRemainingPokeCooldownMs(
        cooldownUntilByMemberId[memberId],
        nowMs
      );
      return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
    },
    [cooldownUntilByMemberId, nowMs]
  );

  const isMemberOnCooldown = React.useCallback(
    (memberId: string): boolean => getCooldownSeconds(memberId) > 0,
    [getCooldownSeconds]
  );

  const isMemberPoking = React.useCallback(
    (memberId: string): boolean => pokingMemberIds.has(memberId),
    [pokingMemberIds]
  );

  const sendPoke = React.useCallback(
    async (target: { id: string; name: string }): Promise<boolean> => {
      if (!canPokeOfficeMember(currentUserId, target.id, canPokeMembers)) {
        const message =
          target.id === currentUserId
            ? "Você não pode cutucar a si mesmo."
            : "Não é possível cutucar este integrante.";
        setLastError(message);
        toast.error(message);
        return false;
      }

      if (pokingMemberIds.has(target.id)) {
        return false;
      }

      const now = Date.now();
      const remaining = getRemainingPokeCooldownMs(
        cooldownUntilByMemberId[target.id],
        now
      );
      if (remaining > 0) {
        return false;
      }

      setLastError(null);
      setPokingMemberIds((prev) => {
        const next = new Set(prev);
        next.add(target.id);
        return next;
      });

      try {
        const result = await sendHandler(target.id);
        if (result.success) {
          const timestamp = Date.now();
          setNowMs(timestamp);
          setCooldownUntilByMemberId((prev) => ({
            ...prev,
            [target.id]: timestamp + cooldownMs,
          }));
          toast.success(
            result.message ?? formatOfficePokeSentMessage(target.name)
          );
          playNotificationSound("poke");
          dispatchNotificationsUpdated();
          return true;
        }

        const errorMsg = result.error ?? "Não foi possível enviar a cutucada.";
        setLastError(errorMsg);
        toast.error(errorMsg);
        return false;
      } catch {
        const errorMsg = "Falha de conexão ao enviar a cutucada.";
        setLastError(errorMsg);
        toast.error(errorMsg);
        return false;
      } finally {
        setPokingMemberIds((prev) => {
          if (!prev.has(target.id)) return prev;
          const next = new Set(prev);
          next.delete(target.id);
          return next;
        });
      }
    },
    [
      canPokeMembers,
      cooldownMs,
      cooldownUntilByMemberId,
      currentUserId,
      pokingMemberIds,
      sendHandler,
    ]
  );

  const dismissIncomingPoke = React.useCallback((pokeId: string) => {
    setIncomingPokes((prev) => prev.filter((item) => item.id !== pokeId));
  }, []);

  return {
    sendPoke,
    consumePokes,
    pollPendingPokes,
    dismissIncomingPoke,
    incomingPokes,
    highlightedSenderIds,
    pokingMemberIds,
    isMemberPoking,
    isMemberOnCooldown,
    getCooldownSeconds,
    lastError,
  };
}
