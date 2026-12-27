import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  sanitizeSvg,
  UnsafeSvgError,
} from "../src/server/public-platform/svg-sanitize";
import { normalizeIcon } from "../src/server/public-platform/icon-processing";
import { spreadsheetCell } from "../src/server/business/export-format";

const svg = (body: string, attrs = 'viewBox="0 0 24 24"') =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${body}</svg>`;

describe("SVG sanitizer", () => {
  it("strips handlers, classes, links and style sheets but keeps the drawing", () => {
    const { svg: out, monochrome } = sanitizeSvg(
      svg(
        '<g onclick="x()" class="a"><path fill="#000" onmouseover="y()" d="M2 2h20v20H2z"/></g>',
        'viewBox="0 0 24 24" onload="alert(1)"',
      ),
    );
    expect(out).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g><path fill="#000" d="M2 2h20v20H2z"/></g></svg>',
    );
    expect(monochrome).toBe(true);
  });

  it.each([
    ["script", svg("<script>alert(1)</script>")],
    ["foreignObject", svg("<foreignObject><div>x</div></foreignObject>")],
    ["use", svg('<use href="https://example.com/a.svg#x"/>')],
    ["image", svg('<image href="https://example.com/a.png"/>')],
    ["style sheet", svg("<style>*{fill:red}</style>")],
    [
      "entity",
      "<!DOCTYPE svg [<!ENTITY x SYSTEM 'file:///etc/passwd'>]>" + svg("&x;"),
    ],
    ["CDATA", svg("<![CDATA[x]]>")],
    ["javascript url", svg('<path fill="url(javascript:alert(1))" d="M0 0"/>')],
    ["external url", svg('<path fill="url(https://e.com/#a)" d="M0 0"/>')],
    ["nested svg", svg(svg('<path d="M0 0"/>'))],
    [
      "no size",
      '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>',
    ],
  ])("rejects %s", (_, input) => {
    expect(() => sanitizeSvg(input)).toThrow(UnsafeSvgError);
  });

  it("accepts editor exports and lifts safe style colours", () => {
    const { svg: out, monochrome } = sanitizeSvg(
      `<?xml version="1.0" encoding="UTF-8"?>\n<!-- editor -->\n<svg xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns="http://www.w3.org/2000/svg" width="24" height="24" inkscape:version="1.3"><metadata><x:y xmlns:x="z">t</x:y></metadata><path style="fill:#ff0000;font-family:Arial;behavior:url(x.htc)" d="M2 2h9v9H2z"/><path style="fill:#00ff00 !important" fill="#000" d="M12 12h9v9h-9z"/></svg>`,
    );
    expect(out).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M2 2h9v9H2z" fill="#ff0000"/><path fill="#00ff00" d="M12 12h9v9h-9z"/></svg>',
    );
    expect(monochrome).toBe(false);
  });

  it("drops unsafe style values instead of keeping them", () => {
    const { svg: out } = sanitizeSvg(
      svg('<path style="fill:url(javascript:alert(1))" d="M2 2h9v9H2z"/>'),
    );
    expect(out).not.toMatch(/javascript|style/i);
  });

  it("treats gradients as multicolour", () => {
    expect(
      sanitizeSvg(
        svg(
          '<defs><linearGradient id="g"><stop offset="0" stop-color="#000"/></linearGradient></defs><path fill="url(#g)" d="M0 0h9v9z"/>',
        ),
      ).monochrome,
    ).toBe(false);
  });
});

describe("icon normalization", () => {
  const file = (data: BlobPart, type: string, name = "icon") =>
    new File([data], name, { type });

  it("stores sanitized SVG as SVG", async () => {
    const icon = await normalizeIcon(
      file(svg('<path onload="x()" d="M2 2h20v20H2z"/>'), "image/svg+xml"),
    );
    expect(icon.mimeType).toBe("image/svg+xml");
    expect(new TextDecoder().decode(icon.data)).not.toContain("onload");
    expect(icon.monochrome).toBe(true);
  });

  it("converts PNG to WebP and detects monochrome artwork", async () => {
    const glyph = await sharp({
      create: {
        width: 64,
        height: 64,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([
        {
          input: await sharp({
            create: { width: 40, height: 40, channels: 4, background: "#222" },
          })
            .png()
            .toBuffer(),
          left: 12,
          top: 12,
        },
      ])
      .png()
      .toBuffer();
    const icon = await normalizeIcon(file(glyph, "image/png"));
    expect(icon.mimeType).toBe("image/webp");
    expect(icon.monochrome).toBe(true);
    const photo = await sharp({
      create: { width: 64, height: 64, channels: 3, background: "#3a7" },
    })
      .composite([
        {
          input: await sharp({
            create: { width: 32, height: 32, channels: 3, background: "#e33" },
          })
            .png()
            .toBuffer(),
          left: 0,
          top: 0,
        },
      ])
      .png()
      .toBuffer();
    expect((await normalizeIcon(file(photo, "image/png"))).monochrome).toBe(
      false,
    );
  });

  it("rejects wrong types, disguised files and oversize uploads", async () => {
    await expect(
      normalizeIcon(file("GIF89a......", "image/png")),
    ).rejects.toMatchObject({ code: "INVALID_ICON_TYPE" });
    await expect(
      normalizeIcon(file("<html></html>", "text/html")),
    ).rejects.toMatchObject({ code: "INVALID_ICON_TYPE" });
    await expect(
      normalizeIcon(file(new Uint8Array(600 * 1024), "image/png")),
    ).rejects.toMatchObject({ code: "INVALID_ICON_SIZE" });
    await expect(
      normalizeIcon(file(svg("<script>1</script>"), "image/svg+xml")),
    ).rejects.toMatchObject({ code: "UNSAFE_SVG" });
  });
});

it("writes real numbers and dates to spreadsheets and guards text", () => {
  const when = new Date("2026-01-02T03:04:05Z");
  expect(spreadsheetCell(45.5)).toBe(45.5);
  expect(spreadsheetCell(when)).toBe(when);
  expect(spreadsheetCell(Number.NaN)).toBeNull();
  expect(spreadsheetCell("=SUM(A1)")).toBe("'=SUM(A1)");
});
