import { describe, it, expect } from "vitest";
import { resolveOfficeMap } from "../src/lib/company-office-map";
import { companyPageCopy } from "../src/lib/company-page-copy";
describe("company page location and localized content", () => {
  it("never invents a map or directions for an unverified office address", () => {
    expect(resolveOfficeMap({ map: null, address: "berbukis 10" }, {})).toEqual(
      { embed: null, directions: null },
    );
    for (const embedUrl of [
      "javascript:alert(1)",
      "https://evil.example/maps/embed?pb=x",
      "http://www.google.com/maps/embed?pb=x",
      "https://www.google.com.evil.example/maps/embed?pb=x",
      "https://www.google.com/maps/embedevil?pb=x",
      "https://user:password@www.google.com/maps/embed?pb=x",
    ])
      expect(
        resolveOfficeMap({ map: null, address: "berbukis 10" }, { embedUrl })
          .embed,
      ).toBeNull();
  });
  it("uses an explicitly configured standard Google embed and directions link", () => {
    const embedUrl =
        "https://www.google.com/maps/embed?pb=operator-supplied-location",
      directionsUrl =
        "https://www.google.com/maps/dir/?api=1&destination=verified-location";
    expect(
      resolveOfficeMap(
        { map: null, address: "berbukis 10" },
        { embedUrl, directionsUrl },
      ),
    ).toEqual({ embed: embedUrl, directions: directionsUrl });
  });
  it("retains verified coordinates as the directions destination", () => {
    const map = "https://maps.google.com/maps?q=41.7,44.8&z=15&output=embed";
    expect(
      resolveOfficeMap(
        { map, address: "berbukis 10" },
        { directionsUrl: "https://evil.example/" },
      ),
    ).toEqual({
      embed: map,
      directions:
        "https://www.google.com/maps/dir/?api=1&destination=41.7%2C44.8",
    });
  });
  it("provides localized metadata, process, validation and FAQ copy", () => {
    for (const language of ["ka", "en", "ru"] as const) {
      const p = companyPageCopy(language);
      for (const key of [
        "aboutTitle",
        "contactTitle",
        "heroTitle",
        "step5Title",
        "validation",
        "phoneError",
        "faq5",
        "answer5",
      ] as const)
        expect(p(key).length).toBeGreaterThan(8);
      expect(p("aboutTitle")).not.toBe(p("contactTitle"));
    }
  });
});
