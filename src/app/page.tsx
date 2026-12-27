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
import Image from "next/image";
import { HeroSlider } from "@/components/hero/hero-slider";
import { GeorgiaMap } from "@/components/hero/georgia-map";
import { heroCopy } from "@/lib/hero-copy";
import { Suspense } from "react";
import { GoogleReviewsSection } from "@/components/public/google-reviews";
import { heroServices } from "@/server/business/locations";
import { servedMapCities } from "@/components/hero/georgia-map-data";
import { bookingAccount } from "@/server/account/booking-account";
import towFlatbed from "../../public/images/hero/tow-flatbed.webp";
import roadsideHelp from "../../public/images/hero/roadside-help.webp";

/** Slider photographs span the main content column. */
const slideSizes =
  "(max-width: 980px) 100vw, (max-width: 1788px) calc(100vw - 302px), 1486px";
export default async function Home() {
  const language = await locale(),
    t = translator(language),
    r = referenceCopy(language),
    h = heroCopy(language),
    [coverage, account] = await Promise.all([heroServices(), bookingAccount()]),
    bookHref = (serviceId: string | null) =>
      serviceId
        ? `/booking?serviceId=${encodeURIComponent(serviceId)}`
        : "/booking";
  return (
    <Shell
      language={language}
      title={r("გადაზიდვები")}
      hero={
        <HeroSlider
          heading={`GATDISPECH.GE — ${r("გადაზიდვები")}`}
          labels={{
            region: h("sliderLabel"),
            slide: h("slide"),
            slides: h("slides"),
            previous: h("previous"),
            next: h("next"),
            pause: h("pause"),
            play: h("play"),
          }}
          action={{ label: h("bookService"), href: "#booking" }}
          slides={[
            {
              id: "coverage",
              kind: "map",
              title: h("coverageTitle"),
              description: h("coverageBody"),
              cta: { label: h("coverageCta"), href: "/about#our-services" },
              visual: (
                <>
                  <GeorgiaMap
                    language={language}
                    title={h("coverageServed")}
                    covered={servedMapCities}
                  />
                  <ul className="gm-legend" aria-hidden="true">
                    <li>
                      <i />
                      {h("coverageServed")}
                    </li>
                    <li className="is-other">
                      <i />
                      {h("coverageOther")}
                    </li>
                  </ul>
                </>
              ),
            },
            {
              id: "towing",
              kind: "photo",
              title: h("towTitle"),
              description: h("towBody"),
              cta: { label: h("towCta"), href: bookHref(coverage.tow) },
              visual: (
                <Image
                  src={towFlatbed}
                  alt={h("towAlt")}
                  fill
                  placeholder="blur"
                  sizes={slideSizes}
                  style={{ objectPosition: "62% 45%" }}
                />
              ),
            },
            {
              id: "assistance",
              kind: "photo",
              title: h("assistTitle"),
              description: h("assistBody"),
              cta: { label: h("assistCta"), href: bookHref(coverage.assist) },
              visual: (
                <Image
                  src={roadsideHelp}
                  alt={h("assistAlt")}
                  fill
                  placeholder="blur"
                  sizes={slideSizes}
                  style={{ objectPosition: "70% 40%" }}
                />
              ),
            },
          ]}
          credit={
            <>
              {h("photoCredit")}:{" "}
              <a
                href="https://www.pexels.com/photo/a-car-on-a-tow-truck-17429097/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Jonathan Reynaga / Pexels
              </a>
              {" · "}
              <a
                href="https://www.pexels.com/photo/positive-woman-using-smartphone-near-broken-automobile-in-countryside-during-car-travel-4173086/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Gustavo Fring / Pexels
              </a>
            </>
          }
        />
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
              <p>
                {r(
                  "განათავსეთ ავტომობილი და მიიღეთ შეთავაზებები მძღოლებისგან.",
                )}
              </p>
              <p>0 {r("განცხადება")}</p>
            </div>
            <div className="board-actions">
              <button className="ghost" type="reset" form="public-filters">
                {r("ფილტრების გასუფთავება")}
              </button>
              <PublicBooking
                language={language}
                account={account}
                fields={fields(bookingFields)}
              />
            </div>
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
      <Suspense fallback={null}>
        <GoogleReviewsSection language={language} />
      </Suspense>
    </Shell>
  );
}
