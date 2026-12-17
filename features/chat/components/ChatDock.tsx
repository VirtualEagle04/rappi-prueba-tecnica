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
          className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2 rounded-full px-5 py-3 text-cap1 font-bold text-white shadow-pop lg:hidden"
          style={{ background: "linear-gradient(135deg, #FF7A4D 0%, #FF2526 100%)" }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
            <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth="2.5" />
          </svg>
          Pregúntale a los datos
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-40 bg-black/40 motion-safe:animate-fade-in lg:hidden" onClick={() => setOpen(false)} aria-hidden />
      )}

      <aside
        aria-label="Asistente de datos"
        className={`${
          open
            ? "fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] rounded-t-card pb-[env(safe-area-inset-bottom)] motion-safe:animate-sheet-up"
            : "hidden"
        } flex-col bg-neutral-10 lg:sticky lg:top-22 lg:z-auto lg:flex lg:h-[calc(100dvh-7rem)] lg:animate-none lg:rounded-card lg:pb-0`}
      >
        <ChatPanel onClose={() => setOpen(false)} />
      </aside>
    </>
  );
}
