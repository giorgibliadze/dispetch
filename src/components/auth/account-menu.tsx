"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  ClipboardList,
  LayoutDashboard,
  LogIn,
  LogOut,
  UserPlus,
  UserRound,
} from "lucide-react";
import { authCopy } from "@/lib/auth-copy";
import type { Locale } from "@/lib/platform-i18n";
import { signOut } from "./sign-out";

export type MenuAccount = {
  name: string;
  initials: string;
  role: "CUSTOMER" | "DRIVER" | "STAFF";
};

/** Where each signed-in role's own pages are; a role never gets another role's links. */
const destinations = {
  CUSTOMER: { cabinet: "/account/settings", orders: "/account/orders" },
  DRIVER: { cabinet: "/driver/dashboard", orders: "/driver/bookings" },
  STAFF: { cabinet: "/management/dashboard", orders: null },
} as const;

/** Header avatar with the account menu (guest: sign in / register). */
export function AccountMenu({
  language,
  account,
}: {
  language: Locale;
  account: MenuAccount | null;
}) {
  const c = authCopy(language),
    id = useId(),
    [open, setOpen] = useState(false),
    [leaving, setLeaving] = useState(false),
    root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    menu = useRef<HTMLDivElement>(null);
  const items = () =>
    Array.from(
      menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function onKeyDown(event: React.KeyboardEvent) {
    const list = items(),
      index = list.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      list[(index + step + list.length) % list.length]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      list[event.key === "Home" ? 0 : list.length - 1]?.focus();
    } else if (event.key === "Tab") setOpen(false);
  }
  const links = account ? destinations[account.role] : null;
  return (
    <div className="account-menu" ref={root} onKeyDown={onKeyDown}>
      <button
        ref={trigger}
        type="button"
        className={`account-trigger${account ? " is-signed-in" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        aria-label={
          account ? `${c("accountMenu")}: ${account.name}` : c("accountMenu")
        }
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {account ? (
          <span className="account-initials" aria-hidden="true">
            {account.initials}
          </span>
        ) : (
          <UserRound size={19} aria-hidden="true" />
        )}
      </button>
      <div
        ref={menu}
        id={`${id}-menu`}
        role="menu"
        aria-label={c("accountMenu")}
        className={`account-dropdown${open ? " open" : ""}`}
        hidden={!open}
        onClick={(event) => {
          if ((event.target as Element).closest('[role="menuitem"]'))
            setOpen(false);
        }}
      >
        <div className="account-summary" role="presentation">
          <span className="account-avatar" aria-hidden="true">
            {account ? account.initials : <UserRound size={18} />}
          </span>
          <span>
            <strong>{account ? account.name : c("guest")}</strong>
            <small>{account ? c(`role${account.role}`) : c("guestHint")}</small>
          </span>
        </div>
        {account && links ? (
          <>
            <Link role="menuitem" href={links.cabinet}>
              <LayoutDashboard size={17} aria-hidden="true" />
              {c(account.role === "STAFF" ? "managementPanel" : "myCabinet")}
            </Link>
            {links.orders && (
              <Link role="menuitem" href={links.orders}>
                <ClipboardList size={17} aria-hidden="true" />
                {c("myOrders")}
              </Link>
            )}
            <span className="account-divider" role="separator" />
            <button
              type="button"
              role="menuitem"
              className="account-logout"
              disabled={leaving}
              aria-busy={leaving}
              onClick={(event) => {
                event.stopPropagation();
                setLeaving(true);
                void signOut();
              }}
            >
              <LogOut size={17} aria-hidden="true" />
              {c(leaving ? "loggingOut" : "logout")}
            </button>
          </>
        ) : (
          <>
            <a role="menuitem" href="/login" data-auth-open="login">
              <LogIn size={17} aria-hidden="true" />
              {c("login")}
            </a>
            <a
              role="menuitem"
              href="/login?mode=register"
              data-auth-open="register"
            >
              <UserPlus size={17} aria-hidden="true" />
              {c("register")}
            </a>
          </>
        )}
      </div>
    </div>
  );
}
