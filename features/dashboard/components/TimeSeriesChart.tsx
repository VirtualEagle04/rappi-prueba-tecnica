"use client";

import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact, formatInt } from "@/lib/format";
import { formatDateTime, formatTime } from "@/lib/time";
import type { Drop, SeriesPoint } from "../types/metrics";
import { Card, LegendKey, TooltipBox } from "./Card";
import { AXIS_TICK, COLORS } from "./chartTheme";

type Props = { series: SeriesPoint[]; drops: Drop[] };
type Row = SeriesPoint & { range: [number, number] | null };

export function TimeSeriesChart({ series, drops }: Props) {
  // La banda mín-máx se dibuja como un Area de rango; null corta la banda en los huecos.
  const data: Row[] = series.map((p) => ({ ...p, range: p.min !== null && p.max !== null ? [p.min, p.max] : null }));
  const isHourly = series.length > 1 && series[1].ts - series[0].ts >= 3_600_000;
  const bucket = isHourly ? 3_600_000 : 60_000;
  const first = series[0]?.ts ?? 0;
  const last = series[series.length - 1]?.ts ?? 0;
  const spansDays = last - first > 24 * 3_600_000;
  // En rangos de varios días, una marca por medianoche de Colombia (05:00 UTC) evita etiquetas repetidas.
  const dayTicks: number[] = [];
  if (spansDays) {
    for (let t = Math.ceil((first - 5 * 3_600_000) / 86_400_000) * 86_400_000 + 5 * 3_600_000; t <= last; t += 86_400_000) {
      dayTicks.push(t);
    }
  }
  // El punto de cada caída se dibuja sobre la línea (promedio del intervalo); el valor exacto está en la tabla.
  const dropDots = drops.flatMap((d) => {
    const t = Date.parse(d.start);
    const row = series.find((p) => p.avg !== null && t >= p.ts && t < p.ts + bucket);
    return row ? [{ key: d.start, x: row.ts, y: row.avg as number }] : [];
  });

  return (
    <Card
      title="Tiendas visibles en el tiempo"
      subtitle={`Promedio por ${isHourly ? "hora" : "minuto"}, con la banda entre mínimo y máximo. Los cortes son huecos sin datos.`}
      actions={
        <div className="flex flex-wrap gap-3">
          <LegendKey color={COLORS.series1} label="Promedio" />
          <LegendKey color={COLORS.series1} label="Rango mín. a máx." shape="band" />
          <LegendKey color={COLORS.critical} label="Caída" shape="dot" />
        </div>
      }
    >
      {/* En pantallas angostas la gráfica conserva un ancho legible y se desplaza horizontalmente. */}
      <p className="mb-2 text-xs text-zinc-500 sm:hidden">Desliza la gráfica hacia los lados para ver todo el periodo.</p>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="h-80 min-w-[760px] sm:h-72 sm:min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={COLORS.grid} />
            <XAxis
              dataKey="ts"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              ticks={spansDays ? dayTicks : undefined}
              tickFormatter={(t: number) => (spansDays ? formatDateTime(t).slice(0, 6) : formatTime(t))}
              tick={AXIS_TICK}
              stroke={COLORS.axis}
              minTickGap={32}
            />
            <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={AXIS_TICK} stroke={COLORS.axis} width={56} />
            <Tooltip
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as Row | undefined;
                if (!active || !row || row.avg === null) return null;
                return (
                  <TooltipBox
                    title={formatDateTime(row.ts)}
                    rows={[
                      { label: "Promedio", value: formatInt(row.avg), color: COLORS.series1 },
                      { label: "Mínimo", value: formatInt(row.min ?? 0) },
                      { label: "Máximo", value: formatInt(row.max ?? 0) },
                    ]}
                  />
                );
              }}
            />
            <Area dataKey="range" stroke="none" fill={COLORS.series1} fillOpacity={0.12} isAnimationActive={false} activeDot={false} />
            <Line dataKey="avg" stroke={COLORS.series1} strokeWidth={2} dot={false} isAnimationActive={false} />
            {dropDots.map((d) => (
              <ReferenceDot
                key={d.key}
                x={d.x}
                y={d.y}
                r={5}
                fill={COLORS.critical}
                stroke={COLORS.surface}
                strokeWidth={2}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      </div>
    </Card>
  );
}
