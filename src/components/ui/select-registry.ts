"use client";

export type SelectEntry = {
  key: number;
  select: HTMLSelectElement;
  field: HTMLSpanElement;
  mount: HTMLSpanElement;
  label: HTMLLabelElement | null;
  originalHidden: string | null;
  originalTabIndex: string | null;
};
const empty: SelectEntry[] = [];
let snapshot = empty;
let counter = 0;
let frame = 0;
let observer: MutationObserver | null = null;
const entries = new Map<HTMLSelectElement, SelectEntry>();
const listeners = new Set<() => void>();
export const getSelects = () => snapshot;
export const getServerSelects = () => empty;

function eligible(select: HTMLSelectElement) {
  return (
    !select.hasAttribute("data-managed-select") &&
    !select.hidden &&
    !select.multiple &&
    select.size <= 1 &&
    !select.closest("[data-preference-ui]")
  );
}
function restore(entry: SelectEntry) {
  const { select, field, originalHidden, originalTabIndex } = entry;
  select.classList.remove("ui-native-select");
  for (const [name, value] of [
    ["aria-hidden", originalHidden],
    ["tabindex", originalTabIndex],
  ] as const) {
    if (value === null) select.removeAttribute(name);
    else select.setAttribute(name, value);
  }
  if (field.isConnected && select.parentElement === field)
    field.replaceWith(select);
}
function scan() {
  frame = 0;
  for (const [select, entry] of entries) {
    if (!select.isConnected || !eligible(select)) {
      entries.delete(select);
      if (select.isConnected) restore(entry);
    }
  }
  for (const select of document.querySelectorAll<HTMLSelectElement>("select")) {
    if (!eligible(select) || entries.has(select)) continue;
    const previous = select.previousElementSibling;
    const label =
      select.labels?.[0] ||
      (previous?.tagName === "LABEL" ? (previous as HTMLLabelElement) : null);
    const field = document.createElement("span");
    field.className = "ui-select-field";
    const mount = document.createElement("span");
    mount.className = "ui-select-mount";
    // Reuse the application's existing exclusion for React-owned presentation.
    // Native options remain outside this node so existing translations still update them.
    mount.setAttribute("data-preference-ui", "");
    const entry = {
      key: ++counter,
      select,
      field,
      mount,
      label,
      originalHidden: select.getAttribute("aria-hidden"),
      originalTabIndex: select.getAttribute("tabindex"),
    };
    select.before(field);
    field.append(select, mount);
    select.classList.add("ui-native-select");
    select.setAttribute("aria-hidden", "true");
    select.tabIndex = -1;
    entries.set(select, entry);
  }
  const next = [...entries.values()];
  if (
    next.length !== snapshot.length ||
    next.some((entry, index) => entry !== snapshot[index])
  )
    snapshot = next;
  for (const listener of listeners) listener();
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(scan);
}
export function subscribeSelects(listener: () => void) {
  listeners.add(listener);
  if (!observer) {
    observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "disabled",
        "required",
        "selected",
        "value",
        "label",
        "aria-label",
        "aria-describedby",
        "title",
        "hidden",
        "multiple",
        "size",
        "lang",
        "open",
      ],
    });
    document.addEventListener("change", schedule);
    document.addEventListener("input", schedule);
    document.addEventListener("reset", schedule);
    schedule();
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      observer?.disconnect();
      observer = null;
      cancelAnimationFrame(frame);
      frame = 0;
      document.removeEventListener("change", schedule);
      document.removeEventListener("input", schedule);
      document.removeEventListener("reset", schedule);
      for (const entry of entries.values()) restore(entry);
      entries.clear();
      snapshot = empty;
    }
  };
}
export function readSelect(entry: SelectEntry) {
  const { select, label } = entry;
  const labelCopy = label?.cloneNode(true) as HTMLElement | undefined;
  labelCopy
    ?.querySelectorAll("select,button,input,textarea,.ui-select-field")
    .forEach((node) => node.remove());
  return JSON.stringify({
    label:
      select.getAttribute("aria-label") ||
      labelCopy?.textContent?.trim() ||
      select.title ||
      select.name ||
      select.id,
    description: select.getAttribute("aria-describedby") || undefined,
    selected: select.selectedIndex,
    hidden:
      Boolean(select.closest("[hidden]")) ||
      Boolean(select.closest("dialog") && !select.closest("dialog")!.open),
    disabled: select.matches(":disabled"),
    required: select.required,
    options: Array.from(select.options, (option, index) => ({
      index,
      value: option.value,
      label: option.label,
      disabled:
        option.disabled ||
        (option.parentElement instanceof HTMLOptGroupElement &&
          option.parentElement.disabled),
      group:
        option.parentElement instanceof HTMLOptGroupElement
          ? option.parentElement.label
          : null,
    })),
  });
}

// Commit only through the original DOM control so form values and delegated
// application handlers stay authoritative. This store is outside React state.
export function changeNativeSelection(
  select: HTMLSelectElement,
  index: number,
) {
  select.selectedIndex = index;
  select.dispatchEvent(new Event("input", { bubbles: true }));
  select.dispatchEvent(new Event("change", { bubbles: true }));
}
