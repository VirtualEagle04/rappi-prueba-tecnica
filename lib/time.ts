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

/** "06 feb 16:01" */
export function formatDateTime(t: number): string {
  const d = shifted(t);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]} ${hh}:${mm}`;
}

/** "16:01" */
export function formatTime(t: number): string {
  const d = shifted(t);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

/** "2026-02-06" -> "06 feb" */
export function formatDay(day: string): string {
  const [, m, d] = day.split("-");
  return `${d} ${MONTHS[Number(m) - 1] ?? m}`;
}
