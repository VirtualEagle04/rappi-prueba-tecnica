import type { ReactNode } from "react";

type Props = { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode };

/** Tarjeta plana: la guía separa bloques con fondo neutral-10 y radio de 16 px, sin bordes ni sombras. */
export function Card({ title, subtitle, actions, children }: Props) {
  return (
    <section className="rounded-card bg-neutral-10 p-4 sm:p-5">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-body font-bold text-black">{title}</h2>
          {subtitle && <p className="mt-0.5 text-cap1 text-neutral-80">{subtitle}</p>}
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
    <span className="inline-flex items-center gap-1.5 text-cap2 text-neutral-80">
      <span className={mark} style={{ backgroundColor: color }} aria-hidden />
      {label}
    </span>
  );
}

export function TooltipBox({ title, rows }: { title: string; rows: { label: string; value: string; color?: string }[] }) {
  return (
    <div className="rounded-xl bg-white px-3 py-2 text-cap2 shadow-pop">
      <p className="mb-1 font-bold text-black">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-2 text-neutral-80">
          {r.color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} aria-hidden />}
          <span>{r.label}</span>
          <span className="ml-auto pl-3 font-bold tabular-nums text-black">{r.value}</span>
        </p>
      ))}
    </div>
  );
}

/** Insignia de la guía: fondo tono -10 + texto tono -70 de la misma familia. */
export function Badge({ tone, children }: { tone: "red" | "purple" | "teal" | "yellow" | "bluesky" | "green"; children: ReactNode }) {
  const tones = {
    red: "bg-red-10 text-red-70",
    purple: "bg-purple-10 text-purple-70",
    teal: "bg-teal-10 text-teal-70",
    yellow: "bg-yellow-10 text-yellow-70",
    bluesky: "bg-bluesky-10 text-bluesky-80",
    green: "bg-green-10 text-green-70",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-cap2 font-bold ${tones}`}>{children}</span>;
}
