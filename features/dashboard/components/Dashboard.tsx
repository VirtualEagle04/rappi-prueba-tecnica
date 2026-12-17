"use client";

import { useState } from "react";
import { useMetrics } from "../services/metrics";
import type { MetricsQuery } from "../types/metrics";
import { DailyComparisonChart } from "./DailyComparisonChart";
import { DateRangeFilter } from "./DateRangeFilter";
import { HourlyProfileChart } from "./HourlyProfileChart";
import { IncidentsTable } from "./IncidentsTable";
import { KpiCards } from "./KpiCards";
import { TimeSeriesChart } from "./TimeSeriesChart";

const INITIAL_QUERY: MetricsQuery = { threshold: 100_000 };

function Skeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Cargando métricas">
      <div className="h-24 animate-pulse rounded-xl bg-zinc-200/70" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-zinc-200/70" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-xl bg-zinc-200/70" />
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
      <p className="font-medium text-red-800">No se pudieron cargar las métricas</p>
      <p className="mt-1 text-sm text-red-700">{message}</p>
      <button onClick={onRetry} className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">
        Reintentar
      </button>
    </div>
  );
}

export function Dashboard() {
  const [query, setQuery] = useState<MetricsQuery>(INITIAL_QUERY);
  const { data, error, loading, retry } = useMetrics(query);

  if (!data) {
    return error ? <ErrorState message={error} onRetry={retry} /> : <Skeleton />;
  }

  return (
    <div className="flex flex-col gap-4">
      {data.bounds && <DateRangeFilter bounds={data.bounds} value={query} onChange={setQuery} />}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>{error}. Se muestran los últimos datos cargados.</span>
          <button onClick={retry} className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700">
            Reintentar
          </button>
        </div>
      )}

      <div className={`flex flex-col gap-4 transition-opacity ${loading ? "opacity-50" : ""}`} aria-busy={loading}>
        {data.summary === null ? (
          <div className="rounded-xl border border-black/10 bg-white p-10 text-center">
            <p className="font-medium text-zinc-800">No hay datos en el rango seleccionado</p>
            <p className="mt-1 text-sm text-zinc-500">El dataset cubre del 1 al 11 de febrero de 2026.</p>
            <button
              onClick={() => setQuery({ ...query, from: undefined, to: undefined })}
              className="mt-4 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
            >
              Ver todo el periodo
            </button>
          </div>
        ) : (
          <>
            <KpiCards summary={data.summary} hourly={data.hourly} drops={data.drops.length} threshold={data.threshold} />
            <TimeSeriesChart series={data.series} drops={data.drops} />
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <HourlyProfileChart hourly={data.hourly} />
              <DailyComparisonChart daily={data.daily} />
            </div>
            <IncidentsTable drops={data.drops} gaps={data.gaps} daily={data.daily} threshold={data.threshold} />
          </>
        )}
      </div>
    </div>
  );
}
