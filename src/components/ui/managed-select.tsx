"use client";
import { useCallback, useState, type SelectHTMLAttributes } from "react";
import { WorkspaceSelect } from "./workspace-selects";
import type { SelectEntry } from "./select-registry";
export function ManagedSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const [entry, setEntry] = useState<SelectEntry | null>(null);
  const connect = useCallback((field: HTMLSpanElement | null) => {
    if (!field) return;
    const select = field.querySelector("select"),
      mount = field.querySelector<HTMLSpanElement>(".ui-select-mount");
    if (select && mount)
      setEntry({
        key: 0,
        select,
        field,
        mount,
        label: select.labels?.[0] ?? null,
        originalHidden: null,
        originalTabIndex: null,
      });
  }, []);
  return (
    <span className="ui-select-field" ref={connect}>
      <span className="ui-select-mount" data-preference-ui />
      <select
        {...props}
        data-managed-select
        className="ui-native-select"
        tabIndex={-1}
        aria-hidden="true"
      />
      {entry && <WorkspaceSelect entry={entry} />}
    </span>
  );
}
