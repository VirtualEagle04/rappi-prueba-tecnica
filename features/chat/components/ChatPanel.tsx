"use client";

import { useChat } from "@ai-sdk/react";
import { getToolName, isToolUIPart } from "ai";
import { useEffect, useRef, useState } from "react";
import { chatErrorMessage } from "../services/format";
import type { ChartPayload, ChatUIMessage } from "../types";
import { ChatChart } from "./ChatChart";
import { MessageText } from "./MessageText";
import { ToolChip } from "./ToolChip";

const MAX_CHARS = 1_000;
const SUGGESTIONS = [
  "¿Cuál fue el pico del 6 de febrero?",
  "Grafica el día típico",
  "Compara el 6 y el 8 de febrero",
  "¿Qué pasó el 8 de febrero a las 18:31?",
];

const hasError = (output: unknown) => typeof output === "object" && output !== null && "error" in output;

function AssistantMessage({ message }: { message: ChatUIMessage }) {
  return (
    <div className="flex flex-col gap-2">
      {message.parts.map((part, i) => {
        if (part.type === "text") {
          return part.text.trim() ? (
            <div key={i} className="rounded-2xl rounded-tl-md bg-white px-4 py-3 text-cap1 text-black">
              <MessageText text={part.text} />
            </div>
          ) : null;
        }
        if (isToolUIPart(part)) {
          const output = part.state === "output-available" ? part.output : undefined;
          const failed = part.state === "output-error" || hasError(output);
          const chart = getToolName(part) === "graficar" && output && !failed ? (output as ChartPayload) : null;
          return (
            <div key={i} className="flex flex-col gap-2">
              <ToolChip name={getToolName(part)} input={part.input} state={part.state} failed={failed} />
              {chart && <ChatChart chart={chart} />}
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}

/** La respuesta terminó sin texto ni gráfica (p. ej. el servidor la cortó por tiempo). */
function isEmptyAnswer(message: ChatUIMessage | undefined): boolean {
  if (!message || message.role !== "assistant") return false;
  return !message.parts.some(
    (p) => (p.type === "text" && p.text.trim()) || (isToolUIPart(p) && getToolName(p) === "graficar" && p.state === "output-available"),
  );
}

export function ChatPanel({ onClose }: { onClose?: () => void }) {
  const { messages, sendMessage, status, error, regenerate, setMessages, stop } = useChat<ChatUIMessage>();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";
  const last = messages[messages.length - 1];
  const thinking = busy && (last?.role === "user" || isEmptyAnswer(last));
  const cutOff = status === "ready" && isEmptyAnswer(last);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  const send = (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    sendMessage({ text: question.slice(0, MAX_CHARS) });
    setInput("");
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
        <div>
          <h2 className="text-body font-bold text-black">Asistente de datos</h2>
          <p className="text-cap2 text-neutral-80">Responde consultando los datos del dashboard.</p>
        </div>
        <div className="flex gap-2">
          {messages.length > 0 && (
            <button
              onClick={() => {
                stop();
                setMessages([]);
              }}
              className="rounded-full bg-white px-3 py-1.5 text-cap2 font-bold text-neutral-80 hover:bg-neutral-20"
            >
              Nueva
            </button>
          )}
          {onClose && (
            <button onClick={onClose} aria-label="Cerrar asistente" className="rounded-full bg-white p-2 text-neutral-80 hover:bg-neutral-20 lg:hidden">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-3 pt-2">
            <p className="text-cap1 text-neutral-80">
              Pregúntame por picos, caídas, huecos o compara días. También puedo mostrarte gráficas.
            </p>
            <div className="flex flex-col items-start gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full bg-white px-4 py-2 text-left text-cap1 font-medium text-black ring-1 ring-neutral-30 transition hover:bg-teal-10 hover:ring-teal-70"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-tr-md bg-neutral-100 px-4 py-2.5 text-cap1 text-white">
                {m.parts.map((p) => (p.type === "text" ? p.text : "")).join("")}
              </p>
            </div>
          ) : (
            <AssistantMessage key={m.id} message={m} />
          ),
        )}

        {thinking && (
          <div className="flex items-center gap-1.5 px-1" aria-label="El asistente está pensando">
            {[0, 150, 300].map((d) => (
              <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-neutral-50" style={{ animationDelay: `${d}ms` }} />
            ))}
          </div>
        )}

        {(error || cutOff) && (
          <div className="rounded-2xl bg-red-10 px-4 py-3 text-cap1 text-red-70">
            <p>{error ? chatErrorMessage(error) : "La respuesta tardó demasiado. Intenta de nuevo."}</p>
            <button onClick={() => regenerate()} className="mt-2 rounded-full bg-action px-4 py-1.5 text-cap2 font-bold text-white hover:bg-action-dark">
              Reintentar
            </button>
          </div>
        )}
      </div>

      <form
        className="flex items-center gap-2 border-t border-neutral-20 px-4 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={MAX_CHARS}
          placeholder="Pregunta sobre los datos"
          aria-label="Pregunta para el asistente"
          className="min-w-0 flex-1 rounded-full bg-white px-4 py-2.5 text-cap1 text-black outline-none ring-1 ring-neutral-30 placeholder:text-neutral-50 focus:ring-2 focus:ring-black"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="Enviar pregunta"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-action text-white transition hover:bg-action-dark disabled:bg-neutral-30"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
    </div>
  );
}
