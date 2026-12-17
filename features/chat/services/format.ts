import { formatCompact } from "@/lib/format";
import { formatDay } from "@/lib/time";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/;

function formatArgValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(formatArgValue).join(", ");
  if (typeof value === "number") return formatCompact(value);
  if (typeof value === "string") {
    if (DATE_RE.test(value)) return formatDay(value);
    const m = DATETIME_RE.exec(value);
    if (m) return `${formatDay(m[1])} ${m[2]}`;
    return value.replace(/_/g, " ");
  }
  return String(value);
}

/** Argumentos de una herramienta en texto legible: "desde 06 feb, umbral 100 k". */
export function describeToolInput(input: unknown): string {
  if (typeof input !== "object" || input === null) return "";
  return Object.entries(input)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${k.replace(/_/g, " ")} ${formatArgValue(v)}`)
    .join(", ");
}

/** Mensaje legible a partir de un error de useChat (texto del stream o cuerpo JSON de la API). */
export function chatErrorMessage(error: Error | undefined): string {
  if (!error) return "";
  try {
    const body: unknown = JSON.parse(error.message);
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") return body.error;
  } catch {
    // No es JSON: es el texto que mandó el servidor en el stream.
  }
  return error.message || "No pude completar la respuesta. Intenta de nuevo.";
}
