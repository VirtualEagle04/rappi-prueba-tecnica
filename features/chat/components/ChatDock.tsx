"use client";

import { useState } from "react";
import { ChatPanel } from "./ChatPanel";

/**
 * Un solo ChatPanel (una sola conversación) que cambia de lugar según el ancho:
 * panel lateral fijo en escritorio, hoja inferior con botón flotante en móvil.
 */
export function ChatDock() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 rounded-full px-5 py-3 text-cap1 font-bold text-white shadow-pop lg:hidden"
          style={{ background: "linear-gradient(135deg, #FF7A4D 0%, #FF2526 100%)" }}
        >
          Pregúntale a los datos
        </button>
      )}

      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}

      <aside
        aria-label="Asistente de datos"
        className={`${
          open ? "fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] rounded-t-card pb-[env(safe-area-inset-bottom)]" : "hidden"
        } flex-col bg-neutral-10 lg:sticky lg:top-22 lg:z-auto lg:flex lg:h-[calc(100dvh-7rem)] lg:rounded-card lg:pb-0`}
      >
        <ChatPanel onClose={() => setOpen(false)} />
      </aside>
    </>
  );
}
