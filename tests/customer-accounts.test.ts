import { describe, expect, it } from "vitest";
import { customerRegistration, login } from "../src/schemas/platform";
import { quoteInput } from "../src/schemas/business";

const valid = {
  firstName: "ნინო",
  lastName: "ბერიძე",
  phone: "+995555123456",
  email: "nino@example.com",
  password: "Long-Enough-Passphrase-1",
  passwordConfirmation: "Long-Enough-Passphrase-1",
  privacyAccepted: true,
};

describe("customer registration", () => {
  it("accepts a complete registration", () => {
    expect(customerRegistration.safeParse(valid).success).toBe(true);
  });
  it.each([
    ["role", { role: "OWNER" }],
    ["permissions", { permissions: ["BOOKING_WRITE"] }],
    ["isActive", { isActive: true }],
  ])("refuses a self-assigned %s", (_, extra) => {
    expect(customerRegistration.safeParse({ ...valid, ...extra }).success).toBe(
      false,
    );
  });
  it("requires matching passwords and privacy acceptance", () => {
    expect(
      customerRegistration.safeParse({
        ...valid,
        passwordConfirmation: "Different-Passphrase-1",
      }).success,
    ).toBe(false);
    expect(
      customerRegistration.safeParse({ ...valid, privacyAccepted: false })
        .success,
    ).toBe(false);
  });
  it("logs in only to known areas", () => {
    const base = { email: valid.email, password: valid.password };
    expect(login.safeParse({ ...base, area: "customer" }).success).toBe(true);
    expect(login.safeParse({ ...base, area: "owner" }).success).toBe(false);
  });
});

describe("location pricing input", () => {
  it("accepts a location and zone on quotes", () => {
    const parsed = quoteInput.parse({
      serviceId: "service-fuel",
      locationId: "location-tbilisi",
      zone: "OUTSIDE_CITY",
    });
    expect(parsed.zone).toBe("OUTSIDE_CITY");
    expect(
      quoteInput.safeParse({ serviceId: "s", zone: "SUBURB" }).success,
    ).toBe(false);
  });
});
