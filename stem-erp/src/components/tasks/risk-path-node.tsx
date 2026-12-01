"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { tv } from "tailwind-variants";

export interface RiskPathFlowNodeData extends Record<string, unknown> {
  kind: "start" | "task";
  title: string;
  durationLabel: string | null;
  isHighlighted: boolean;
}

export type RiskPathFlowNode = Node<RiskPathFlowNodeData, "riskPathNode">;

const riskPathNodeStyles = tv({
  slots: {
    frame:
      "relative flex flex-col items-center justify-center text-center px-3.5 py-2 transition-shadow select-none",
    title: "text-xs font-semibold leading-tight line-clamp-2",
    duration: "mt-0.5 text-[11px] font-medium leading-tight opacity-90",
  },
  variants: {
    highlighted: {
      true: {
        frame:
          "bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/30",
      },
      false: {
        frame: "bg-card text-foreground shadow-2xs ring-1 ring-border",
      },
    },
    kind: {
      start: {
        frame: "w-[132px] min-h-[60px]",
        title: "text-xs font-bold tracking-wide uppercase",
      },
      task: {
        frame: "w-[196px] min-h-[68px]",
      },
    },
  },
});

const CHAMFER_CLIP =
  "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))";

export function RiskPathNode({ data }: NodeProps<RiskPathFlowNode>) {
  const styles = riskPathNodeStyles({
    highlighted: data.isHighlighted,
    kind: data.kind,
  });

  return (
    <div className="relative">
      {data.kind === "task" && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-2 !w-2 !border-border !bg-muted-foreground"
        />
      )}

      <div
        className={styles.frame()}
        style={{ clipPath: CHAMFER_CLIP }}
      >
        <span className={styles.title()}>{data.title}</span>
        {data.durationLabel && (
          <span className={styles.duration()}>{data.durationLabel}</span>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-border !bg-muted-foreground"
      />
    </div>
  );
}
