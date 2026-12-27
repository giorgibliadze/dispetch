"use client";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { Columns3 } from "lucide-react";
import { translator, type Locale } from "@/lib/platform-i18n";

const CHANGED = "gat-columns-changed";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGED, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGED, callback);
  };
}
/**
 * Lets staff hide secondary columns of a spreadsheet-style table. Choices are remembered per
 * table in this browser; hidden values stay available in the expandable row details.
 */
export function ColumnToggle({
  table,
  columns,
  language,
}: {
  table: string;
  columns: { key: string; label: string }[];
  language: Locale;
}) {
  const t = translator(language),
    storage = `gat-columns:${table}`,
    details = useRef<HTMLDetailsElement>(null);
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(storage) ?? "[]";
      } catch {
        return "[]";
      }
    },
    () => "[]",
  );
  const hidden = useMemo(() => {
    try {
      const saved: unknown = JSON.parse(raw);
      return Array.isArray(saved)
        ? saved.filter((k): k is string => columns.some((c) => c.key === k))
        : [];
    } catch {
      return [];
    }
  }, [raw, columns]);
  useEffect(() => {
    for (const sheet of document.querySelectorAll<HTMLElement>(
      `[data-sheet="${table}"]`,
    ))
      sheet.dataset.hiddenColumns = hidden.join(" ");
  }, [hidden, table]);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (details.current?.open && !details.current.contains(e.target as Node))
        details.current.open = false;
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  function toggle(key: string, visible: boolean) {
    const next = visible ? hidden.filter((k) => k !== key) : [...hidden, key];
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {
      /* private mode: the choice lasts until reload */
    }
    window.dispatchEvent(new Event(CHANGED));
  }
  return (
    <details className="mg-columns" ref={details}>
      <summary className="ghost">
        <Columns3 size={16} aria-hidden /> {t("columns")}
        {hidden.length > 0 && (
          <span className="mg-columns-count">−{hidden.length}</span>
        )}
      </summary>
      <fieldset>
        <legend className="sr-only">{t("visibleColumns")}</legend>
        {columns.map((c) => (
          <label className="checkline" key={c.key}>
            <input
              type="checkbox"
              checked={!hidden.includes(c.key)}
              onChange={(e) => toggle(c.key, e.target.checked)}
            />
            {c.label}
          </label>
        ))}
      </fieldset>
    </details>
  );
}
