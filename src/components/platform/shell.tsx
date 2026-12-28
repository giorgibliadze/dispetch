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
import { HeroBanner, type HeroBannerProps } from "../hero/hero-banner";
import { heroCopy } from "@/lib/hero-copy";
import towBanner from "../../../public/images/hero/tow-banner.webp";
import kazbegiRoad from "../../../public/images/hero/kazbegi-road.webp";
import transfer from "../../../public/images/hero/professional-transfer.webp";
import flatbedTransport from "../../../public/images/about/flatbed-transport.webp";

/** Default banner photographs; a page can pass its own through `banner`. */
const compactVisual = {
  management: towBanner,
  driver: flatbedTransport,
  account: transfer,
  public: towBanner,
} as const;
export function Shell({
  children,
  language,
  user,
  area = "public",
  title,
  action,
  description,
  hero,
  banner,
}: {
  children: ReactNode;
  language: Locale;
  user?: Actor;
  area?: "public" | "driver" | "management" | "account";
  title: string;
  action?: ReactNode;
  description?: string;
  /** Replaces the page banner entirely (the homepage slider). */
  hero?: ReactNode;
  /** Overrides for the default page banner: imagery, breadcrumbs, a richer heading. */
  banner?: Partial<HeroBannerProps>;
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
          ["myAccount", "/account/orders", "◉"],
        ]
      : area === "account"
        ? [
            ["myOrders", "/account/orders", "▤"],
            ["bookService", "/#booking", "＋"],
            ["accountSettings", "/account/settings", "⚙"],
            ["home", "/", "▦"],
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
              ...(user && hasPermission(user, "CUSTOMER_ACCOUNT_READ")
                ? [
                    [
                      "registeredCustomers",
                      "/management/registered-customers",
                      "◉",
                    ],
                  ]
                : []),
              ...(user?.role === "OWNER"
                ? [
                    ["customers", "/management/customers", "▧"],
                    ["fixedPrices", "/management/prices", "₾"],
                    ["services", "/management/services", "▦"],
                    ["finance", "/management/finance", "₾"],
                    ["analytics", "/management/analytics", "▥"],
                    ["employees", "/management/users", "▧"],
                    [
                      "vehicleCategories",
                      "/management/vehicle-categories",
                      "▦",
                    ],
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
        : user.role === "CUSTOMER"
          ? t("customerAccount")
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
      {hero ?? (
        <HeroBanner
          {...(area === "public" && banner?.variant !== "compact"
            ? {
                variant: "feature" as const,
                size: "sm" as const,
                breadcrumbs: [
                  { label: t("home"), href: "/" },
                  { label: title },
                ],
                breadcrumbLabel: heroCopy(language)("breadcrumb"),
                image: { src: kazbegiRoad, alt: "", position: "50% 62%" },
              }
            : {
                variant: "compact" as const,
                visual: compactVisual[area],
              })}
          title={title}
          description={description}
          actions={action}
          {...banner}
        />
      )}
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
