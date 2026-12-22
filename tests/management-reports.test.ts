import { describe, it, expect } from "vitest";
import { reportFilters } from "../src/server/management/report-filters";
import { managementTranslation } from "../src/lib/management-copy";
describe("Tbilisi management reporting periods", () => {
  it("includes the full local today across a UTC boundary", () => {
    const f = reportFilters(
      { preset: "today" },
      new Date("2026-12-22T21:00:00Z"),
    );
    expect(f.from).toBe("2026-12-23");
    expect(f.start?.toISOString()).toBe("2026-12-22T20:00:00.000Z");
    expect(f.end?.toISOString()).toBe("2026-12-23T20:00:00.000Z");
  });
  it("resolves previous month across a year boundary", () => {
    const f = reportFilters(
      { preset: "previousMonth" },
      new Date("2027-01-06T12:00:00Z"),
    );
    expect(f.from).toBe("2026-12-01");
    expect(f.to).toBe("2026-12-31");
  });
  it("covers seven inclusive local days", () => {
    const f = reportFilters(
      { preset: "last7" },
      new Date("2026-12-23T12:00:00Z"),
    );
    expect(f.from).toBe("2026-12-17");
    expect(f.to).toBe("2026-12-23");
  });
  it("rejects reversed custom dates and invalid pagination", () => {
    expect(() =>
      reportFilters({ from: "2026-12-24", to: "2026-12-23" }),
    ).toThrow();
    expect(() => reportFilters({ page: 0 })).toThrow();
  });
  it("localizes management financial and workflow terms in every language", () => {
    for (const l of ["ka", "en", "ru"] as const)
      for (const k of [
        "companyShare",
        "driverShare",
        "clearFilters",
        "temporaryTariff",
        "reportingNote",
        "customerPayment",
      ])
        expect(managementTranslation(k, l)).toBeTruthy();
  });
});
