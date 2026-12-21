import { describe, it, expect } from "vitest";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
describe("runtime and developer boundaries", () => {
  it("does not expose reset or browser-writable role routes", () => {
    expect(existsSync("src/app/api/demo-reset/route.ts")).toBe(false);
    expect(existsSync("src/app/api/demo-session/route.ts")).toBe(false);
  });
  it("does not initialize fixtures or switch identities in the browser", () => {
    const source = readFileSync("public/workspace.js", "utf8");
    expect(source).not.toMatch(
      /\/api\/demo-(reset|session)|function (resetDocs|resetDrivers|resetSuite|selectRole)|Date\.now\(\)\)\.slice\(-13\)/,
    );
    expect(source).toContain("const role = activeSession.role");
  });
  it("never imports development fixtures into application runtime", () => {
    function files(path: string): string[] {
      return readdirSync(path, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? files(join(path, entry.name))
          : [join(path, entry.name)],
      );
    }
    for (const file of files("src"))
      expect(readFileSync(file, "utf8")).not.toMatch(
        /from\s+["'][^"']*seed[^"']*["']/,
      );
  });
  it("has no public development controls in the application shell", () => {
    const source = readFileSync("src/components/reference-markup.ts", "utf8");
    expect(source).not.toMatch(
      /id="(?:reset|roles|activeDriver)"|class="demo-(?:badge|warning)"|data-role=/,
    );
  });
});
