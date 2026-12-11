"use client";

import Link from "next/link";
import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCheck,
  Hand,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { DELIVERY_GROUP_SHORT_LABELS } from "@/lib/constants";
import type { HeaderNotificationsSnapshotDTO } from "@/types/notifications";
import { notificationBellStyles } from "./notification-bell-styles";
import {
  useHeaderNotifications,
  type UseHeaderNotificationsOptions,
} from "./use-header-notifications";

export interface NotificationBellProps {
  userId: string | null;
  defaultOpen?: boolean;
  pollIntervalMs?: number;
  initialSnapshot?: HeaderNotificationsSnapshotDTO | null;
  initialError?: string | null;
  isLoadingInitial?: boolean;
  onFetch?: UseHeaderNotificationsOptions["onFetch"];
  onMarkPokesRead?: UseHeaderNotificationsOptions["onMarkPokesRead"];
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}`;
  }
  return isoDate;
}

function formatShortTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NotificationBell({
  userId,
  defaultOpen = false,
  pollIntervalMs,
  initialSnapshot,
  initialError,
  isLoadingInitial,
  onFetch,
  onMarkPokesRead,
}: NotificationBellProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const {
    snapshot,
    isLoading,
    error,
    isMarkingRead,
    refresh,
    markPokesAsRead,
  } = useHeaderNotifications({
    userId,
    pollIntervalMs,
    initialSnapshot,
    initialError,
    isLoadingInitial,
    onFetch,
    onMarkPokesRead,
  });

  const baseStyles = notificationBellStyles();
  const badgeCount = snapshot?.totalBadgeCount ?? 0;
  const formattedBadge = badgeCount > 99 ? "99+" : String(badgeCount);
  const pokes = snapshot?.pokes ?? [];
  const overdueTasks = snapshot?.overdueTasks ?? [];
  const unreadPokesCount = snapshot?.unreadPokesCount ?? 0;
  const hasAnyItems = pokes.length > 0 || overdueTasks.length > 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={baseStyles.trigger()}
          aria-label={
            badgeCount > 0
              ? `Notificações (${badgeCount} pendentes)`
              : "Notificações"
          }
          title="Notificações"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {badgeCount > 0 && (
            <span
              className={baseStyles.counter()}
              data-testid="notification-bell-counter"
            >
              {formattedBadge}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className={baseStyles.popover()}>
        <div className={baseStyles.header()}>
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-bold text-foreground">Notificações</h2>
            {badgeCount > 0 && (
              <span className="inline-flex items-center justify-center rounded-full bg-destructive/15 px-2 py-0.5 text-[11px] font-bold text-destructive">
                {badgeCount}
              </span>
            )}
          </div>

          {unreadPokesCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void markPokesAsRead()}
              disabled={isMarkingRead}
              className="h-7 gap-1 px-2 text-xs font-semibold text-primary hover:text-primary cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Marcar lidas</span>
            </Button>
          )}
        </div>

        <div className={baseStyles.body()}>
          {isLoading ? (
            <div className="space-y-3 p-4" aria-label="Carregando notificações">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : error && !snapshot ? (
            <div className={baseStyles.empty()}>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-medium text-muted-foreground">
                {error}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refresh()}
                className="h-8 gap-1.5 text-xs cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Tentar novamente
              </Button>
            </div>
          ) : !hasAnyItems ? (
            <div className={baseStyles.empty()}>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Bell className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-semibold text-foreground">
                Nenhuma notificação pendente
              </p>
            </div>
          ) : (
            <>
              {pokes.length > 0 && (
                <section aria-label="Cutucadas">
                  <div className={baseStyles.sectionHeader()}>
                    <span>Cutucadas</span>
                    <span>{pokes.length}</span>
                  </div>
                  <div className="divide-y divide-border/50">
                    {pokes.map((poke) => {
                      const rowStyles = notificationBellStyles({
                        kind: "poke",
                        unread: poke.isUnread,
                      });
                      return (
                        <Link
                          key={poke.id}
                          href="/office"
                          onClick={() => {
                            if (poke.isUnread) {
                              void markPokesAsRead([poke.id]);
                            }
                            setOpen(false);
                          }}
                          className={rowStyles.item()}
                        >
                          <div className={rowStyles.itemIcon()}>
                            <Hand className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {poke.message}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              Escritório Virtual · {formatShortTime(poke.createdAt)}
                            </p>
                          </div>
                          {poke.isUnread && (
                            <span
                              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"
                              aria-label="Não lida"
                            />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}

              {overdueTasks.length > 0 && (
                <section aria-label="Tarefas em atraso">
                  <div className={baseStyles.sectionHeader()}>
                    <span>Tarefas em atraso</span>
                    <span>{overdueTasks.length}</span>
                  </div>
                  <div className="divide-y divide-border/50">
                    {overdueTasks.map((task) => {
                      const rowStyles = notificationBellStyles({
                        kind: "overdue",
                        unread: false,
                      });
                      return (
                        <Link
                          key={task.id}
                          href="/tarefas"
                          onClick={() => setOpen(false)}
                          className={rowStyles.item()}
                        >
                          <div className={rowStyles.itemIcon()}>
                            <AlertTriangle
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {task.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-destructive font-medium">
                              Venceu em {formatShortDate(task.endDate)} ·{" "}
                              {DELIVERY_GROUP_SHORT_LABELS[task.deliveryGroup]}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
