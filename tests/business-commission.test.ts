import { it, expect } from "vitest";
import { commission } from "../src/server/business/commission";
it("rounds commission once and preserves gross = commission + payout", () => {
  for (const [gross, expected] of [
    ["100.05", "15.01"],
    ["0.10", "0.02"],
    ["0.00", "0.00"],
    ["999999999999.99", "150000000000.00"],
  ]) {
    const r = commission(gross);
    expect(r.companyCommission.toFixed(2)).toBe(expected);
    expect(r.companyCommission.add(r.driverPayout).toFixed(2)).toBe(gross);
  }
});
