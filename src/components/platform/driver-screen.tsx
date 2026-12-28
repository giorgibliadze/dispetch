import { sectionHero } from "../hero/section-hero";
import { Schedule } from "@/components/business/schedule";
import { Documents } from "@/components/business/documents";
import { OwnPublicProfile } from "@/components/public/own-public-profile";
import { RequestInformation } from "@/components/public/request-information";
import { notFound } from "next/navigation";
import { requirePage } from "@/server/platform/access";
import {
  ownBookings,
  ownBooking,
  ownBookingCounts,
} from "@/server/platform/bookings";
import { ownProfile } from "@/server/platform/drivers";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { Shell } from "./shell";
import { Settings } from "./settings";
import {
  Metrics,
  Badge,
  ApiForm,
  Panel,
  fields,
  profileFields,
  BookingTable,
  BookingInfo,
  Filters,
  Pager,
} from "./server-ui";
export async function DriverScreen(
  path: string[],
  params: Record<string, string | undefined>,
) {
  params = Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => typeof value === "string" && value !== "",
    ),
  );
  const user = await requirePage(
      ["DRIVER"],
      `/driver/login?next=${encodeURIComponent("/driver/" + path.map(encodeURIComponent).join("/"))}`,
    ),
    language = await locale(),
    t = translator(language);
  const [section, id] = path;
  if (
    !["dashboard", "bookings", "profile", "settings"].includes(section) ||
    path.length > 2 ||
    (id && section !== "bookings")
  )
    notFound();
  let content;
  if (section === "settings") content = <Settings language={language} />;
  else if (section === "profile") {
    const profile = await ownProfile();
    content = (
      <>
        <Panel title={t("profile")} headingHidden>
          <p>{user.email}</p>
          <Badge value={profile.approvalStatus} language={language} />
          <ApiForm
            endpoint="/api/driver/profile"
            method="PATCH"
            language={language}
            fields={fields(profileFields, { ...profile, ...profile.user })}
          />
        </Panel>
        <Panel title={t("documents")}>
          <Documents scope="DRIVER" targetId={profile.id} language={language} />
        </Panel>
        <Panel title={t("schedule")}>
          <Schedule language={language} />
        </Panel>
        <OwnPublicProfile language={language} />
      </>
    );
  } else if (id) {
    const booking = await ownBooking(id);
    content = (
      <Panel title={booking.reference}>
        <Badge value={booking.status} language={language} />
        <BookingInfo booking={booking} language={language} />
        <RequestInformation booking={booking} language={language} />
      </Panel>
    );
  } else {
    const rows = await ownBookings(params),
      counts = await ownBookingCounts();
    content = (
      <>
        <Metrics values={counts} language={language} />
        <Panel title={t("approval")}>
          <Badge
            value={user.driverProfile?.approvalStatus || "PENDING"}
            language={language}
          />
          <p>{t("approvalNote")}</p>
          <p>{t("contactFollowup")}</p>
        </Panel>
        <Panel title={t("bookings")} headingHidden={section === "bookings"}>
          <Filters language={language} params={params} operational={false} />
          <BookingTable items={rows.items} language={language} area="driver" />
          <Pager
            language={language}
            page={rows.page}
            pages={rows.pages}
            params={params}
          />
        </Panel>
      </>
    );
  }
  const hero = sectionHero("driver", section, id, language);
  return (
    <Shell
      language={language}
      user={user}
      area="driver"
      title={t(section)}
      description={hero.description}
      banner={{ icon: hero.icon }}
    >
      {content}
    </Shell>
  );
}
