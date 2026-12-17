import type { ReactNode } from "react";

type Props = { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode };

export function Card({ title, subtitle, actions, children }: Props) {
  return (
    <section className="rounded-xl border border-black/10 bg-white p-4 sm:p-5">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-zinc-500">{subtitle}</p>}
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}

/** Clave de leyenda: una marca de color junto al texto (el texto nunca lleva el color de la serie). */
export function LegendKey({ color, label, shape = "line" }: { color: string; label: string; shape?: "line" | "box" | "dot" | "band" }) {
  const mark = {
    line: "h-0.5 w-4 rounded-full",
    box: "h-3 w-3 rounded-sm",
    dot: "h-2.5 w-2.5 rounded-full",
    band: "h-3 w-4 rounded-sm opacity-20",
  }[shape];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-zinc-600">
      <span className={mark} style={{ backgroundColor: color }} aria-hidden />
      {label}
    </span>
  );
}

export function TooltipBox({ title, rows }: { title: string; rows: { label: string; value: string; color?: string }[] }) {
  return (
    <div className="rounded-lg border border-black/10 bg-white px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-semibold text-zinc-900">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-2 text-zinc-600">
          {r.color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} aria-hidden />}
          <span>{r.label}</span>
          <span className="ml-auto pl-3 font-medium tabular-nums text-zinc-900">{r.value}</span>
        </p>
      ))}
    </div>
  );
}
