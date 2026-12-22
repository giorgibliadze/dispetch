import { company } from "@/lib/company";
import type { ReactNode } from "react";
import type { Actor } from "@/server/platform/access";
import { hasPermission } from "@/server/platform/access";
import { translator, type Locale } from "@/lib/platform-i18n";
import { referenceCopy } from "@/lib/reference-copy";
import { NavLink } from "./nav-link";
import { Preferences } from "./preferences";
import { ApiForm } from "./api-form";
import { WorkspaceFrame } from "./workspace-frame";
export function Shell({
  children,
  language,
  user,
  area = "public",
  title,
  action,
  description,
}: {
  children: ReactNode;
  language: Locale;
  user?: Actor;
  area?: "public" | "driver" | "management";
  title: string;
  action?: ReactNode;
  description?: string;
}) {
  const t = translator(language),
    r = referenceCopy(language),
    info = company(language);
  const nav =
    area === "public"
      ? [
          ["home", "/", "▦"],
          ["booking", "/#booking", "▤"],
          ["driverLogin", "/driver/login", "▰"],
          ["register", "/driver/register", "▧"],
          ["about", "/about", "ⓘ"],
          ["contact", "/contact", "✉"],
          ["drivers", "/drivers", "▰"],
        ]
      : area === "driver"
        ? [
            ["dashboard", "/driver/dashboard", "▦"],
            ["bookings", "/driver/bookings", "▤"],
            ["profile", "/driver/profile", "▰"],
            ["settings", "/driver/settings", "⚙"],
          ]
        : [
            ["dashboard", "/management/dashboard", "▦"],
            ...(user && hasPermission(user, "BOOKING_READ")
              ? [
                  ["bookings", "/management/bookings", "▤"],
                  ["contactMessages", "/management/contact-messages", "✉"],
                ]
              : []),
            ...(user && hasPermission(user, "DRIVER_READ")
              ? [["drivers", "/management/drivers", "▰"]]
              : []),
            ...(user?.role === "OWNER"
              ? [
                  ["customers", "/management/customers", "▧"],
                  ["fixedPrices", "/management/prices", "₾"],
                  ["services", "/management/services", "▦"],
                  ["finance", "/management/finance", "₾"],
                  ["analytics", "/management/analytics", "▥"],
                  ["employees", "/management/users", "▧"],
                  ["vehicleCategories", "/management/vehicle-categories", "▦"],
                  ["legacy", "/management/workspace", "◈"],
                ]
              : []),
            ["settings", "/management/settings", "⚙"],
          ];
  const role = user
    ? user.role === "OWNER"
      ? t("management")
      : user.role === "DISPATCHER"
        ? t("management")
        : t("profile")
    : r("დამკვეთი");
  return (
    <WorkspaceFrame
      menuLabel={r("მენიუ")}
      sidebar={
        <>
          <div className="brand">
            <div className="brandmark" aria-hidden="true">
              G<span>D</span>
            </div>
            <div>
              GATDISPECH<span className="lime">.GE</span>
              <small>{r("ავტოგადაზიდვები")}</small>
            </div>
          </div>
          <div className="workspace-context">
            <span>{r("სამუშაო სივრცე")}</span>
            <strong>{role}</strong>
          </div>
          <nav id="nav" aria-label={r("მენიუ")}>
            {nav.map(([label, url, icon]) => (
              <NavLink href={url} key={url}>
                <span className="ico" aria-hidden="true">
                  {icon}
                </span>
                {area === "public" && label === "home"
                  ? r("გადაზიდვები")
                  : t(label)}
              </NavLink>
            ))}
          </nav>
          {user && (
            <ApiForm
              endpoint="/api/auth/logout"
              language={language}
              label="logout"
            />
          )}
        </>
      }
      header={
        <span className="breadcrumb">
          {r("სამუშაო სივრცე")}
          <span> / </span>
          <b>{area === "public" ? role : title}</b>
        </span>
      }
      actions={
        <>
          <div id="header-preferences">
            <span className="preferences-skeleton" aria-hidden="true">
              <span />
              <span />
            </span>
          </div>
          <Preferences language={language} />
          <span
            className="ghost notice-shortcut"
            role="img"
            aria-label={r("შეტყობინებები")}
          >
            🔔 <span>0</span>
          </span>
          <div
            className="avatar"
            title={user ? `${user.firstName} ${user.lastName}` : undefined}
          >
            {user
              ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
              : "GD"}
          </div>
        </>
      }
    >
      <section className="intro">
        <div>
          <div className="eyebrow">
            <span className="online" />
            {r("ფოთი — თბილისი")}
          </div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {action}
      </section>
      {children}
      <section className="support" id="support">
        <div>
          <h2>{r("მომხმარებელთა მხარდაჭერა")}</h2>
          <p>{r("დაგვიკავშირდით ტელეფონით ან ელფოსტით.")}</p>
        </div>
        <div className="support-links">
          <a href={info.phoneHref}>☎ {info.phone}</a>
          <a href={info.emailHref}>✉ {info.email}</a>
          <a className="wa" href={info.whatsapp} target="_blank" rel="noopener">
            WhatsApp
          </a>
          <a className="viber" href={info.viber}>
            Viber
          </a>
        </div>
      </section>
      <footer>
        GATDISPECH.GE<span>{r("ავტომობილების გადაზიდვის პლატფორმა")}</span>
      </footer>
    </WorkspaceFrame>
  );
}
