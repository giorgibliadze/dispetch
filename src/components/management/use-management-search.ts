"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  managementSearchParams,
  managementSearchFingerprint,
} from "@/lib/management-search";
import type { Params } from "./table-tools";
export function useManagementSearch(base: string, params: Params) {
  const router = useRouter(),
    [value, setValue] = useState(params.q?.trim() ?? ""),
    [pending, start] = useTransition(),
    text = useRef(value),
    draft = useRef(
      new URLSearchParams(
        Object.entries(params).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      ),
    ),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    revision = useRef(0),
    dirty = useRef(false),
    target = useRef<string | null>(null);
  const source = new URLSearchParams(
    Object.entries(params).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  ).toString();
  function cancel() {
    revision.current++;
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }
  function navigate(
    next: URLSearchParams,
    method: "replace" | "push" = "replace",
  ) {
    draft.current = next;
    target.current = managementSearchFingerprint(next);
    const href = base + (next.size ? "?" + next : "");
    // Dispatch even when clearing back to the current URL: the new Next navigation
    // supersedes an in-flight search and prevents its older RSC results committing.
    start(() => router[method](href, { scroll: false }));
  }
  function change(raw: string) {
    cancel();
    const value = raw.trim() ? raw : "";
    text.current = value;
    setValue(value);
    dirty.current = true;
    const next = managementSearchParams(draft.current, value);
    draft.current = next;
    if (!value) {
      navigate(next);
      return;
    }
    const version = revision.current;
    timer.current = setTimeout(() => {
      timer.current = null;
      if (revision.current === version) navigate(next);
    }, 275);
  }
  function submit(form: HTMLFormElement) {
    cancel();
    const fields = new FormData(form),
      raw = String(fields.get("q") ?? text.current),
      value = raw.trim() ? raw : "";
    text.current = value;
    setValue(value);
    dirty.current = true;
    navigate(managementSearchParams(draft.current, value, fields), "push");
  }
  useEffect(() => {
    const incoming = new URLSearchParams(source),
      query = incoming.get("q")?.trim() ?? "",
      key = managementSearchFingerprint(incoming);
    if (target.current === null || target.current === key) {
      draft.current = incoming;
      if (target.current === key) target.current = null;
    }
    if (!dirty.current) {
      text.current = query;
      start(() => setValue(query));
    } else if (query === text.current.trim() && timer.current === null) {
      // Acknowledge our navigation without deleting a space the user may need
      // before the next word. Only externally changed URLs replace input text.
      dirty.current = false;
    }
  }, [source]);
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("q");
    if (raw !== null && !raw.trim()) {
      const next = managementSearchParams(draft.current, "");
      draft.current = next;
      target.current = managementSearchFingerprint(next);
      start(() =>
        router.replace(base + (next.size ? "?" + next : ""), { scroll: false }),
      );
    }
  }, [base, router, start]);
  useEffect(() => {
    const pop = () => {
      revision.current++;
      if (timer.current !== null) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      target.current = null;
      dirty.current = false;
      const next = new URLSearchParams(window.location.search);
      draft.current = next;
      text.current = next.get("q")?.trim() ?? "";
      setValue(text.current);
    };
    window.addEventListener("popstate", pop);
    return () => {
      window.removeEventListener("popstate", pop);
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, []);
  return { value, pending, change, clear: () => change(""), submit };
}
