import { describe, expect, it } from "vitest";
import { businessBooking, quoteInput } from "../src/schemas/business";
import {
  dayMinute,
  fitsWindow,
  localInstant,
  weekday,
} from "../src/server/business/time";
describe("business booking boundaries", () => {
  it("uses Tbilisi time consistently across midnight", () => {
    expect(localInstant("2027-01-02", 30).toISOString()).toBe(
      "2027-01-01T20:30:00.000Z",
    );
    expect(dayMinute(new Date("2027-01-01T20:30:00Z"))).toEqual({
      day: "2027-01-02",
      minute: 30,
    });
  });
  it("accepts only entire service ranges within a working window", () => {
    const day = "2027-01-02",
      windows = [
        {
          weekday: weekday(day),
          startMinute: 540,
          endMinute: 1080,
          enabled: true,
        },
      ];
    expect(
      fitsWindow(localInstant(day, 540), localInstant(day, 600), windows),
    ).toBe(true);
    expect(
      fitsWindow(localInstant(day, 1050), localInstant(day, 1110), windows),
    ).toBe(false);
    expect(
      fitsWindow(localInstant(day, 540), localInstant(day, 600), [
        { ...windows[0], enabled: false },
      ]),
    ).toBe(false);
  });
  it("loads both request and quote schemas and rejects contradictory conditions", () => {
    expect(quoteInput.parse({ serviceId: "service" }).routeKey).toBe("");
    const result = businessBooking.safeParse({
      idempotencyKey: "01941b73-1713-7b5b-94bf-696a787f0328",
      serviceId: "service",
      preferredDriverId: null,
      transportationDate: "2027-01-02",
      preferredTime: "09:00",
      firstName: "Test",
      lastName: "Test",
      customerPhone: "555004131",
      personalId: "00123456789",
      privacyAccepted: true,
      pickup: "Test",
      engineStarts: false,
      vehicleDrives: true,
      expectedPrice: null,
      expectedPriceRuleId: null,
    });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(
        result.error.issues.some((i) => i.path[0] === "vehicleDrives"),
      ).toBe(true);
  });
});

import { translator } from "../src/lib/platform-i18n";
it("localizes new form controls in every supported language", () => {
  const keys = [
    "documents",
    "reviewNote",
    "personalId",
    "legalName",
    "registrationNumber",
    "legalAddress",
    "taxLabel",
    "taxRate",
    "retentionPolicy",
    "documentRetentionDays",
    "invoiceLegalConfirmed",
    "emergencyAlwaysAvailable",
    "serviceId",
    "categoryId",
    "vehicleCategoryId",
    "transporterTypeId",
    "vehicleBodyType",
    "supportsNonDriving",
    "supportsNonStarting",
    "enabled",
    "maxVehicles",
    "nameKa",
    "nameEn",
    "nameRu",
    "descriptionKa",
    "descriptionEn",
    "descriptionRu",
    "description",
    "imagePath",
    "isActive",
    "requiresVehicle",
    "requiresCategory",
    "requiresContainer",
    "durationMinutes",
    "slotIntervalMinutes",
    "fuelType",
    "fuelLitres",
    "assistanceType",
    "incidentDescription",
    "recoveryNote",
    "driverInstructions",
    "priceSnapshot",
    "priceCurrency",
    "routeKey",
  ];
  const missing = (["ka", "en", "ru"] as const).flatMap((language) =>
    keys
      .filter((key) => translator(language)(key) === key)
      .map((key) => `${language}:${key}`),
  );
  expect(missing).toEqual([]);
});
