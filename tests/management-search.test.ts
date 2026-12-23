import { describe, it, expect } from "vitest";
import {
  managementSearchParams,
  managementSearchFingerprint,
} from "../src/lib/management-search";
describe("management search URL state", () => {
  it("removes cleared and whitespace searches and resets every pagination scope", () => {
    for (const input of ["", "   ", "\t\n"]) {
      const p = managementSearchParams(
        new URLSearchParams(
          "q=old&page=3&ledgerPage=2&driversPage=7&status=COMPLETED&sort=priceDesc&categoryId=category",
        ),
        input,
      );
      expect(p.has("q")).toBe(false);
      expect(p.has("page")).toBe(false);
      expect(p.has("ledgerPage")).toBe(false);
      expect(p.has("driversPage")).toBe(false);
      expect(p.get("status")).toBe("COMPLETED");
      expect(p.get("sort")).toBe("priceDesc");
      expect(p.get("categoryId")).toBe("category");
    }
  });
  it("trims searches, encodes special characters, and preserves hidden reporting filters", () => {
    const p = managementSearchParams(
      new URLSearchParams(
        "createdFrom=2024-01-01&archived=all&sort=oldest&page=9",
      ),
      "  A & B / თბილისი  ",
    );
    expect(p.get("q")).toBe("A & B / თბილისი");
    expect(p.get("createdFrom")).toBe("2024-01-01");
    expect(p.get("archived")).toBe("all");
    expect(new URLSearchParams(p.toString()).get("q")).toBe("A & B / თბილისი");
  });
  it("applies current form filters without restoring stale search or pagination", () => {
    const f = new FormData();
    f.set("q", "outdated");
    f.set("sort", "name");
    f.set("status", "");
    f.set("page", "5");
    const p = managementSearchParams(
      new URLSearchParams(
        "q=old&sort=newest&status=PENDING&serviceId=service&page=4",
      ),
      " latest ",
      f,
    );
    expect(p.get("q")).toBe("latest");
    expect(p.get("sort")).toBe("name");
    expect(p.has("status")).toBe(false);
    expect(p.has("page")).toBe(false);
    expect(p.get("serviceId")).toBe("service");
  });
  it("acknowledges equivalent URLs independent of query parameter order", () => {
    expect(
      managementSearchFingerprint(new URLSearchParams("q=a&sort=newest")),
    ).toBe(managementSearchFingerprint(new URLSearchParams("sort=newest&q=a")));
  });
});
