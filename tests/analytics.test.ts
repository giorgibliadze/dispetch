import { describe, it, expect } from "vitest";
import {
  analyticsPeriod,
  reportingBuckets,
  tbilisiMidnight,
} from "../src/lib/analytics-period";
import { gel, monotonePath } from "../src/lib/analytics-format";
describe("analytics calendar periods", () => {
  const now = new Date("2024-03-16T21:00:00Z");
  it("uses Tbilisi calendar days and equal preceding periods", () => {
    const p = analyticsPeriod({ preset: "last7" }, now);
    expect(p.from).toBe("2024-03-11");
    expect(p.to).toBe("2024-03-17");
    expect(p.start.toISOString()).toBe("2024-03-10T20:00:00.000Z");
    expect(p.previousFrom).toBe("2024-03-04");
    expect(p.previousTo).toBe("2024-03-10");
    expect(p.end.getTime() - p.start.getTime()).toBe(7 * 86400000);
  });
  it("handles leap months, year boundaries, preset overrides and custom years", () => {
    expect(analyticsPeriod({ preset: "previousMonth" }, now).to).toBe(
      "2024-02-29",
    );
    expect(
      analyticsPeriod({ preset: "last3Months" }, new Date("2024-01-10")).from,
    ).toBe("2023-11-01");
    expect(analyticsPeriod({ year: 2024, month: 2 }, now).to).toBe(
      "2024-02-29",
    );
    expect(
      analyticsPeriod({ preset: "today", from: "2000-01-01" }, now).from,
    ).toBe("2024-03-17");
  });
  it("rejects reversed ranges and malformed dates", () => {
    expect(() =>
      analyticsPeriod({ from: "2024-03-17", to: "2024-03-16" }),
    ).toThrow();
    expect(() => analyticsPeriod({ from: "2024-02-30" })).toThrow();
  });
  it("zero-fills and clips ISO-week buckets", () => {
    const p = analyticsPeriod({
      from: "2024-03-10",
      to: "2024-03-16",
      grain: "week",
    });
    expect(reportingBuckets(p)).toEqual([
      { period: "2024-03-04", from: "2024-03-10", to: "2024-03-10" },
      { period: "2024-03-11", from: "2024-03-11", to: "2024-03-16" },
    ]);
    expect(
      reportingBuckets(
        analyticsPeriod({ from: "2024-02-28", to: "2024-03-01" }),
      ),
    ).toHaveLength(3);
  });
  it("uses the IANA timezone for historical offsets", () => {
    expect(tbilisiMidnight("2024-03-11").toISOString()).toBe(
      "2024-03-10T20:00:00.000Z",
    );
    expect(tbilisiMidnight("2004-06-01").toISOString()).toBe(
      "2004-05-31T19:00:00.000Z",
    );
  });
});
describe("analytics presentation", () => {
  it("formats exact decimal currency without converting authoritative values to float", () => {
    expect(gel("123456789012345678.03", "en")).toBe(
      "123,456,789,012,345,678.03 GEL",
    );
    expect(gel(null, "ka")).toBe("N/A");
    expect(gel("0", "en")).toBe("0.00 GEL");
  });
  it("produces bounded monotone control points and supports empty/single data", () => {
    expect(monotonePath([])).toBe("");
    expect(monotonePath([{ x: 0, y: 1 }])).toBe("M0,1");
    const path = monotonePath([
      { x: 0, y: 0 },
      { x: 3, y: 3 },
      { x: 6, y: 0 },
    ]);
    expect(path).toContain("C1,1 2,3 3,3");
    expect(path).not.toContain("NaN");
  });
});
