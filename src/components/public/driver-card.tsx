import Image from "next/image";
import Link from "next/link";
import { Truck } from "lucide-react";
import type { ReactNode } from "react";
import type { PublicDriver } from "@/lib/public-types";
import { categoryText } from "@/lib/public-types";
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
          <Image
            src={`/api/media/${transporter.imageId}`}
            width={800}
            height={450}
            unoptimized
            alt={`${t("TRANSPORTER")} — ${driver.publicDisplayName}`}
          />
        </div>
      )}
      <div className="driver-body">
        <div className="driver-name">
          <div className="public-driver-name">
            {profile ? (
              <span className="avatar">
                <Image
                  src={`/api/media/${profile.imageId}`}
                  width={36}
                  height={36}
                  unoptimized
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
        <p>{driver.vehicleDescription}</p>
        {driver.publicDescription && <p>{driver.publicDescription}</p>}
        <p>
          <strong>{t("supportedCategories")}: </strong>
          {driver.categories
            .map((row) => categoryText(row.category, "name", language))
            .join(", ")}
        </p>
        {driver.serviceAreas.length > 0 && (
          <p>
            <strong>{t("serviceAreas")}: </strong>
            {driver.serviceAreas.join(", ")}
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
