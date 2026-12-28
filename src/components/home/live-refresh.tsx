"use client";
import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

/**
 * Re-fetches the page's server data on an interval so live figures stay current.
 * Skips hidden tabs and open dialogs (booking or sign-in), and catches up when the tab returns.
 */
export function LiveRefresh({ intervalMs = 45000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const tick = () => {
      if (document.hidden || document.querySelector("dialog[open]")) return;
      if (Date.now() - last < intervalMs - 1000) return;
      last = Date.now();
      startTransition(() => router.refresh());
    };
    const timer = window.setInterval(tick, intervalMs);
    const onVisible = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, intervalMs]);
  return null;
}
