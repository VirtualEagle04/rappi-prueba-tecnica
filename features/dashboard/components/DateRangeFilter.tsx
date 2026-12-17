"use client";

import { useState } from "react";
import { formatCompact } from "@/lib/format";
import { dayKey, formatDay, toColombiaIso } from "@/lib/time";
import type { MetricsQuery } from "../types/metrics";

type Props = {
  bounds: { from: number; to: number };
  value: MetricsQuery;
  onChange: (next: MetricsQuery) => void;
};

const THRESHOLDS = [50_000, 100_000, 150_000, 200_000];
const DAY_MS = 24 * 60 * 60 * 1000;

/** Días calendario (Colombia) cubiertos por el dataset. */
function daysIn(bounds: { from: number; to: number }): string[] {
  const days: string[] = [];
  for (let t = bounds.from; dayKey(t) <= dayKey(bounds.to); t += DAY_MS) days.push(dayKey(t));
  return days;
}

const dayRange = (day: string) => ({ from: `${day}T00:00:00-05:00`, to: `${day}T23:59:59-05:00` });
/** "2026-02-06T16:01" (valor de <input type="datetime-local">, interpretado en hora Colombia). */
const toInput = (iso: string) => iso.slice(0, 16);
const fromInput = (value: string) => `${value}:00-05:00`;

function Pill({ active, onClick, children, color }: { active: boolean; onClick: () => void; children: React.ReactNode; color: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
        active ? `${color} text-white shadow-sm` : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
      }`}
    >
      {children}
    </button>
  );
}

export function DateRangeFilter({ bounds, value, onChange }: Props) {
  const days = daysIn(bounds);
  const minInput = toInput(toColombiaIso(bounds.from));
  const maxInput = toInput(toColombiaIso(bounds.to));
  const [customFrom, setCustomFrom] = useState(value.from ? toInput(value.from) : minInput);
  const [customTo, setCustomTo] = useState(value.to ? toInput(value.to) : maxInput);

  const selectedDay = days.find((d) => value.from === dayRange(d).from && value.to === dayRange(d).to);
  const isAll = value.from === undefined && value.to === undefined;
  const customInvalid = customFrom > customTo;

  const setRange = (range: { from?: string; to?: string }) => {
    onChange({ ...value, ...range });
    setCustomFrom(range.from ? toInput(range.from) : minInput);
    setCustomTo(range.to ? toInput(range.to) : maxInput);
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-black/10 bg-white p-4 lg:flex-row lg:flex-wrap lg:items-end lg:gap-6">
      <div>
        <p className="mb-2 text-xs font-medium text-zinc-500">Periodo</p>
        <div className="flex flex-wrap items-center gap-2">
          <Pill active={isAll} onClick={() => setRange({ from: undefined, to: undefined })} color="bg-orange-600">
            Todo el periodo
          </Pill>
          <select
            aria-label="Elegir un día"
            value={selectedDay ?? ""}
            onChange={(e) => e.target.value && setRange(dayRange(e.target.value))}
            className={`rounded-full border-0 px-3 py-1.5 text-sm font-medium outline-none ring-1 ${
              selectedDay ? "bg-teal-600 text-white ring-teal-600" : "bg-zinc-100 text-zinc-700 ring-zinc-100"
            }`}
          >
            <option value="">Un día</option>
            {days.map((d) => (
              <option key={d} value={d}>
                {formatDay(d)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!customInvalid) onChange({ ...value, from: fromInput(customFrom), to: fromInput(customTo) });
        }}
      >
        <label className="text-xs font-medium text-zinc-500">
          Desde
          <input
            type="datetime-local"
            value={customFrom}
            min={minInput}
            max={maxInput}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="mt-1 block rounded-lg border border-black/15 px-2 py-1.5 text-sm text-zinc-800"
          />
        </label>
        <label className="text-xs font-medium text-zinc-500">
          Hasta
          <input
            type="datetime-local"
            value={customTo}
            min={minInput}
            max={maxInput}
            onChange={(e) => setCustomTo(e.target.value)}
            className="mt-1 block rounded-lg border border-black/15 px-2 py-1.5 text-sm text-zinc-800"
          />
        </label>
        <button
          type="submit"
          disabled={customInvalid || !customFrom || !customTo}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
        >
          Aplicar
        </button>
        {customInvalid && <p className="w-full text-xs text-red-700">La fecha inicial debe ser anterior a la final.</p>}
      </form>

      <div>
        <p className="mb-2 text-xs font-medium text-zinc-500">Umbral de caída en 10 s</p>
        <div className="flex flex-wrap gap-2">
          {THRESHOLDS.map((t) => (
            <Pill key={t} active={value.threshold === t} onClick={() => onChange({ ...value, threshold: t })} color="bg-red-600">
              {formatCompact(t)}
            </Pill>
          ))}
        </div>
      </div>

      <p className="text-xs text-zinc-500 lg:ml-auto">Horas en Colombia (UTC-5)</p>
    </div>
  );
}
