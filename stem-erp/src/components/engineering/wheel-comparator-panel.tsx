"use client";

import * as React from "react";
import { ImageOff, Trophy, X } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import {
  buildComparisonChartData,
  computeComparisonHighlights,
} from "@/lib/engineering-wheel-metrics";
import type { EngineeringWheelDTO } from "@/types/engineering";
import {
  comparatorStyles,
  ENGINEERING_SERIES_COLORS,
  metricHighlightStyles,
} from "./wheel-styles";
import { WheelInertiaCharts } from "./wheel-inertia-charts";

export interface WheelComparatorPanelProps {
  wheels: EngineeringWheelDTO[];
  onRemoveWheel: (wheelId: string) => void;
  onClose: () => void;
}

function ComparatorPhoto({ src, alt }: { src: string; alt: string }) {
  const [hasError, setHasError] = React.useState(false);
  const styles = comparatorStyles();

  if (!src || hasError) {
    return (
      <div
        className="flex h-36 w-full items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground"
        aria-label="Imagem indisponível"
      >
        <ImageOff className="h-6 w-6" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
      className={styles.wheelPhoto()}
    />
  );
}

export function WheelComparatorPanel({
  wheels,
  onRemoveWheel,
  onClose,
}: WheelComparatorPanelProps) {
  const styles = comparatorStyles();

  const curveData = React.useMemo(
    () => buildComparisonChartData(wheels),
    [wheels]
  );

  const highlights = React.useMemo(
    () => computeComparisonHighlights(wheels),
    [wheels]
  );

  const barData = React.useMemo(
    () =>
      wheels.map((wheel, index) => ({
        id: wheel.id,
        name: wheel.name,
        weightGrams: wheel.weightGrams,
        diameterMm: wheel.diameterMm,
        peakRpm: wheel.peakRpm,
        decayRateRpmPerSec: wheel.decayRateRpmPerSec,
        color:
          ENGINEERING_SERIES_COLORS[index % ENGINEERING_SERIES_COLORS.length],
      })),
    [wheels]
  );

  return (
    <section
      aria-label="Comparador de versões de rodas"
      className={styles.section()}
    >
      <div className={styles.header()}>
        <div>
          <h2 className="text-base font-semibold text-foreground sm:text-lg">
            Comparativo de Rodas ({wheels.length})
          </h2>
          <p className="text-xs text-muted-foreground">
            Curvas de decaimento sobrepostas e comparação de especificações físicas.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          className="w-full sm:w-auto"
        >
          Fechar comparador
        </Button>
      </div>

      {/* Gráfico Principal: Curva de Decaimento (Tempo x RPM) */}
      <div className={styles.chartCard()}>
        <h3 className={styles.chartTitle()}>
          Curva de Decaimento — Tempo (s) × RPM
        </h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={curveData}
              margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                opacity={0.6}
              />
              <XAxis
                dataKey="timeSeconds"
                type="number"
                domain={["dataMin", "dataMax"]}
                unit="s"
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                stroke="var(--border)"
              />
              <YAxis
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                stroke="var(--border)"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  borderRadius: "0.75rem",
                  color: "var(--foreground)",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              {wheels.map((wheel, index) => (
                <Line
                  key={wheel.id}
                  type="monotone"
                  dataKey={wheel.id}
                  name={wheel.name}
                  stroke={
                    ENGINEERING_SERIES_COLORS[
                      index % ENGINEERING_SERIES_COLORS.length
                    ]
                  }
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Gráficos de Barras por Métrica */}
      <div className={styles.chartGrid()}>
        <div className={styles.chartCard()}>
          <h3 className={styles.chartTitle()}>RPM Máximo</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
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
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    color: "var(--foreground)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="peakRpm" name="RPM Máx" radius={[6, 6, 0, 0]}>
                  {barData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={styles.chartCard()}>
          <h3 className={styles.chartTitle()}>Taxa Média de Decaimento (RPM/s)</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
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
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    color: "var(--foreground)",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="decayRateRpmPerSec"
                  name="Decaimento (RPM/s)"
                  radius={[6, 6, 0, 0]}
                >
                  {barData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={styles.chartCard()}>
          <h3 className={styles.chartTitle()}>Peso da Roda (g)</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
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
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    color: "var(--foreground)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="weightGrams" name="Peso (g)" radius={[6, 6, 0, 0]}>
                  {barData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={styles.chartCard()}>
          <h3 className={styles.chartTitle()}>Diâmetro (mm)</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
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
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    color: "var(--foreground)",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="diameterMm"
                  name="Diâmetro (mm)"
                  radius={[6, 6, 0, 0]}
                >
                  {barData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Gráficos de Momento de Inércia */}
      <WheelInertiaCharts wheels={wheels} />

      {/* Resumo Lado a Lado */}
      <div className={styles.cardsGrid()}>
        {wheels.map((wheel) => {
          const isBestPeak = highlights.bestPeakRpmIds.includes(wheel.id);
          const isBestDecay = highlights.bestDecayIds.includes(wheel.id);
          const isBestWeight = highlights.bestWeightIds.includes(wheel.id);
          const isBestInertia = highlights.bestInertiaIds.includes(wheel.id);

          return (
            <article key={wheel.id} className={styles.wheelCard()}>
              <div className="flex items-start justify-between gap-2">
                <h4 className="truncate text-sm font-semibold text-foreground">
                  {wheel.name}
                </h4>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemoveWheel(wheel.id)}
                  aria-label={`Remover ${wheel.name} da comparação`}
                  className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>

              <ComparatorPhoto src={wheel.imageUrl} alt={wheel.name} />

              <div className="divide-y divide-border/60">
                <div className={styles.metricRow()}>
                  <span className="text-muted-foreground">RPM Máx</span>
                  <span className={metricHighlightStyles({ best: isBestPeak })}>
                    {isBestPeak && (
                      <Trophy
                        className="mr-1 inline h-3.5 w-3.5"
                        aria-label="Melhor RPM máximo"
                      />
                    )}
                    {wheel.peakRpm.toLocaleString("pt-BR")}
                  </span>
                </div>
                <div className={styles.metricRow()}>
                  <span className="text-muted-foreground">Decaimento</span>
                  <span
                    className={metricHighlightStyles({ best: isBestDecay })}
                  >
                    {isBestDecay && (
                      <Trophy
                        className="mr-1 inline h-3.5 w-3.5"
                        aria-label="Menor decaimento"
                      />
                    )}
                    {wheel.decayRateRpmPerSec.toLocaleString("pt-BR")} RPM/s
                  </span>
                </div>
                <div className={styles.metricRow()}>
                  <span className="text-muted-foreground">Peso</span>
                  <span
                    className={metricHighlightStyles({ best: isBestWeight })}
                  >
                    {isBestWeight && (
                      <Trophy
                        className="mr-1 inline h-3.5 w-3.5"
                        aria-label="Menor peso"
                      />
                    )}
                    {wheel.weightGrams.toLocaleString("pt-BR")} g
                  </span>
                </div>
                <div className={styles.metricRow()}>
                  <span className="text-muted-foreground">Diâmetro</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {wheel.diameterMm.toLocaleString("pt-BR")} mm
                  </span>
                </div>
                <div className={styles.metricRow()}>
                  <span className="text-muted-foreground">
                    Momento de Inércia
                  </span>
                  <span
                    className={metricHighlightStyles({ best: isBestInertia })}
                  >
                    {isBestInertia && (
                      <Trophy
                        className="mr-1 inline h-3.5 w-3.5"
                        aria-label="Menor momento de inércia"
                      />
                    )}
                    {wheel.momentOfInertiaGmm2 != null
                      ? `${wheel.momentOfInertiaGmm2.toLocaleString("pt-BR")} g·mm²`
                      : "—"}
                  </span>
                </div>
                <div className={styles.metricRow()}>
                  <span className="text-muted-foreground">Duração</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {wheel.spinDurationSec.toLocaleString("pt-BR")} s
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
