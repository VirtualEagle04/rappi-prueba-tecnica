"use client";

import { useState } from "react";
import { formatDuration, formatInt, formatPct } from "@/lib/format";
import { useHourFormat } from "@/lib/hour-format";
import { formatDateTime, formatDay, formatTime } from "@/lib/time";
import type { DailyStat, Drop, Gap } from "../types/metrics";
import { Badge, Card } from "./Card";

type Tab = "drops" | "gaps" | "days";
type Props = { drops: Drop[]; gaps: Gap[]; daily: DailyStat[]; threshold: number };

const TABS: { id: Tab; label: string; active: string }[] = [
  { id: "drops", label: "Caídas", active: "bg-red-10 text-red-70 ring-2 ring-red-50" },
  { id: "gaps", label: "Huecos", active: "bg-purple-10 text-purple-70 ring-2 ring-purple-70" },
  { id: "days", label: "Días", active: "bg-bluesky-10 text-bluesky-80 ring-2 ring-bluesky-50" },
];

const th = "px-3 py-2 text-left text-label font-bold uppercase tracking-[0.12em] text-neutral-50";
const td = "px-3 py-2.5 text-cap1 tabular-nums text-black";

function Empty({ text }: { text: string }) {
  return <p className="px-3 py-8 text-center text-cap1 text-neutral-80">{text}</p>;
}

export function IncidentsTable({ drops, gaps, daily, threshold }: Props) {
  const hf = useHourFormat();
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
        <div className="flex flex-wrap gap-2" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-2 text-cap1 font-bold transition ${
                tab === t.id ? t.active : "bg-white text-neutral-80 hover:bg-neutral-20"
              }`}
            >
              {t.label} ({counts[t.id]})
            </button>
          ))}
        </div>
      }
    >
      <div className="max-h-80 overflow-auto rounded-xl bg-white">
        {tab === "drops" &&
          (drops.length === 0 ? (
            <Empty text="No hay caídas con este umbral en el rango seleccionado." />
          ) : (
            <table className="w-full min-w-[560px]">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-neutral-20">
                  <th className={th}>Inicio</th>
                  <th className={th}>Fin</th>
                  <th className={`${th} text-right`}>Antes</th>
                  <th className={`${th} text-right`}>Después</th>
                  <th className={`${th} text-right`}>Caída</th>
                </tr>
              </thead>
              <tbody>
                {drops.map((d) => (
                  <tr key={d.start} className="border-b border-neutral-20 last:border-0">
                    <td className={td}>{formatDateTime(Date.parse(d.start), hf)}</td>
                    <td className={td}>{formatTime(Date.parse(d.end), hf)}</td>
                    <td className={`${td} text-right`}>{formatInt(d.before)}</td>
                    <td className={`${td} text-right`}>{formatInt(d.after)}</td>
                    <td className={`${td} text-right`}>
                      <span className="mr-2 font-bold">-{formatInt(d.drop)}</span>
                      <Badge tone="red">-{formatPct(d.pct)}</Badge>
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
            <table className="w-full min-w-[420px]">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-neutral-20">
                  <th className={th}>Último dato</th>
                  <th className={th}>Siguiente dato</th>
                  <th className={`${th} text-right`}>Duración</th>
                </tr>
              </thead>
              <tbody>
                {gaps.map((g) => (
                  <tr key={g.from} className="border-b border-neutral-20 last:border-0">
                    <td className={td}>{formatDateTime(Date.parse(g.from), hf)}</td>
                    <td className={td}>{formatDateTime(Date.parse(g.to), hf)}</td>
                    <td className={`${td} text-right`}>
                      <Badge tone="purple">{formatDuration(g.minutes)}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {tab === "days" &&
          (daily.length === 0 ? (
            <Empty text="No hay datos en el rango seleccionado." />
          ) : (
            <table className="w-full min-w-[560px]">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-neutral-20">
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
                  <tr key={d.day} className="border-b border-neutral-20 last:border-0">
                    <td className={td}>{formatDay(d.day)}</td>
                    <td className={`${td} text-right`}>{formatInt(d.peak)}</td>
                    <td className={td}>{formatTime(Date.parse(d.peakAt), hf)}</td>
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
