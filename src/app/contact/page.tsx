import Image from "next/image";
import Link from "next/link";
import {
  Phone,
  Mail,
  MapPin,
  Clock3,
  ArrowRight,
  Navigation,
  MessageCircle,
  ClipboardList,
  Truck,
  UserRoundPlus,
  Headphones,
  ChevronDown,
} from "lucide-react";
import { Shell } from "@/components/platform/shell";
import { ContactForm } from "@/components/public/contact-form";
import { CompanyPhotoCredits } from "@/components/public/company-photo-credits";
import {
  CompanyStructuredData,
  pageMetadata,
  officeMap,
} from "@/components/public/company-page-info";
import { company } from "@/lib/company";
import { companyPageCopy, type CompanyPageKey } from "@/lib/company-page-copy";
import { translator } from "@/lib/platform-i18n";
import { locale } from "@/server/platform/locale";
import support from "../../../public/images/contact/customer-support.webp";
import styles from "@/components/public/company-pages.module.css";

export async function generateMetadata() {
  return pageMetadata("contact", await locale());
}
export default async function Page() {
  const language = await locale(),
    t = translator(language),
    p = companyPageCopy(language),
    info = company(language),
    map = officeMap(info);
  const cards = [
    {
      Icon: Phone,
      label: t("phone"),
      value: info.phone,
      href: info.phoneHref,
      help: p("phoneHelp"),
    },
    {
      Icon: Mail,
      label: t("email"),
      value: info.email,
      href: info.emailHref,
      help: p("emailHelp"),
    },
    {
      Icon: MapPin,
      label: t("address"),
      value: info.address || t("notConfigured"),
      href: map.directions,
      help: p("addressHelp"),
    },
    {
      Icon: Clock3,
      label: t("hours"),
      value: info.hours || p("confirmHours"),
      href: info.hours ? null : info.phoneHref,
      help: p("hoursHelp"),
    },
  ];
  const topics = [
    {
      Icon: ClipboardList,
      title: "newBooking",
      body: "newBookingBody",
      href: "/booking",
    },
    {
      Icon: MessageCircle,
      title: "existingBooking",
      body: "existingBookingBody",
      href: info.emailHref,
    },
    {
      Icon: Truck,
      title: "arrangements",
      body: "arrangementsBody",
      href: info.phoneHref,
    },
    {
      Icon: UserRoundPlus,
      title: "joinDrivers",
      body: "joinDriversBody",
      href: "/driver/register",
    },
    {
      Icon: Headphones,
      title: "generalSupport",
      body: "generalSupportBody",
      href: "#contact-message",
    },
  ] as const;
  return (
    <Shell language={language} title={t("contact")}>
      <div className={styles.page} data-company-page="contact">
        <CompanyStructuredData language={language} page="contact" />
        <section className={styles.contactHero} aria-labelledby="contact-hero">
          <div className={styles.prose}>
            <span className={styles.eyebrow}>{p("contactLabel")}</span>
            <h2 id="contact-hero">{p("contactHero")}</h2>
            <p>{p("contactBody")}</p>
            <a className={styles.textLink} href={info.phoneHref}>
              <Phone size={17} aria-hidden />
              {info.phone}
              <ArrowRight size={16} aria-hidden />
            </a>
          </div>
          <div className={styles.contactHeroPhoto}>
            <Image
              src={support}
              alt={p("supportAlt")}
              fill
              preload
              placeholder="blur"
              sizes="(max-width: 780px) 100vw, 40vw"
            />
            <span className={styles.photoLabel}>{p("illustrationLabel")}</span>
          </div>
        </section>
        <section
          className={styles.contactCards}
          aria-label={t("contactDetails")}
        >
          {cards.map(({ Icon, label, value, href, help }) => (
            <article
              key={label}
              className={`${styles.card} ${styles.contactCard}`}
            >
              <span className={styles.icon}>
                <Icon size={21} strokeWidth={1.8} aria-hidden />
              </span>
              <h2>{label}</h2>
              {href ? (
                <a
                  href={href}
                  className={styles.contactValue}
                  {...(href.startsWith("https:")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                >
                  {value}
                </a>
              ) : (
                <span className={styles.contactValue}>{value}</span>
              )}
              <p>{help}</p>
            </article>
          ))}
        </section>
        <section
          className={`${styles.section} ${styles.contactColumns}`}
          aria-label={t("contactForm")}
        >
          <div className={styles.card} id="contact-message">
            <span className={styles.eyebrow}>{t("contact")}</span>
            <h2>{p("messageTitle")}</h2>
            <p className={styles.formIntro}>{p("messageIntro")}</p>
            <ContactForm language={language} />
          </div>
          <aside
            className={`${styles.card} ${styles.location}`}
            aria-labelledby="location-title"
          >
            <div>
              <span className={styles.eyebrow}>{t("address")}</span>
              <h2 id="location-title">{p("locationTitle")}</h2>
              <p>{info.address}</p>
            </div>
            {map.embed ? (
              <>
                <iframe
                  src={map.embed}
                  title={p("mapTitle")}
                  className={styles.map}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
                <a
                  className={`ghost ${styles.directions}`}
                  href={map.directions!}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation size={17} aria-hidden />
                  {p("directions")}
                  <ArrowRight size={16} aria-hidden />
                </a>
              </>
            ) : (
              <div className={styles.locationPlaceholder}>
                <span className={styles.locationIcon}>
                  <MapPin size={38} strokeWidth={1.4} aria-hidden />
                </span>
                <h3>{p("locationPending")}</h3>
                <p>{p("locationBody")}</p>
                <a className={styles.textLink} href={info.phoneHref}>
                  {p("askDirections")}
                  <ArrowRight size={16} aria-hidden />
                </a>
              </div>
            )}
            <div className={styles.directChannels}>
              <h3>{p("availableChannels")}</h3>
              <div className={styles.actions}>
                <a
                  className="ghost"
                  href={info.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp
                  <ArrowRight size={15} aria-hidden />
                </a>
                <a className="ghost" href={info.viber}>
                  Viber
                  <ArrowRight size={15} aria-hidden />
                </a>
              </div>
            </div>
          </aside>
        </section>
        <section className={styles.section} aria-labelledby="contact-topics">
          <div className={styles.sectionHeading}>
            <h2 id="contact-topics">{p("channelsTitle")}</h2>
          </div>
          <div className={styles.topicGrid}>
            {topics.map(({ Icon, title, body, href }) => (
              <article className={styles.topic} key={title}>
                <Icon size={22} strokeWidth={1.8} aria-hidden />
                <div>
                  <h3>
                    <Link href={href}>{p(title)}</Link>
                  </h3>
                  <p>{p(body)}</p>
                </div>
                <ArrowRight
                  className={styles.topicArrow}
                  size={17}
                  aria-hidden
                />
              </article>
            ))}
          </div>
        </section>
        <section
          className={`${styles.section} ${styles.faqSection}`}
          aria-labelledby="contact-faq-title"
        >
          <div className={styles.sectionHeading}>
            <span className={styles.eyebrow}>{p("faqLabel")}</span>
            <h2 id="contact-faq-title">{p("faqTitle")}</h2>
            <Link href="/booking" className={styles.textLink}>
              {t("bookTransport")}
              <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
          <div className={styles.faq}>
            {[1, 2, 3, 4, 5].map((number) => (
              <details name="contact-faq" key={number}>
                <summary>
                  {p(`faq${number}` as CompanyPageKey)}
                  <ChevronDown
                    className="ui-chevron"
                    size={16}
                    strokeWidth={1.8}
                    aria-hidden
                  />
                </summary>
                <div>
                  <p>{p(`answer${number}` as CompanyPageKey)}</p>
                  {number === 5 && (
                    <Link href="/driver/register" className={styles.textLink}>
                      {t("register")}
                      <ArrowRight size={16} aria-hidden />
                    </Link>
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>
        <section className={styles.socials} aria-label={t("socials")}>
          <h2>{t("socials")}</h2>
          <div className={styles.actions}>
            {info.socials.map((social) => (
              <a
                key={social.name}
                href={social.url || social.placeholder}
                target="_blank"
                rel="noopener noreferrer"
                title={social.url ? social.name : t("socialPlaceholder")}
              >
                {social.name}
                {social.url ? "" : ` (${t("notConfigured")})`}
                <ArrowRight size={14} aria-hidden />
              </a>
            ))}
          </div>
        </section>
        <CompanyPhotoCredits
          language={language}
          page="contact"
          className={styles.credits}
        />
      </div>
    </Shell>
  );
}
