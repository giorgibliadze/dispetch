import { HeaderPreferences } from "@/components/layout/header-preferences";
import Script from "next/script";
import { markup } from "@/components/reference-markup";
export default function Home() {
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: markup }} />
      <HeaderPreferences />
      <Script src="/theme.js" strategy="afterInteractive" />
      <Script src="/i18n.js" strategy="afterInteractive" />
      <Script src="/qr.js" strategy="afterInteractive" />
      <Script src="/workspace.js" strategy="lazyOnload" />
    </>
  );
}
