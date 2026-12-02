"use client";

import { Layers, Plus } from "lucide-react";
import { tv } from "tailwind-variants";
import { computePhaseGeometry } from "@/lib/gantt-phases";
import { formatTaskDate } from "@/lib/task-schedule";
import type { TaskPhaseRecord } from "@/types/tasks";

export const phaseTrackBlockStyles = tv({
  base: "absolute top-1 bottom-1 z-10 flex items-center gap-1.5 overflow-hidden rounded-md border px-2 text-[11px] font-bold uppercase tracking-wide transition-colors",
  variants: {
    color: {
      PRIMARY: "border-primary/45 bg-primary/15 text-primary hover:bg-primary/25",
      SUCCESS: "border-success/45 bg-success/15 text-success hover:bg-success/25",
      PURPLE: "border-purple/45 bg-purple/15 text-purple hover:bg-purple/25",
      WARNING: "border-warning/50 bg-warning/15 text-warning hover:bg-warning/25",
      MAGENTA: "border-magenta/45 bg-magenta/15 text-magenta hover:bg-magenta/25",
      AMBER: "border-amber/55 bg-amber/20 text-foreground hover:bg-amber/30",
      PEACH: "border-peach/50 bg-peach/15 text-foreground hover:bg-peach/25",
      DESTRUCTIVE:
        "border-destructive/45 bg-destructive/15 text-destructive hover:bg-destructive/25",
    },
    interactive: {
      true: "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      false: "cursor-default",
    },
  },
  defaultVariants: {
    color: "PRIMARY",
    interactive: false,
  },
});

export const phaseOverlayBandStyles = tv({
  base: "pointer-events-none absolute inset-y-0 z-0 border-x",
  variants: {
    color: {
      PRIMARY: "border-primary/25 bg-primary/10",
      SUCCESS: "border-success/25 bg-success/10",
      PURPLE: "border-purple/25 bg-purple/10",
      WARNING: "border-warning/30 bg-warning/10",
      MAGENTA: "border-magenta/25 bg-magenta/10",
      AMBER: "border-amber/35 bg-amber/10",
      PEACH: "border-peach/30 bg-peach/10",
      DESTRUCTIVE: "border-destructive/25 bg-destructive/10",
    },
  },
  defaultVariants: {
    color: "PRIMARY",
  },
});

export const phaseColorDotStyles = tv({
  base: "h-2 w-2 shrink-0 rounded-full",
  variants: {
    color: {
      PRIMARY: "bg-primary",
      SUCCESS: "bg-success",
      PURPLE: "bg-purple",
      WARNING: "bg-warning",
      MAGENTA: "bg-magenta",
      AMBER: "bg-amber",
      PEACH: "bg-peach",
      DESTRUCTIVE: "bg-destructive",
    },
  },
  defaultVariants: {
    color: "PRIMARY",
  },
});

export interface TaskGanttPhaseTrackProps {
  phases: TaskPhaseRecord[];
  fromDay: number;
  dayWidth: number;
  ticks: number[];
  labelWidth: number;
  canEdit: boolean;
  onAddPhase: () => void;
  onSelectPhase: (phase: TaskPhaseRecord) => void;
}

export function TaskGanttPhaseTrack({
  phases,
  fromDay,
  dayWidth,
  ticks,
  labelWidth,
  canEdit,
  onAddPhase,
  onSelectPhase,
}: TaskGanttPhaseTrackProps) {
  return (
    <div
      className="sticky top-10 z-[27] flex h-9 border-b border-border bg-muted/40 text-xs"
      aria-label="Linha de fases do projeto"
    >
      <div
        className="sticky left-0 z-20 flex shrink-0 items-center justify-between gap-2 border-r border-border bg-muted/80 px-2.5 backdrop-blur-xs"
        style={{ width: labelWidth }}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate font-bold uppercase tracking-wide text-foreground">
            Fases
          </span>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={onAddPhase}
            aria-label="Adicionar fase"
            title="Adicionar fase"
            className="inline-flex h-6 items-center gap-1 rounded-md border border-border bg-card px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>Fase</span>
          </button>
        )}
      </div>

      <div className="relative flex-1 overflow-hidden">
        {ticks.map((offset) => (
          <span
            key={offset}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 border-l border-border/50"
            style={{ left: offset * dayWidth }}
          />
        ))}

        {phases.length === 0 ? (
          <div className="flex h-full items-center px-3 text-[11px] text-muted-foreground">
            Nenhuma fase definida
          </div>
        ) : (
          phases.map((phase) => {
            const geometry = computePhaseGeometry({
              startDate: phase.startDate,
              endDate: phase.endDate,
              fromDay,
              dayWidth,
            });
            if (!geometry) return null;

            const tooltip = `${phase.name} (${formatTaskDate(phase.startDate)} – ${formatTaskDate(phase.endDate)})`;

            if (canEdit) {
              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => onSelectPhase(phase)}
                  title={tooltip}
                  aria-label={`Fase ${phase.name}, de ${formatTaskDate(phase.startDate)} a ${formatTaskDate(phase.endDate)}`}
                  data-phase-id={phase.id}
                  data-phase-color={phase.color}
                  className={phaseTrackBlockStyles({
                    color: phase.color,
                    interactive: true,
                  })}
                  style={{ left: geometry.left, width: geometry.width }}
                >
                  <span
                    aria-hidden="true"
                    className={phaseColorDotStyles({ color: phase.color })}
                  />
                  <span className="truncate">{phase.name}</span>
                </button>
              );
            }

            return (
              <div
                key={phase.id}
                title={tooltip}
                aria-label={`Fase ${phase.name}, de ${formatTaskDate(phase.startDate)} a ${formatTaskDate(phase.endDate)}`}
                data-phase-id={phase.id}
                data-phase-color={phase.color}
                className={phaseTrackBlockStyles({
                  color: phase.color,
                  interactive: false,
                })}
                style={{ left: geometry.left, width: geometry.width }}
              >
                <span
                  aria-hidden="true"
                  className={phaseColorDotStyles({ color: phase.color })}
                />
                <span className="truncate">{phase.name}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export interface TaskGanttPhaseOverlayProps {
  phases: TaskPhaseRecord[];
  fromDay: number;
  dayWidth: number;
  labelWidth: number;
}

export function TaskGanttPhaseOverlay({
  phases,
  fromDay,
  dayWidth,
  labelWidth,
}: TaskGanttPhaseOverlayProps) {
  if (phases.length === 0) return null;

  return (
    <>
      {phases.map((phase) => {
        const geometry = computePhaseGeometry({
          startDate: phase.startDate,
          endDate: phase.endDate,
          fromDay,
          dayWidth,
        });
        if (!geometry) return null;

        return (
          <div
            key={`overlay-${phase.id}`}
            aria-hidden="true"
            data-phase-overlay={phase.id}
            data-phase-color={phase.color}
            className={phaseOverlayBandStyles({ color: phase.color })}
            style={{
              left: labelWidth + geometry.left,
              width: geometry.width,
            }}
          />
        );
      })}
    </>
  );
}
