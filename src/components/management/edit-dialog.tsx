"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Pencil, Plus, X, Trash2 } from "lucide-react";
import { DATA_CHANGED } from "@/lib/data-sync";
import { translator, type Locale } from "@/lib/platform-i18n";
export function EditDialog({
  title,
  language,
  children,
  create = false,
  destructive = false,
}: {
  title: string;
  language: Locale;
  children: ReactNode;
  create?: boolean;
  destructive?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    dirty = useRef(false),
    t = translator(language);
  useEffect(() => {
    const saved = () => {
      ref.current?.close();
      dirty.current = false;
    };
    window.addEventListener(DATA_CHANGED, saved);
    return () => window.removeEventListener(DATA_CHANGED, saved);
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (ref.current?.open && dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  const close = () => {
    if (!dirty.current || window.confirm(t("unsavedChanges"))) {
      ref.current?.close();
      dirty.current = false;
    }
  };
  return (
    <>
      <button
        type="button"
        className={create ? "primary" : "ghost"}
        title={title}
        aria-label={title}
        onClick={() => {
          dirty.current = false;
          ref.current?.showModal();
        }}
      >
        {create ? (
          <Plus size={16} />
        ) : destructive ? (
          <Trash2 size={16} />
        ) : (
          <Pencil size={16} />
        )}{" "}
        {create && title}
      </button>
      <dialog
        className="mg-dialog"
        ref={ref}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onChange={() => {
          dirty.current = true;
        }}
      >
        <div className="mg-dialog-head">
          <h2>{title}</h2>
          <button
            className="ghost"
            type="button"
            aria-label={t("cancel")}
            title={t("cancel")}
            onClick={close}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </dialog>
    </>
  );
}
