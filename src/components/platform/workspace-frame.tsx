"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
export function WorkspaceFrame({
  sidebar,
  header,
  actions,
  children,
  menuLabel,
}: {
  sidebar: ReactNode;
  header: ReactNode;
  actions: ReactNode;
  children: ReactNode;
  menuLabel: string;
}) {
  const [open, setOpen] = useState(false),
    aside = useRef<HTMLElement>(null),
    toggle = useRef<HTMLButtonElement>(null),
    path = usePathname();
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (
        !aside.current?.contains(event.target as Node) &&
        !toggle.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && aside.current?.classList.contains("open")) {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <div className="platform" data-preference-ui>
      <aside
        id="app-sidebar"
        ref={aside}
        className={`sidebar${open ? " open" : ""}`}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a,button")) setOpen(false);
        }}
      >
        {sidebar}
      </aside>
      <div className="shell">
        <header className="top">
          <div className="top-left">
            <button
              ref={toggle}
              type="button"
              className="mobile-menu"
              aria-label={menuLabel}
              aria-expanded={open}
              aria-controls="app-sidebar"
              onClick={() => setOpen((value) => !value)}
            >
              ☰
            </button>
            {header}
          </div>
          <div className="top-right">{actions}</div>
        </header>
        <main className="platform-main" key={path}>
          {children}
        </main>
      </div>
    </div>
  );
}
