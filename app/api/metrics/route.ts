import { z } from "zod";
import { findGaps, summary } from "@/lib/data";
import { AppError, toErrorResponse } from "@/lib/errors";

const dateParam = z
  .string()
  .refine((s) => Number.isFinite(Date.parse(s)), "Fecha inválida (usa ISO 8601)")
  .transform((s) => Date.parse(s))
  .optional();

const querySchema = z
  .object({ from: dateParam, to: dateParam })
  .refine((q) => q.from === undefined || q.to === undefined || q.from <= q.to, "`from` debe ser anterior a `to`");

export async function GET(request: Request) {
  // Fuera del try: leer request.url interrumpe el prerender con una señal interna de Next que no debemos atrapar.
  const params = Object.fromEntries(new URL(request.url).searchParams);
  try {
    const parsed = querySchema.safeParse(params);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.issues[0]?.message ?? "Parámetros inválidos");
    }
    const { from, to } = parsed.data;
    return Response.json({
      summary: summary(from, to),
      gaps: findGaps(60, from, to),
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
