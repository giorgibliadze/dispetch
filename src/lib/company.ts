import "server-only";
import type { Locale } from "./platform-i18n";
const setting = (name: string, fallback = "") =>
  process.env[name]?.trim() || fallback;
const optionalUrl = (name: string) => {
  const value = setting(name);
  if (!value) return "";
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.toString() : "";
  } catch {
    return "";
  }
};
export function company(language: Locale) {
  const phone = setting("COMPANY_PHONE", "555004131"),
    email = setting("COMPANY_EMAIL", "chalabashvili1992@gmail.com");
  const latitude = Number(setting("COMPANY_LATITUDE", "NaN")),
    longitude = Number(setting("COMPANY_LONGITUDE", "NaN"));
  const map =
    setting("COMPANY_COORDINATES_VERIFIED") === "true" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
      ? `https://maps.google.com/maps?q=${latitude},${longitude}&z=15&output=embed`
      : null;
  return {
    name: "GATDISPECH.GE",
    phone,
    phoneHref: `tel:${phone.replace(/[^+0-9]/g, "")}`,
    email,
    emailHref: `mailto:${email}`,
    address: setting(
      `COMPANY_ADDRESS_${language.toUpperCase()}`,
      setting("COMPANY_ADDRESS", "berbukis 10"),
    ),
    hours: setting(
      `COMPANY_HOURS_${language.toUpperCase()}`,
      setting("COMPANY_WORKING_HOURS"),
    ),
    map,
    whatsapp:
      optionalUrl("COMPANY_WHATSAPP_URL") || "https://wa.me/995555004131",
    viber:
      optionalUrl("COMPANY_VIBER_URL") || "viber://chat?number=%2B995555004131",
    socials: [
      {
        name: "Facebook",
        url: optionalUrl("COMPANY_FACEBOOK_URL"),
        placeholder: "https://www.facebook.com/",
      },
      {
        name: "Instagram",
        url: optionalUrl("COMPANY_INSTAGRAM_URL"),
        placeholder: "https://www.instagram.com/",
      },
      {
        name: "LinkedIn",
        url: optionalUrl("COMPANY_LINKEDIN_URL"),
        placeholder: "https://www.linkedin.com/",
      },
    ],
  };
}
