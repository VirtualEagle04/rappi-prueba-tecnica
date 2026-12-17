// Lógica de las herramientas del chatbot, sin dependencia del modelo: se prueba con Vitest.
// Cada función devuelve datos o `{ error }` con un mensaje legible que el modelo le explica al usuario.
import {
  DEFAULT_DROP_THRESHOLD,
  aggregate,
  dailyStats,
  datasetBounds,
  detectDrops,
  findGaps,
  hourlyProfile,
  summary,
  valueAt,
  type Point,
  getSeries,
} from "../data";
import { HOUR_MS, dayKey, formatDateTime, formatDay, toColombiaIso } from "../time";
import type { ChartPayload, ChartTipo } from "./chart-types";

export type ToolError = { error: string };
type Range = { from: number; to: number };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;
const MAX_LIST = 15;
const MAX_COMPARE_DAYS = 5;

export const isToolError = (r: unknown): r is ToolError =>
  typeof r === "object" && r !== null && "error" in r;

/**
 * Interpreta una fecha del modelo. Sin zona horaria se asume Colombia (-05:00).
 * Una fecha sin hora es el inicio o el final de ese día según `edge`.
 */
export function parseInstant(input: string, edge: "start" | "end"): number | null {
  const s = input.trim();
  if (DATE_RE.test(s)) return Date.parse(`${s}T${edge === "start" ? "00:00:00" : "23:59:59"}-05:00`);
  if (LOCAL_DATETIME_RE.test(s)) return Date.parse(`${s.length === 16 ? `${s}:00` : s}-05:00`);
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : null;
}

function datasetLabel(): string {
  const b = datasetBounds();
  return b ? `${formatDateTime(b.from)} a ${formatDateTime(b.to)} de 2026` : "sin datos";
}

/** Rango pedido, validado contra el dataset. Solo `desde` con un día completo equivale a ese día. */
export function resolveRange(desde?: string, hasta?: string): Range | ToolError {
  const bounds = datasetBounds();
  if (!bounds) return { error: "No hay datos cargados." };

  const from = desde ? parseInstant(desde, "start") : bounds.from;
  const until = hasta ?? (desde && DATE_RE.test(desde.trim()) ? desde : undefined);
  const to = until ? parseInstant(until, "end") : bounds.to;

  if (from === null || to === null) {
    return { error: "Fecha inválida. Usa el formato AAAA-MM-DD o AAAA-MM-DDTHH:mm (hora Colombia)." };
  }
  if (from > to) return { error: "La fecha inicial debe ser anterior a la final." };
  if (to < bounds.from || from > bounds.to) {
    return { error: `Ese periodo está fuera del dataset, que cubre del ${datasetLabel()}.` };
  }
  return { from, to };
}

export function resumen(input: { desde?: string; hasta?: string }) {
  const range = resolveRange(input.desde, input.hasta);
  if (isToolError(range)) return range;
  const s = summary(range.from, range.to);
  if (!s) return { error: "No hay mediciones en ese periodo (puede ser un hueco sin datos)." };
  return { ...s, caidas_umbral_100k: detectDrops(DEFAULT_DROP_THRESHOLD, range.from, range.to).length };
}

export function perfilHorario(input: { desde?: string; hasta?: string }) {
  const range = resolveRange(input.desde, input.hasta);
  if (isToolError(range)) return range;
  const horas = hourlyProfile(range.from, range.to)
    .filter((h) => h.avg !== null)
    .map((h) => ({ hora: h.hour, promedio: h.avg, pico: h.max }));
  if (horas.length === 0) return { error: "No hay mediciones en ese periodo." };
  return { periodo: { desde: toColombiaIso(range.from), hasta: toColombiaIso(range.to) }, horas, nota: "Horas sin fila no tienen datos." };
}

export function compararDias(input: { dias: string[] }) {
  const dias = [...new Set(input.dias.map((d) => d.trim()))];
  if (dias.length < 2 || dias.length > MAX_COMPARE_DAYS) return { error: `Compara entre 2 y ${MAX_COMPARE_DAYS} días.` };
  if (!dias.every((d) => DATE_RE.test(d))) return { error: "Cada día debe tener el formato AAAA-MM-DD." };

  const stats = dailyStats();
  const encontrados = dias.flatMap((d) => stats.filter((s) => s.day === d));
  const sinDatos = dias.filter((d) => !stats.some((s) => s.day === d));
  if (encontrados.length === 0) return { error: `Ninguno de esos días está en el dataset (${datasetLabel()}).` };
  return { dias: encontrados, sin_datos: sinDatos };
}

export function detectarCaidas(input: { umbral?: number; desde?: string; hasta?: string }) {
  const range = resolveRange(input.desde, input.hasta);
  if (isToolError(range)) return range;
  const umbral = input.umbral ?? DEFAULT_DROP_THRESHOLD;
  const incidentes = detectDrops(umbral, range.from, range.to);
  return {
    umbral,
    total: incidentes.length,
    incidentes: incidentes.slice(0, MAX_LIST),
    truncado: incidentes.length > MAX_LIST,
  };
}

export function huecos(input: { desde?: string; hasta?: string }) {
  const range = resolveRange(input.desde, input.hasta);
  if (isToolError(range)) return range;
  const lista = findGaps(60, range.from, range.to);
  return { total: lista.length, huecos: lista.slice(0, MAX_LIST), truncado: lista.length > MAX_LIST };
}

export function valorEn(input: { fecha_hora: string }) {
  const t = parseInstant(input.fecha_hora, "start");
  if (t === null) return { error: "Fecha inválida. Usa AAAA-MM-DDTHH:mm (hora Colombia)." };
  const bounds = datasetBounds();
  if (bounds && (t < bounds.from || t > bounds.to)) {
    return { error: `Ese instante está fuera del dataset, que cubre del ${datasetLabel()}.` };
  }
  return valueAt(t);
}

/** Datos listos para dibujar. Los números salen de `lib/data.ts`, nunca del modelo. */
export function graficar(input: {
  tipo: ChartTipo;
  desde?: string;
  hasta?: string;
  dias?: string[];
  umbral?: number;
}): ChartPayload | ToolError {
  if (input.tipo === "comparar_dias") {
    const dias = [...new Set((input.dias ?? []).map((d) => d.trim()))].filter((d) => DATE_RE.test(d));
    if (dias.length < 2 || dias.length > MAX_COMPARE_DAYS) {
      return { error: `Para comparar días indica entre 2 y ${MAX_COMPARE_DAYS} fechas AAAA-MM-DD en "dias".` };
    }
    const profiles = dias.map((d) => hourlyProfile(parseInstant(d, "start")!, parseInstant(d, "end")!));
    if (profiles.every((p) => p.every((h) => h.avg === null))) return { error: "Esos días no tienen datos." };
    const filas = Array.from({ length: 24 }, (_, hour) => {
      const row: { hour: number } & Record<string, number | null> = { hour };
      dias.forEach((d, i) => (row[d] = profiles[i][hour].avg));
      return row;
    });
    return { tipo: "comparar_dias", titulo: `Día típico: ${dias.map(formatDay).join(" vs ")}`, dias, filas };
  }

  const range = resolveRange(input.desde, input.hasta);
  if (isToolError(range)) return range;
  const periodo = describeRange(range);

  if (input.tipo === "serie") {
    const puntos = aggregate(range.from, range.to);
    if (puntos.length === 0) return { error: "No hay mediciones en ese periodo." };
    const caidas = detectDrops(input.umbral ?? DEFAULT_DROP_THRESHOLD, range.from, range.to).map((d) => ({
      ts: Date.parse(d.start),
    }));
    const intervalo = puntos.length > 1 && puntos[1].ts - puntos[0].ts >= HOUR_MS ? "hora" : "minuto";
    return { tipo: "serie", titulo: `Tiendas visibles, ${periodo}`, intervalo, puntos, caidas };
  }

  if (input.tipo === "perfil_horario") {
    const horas = hourlyProfile(range.from, range.to);
    if (horas.every((h) => h.avg === null)) return { error: "No hay mediciones en ese periodo." };
    return { tipo: "perfil_horario", titulo: `Promedio por hora, ${periodo}`, horas };
  }

  // caidas_por_dia: incluye los días sin caídas para no esconder los ceros.
  const umbral = input.umbral ?? DEFAULT_DROP_THRESHOLD;
  const counts = new Map(dailyStats(range.from, range.to).map((d) => [d.day, 0]));
  for (const drop of detectDrops(umbral, range.from, range.to)) {
    const day = dayKey(Date.parse(drop.start));
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  if (counts.size === 0) return { error: "No hay mediciones en ese periodo." };
  return {
    tipo: "caidas_por_dia",
    titulo: `Caídas de ${umbral.toLocaleString("es-CO")} o más por día, ${periodo}`,
    umbral,
    filas: [...counts.entries()].map(([day, caidas]) => ({ day, caidas })),
  };
}

function describeRange({ from, to }: Range): string {
  const series: Point[] = getSeries();
  const isAll = series.length > 0 && from <= series[0].t && to >= series[series.length - 1].t;
  if (isAll) return "todo el periodo";
  if (dayKey(from) === dayKey(to)) return formatDay(dayKey(from));
  return `${formatDateTime(from)} a ${formatDateTime(to)}`;
}

/** Lo que ve el modelo tras graficar: un resumen corto, no los cientos de puntos que recibe el navegador. */
export function chartSummaryForModel(output: ChartPayload | ToolError): string {
  if (isToolError(output)) return `Error: ${output.error}`;
  switch (output.tipo) {
    case "serie":
      return `Gráfica "${output.titulo}" mostrada al usuario: ${output.puntos.length} puntos por ${output.intervalo}, ${output.caidas.length} caídas marcadas. Para cifras exactas usa resumen o detectar_caidas.`;
    case "perfil_horario":
      return `Gráfica "${output.titulo}" mostrada al usuario: ${output.horas.filter((h) => h.avg !== null).length} horas con datos. Para cifras exactas usa perfil_horario.`;
    case "comparar_dias":
      return `Gráfica "${output.titulo}" mostrada al usuario: una línea por día con el promedio por hora. Para cifras exactas usa comparar_dias.`;
    case "caidas_por_dia":
      return `Gráfica "${output.titulo}" mostrada al usuario: ${output.filas.map((f) => `${f.day}: ${f.caidas}`).join(", ")}.`;
  }
}
