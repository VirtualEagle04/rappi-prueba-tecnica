// Modelo del chat con respaldo: si la clave principal se queda sin cuota o Gemini está saturado,
// la misma llamada se repite con la clave de otro proyecto de AI Studio (cuota independiente).
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { APICallError, wrapLanguageModel, type LanguageModel, type LanguageModelMiddleware } from "ai";
import { CHAT_MODEL } from "./agent";

type StreamCapable = { doStream: (params: never) => PromiseLike<unknown>; doGenerate: (params: never) => PromiseLike<unknown> };

/** 429 = cuota agotada; 500/503 = Gemini saturado o caído. Otros errores (p. ej. 400) no se arreglan cambiando de clave. */
export function shouldFallback(error: unknown): boolean {
  if (APICallError.isInstance(error)) return [429, 500, 503].includes(error.statusCode ?? 0);
  const text = error instanceof Error ? error.message : "";
  return /quota|rate limit|resource.?exhausted|high demand|overloaded/i.test(text);
}

/** Middleware que, ante un error recuperable antes de empezar la respuesta, llama al modelo de respaldo. */
export function fallbackMiddleware(fallback: StreamCapable): LanguageModelMiddleware {
  return {
    wrapStream: async ({ doStream, params }) => {
      try {
        return await doStream();
      } catch (error) {
        if (!shouldFallback(error)) throw error;
        console.warn("[chat] modelo principal no disponible, usando respaldo:", APICallError.isInstance(error) ? error.statusCode : error);
        return (await fallback.doStream(params as never)) as Awaited<ReturnType<typeof doStream>>;
      }
    },
    wrapGenerate: async ({ doGenerate, params }) => {
      try {
        return await doGenerate();
      } catch (error) {
        if (!shouldFallback(error)) throw error;
        console.warn("[chat] modelo principal no disponible, usando respaldo:", APICallError.isInstance(error) ? error.statusCode : error);
        return (await fallback.doGenerate(params as never)) as Awaited<ReturnType<typeof doGenerate>>;
      }
    },
  };
}

export function chatModel(): LanguageModel {
  const primary = createGoogleGenerativeAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY })(CHAT_MODEL);
  const fallbackKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY_FALLBACK;
  if (!fallbackKey) return primary;
  const fallback = createGoogleGenerativeAI({ apiKey: fallbackKey })(CHAT_MODEL);
  return wrapLanguageModel({ model: primary, middleware: fallbackMiddleware(fallback) });
}
