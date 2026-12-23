"use client";
import { useRef } from "react";
import { Search, X } from "lucide-react";
import { translator, type Locale } from "@/lib/platform-i18n";
import "./search-input.css";
export function ManagementSearchInput({
  value,
  onChange,
  onClear,
  pending,
  language,
  label,
  fieldClass,
}: {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  pending: boolean;
  language: Locale;
  label: string;
  fieldClass: string;
}) {
  const t = translator(language),
    input = useRef<HTMLInputElement>(null),
    clearLabel =
      language === "ka"
        ? "ძიების გასუფთავება"
        : language === "ru"
          ? "Очистить поиск"
          : "Clear search";
  return (
    <label
      className={
        fieldClass +
        " management-search-field" +
        (value ? " has-search-text" : "")
      }
    >
      <span className="sr-only">{label}</span>
      <input
        ref={input}
        name="q"
        type="search"
        maxLength={160}
        value={value}
        placeholder={label}
        aria-label={label}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {value && (
        <button
          className="ghost management-search-clear"
          type="button"
          title={clearLabel}
          aria-label={clearLabel}
          onClick={() => {
            onClear();
            input.current?.focus();
          }}
        >
          <X size={14} />
        </button>
      )}
      <button
        className="ghost management-search-submit"
        type="submit"
        title={t("q")}
        aria-label={t("q")}
        disabled={pending}
      >
        <Search size={16} />
      </button>
    </label>
  );
}
