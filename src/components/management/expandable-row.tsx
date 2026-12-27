"use client";
import { useId, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import type { DisclosureLevel } from "./row-details";
// A table row whose secondary values open in a detail row beneath it.
// level "md"/"sm": the toggle exists only while the table is too narrow for its secondary columns.
export function ExpandableRow({
  children,
  details,
  colSpan,
  label,
  level = "always",
  href,
}: {
  children: ReactNode;
  details: ReactNode;
  colSpan: number;
  label: string;
  level?: DisclosureLevel;
  href?: string;
}) {
  const [open, setOpen] = useState(false),
    id = useId(),
    router = useRouter(),
    scope = level === "always" ? "" : ` mg-show-${level}`;
  return (
    <>
      <tr
        className={href ? "mg-link-row" : undefined}
        onClick={
          href
            ? (e) => {
                const target = e.target as HTMLElement;
                if (
                  !target.closest(
                    'a,button,input,select,textarea,label,[role="button"]',
                  ) &&
                  !window.getSelection()?.toString()
                )
                  router.push(href);
              }
            : undefined
        }
      >
        {children}
        <td className={"mg-expand-cell" + scope}>
          <button
            type="button"
            className="ghost mg-expand"
            aria-expanded={open}
            aria-controls={id}
            aria-label={label}
            title={label}
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronDown size={16} aria-hidden="true" />
          </button>
        </td>
      </tr>
      <tr id={id} className={"mg-detail-row" + scope} hidden={!open}>
        <td colSpan={colSpan}>{details}</td>
      </tr>
    </>
  );
}
