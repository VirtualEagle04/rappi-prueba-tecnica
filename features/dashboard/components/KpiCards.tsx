import { formatCompact, formatInt } from "@/lib/format";
import { useHourFormat } from "@/lib/hour-format";
import { formatDateTime, formatHour, formatHourTick } from "@/lib/time";
import type { HourlyPoint, Summary } from "../types/metrics";

type Props = { summary: Summary; hourly: HourlyPoint[]; drops: number; threshold: number };

function peakHour(hourly: HourlyPoint[]): HourlyPoint | null {
  return hourly.reduce<HourlyPoint | null>((best, h) => (h.avg !== null && (!best || h.avg > (best.avg ?? 0)) ? h : best), null);
}

// Fondos de tinte claro al estilo de las tarjetas de categoría de Rappi; el texto queda en negro / neutral-80.
function Tile({ label, value, detail, bg }: { label: string; value: string; detail: string; bg: string }) {
  return (
    <div className={`rounded-card p-4 ${bg}`}>
      <p className="text-cap1 font-medium text-neutral-80">{label}</p>
      <p className="mt-1 text-huge font-bold text-black">{value}</p>
      <p className="mt-1 text-cap2 text-neutral-80">{detail}</p>
    </div>
  );
}

export function KpiCards({ summary, hourly, drops, threshold }: Props) {
  const hf = useHourFormat();
  const busiest = peakHour(hourly);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <Tile
        label="Pico"
        value={formatCompact(summary.peak.value)}
        detail={`${formatInt(summary.peak.value)} el ${formatDateTime(Date.parse(summary.peak.at), hf)}`}
        bg="bg-cat-food"
      />
      <Tile
        label="Promedio"
        value={formatCompact(summary.average)}
        detail={`${formatInt(summary.points)} mediciones cada 10 s`}
        bg="bg-teal-10"
      />
      <Tile
        label="Mínimo"
        value={formatCompact(summary.min.value)}
        detail={`${formatInt(summary.min.value)} el ${formatDateTime(Date.parse(summary.min.at), hf)}`}
        bg="bg-purple-10"
      />
      <Tile
        label="Hora pico promedio"
        value={busiest ? hf === "12h" ? formatHourTick(busiest.hour, hf) : formatHour(busiest.hour, hf) : "Sin datos"}
        detail={busiest?.avg != null ? `Promedio de ${formatCompact(busiest.avg)} en esa hora` : "Sin datos"}
        bg="bg-yellow-10"
      />
      <Tile
        label="Caídas detectadas"
        value={String(drops)}
        detail={`Bajadas de ${formatCompact(threshold)} o más en 10 s`}
        bg="bg-red-10"
      />
    </div>
  );
}
