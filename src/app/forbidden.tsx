import Link from "next/link";
import { Shell } from "@/components/platform/shell";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
export default async function Forbidden() {
  const language = await locale(),
    t = translator(language);
  const message = {
    ka: "წვდომა შეზღუდულია",
    en: "Access denied",
    ru: "Доступ запрещён",
  }[language];
  return (
    <Shell language={language} title="403">
      <section className="doc-card">
        <h2>{message}</h2>
        <Link className="ghost" href="/">
          {t("home")}
        </Link>
      </section>
    </Shell>
  );
}
