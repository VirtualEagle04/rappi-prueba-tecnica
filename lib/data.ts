import fs from "node:fs";
import path from "node:path";
import { AppError } from "./errors";
import { HOUR_MS, MINUTE_MS, dayKey, hourOfDay, toColombiaIso } from "./time";

export { dayKey, hourOfDay, toColombiaIso } from "./time";

/** Un punto de la serie: `t` en epoch ms, `v` = tiendas visibles. */
export type Point = { t: number; v: number };

export type ParsedSeries = { points: Point[]; invalidRows: number };

export type Summary = {
  from: string;
  to: string;
  points: number;
  peak: { value: number; at: string };
  min: { value: number; at: string };
  average: number;
};

export type Gap = { from: string; to: string; minutes: number };

/** Un intervalo agregado. `avg/min/max` en null marcan un hueco (la gráfica corta la línea). */
export type SeriesPoint = { ts: number; avg: number | null; min: number | null; max: number | null };

export type HourlyPoint = { hour: number; avg: number | null; max: number | null; points: number };

/** Una fila del mapa de calor: promedio de cada hora (0-23) de un día; null si no hubo mediciones. */
export type DayHourRow = { day: string; hours: (number | null)[] };

export type DailyStat = {
  day: string;
  peak: number;
  peakAt: string;
  avg: number;
  min: number;
  points: number;
};

export type Drop = {
  start: string;
  end: string;
  before: number;
  after: number;
  drop: number;
  pct: number;
};

const CSV_PATH = path.join(process.cwd(), "data", "availability.csv");
const EXPECTED_HEADER = "timestamp,visible_stores";
/** Separación máxima entre puntos consecutivos para considerarlos continuos (muestreo normal: 10 s). */
const MAX_CONTINUOUS_MS = MINUTE_MS;
/** Hasta 36 h se agrega por minuto; más largo, por hora. Mantiene la serie en ~2.000 puntos o menos. */
const MINUTE_BUCKET_MAX_RANGE_MS = 36 * HOUR_MS;

export const DEFAULT_DROP_THRESHOLD = 100_000;

let cache: ParsedSeries | null = null;

/** Parsea el CSV consolidado. Las filas inválidas se descartan y se cuentan, no tumban el proceso. */
export function parseCsv(text: string): ParsedSeries {
  const lines = text.trim().split(/\r?\n/);
  if (lines[0]?.trim() !== EXPECTED_HEADER) {
    throw new AppError(500, "Formato de datos inesperado");
  }

  const points: Point[] = [];
  let invalidRows = 0;
  for (const line of lines.slice(1)) {
    const [timestamp, value] = line.split(",");
    const t = Date.parse(timestamp ?? "");
    const v = Number(value);
    if (Number.isFinite(t) && Number.isInteger(v) && v >= 0) {
      points.push({ t, v });
    } else {
      invalidRows++;
    }
  }
  points.sort((a, b) => a.t - b.t);
  return { points, invalidRows };
}

/** Serie completa, leída una sola vez por instancia del servidor. */
export function getSeries(): Point[] {
  if (!cache) {
    let text: string;
    try {
      text = fs.readFileSync(CSV_PATH, "utf8");
    } catch (error) {
      console.error(error);
      throw new AppError(500, "No se pudieron cargar los datos");
    }
    cache = parseCsv(text);
  }
  return cache.points;
}

/** Primer y último instante del dataset completo, en epoch ms. */
export function datasetBounds(points: Point[] = getSeries()): { from: number; to: number } | null {
  if (points.length === 0) return null;
  return { from: points[0].t, to: points[points.length - 1].t };
}

/** Primer índice con `points[i].t >= t` (búsqueda binaria; la serie está ordenada). */
function lowerBound(points: Point[], t: number): number {
  let lo = 0;
  let hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (points[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Puntos en [from, to], ambos inclusivos. Sin límites devuelve toda la serie. */
export function slice(from?: number, to?: number, points: Point[] = getSeries()): Point[] {
  const start = from === undefined ? 0 : lowerBound(points, from);
  const end = to === undefined ? points.length : lowerBound(points, to + 1);
  return points.slice(start, end);
}

export type ValueAt =
  | { found: true; at: string; value: number }
  | { found: false; previous: { at: string; value: number } | null; next: { at: string; value: number } | null };

/**
 * Valor en un instante: la medición más cercana si está a un minuto o menos.
 * Si el instante cae en un hueco, devuelve las mediciones anterior y siguiente.
 */
export function valueAt(t: number, points: Point[] = getSeries()): ValueAt {
  const idx = lowerBound(points, t);
  const prev = points[idx - 1];
  const next = points[idx];
  const nearest = [prev, next]
    .filter((p): p is Point => p !== undefined)
    .sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
  if (nearest && Math.abs(nearest.t - t) <= MAX_CONTINUOUS_MS) {
    return { found: true, at: toColombiaIso(nearest.t), value: nearest.v };
  }
  const toRef = (p: Point | undefined) => (p ? { at: toColombiaIso(p.t), value: p.v } : null);
  return { found: false, previous: toRef(prev), next: toRef(next) };
}

/** Pico, mínimo y promedio del rango. `null` si el rango no tiene datos. */
export function summary(from?: number, to?: number, points: Point[] = getSeries()): Summary | null {
  const range = slice(from, to, points);
  if (range.length === 0) return null;

  let peak = range[0];
  let min = range[0];
  let total = 0;
  for (const p of range) {
    if (p.v > peak.v) peak = p;
    if (p.v < min.v) min = p;
    total += p.v;
  }
  return {
    from: toColombiaIso(range[0].t),
    to: toColombiaIso(range[range.length - 1].t),
    points: range.length,
    peak: { value: peak.v, at: toColombiaIso(peak.t) },
    min: { value: min.v, at: toColombiaIso(min.t) },
    average: Math.round(total / range.length),
  };
}

/** Huecos donde dos puntos consecutivos están separados por más de `minSeconds`. */
export function findGaps(
  minSeconds = 60,
  from?: number,
  to?: number,
  points: Point[] = getSeries(),
): Gap[] {
  const range = slice(from, to, points);
  const gaps: Gap[] = [];
  for (let i = 1; i < range.length; i++) {
    const delta = range[i].t - range[i - 1].t;
    if (delta > minSeconds * 1000) {
      gaps.push({
        from: toColombiaIso(range[i - 1].t),
        to: toColombiaIso(range[i].t),
        minutes: Math.round(delta / 60_000),
      });
    }
  }
  return gaps;
}

/** Tamaño de intervalo según la duración del rango. */
export function bucketSizeFor(range: Point[]): number {
  if (range.length < 2) return MINUTE_MS;
  return range[range.length - 1].t - range[0].t <= MINUTE_BUCKET_MAX_RANGE_MS ? MINUTE_MS : HOUR_MS;
}

/**
 * Agrega por minuto u hora (promedio, mín, máx). Entre intervalos no contiguos inserta un punto
 * nulo para que la gráfica no dibuje una línea a través de los huecos sin datos.
 * Como el offset de Colombia es de horas enteras, los cortes en epoch coinciden con la hora local.
 */
export function aggregate(from?: number, to?: number, points: Point[] = getSeries()): SeriesPoint[] {
  const range = slice(from, to, points);
  const size = bucketSizeFor(range);
  const result: SeriesPoint[] = [];
  let current: { ts: number; sum: number; n: number; min: number; max: number } | null = null;

  const flush = () => {
    if (!current) return;
    const prev = result[result.length - 1];
    if (prev && prev.avg !== null && current.ts - prev.ts > size) {
      result.push({ ts: prev.ts + size, avg: null, min: null, max: null });
    }
    result.push({
      ts: current.ts,
      avg: Math.round(current.sum / current.n),
      min: current.min,
      max: current.max,
    });
  };

  for (const p of range) {
    const ts = Math.floor(p.t / size) * size;
    if (!current || current.ts !== ts) {
      flush();
      current = { ts, sum: 0, n: 0, min: p.v, max: p.v };
    }
    current.sum += p.v;
    current.n++;
    if (p.v < current.min) current.min = p.v;
    if (p.v > current.max) current.max = p.v;
  }
  flush();
  return result;
}

/** Promedio y pico por hora del día (0-23, hora Colombia). Horas sin datos quedan en null. */
export function hourlyProfile(from?: number, to?: number, points: Point[] = getSeries()): HourlyPoint[] {
  const acc = Array.from({ length: 24 }, () => ({ sum: 0, n: 0, max: 0 }));
  for (const p of slice(from, to, points)) {
    const h = acc[hourOfDay(p.t)];
    h.sum += p.v;
    h.n++;
    if (p.v > h.max) h.max = p.v;
  }
  return acc.map((h, hour) => ({
    hour,
    avg: h.n ? Math.round(h.sum / h.n) : null,
    max: h.n ? h.max : null,
    points: h.n,
  }));
}

/** Estadísticas por día calendario (Colombia). */
export function dailyStats(from?: number, to?: number, points: Point[] = getSeries()): DailyStat[] {
  const days = new Map<string, { peak: Point; min: number; sum: number; n: number }>();
  for (const p of slice(from, to, points)) {
    const key = dayKey(p.t);
    const d = days.get(key);
    if (!d) {
      days.set(key, { peak: p, min: p.v, sum: p.v, n: 1 });
      continue;
    }
    if (p.v > d.peak.v) d.peak = p;
    if (p.v < d.min) d.min = p.v;
    d.sum += p.v;
    d.n++;
  }
  return [...days.entries()].map(([day, d]) => ({
    day,
    peak: d.peak.v,
    peakAt: toColombiaIso(d.peak.t),
    avg: Math.round(d.sum / d.n),
    min: d.min,
    points: d.n,
  }));
}

/** Promedio por día y hora (Colombia): 24 valores por día, para el mapa de calor. */
export function dayHourMatrix(from?: number, to?: number, points: Point[] = getSeries()): DayHourRow[] {
  const days = new Map<string, { sum: number; n: number }[]>();
  for (const p of slice(from, to, points)) {
    const key = dayKey(p.t);
    let hours = days.get(key);
    if (!hours) days.set(key, (hours = Array.from({ length: 24 }, () => ({ sum: 0, n: 0 }))));
    const h = hours[hourOfDay(p.t)];
    h.sum += p.v;
    h.n++;
  }
  return [...days.entries()].map(([day, hours]) => ({
    day,
    hours: hours.map((h) => (h.n ? Math.round(h.sum / h.n) : null)),
  }));
}

/**
 * Incidentes de caída: muestras consecutivas (sin hueco entre ellas) que bajan `threshold` o más
 * en un solo paso. Las muestras de caída separadas por un minuto o menos se agrupan en un incidente,
 * porque una caída real suele durar varias muestras seguidas.
 */
export function detectDrops(
  threshold = DEFAULT_DROP_THRESHOLD,
  from?: number,
  to?: number,
  points: Point[] = getSeries(),
): Drop[] {
  const range = slice(from, to, points);
  const incidents: { startIdx: number; endIdx: number }[] = [];

  for (let i = 1; i < range.length; i++) {
    const continuous = range[i].t - range[i - 1].t <= MAX_CONTINUOUS_MS;
    if (!continuous || range[i - 1].v - range[i].v < threshold) continue;

    const last = incidents[incidents.length - 1];
    if (last && range[i].t - range[last.endIdx].t <= MINUTE_MS) {
      last.endIdx = i;
    } else {
      incidents.push({ startIdx: i - 1, endIdx: i });
    }
  }

  return incidents.map(({ startIdx, endIdx }) => {
    const before = range[startIdx].v;
    const after = range[endIdx].v;
    return {
      start: toColombiaIso(range[startIdx].t),
      end: toColombiaIso(range[endIdx].t),
      before,
      after,
      drop: before - after,
      pct: before ? Math.round(((before - after) / before) * 1000) / 10 : 0,
    };
  });
}
