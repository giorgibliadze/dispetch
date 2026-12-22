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
