// Contrato entre la herramienta `graficar` (servidor) y el componente que la dibuja (navegador).
// Solo tipos: se puede importar desde el cliente sin arrastrar código de servidor.
import type { HourlyPoint, SeriesPoint } from "../data";

export type ChartTipo = "serie" | "perfil_horario" | "comparar_dias" | "caidas_por_dia";

export type ChartPayload =
  | { tipo: "serie"; titulo: string; intervalo: "minuto" | "hora"; puntos: SeriesPoint[]; caidas: { ts: number }[] }
  | { tipo: "perfil_horario"; titulo: string; horas: HourlyPoint[] }
  | { tipo: "comparar_dias"; titulo: string; dias: string[]; filas: ({ hour: number } & Record<string, number | null>)[] }
  | { tipo: "caidas_por_dia"; titulo: string; umbral: number; filas: { day: string; caidas: number }[] };
