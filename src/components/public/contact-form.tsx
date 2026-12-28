import { translator, type Locale } from "@/lib/platform-i18n";
import { companyPageCopy } from "@/lib/company-page-copy";
import { ContactFormClient } from "./contact-form-client";
import {
  contactNames,
  contactTextKeys,
  type ContactText,
} from "./contact-form-text";

const labelKeys = new Set<string>([...contactNames, "contactSuccess", "error"]);

/** Server wrapper: translates on the server and hands the client form plain strings. */
export function ContactForm({ language }: { language: Locale }) {
  const t = translator(language),
    p = companyPageCopy(language);
  const text = Object.fromEntries(
    contactTextKeys.map((key) => [
      key,
      labelKeys.has(key)
        ? t(key as Parameters<typeof t>[0])
        : p(key as Parameters<typeof p>[0]),
    ]),
  ) as ContactText;
  return <ContactFormClient text={text} />;
}
