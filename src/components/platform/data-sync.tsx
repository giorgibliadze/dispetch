"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { DATA_CHANGED, DATA_CHANNEL } from "@/lib/data-sync";

// Only read-only lists/counters refresh automatically; never replace an editing form.
export function DataSync() {
  const pathname = usePathname(),
    router = useRouter();
  useEffect(() => {
    if (
      !/^\/(?:management\/(?:dashboard|drivers|bookings|customers|analytics|audit)|driver\/(?:dashboard|bookings)|drivers)\/?$/.test(
        pathname,
      )
    )
      return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 100);
    };
    const channel =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel(DATA_CHANNEL);
    if (channel)
      channel.onmessage = (event) => {
        if (event.data === DATA_CHANGED) refresh();
      };
    window.addEventListener(DATA_CHANGED, refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    // Other sessions/devices cannot receive a browser channel. Visible lists converge
    // within ten seconds without requiring a manual refresh or caching private data.
    const interval = setInterval(refresh, 10000);
    refresh();
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      channel?.close();
      window.removeEventListener(DATA_CHANGED, refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [pathname, router]);
  return null;
}
