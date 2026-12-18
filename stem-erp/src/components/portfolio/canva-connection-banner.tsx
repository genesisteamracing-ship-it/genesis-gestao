"use client";

import * as React from "react";
import { tv } from "tailwind-variants";
import { Link2, Unlink, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CanvaConnectionStatusDTO } from "@/types/portfolio";

const bannerStyles = tv({
  base: "flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between",
  variants: {
    state: {
      connected: "border-border bg-card",
      disconnected: "border-border bg-muted/30",
      reconnect: "border-destructive/40 bg-destructive/10",
    },
  },
});

interface CanvaConnectionBannerProps {
  status?: CanvaConnectionStatusDTO;
  isLoading: boolean;
  canManage: boolean;
  reconnectRequired?: boolean;
  isDisconnecting?: boolean;
  onDisconnect: () => void;
}

export function CanvaConnectionBanner({
  status,
  isLoading,
  canManage,
  reconnectRequired = false,
  isDisconnecting = false,
  onDisconnect,
}: CanvaConnectionBannerProps) {
  if (isLoading) {
    return <Skeleton className="h-16 w-full rounded-xl" />;
  }

  const state = reconnectRequired
    ? "reconnect"
    : status?.connected
      ? "connected"
      : "disconnected";

  return (
    <div className={bannerStyles({ state })}>
      <div className="flex items-start gap-3 min-w-0">
        {reconnectRequired ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        ) : (
          <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {reconnectRequired
              ? "Reconexão necessária com o Canva"
              : status?.connected
                ? `Canva conectado (${status.canvaAccountLabel ?? "Conta da equipe"})`
                : "Integração Canva não conectada"}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {reconnectRequired
              ? "A autorização expirou ou foi revogada. Reconecte a conta oficial da equipe."
              : status?.connected
                ? `Conectado por ${status.connectedBy ?? "Gestor"}`
                : "Conecte a conta oficial da equipe ou utilize envio manual de PDF."}
          </p>
        </div>
      </div>

      {canManage && (
        <div className="flex shrink-0 items-center gap-2">
          {status?.connected && !reconnectRequired ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDisconnecting}
              onClick={onDisconnect}
              className="w-full sm:w-auto gap-1.5"
            >
              <Unlink className="h-3.5 w-3.5" />
              Desconectar
            </Button>
          ) : (
            <Button asChild size="sm" className="w-full sm:w-auto gap-1.5">
              <a href="/api/portfolio/canva/auth">
                <Link2 className="h-3.5 w-3.5" />
                {reconnectRequired ? "Reconectar Canva" : "Conectar Canva"}
              </a>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
