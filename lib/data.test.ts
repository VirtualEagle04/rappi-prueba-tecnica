import { describe, expect, it } from "vitest";
import {
  aggregate,
  dailyStats,
  dayHourMatrix,
  dayKey,
  detectDrops,
  findGaps,
  getSeries,
  hourOfDay,
  hourlyProfile,
  parseCsv,
  summary,
  toColombiaIso,
} from "./data";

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

describe("detectDrops", () => {
  it("agrupa cada caída en un solo incidente", () => {
    const drops = detectDrops();
    expect(drops).toHaveLength(7);
    const feb8 = drops.find((d) => d.start.startsWith("2026-02-08T18:31"));
    const feb9 = drops.find((d) => d.start.startsWith("2026-02-09T20:45"));
    expect(feb8).toMatchObject({ end: "2026-02-08T18:32:40-05:00", drop: 853139, pct: 22.9 });
    expect(feb9).toMatchObject({ end: "2026-02-09T20:46:10-05:00", drop: 500160 });
  });

  it("no cuenta como caída el salto que cruza un hueco", () => {
    const t0 = Date.parse("2026-02-01T23:59:50-05:00");
    const points = [
      { t: t0, v: 1_000_000 },
      { t: t0 + 6 * 3_600_000, v: 0 },
    ];
    expect(detectDrops(100_000, undefined, undefined, points)).toEqual([]);
  });
});

describe("aggregate", () => {
  it("usa intervalos por hora en rangos largos e inserta nulos en los huecos", () => {
    const series = aggregate();
    expect(series).toHaveLength(210);
    expect(series.filter((p) => p.avg === null)).toHaveLength(10);
  });

  it("usa intervalos por minuto en un solo día", () => {
    const from = Date.parse("2026-02-09T00:00:00-05:00");
    const to = Date.parse("2026-02-09T23:59:59-05:00");
    const series = aggregate(from, to);
    expect(series[1].ts - series[0].ts).toBe(60_000);
  });
});

describe("perfiles", () => {
  it("deja en null las horas sin datos (madrugada)", () => {
    const profile = hourlyProfile();
    expect(profile).toHaveLength(24);
    expect(profile.slice(1, 6).every((h) => h.avg === null)).toBe(true);
    expect(profile[16].avg).toBeGreaterThan(5_000_000);
  });

  it("calcula una fila por día con su pico", () => {
    const days = dailyStats();
    expect(days).toHaveLength(11);
    expect(days.find((d) => d.day === "2026-02-06")?.peak).toBe(6198472);
  });

  it("arma la matriz día por hora coherente con los perfiles", () => {
    const matrix = dayHourMatrix();
    expect(matrix).toHaveLength(11);
    expect(matrix.every((row) => row.hours.length === 24)).toBe(true);
    const feb6 = matrix.find((r) => r.day === "2026-02-06")!;
    expect(feb6.hours[3]).toBeNull(); // madrugada sin datos
    expect(feb6.hours[16]).toBeGreaterThan(5_000_000);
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
