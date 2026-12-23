"use client";
import {
  useEffect,
  useRef,
  useState,
  useId,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { X, Pencil, ArrowLeft } from "lucide-react";
import { DATA_CHANGED } from "@/lib/data-sync";
import { translator, type Locale } from "@/lib/platform-i18n";
export function RecordDetails({
  title,
  status,
  tabs,
  editor,
  actions,
  language,
  closeHref,
  initialEdit = false,
}: {
  title: string;
  status: ReactNode;
  tabs: { id: string; label: string; content: ReactNode }[];
  editor?: ReactNode;
  actions?: ReactNode;
  language: Locale;
  closeHref?: string;
  initialEdit?: boolean;
}) {
  const t = translator(language),
    router = useRouter(),
    dialog = useRef<HTMLDialogElement>(null),
    dirty = useRef(false),
    restoringHistory = useRef(false),
    [tab, setTab] = useState(tabs[0].id),
    [editing, setEditing] = useState(initialEdit && !!editor),
    uid = useId(),
    previousFocus = useRef<HTMLElement | null>(null);
  const confirmLeave = () =>
    !dirty.current || window.confirm(t("unsavedChanges"));
  function close() {
    if (!confirmLeave()) return;
    dirty.current = false;
    if (closeHref) router.replace(closeHref, { scroll: false });
  }
  useEffect(() => {
    if (!closeHref) return;
    previousFocus.current = document.activeElement as HTMLElement;
    const element = dialog.current;
    element?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      element?.close();
      document.body.style.overflow = overflow;
      const old = previousFocus.current;
      if (old?.isConnected) old.focus();
    };
  }, [closeHref]);
  useEffect(() => {
    const saved = () => {
      dirty.current = false;
    };
    const unload = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const navigation = window.navigation;
    const beforeNavigation = (event: NavigateEvent) => {
      if (
        event.navigationType === "traverse" &&
        event.cancelable &&
        dirty.current
      ) {
        if (!window.confirm(t("unsavedChanges"))) event.preventDefault();
        else dirty.current = false;
      }
    };
    navigation?.addEventListener("navigate", beforeNavigation);
    window.addEventListener(DATA_CHANGED, saved);
    window.addEventListener("beforeunload", unload);
    const pop = (event: PopStateEvent) => {
      if (restoringHistory.current) {
        restoringHistory.current = false;
        event.stopImmediatePropagation();
        return;
      }
      if (dirty.current && !window.confirm(t("unsavedChanges"))) {
        event.stopImmediatePropagation();
        restoringHistory.current = true;
        history.go(1);
      } else dirty.current = false;
    };
    window.addEventListener("popstate", pop, true);
    return () => {
      navigation?.removeEventListener("navigate", beforeNavigation);
      window.removeEventListener(DATA_CHANGED, saved);
      window.removeEventListener("beforeunload", unload);
      window.removeEventListener("popstate", pop, true);
    };
  }, [t]);
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft")
      next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    if (!confirmLeave()) return;
    dirty.current = false;
    setTab(tabs[next].id);
    document.getElementById(uid + "-tab-" + tabs[next].id)?.focus();
  }
  const content = (
    <div
      className="record-detail-layout"
      onInputCapture={() => {
        dirty.current = true;
      }}
      onChangeCapture={() => {
        dirty.current = true;
      }}
    >
      <header className="record-drawer-header">
        <div>
          <h2 id={uid + "-title"}>{title}</h2>
          {status}
        </div>
        {closeHref && (
          <button
            type="button"
            className="ghost"
            aria-label={t("closeDetails")}
            title={t("closeDetails")}
            onClick={close}
          >
            <X size={19} />
          </button>
        )}
      </header>
      {!editing && (
        <div
          role="tablist"
          aria-label={t("recordDetails")}
          className="record-tabs"
        >
          {tabs.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={uid + "-tab-" + item.id}
              aria-controls={uid + "-panel-" + item.id}
              aria-selected={tab === item.id}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => {
                if (confirmLeave()) {
                  dirty.current = false;
                  setTab(item.id);
                }
              }}
              onKeyDown={(e) => move(e, index)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      <div className="record-drawer-body">
        {editing ? (
          <div className="record-editor" key="editor">
            {editor}
          </div>
        ) : (
          tabs
            .filter((item) => item.id === tab)
            .map((item) => (
              <div
                key={item.id}
                id={uid + "-panel-" + item.id}
                role="tabpanel"
                aria-labelledby={uid + "-tab-" + item.id}
                tabIndex={0}
              >
                {item.content}
              </div>
            ))
        )}
      </div>
      <footer className="record-drawer-footer">
        {editor && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              if (confirmLeave()) {
                dirty.current = false;
                setEditing(!editing);
              }
            }}
          >
            {editing ? <ArrowLeft size={16} /> : <Pencil size={16} />}{" "}
            {t(editing ? "backToDetails" : "edit")}
          </button>
        )}
        {actions}
      </footer>
    </div>
  );
  return closeHref ? (
    <dialog
      ref={dialog}
      className="record-drawer management-ui"
      aria-labelledby={uid + "-title"}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {content}
    </dialog>
  ) : (
    <div className="record-detail-page">{content}</div>
  );
}
