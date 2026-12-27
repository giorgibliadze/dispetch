import { CategoryIcon } from "../ui/category-icon";
import { IconUpload } from "../management/icon-upload";
import { iconColors } from "@/lib/icon-palette";
import {ExpandableRow} from "../management/expandable-row";
import {RowDetails,ExpandHeader,col} from "../management/row-details";
import {TableToolbar} from "../management/table-toolbar";
import Link from "next/link";
import {EditDialog} from "../management/edit-dialog";
import {QueryControls} from "../management/query-controls";
import {RecordCount,money,type Params} from "../management/table-tools";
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
  categoryTable,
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
export async function CategoryManagement({ language,params={} }: { language: Locale;params?:Params }) {
  const result=await categoryTable(params),categories=result.items,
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
      name: "iconColor",
      optional: true,
      value: String(values.iconColor ?? ""),
      options: [
        { value: "", label: t("iconOriginalColors") },
        ...iconColors.map((value) => ({ value, label: t("iconColor_" + value) })),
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
  return <Panel title={t("vehicleCategories")} headingHidden><TableToolbar><RecordCount total={result.total} language={language}/><EditDialog title={t("addCategory")} language={language} create><ApiForm endpoint="/api/management/vehicle-categories" language={language} fields={controls()}/></EditDialog><QueryControls params={params} language={language} base="/management/vehicle-categories" sorts={["displayOrder","name","priceAsc","priceDesc"]} selects={[{name:"isActive",options:[{value:"true",label:t("active")},{value:"false",label:t("inactive")}]}]}/></TableToolbar><div className="platform-table-wrap"><table><thead><tr><th>{t("vehicleCategories")}</th><th className={col("md")}>{t("slug")}</th><th className={col("md","numeric")}>{t("amount")}</th><th className={col("lg","numeric")}>{t("sortOrder")}</th><th className={col("sm")}>{t("status")}</th><th>{t("actions")}</th><ExpandHeader label={t("details")}/></tr></thead><tbody>{categories.map(category=>{const price=category.prices[0]?money(category.prices[0].amount.toFixed(2),language):t("pricePending");return <ExpandableRow key={category.id} colSpan={7} label={t("details")} details={<RowDetails items={[{label:t("slug"),value:category.slug,level:"md"},{label:t("amount"),value:price,level:"md"},{label:t("sortOrder"),value:category.sortOrder,level:"lg"},{label:t("status"),value:t(category.isActive?"active":"inactive"),level:"sm"},{label:t("createdAt"),value:date(category.createdAt,language)},{label:t("updatedAt"),value:date(category.updatedAt,language)}]}/>}><td><div className="mg-person"><CategoryIcon category={category} size="sm"/><div>{categoryText(category,"name",language)}<small>{categoryText(category,"description",language)}</small></div></div></td><td className={col("md")}>{category.slug}</td><td className={col("md","numeric")}>{price}{category.prices[0]?.isTemporary&&<small>{t("temporaryTariff")}</small>}<small><Link href={"/management/prices?categoryId="+category.id}>{t("fixedPrices")}</Link></small></td><td className={col("lg","numeric")}>{category.sortOrder}</td><td className={col("sm")}><span className="tag">{t(category.isActive?"active":"inactive")}</span></td><td><div className="mg-actions"><EditDialog title={t("edit")} language={language}><ApiForm endpoint={"/api/management/vehicle-categories/"+category.id} method="PATCH" language={language} confirmation hidden={{version:category.version,confirmed:true}} fields={controls(category)}/><PhotoUpload endpoint={"/api/management/vehicle-categories/"+category.id+"/image"} language={language}/><IconUpload endpoint={"/api/management/vehicle-categories/"+category.id+"/icon"} language={language} current={category}/></EditDialog><EditDialog destructive title={t("removeUnused")} language={language}><ApiForm endpoint={"/api/management/vehicle-categories/"+category.id} method="DELETE" label="removeUnused" language={language} confirmation hidden={{version:category.version,confirmed:true}}/></EditDialog></div></td></ExpandableRow>})}</tbody></table></div>{!categories.length&&<p className="empty">{t("empty")}</p>}<Pager total={result.total} page={result.page} pages={result.pages} params={params} language={language}/></Panel>;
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
    <Panel title={t("contactMessages")} headingHidden>
      <QueryControls params={params} language={language} base="/management/contact-messages" sorts={["newest","oldest"]} selects={[{name:'status',options:['NEW','READ','ARCHIVED'].map(value=>({value,label:t(value)}))}]}/>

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
      <Pager total={result.total}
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
