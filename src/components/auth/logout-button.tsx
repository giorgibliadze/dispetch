"use client";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "./sign-out";

/** Sidebar sign-out for customer and driver sessions. */
export function LogoutButton({
  label,
  busyLabel,
}: {
  label: string;
  busyLabel: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="sidebar-auth"
      disabled={busy}
      aria-busy={busy}
      onClick={() => {
        setBusy(true);
        void signOut();
      }}
    >
      <LogOut size={18} aria-hidden="true" />
      <span>{busy ? busyLabel : label}</span>
    </button>
  );
}
