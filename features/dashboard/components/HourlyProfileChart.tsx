"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact, formatInt } from "@/lib/format";
import { useHourFormat } from "@/lib/hour-format";
import { formatHourRange, formatHourTick } from "@/lib/time";
import type { HourlyPoint } from "../types/metrics";
import { Card, TooltipBox } from "./Card";
import { AXIS_TICK, COLORS } from "./chartTheme";

export function HourlyProfileChart({ hourly }: { hourly: HourlyPoint[] }) {
  const hf = useHourFormat();
  return (
    <Card title="Día típico" subtitle="Promedio de tiendas visibles por hora del día. Sin datos entre la 1 y las 5.">
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={hourly} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={COLORS.grid} />
            <XAxis dataKey="hour" tickFormatter={(h: number) => formatHourTick(h, hf)} tick={AXIS_TICK} stroke={COLORS.axis} interval={hf === "12h" ? 2 : 1} />
            <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={AXIS_TICK} stroke={COLORS.axis} width={56} />
            <Tooltip
              cursor={{ fill: "rgba(0,0,0,0.04)" }}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as HourlyPoint | undefined;
                if (!active || !row) return null;
                return (
                  <TooltipBox
                    title={formatHourRange(row.hour, hf)}
                    rows={
                      row.avg === null
                        ? [{ label: "Sin datos", value: "" }]
                        : [
                            { label: "Promedio", value: formatInt(row.avg), color: COLORS.series1 },
                            { label: "Pico", value: formatInt(row.max ?? 0) },
                          ]
                    }
                  />
                );
              }}
            />
            <Bar dataKey="avg" fill={COLORS.series1} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
