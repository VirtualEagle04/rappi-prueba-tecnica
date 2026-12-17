import { useSyncExternalStore } from "react";
import type { HourFormat } from "./time";

// Preferencia de formato de hora compartida por dashboard y chat, guardada en localStorage.
// useSyncExternalStore: el servidor pinta 24 h y el cliente cambia a la preferencia sin error de hidratación.
const KEY = "formato-hora";
const listeners = new Set<() => void>();
let current: HourFormat | null = null;

function read(): HourFormat {
  if (current) return current;
  try {
    current = localStorage.getItem(KEY) === "12h" ? "12h" : "24h";
  } catch {
    current = "24h"; // almacenamiento bloqueado: la preferencia vive solo en memoria
  }
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setHourFormat(format: HourFormat) {
  current = format;
  try {
    localStorage.setItem(KEY, format);
  } catch {
    // sin almacenamiento: se mantiene en memoria hasta recargar
  }
  listeners.forEach((l) => l());
}

export function useHourFormat(): HourFormat {
  return useSyncExternalStore(subscribe, read, () => "24h");
}
