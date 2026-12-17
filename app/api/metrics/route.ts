import { z } from "zod";
import {
  DEFAULT_DROP_THRESHOLD,
  aggregate,
  dailyStats,
  datasetBounds,
  dayHourMatrix,
  detectDrops,
  findGaps,
  hourlyProfile,
  summary,
} from "@/lib/data";
import { AppError, toErrorResponse } from "@/lib/errors";

const dateParam = z
  .string()
  .refine((s) => Number.isFinite(Date.parse(s)), "Fecha inválida (usa ISO 8601)")
  .transform((s) => Date.parse(s))
  .optional();

const querySchema = z
  .object({
    from: dateParam,
    to: dateParam,
    threshold: z.coerce
      .number({ error: "El umbral debe ser un número" })
      .int("El umbral debe ser un entero")
      .min(1_000, "El umbral mínimo es 1.000")
      .max(10_000_000, "El umbral máximo es 10.000.000")
      .default(DEFAULT_DROP_THRESHOLD),
  })
  .refine((q) => q.from === undefined || q.to === undefined || q.from <= q.to, "La fecha inicial debe ser anterior a la final");

/** Todo lo que necesita el dashboard en una sola respuesta, ya agregado en el servidor. */
export async function GET(request: Request) {
  // Fuera del try: leer request.url interrumpe el prerender con una señal interna de Next que no debemos atrapar.
  const params = Object.fromEntries(new URL(request.url).searchParams);
  try {
    const parsed = querySchema.safeParse(params);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.issues[0]?.message ?? "Parámetros inválidos");
    }
    const { from, to, threshold } = parsed.data;
    return Response.json({
      bounds: datasetBounds(),
      threshold,
      summary: summary(from, to),
      series: aggregate(from, to),
      hourly: hourlyProfile(from, to),
      daily: dailyStats(from, to),
      heatmap: dayHourMatrix(from, to),
      drops: detectDrops(threshold, from, to),
      gaps: findGaps(60, from, to),
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
