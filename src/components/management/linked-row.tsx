"use client";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
// Keep real links for keyboard navigation and table semantics; clicking empty cells follows the same link.
export function LinkedRow({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <tr
      className="mg-link-row"
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (
          !target.closest(
            'a,button,input,select,textarea,label,[role="button"]',
          ) &&
          !window.getSelection()?.toString()
        )
          router.push(href);
      }}
    >
      {children}
    </tr>
  );
}
