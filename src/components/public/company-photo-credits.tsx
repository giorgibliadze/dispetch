import { companyPageCopy } from "@/lib/company-page-copy";
import type { Locale } from "@/lib/platform-i18n";
export function CompanyPhotoCredits({
  language,
  page,
  className,
}: {
  language: Locale;
  page: "about" | "contact";
  className: string;
}) {
  const p = companyPageCopy(language);
  const photos =
    page === "about"
      ? [
          [
            "Cooper White / Unsplash",
            "https://unsplash.com/photos/car-carrier-truck-transporting-vehicles-on-a-road-q36Yp9RpHa0",
          ],
          [
            "Zoshua Colah / Unsplash",
            "https://unsplash.com/photos/a-tow-truck-is-ready-for-duty-qlx6GLKvgHw",
          ],
          [
            "Sami Aksu / Pexels",
            "https://www.pexels.com/photo/truck-towing-vintage-car-through-streets-8931963/",
          ],
        ]
      : [
          [
            "MART PRODUCTION / Pexels",
            "https://www.pexels.com/photo/a-woman-working-in-customer-support-7709145/",
          ],
        ];
  return (
    <aside className={className} aria-label={p("photoCredits")}>
      <p>{p("stockNote")}</p>
      <p>
        {p("photoCredits")}:{" "}
        {photos.map(([name, url], index) => (
          <span key={url}>
            {index ? " · " : ""}
            <a href={url} target="_blank" rel="noopener noreferrer">
              {name}
            </a>
          </span>
        ))}
      </p>
    </aside>
  );
}
