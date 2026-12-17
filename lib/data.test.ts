import { describe, expect, it } from "vitest";
import { dayKey, findGaps, getSeries, hourOfDay, parseCsv, summary, toColombiaIso } from "./data";

describe("parseCsv", () => {
  it("descarta filas inválidas sin lanzar error", () => {
    const csv = "timestamp,visible_stores\n2026-02-01T06:11:20-05:00,37\nbasura,abc\n2026-02-01T06:11:30-05:00,-1\n";
    const { points, invalidRows } = parseCsv(csv);
    expect(points).toHaveLength(1);
    expect(invalidRows).toBe(2);
  });

  it("rechaza un header inesperado", () => {
    expect(() => parseCsv("a,b\n1,2")).toThrow("Formato de datos inesperado");
  });
});

describe("dataset real", () => {
  it("carga los 67.141 puntos", () => {
    expect(getSeries()).toHaveLength(67141);
  });

  it("encuentra el pico global del 6 de febrero", () => {
    const s = summary();
    expect(s?.peak).toEqual({ value: 6198472, at: "2026-02-06T16:01:10-05:00" });
    expect(s?.from).toBe("2026-02-01T06:11:20-05:00");
    expect(s?.to).toBe("2026-02-11T15:00:00-05:00");
  });

  it("detecta los 17 huecos", () => {
    expect(findGaps()).toHaveLength(17);
  });

  it("devuelve null si el rango no tiene datos", () => {
    expect(summary(0, 1000)).toBeNull();
  });
});

describe("hora de Colombia", () => {
  it("convierte con offset fijo -05:00 sin importar la zona del servidor", () => {
    const t = Date.parse("2026-02-02T03:30:00Z"); // 22:30 del 1 feb en Colombia
    expect(toColombiaIso(t)).toBe("2026-02-01T22:30:00-05:00");
    expect(dayKey(t)).toBe("2026-02-01");
    expect(hourOfDay(t)).toBe(22);
  });
});
