import { APICallError, simulateReadableStream, streamText, wrapLanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { fallbackMiddleware, shouldFallback } from "./model";

const apiError = (statusCode: number) =>
  new APICallError({ message: `status ${statusCode}`, url: "https://example.test", requestBodyValues: {}, statusCode });

function textStream(text: string) {
  return {
    stream: simulateReadableStream({
      chunks: [
        { type: "text-start" as const, id: "1" },
        { type: "text-delta" as const, id: "1", delta: text },
        { type: "text-end" as const, id: "1" },
        {
          type: "finish" as const,
          finishReason: { unified: "stop" as const, raw: "stop" },
          usage: {
            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 1, text: 1, reasoning: 0 },
          },
        },
      ],
    }),
  };
}

async function answer(primaryError: APICallError) {
  const primary = new MockLanguageModelV4({
    doStream: async () => {
      throw primaryError;
    },
  });
  const fallback = new MockLanguageModelV4({ doStream: async () => textStream("respaldo") });
  const model = wrapLanguageModel({ model: primary, middleware: fallbackMiddleware(fallback) });
  const result = streamText({ model, prompt: "hola", maxRetries: 0, onError: () => {} });
  let text = "";
  for await (const delta of result.textStream) text += delta;
  return { text, fallbackCalls: fallback.doStreamCalls.length };
}

describe("modelo de respaldo", () => {
  it("usa la clave de respaldo cuando la principal responde 429", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await answer(apiError(429))).toEqual({ text: "respaldo", fallbackCalls: 1 });
  });

  it("no usa el respaldo ante un error que no es de cuota (400)", async () => {
    expect(await answer(apiError(400))).toEqual({ text: "", fallbackCalls: 0 });
  });

  it("reconoce cuota y saturación", () => {
    expect(shouldFallback(apiError(503))).toBe(true);
    expect(shouldFallback(new Error("Resource has been exhausted (e.g. check quota)."))).toBe(true);
    expect(shouldFallback(apiError(401))).toBe(false);
  });
});
