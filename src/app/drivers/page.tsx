import { Shell } from "@/components/platform/shell";
import { DriverCard } from "@/components/public/driver-card";
import { ManagedSelect } from "@/components/ui/managed-select";
import { Pager } from "@/components/platform/server-ui";
import {
  publicCategories,
  publicDrivers,
  publicServiceAreas,
} from "@/server/public-platform/catalog";
import { categoryText } from "@/lib/public-types";
import { availabilityValues } from "@/schemas/public-platform";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { heroCopy } from "@/lib/hero-copy";
import towFlatbed from "../../../public/images/hero/tow-flatbed.webp";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const language = await locale(),
    t = translator(language),
    params = await searchParams;
  const [categories, result, areas] = await Promise.all([
    publicCategories(),
    publicDrivers(
      Object.fromEntries(Object.entries(params).filter(([, value]) => value)),
    ),
    publicServiceAreas(),
  ]);
  return (
    <Shell
      language={language}
      title={t("drivers")}
      description={heroCopy(language)("driversIntro")}
      banner={{ image: { src: towFlatbed, alt: "", position: "50% 45%" } }}
    >
      <form className="suite-toolbar platform-filters">
        <label>
          {t("q")}
          <input name="q" defaultValue={params.q} maxLength={120} />
        </label>
        <label>
          {t("vehicleCategory")}
          <ManagedSelect
            name="categoryId"
            defaultValue={params.categoryId || ""}
          >
            <option value="">{t("all")}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {categoryText(category, "name", language)}
              </option>
            ))}
          </ManagedSelect>
        </label>
        <label>
          {t("availability")}
          <ManagedSelect
            name="availability"
            defaultValue={params.availability || ""}
          >
            <option value="">{t("all")}</option>
            {availabilityValues.map((value) => (
              <option value={value} key={value}>
                {t(value)}
              </option>
            ))}
          </ManagedSelect>
        </label>
        {areas.length > 0 && (
          <label>
            {t("serviceArea")}
            <ManagedSelect
              name="serviceArea"
              defaultValue={params.serviceArea || ""}
            >
              <option value="">{t("all")}</option>
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </ManagedSelect>
          </label>
        )}
        <button type="submit" className="ghost">
          {t("filter")}
        </button>
      </form>
      {result.items.length ? (
        <div className="driver-grid">
          {result.items.map((driver) => (
            <DriverCard driver={driver} language={language} key={driver.id} />
          ))}
        </div>
      ) : (
        <div className="doc-card empty">{t("noDrivers")}</div>
      )}
      <Pager
        page={result.page}
        pages={result.pages}
        language={language}
        params={params}
      />
    </Shell>
  );
}
