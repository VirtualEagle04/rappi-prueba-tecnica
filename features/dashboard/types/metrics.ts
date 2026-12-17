// Solo tipos: el import se borra al compilar, así que no arrastra `fs` al navegador.
import type { DailyStat, Drop, Gap, HourlyPoint, SeriesPoint, Summary } from "@/lib/data";

export type { DailyStat, Drop, Gap, HourlyPoint, SeriesPoint, Summary };

export type MetricsResponse = {
  bounds: { from: number; to: number } | null;
  threshold: number;
  summary: Summary | null;
  series: SeriesPoint[];
  hourly: HourlyPoint[];
  daily: DailyStat[];
  drops: Drop[];
  gaps: Gap[];
};

/** Filtros del dashboard. Fechas como ISO con offset -05:00; undefined = sin límite. */
export type MetricsQuery = {
  from?: string;
  to?: string;
  threshold: number;
};
