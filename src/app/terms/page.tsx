import { Shell } from "@/components/platform/shell";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { heroCopy } from "@/lib/hero-copy";
export default async function Page() {
  const language = await locale(),
    t = translator(language);
  return (
    <Shell
      language={language}
      title={t("termsTitle")}
      description={heroCopy(language)("termsIntro")}
    >
      <section className="suite-card platform-panel">
        <p>{t("termsBody")}</p>
      </section>
    </Shell>
  );
}
