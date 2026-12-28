/** Where each sign-in area lives. Kept free of server imports so it can be unit tested. */
export const areaBase = {
  driver: "/driver",
  management: "/management",
  customer: "/account",
} as const;

/**
 * A same-site path inside the signed-in area (e.g. /account/orders?page=2), or null.
 * Rejects absolute, protocol-relative, backslash and control-character URLs so a
 * crafted link cannot send the user to another site or another role's area.
 */
export function safeNext(
  area: keyof typeof areaBase,
  next: string | null | undefined,
) {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    /[\\\u0000-\u001f]/.test(next)
  )
    return null;
  const base = areaBase[area];
  return next === base ||
    next.startsWith(base + "/") ||
    next.startsWith(base + "?")
    ? next
    : null;
}
