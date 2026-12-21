"use client";

import {
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  useEffect,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, Monitor, Moon, Sun } from "lucide-react";

import { DropdownChevron } from "@/components/ui/dropdown-chevron";

type Language = "ka" | "en" | "ru";
type Theme = "light" | "dark" | "auto";
const labels = {
  ka: {
    language: "ენა",
    appearance: "განათების რეჟიმი",
    light: "დღის რეჟიმი",
    dark: "ღამის რეჟიმი",
    auto: "სისტემური რეჟიმი",
  },
  en: {
    language: "Language",
    appearance: "Appearance",
    light: "Light mode",
    dark: "Dark mode",
    auto: "System mode",
  },
  ru: {
    language: "Язык",
    appearance: "Оформление",
    light: "Светлая тема",
    dark: "Тёмная тема",
    auto: "Системная тема",
  },
};
const languages: { value: Language; label: string; code: string }[] = [
  { value: "ka", label: "ქართული", code: "KA" },
  { value: "en", label: "English", code: "EN" },
  { value: "ru", label: "Русский", code: "RU" },
];
const themeIcons = { light: Sun, dark: Moon, auto: Monitor };

function Flag({ language }: { language: Language }) {
  const clip = useId();
  return (
    <svg
      className="preference-flag"
      viewBox="0 0 24 16"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clip}>
          <rect width="24" height="16" rx="2" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        {language === "ka" ? (
          <>
            <path fill="#fff" d="M0 0h24v16H0z" />
            <path fill="#e32636" d="M10.5 0h3v16h-3zM0 6.5h24v3H0z" />
            {[
              [5, 3.3],
              [19, 3.3],
              [5, 12.7],
              [19, 12.7],
            ].map(([x, y]) => (
              <path
                key={`${x}-${y}`}
                fill="#e32636"
                d={`M${x - 0.5} ${y - 1.6}h1v3.2h-1zM${x - 1.6} ${y - 0.5}h3.2v1h-3.2z`}
              />
            ))}
          </>
        ) : language === "en" ? (
          <>
            <path fill="#18366b" d="M0 0h24v16H0z" />
            <path stroke="#fff" strokeWidth="4" d="m0 0 24 16M24 0 0 16" />
            <path stroke="#cf233a" strokeWidth="1.5" d="m0 0 24 16M24 0 0 16" />
            <path stroke="#fff" strokeWidth="6" d="M12 0v16M0 8h24" />
            <path stroke="#cf233a" strokeWidth="3.2" d="M12 0v16M0 8h24" />
          </>
        ) : (
          <>
            <path fill="#fff" d="M0 0h24v16H0z" />
            <path fill="#2249a2" d="M0 5.333h24v5.334H0z" />
            <path fill="#cf263c" d="M0 10.667h24V16H0z" />
          </>
        )}
      </g>
    </svg>
  );
}

type Option = { value: string; label: string; icon: ReactNode };
function PreferenceMenu({
  label,
  value,
  options,
  children,
  onChange,
  compact = false,
}: {
  label: string;
  value: string;
  options: Option[];
  children: ReactNode;
  onChange: (value: string) => void;
  compact?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const focusIndex = useRef(0);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() =>
      items.current[focusIndex.current]?.focus({ preventScroll: true }),
    );
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    const other = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) setOpen(false);
    };
    window.addEventListener("ui-dropdown-open", other);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    window.dispatchEvent(new CustomEvent("ui-dropdown-open", { detail: id }));
    return () => {
      window.removeEventListener("ui-dropdown-open", other);
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open, id]);

  function show(index = options.findIndex((option) => option.value === value)) {
    focusIndex.current = Math.max(0, index);
    setOpen(true);
  }
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const index = items.current.findIndex(
      (item) => item === document.activeElement,
    );
    let next = index;
    if (event.key === "ArrowDown") next = (index + 1) % options.length;
    else if (event.key === "ArrowUp")
      next = (index - 1 + options.length) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else if (event.key.length === 1 && event.key !== " ") {
      const found = options.findIndex((option) =>
        option.label
          .toLocaleLowerCase()
          .startsWith(event.key.toLocaleLowerCase()),
      );
      if (found < 0) return;
      next = found;
    } else return;
    event.preventDefault();
    items.current[next]?.focus();
  }
  return (
    <div
      className={`preference-menu${compact ? " preference-menu--theme" : ""}`}
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setOpen(false);
      }}
    >
      <button
        type="button"
        className="preference-trigger"
        ref={trigger}
        id={`${id}-trigger`}
        aria-label={label}
        aria-describedby={`${id}-value`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        title={`${label}: ${options.find((option) => option.value === value)?.label || value}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            show(event.key === "ArrowUp" ? options.length - 1 : undefined);
          }
        }}
      >
        {children}
        <DropdownChevron open={open} />
      </button>
      <span className="preference-sr-only" id={`${id}-value`}>
        {options.find((option) => option.value === value)?.label}
      </span>
      <div
        className="preference-popover"
        data-open={open}
        id={`${id}-menu`}
        role="menu"
        aria-labelledby={`${id}-trigger`}
        aria-hidden={!open}
        inert={!open}
        onKeyDown={navigate}
      >
        <div className="preference-caption" aria-hidden="true">
          {label}
        </div>
        {options.map((option, index) => (
          <button
            type="button"
            key={option.value}
            role="menuitemradio"
            aria-checked={option.value === value}
            className="preference-option"
            tabIndex={-1}
            ref={(node) => {
              items.current[index] = node;
            }}
            onClick={() => {
              onChange(option.value);
              setOpen(false);
              trigger.current?.focus();
            }}
          >
            {option.icon}
            <span>{option.label}</span>
            <Check className="preference-check" size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

// Read the existing scripts' DOM state; storage and business handlers stay authoritative.
function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang", "data-theme-mode"],
  });
  document.addEventListener("change", listener);
  return () => {
    observer.disconnect();
    document.removeEventListener("change", listener);
  };
}
function snapshot() {
  return `${document.documentElement.lang}|${document.documentElement.dataset.themeMode || "auto"}`;
}
const noSubscription = () => () => {};
function selectExisting(id: string, value: string) {
  const select = document.getElementById(id) as HTMLSelectElement | null;
  if (!select) return;
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}
export function HeaderPreferences() {
  const host = useSyncExternalStore(
    noSubscription,
    () => document.getElementById("header-preferences"),
    () => null,
  );
  const state = useSyncExternalStore(subscribe, snapshot, () => "ka|auto");
  const [lang, mode] = state.split("|");
  const language: Language = lang === "en" || lang === "ru" ? lang : "ka";
  const theme: Theme = mode === "light" || mode === "dark" ? mode : "auto";
  const copy = labels[language];
  const Icon = themeIcons[theme];
  if (!host) return null;
  return createPortal(
    <div className="preference-controls" data-preference-ui>
      <PreferenceMenu
        label={copy.appearance}
        value={theme}
        onChange={(value) => selectExisting("themeMode", value)}
        compact
        options={(["light", "dark", "auto"] as Theme[]).map((value) => {
          const ThemeIcon = themeIcons[value];
          return {
            value,
            label: copy[value],
            icon: <ThemeIcon size={18} strokeWidth={1.8} aria-hidden="true" />,
          };
        })}
      >
        <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
      </PreferenceMenu>
      <PreferenceMenu
        label={copy.language}
        value={language}
        onChange={(value) => selectExisting("lang", value)}
        options={languages.map((lang) => ({
          value: lang.value,
          label: lang.label,
          icon: <Flag language={lang.value} />,
        }))}
      >
        <Flag language={language} />
        <span className="preference-code">
          {languages.find((lang) => lang.value === language)?.code}
        </span>
      </PreferenceMenu>
    </div>,
    host,
  );
}
