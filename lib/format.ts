const compact = new Intl.NumberFormat("es-CO", { notation: "compact", maximumFractionDigits: 1 });
const integer = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

/** 6198472 -> "6,2 M" */
export function formatCompact(value: number): string {
  return compact.format(value);
}

/** 6198472 -> "6.198.472" */
export function formatInt(value: number): string {
  return integer.format(value);
}

/** 365 -> "365 min (6h 5min)"; 120 -> "120 min (2h)"; 9 -> "9 min" */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${minutes} min (${h}h${m ? ` ${m}min` : ""})`;
}

/** 22.9 -> "22,9 %" */
export function formatPct(value: number): string {
  return `${decimal.format(value)} %`;
}
