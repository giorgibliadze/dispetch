import { Shell } from "@/components/platform/shell";
import { BookingWizard } from "@/components/public/booking-wizard";
import { locale } from "@/server/platform/locale";
import { translator } from "@/lib/platform-i18n";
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
    params = await searchParams;
  return (
    <Shell language={language} title={t("booking")}>
      <section className="doc-card">
        <BookingWizard
          language={language}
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
