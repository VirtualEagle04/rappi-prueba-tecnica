"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, apiGet } from "@/lib/api-client";
import type { MetricsQuery, MetricsResponse } from "../types/metrics";

function isMetricsResponse(body: unknown): body is MetricsResponse {
  if (typeof body !== "object" || body === null) return false;
  const b = body as Record<string, unknown>;
  return ["series", "hourly", "daily", "drops", "gaps"].every((k) => Array.isArray(b[k])) && "summary" in b;
}

export async function fetchMetrics(query: MetricsQuery, signal?: AbortSignal): Promise<MetricsResponse> {
  const body = await apiGet<unknown>("/api/metrics", query, signal);
  if (!isMetricsResponse(body)) throw new ApiError(500, "Respuesta inesperada del servidor");
  return body;
}

type Result = { key: string; data?: MetricsResponse; error?: string };

/**
 * Carga las métricas cada vez que cambia el filtro. Mientras llega la respuesta nueva conserva
 * los datos anteriores (la UI los atenúa) para que la página no salte.
 */
export function useMetrics(query: MetricsQuery) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const key = JSON.stringify([query.from, query.to, query.threshold, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    fetchMetrics(query, controller.signal)
      .then((data) => setResult({ key, data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : "Error desconocido";
        setResult((prev) => ({ key, data: prev?.data, error: message }));
      });
    return () => controller.abort();
    // `key` resume la consulta; `query` cambia de identidad en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loading = result?.key !== key;
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { data: result?.data, error: loading ? undefined : result?.error, loading, retry };
}
