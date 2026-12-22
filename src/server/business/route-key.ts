// Exact address rules only: no inferred service areas or unverified geocoding.
export function normalizeRoute(value: string) {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("en-US");
}
export function routeKey(pickup: string, destination: string) {
  if (!pickup.trim() || !destination.trim()) return "";
  const key = `${normalizeRoute(pickup)} → ${normalizeRoute(destination)}`;
  return key.length <= 160 ? key : "";
}
