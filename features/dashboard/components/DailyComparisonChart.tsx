"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact, formatInt } from "@/lib/format";
import { formatDay, formatTime } from "@/lib/time";
import type { DailyStat } from "../types/metrics";
import { Card, LegendKey, TooltipBox } from "./Card";
import { AXIS_TICK, COLORS } from "./chartTheme";

export function DailyComparisonChart({ daily }: { daily: DailyStat[] }) {
  return (
    <Card
      title="Comparación entre días"
      subtitle="Pico y promedio diario. El detalle está en la pestaña Días de la tabla."
      actions={
        <div className="flex flex-wrap gap-3">
          <LegendKey color={COLORS.series1} label="Pico" shape="box" />
          <LegendKey color={COLORS.series2} label="Promedio" shape="box" />
        </div>
      }
    >
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={daily} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke={COLORS.grid} />
            <XAxis dataKey="day" tickFormatter={formatDay} tick={AXIS_TICK} stroke={COLORS.axis} />
            <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={AXIS_TICK} stroke={COLORS.axis} width={56} />
            <Tooltip
              cursor={{ fill: "rgba(0,0,0,0.04)" }}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as DailyStat | undefined;
                if (!active || !row) return null;
                return (
                  <TooltipBox
                    title={formatDay(row.day)}
                    rows={[
                      { label: `Pico a las ${formatTime(Date.parse(row.peakAt))}`, value: formatInt(row.peak), color: COLORS.series1 },
                      { label: "Promedio", value: formatInt(row.avg), color: COLORS.series2 },
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="peak" fill={COLORS.series1} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            <Bar dataKey="avg" fill={COLORS.series2} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
