// Colombia no tiene horario de verano: un offset fijo evita depender de la zona horaria
// del servidor (Vercel corre en UTC) o del navegador. Módulo puro: se usa en servidor y cliente.
export const COLOMBIA_OFFSET_MS = -5 * 60 * 60 * 1000;
export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function shifted(t: number): Date {
  return new Date(t + COLOMBIA_OFFSET_MS);
}

/** Epoch ms -> ISO con offset de Colombia, p. ej. "2026-02-06T16:01:10-05:00". */
export function toColombiaIso(t: number): string {
  return shifted(t).toISOString().slice(0, 19) + "-05:00";
}

/** Día calendario en Colombia, "YYYY-MM-DD". */
export function dayKey(t: number): string {
  return shifted(t).toISOString().slice(0, 10);
}

/** Hora del día en Colombia, 0-23. */
export function hourOfDay(t: number): number {
  return shifted(t).getUTCHours();
}

/** Formato de reloj elegido en la UI. Por defecto 24 h; el agente y el servidor siempre usan 24 h. */
export type HourFormat = "24h" | "12h";

const pad = (n: number) => String(n).padStart(2, "0");

/** "16:01" o "4:01 p. m." */
function clock(hours: number, minutes: number, format: HourFormat): string {
  if (format === "24h") return `${pad(hours)}:${pad(minutes)}`;
  return `${hours % 12 || 12}:${pad(minutes)} ${hours < 12 ? "a. m." : "p. m."}`;
}

/** "06 feb 16:01" o "06 feb 4:01 p. m." */
export function formatDateTime(t: number, format: HourFormat = "24h"): string {
  const d = shifted(t);
  return `${pad(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${clock(d.getUTCHours(), d.getUTCMinutes(), format)}`;
}

/** "16:01" o "4:01 p. m." */
export function formatTime(t: number, format: HourFormat = "24h"): string {
  const d = shifted(t);
  return clock(d.getUTCHours(), d.getUTCMinutes(), format);
}

/** Hora en punto del día (0-23): "16:00" o "4:00 p. m." */
export function formatHour(hour: number, format: HourFormat = "24h"): string {
  return clock(hour, 0, format);
}

/** Franja de una hora: "16:00 a 16:59" o "4:00 p. m. a 4:59 p. m." */
export function formatHourRange(hour: number, format: HourFormat = "24h"): string {
  return `${clock(hour, 0, format)} a ${clock(hour, 59, format)}`;
}

/** Etiqueta corta para ejes: "16h" o "4 pm" */
export function formatHourTick(hour: number, format: HourFormat = "24h"): string {
  return format === "24h" ? `${hour}h` : `${hour % 12 || 12} ${hour < 12 ? "am" : "pm"}`;
}

/** "2026-02-06" -> "06 feb" */
export function formatDay(day: string): string {
  const [, m, d] = day.split("-");
  return `${d} ${MONTHS[Number(m) - 1] ?? m}`;
}
