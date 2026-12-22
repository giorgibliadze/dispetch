import { describe, it, expect } from "vitest";
import { financeTotals } from "../src/server/platform/money";
import {
  registration,
  publicBooking,
  changeStatus,
  employeeCreate,
} from "../src/schemas/platform";
import { hashPassword, verifyPassword } from "../src/server/platform/passwords";
describe("platform boundaries", () => {
  it("uses exact decimal arithmetic for paid and outstanding entries", () => {
    expect(
      financeTotals([
        { amount: "0.10", type: "REVENUE", paymentStatus: "PAID" },
        { amount: "0.20", type: "REVENUE", paymentStatus: "PAID" },
        { amount: "0.07", type: "ADDITIONAL_EXPENSE", paymentStatus: "PAID" },
        { amount: "25.25", type: "DRIVER_PAYMENT", paymentStatus: "UNPAID" },
      ]),
    ).toEqual({
      revenue: "0.30",
      expenses: "0.07",
      profit: "0.23",
      outstandingRevenue: "0.00",
      outstandingExpenses: "25.25",
    });
  });
  it("rejects public privilege and financial fields", () => {
    expect(
      publicBooking.safeParse({ role: "OWNER", amount: "100" }).success,
    ).toBe(false);
    expect(registration.safeParse({ role: "OWNER" }).success).toBe(false);
    expect(employeeCreate.safeParse({ role: "OWNER" }).success).toBe(false);
  });
  it("requires a cancellation reason and confirmation", () => {
    expect(
      changeStatus.safeParse({
        status: "CANCELLED",
        version: 0,
        reason: "",
        confirmed: true,
      }).success,
    ).toBe(false);
    expect(
      changeStatus.safeParse({
        status: "CANCELLED",
        version: 0,
        reason: "Customer request",
        confirmed: true,
      }).success,
    ).toBe(true);
  });
  it("salts password hashes and verifies without accepting a wrong password", async () => {
    const a = await hashPassword("correct-passphrase"),
      b = await hashPassword("correct-passphrase");
    expect(a).not.toBe(b);
    expect(await verifyPassword("correct-passphrase", a)).toBe(true);
    expect(await verifyPassword("wrong-passphrase", a)).toBe(false);
  });
});
