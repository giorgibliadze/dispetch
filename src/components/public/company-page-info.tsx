import type { Metadata } from "next";
import type { Locale } from "@/lib/platform-i18n";
import { company } from "@/lib/company";
import { companyPageCopy } from "@/lib/company-page-copy";

import { resolveOfficeMap } from "@/lib/company-office-map";

export function officeMap(info: ReturnType<typeof company>) {
  return resolveOfficeMap(info, {
    embedUrl: process.env.COMPANY_GOOGLE_MAPS_EMBED_URL,
    directionsUrl: process.env.COMPANY_GOOGLE_MAPS_DIRECTIONS_URL,
  });
}
export async function pageMetadata(
  page: "about" | "contact",
  language: Locale,
): Promise<Metadata> {
  const p = companyPageCopy(language),
    origin = new URL(process.env.APP_URL || "https://gatdispech.ge"),
    url = new URL(`/${page}`, origin),
    title = p(page === "about" ? "aboutTitle" : "contactTitle"),
    description = p(
      page === "about" ? "aboutDescription" : "contactDescription",
    ),
    image =
      page === "about"
        ? "/images/about/vehicle-carrier.webp"
        : "/images/contact/customer-support.webp";
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      siteName: "GATDISPECH.GE",
      locale: { ka: "ka_GE", en: "en_US", ru: "ru_RU" }[language],
      images: [
        {
          url: new URL(image, origin),
          alt: p(page === "about" ? "carrierAlt" : "supportAlt"),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [new URL(image, origin).toString()],
    },
  };
}
export function CompanyStructuredData({
  language,
  page,
}: {
  language: Locale;
  page: "about" | "contact";
}) {
  const info = company(language),
    p = companyPageCopy(language),
    origin = new URL(process.env.APP_URL || "https://gatdispech.ge").origin,
    id = `${origin}/#organization`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": id,
        name: info.name,
        url: origin,
        telephone: info.phone,
        email: info.email,
        ...(info.address
          ? {
              address: {
                "@type": "PostalAddress",
                streetAddress: info.address,
              },
            }
          : {}),
        ...(info.socials.some((item) => item.url)
          ? {
              sameAs: info.socials
                .filter((item) => item.url)
                .map((item) => item.url),
            }
          : {}),
      },
      {
        "@type": page === "contact" ? "ContactPage" : "AboutPage",
        "@id": `${origin}/${page}#page`,
        url: `${origin}/${page}`,
        name: p(page === "about" ? "aboutTitle" : "contactTitle"),
        description: p(
          page === "about" ? "aboutDescription" : "contactDescription",
        ),
        inLanguage: language,
        about: { "@id": id },
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
      }}
    />
  );
}
