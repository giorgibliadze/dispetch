"use client";
import {
  BookingWizard,
  type BookingAccount,
} from "@/components/public/booking-wizard";

import { useEffect, useRef } from "react";
import { type Field } from "./api-form";
import { translator, type Locale } from "@/lib/platform-i18n";
import { referenceCopy } from "@/lib/reference-copy";
export function PublicBooking({
  language,
  fields: unusedFields,
  account = null,
}: {
  language: Locale;
  account?: BookingAccount | null;
  fields: Field[];
}) {
  void unusedFields;
  const dialog = useRef<HTMLDialogElement>(null),
    t = translator(language),
    r = referenceCopy(language);
  useEffect(() => {
    const open = () => {
      if (location.hash === "#booking" && !dialog.current?.open)
        dialog.current?.showModal();
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return (
    <>
      <button
        className="primary"
        id="newLoad"
        type="button"
        onClick={() => dialog.current?.showModal()}
      >
        ＋ {r("ახალი განცხადება")}
      </button>
      <dialog
        id="booking"
        ref={dialog}
        className="public-booking-dialog"
        onClose={() => {
          if (location.hash === "#booking")
            history.replaceState(null, "", location.pathname + location.search);
        }}
      >
        <div className="modal-head">
          <div>
            <h2>{t("booking")}</h2>
          </div>
          <button
            className="close"
            type="button"
            aria-label={t("cancel")}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <BookingWizard language={language} account={account} />
      </dialog>
    </>
  );
}
