import { formatCompact, formatInt } from "@/lib/format";
import { formatDateTime } from "@/lib/time";
import type { HourlyPoint, Summary } from "../types/metrics";

type Props = { summary: Summary; hourly: HourlyPoint[]; drops: number; threshold: number };

function peakHour(hourly: HourlyPoint[]): HourlyPoint | null {
  return hourly.reduce<HourlyPoint | null>((best, h) => (h.avg !== null && (!best || h.avg > (best.avg ?? 0)) ? h : best), null);
}

function Tile({ label, value, detail, accent }: { label: string; value: string; detail: string; accent: string }) {
  return (
    <div className="rounded-xl border border-black/10 bg-white p-4">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent }} aria-hidden />
        <p className="text-sm text-zinc-500">{label}</p>
      </div>
      <p className="mt-2 text-3xl font-semibold text-zinc-900">{value}</p>
      <p className="mt-1 text-xs text-zinc-500">{detail}</p>
    </div>
  );
}

export function KpiCards({ summary, hourly, drops, threshold }: Props) {
  const busiest = peakHour(hourly);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <Tile
        label="Pico"
        value={formatCompact(summary.peak.value)}
        detail={`${formatInt(summary.peak.value)} el ${formatDateTime(Date.parse(summary.peak.at))}`}
        accent="#257de0"
      />
      <Tile
        label="Promedio"
        value={formatCompact(summary.average)}
        detail={`${formatInt(summary.points)} mediciones cada 10 s`}
        accent="#00b894"
      />
      <Tile
        label="Mínimo"
        value={formatCompact(summary.min.value)}
        detail={`${formatInt(summary.min.value)} el ${formatDateTime(Date.parse(summary.min.at))}`}
        accent="#6a4ce2"
      />
      <Tile
        label="Hora pico promedio"
        value={busiest ? `${busiest.hour}:00` : "Sin datos"}
        detail={busiest?.avg != null ? `Promedio de ${formatCompact(busiest.avg)} en esa hora` : "Sin datos"}
        accent="#f47230"
      />
      <Tile
        label="Caídas detectadas"
        value={String(drops)}
        detail={`Bajadas de ${formatCompact(threshold)} o más en 10 s`}
        accent="#dc3c3d"
      />
    </div>
  );
}
