"use client";

import { useState } from "react";
import { formatCompact } from "@/lib/format";
import { setHourFormat, useHourFormat } from "@/lib/hour-format";
import { dayKey, formatDay, toColombiaIso, type HourFormat } from "@/lib/time";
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

// Chips en pastilla. Inactivo: secundario de la guía (neutral-10 / neutral-80) sobre fondo blanco.
const chipBase = "rounded-full px-4 py-2 text-cap1 font-bold transition";
const chipIdle = "bg-white text-neutral-80 hover:bg-neutral-20";

function Chip({ active, onClick, children, activeClass }: { active: boolean; onClick: () => void; children: React.ReactNode; activeClass: string }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`${chipBase} ${active ? activeClass : chipIdle}`}>
      {children}
    </button>
  );
}

const overline = "mb-2 text-label font-bold uppercase tracking-[0.12em] text-neutral-50";
const input = "mt-1 block rounded-full font-medium normal-case tracking-normal border-0 bg-white px-4 py-2 text-cap1 text-black outline-none ring-1 ring-neutral-30 focus:ring-2 focus:ring-black";

const HOUR_FORMATS: { id: HourFormat; label: string }[] = [
  { id: "24h", label: "24 h" },
  { id: "12h", label: "12 h" },
];

/** Selector segmentado de formato de hora; la preferencia se comparte con el chat. */
function HourFormatToggle() {
  const current = useHourFormat();
  return (
    <div>
      <p className={overline}>Formato de hora</p>
      <div className="inline-flex rounded-full bg-white p-1 ring-1 ring-neutral-30" role="group" aria-label="Formato de hora">
        {HOUR_FORMATS.map((f) => (
          <button
            key={f.id}
            onClick={() => setHourFormat(f.id)}
            aria-pressed={current === f.id}
            className={`rounded-full px-4 py-1.5 text-cap1 font-bold transition ${current === f.id ? "bg-neutral-100 text-white" : "text-neutral-80 hover:bg-neutral-20"}`}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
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
    <div className="flex flex-col gap-5 rounded-card bg-neutral-10 p-4 sm:p-5 lg:flex-row lg:flex-wrap lg:items-end lg:gap-8">
      <div>
        <p className={overline}>Periodo</p>
        <div className="flex flex-wrap items-center gap-2">
          <Chip active={isAll} onClick={() => setRange({ from: undefined, to: undefined })} activeClass="bg-neutral-100 text-white">
            Todo el periodo
          </Chip>
          <select
            aria-label="Elegir un día"
            value={selectedDay ?? ""}
            onChange={(e) => e.target.value && setRange(dayRange(e.target.value))}
            className={`${chipBase} cursor-pointer border-0 outline-none ${selectedDay ? "bg-neutral-100 text-white" : chipIdle}`}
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
        <label className="text-label font-bold uppercase tracking-[0.12em] text-neutral-50">
          Desde
          <input type="datetime-local" value={customFrom} min={minInput} max={maxInput} onChange={(e) => setCustomFrom(e.target.value)} className={input} />
        </label>
        <label className="text-label font-bold uppercase tracking-[0.12em] text-neutral-50">
          Hasta
          <input type="datetime-local" value={customTo} min={minInput} max={maxInput} onChange={(e) => setCustomTo(e.target.value)} className={input} />
        </label>
        <button
          type="submit"
          disabled={customInvalid || !customFrom || !customTo}
          className="h-10 rounded-full bg-action px-5 text-cap1 font-bold text-white transition hover:bg-action-dark disabled:cursor-not-allowed disabled:bg-neutral-30"
        >
          Aplicar
        </button>
        {customInvalid && <p className="w-full text-cap2 text-red-70">La fecha inicial debe ser anterior a la final.</p>}
      </form>

      <div>
        <p className={overline}>Umbral de caída en 10 s</p>
        <div className="flex flex-wrap gap-2">
          {THRESHOLDS.map((t) => (
            <Chip
              key={t}
              active={value.threshold === t}
              onClick={() => onChange({ ...value, threshold: t })}
              activeClass="bg-red-10 text-red-70 ring-2 ring-red-50"
            >
              {formatCompact(t)}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2 lg:ml-auto">
        <HourFormatToggle />
        <p className="text-cap2 text-neutral-50">Horas en Colombia (UTC-5)</p>
      </div>
    </div>
  );
}
