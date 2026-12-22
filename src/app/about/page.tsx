import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  UsersRound,
  ClipboardList,
  Route,
  HeartHandshake,
  MessagesSquare,
  Target,
  Compass,
  CarFront,
  UserRoundCheck,
  FileText,
  CheckCheck,
  Truck,
  Handshake,
  ListChecks,
  BadgeCheck,
  Heart,
} from "lucide-react";
import { Shell } from "@/components/platform/shell";
import { CompanyPhotoCredits } from "@/components/public/company-photo-credits";
import {
  CompanyStructuredData,
  pageMetadata,
} from "@/components/public/company-page-info";
import { companyPageCopy, type CompanyPageKey } from "@/lib/company-page-copy";
import { translator } from "@/lib/platform-i18n";
import { locale } from "@/server/platform/locale";
import carrier from "../../../public/images/about/vehicle-carrier.webp";
import operations from "../../../public/images/about/transport-operations.webp";
import flatbed from "../../../public/images/about/flatbed-transport.webp";
import styles from "@/components/public/company-pages.module.css";

export async function generateMetadata() {
  return pageMetadata("about", await locale());
}
const benefits = [
  [ShieldCheck, "safeTitle", "safeBody"],
  [UsersRound, "driverTitle", "driverBody"],
  [ClipboardList, "easyTitle", "easyBody"],
  [Route, "organizedTitle", "organizedBody"],
  [HeartHandshake, "customerTitle", "customerBody"],
  [MessagesSquare, "clearTitle", "clearBody"],
] as const;
const values = [
  [Handshake, "responsibility", "responsibilityBody"],
  [ListChecks, "reliability", "reliabilityBody"],
  [BadgeCheck, "professionalism", "professionalismBody"],
  [ShieldCheck, "safetyValue", "safetyValueBody"],
  [Heart, "satisfaction", "satisfactionBody"],
] as const;
const purposes = [
  [Target, "missionTitle", "missionBody"],
  [Compass, "visionTitle", "visionBody"],
] as const;
const steps = [CarFront, UserRoundCheck, FileText, CheckCheck, Truck];

export default async function Page() {
  const language = await locale(),
    t = translator(language),
    p = companyPageCopy(language);
  return (
    <Shell language={language} title={t("about")}>
      <div className={styles.page} data-company-page="about">
        <CompanyStructuredData language={language} page="about" />
        <section
          className={`${styles.hero} ${styles.aboutHero}`}
          aria-labelledby="about-hero"
        >
          <Image
            src={carrier}
            alt={p("carrierAlt")}
            fill
            preload
            placeholder="blur"
            sizes="(max-width: 980px) 100vw, (max-width: 1788px) calc(100vw - 302px), 1486px"
            className={styles.heroPhoto}
          />
          <div className={styles.heroShade} />
          <div className={styles.heroCopy}>
            <span className={styles.heroEyebrow}>{p("transportLabel")}</span>
            <h2 id="about-hero">{p("heroTitle")}</h2>
            <p>{p("heroBody")}</p>
            <div className={styles.actions}>
              <Link href="/booking" className="primary">
                {t("bookTransport")}
                <ArrowRight size={17} aria-hidden />
              </Link>
              <a className={styles.heroSecondary} href="#how-we-work">
                {p("exploreProcess")}
                <ArrowRight size={16} aria-hidden />
              </a>
            </div>
            <small>{p("requestNote")}</small>
          </div>
        </section>
        <section
          className={`${styles.section} ${styles.split}`}
          aria-labelledby="who-we-are"
        >
          <figure className={styles.storyPhoto}>
            <Image
              src={operations}
              alt={p("operationsAlt")}
              fill
              placeholder="blur"
              sizes="(max-width: 780px) 100vw, 50vw"
            />
            <figcaption>
              <small>{p("illustrationLabel")}</small>
              {p("peopleFirst")}
            </figcaption>
          </figure>
          <div className={styles.prose}>
            <span className={styles.eyebrow}>{p("whoLabel")}</span>
            <h2 id="who-we-are">{p("whoTitle")}</h2>
            <p>{p("whoBody")}</p>
            <p>{p("whoBodyMore")}</p>
            <Link href="/drivers" className={styles.textLink}>
              {p("browseDrivers")}
              <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </section>
        <section className={styles.pair} aria-label={p("missionTitle")}>
          {purposes.map(([Icon, title, body]) => (
            <article className={`${styles.card} ${styles.purpose}`} key={title}>
              <span className={styles.icon}>
                <Icon size={22} strokeWidth={1.8} aria-hidden />
              </span>
              <div>
                <h2>{p(title)}</h2>
                <p>{p(body)}</p>
              </div>
            </article>
          ))}
        </section>
        <section className={styles.section} aria-labelledby="why-choose-us">
          <div className={styles.sectionHeading}>
            <span className={styles.eyebrow}>{p("whyLabel")}</span>
            <h2 id="why-choose-us">{p("whyTitle")}</h2>
            <p>{p("whyBody")}</p>
          </div>
          <div className={styles.benefitGrid}>
            {benefits.map(([Icon, title, body]) => (
              <article
                className={`${styles.card} ${styles.benefit}`}
                key={title}
              >
                <span className={styles.icon}>
                  <Icon size={22} strokeWidth={1.8} aria-hidden />
                </span>
                <h3>{p(title)}</h3>
                <p>{p(body)}</p>
              </article>
            ))}
          </div>
        </section>
        <section className={styles.section} aria-labelledby="our-services">
          <div className={styles.sectionHeading}>
            <span className={styles.eyebrow}>{p("servicesLabel")}</span>
            <h2 id="our-services">{p("servicesTitle")}</h2>
          </div>
          <div className={styles.services}>
            <article className={`${styles.split} ${styles.service}`}>
              <div className={styles.prose}>
                <span className={styles.serviceNumber}>01 /</span>
                <h3>{p("transportService")}</h3>
                <p>{p("transportServiceBody")}</p>
                <p className={styles.note}>
                  <ShieldCheck size={19} aria-hidden />
                  {p("conditionNote")}
                </p>
                <Link className={styles.textLink} href="/booking">
                  {t("bookTransport")}
                  <ArrowRight size={16} aria-hidden />
                </Link>
              </div>
              <div className={styles.servicePhoto}>
                <Image
                  src={flatbed}
                  alt={p("flatbedAlt")}
                  fill
                  placeholder="blur"
                  sizes="(max-width: 780px) 100vw, 50vw"
                />
              </div>
            </article>
            <article
              className={`${styles.split} ${styles.service} ${styles.serviceReverse}`}
            >
              <div className={styles.servicePhoto}>
                <Image
                  src={carrier}
                  alt={p("carrierAlt")}
                  fill
                  placeholder="blur"
                  sizes="(max-width: 780px) 100vw, 50vw"
                />
              </div>
              <div className={styles.prose}>
                <span className={styles.serviceNumber}>02 /</span>
                <h3>{p("coordinationService")}</h3>
                <p>{p("coordinationServiceBody")}</p>
                <Link className={styles.textLink} href="/drivers">
                  {p("browseDrivers")}
                  <ArrowRight size={16} aria-hidden />
                </Link>
              </div>
            </article>
          </div>
        </section>
        <section
          id="how-we-work"
          className={`${styles.section} ${styles.process}`}
          aria-labelledby="process-title"
        >
          <div className={styles.sectionHeading}>
            <span className={styles.eyebrow}>{p("processLabel")}</span>
            <h2 id="process-title">{p("processTitle")}</h2>
          </div>
          <ol className={styles.steps}>
            {steps.map((Icon, index) => (
              <li key={index}>
                <div className={styles.stepTop}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <Icon size={22} strokeWidth={1.8} aria-hidden />
                </div>
                <h3>{p(`step${index + 1}Title` as CompanyPageKey)}</h3>
                <p>{p(`step${index + 1}Body` as CompanyPageKey)}</p>
              </li>
            ))}
          </ol>
        </section>
        <section
          className={`${styles.section} ${styles.valuesSection}`}
          aria-labelledby="our-values"
        >
          <div className={styles.sectionHeading}>
            <span className={styles.eyebrow}>{p("valuesLabel")}</span>
            <h2 id="our-values">{p("valuesTitle")}</h2>
          </div>
          <div className={styles.valueGrid}>
            {values.map(([Icon, title, body]) => (
              <article className={styles.value} key={title}>
                <Icon size={21} strokeWidth={1.8} aria-hidden />
                <div>
                  <h3>{p(title)}</h3>
                  <p>{p(body)}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className={styles.cta} aria-labelledby="about-cta">
          <div>
            <span className={styles.eyebrow}>GATDISPECH.GE</span>
            <h2 id="about-cta">{p("ctaTitle")}</h2>
            <p>{p("ctaBody")}</p>
          </div>
          <div className={styles.actions}>
            <Link className="primary" href="/booking">
              {t("bookTransport")}
              <ArrowRight size={17} aria-hidden />
            </Link>
            <Link className="ghost" href="/contact">
              {t("contact")}
            </Link>
          </div>
        </section>
        <CompanyPhotoCredits
          language={language}
          page="about"
          className={styles.credits}
        />
      </div>
    </Shell>
  );
}
