import fs from "node:fs";
import path from "node:path";
import { AppError } from "./errors";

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

const CSV_PATH = path.join(process.cwd(), "data", "availability.csv");
const EXPECTED_HEADER = "timestamp,visible_stores";
// Colombia no tiene horario de verano: un offset fijo evita depender de la zona horaria del servidor (Vercel corre en UTC).
const COLOMBIA_OFFSET_MS = -5 * 60 * 60 * 1000;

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

/** Epoch ms -> ISO con offset de Colombia, p. ej. "2026-02-06T16:01:10-05:00". */
export function toColombiaIso(t: number): string {
  return new Date(t + COLOMBIA_OFFSET_MS).toISOString().slice(0, 19) + "-05:00";
}

/** Día calendario en Colombia, "YYYY-MM-DD". */
export function dayKey(t: number): string {
  return new Date(t + COLOMBIA_OFFSET_MS).toISOString().slice(0, 10);
}

/** Hora del día en Colombia, 0-23. */
export function hourOfDay(t: number): number {
  return new Date(t + COLOMBIA_OFFSET_MS).getUTCHours();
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

/** Huecos donde dos puntos consecutivos están separados por más de `minSeconds` (el muestreo normal es cada 10 s). */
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
