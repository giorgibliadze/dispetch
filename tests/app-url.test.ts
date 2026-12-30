import { describe, expect, it } from "vitest";
import { allowedOrigins, appUrl } from "../src/server/platform/app-url";

describe("app address", () => {
  it("prefers APP_URL, then the Vercel production domain, then localhost", () => {
    expect(appUrl({ APP_URL: "https://gatdispech.ge" })).toBe(
      "https://gatdispech.ge",
    );
    expect(
      appUrl({ VERCEL_PROJECT_PRODUCTION_URL: "dispetch-alpha.vercel.app" }),
    ).toBe("https://dispetch-alpha.vercel.app");
    expect(appUrl({})).toBe("http://localhost:3100");
  });
  it("accepts only the configured and platform-provided origins", () => {
    const origins = allowedOrigins({
      VERCEL_PROJECT_PRODUCTION_URL: "dispetch-alpha.vercel.app",
      VERCEL_URL: "dispetch-abc123.vercel.app",
    });
    expect(origins.has("https://dispetch-alpha.vercel.app")).toBe(true);
    expect(origins.has("https://dispetch-abc123.vercel.app")).toBe(true);
    expect(origins.has("https://evil.example")).toBe(false);
    expect(origins.has("http://dispetch-alpha.vercel.app")).toBe(false);
    expect([...allowedOrigins({})]).toEqual(["http://localhost:3100"]);
  });
});
