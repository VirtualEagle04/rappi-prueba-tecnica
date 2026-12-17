"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LegendKey, TooltipBox } from "@/features/dashboard/components/Card";
import { AXIS_TICK, COLORS } from "@/features/dashboard/components/chartTheme";
import { formatCompact, formatInt } from "@/lib/format";
import { useHourFormat } from "@/lib/hour-format";
import { formatDateTime, formatDay, formatHour, formatHourRange, formatHourTick, formatTime } from "@/lib/time";
import type { ChartPayload } from "../types";

// Tonos de la escala Rappi validados para 5 series (CVD ΔE >= 15,3). Leyenda y tooltip compensan el contraste bajo.
const DAY_COLORS = ["#1662E5", "#FE8F10", "#28B2AB", "#643DE2", "#FF529A"];
const MARGIN = { top: 8, right: 8, bottom: 0, left: 0 };
const yAxis = <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={AXIS_TICK} stroke={COLORS.axis} width={44} />;

function SerieChart({ chart }: { chart: Extract<ChartPayload, { tipo: "serie" }> }) {
  const hf = useHourFormat();
  const bucket = chart.intervalo === "hora" ? 3_600_000 : 60_000;
  const spansDays = chart.puntos.length > 1 && chart.puntos[chart.puntos.length - 1].ts - chart.puntos[0].ts > 86_400_000;
  const dots = chart.caidas.flatMap((c) => {
    const p = chart.puntos.find((q) => q.avg !== null && c.ts >= q.ts && c.ts < q.ts + bucket);
    return p ? [{ x: p.ts, y: p.avg as number }] : [];
  });
  return (
    <LineChart data={chart.puntos} margin={MARGIN}>
      <CartesianGrid vertical={false} stroke={COLORS.grid} />
      <XAxis
        dataKey="ts"
        type="number"
        scale="time"
        domain={["dataMin", "dataMax"]}
        tickFormatter={(t: number) => (spansDays ? formatDateTime(t).slice(0, 6) : formatTime(t, hf))}
        tick={AXIS_TICK}
        stroke={COLORS.axis}
        minTickGap={24}
      />
      {yAxis}
      <Tooltip
        content={({ active, payload }) => {
          const row = payload?.[0]?.payload as (typeof chart.puntos)[number] | undefined;
          if (!active || !row || row.avg === null) return null;
          return <TooltipBox title={formatDateTime(row.ts, hf)} rows={[{ label: "Promedio", value: formatInt(row.avg), color: COLORS.series1 }]} />;
        }}
      />
      <Line dataKey="avg" stroke={COLORS.series1} strokeWidth={2} dot={false} isAnimationActive={false} />
      {dots.map((d) => (
        <ReferenceDot key={d.x} x={d.x} y={d.y} r={4} fill={COLORS.critical} stroke="#fff" strokeWidth={2} />
      ))}
    </LineChart>
  );
}

function PerfilChart({ chart }: { chart: Extract<ChartPayload, { tipo: "perfil_horario" }> }) {
  const hf = useHourFormat();
  return (
    <BarChart data={chart.horas} margin={MARGIN}>
      <CartesianGrid vertical={false} stroke={COLORS.grid} />
      <XAxis dataKey="hour" tickFormatter={(h: number) => formatHourTick(h, hf)} tick={AXIS_TICK} stroke={COLORS.axis} interval={3} />
      {yAxis}
      <Tooltip
        cursor={{ fill: "rgba(0,0,0,0.04)" }}
        content={({ active, payload }) => {
          const row = payload?.[0]?.payload as (typeof chart.horas)[number] | undefined;
          if (!active || !row) return null;
          return (
            <TooltipBox
              title={formatHourRange(row.hour, hf)}
              rows={row.avg === null ? [{ label: "Sin datos", value: "" }] : [{ label: "Promedio", value: formatInt(row.avg), color: COLORS.series1 }]}
            />
          );
        }}
      />
      <Bar dataKey="avg" fill={COLORS.series1} radius={[4, 4, 0, 0]} maxBarSize={16} isAnimationActive={false} />
    </BarChart>
  );
}

function CompararChart({ chart }: { chart: Extract<ChartPayload, { tipo: "comparar_dias" }> }) {
  const hf = useHourFormat();
  return (
    <LineChart data={chart.filas} margin={MARGIN}>
      <CartesianGrid vertical={false} stroke={COLORS.grid} />
      <XAxis dataKey="hour" tickFormatter={(h: number) => formatHourTick(h, hf)} tick={AXIS_TICK} stroke={COLORS.axis} interval={3} />
      {yAxis}
      <Tooltip
        content={({ active, payload, label }) => {
          if (!active || !payload?.length) return null;
          return (
            <TooltipBox
              title={formatHour(Number(label), hf)}
              rows={chart.dias.map((d, i) => {
                const v = payload.find((p) => p.dataKey === d)?.value;
                return { label: formatDay(d), value: typeof v === "number" ? formatInt(v) : "Sin datos", color: DAY_COLORS[i] };
              })}
            />
          );
        }}
      />
      {chart.dias.map((d, i) => (
        <Line key={d} dataKey={d} stroke={DAY_COLORS[i]} strokeWidth={2} dot={false} isAnimationActive={false} />
      ))}
    </LineChart>
  );
}

function CaidasChart({ chart }: { chart: Extract<ChartPayload, { tipo: "caidas_por_dia" }> }) {
  return (
    <BarChart data={chart.filas} margin={MARGIN}>
      <CartesianGrid vertical={false} stroke={COLORS.grid} />
      <XAxis dataKey="day" tickFormatter={formatDay} tick={AXIS_TICK} stroke={COLORS.axis} minTickGap={8} />
      <YAxis allowDecimals={false} tick={AXIS_TICK} stroke={COLORS.axis} width={28} />
      <Tooltip
        cursor={{ fill: "rgba(0,0,0,0.04)" }}
        content={({ active, payload }) => {
          const row = payload?.[0]?.payload as (typeof chart.filas)[number] | undefined;
          if (!active || !row) return null;
          return <TooltipBox title={formatDay(row.day)} rows={[{ label: "Caídas", value: String(row.caidas), color: COLORS.critical }]} />;
        }}
      />
      <Bar dataKey="caidas" fill={COLORS.critical} radius={[4, 4, 0, 0]} maxBarSize={16} isAnimationActive={false} />
    </BarChart>
  );
}

export function ChatChart({ chart }: { chart: ChartPayload }) {
  return (
    <figure className="rounded-card bg-white p-3">
      <figcaption className="mb-2 text-cap2 font-bold text-black">{chart.titulo}</figcaption>
      {chart.tipo === "comparar_dias" && (
        <div className="mb-2 flex flex-wrap gap-3">
          {chart.dias.map((d, i) => (
            <LegendKey key={d} color={DAY_COLORS[i]} label={formatDay(d)} />
          ))}
        </div>
      )}
      {chart.tipo === "serie" && chart.caidas.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-3">
          <LegendKey color={COLORS.series1} label="Promedio" />
          <LegendKey color={COLORS.critical} label="Caída" shape="dot" />
        </div>
      )}
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chart.tipo === "serie" ? (
            <SerieChart chart={chart} />
          ) : chart.tipo === "perfil_horario" ? (
            <PerfilChart chart={chart} />
          ) : chart.tipo === "comparar_dias" ? (
            <CompararChart chart={chart} />
          ) : (
            <CaidasChart chart={chart} />
          )}
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
