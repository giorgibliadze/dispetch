import { ManagedSelect } from "@/components/ui/managed-select";
import Image from "next/image";
import {
  ApiForm,
  Panel,
  fields,
  choices,
  Pager,
  date,
} from "@/components/platform/server-ui";
import { translator, type Locale } from "@/lib/platform-i18n";
import { categoryText, categoryImage } from "@/lib/public-types";
import {
  manageCategories,
  publicCategories,
} from "@/server/public-platform/catalog";
import { managementPublicProfile } from "@/server/public-platform/profile";
import { contactMessages } from "@/server/public-platform/contact";
import { hasPermission, type Actor } from "@/server/platform/access";
import { PhotoUpload } from "./photo-upload";
const categoryNames = [
  "slug",
  "nameKa",
  "nameEn",
  "nameRu",
  "descriptionKa",
  "descriptionEn",
  "descriptionRu",
  "vehicleTypesKa",
  "vehicleTypesEn",
  "vehicleTypesRu",
];
export async function CategoryManagement({ language }: { language: Locale }) {
  const categories = await manageCategories(),
    t = translator(language);
  const controls = (values: Record<string, unknown> = {}) => [
    ...fields(categoryNames, values).map((field) => ({
      ...field,
      type: field.name.startsWith("description") ? "textarea" : field.type,
      max: field.name.startsWith("description")
        ? 500
        : field.name === "slug"
          ? 40
          : field.name.startsWith("name")
            ? 80
            : 300,
    })),
    {
      name: "builtinImage",
      value: String(values.builtinImage ?? ""),
      options: [
        { value: "", label: t("notConfigured") },
        ...categories
          .filter((category) => category.builtinImage)
          .map((category) => ({
            value: category.builtinImage,
            label: categoryText(category, "name", language),
          }))
          .filter(
            (value, index, array) =>
              array.findIndex((item) => item.value === value.value) === index,
          ),
      ],
    },
    {
      name: "sortOrder",
      type: "number",
      value: Number(values.sortOrder || 0),
      min: 0,
      max: 9999,
    },
    {
      name: "isActive",
      label: "categoryActive",
      type: "checkbox",
      optional: true,
      value: values.isActive === true,
    },
  ];
  return (
    <>
      <Panel title={t("addCategory")}>
        <ApiForm
          endpoint="/api/management/vehicle-categories"
          language={language}
          fields={controls()}
        />
      </Panel>
      {categories.map((category) => (
        <Panel
          key={category.id}
          title={categoryText(category, "name", language)}
        >
          {categoryImage(category) && (
            <Image
              src={categoryImage(category)!}
              width={220}
              height={110}
              unoptimized
              alt={categoryText(category, "name", language)}
            />
          )}
          <ApiForm
            endpoint={`/api/management/vehicle-categories/${category.id}`}
            method="PATCH"
            language={language}
            confirmation
            hidden={{ version: category.version, confirmed: true }}
            fields={controls(category)}
          />
          <PhotoUpload
            endpoint={`/api/management/vehicle-categories/${category.id}/image`}
            language={language}
          />
        </Panel>
      ))}
    </>
  );
}
export async function ContactManagement({
  language,
  actor,
  params,
}: {
  language: Locale;
  actor: Actor;
  params: Record<string, string | undefined>;
}) {
  const result = await contactMessages(
      Object.fromEntries(Object.entries(params).filter(([, value]) => value)),
    ),
    t = translator(language);
  return (
    <Panel title={t("contactMessages")}>
      <form className="suite-toolbar platform-filters">
        <label>
          {t("q")}
          <input name="q" defaultValue={params.q} maxLength={160} />
        </label>
        <label>
          {t("status")}
          <ManagedSelect name="status" defaultValue={params.status || ""}>
            <option value="">{t("all")}</option>
            {["NEW", "READ", "ARCHIVED"].map((value) => (
              <option key={value} value={value}>
                {t(value)}
              </option>
            ))}
          </ManagedSelect>
        </label>
        <button className="ghost">{t("filter")}</button>
      </form>
      {result.items.length ? (
        result.items.map((message) => (
          <article className="suite-record" key={message.id}>
            <h3>{message.subject}</h3>
            <p>
              {message.fullName} ·{" "}
              <a href={`tel:${message.phone}`}>{message.phone}</a> ·{" "}
              <a href={`mailto:${message.email}`}>{message.email}</a>
            </p>
            <time>{date(message.createdAt, language)}</time>
            <p className="public-message-body">{message.message}</p>
            {hasPermission(actor, "BOOKING_WRITE") ? (
              <ApiForm
                endpoint={`/api/management/contact-messages/${message.id}`}
                method="PATCH"
                language={language}
                hidden={{ version: message.version, confirmed: true }}
                fields={[
                  {
                    name: "status",
                    value: message.status,
                    options: choices(["NEW", "READ", "ARCHIVED"], language),
                  },
                ]}
              />
            ) : (
              <span className="tag">{t(message.status)}</span>
            )}
          </article>
        ))
      ) : (
        <p className="empty">{t("empty")}</p>
      )}
      <Pager
        language={language}
        page={result.page}
        pages={result.pages}
        params={params}
      />
    </Panel>
  );
}
export async function PublicProfileReview({
  id,
  actor,
  language,
}: {
  id: string;
  actor: Actor;
  language: Locale;
}) {
  const profile = await managementPublicProfile(id),
    t = translator(language);
  return (
    <Panel title={t("publicDriverProfile")}>
      <dl className="platform-details">
        {[
          ["publicDisplayName", profile.publicDisplayName],
          ["publicDescription", profile.publicDescription],
          ["vehicleDescription", profile.vehicleDescription],
          ["capacity", String(profile.capacity)],
          ["availability", t(profile.availability)],
          ["reviewStatus", t(profile.publicReviewStatus)],
          ["serviceAreas", profile.serviceAreas.join(", ")],
          [
            "supportedCategories",
            profile.categories
              .map((row) => categoryText(row.category, "name", language))
              .join(", "),
          ],
          [
            "reviewedAt",
            profile.publicReviewedAt
              ? date(profile.publicReviewedAt, language)
              : "—",
          ],
        ].map(([key, value]) => (
          <div key={key}>
            <dt>{t(key)}</dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <p>
        {t("publicConsent")}: {profile.publicConsent ? "✓" : "—"}
      </p>
      <div className="suite-photos">
        {profile.photos.map((photo) => (
          <div key={photo.id} className="suite-photo">
            <h3>{t(photo.kind)}</h3>
            <Image
              src={`/api/media/${photo.imageId}`}
              width={600}
              height={400}
              unoptimized
              alt={t(photo.kind)}
            />
            {hasPermission(actor, "DRIVER_WRITE") && (
              <ApiForm
                endpoint={`/api/driver/photos/${photo.id}`}
                method="PATCH"
                language={language}
                confirmation
                label="hidePhoto"
                hidden={{ confirmed: true }}
              />
            )}
          </div>
        ))}
      </div>
      {hasPermission(actor, "DRIVER_WRITE") && (
        <>
          <PhotoUpload
            endpoint={`/api/management/drivers/${id}/photos`}
            kind="PROFILE"
            language={language}
          />
          <PhotoUpload
            endpoint={`/api/management/drivers/${id}/photos`}
            kind="TRANSPORTER"
            language={language}
          />
        </>
      )}
      {hasPermission(actor, "DRIVER_REVIEW") && (
        <ApiForm
          endpoint={`/api/management/drivers/${id}/public-profile`}
          method="PATCH"
          language={language}
          confirmation
          hidden={{ version: profile.version, confirmed: true }}
          fields={[
            {
              name: "approveCapabilities",
              type: "checkbox",
              optional: true,
              value: true,
            },
            {
              name: "publish",
              type: "checkbox",
              optional: true,
              value: profile.publicListingAuthorized,
            },
            ...fields(["reason"]),
          ]}
        />
      )}
    </Panel>
  );
}
export { publicCategories };
