"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import { DropdownChevron } from "./dropdown-chevron";
import {
  changeNativeSelection,
  getSelects,
  getServerSelects,
  readSelect,
  subscribeSelects,
  type SelectEntry,
} from "./select-registry";

type SelectState = {
  label: string;
  description?: string;
  selected: number;
  hidden: boolean;
  disabled: boolean;
  required: boolean;
  options: {
    index: number;
    value: string;
    label: string;
    disabled: boolean;
    group: string | null;
  }[];
};
const closedServerState = () => "{}";

export function WorkspaceSelect({ entry }: { entry: SelectEntry }) {
  const id = useId();
  const read = useCallback(() => readSelect(entry), [entry]);
  const state: SelectState = JSON.parse(
    useSyncExternalStore(subscribeSelects, read, closedServerState),
  );
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const typeahead = useRef({ text: "", at: 0 });
  const expanded = open && !state.disabled && !state.hidden;
  if (open && (state.disabled || state.hidden)) setOpen(false);

  function dismiss(restore = false) {
    setOpen(false);
    if (restore) trigger.current?.focus({ preventScroll: true });
  }
  function show(index = state.selected) {
    if (state.disabled) return;
    const option = state.options[index];
    setActive(
      option && !option.disabled
        ? index
        : state.options.findIndex((option) => !option.disabled),
    );
    setOpen(true);
  }
  function choose(index: number) {
    const option = state.options[index];
    if (!option || option.disabled || entry.select.matches(":disabled")) return;
    dismiss(true);
    setInvalid(false);
    if (entry.select.selectedIndex === index) return;
    changeNativeSelection(entry.select, index);
    // Some existing views replace their form DOM in the change handler.
    // Restore focus to the corresponding new trigger after that replacement.
    const sourceId = entry.select.id;
    if (sourceId)
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const source = document.getElementById(sourceId);
          source
            ?.closest(".ui-select-field")
            ?.querySelector<HTMLButtonElement>(".ui-select-trigger")
            ?.focus({ preventScroll: true });
        }),
      );
  }
  function keydown(event: KeyboardEvent<HTMLButtonElement>) {
    const enabled = state.options.filter((option) => !option.disabled);
    if (!enabled.length) return;
    const position = enabled.findIndex((option) => option.index === active);
    if (event.key === "Escape" && expanded) {
      event.preventDefault();
      event.stopPropagation();
      dismiss(true);
      return;
    }
    if (event.key === "Tab") {
      dismiss();
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (expanded) choose(active);
      else show();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!expanded)
        show(event.key === "ArrowUp" ? enabled.at(-1)!.index : state.selected);
      else
        setActive(
          enabled[
            (position + (event.key === "ArrowDown" ? 1 : -1) + enabled.length) %
              enabled.length
          ].index,
        );
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const index = (event.key === "Home" ? enabled[0] : enabled.at(-1)!).index;
      if (expanded) setActive(index);
      else choose(index);
      return;
    }
    if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault();
      const now = Date.now();
      const previous =
        now - typeahead.current.at < 700 ? typeahead.current.text : "";
      let text = (previous + event.key).toLocaleLowerCase();
      if (Array.from(text).every((char) => char === text[0])) text = text[0];
      typeahead.current = { text, at: now };
      const start = expanded ? active : state.selected;
      const ordered = [
        ...enabled.filter((option) => option.index > start),
        ...enabled.filter((option) => option.index <= start),
      ];
      const match = ordered.find((option) =>
        option.label.toLocaleLowerCase().startsWith(text),
      );
      if (match) {
        if (expanded) setActive(match.index);
        else choose(match.index);
      }
    }
  }

  useEffect(() => {
    const select = entry.select;
    const focus = () => trigger.current?.focus({ preventScroll: true });
    const validation = (event: Event) => {
      event.preventDefault();
      setInvalid(true);
      focus();
    };
    const changed = () => {
      if (select.validity.valid) setInvalid(false);
    };
    select.addEventListener("focus", focus);
    select.addEventListener("invalid", validation);
    select.addEventListener("change", changed);
    return () => {
      select.removeEventListener("focus", focus);
      select.removeEventListener("invalid", validation);
      select.removeEventListener("change", changed);
    };
  }, [entry]);

  useLayoutEffect(() => {
    const menu = popup.current;
    if (!menu) return;
    let hiding = 0;
    let layoutFrame = 0;
    const place = () => {
      const anchor = trigger.current?.getBoundingClientRect();
      if (!anchor) return;
      const viewport = window.visualViewport;
      const x = viewport?.offsetLeft || 0,
        y = viewport?.offsetTop || 0;
      const width = viewport?.width || innerWidth,
        height = viewport?.height || innerHeight;
      const below = y + height - anchor.bottom - 18,
        above = anchor.top - y - 18;
      const up = below < Math.min(180, menu.scrollHeight) && above > below;
      menu.style.minWidth = `${Math.min(anchor.width, width - 24)}px`;
      menu.style.maxWidth = `${width - 24}px`;
      menu.style.maxHeight = `${Math.min(288, Math.max(64, up ? above : below))}px`;
      const rect = menu.getBoundingClientRect();
      menu.style.left = `${Math.max(x + 12, Math.min(anchor.left, x + width - rect.width - 12))}px`;
      menu.style.top = `${up ? Math.max(y + 12, anchor.top - rect.height - 6) : anchor.bottom + 6}px`;
      menu.dataset.side = up ? "top" : "bottom";
    };
    if (expanded) {
      if (menu.showPopover) {
        if (!menu.matches(":popover-open")) menu.showPopover();
      } else menu.dataset.fallback = "true";
      place();
      window.dispatchEvent(new CustomEvent("ui-dropdown-open", { detail: id }));
    } else {
      hiding = window.setTimeout(() => {
        if (menu.hidePopover && menu.matches(":popover-open"))
          menu.hidePopover();
        delete menu.dataset.fallback;
      }, 180);
    }
    const move = (event: Event) => {
      if (!menu.contains(event.target as Node)) {
        cancelAnimationFrame(layoutFrame);
        layoutFrame = requestAnimationFrame(place);
      }
    };
    const outside = (event: PointerEvent) => {
      if (!entry.field.contains(event.target as Node)) setOpen(false);
    };
    const other = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) setOpen(false);
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && expanded) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("scroll", move, true);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", place);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    window.addEventListener("ui-dropdown-open", other);
    return () => {
      clearTimeout(hiding);
      cancelAnimationFrame(layoutFrame);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("scroll", move, true);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("scroll", place);
      window.removeEventListener("ui-dropdown-open", other);
    };
  }, [expanded, entry, id]);

  useEffect(() => {
    if (expanded)
      popup.current
        ?.querySelector<HTMLElement>(`[data-option-index="${active}"]`)
        ?.scrollIntoView({ block: "nearest" });
  }, [expanded, active]);

  const selected = state.options[state.selected];
  return createPortal(
    <>
      <button
        type="button"
        id={`${id}-trigger`}
        ref={trigger}
        className="ui-select-trigger"
        role="combobox"
        aria-label={state.label}
        aria-describedby={[
          `${id}-value`,
          state.description,
          invalid ? `${id}-error` : undefined,
        ]
          .filter(Boolean)
          .join(" ")}
        aria-controls={`${id}-listbox`}
        aria-expanded={expanded}
        aria-haspopup="listbox"
        aria-required={state.required || undefined}
        aria-invalid={invalid || undefined}
        aria-activedescendant={
          expanded && active >= 0 ? `${id}-option-${active}` : undefined
        }
        disabled={state.disabled}
        onClick={() => (expanded ? dismiss() : show())}
        onKeyDown={keydown}
        title={selected?.label}
        onBlur={(event) => {
          if (!entry.field.contains(event.relatedTarget as Node | null))
            dismiss();
        }}
      >
        <span id={`${id}-value`} className="ui-select-value">
          {selected?.label || "—"}
        </span>
        <DropdownChevron open={expanded} />
      </button>
      {invalid && (
        <span id={`${id}-error`} className="ui-select-error" role="alert">
          {entry.select.validationMessage}
        </span>
      )}
      <div
        id={`${id}-listbox`}
        className="ui-select-popover"
        ref={popup}
        popover="manual"
        role="listbox"
        aria-label={state.label}
        aria-hidden={!expanded}
        inert={!expanded}
        data-open={expanded}
      >
        {state.options.map((option, index) => (
          <div key={index}>
            {option.group &&
              (index === 0 ||
                state.options[index - 1].group !== option.group) && (
                <div className="ui-select-group" id={`${id}-group-${index}`}>
                  {option.group}
                </div>
              )}
            <div
              id={`${id}-option-${index}`}
              className="ui-select-option"
              role="option"
              data-option-index={index}
              aria-describedby={
                option.group
                  ? `${id}-group-${state.options.findIndex((item) => item.group === option.group)}`
                  : undefined
              }
              aria-selected={state.selected === index}
              aria-disabled={option.disabled || undefined}
              data-active={active === index}
              onPointerMove={() => {
                if (!option.disabled) setActive(index);
              }}
              onPointerDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.preventDefault();
                choose(index);
              }}
            >
              <span>{option.label || "—"}</span>
              <Check
                size={16}
                strokeWidth={1.8}
                className="ui-select-check"
                aria-hidden="true"
              />
            </div>
          </div>
        ))}
      </div>
    </>,
    entry.mount,
  );
}

export function WorkspaceSelects() {
  const entries = useSyncExternalStore(
    subscribeSelects,
    getSelects,
    getServerSelects,
  );
  return entries.map((entry) => (
    <WorkspaceSelect key={entry.key} entry={entry} />
  ));
}
