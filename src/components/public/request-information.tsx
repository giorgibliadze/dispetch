import Image from "next/image";
import { Panel } from "@/components/platform/server-ui";
import { translator, type Locale } from "@/lib/platform-i18n";
import { categoryText, type PublicCategory } from "@/lib/public-types";
type Request = {
  serviceDetails?: unknown;
  vehicleCategory?: PublicCategory | null;
  manufacturer?: string;
  model?: string;
  productionYear?: number | null;
  vehicleCondition?: string | null;
  vehicleAdditionalInfo?: string;
  preferredTime?: string | null;
  preferredDriver?: {
    publicDisplayName: string;
    legacyName: string;
    user: { firstName: string; lastName: string } | null;
  } | null;
  photos?: { id: string; imageId: string }[];
};
export function RequestInformation({
  booking,
  language,
  management = false,
}: {
  booking: Request;
  language: Locale;
  management?: boolean;
}) {
  const serviceFields =
    booking.serviceDetails &&
    typeof booking.serviceDetails === "object" &&
    !Array.isArray(booking.serviceDetails)
      ? Object.entries(booking.serviceDetails).filter(
          ([key, value]) =>
            [
              "fuelType",
              "fuelLitres",
              "assistanceType",
              "incidentDescription",
              "recoveryNote",
              "driverInstructions",
            ].includes(key) &&
            (typeof value === "string" || typeof value === "number"),
        )
      : [];
  if (
    !booking.vehicleCategory &&
    !booking.photos?.length &&
    !serviceFields.length
  )
    return null;
  const t = translator(language);
  return (
    <Panel title={t("stepDetails")}>
      <dl className="platform-details">
        {serviceFields.map(([key, value]) => (
          <div key={key}>
            <dt>{t(key)}</dt>
            <dd>
              {["fuelType", "assistanceType"].includes(key)
                ? t(String(value))
                : String(value)}
            </dd>
          </div>
        ))}
        {booking.vehicleCategory && (
          <div>
            <dt>{t("vehicleCategory")}</dt>
            <dd>{categoryText(booking.vehicleCategory, "name", language)}</dd>
          </div>
        )}
        {management && (
          <div>
            <dt>{t("preferredDriver")}</dt>
            <dd>
              {booking.preferredDriver
                ? booking.preferredDriver.publicDisplayName ||
                  [
                    booking.preferredDriver.user?.firstName,
                    booking.preferredDriver.user?.lastName,
                  ]
                    .filter(Boolean)
                    .join(" ") ||
                  booking.preferredDriver.legacyName
                : t("automaticAssignment")}
            </dd>
          </div>
        )}
        {[
          ["manufacturer", booking.manufacturer],
          ["model", booking.model],
          ["productionYear", booking.productionYear],
          [
            "vehicleCondition",
            booking.vehicleCondition ? t(booking.vehicleCondition) : null,
          ],
          ["vehicleAdditionalInfo", booking.vehicleAdditionalInfo],
          ["preferredTime", booking.preferredTime],
        ]
          .filter(
            ([, value]) =>
              value !== null && value !== undefined && value !== "",
          )
          .map(([key, value]) => (
            <div key={String(key)}>
              <dt>{t(String(key))}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      <div className="suite-photos">
        {booking.photos?.map((photo) => (
          <div className="suite-photo" key={photo.id}>
            <Image
              src={`/api/media/${photo.imageId}`}
              width={800}
              height={500}
              unoptimized
              alt={t("vehicle")}
            />
          </div>
        ))}
      </div>
      {management && booking.preferredDriver && (
        <p className="note">{t("preferenceNotice")}</p>
      )}
    </Panel>
  );
}
