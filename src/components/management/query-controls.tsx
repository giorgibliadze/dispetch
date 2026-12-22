import { ManagedSelect } from "../ui/managed-select";
import { translator, type Locale } from "@/lib/platform-i18n";
import { ActiveFilters, type Params } from "./table-tools";
export function QueryControls({
  params,
  language,
  base,
  selects = [],
  sorts = ["newest", "oldest", "name"],
  dates = false,
}: {
  params: Params;
  language: Locale;
  base: string;
  selects?: {
    name: string;
    label?: string;
    options: { value: string; label: string }[];
  }[];
  sorts?: string[];
  dates?: boolean;
}) {
  const t = translator(language);
  return (
    <>
      <form className="suite-toolbar platform-filters">
        <label>
          {t("q")}
          <input name="q" maxLength={160} defaultValue={params.q} />
        </label>
        {dates &&
          ["from", "to"].map((k) => (
            <label key={k}>
              {t(k)}
              <input type="date" name={k} defaultValue={params[k]} />
            </label>
          ))}
        {selects.map((s) => (
          <label key={s.name}>
            {t(s.label ?? s.name)}
            <ManagedSelect name={s.name} defaultValue={params[s.name] ?? ""}>
              <option value="">{t("all")}</option>
              {s.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </ManagedSelect>
          </label>
        ))}
        <label>
          {t("sort")}
          <ManagedSelect name="sort" defaultValue={params.sort ?? "newest"}>
            {sorts.map((k) => (
              <option key={k} value={k}>
                {t(k)}
              </option>
            ))}
          </ManagedSelect>
        </label>
        <button className="ghost">{t("filter")}</button>
      </form>
      <ActiveFilters params={params} base={base} language={language} />
    </>
  );
}
