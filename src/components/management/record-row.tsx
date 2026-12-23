"use client";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
export function RecordRow({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <tr
      role="row"
      onClick={(e) => {
        if (
          !(e.target as HTMLElement).closest(
            'a,button,input,select,textarea,summary,dialog,[role="button"]',
          ) &&
          !window.getSelection()?.toString()
        )
          router.push(href, { scroll: false });
      }}
    >
      {children}
    </tr>
  );
}
