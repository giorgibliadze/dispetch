import { Shell } from "@/components/platform/shell";
import { BookingWizard } from "@/components/public/booking-wizard";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
import { heroCopy } from "@/lib/hero-copy";
import { bookingAccount } from "@/server/account/booking-account";
import flatbed from "../../../public/images/about/flatbed-transport.webp";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    categoryId?: string;
    preferredDriverId?: string;
    serviceId?: string;
  }>;
}) {
  const language = await locale(),
    t = translator(language),
    params = await searchParams,
    account = await bookingAccount();
  return (
    <Shell
      language={language}
      title={t("booking")}
      description={heroCopy(language)("bookingIntro")}
      banner={{
        size: "md",
        image: { src: flatbed, alt: "", position: "50% 47%" },
      }}
    >
      <section className="doc-card">
        <BookingWizard
          language={language}
          account={account}
          initialService={
            typeof params.serviceId === "string" ? params.serviceId : ""
          }
          initialCategory={
            typeof params.categoryId === "string" ? params.categoryId : ""
          }
          initialDriver={
            typeof params.preferredDriverId === "string"
              ? params.preferredDriverId
              : ""
          }
        />
      </section>
    </Shell>
  );
}
