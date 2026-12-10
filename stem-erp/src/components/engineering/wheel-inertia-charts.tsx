"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import {
  buildInertiaComparisonData,
  type WheelInertiaPoint,
} from "@/lib/engineering-wheel-metrics";
import type { EngineeringWheelDTO } from "@/types/engineering";
import { comparatorStyles, ENGINEERING_SERIES_COLORS } from "./wheel-styles";

export interface WheelInertiaChartsProps {
  wheels: EngineeringWheelDTO[];
}

interface ScatterTooltipPayloadItem {
  payload?: WheelInertiaPoint & { color: string };
}

function InertiaScatterTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ScatterTooltipPayloadItem[];
}) {
  const item = payload?.[0]?.payload;
  if (!active || !item) {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground shadow-sm">
      <p className="font-semibold text-foreground">{item.name}</p>
      <p className="mt-1 tabular-nums text-muted-foreground">
        Inércia:{" "}
        <span className="font-medium text-foreground">
          {item.momentOfInertiaGmm2.toLocaleString("pt-BR")} g·mm²
        </span>
      </p>
      <p className="tabular-nums text-muted-foreground">
        Peso:{" "}
        <span className="font-medium text-foreground">
          {item.weightGrams.toLocaleString("pt-BR")} g
        </span>
      </p>
    </div>
  );
}

export function WheelInertiaCharts({ wheels }: WheelInertiaChartsProps) {
  const styles = comparatorStyles();

  const inertiaData = buildInertiaComparisonData(wheels).map((point) => ({
    ...point,
    color:
      ENGINEERING_SERIES_COLORS[
        point.colorIndex % ENGINEERING_SERIES_COLORS.length
      ],
  }));

  if (inertiaData.length === 0) {
    return (
      <div className={styles.chartCard()}>
        <h3 className={styles.chartTitle()}>Momento de Inércia (g·mm²)</h3>
        <p className="py-8 text-center text-xs text-muted-foreground">
          Nenhuma roda selecionada possui momento de inércia cadastrado.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.chartGrid()}>
      <div className={styles.chartCard()}>
        <h3 className={styles.chartTitle()}>Momento de Inércia (g·mm²)</h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={inertiaData}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                opacity={0.5}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                stroke="var(--border)"
              />
              <YAxis
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                stroke="var(--border)"
              />
              <Tooltip
                formatter={(value) => [
                  `${Number(value).toLocaleString("pt-BR")} g·mm²`,
                  "Momento de Inércia",
                ]}
                contentStyle={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  borderRadius: "0.75rem",
                  color: "var(--foreground)",
                  fontSize: "12px",
                }}
              />
              <Bar
                dataKey="momentOfInertiaGmm2"
                name="Momento de Inércia (g·mm²)"
                radius={[6, 6, 0, 0]}
              >
                {inertiaData.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={styles.chartCard()}>
        <h3 className={styles.chartTitle()}>
          Peso (g) × Momento de Inércia (g·mm²)
        </h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                opacity={0.5}
              />
              <XAxis
                type="number"
                dataKey="weightGrams"
                name="Peso"
                unit=" g"
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                stroke="var(--border)"
              />
              <YAxis
                type="number"
                dataKey="momentOfInertiaGmm2"
                name="Inércia"
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                stroke="var(--border)"
              />
              <ZAxis range={[90, 90]} />
              <Tooltip
                cursor={{ strokeDasharray: "3 3", stroke: "var(--border)" }}
                content={<InertiaScatterTooltip />}
              />
              <Scatter data={inertiaData} name="Rodas">
                {inertiaData.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
