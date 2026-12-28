"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { authCopy } from "@/lib/auth-copy";
import type { Locale } from "@/lib/platform-i18n";
import { AuthPanel } from "./auth-panel";

type Request = { mode: "login" | "register"; next: string; key: number };

/**
 * One sign-in dialog per page. Any link with data-auth-open="login|register" opens it
 * (sidebar button, avatar menu, "My account"); without JavaScript the link goes to /login.
 */
export function AuthDialog({ language }: { language: Locale }) {
  const c = authCopy(language),
    dialog = useRef<HTMLDialogElement>(null),
    opener = useRef<HTMLElement | null>(null),
    [request, setRequest] = useState<Request | null>(null);
  useEffect(() => {
    const open = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const trigger = (event.target as Element | null)?.closest<HTMLElement>(
        "[data-auth-open]",
      );
      if (!trigger) return;
      event.preventDefault();
      opener.current = trigger;
      setRequest({
        mode: trigger.dataset.authOpen === "register" ? "register" : "login",
        next: trigger.dataset.authNext ?? "",
        key: Date.now(),
      });
    };
    document.addEventListener("click", open);
    return () => document.removeEventListener("click", open);
  }, []);
  useEffect(() => {
    if (request && !dialog.current?.open) dialog.current?.showModal();
  }, [request]);
  return (
    <dialog
      ref={dialog}
      className="auth-dialog"
      aria-label={c(
        request?.mode === "register" ? "registerTitle" : "chooseTitle",
      )}
      onClose={() => {
        setRequest(null);
        // Return focus to the control that opened the dialog, if it is still visible.
        const target = opener.current;
        if (target?.isConnected && target.offsetParent) target.focus();
      }}
      onClick={(event) => {
        // A click on the backdrop (the dialog element itself) closes it.
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      {request && (
        <div className="auth-dialog-body">
          <button
            type="button"
            className="close auth-close"
            aria-label={c("close")}
            onClick={() => dialog.current?.close()}
          >
            <X size={18} aria-hidden="true" />
          </button>
          <AuthPanel
            key={request.key}
            language={language}
            mode={request.mode}
            next={request.next}
          />
        </div>
      )}
    </dialog>
  );
}
