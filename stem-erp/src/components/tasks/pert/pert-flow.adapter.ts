import { MarkerType, type Edge, type Node } from "@xyflow/react";
import type { PertNetworkResult, PertTaskMetrics } from "@/lib/pert-engine";

export interface PertTaskNodeData extends Record<string, unknown> {
  metrics: PertTaskMetrics;
  dimmed: boolean;
  onSelect: (taskId: string) => void;
}

export type PertFlowNode = Node<PertTaskNodeData, "pertTask">;

export const PERT_FLOW_LAYOUT = {
  nodeWidth: 256,
  nodeHeight: 152,
  horizontalGap: 156,
  verticalGap: 68,
  baseEdgeOffset: 24,
  edgeOffsetStep: 20,
  edgeBorderRadius: 12,
} as const;

export function buildPertFlowGraph(
  network: PertNetworkResult,
  options: {
    highlightCriticalOnly: boolean;
    onSelectTask: (taskId: string) => void;
  },
): { nodes: PertFlowNode[]; edges: Edge[] } {
  if (network.hasCycle || network.nodes.length === 0) {
    return { nodes: [], edges: [] };
  }

  const levels = new Map<number, PertTaskMetrics[]>();
  const metricsById = new Map<string, PertTaskMetrics>();
  for (const item of network.nodes) {
    metricsById.set(item.task.id, item);
    const group = levels.get(item.level) ?? [];
    group.push(item);
    levels.set(item.level, group);
  }

  const maxColumnSize = Math.max(...[...levels.values()].map((group) => group.length));
  const totalHeight =
    maxColumnSize * (PERT_FLOW_LAYOUT.nodeHeight + PERT_FLOW_LAYOUT.verticalGap) -
    PERT_FLOW_LAYOUT.verticalGap;

  const nodes: PertFlowNode[] = [];
  const nodeYById = new Map<string, number>();
  const sortedLevels = [...levels.keys()].sort((a, b) => a - b);

  const getPredecessorBarycenter = (item: PertTaskMetrics): number => {
    const predYs = item.predecessorIds
      .map((id) => nodeYById.get(id))
      .filter((y): y is number => y !== undefined);
    if (predYs.length === 0) return Number.POSITIVE_INFINITY;
    return predYs.reduce((acc, y) => acc + y, 0) / predYs.length;
  };

  for (const level of sortedLevels) {
    const group = [...(levels.get(level) ?? [])].sort((a, b) => {
      if (a.isCritical !== b.isCritical) return a.isCritical ? -1 : 1;
      const baryA = getPredecessorBarycenter(a);
      const baryB = getPredecessorBarycenter(b);
      if (baryA !== baryB) return baryA - baryB;
      if (a.earlyStart !== b.earlyStart) return a.earlyStart - b.earlyStart;
      return a.task.title.localeCompare(b.task.title, "pt-BR");
    });

    const columnHeight =
      group.length * (PERT_FLOW_LAYOUT.nodeHeight + PERT_FLOW_LAYOUT.verticalGap) -
      PERT_FLOW_LAYOUT.verticalGap;
    const offsetY = Math.max(0, (totalHeight - columnHeight) / 2);

    group.forEach((metrics, rowIndex) => {
      const y = offsetY + rowIndex * (PERT_FLOW_LAYOUT.nodeHeight + PERT_FLOW_LAYOUT.verticalGap);
      nodeYById.set(metrics.task.id, y);
      nodes.push({
        id: metrics.task.id,
        type: "pertTask",
        position: {
          x: level * (PERT_FLOW_LAYOUT.nodeWidth + PERT_FLOW_LAYOUT.horizontalGap),
          y,
        },
        data: {
          metrics,
          dimmed: options.highlightCriticalOnly && !metrics.isCritical,
          onSelect: options.onSelectTask,
        },
      });
    });
  }

  // Agrupa arestas por corredor de colunas para escalonar o offset horizontal e evitar sobreposição
  const corridorCounts = new Map<string, number>();
  const sortedEdges = [...network.edges].sort((a, b) => {
    if (a.isCritical !== b.isCritical) return a.isCritical ? -1 : 1;
    const ay = nodeYById.get(a.predecessorId) ?? 0;
    const by = nodeYById.get(b.predecessorId) ?? 0;
    if (ay !== by) return ay - by;
    return (nodeYById.get(a.successorId) ?? 0) - (nodeYById.get(b.successorId) ?? 0);
  });

  const edges: Edge[] = sortedEdges.map((edge) => {
    const dimmed = options.highlightCriticalOnly && !edge.isCritical;
    const srcLevel = metricsById.get(edge.predecessorId)?.level ?? 0;
    const tgtLevel = metricsById.get(edge.successorId)?.level ?? srcLevel + 1;
    const corridorKey = `${srcLevel}->${tgtLevel}`;
    const laneIndex = corridorCounts.get(corridorKey) ?? 0;
    corridorCounts.set(corridorKey, laneIndex + 1);

    const maxLanesInCorridor = 5;
    const laneSlot = laneIndex % maxLanesInCorridor;
    const offset = PERT_FLOW_LAYOUT.baseEdgeOffset + laneSlot * PERT_FLOW_LAYOUT.edgeOffsetStep;

    return {
      id: edge.id,
      source: edge.predecessorId,
      target: edge.successorId,
      type: "smoothstep",
      animated: edge.isCritical,
      zIndex: edge.isCritical ? 30 : 10,
      pathOptions: {
        offset,
        borderRadius: PERT_FLOW_LAYOUT.edgeBorderRadius,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: edge.isCritical ? 20 : 16,
        height: edge.isCritical ? 20 : 16,
        color: edge.isCritical ? "var(--destructive)" : "var(--muted-foreground)",
      },
      style: {
        stroke: edge.isCritical ? "var(--destructive)" : "var(--border)",
        strokeWidth: edge.isCritical ? 3 : 1.75,
        opacity: dimmed ? 0.14 : edge.isCritical ? 1 : 0.78,
      },
    };
  });

  return { nodes, edges };
}
