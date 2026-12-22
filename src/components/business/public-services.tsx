import Image from "next/image";
import Link from "next/link";
import { publicServices } from "@/server/business/catalog";
import { translator, type Locale } from "@/lib/platform-i18n";
export async function PublicServices({ language }: { language: Locale }) {
  const catalog = await publicServices(),
    t = translator(language);
  if (!catalog.services.some((s) => s.code !== "TRANSPORT")) return null;
  return (
    <section className="doc-card">
      <h2>{t("services")}</h2>
      <div className="driver-grid">
        {catalog.services.map((row) => (
          <article className="driver-card" key={row.id}>
            <div className="driver-image">
              <Image
                src={row.imagePath}
                width={440}
                height={220}
                alt={
                  language === "ka"
                    ? row.nameKa
                    : language === "ru"
                      ? row.nameRu
                      : row.nameEn
                }
              />
            </div>
            <div className="driver-body">
              <h3>
                {language === "ka"
                  ? row.nameKa
                  : language === "ru"
                    ? row.nameRu
                    : row.nameEn}
              </h3>
              <p>
                {language === "ka"
                  ? row.descriptionKa
                  : language === "ru"
                    ? row.descriptionRu
                    : row.descriptionEn}
              </p>
              <Link className="primary" href={`/booking?serviceId=${row.id}`}>
                {t("booking")}
              </Link>
              {row.code === "SOS" && (
                <>
                  <a className="ghost" href={catalog.phoneHref}>
                    {t("contactDispatcher")}: {catalog.phone}
                  </a>
                  {catalog.emergencyAlwaysAvailable && (
                    <p>{t("confirmed24Hours")}</p>
                  )}
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
