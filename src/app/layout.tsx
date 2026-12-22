import type { Metadata } from "next";
import "./globals.css";
import Script from "next/script";
import { locale } from "@/server/platform/locale";
import { DataSync } from "@/components/platform/data-sync";
export const metadata: Metadata = {
  title: "GATDISPECH.GE — ავტოგადაზიდვები",
  description: "ავტომობილების გადაზიდვის პლატფორმა",
};
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const language = await locale();
  return (
    <html lang={language} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var m='auto';try{var s=localStorage.getItem('gatdispech-appearance');if(['light','dark','auto'].includes(s))m=s}catch(e){}var t=m==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):m;document.documentElement.dataset.theme=t;document.documentElement.dataset.themeMode=m;document.documentElement.style.colorScheme=t})();`,
          }}
        />
      </head>
      <body>
        {children}
        <DataSync />
        <Script src="/theme.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
