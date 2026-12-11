"use client";

import { Hand, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatOfficePokeMessage } from "@/lib/office-poke";
import type { OfficePokeDTO } from "@/types/office";
import { officePokeBannerStyles } from "./office-styles";

export interface OfficePokeBannerProps {
  pokes: OfficePokeDTO[];
  onDismiss: (pokeId: string) => void;
  onFocusSender?: (senderId: string) => void;
}

export function OfficePokeBanner({
  pokes,
  onDismiss,
  onFocusSender,
}: OfficePokeBannerProps) {
  if (pokes.length === 0) return null;

  const styles = officePokeBannerStyles();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Notificações de cutucadas"
      className={styles.list()}
    >
      {pokes.map((poke) => {
        const text = formatOfficePokeMessage(poke.senderName);
        return (
          <div key={poke.id} className={styles.item()}>
            <div className={styles.content()}>
              <span className={styles.icon()} aria-hidden="true">
                <Hand className="h-3.5 w-3.5" />
              </span>
              <p className={styles.message()}>{text}</p>
            </div>

            <div className={styles.actions()}>
              {onFocusSender && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onFocusSender(poke.senderId)}
                  className="h-7 px-2 text-xs font-semibold cursor-pointer"
                >
                  Ver colega
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onDismiss(poke.id)}
                aria-label={`Dispensar notificação: ${text}`}
                className="h-7 w-7 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
