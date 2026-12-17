"use client";

import { useState } from "react";
import { formatCompact, formatInt } from "@/lib/format";
import { useHourFormat } from "@/lib/hour-format";
import { formatDay, formatHourRange, formatHourTick } from "@/lib/time";
import type { DayHourRow } from "../types/metrics";
import { Card } from "./Card";
import { HEAT_SCALE, NO_DATA_FILL } from "./chartTheme";

type Cell = { day: string; hour: number; value: number | null };

const HOUR_TICKS = [0, 6, 12, 18];

/** Escala secuencial por tramos iguales entre 0 y el máximo del rango. */
function bucket(value: number, max: number): number {
  if (max <= 0) return 0;
  return Math.min(HEAT_SCALE.length - 1, Math.floor((value / max) * HEAT_SCALE.length));
}

export function DayHourHeatmap({ rows }: { rows: DayHourRow[] }) {
  const hf = useHourFormat();
  const [active, setActive] = useState<Cell | null>(null);
  const max = Math.max(0, ...rows.flatMap((r) => r.hours.map((v) => v ?? 0)));

  return (
    <Card
      title="Mapa de calor por día y hora"
      subtitle="Promedio de tiendas visibles en cada hora. Una celda fuera de tono marca una hora que rompió el patrón."
    >
      <div className="flex flex-col gap-3" onPointerLeave={() => setActive(null)}>
        <div className="grid grid-cols-[3.25rem_repeat(24,minmax(0,1fr))] gap-[2px]">
          {rows.map((row) => (
            <div key={row.day} className="contents">
              <span className="pr-2 text-right text-cap2 leading-5 text-neutral-80">{formatDay(row.day)}</span>
              {row.hours.map((value, hour) => {
                const isActive = active?.day === row.day && active.hour === hour;
                return (
                  <div
                    key={hour}
                    onPointerEnter={() => setActive({ day: row.day, hour, value })}
                    onPointerDown={() => setActive({ day: row.day, hour, value })}
                    className={`h-5 rounded-[3px] ${isActive ? "ring-2 ring-neutral-100" : ""}`}
                    style={{ background: value === null ? NO_DATA_FILL : HEAT_SCALE[bucket(value, max)] }}
                  />
                );
              })}
            </div>
          ))}
          <span />
          {Array.from({ length: 24 }, (_, hour) => (
            <span key={hour} className="whitespace-nowrap pt-1 text-cap2 text-neutral-80">
              {HOUR_TICKS.includes(hour) ? formatHourTick(hour, hf) : ""}
            </span>
          ))}
        </div>

        <p className="min-h-5 text-cap1 tabular-nums text-black" aria-live="polite">
          {active ? (
            <>
              <span className="font-bold">
                {formatDay(active.day)}, {formatHourRange(active.hour, hf)}
              </span>
              {": "}
              {active.value === null ? "sin datos" : `${formatInt(active.value)} tiendas en promedio`}
            </>
          ) : (
            <span className="text-neutral-50">Pasa el cursor o toca una celda para ver su valor.</span>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-cap2 text-neutral-80">
          <div className="flex items-center gap-2">
            <span>0</span>
            <div className="flex gap-[2px]" aria-hidden>
              {HEAT_SCALE.map((c) => (
                <span key={c} className="h-3 w-5 rounded-[3px]" style={{ background: c }} />
              ))}
            </div>
            <span>{formatCompact(max)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-5 rounded-[3px]" style={{ background: NO_DATA_FILL }} aria-hidden />
            <span>Sin datos</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
