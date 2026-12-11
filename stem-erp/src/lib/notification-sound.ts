export type NotificationSoundKind = "poke" | "alert";

interface AudioContextLike {
  state?: string;
  currentTime: number;
  destination: unknown;
  resume?: () => Promise<void> | void;
  createOscillator: () => {
    type: string;
    frequency: {
      setValueAtTime: (value: number, startTime: number) => void;
    };
    connect: (destination: unknown) => void;
    start: (when?: number) => void;
    stop: (when?: number) => void;
  };
  createGain: () => {
    gain: {
      setValueAtTime: (value: number, startTime: number) => void;
      exponentialRampToValueAtTime: (value: number, endTime: number) => void;
    };
    connect: (destination: unknown) => void;
  };
}

type AudioContextConstructor = new () => AudioContextLike;

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: AudioContextConstructor;
}

let sharedAudioContext: AudioContextLike | null = null;

function resolveAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as WindowWithWebkitAudio;
  const ctor =
    (typeof AudioContext !== "undefined"
      ? (AudioContext as unknown as AudioContextConstructor)
      : undefined) ?? win.webkitAudioContext;
  return typeof ctor === "function" ? ctor : null;
}

function getAudioContext(): AudioContextLike | null {
  if (sharedAudioContext) return sharedAudioContext;
  const Ctor = resolveAudioContextConstructor();
  if (!Ctor) return null;
  try {
    sharedAudioContext = new Ctor();
    return sharedAudioContext;
  } catch {
    return null;
  }
}

export function resetNotificationSoundContextForTests(): void {
  sharedAudioContext = null;
}

/**
 * Emite um toque curto e agradável via Web Audio API (sem arquivos MP3 externos).
 * Retorna `true` quando o áudio foi agendado com sucesso, ou `false` em ambientes sem suporte.
 */
export function playNotificationSound(
  kind: NotificationSoundKind = "poke"
): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      void Promise.resolve(ctx.resume()).catch(() => {});
    }

    const now = ctx.currentTime;
    const notes =
      kind === "poke"
        ? [
            { freq: 880, offset: 0, duration: 0.09 },
            { freq: 1174.66, offset: 0.085, duration: 0.14 },
          ]
        : [
            { freq: 659.25, offset: 0, duration: 0.1 },
            { freq: 523.25, offset: 0.11, duration: 0.14 },
          ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(note.freq, now + note.offset);

      gain.gain.setValueAtTime(0.0001, now + note.offset);
      gain.gain.exponentialRampToValueAtTime(0.14, now + note.offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + note.offset + note.duration
      );

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.offset);
      osc.stop(now + note.offset + note.duration + 0.01);
    }

    return true;
  } catch {
    return false;
  }
}

export const NOTIFICATIONS_UPDATED_EVENT = "stem-erp:notifications-updated";

export function dispatchNotificationsUpdated(): void {
  if (typeof window === "undefined") return;
  try {
    const EventCtor = window.CustomEvent ?? window.Event;
    if (typeof EventCtor === "function") {
      window.dispatchEvent(new EventCtor(NOTIFICATIONS_UPDATED_EVENT));
    }
  } catch {
    // Ignora falhas de dispatch em ambientes de teste isolados
  }
}
