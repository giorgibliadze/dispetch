import { describe, it, expect } from "vitest";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import {
  normalizeImage,
  MAX_IMAGE_BYTES,
} from "../src/server/public-platform/image-processing";
import {
  contactInput,
  flowInput,
  publicProfileInput,
} from "../src/schemas/public-platform";
import {
  publicDriverSelect,
  publicDriverWhere,
} from "../src/server/public-platform/projections";
describe("public booking and upload boundaries", () => {
  it("does not select private or financial data for the public directory", () => {
    expect(JSON.stringify(publicDriverSelect)).not.toMatch(
      /"(?:user|phone|email|price|capacity|data|licensePlate|bookings|transactions|passwordHash)"/,
    );
    expect(publicDriverWhere().publicConsent).toBe(true);
    expect(publicDriverWhere().publicListingAuthorized).toBe(true);
  });
  it("rejects public mass assignment and malformed contact messages", () => {
    expect(
      contactInput.safeParse({
        fullName: "Contact",
        phone: "555004131",
        email: "bad",
        subject: "Test",
        message: "Hello",
      }).success,
    ).toBe(false);
    expect(
      publicProfileInput.safeParse({ publicListingAuthorized: true }).success,
    ).toBe(false);
    const payload = {
      idempotencyKey: randomUUID(),
      vehicleCategoryId: "category-small",
      customerName: "Customer",
      customerPhone: "555004131",
      manufacturer: "Toyota",
      model: "Yaris",
      productionYear: 2025,
      vehicleCondition: "RUNNING",
      pickup: "Tbilisi",
      destination: "Batumi",
      transportationDate: "2027-06-01",
    };
    expect(flowInput.safeParse(payload).success).toBe(true);
    expect(
      flowInput.safeParse({ ...payload, assignedDriverId: "unauthorized" })
        .success,
    ).toBe(false);
  });
  it("validates, re-encodes and strips image metadata", async () => {
    const data = await sharp({
      create: { width: 40, height: 32, channels: 3, background: "#d75a13" },
    })
      .withMetadata({ exif: { IFD0: { Artist: "Private metadata" } } })
      .jpeg()
      .toBuffer();
    const result = await normalizeImage(
      new File([new Uint8Array(data)], "vehicle.jpg", { type: "image/jpeg" }),
    );
    const meta = await sharp(result.data).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(40);
    expect(meta.exif).toBeUndefined();
    expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
  });
  it("rejects SVG, MIME spoofing, corrupt files and oversized uploads", async () => {
    await expect(
      normalizeImage(new File(["<svg/>"], "x.svg", { type: "image/svg+xml" })),
    ).rejects.toThrow();
    await expect(
      normalizeImage(
        new File(["<script>alert(1)</script>"], "x.png", { type: "image/png" }),
      ),
    ).rejects.toThrow();
    await expect(
      normalizeImage(
        new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], "big.png", {
          type: "image/png",
        }),
      ),
    ).rejects.toThrow();
    await expect(
      normalizeImage(
        new File(
          [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])],
          "broken.png",
          { type: "image/png" },
        ),
      ),
    ).rejects.toThrow();
  });
});
