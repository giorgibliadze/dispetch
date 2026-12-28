import Link from "next/link";
import { MapPin, Truck } from "lucide-react";
import type { ReactNode } from "react";
import type { PublicDriver } from "@/lib/public-types";
import { categoryText } from "@/lib/public-types";
import { mediaImage } from "@/lib/media-url";
import { translator, type Locale } from "@/lib/platform-i18n";
export function DriverCard({
  driver,
  language,
  action,
}: {
  driver: PublicDriver;
  language: Locale;
  action?: ReactNode;
}) {
  const t = translator(language),
    profile = driver.photos.find((photo) => photo.kind === "PROFILE"),
    transporter = driver.photos.find((photo) => photo.kind === "TRANSPORTER");
  return (
    <article className="driver-card">
      {transporter && (
        <div className="driver-image">
          {/* Plain img: /api/media serves sized copies itself and must not pass through the image cache. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            {...mediaImage(transporter.imageId)}
            sizes="(max-width: 700px) calc(100vw - 32px), 560px"
            width={800}
            height={450}
            loading="lazy"
            decoding="async"
            alt={`${t("TRANSPORTER")} — ${driver.publicDisplayName}`}
          />
        </div>
      )}
      <div className="driver-body">
        <div className="driver-name">
          <div className="public-driver-name">
            {profile ? (
              <span className="avatar">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/media/${profile.imageId}?w=96`}
                  width={36}
                  height={36}
                  loading="lazy"
                  decoding="async"
                  alt={`${t("PROFILE")} — ${driver.publicDisplayName}`}
                />
              </span>
            ) : (
              <span className="avatar" aria-label={t("photoUnavailable")}>
                <Truck size={20} aria-hidden="true" />
              </span>
            )}
            <h2>{driver.publicDisplayName}</h2>
          </div>
          <span
            className={`tag ${driver.availability === "AVAILABLE" ? "open" : driver.availability === "BUSY" ? "transit" : "cancelled"}`}
          >
            {t(driver.availability)}
          </span>
        </div>
        {driver.vehicleDescription && (
          <p className="driver-vehicle">
            <Truck size={15} aria-hidden="true" />
            {driver.vehicleDescription}
          </p>
        )}
        {driver.publicDescription && (
          <p className="driver-about">{driver.publicDescription}</p>
        )}
        <div className="driver-facts">
          <span className="driver-fact-label">{t("supportedCategories")}</span>
          <ul className="driver-chips">
            {driver.categories.map((row) => (
              <li key={row.category.id}>
                {categoryText(row.category, "name", language)}
              </li>
            ))}
          </ul>
        </div>
        {driver.serviceAreas.length > 0 && (
          <p className="driver-areas">
            <MapPin size={15} aria-hidden="true" />
            <span>
              <span className="driver-fact-label">{t("serviceAreas")}: </span>
              {driver.serviceAreas.join(", ")}
            </span>
          </p>
        )}
        <div className="suite-mobile-actions public-driver-actions">
          <Link className="ghost" href={`/drivers/${driver.id}`}>
            {t("viewProfile")}
          </Link>
          {action || (
            <Link
              className="primary"
              href={`/booking?${new URLSearchParams({ ...(driver.categories[0] ? { categoryId: driver.categories[0].category.id } : {}), ...(driver.availability === "AVAILABLE" ? { preferredDriverId: driver.id } : {}) })}`}
            >
              {t("bookTransport")}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
