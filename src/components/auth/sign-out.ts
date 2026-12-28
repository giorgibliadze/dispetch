"use client";
/** Private areas a signed-out visitor must leave. */
const privateArea = /^\/(account|driver)(\/|$)/;

/**
 * Ends the session on the server, then reloads with a full navigation so no page part
 * keeps account data in memory. Protected pages send the visitor home instead.
 */
export async function signOut() {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } finally {
    const path = window.location.pathname;
    window.location.assign(
      privateArea.test(path) && !/\/(login|register)$/.test(path)
        ? "/"
        : path + window.location.search,
    );
  }
}
