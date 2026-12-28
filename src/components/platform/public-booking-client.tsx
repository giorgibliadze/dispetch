"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { BookingAccount } from "@/components/public/booking-wizard";
import type { Locale } from "@/lib/platform-i18n";

const loadWizard = () => import("@/components/public/booking-wizard");
// The booking form (and its validation and dictionary) downloads only when the dialog opens.
const BookingWizard = dynamic(() => loadWizard().then((m) => m.BookingWizard), {
  ssr: false,
  loading: () => <div className="empty" aria-busy="true" />,
});

export function PublicBookingClient({
  language,
  account,
  text,
}: {
  language: Locale;
  account: BookingAccount | null;
  text: { open: string; title: string; close: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    [opened, setOpened] = useState(false);
  useEffect(() => {
    const open = () => {
      if (location.hash === "#booking" && !dialog.current?.open) {
        setOpened(true);
        dialog.current?.showModal();
      }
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
        // Start the download on intent so the form is usually ready by the click.
        onPointerEnter={() => void loadWizard()}
        onFocus={() => void loadWizard()}
        onClick={() => {
          setOpened(true);
          dialog.current?.showModal();
        }}
      >
        ＋ {text.open}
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
            <h2>{text.title}</h2>
          </div>
          <button
            className="close"
            type="button"
            aria-label={text.close}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        {opened && <BookingWizard language={language} account={account} />}
      </dialog>
    </>
  );
}
