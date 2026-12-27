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
import kazbegiRoad from "../../public/images/hero/kazbegi-road.webp";
import professionalTransfer from "../../public/images/hero/professional-transfer.webp";

/** Slider photographs span the main content column. */
const slideSizes =
  "(max-width: 980px) 100vw, (max-width: 1788px) calc(100vw - 302px), 1486px";
export default async function Home() {
  const language = await locale(),
    t = translator(language),
    r = referenceCopy(language),
    h = heroCopy(language);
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
          slides={[
            {
              id: "nationwide",
              kind: "map",
              title: h("nationwideTitle"),
              description: h("nationwideBody"),
              cta: { label: h("nationwideCta"), href: "/booking" },
              visual: <GeorgiaMap language={language} title={h("mapTitle")} />,
            },
            {
              id: "comfort",
              kind: "photo",
              title: h("comfortTitle"),
              description: h("comfortBody"),
              cta: { label: h("comfortCta"), href: "/about#our-services" },
              visual: (
                <Image
                  src={kazbegiRoad}
                  alt={h("comfortAlt")}
                  fill
                  placeholder="blur"
                  sizes={slideSizes}
                  style={{ objectPosition: "60% 70%" }}
                />
              ),
            },
            {
              id: "transfer",
              kind: "photo",
              align: "end",
              title: h("transferTitle"),
              description: h("transferBody"),
              cta: { label: h("transferCta"), href: "/booking" },
              visual: (
                <Image
                  src={professionalTransfer}
                  alt={h("transferAlt")}
                  fill
                  placeholder="blur"
                  sizes={slideSizes}
                  style={{ objectPosition: "30% 55%" }}
                />
              ),
            },
          ]}
          credit={
            <>
              {h("photoCredit")}:{" "}
              <a
                href="https://unsplash.com/photos/a-car-driving-on-a-road-in-the-mountains-kl_eo34ypec"
                target="_blank"
                rel="noopener noreferrer"
              >
                Alexander Popovkin / Unsplash
              </a>
              {" · "}
              <a
                href="https://www.pexels.com/photo/professional-chauffeur-loading-luggage-into-sedan-36377043/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Lee Salem / Pexels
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
    </Shell>
  );
}
