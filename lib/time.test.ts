import { describe, expect, it } from "vitest";
import { formatDateTime, formatHour, formatHourRange, formatHourTick, formatTime } from "./time";

const t = Date.parse("2026-02-06T16:01:10-05:00");
const midnight = Date.parse("2026-02-06T00:05:00-05:00");

describe("formato de hora", () => {
  it("24 h por defecto", () => {
    expect(formatTime(t)).toBe("16:01");
    expect(formatDateTime(t)).toBe("06 feb 16:01");
    expect(formatHourRange(16)).toBe("16:00 a 16:59");
  });

  it("12 h con a. m. / p. m. y las 12 en vez de 0", () => {
    expect(formatTime(t, "12h")).toBe("4:01 p. m.");
    expect(formatDateTime(midnight, "12h")).toBe("06 feb 12:05 a. m.");
    expect(formatHour(12, "12h")).toBe("12:00 p. m.");
    expect(formatHourTick(0, "12h")).toBe("12 am");
    expect(formatHourTick(16, "12h")).toBe("4 pm");
  });
});
