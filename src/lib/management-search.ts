/** Keep business filters while resetting every management pagination key. */
export function managementSearchParams(
  current: URLSearchParams,
  value: string,
  fields?: FormData,
) {
  const next = new URLSearchParams(current);
  for (const key of [...next.keys()])
    if (key === "page" || key.endsWith("Page")) next.delete(key);
  if (fields)
    for (const [key, value] of fields)
      if (key !== "q" && key !== "page" && !key.endsWith("Page")) {
        const text = String(value).trim();
        if (text) next.set(key, text);
        else next.delete(key);
      }
  const q = value.trim();
  if (q) next.set("q", q);
  else next.delete("q");
  return next;
}
export function managementSearchFingerprint(params: URLSearchParams) {
  const sorted = new URLSearchParams(params);
  sorted.sort();
  return sorted.toString();
}
