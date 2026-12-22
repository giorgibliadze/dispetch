import { PublicServices } from "@/components/business/public-services";
import { Shell } from "@/components/platform/shell";
import {
  fields,
  bookingFields,
  choices,
  statuses,
} from "@/components/platform/server-ui";
import { PublicBooking } from "@/components/platform/public-booking";
import { ManagedSelect } from "@/components/ui/managed-select";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { referenceCopy } from "@/lib/reference-copy";
export default async function Home() {
  const language = await locale(),
    t = translator(language),
    r = referenceCopy(language);
  return (
    <Shell
      language={language}
      title={r("გადაზიდვები")}
      description={r(
        "განათავსეთ ავტომობილი და მიიღეთ შეთავაზებები მძღოლებისგან.",
      )}
      action={
        <PublicBooking language={language} fields={fields(bookingFields)} />
      }
    >
      <section className="stats" id="stats">
        {(["ხელმისაწვდომი", "დანიშნული", "გზაშია", "ჩაბარებული"] as const).map(
          (key, index) => (
            <div className="stat" key={key}>
              <div className="stat-top">
                <span>{r(key)}</span>
                <span className="stat-icon" aria-hidden="true">
                  {["▦", "▰", "◷", "✓"][index]}
                </span>
              </div>
              <strong aria-label={t("privateRecords")}>—</strong>
              <small>
                {r(
                  (
                    [
                      "მზადაა გადასაზიდად",
                      "მძღოლი შერჩეულია",
                      "აქტიური გადაზიდვა",
                      "დასრულებული",
                    ] as const
                  )[index],
                )}
              </small>
            </div>
          ),
        )}
      </section>
      <section className="workspace" id="workspace">
        <div className="board">
          <div className="board-title">
            <div>
              <h2>{r("გადაზიდვები")}</h2>
              <p>0 {r("განცხადება")}</p>
            </div>
            <button className="ghost" type="reset" form="public-filters">
              {r("ფილტრების გასუფთავება")}
            </button>
          </div>
          <form
            id="public-filters"
            className="filters"
            action="/"
            role="search"
          >
            <label className="search">
              <span aria-hidden="true">⌕</span>
              <input
                id="search"
                name="q"
                placeholder={r("მოდელი, VIN ან №")}
                aria-label={r("ძებნა")}
              />
            </label>
            <ManagedSelect
              id="statusFilter"
              name="status"
              aria-label={t("status")}
              defaultValue=""
            >
              <option value="">{r("ყველა სტატუსი")}</option>
              {choices(statuses, language).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </ManagedSelect>
            <ManagedSelect
              id="conditionFilter"
              name="condition"
              aria-label={r("ყველა მდგომარეობა")}
              defaultValue=""
            >
              <option value="">{r("ყველა მდგომარეობა")}</option>
              <option value="drives">{r("დადის")}</option>
              <option value="not-drives">{r("არ დადის")}</option>
            </ManagedSelect>
            <ManagedSelect
              id="sort"
              name="sort"
              aria-label={r("უახლესი")}
              defaultValue="new"
            >
              <option value="new">{r("უახლესი")}</option>
              <option value="priceHigh">{r("ფასი ↓")}</option>
              <option value="priceLow">{r("ფასი ↑")}</option>
            </ManagedSelect>
          </form>
          <div className="load-list">
            <div className="empty">
              {r(
                "განცხადებები ვერ მოიძებნა. შეცვალეთ ფილტრები ან დაამატეთ ახალი შეკვეთა.",
              )}
            </div>
          </div>
        </div>
        <aside className="details" id="details">
          <div className="empty">
            {r("აირჩიეთ განცხადება დეტალების სანახავად.")}
          </div>
        </aside>
      </section>
      <PublicServices language={language} />
    </Shell>
  );
}
