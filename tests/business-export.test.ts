import { expect, it } from "vitest";
import { csv, spreadsheetText } from "../src/server/business/export-format";
it("neutralizes formulas, preserves Georgian and quotes CSV cells", () => {
  for (const value of [
    "=1+1",
    "\u00a0=1+1",
    "\ufeff@cmd",
    "\u200b+cmd",
    " +SUM(1)",
    "\t@cmd",
    "-1",
    "+995555004131",
  ])
    expect(spreadsheetText(value).startsWith("'")).toBe(true);
  const encoded = csv([["სახელი", 'A,"B"', "line\nvalue"]]);
  expect(encoded.startsWith("\uFEFF")).toBe(true);
  expect(encoded).toContain('"სახელი","A,""B""","line\nvalue"');
});
