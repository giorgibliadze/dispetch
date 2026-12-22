import { Shell } from "@/components/platform/shell";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
export default async function Page() {
  const language = await locale(),
    t = translator(language);
  return (
    <Shell language={language} title={t("termsTitle")}>
      <section className="suite-card platform-panel">
        <p>{t("termsBody")}</p>
      </section>
    </Shell>
  );
}
