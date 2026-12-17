import { describe, expect, it } from "vitest";
import {
  chartSummaryForModel,
  compararDias,
  detectarCaidas,
  graficar,
  isToolError,
  parseInstant,
  perfilHorario,
  resolveRange,
  resumen,
  valorEn,
} from "./tools";

describe("parseInstant", () => {
  it("interpreta fechas sin zona como hora Colombia", () => {
    expect(parseInstant("2026-02-08T18:31", "start")).toBe(Date.parse("2026-02-08T18:31:00-05:00"));
    expect(parseInstant("2026-02-08", "start")).toBe(Date.parse("2026-02-08T00:00:00-05:00"));
    expect(parseInstant("2026-02-08", "end")).toBe(Date.parse("2026-02-08T23:59:59-05:00"));
  });

  it("respeta una zona explícita y rechaza texto libre", () => {
    expect(parseInstant("2026-02-08T23:31:00Z", "start")).toBe(Date.parse("2026-02-08T18:31:00-05:00"));
    expect(parseInstant("el viernes", "start")).toBeNull();
  });
});

describe("resolveRange", () => {
  it("un solo día completo cubre ese día", () => {
    const r = resolveRange("2026-02-06");
    expect(r).toEqual({ from: Date.parse("2026-02-06T00:00:00-05:00"), to: Date.parse("2026-02-06T23:59:59-05:00") });
  });

  it("rechaza rangos invertidos y fuera del dataset", () => {
    expect(resolveRange("2026-02-08", "2026-02-07")).toEqual({ error: "La fecha inicial debe ser anterior a la final." });
    const out = resolveRange("2025-01-01");
    expect(isToolError(out) && out.error).toContain("fuera del dataset");
  });
});

describe("herramientas", () => {
  it("resumen del 6 feb devuelve el pico global", () => {
    const r = resumen({ desde: "2026-02-06" });
    expect(isToolError(r)).toBe(false);
    if (!isToolError(r)) expect(r.peak).toEqual({ value: 6198472, at: "2026-02-06T16:01:10-05:00" });
  });

  it("perfil horario omite las horas sin datos", () => {
    const r = perfilHorario({});
    if (isToolError(r)) throw new Error(r.error);
    expect(r.horas.some((h) => h.hora === 3)).toBe(false);
    expect(r.horas).toHaveLength(19);
  });

  it("comparar días reporta los días que no existen", () => {
    const r = compararDias({ dias: ["2026-02-06", "2026-02-20"] });
    if (isToolError(r)) throw new Error(r.error);
    expect(r.dias.map((d) => d.day)).toEqual(["2026-02-06"]);
    expect(r.sin_datos).toEqual(["2026-02-20"]);
  });

  it("detecta la caída del 8 feb", () => {
    const r = detectarCaidas({ desde: "2026-02-08" });
    if (isToolError(r)) throw new Error(r.error);
    expect(r.total).toBe(1);
    expect(r.incidentes[0]).toMatchObject({ start: "2026-02-08T18:31:30-05:00", drop: 853139 });
  });

  it("valor_en encuentra la medición o informa el hueco", () => {
    expect(valorEn({ fecha_hora: "2026-02-06T16:01:10" })).toEqual({
      found: true,
      at: "2026-02-06T16:01:10-05:00",
      value: 6198472,
    });
    const gap = valorEn({ fecha_hora: "2026-02-07T03:00" });
    expect(gap).toMatchObject({ found: false, previous: { at: expect.stringContaining("2026-02-07T00:06") } });
  });
});

describe("graficar", () => {
  it("serie de un día por minuto con la caída marcada", () => {
    const r = graficar({ tipo: "serie", desde: "2026-02-08" });
    if (isToolError(r) || r.tipo !== "serie") throw new Error("tipo inesperado");
    expect(r.intervalo).toBe("minuto");
    expect(r.caidas).toHaveLength(1);
    expect(r.titulo).toBe("Tiendas visibles, 08 feb");
  });

  it("comparar_dias arma una fila por hora con una columna por día", () => {
    const r = graficar({ tipo: "comparar_dias", dias: ["2026-02-06", "2026-02-08"] });
    if (isToolError(r) || r.tipo !== "comparar_dias") throw new Error("tipo inesperado");
    expect(r.filas).toHaveLength(24);
    expect(r.filas[16]["2026-02-06"]).toBeGreaterThan(r.filas[16]["2026-02-08"] ?? 0);
  });

  it("caidas_por_dia incluye días en cero", () => {
    const r = graficar({ tipo: "caidas_por_dia" });
    if (isToolError(r) || r.tipo !== "caidas_por_dia") throw new Error("tipo inesperado");
    expect(r.filas).toHaveLength(11);
    expect(r.filas.reduce((n, f) => n + f.caidas, 0)).toBe(7);
    expect(r.filas.find((f) => f.day === "2026-02-01")?.caidas).toBe(0);
  });

  it("el modelo recibe un resumen corto, no los puntos", () => {
    const r = graficar({ tipo: "serie" });
    const text = chartSummaryForModel(r);
    expect(text.length).toBeLessThan(300);
    expect(text).toContain("mostrada al usuario");
  });

  it("devuelve error legible con parámetros incompletos", () => {
    expect(graficar({ tipo: "comparar_dias", dias: ["2026-02-06"] })).toMatchObject({ error: expect.stringContaining("entre 2") });
  });
});
