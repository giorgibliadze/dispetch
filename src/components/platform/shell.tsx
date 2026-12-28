import { company } from "@/lib/company";
import type { ReactNode } from "react";
import type { Actor } from "@/server/platform/access";
import { currentUser, hasPermission } from "@/server/platform/access";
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
import { Home, Info, LogIn, Phone, Truck, UserRound } from "lucide-react";
import { authCopy } from "@/lib/auth-copy";
import { AccountMenu, type MenuAccount } from "../auth/account-menu";
import { AuthDialog } from "../auth/auth-dialog";
import { LogoutButton } from "../auth/logout-button";
import "../auth/auth.css";

/** Default banner photographs; a page can pass its own through `banner`. */
const compactVisual = {
  management: towBanner,
  driver: flatbedTransport,
  account: transfer,
  public: towBanner,
} as const;
/** First letters of the name. Georgian stays in its everyday script (no Mtavruli capitals). */
function initials(...names: string[]) {
  return names
    .map((name) => {
      const letter = [...name.trim()][0] ?? "";
      return /[\u10A0-\u10FF\u1C90-\u1CBF]/.test(letter)
        ? letter
        : letter.toUpperCase();
    })
    .join("");
}
export async function Shell({
  children,
  language,
  user,
  area = "public",
  title,
  action,
  description,
  hero,
  banner,
  accountControls = true,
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
  /** Customer/driver sign-in controls; off on the management sign-in pages. */
  accountControls?: boolean;
}) {
  const t = translator(language),
    r = referenceCopy(language),
    a = authCopy(language),
    info = company(language);
  // Management keeps its own sign-in, menu and header; every other area shares the
  // customer/driver sign-in controls, driven by the same server session.
  const management = area === "management" || !accountControls,
    viewer = management ? user : (user ?? (await currentUser())),
    account: MenuAccount | null = viewer
      ? {
          name: `${viewer.firstName} ${viewer.lastName}`.trim(),
          initials: initials(viewer.firstName, viewer.lastName),
          role:
            viewer.role === "CUSTOMER"
              ? "CUSTOMER"
              : viewer.role === "DRIVER"
                ? "DRIVER"
                : "STAFF",
        }
      : null,
    cabinet =
      account?.role === "CUSTOMER"
        ? "/account/orders"
        : account?.role === "DRIVER"
          ? "/driver/dashboard"
          : account
            ? "/management/dashboard"
            : null;
  const publicNav = [
    { label: a("navHome"), href: "/", Icon: Home },
    { label: a("navAbout"), href: "/about", Icon: Info },
    { label: a("navDrivers"), href: "/drivers", Icon: Truck },
    { label: a("navCabinet"), href: cabinet, Icon: UserRound },
    { label: a("navContacts"), href: "/contact", Icon: Phone },
  ];
  const nav =
    area === "public"
      ? []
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
            {area === "public"
              ? publicNav.map(({ label, href, Icon }) => {
                  const content = (
                    <>
                      <span className="ico" aria-hidden="true">
                        <Icon size={18} strokeWidth={1.9} />
                      </span>
                      {label}
                    </>
                  );
                  // Guests: "My account" opens the sign-in choice (or /login without JS).
                  return href ? (
                    <NavLink href={href} key={label}>
                      {content}
                    </NavLink>
                  ) : (
                    <a
                      className="side-btn"
                      href="/login"
                      data-auth-open="login"
                      key={label}
                    >
                      {content}
                    </a>
                  );
                })
              : nav.map(([label, url, icon]) => (
                  <NavLink href={url} key={url}>
                    <span className="ico" aria-hidden="true">
                      {icon}
                    </span>
                    {t(label)}
                  </NavLink>
                ))}
          </nav>
          {management ? (
            user && (
              <ApiForm
                endpoint="/api/auth/logout"
                language={language}
                label="logout"
              />
            )
          ) : viewer ? (
            <LogoutButton label={a("logout")} busyLabel={a("loggingOut")} />
          ) : (
            <a className="sidebar-auth" href="/login" data-auth-open="login">
              <LogIn size={18} aria-hidden="true" />
              <span>{a("login")}</span>
            </a>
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
          {management ? (
            <div
              className="avatar"
              title={user ? `${user.firstName} ${user.lastName}` : undefined}
            >
              {user
                ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
                : "GD"}
            </div>
          ) : (
            <AccountMenu language={language} account={account} />
          )}
          {!management && !viewer && <AuthDialog language={language} />}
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
