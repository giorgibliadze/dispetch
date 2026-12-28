import { Shell } from "@/components/platform/shell";
import { fields, bookingFields } from "@/components/platform/server-ui";
import { PublicBooking } from "@/components/platform/public-booking";
import { locale } from "@/server/platform/locale";
import { referenceCopy } from "@/lib/reference-copy";
import Image from "next/image";
import { HeroSlider } from "@/components/hero/hero-slider";
import { GeorgiaMap } from "@/components/hero/georgia-map";
import { heroCopy } from "@/lib/hero-copy";
import { Suspense } from "react";
import { GoogleReviewsSection } from "@/components/public/google-reviews";
import { HomeSections } from "@/components/home/home-sections";
import { HomeLive } from "@/components/home/home-live";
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
        />
      }
    >
      <HomeLive
        language={language}
        booking={
          <PublicBooking
            language={language}
            account={account}
            fields={fields(bookingFields)}
          />
        }
      />
      <HomeSections
        language={language}
        reviews={
          <Suspense fallback={null}>
            <GoogleReviewsSection language={language} />
          </Suspense>
        }
      />
    </Shell>
  );
}
