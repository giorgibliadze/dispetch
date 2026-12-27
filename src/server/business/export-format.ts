export function spreadsheetText(value: unknown) {
  const text =
    value === null || value === undefined
      ? ""
      : value instanceof Date
        ? value.toISOString()
        : String(value);
  return /^[\s\p{Cc}\p{Cf}]*[=+@-]/u.test(text) ? "'" + text : text;
}
export function csv(rows: unknown[][]) {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map(
            (value) => '"' + spreadsheetText(value).replaceAll('"', '""') + '"',
          )
          .join(","),
      )
      .join("\r\n") +
    "\r\n"
  );
}
/**
 * Typed spreadsheet value: numbers and dates stay real Excel numbers/dates; text keeps the
 * formula-injection guard of spreadsheetText.
 */
export function spreadsheetCell(value: unknown) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return value;
  return spreadsheetText(value);
}
