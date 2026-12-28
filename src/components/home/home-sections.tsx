import Image from "next/image";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { publicServices } from "@/server/business/catalog";
import { publicCategories } from "@/server/public-platform/catalog";
import { company } from "@/lib/company";
import { companyPageCopy } from "@/lib/company-page-copy";
import { homeCopy } from "@/lib/home-copy";
import type { Locale } from "@/lib/platform-i18n";
import { CategoryIcon } from "@/components/ui/category-icon";
import flatbed from "../../../public/images/about/flatbed-transport.webp";
import road from "../../../public/images/hero/kazbegi-road.webp";
import support from "../../../public/images/contact/customer-support.webp";
import "./home-sections.css";

const pick = <T extends Record<string, unknown>>(
  row: T,
  field: string,
  language: Locale,
) =>
  String(
    row[
      `${field}${language === "ka" ? "Ka" : language === "ru" ? "Ru" : "En"}`
    ] ?? "",
  );

/** Short versions of the About, Services, Process and Contact pages for the homepage. */
export async function HomeSections({
  language,
  reviews,
}: {
  language: Locale;
  /** Google reviews block, rendered between the process and the contact sections. */
  reviews?: ReactNode;
}) {
  const p = companyPageCopy(language),
    c = homeCopy(language),
    info = company(language),
    [catalog, categories] = await Promise.all([
      publicServices(),
      publicCategories(),
    ]);
  return (
    <div className="home-sections">
      <section className="home-about" aria-labelledby="home-about-title">
        <div className="home-photo">
          <Image
            src={flatbed}
            alt={p("flatbedAlt")}
            placeholder="blur"
            sizes="(max-width: 900px) 100vw, 640px"
            fill
          />
        </div>
        <div className="home-copy">
          <span className="home-eyebrow">{p("whoLabel")}</span>
          <h2 id="home-about-title">{p("whoTitle")}</h2>
          <p>{p("whoBody")}</p>
          <ul className="home-points">
            {(
              [
                [ShieldCheck, "safeTitle", "safeBody"],
                [UserCheck, "driverTitle", "driverBody"],
                [ClipboardCheck, "easyTitle", "easyBody"],
              ] as const
            ).map(([Icon, title, body]) => (
              <li key={title}>
                <span className="home-point-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <div>
                  <strong>{p(title)}</strong>
                  <p>{p(body)}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link className="home-link" href="/about">
            {c("aboutMore")} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="home-services" aria-labelledby="home-services-title">
        <header className="home-head">
          <span className="home-eyebrow">{p("servicesLabel")}</span>
          <h2 id="home-services-title">{p("servicesTitle")}</h2>
        </header>
        <div className="home-service-grid">
          {catalog.services.map((service) => (
            <article className="home-service" key={service.id}>
              <div className="home-service-photo">
                <Image
                  src={service.imagePath}
                  alt=""
                  fill
                  sizes="(max-width: 900px) 100vw, 560px"
                />
              </div>
              <div className="home-service-body">
                <h3>{pick(service, "name", language)}</h3>
                <p>{pick(service, "description", language)}</p>
                <Link
                  className="primary"
                  href={`/booking?serviceId=${encodeURIComponent(service.id)}`}
                >
                  {c("requestService")}
                </Link>
              </div>
            </article>
          ))}
          {categories.length > 0 && (
            <article className="home-service home-categories">
              <h3>{c("whatWeMove")}</h3>
              <p>{c("whatWeMoveBody")}</p>
              <ul>
                {categories.map((category) => (
                  <li key={category.id}>
                    <CategoryIcon category={category} size="sm" />
                    {pick(category, "name", language)}
                  </li>
                ))}
              </ul>
              <Link className="home-link" href="/about#our-services">
                {c("servicesMore")} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </article>
          )}
        </div>
      </section>

      <section className="home-process" aria-labelledby="home-process-title">
        <div className="home-process-photo" aria-hidden="true">
          <Image
            src={road}
            alt=""
            placeholder="blur"
            fill
            sizes="(max-width: 980px) 100vw, (max-width: 1788px) calc(100vw - 302px), 1486px"
          />
        </div>
        <div className="home-process-inner">
          <header className="home-head">
            <span className="home-eyebrow">{p("processLabel")}</span>
            <h2 id="home-process-title">{p("processTitle")}</h2>
          </header>
          <ol className="home-steps">
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <li key={n}>
                <span className="home-step-number" aria-hidden="true">
                  {n}
                </span>
                <strong>{p(`step${n}Title`)}</strong>
                <p>{p(`step${n}Body`)}</p>
              </li>
            ))}
          </ol>
          {/* A plain anchor fires hashchange, which opens the booking dialog. */}
          <a className="primary home-process-cta" href="#booking">
            {c("processMore")} <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>

      {reviews}

      <section className="home-contact" aria-labelledby="home-contact-title">
        <div className="home-copy">
          <span className="home-eyebrow">{p("contactLabel")}</span>
          <h2 id="home-contact-title">{p("contactHero")}</h2>
          <p>{p("contactBody")}</p>
          <ul className="home-contact-list">
            <li>
              <Phone size={18} aria-hidden="true" />
              <div>
                <span>{c("phone")}</span>
                <a href={info.phoneHref}>{info.phone}</a>
              </div>
            </li>
            <li>
              <Mail size={18} aria-hidden="true" />
              <div>
                <span>{c("email")}</span>
                <a href={info.emailHref}>{info.email}</a>
              </div>
            </li>
            {info.address && (
              <li>
                <MapPin size={18} aria-hidden="true" />
                <div>
                  <span>{c("address")}</span>
                  <b>{info.address}</b>
                </div>
              </li>
            )}
            {info.hours && (
              <li>
                <Clock size={18} aria-hidden="true" />
                <div>
                  <span>{c("hours")}</span>
                  <b>{info.hours}</b>
                </div>
              </li>
            )}
          </ul>
          <div className="home-contact-actions">
            <a className="primary" href={info.phoneHref}>
              <Phone size={16} aria-hidden="true" /> {info.phone}
            </a>
            <a
              className="ghost home-whatsapp"
              href={info.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} aria-hidden="true" /> WhatsApp
            </a>
            <Link className="ghost" href="/contact">
              {c("writeUs")}
            </Link>
          </div>
          <Link className="home-link" href="/contact">
            {c("contactMore")} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="home-photo">
          <Image
            src={support}
            alt={p("supportAlt")}
            placeholder="blur"
            sizes="(max-width: 900px) 100vw, 640px"
            fill
          />
        </div>
      </section>
    </div>
  );
}
