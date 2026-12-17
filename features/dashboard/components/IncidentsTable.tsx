"use client";

import { useState } from "react";
import { formatDuration, formatInt, formatPct } from "@/lib/format";
import { formatDateTime, formatDay, formatTime } from "@/lib/time";
import type { DailyStat, Drop, Gap } from "../types/metrics";
import { Card } from "./Card";

type Tab = "drops" | "gaps" | "days";
type Props = { drops: Drop[]; gaps: Gap[]; daily: DailyStat[]; threshold: number };

const TABS: { id: Tab; label: string; active: string }[] = [
  { id: "drops", label: "Caídas", active: "bg-red-600 text-white" },
  { id: "gaps", label: "Huecos", active: "bg-violet-600 text-white" },
  { id: "days", label: "Días", active: "bg-blue-600 text-white" },
];

const th = "px-3 py-2 text-left text-xs font-medium text-zinc-500";
const td = "px-3 py-2 tabular-nums text-zinc-800";

function Empty({ text }: { text: string }) {
  return <p className="px-3 py-8 text-center text-sm text-zinc-500">{text}</p>;
}

export function IncidentsTable({ drops, gaps, daily, threshold }: Props) {
  const [tab, setTab] = useState<Tab>("drops");
  const counts: Record<Tab, number> = { drops: drops.length, gaps: gaps.length, days: daily.length };
  const subtitles: Record<Tab, string> = {
    drops: `Bajadas de ${formatInt(threshold)} tiendas o más entre mediciones seguidas, agrupadas por incidente.`,
    gaps: "Periodos de más de 1 minuto sin mediciones.",
    days: "Pico, promedio y mínimo de cada día del rango.",
  };

  return (
    <Card
      title="Detalle"
      subtitle={subtitles[tab]}
      actions={
        <div className="flex gap-2" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                tab === t.id ? t.active : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              {t.label} ({counts[t.id]})
            </button>
          ))}
        </div>
      }
    >
      <div className="max-h-80 overflow-auto">
        {tab === "drops" &&
          (drops.length === 0 ? (
            <Empty text="No hay caídas con este umbral en el rango seleccionado." />
          ) : (
            <table className="w-full min-w-[560px] text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-black/10">
                  <th className={th}>Inicio</th>
                  <th className={th}>Fin</th>
                  <th className={`${th} text-right`}>Antes</th>
                  <th className={`${th} text-right`}>Después</th>
                  <th className={`${th} text-right`}>Caída</th>
                </tr>
              </thead>
              <tbody>
                {drops.map((d) => (
                  <tr key={d.start} className="border-b border-black/5">
                    <td className={td}>{formatDateTime(Date.parse(d.start))}</td>
                    <td className={td}>{formatTime(Date.parse(d.end))}</td>
                    <td className={`${td} text-right`}>{formatInt(d.before)}</td>
                    <td className={`${td} text-right`}>{formatInt(d.after)}</td>
                    <td className={`${td} text-right font-medium text-red-700`}>
                      -{formatInt(d.drop)} ({formatPct(d.pct)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {tab === "gaps" &&
          (gaps.length === 0 ? (
            <Empty text="No hay huecos en el rango seleccionado." />
          ) : (
            <table className="w-full min-w-[420px] text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-black/10">
                  <th className={th}>Último dato</th>
                  <th className={th}>Siguiente dato</th>
                  <th className={`${th} text-right`}>Duración</th>
                </tr>
              </thead>
              <tbody>
                {gaps.map((g) => (
                  <tr key={g.from} className="border-b border-black/5">
                    <td className={td}>{formatDateTime(Date.parse(g.from))}</td>
                    <td className={td}>{formatDateTime(Date.parse(g.to))}</td>
                    <td className={`${td} text-right`}>{formatDuration(g.minutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {tab === "days" &&
          (daily.length === 0 ? (
            <Empty text="No hay datos en el rango seleccionado." />
          ) : (
            <table className="w-full min-w-[560px] text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-black/10">
                  <th className={th}>Día</th>
                  <th className={`${th} text-right`}>Pico</th>
                  <th className={th}>Hora del pico</th>
                  <th className={`${th} text-right`}>Promedio</th>
                  <th className={`${th} text-right`}>Mínimo</th>
                  <th className={`${th} text-right`}>Mediciones</th>
                </tr>
              </thead>
              <tbody>
                {daily.map((d) => (
                  <tr key={d.day} className="border-b border-black/5">
                    <td className={td}>{formatDay(d.day)}</td>
                    <td className={`${td} text-right`}>{formatInt(d.peak)}</td>
                    <td className={td}>{formatTime(Date.parse(d.peakAt))}</td>
                    <td className={`${td} text-right`}>{formatInt(d.avg)}</td>
                    <td className={`${td} text-right`}>{formatInt(d.min)}</td>
                    <td className={`${td} text-right`}>{formatInt(d.points)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
      </div>
    </Card>
  );
}
