import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  CircleCheckBig,
  LogIn,
  MapPin,
  Package,
  Truck,
  UserPlus,
} from "lucide-react";
import { DriverCard } from "@/components/public/driver-card";
import { LiveRefresh } from "./live-refresh";
import { servedMapCities } from "@/components/hero/georgia-map-data";
import { homeLive } from "@/server/public-platform/home-live";
import { homeLiveCopy } from "@/lib/home-live-copy";
import { translator, type Locale } from "@/lib/platform-i18n";

type Named = { nameKa: string; nameEn: string; nameRu: string } | null;
const named = (row: Named, language: Locale) =>
  row
    ? language === "ka"
      ? row.nameKa
      : language === "ru"
        ? row.nameRu
        : row.nameEn
    : "";

/** Real-time platform figures, the viewer's own summary and drivers available now. */
export async function HomeLive({
  language,
  booking,
}: {
  language: Locale;
  /** The request button that also owns the #booking dialog. */
  booking: ReactNode;
}) {
  const c = homeLiveCopy(language),
    t = translator(language),
    { availableCount, completed, drivers, mine } = await homeLive(),
    date = new Intl.DateTimeFormat(
      language === "ka" ? "ka-GE" : language === "ru" ? "ru-RU" : "en-GB",
      { day: "numeric", month: "long", timeZone: "UTC" },
    ),
    stats = [
      { icon: Truck, value: availableCount, label: c("statAvailable") },
      { icon: MapPin, value: servedMapCities.length, label: c("statCities") },
      ...(completed > 0
        ? [
            {
              icon: CircleCheckBig,
              value: completed,
              label: c("statCompleted"),
            },
          ]
        : []),
    ];
  return (
    <section className="home-live" aria-labelledby="home-live-title">
      <LiveRefresh />
      <header className="home-live-head">
        <div>
          <span className="home-eyebrow">
            <i className="home-live-dot" aria-hidden="true" />
            {c("label")}
          </span>
          <h2 id="home-live-title">{c("title")}</h2>
          <p>{c("body")}</p>
        </div>
        <div className="home-live-action">{booking}</div>
      </header>

      <div className="home-live-top">
        <ul className="home-live-stats">
          {stats.map(({ icon: Icon, value, label }) => (
            <li key={label}>
              <span className="home-live-icon" aria-hidden="true">
                <Icon size={20} />
              </span>
              <strong>{value.toLocaleString("en-US")}</strong>
              <small>{label}</small>
            </li>
          ))}
        </ul>

        {mine && (
          <article className="home-live-personal" aria-live="off">
            {mine.kind === "guest" && (
              <>
                <h3>{c("guestTitle")}</h3>
                <p>{c("guestBody")}</p>
                <div className="home-live-buttons">
                  <a className="primary" href="/login" data-auth-open="login">
                    <LogIn size={16} aria-hidden="true" /> {c("signIn")}
                  </a>
                  <a
                    className="ghost"
                    href="/login?mode=register"
                    data-auth-open="register"
                  >
                    <UserPlus size={16} aria-hidden="true" /> {c("register")}
                  </a>
                </div>
              </>
            )}

            {mine.kind === "customer" && (
              <>
                <div className="home-live-personal-head">
                  <h3>{c("customerTitle")}</h3>
                  <span className="home-live-count">
                    {c("activeOrders")}: <b>{mine.active}</b>
                  </span>
                </div>
                {mine.latest ? (
                  <div className="home-live-order">
                    <div className="home-live-order-top">
                      <span>
                        <Package size={16} aria-hidden="true" />№{" "}
                        {mine.latest.reference}
                      </span>
                      <span
                        className={`home-live-status is-${mine.latest.status.toLowerCase()}`}
                      >
                        {t(mine.latest.status)}
                      </span>
                    </div>
                    {mine.latest.service && (
                      <strong>{named(mine.latest.service, language)}</strong>
                    )}
                    <p className="home-live-route">
                      {mine.latest.pickup}{" "}
                      <ArrowRight size={14} aria-hidden="true" />{" "}
                      {mine.latest.destination}
                    </p>
                    <small>
                      <CalendarDays size={14} aria-hidden="true" />{" "}
                      {date.format(mine.latest.transportationDate)}
                    </small>
                  </div>
                ) : (
                  <p>{c("customerNone")}</p>
                )}
                <Link className="home-link" href="/account/orders">
                  {c("allOrders")} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </>
            )}

            {mine.kind === "driver" && (
              <>
                <div className="home-live-personal-head">
                  <h3>{c("driverTitle")}</h3>
                  {mine.availability && (
                    <span
                      className={`home-live-status is-${mine.availability.toLowerCase()}`}
                    >
                      {c("driverStatus")}: {t(mine.availability)}
                    </span>
                  )}
                </div>
                <p className="home-live-count">
                  {c("activeJobs")}: <b>{mine.active}</b>
                </p>
                {mine.next ? (
                  <div className="home-live-order">
                    <div className="home-live-order-top">
                      <span>{c("nextJob")}</span>
                      <span>№ {mine.next.reference}</span>
                    </div>
                    {mine.next.service && (
                      <strong>{named(mine.next.service, language)}</strong>
                    )}
                    <p className="home-live-route">
                      {mine.next.pickup}{" "}
                      <ArrowRight size={14} aria-hidden="true" />{" "}
                      {mine.next.destination}
                    </p>
                    <small>
                      <CalendarDays size={14} aria-hidden="true" />{" "}
                      {date.format(mine.next.transportationDate)}
                    </small>
                  </div>
                ) : (
                  <p>{c("noJobs")}</p>
                )}
                <Link className="home-link" href="/driver/dashboard">
                  {c("openDashboard")}{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </>
            )}
          </article>
        )}
      </div>

      <div className="home-live-drivers">
        <div className="home-live-subhead">
          <h3>{c("driversTitle")}</h3>
          <Link className="home-link" href="/drivers?availability=AVAILABLE">
            {c("allDrivers")} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {drivers.length ? (
          <div className="driver-grid">
            {drivers.map((driver) => (
              <DriverCard driver={driver} language={language} key={driver.id} />
            ))}
          </div>
        ) : (
          <p className="home-live-empty">{c("noDrivers")}</p>
        )}
      </div>
    </section>
  );
}
