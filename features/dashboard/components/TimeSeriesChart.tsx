"use client";

import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact, formatInt } from "@/lib/format";
import { useHourFormat } from "@/lib/hour-format";
import { formatDateTime, formatTime } from "@/lib/time";
import type { Drop, SeriesPoint } from "../types/metrics";
import { Card, LegendKey, TooltipBox } from "./Card";
import { AXIS_TICK, COLORS } from "./chartTheme";

type Props = { series: SeriesPoint[]; drops: Drop[] };
type Row = SeriesPoint & { range: [number, number] | null };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// Ambas mitades de la gráfica (eje fijo y área con scroll) deben compartir estas medidas para alinearse.
const MARGIN = { top: 8, bottom: 0 };
const X_AXIS_HEIGHT = 30;
const Y_AXIS_WIDTH = 56;

/** Marcas "redondas" del eje Y (paso 1, 2, 2,5 o 5 por potencia de 10), unas 4 divisiones. */
function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  const ticks: number[] = [];
  for (let v = 0; v < max + step; v += step) ticks.push(v);
  return ticks;
}

export function TimeSeriesChart({ series, drops }: Props) {
  const hf = useHourFormat();
  // La banda mín-máx se dibuja como un Area de rango; null corta la banda en los huecos.
  const data: Row[] = series.map((p) => ({ ...p, range: p.min !== null && p.max !== null ? [p.min, p.max] : null }));
  const isHourly = series.length > 1 && series[1].ts - series[0].ts >= HOUR;
  const bucket = isHourly ? HOUR : 60_000;
  const first = series[0]?.ts ?? 0;
  const last = series[series.length - 1]?.ts ?? 0;
  const spansDays = last - first > DAY;

  const yTicks = niceTicks(Math.max(0, ...series.map((p) => p.max ?? 0)));
  const yDomain: [number, number] = [0, yTicks[yTicks.length - 1]];

  // En rangos de varios días, una marca por medianoche de Colombia (05:00 UTC) evita etiquetas repetidas.
  const dayTicks: number[] = [];
  if (spansDays) {
    for (let t = Math.ceil((first - 5 * HOUR) / DAY) * DAY + 5 * HOUR; t <= last; t += DAY) dayTicks.push(t);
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
      <p className="mb-2 text-cap2 text-neutral-50 sm:hidden">Desliza la gráfica hacia los lados para ver todo el periodo.</p>
      <div className="flex h-80 sm:h-72">
        {/* Eje Y fijo: una gráfica sin datos visibles que solo dibuja el eje, fuera del área con scroll. */}
        <div className="h-full shrink-0" style={{ width: Y_AXIS_WIDTH }} aria-hidden>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ ...MARGIN, left: 0, right: 0 }}>
              <XAxis dataKey="ts" type="number" domain={["dataMin", "dataMax"]} height={X_AXIS_HEIGHT} tick={false} axisLine={false} />
              <YAxis
                domain={yDomain}
                ticks={yTicks}
                tickFormatter={(v: number) => formatCompact(v)}
                tick={AXIS_TICK}
                stroke={COLORS.axis}
                width={Y_AXIS_WIDTH}
              />
              {/* Recharts no dibuja ejes en una gráfica sin series: esta línea invisible lo activa. */}
              <Line dataKey="avg" stroke="transparent" dot={false} activeDot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="-mr-4 min-w-0 flex-1 overflow-x-auto pr-4 sm:mr-0 sm:pr-0">
          <div className="h-full min-w-[700px] sm:min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ ...MARGIN, left: 0, right: 12 }}>
                <CartesianGrid vertical={false} stroke={COLORS.grid} />
                <XAxis
                  dataKey="ts"
                  type="number"
                  scale="time"
                  domain={["dataMin", "dataMax"]}
                  ticks={spansDays ? dayTicks : undefined}
                  tickFormatter={(t: number) => (spansDays ? formatDateTime(t).slice(0, 6) : formatTime(t, hf))}
                  tick={AXIS_TICK}
                  stroke={COLORS.axis}
                  height={X_AXIS_HEIGHT}
                  minTickGap={32}
                />
                <YAxis domain={yDomain} ticks={yTicks} hide />
                <Tooltip
                  content={({ active, payload }) => {
                    const row = payload?.[0]?.payload as Row | undefined;
                    if (!active || !row || row.avg === null) return null;
                    return (
                      <TooltipBox
                        title={formatDateTime(row.ts, hf)}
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
                  <ReferenceDot key={d.key} x={d.x} y={d.y} r={5} fill={COLORS.critical} stroke={COLORS.surface} strokeWidth={2} />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Card>
  );
}
