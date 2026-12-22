"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
export function NavLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const path = usePathname();
  const active =
    !href.includes("#") &&
    (href === "/"
      ? path === "/"
      : path === href || path.startsWith(href + "/"));
  if (href === "/management/workspace" || href.includes("#"))
    return (
      <DocumentLink
        href={href}
        className={`side-btn${active ? " active" : ""}`}
      >
        {children}
      </DocumentLink>
    );
  return (
    <Link
      href={href}
      className={`side-btn${active ? " active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

// Ancillary scripts own their DOM and require a document lifecycle on entry/exit.
export function DocumentLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}
