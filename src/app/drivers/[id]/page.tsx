import { notFound } from "next/navigation";
import { mediaImage } from "@/lib/media-url";
import { Shell } from "@/components/platform/shell";
import { DriverCard } from "@/components/public/driver-card";
import { publicDriver } from "@/server/public-platform/catalog";
import { AppError } from "@/server/platform/errors";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { heroCopy } from "@/lib/hero-copy";
import carrier from "../../../../public/images/about/vehicle-carrier.webp";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const language = await locale(),
    t = translator(language);
  let driver;
  try {
    driver = await publicDriver((await params).id);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }
  return (
    <Shell
      language={language}
      title={driver.publicDisplayName}
      banner={{
        title: heroCopy(language)("driverPublicTitle"),
        description: heroCopy(language)("driverPublicIntro"),
        image: { src: carrier, alt: "", position: "60% 55%" },
        breadcrumbs: [
          { label: t("home"), href: "/" },
          { label: t("drivers"), href: "/drivers" },
          { label: driver.publicDisplayName },
        ],
      }}
    >
      <DriverCard driver={driver} language={language} />
      <section className="suite-card">
        <h2>{t("photos")}</h2>
        {driver.photos.length ? (
          <div className="suite-photos">
            {driver.photos.map((photo) => (
              <div className="suite-photo" key={photo.id}>
                <h3>{t(photo.kind)}</h3>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  {...mediaImage(photo.imageId, 960)}
                  sizes="(max-width: 700px) calc(100vw - 32px), 50vw"
                  width={800}
                  height={500}
                  loading="lazy"
                  decoding="async"
                  alt={`${t(photo.kind)} — ${driver.publicDisplayName}`}
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="empty">{t("photoUnavailable")}</p>
        )}
        <p className="note">{t("preferenceNotice")}</p>
      </section>
    </Shell>
  );
}
