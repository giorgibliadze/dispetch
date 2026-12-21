import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "GATDISPECH.GE — ავტოგადაზიდვები",
  description: "ავტომობილების გადაზიდვის სატესტო პლატფორმა",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ka" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var m='auto';try{var s=localStorage.getItem('gatdispech-appearance');if(['light','dark','auto'].includes(s))m=s}catch(e){}var t=m==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):m;document.documentElement.dataset.theme=t;document.documentElement.dataset.themeMode=m;document.documentElement.style.colorScheme=t})();`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
