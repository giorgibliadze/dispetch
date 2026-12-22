"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { HeaderPreferences } from "@/components/layout/header-preferences";
import type { Locale } from "@/lib/platform-i18n";
export function LocaleBridge() {
  const router = useRouter();
  useEffect(() => {
    try {
      const cookie = document.cookie.match(
        /(?:^|; )gat-locale=(ka|en|ru)(?:;|$)/,
      )?.[1];
      const stored = localStorage.getItem("autoload-language");
      if (cookie) localStorage.setItem("autoload-language", cookie);
      else if (stored && ["ka", "en", "ru"].includes(stored)) {
        document.cookie = `gat-locale=${stored}; Path=/; SameSite=Lax; Max-Age=31536000`;
        if (document.documentElement.lang !== stored) {
          document.documentElement.lang = stored;
          router.refresh();
        }
      }
    } catch {}

    const onChange = (event: Event) => {
      const target = event.target;
      if (
        target instanceof HTMLSelectElement &&
        target.id === "lang" &&
        ["ka", "en", "ru"].includes(target.value)
      ) {
        document.cookie = `gat-locale=${target.value}; Path=/; SameSite=Lax; Max-Age=31536000`;
        try {
          localStorage.setItem("autoload-language", target.value);
        } catch {}
        document.documentElement.lang = target.value;
        router.refresh();
      }
    };
    document.addEventListener("change", onChange);
    return () => document.removeEventListener("change", onChange);
  }, [router]);
  return null;
}
export function Preferences({ language }: { language: Locale }) {
  return (
    <>
      <LocaleBridge />
      <select
        id="lang"
        defaultValue={language}
        hidden
        aria-hidden
        tabIndex={-1}
      >
        <option value="ka">ქართული</option>
        <option value="en">English</option>
        <option value="ru">Русский</option>
      </select>
      <select id="themeMode" hidden aria-hidden tabIndex={-1}>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
        <option value="auto">System</option>
      </select>
      <HeaderPreferences />
    </>
  );
}
