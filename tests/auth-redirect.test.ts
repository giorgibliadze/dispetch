import { describe, expect, it } from "vitest";
import { safeNext } from "../src/lib/auth-redirect";

describe("safeNext: post-sign-in redirect stays inside the account's own area", () => {
  it("keeps paths inside the area", () => {
    expect(safeNext("customer", "/account/orders")).toBe("/account/orders");
    expect(safeNext("customer", "/account/orders?page=2")).toBe(
      "/account/orders?page=2",
    );
    expect(safeNext("customer", "/account")).toBe("/account");
    expect(safeNext("driver", "/driver/bookings/abc")).toBe(
      "/driver/bookings/abc",
    );
  });
  it("rejects another role's area", () => {
    expect(safeNext("customer", "/driver/dashboard")).toBeNull();
    expect(safeNext("driver", "/account/orders")).toBeNull();
    expect(safeNext("customer", "/management/dashboard")).toBeNull();
    expect(safeNext("driver", "/management/finance")).toBeNull();
  });
  it("rejects look-alike prefixes and public pages", () => {
    expect(safeNext("customer", "/accounting")).toBeNull();
    expect(safeNext("driver", "/drivers")).toBeNull();
    expect(safeNext("customer", "/")).toBeNull();
  });
  it("rejects off-site and malformed destinations", () => {
    for (const next of [
      "https://evil.example/account",
      "//evil.example/account",
      "/\\evil.example",
      "/account\\..\\x",
      "/account/orders\n",
      "account/orders",
      "",
      undefined,
      null,
    ])
      expect(safeNext("customer", next)).toBeNull();
  });
});
