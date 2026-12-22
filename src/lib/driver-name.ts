export function cleanLegacyName(value: string) {
  return value.replace(/\s*\((?:დემო|demo|демо)\)/gi, "").trim();
}
