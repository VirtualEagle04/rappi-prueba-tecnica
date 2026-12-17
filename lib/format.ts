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

/** 22.9 -> "22,9 %" */
export function formatPct(value: number): string {
  return `${decimal.format(value)} %`;
}
