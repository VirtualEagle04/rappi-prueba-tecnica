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

// Botón primario de la guía: verde de acción, pastilla, texto blanco bold.
const actionButton = "rounded-full bg-action px-5 py-2.5 text-cap1 font-bold text-white transition hover:bg-action-dark";

function Skeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Cargando métricas">
      <div className="h-24 animate-pulse rounded-card bg-neutral-20" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-card bg-neutral-20" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-card bg-neutral-20" />
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-card bg-red-10 p-6 text-center">
      <p className="text-body font-bold text-red-70">No se pudieron cargar las métricas</p>
      <p className="mt-1 text-cap1 text-red-70">{message}</p>
      <button onClick={onRetry} className={`mt-4 ${actionButton}`}>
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-red-10 px-4 py-3 text-cap1 text-red-70">
          <span>{error}. Se muestran los últimos datos cargados.</span>
          <button onClick={retry} className={actionButton}>
            Reintentar
          </button>
        </div>
      )}

      <div className={`flex flex-col gap-4 transition-opacity ${loading ? "opacity-50" : ""}`} aria-busy={loading}>
        {data.summary === null ? (
          <div className="rounded-card bg-neutral-10 p-10 text-center">
            <p className="text-body font-bold text-black">No hay datos en el rango seleccionado</p>
            <p className="mt-1 text-cap1 text-neutral-80">El dataset cubre del 1 al 11 de febrero de 2026.</p>
            <button onClick={() => setQuery({ ...query, from: undefined, to: undefined })} className={`mt-4 ${actionButton}`}>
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
