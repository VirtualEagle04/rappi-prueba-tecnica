import {
  APICallError,
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  pruneMessages,
  streamText,
  toUIMessageStream,
  validateUIMessages,
} from "ai";
import { z } from "zod";
import { MAX_STEPS, chatTools, systemPrompt, type ChatUIMessage } from "@/lib/chat/agent";
import { chatModel } from "@/lib/chat/model";
import { AppError, toErrorResponse } from "@/lib/errors";

// Margen sobre el timeout total de la generación (60 s) para que Vercel no corte antes.
export const maxDuration = 75;

// Historial corto: cada paso del agente reenvía todo el contexto, y el free tier limita tokens por minuto.
const MAX_HISTORY = 10;
const MAX_USER_CHARS = 1_000;

const bodySchema = z.object({ messages: z.array(z.unknown()).min(1).max(200) });

function textOf(message: ChatUIMessage): string {
  return message.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
}

/** Mensaje para el usuario sin filtrar detalles internos del proveedor. */
function friendlyError(error: unknown): string {
  const status = APICallError.isInstance(error) ? error.statusCode : undefined;
  const text = error instanceof Error ? error.message : String(error);
  // Solo estado y mensaje: el error completo incluye el prompt y los mensajes del usuario.
  console.error("[chat]", status ?? "", text);
  if (status === 429 || status === 503 || /quota|rate limit|resource.?exhausted|high demand|overloaded/i.test(text)) {
    return "El asistente está saturado en este momento. Intenta de nuevo en un minuto.";
  }
  if (status === 401 || status === 403 || /api key/i.test(text)) {
    return "El asistente no está configurado correctamente.";
  }
  if (/timeout|timed out|abort/i.test(text)) {
    return "La respuesta tardó demasiado. Intenta de nuevo.";
  }
  return "No pude completar la respuesta. Intenta de nuevo.";
}

export async function POST(request: Request) {
  try {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      throw new AppError(503, "El asistente no está configurado.");
    }

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw new AppError(400, "Cuerpo de la petición inválido.");
    }
    const body = bodySchema.safeParse(raw);
    if (!body.success) throw new AppError(400, "Mensajes inválidos.");

    let messages: ChatUIMessage[];
    try {
      // Valida estructura y que las llamadas a herramientas del historial coincidan con sus esquemas.
      messages = await validateUIMessages<ChatUIMessage>({ messages: body.data.messages.slice(-MAX_HISTORY), tools: chatTools });
    } catch {
      throw new AppError(400, "Mensajes inválidos.");
    }

    const last = messages[messages.length - 1];
    if (last.role !== "user") throw new AppError(400, "El último mensaje debe ser del usuario.");
    const question = textOf(last).trim();
    if (!question) throw new AppError(400, "Escribe una pregunta.");
    if (question.length > MAX_USER_CHARS) {
      throw new AppError(400, `La pregunta es muy larga (máximo ${MAX_USER_CHARS} caracteres).`);
    }

    // `tools` hace que el historial use toModelOutput: las gráficas anteriores viajan como resumen corto,
    // no con cientos de puntos. Además se quitan las llamadas a herramientas de turnos anteriores:
    // las cifras ya quedaron en el texto de las respuestas previas.
    const modelMessages = pruneMessages({
      messages: await convertToModelMessages(messages, { tools: chatTools }),
      toolCalls: "before-last-message",
      emptyMessages: "remove",
    });

    const result = streamText({
      model: chatModel(),
      system: systemPrompt(),
      messages: modelMessages,
      tools: chatTools,
      stopWhen: isStepCount(MAX_STEPS),
      maxOutputTokens: 1_024,
      temperature: 0.2,
      // Con clave de respaldo, el respaldo es el reintento. Sin ella, un reintento rápido
      // (más reintentos con espera exponencial superan el timeout y el usuario no ve el error).
      maxRetries: process.env.GOOGLE_GENERATIVE_AI_API_KEY_FALLBACK ? 0 : 1,
      onEnd: ({ totalUsage, steps }) => {
        // Solo métricas, sin contenido: permite vigilar el consumo frente al límite de tokens por minuto.
        console.info(`[chat] tokens entrada=${totalUsage.inputTokens ?? "?"} salida=${totalUsage.outputTokens ?? "?"} pasos=${steps.length}`);
      },
      // Si Gemini se queda en silencio, cortamos con un error claro en vez de dejar al usuario esperando.
      timeout: { totalMs: 60_000, firstChunkMs: 20_000, chunkMs: 15_000 },
      abortSignal: request.signal,
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({ stream: result.stream, onError: friendlyError }),
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
