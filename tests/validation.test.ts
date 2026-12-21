import { describe, it, expect } from "vitest";
import { listingSchema, workspaceSchema } from "../src/schemas/workspace";
import { mayChangeListing } from "../src/server/auth/permissions";
import seed from "../prisma/seed-data.json";
const listing = listingSchema.parse(seed[0]);
describe("transport data boundaries", () => {
  it("accepts all inspected synthetic listings", () =>
    expect(listingSchema.array().safeParse(seed).success).toBe(true));
  it("rejects invalid prices, VINs and unknown statuses", () => {
    for (const patch of [{ price: -1 }, { vin: "invalid" }, { status: "paid" }])
      expect(listingSchema.safeParse({ ...listing, ...patch }).success).toBe(
        false,
      );
  });
  it("rejects unknown persistence namespaces", () =>
    expect(workspaceSchema.safeParse({ secrets: {} }).success).toBe(false));
  it("prevents terminal and other customer listing changes", () => {
    expect(
      mayChangeListing({ role: "terminal", driver: "" }, listing, {
        ...listing,
        price: 10,
      }),
    ).toBe(false);
    expect(
      mayChangeListing(
        { role: "customer", driver: "" },
        { ...listing, mine: false },
        listing,
      ),
    ).toBe(false);
  });
  it("allows assigned driver to start transport but prevents skipping delivery", () => {
    const before = { ...listing, status: "assigned" as const, driver: "demo" };
    expect(
      mayChangeListing({ role: "driver", driver: "demo" }, before, {
        ...before,
        status: "transit",
      }),
    ).toBe(true);
    expect(
      mayChangeListing({ role: "driver", driver: "demo" }, before, {
        ...before,
        status: "delivered",
      }),
    ).toBe(false);
  });
});

describe("driver object and ownership boundaries", () => {
  it("accepts taking an open record regardless of object key order", () => {
    expect(
      mayChangeListing({ role: "driver", driver: "demo" }, listing, {
        ...listing,
        driver: "demo",
        status: "assigned",
      }),
    ).toBe(true);
  });
  it("rejects a customer skipping to delivered", () => {
    expect(
      mayChangeListing({ role: "customer", driver: "" }, listing, {
        ...listing,
        status: "delivered",
      }),
    ).toBe(false);
  });
  it("preserves another driver offer", () => {
    expect(
      mayChangeListing({ role: "driver", driver: "other" }, listing, {
        ...listing,
        offers: [],
      }),
    ).toBe(false);
  });
});
