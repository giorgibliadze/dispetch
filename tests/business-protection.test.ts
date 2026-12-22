import { describe, expect, it, beforeEach } from "vitest";
import { randomBytes } from "node:crypto";
import { identity, protect, reveal } from "../src/server/business/protection";
describe("private document protection", () => {
  beforeEach(() => {
    process.env.DATA_PROTECTION_KEY = randomBytes(32).toString("hex");
  });
  it("preserves leading zeros and uses stable private identity matching", () => {
    const first = identity("00123456789"),
      second = identity("00123456789");
    expect(first.personalIdLookup).toBe(second.personalIdLookup);
    expect(first.personalIdCipher).not.toBe(second.personalIdCipher);
    expect(first.personalIdLast4).toBe("6789");
    expect(
      reveal(
        Buffer.from(first.personalIdCipher, "base64"),
        "personal-id",
      ).toString(),
    ).toBe("00123456789");
  });
  it("binds encrypted bytes to the document and rejects modified data", () => {
    const encrypted = protect(Buffer.from("synthetic-document"), "document:a");
    expect(reveal(encrypted, "document:a").toString()).toBe(
      "synthetic-document",
    );
    expect(() => reveal(encrypted, "document:b")).toThrow();
    encrypted[encrypted.length - 1] ^= 1;
    expect(() => reveal(encrypted, "document:a")).toThrow();
  });
  it("requires explicit encryption configuration and valid identity format", () => {
    expect(() => identity("123")).toThrow();
    delete process.env.DATA_PROTECTION_KEY;
    expect(() => protect(Buffer.from("x"), "x")).toThrow(
      "PRIVACY_NOT_CONFIGURED",
    );
  });
});
