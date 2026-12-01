"use client";

import * as React from "react";
import {
  Background,
  BackgroundVariant,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Maximize2, Network, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RiskPathDiagramLayout } from "@/lib/risk-path-diagram-layout";
import {
  RiskPathNode,
  type RiskPathFlowNode,
} from "./risk-path-node";

const nodeTypes = {
  riskPathNode: RiskPathNode,
};

interface RiskPathCanvasProps {
  layout: RiskPathDiagramLayout;
  sectorLabel?: string;
}

const SCALE_X = 4.9;
const SCALE_Y = 4.4;

function RiskPathCanvasInner({ layout, sectorLabel }: RiskPathCanvasProps) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  const flowNodes = React.useMemo<RiskPathFlowNode[]>(
    () =>
      layout.nodes.map((node) => ({
        id: node.id,
        type: "riskPathNode",
        position: {
          x: Math.round((node.x - layout.canvas.x) * SCALE_X),
          y: Math.round((node.y - layout.canvas.y) * SCALE_Y),
        },
        data: {
          kind: node.kind,
          title: node.title,
          durationLabel: node.durationLabel,
          isHighlighted: node.isHighlighted,
        },
        draggable: false,
      })),
    [layout.canvas.x, layout.canvas.y, layout.nodes]
  );

  const flowEdges = React.useMemo<Edge[]>(
    () =>
      layout.edges.map((edge) => ({
        id: edge.id,
        source: edge.sourceId,
        target: edge.targetId,
        type: "smoothstep",
        pathOptions: {
          borderRadius: 8,
          offset: 20 + (edge.laneIndex % 6) * 16,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 16,
          height: 16,
          color: edge.isHighlighted ? "var(--primary)" : "var(--muted-foreground)",
        },
        style: {
          stroke: edge.isHighlighted ? "var(--primary)" : "var(--border)",
          strokeWidth: edge.isHighlighted ? 2.4 : 1.5,
        },
        zIndex: edge.isHighlighted ? 10 : 1,
      })),
    [layout.edges]
  );

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.16, duration: 200 });
    }, 30);
    return () => window.clearTimeout(timer);
  }, [fitView, layout.pathName, layout.nodes.length, sectorLabel]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Network className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
              {layout.pathName}
            </span>
          </div>
          {sectorLabel && (
            <span className="text-xs font-medium text-muted-foreground">
              Setor: {sectorLabel}
            </span>
          )}
          <span className="text-xs font-medium text-muted-foreground">
            {layout.totalPathDaysLabel}
          </span>
          <div className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-xs bg-primary" aria-hidden="true" />
              <span>Caminho de risco destacado</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-xs border border-border bg-card" aria-hidden="true" />
              <span>Demais atividades</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => void zoomIn({ duration: 150 })}
            aria-label="Aumentar zoom"
            title="Aumentar zoom"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => void zoomOut({ duration: 150 })}
            aria-label="Diminuir zoom"
            title="Diminuir zoom"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => void fitView({ padding: 0.16, duration: 200 })}
            aria-label="Enquadrar diagrama"
            title="Enquadrar diagrama"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="h-[460px] sm:h-[540px] w-full">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.16 }}
          minZoom={0.25}
          maxZoom={1.75}
          nodesConnectable={false}
          elementsSelectable={false}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={24} size={1.2} />
          <MiniMap
            pannable
            zoomable
            className="!rounded-xl !border !border-border !bg-card/90 backdrop-blur"
          />
        </ReactFlow>
      </div>
    </div>
  );
}

export function RiskPathCanvas({ layout, sectorLabel }: RiskPathCanvasProps) {
  return (
    <ReactFlowProvider>
      <RiskPathCanvasInner layout={layout} sectorLabel={sectorLabel} />
    </ReactFlowProvider>
  );
}
