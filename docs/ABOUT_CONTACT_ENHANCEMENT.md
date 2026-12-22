# About and Contact page enhancement

## Scope

Only the existing `/about` and `/contact` page implementations were replaced. New components, CSS modules and copy are scoped to those two pages. A before/after fingerprint check of 149 existing application/schema/style files confirmed that only `src/app/about/page.tsx` and `src/app/contact/page.tsx` changed. The homepage, header, footer, sidebar, navigation, shared controls/styles, dashboards, translations, authentication, permissions, APIs, Prisma and database behavior remain unchanged. No dependency was added to the application.

## Content and presentation

About now includes a photographic hero and booking CTA; a two-column introduction; mission and vision cards; six reasons to use the platform; alternating illustrated service sections; a connected five-step request-to-handover process; five values; and booking/contact calls to action. The copy describes only the existing vehicle request, driver selection and dispatch coordination workflow. It distinguishes a preferred driver from a confirmed assignment and a submitted request from management confirmation. It does not claim fleet ownership, certifications, insurance guarantees, partnerships, operating history or invented statistics.

Contact now includes a compact photo introduction, four contact-information cards, a two-column form/location section, direct WhatsApp/Viber links, five support topics, five native keyboard-accessible FAQ disclosures, and the existing clearly labeled social placeholders. Phone and email retain working tel/mailto links. FAQs use the existing Lucide ChevronDown dimensions, stroke and transition token; the native summary marker is removed, and the icon rotates when expanded.

All new content, alt text, metadata, validation messages and state labels are available in Georgian, English and Russian through `company-page-copy.ts`. Existing translations were not edited. Page styles reuse existing surface, text, accent, focus, radius and motion tokens. Small text and accent links use accessible page-scoped contrast; existing light/dark button colors are preserved. CSS is not loaded through or added to the global stylesheet. Reduced-motion preferences disable the optional transitions and loading spinner.

## Contact submission

The page-specific form continues to use `/api/public/contact`, the existing `contactInput` validation schema, and the unchanged PostgreSQL ContactMessage persistence implementation. It adds localized inline errors, associated labels/descriptions, first-invalid-field focus, a loading state, a synchronous duplicate-submit guard, success feedback and an error state that preserves entered values. Successful messages notify existing management view synchronization. No contact fields, server validation or database model changed.

## Location and missing company information

The existing supplied phone is `555004131`, the address is `berbukis 10`, and the existing email is retained. Working hours and verified office coordinates have not been supplied. No city, map marker or business hours were guessed. The default location panel invites the visitor to confirm directions by phone instead of embedding an incorrect map.

To enable the map, either use the existing verified COMPANY_LATITUDE / COMPANY_LONGITUDE / COMPANY_COORDINATES_VERIFIED settings, or configure `COMPANY_GOOGLE_MAPS_EMBED_URL` with the iframe src copied from **Google Maps → Share → Embed a map**, after confirming the office marker. `COMPANY_GOOGLE_MAPS_DIRECTIONS_URL` optionally supplies the exact directions/share link. Standard HTTPS Google embed URLs are accepted; arbitrary hosts, credentials, insecure URLs and non-embed paths are rejected. The custom embed takes precedence over the coordinate embed. Without an explicit directions link, directions use the corresponding verified coordinates or the supplied address. Set the exact directions link if the street address is ambiguous.

The iframe has a localized title, lazy loading, responsive reserved dimensions, existing rounded-corner tokens and an external directions link. No Maps API key, paid Maps SDK or geocoding dependency is required. Actual office-marker correctness cannot be verified until the operator supplies the location. Working hours and actual social-profile URLs remain operator configuration, as before. `.env.example` documents the two optional map URLs.

## Photography and licensing

All photographs are downloaded locally, resized and re-encoded as WebP with Sharp; source EXIF metadata is not retained. Next.js Image provides responsive variants and blur placeholders. Containers reserve their dimensions, the first page image is preloaded, and below-the-fold images use default lazy loading. The four source assets total approximately 575 KB before Next.js responsive optimization. Pages visibly identify the photography as illustrative and explicitly avoid presenting the people, vehicles or premises as company assets.

| Local file | Photographer and source | License | Local dimensions / size |
| --- | --- | --- | --- |
| `public/images/about/vehicle-carrier.webp` | [Cooper White — car carrier](https://unsplash.com/photos/car-carrier-truck-transporting-vehicles-on-a-road-q36Yp9RpHa0) | [Unsplash License](https://unsplash.com/license) | 1920 × 2625 / 212 KB |
| `public/images/about/transport-operations.webp` | [Zoshua Colah — flatbed truck](https://unsplash.com/photos/a-tow-truck-is-ready-for-duty-qlx6GLKvgHw) | [Unsplash License](https://unsplash.com/license) | 1400 × 934 / 147 KB |
| `public/images/about/flatbed-transport.webp` | [Sami Aksu — car on a flatbed](https://www.pexels.com/photo/truck-towing-vintage-car-through-streets-8931963/) | [Pexels License](https://www.pexels.com/license/) | 1400 × 2100 / 180 KB |
| `public/images/contact/customer-support.webp` | [MART PRODUCTION — customer support](https://www.pexels.com/photo/a-woman-working-in-customer-support-7709145/) | [Pexels License](https://www.pexels.com/license/) | 1200 × 800 / 36 KB |

Sources and free-use licenses were checked on 22 December 2026. Photographer/source links also appear on the pages. Images are used as illustrative website content; no endorsement by the depicted brands or people is claimed. Production pages do not hotlink these image hosts.

## Page-specific SEO

Both pages have localized titles, descriptions, canonical links, Open Graph and Twitter metadata. Organization plus AboutPage/ContactPage JSON-LD contains only the configured brand, phone, email, address and actual configured social links. Placeholder social URLs, unknown hours, unverified coordinates and unverified achievements are excluded. JSON-LD escapes HTML delimiters. The existing global metadata configuration and shared page shell are unchanged. APP_URL should contain the public origin in production, as already required by the application.

## Modified/added files

- Existing pages: `src/app/about/page.tsx`, `src/app/contact/page.tsx`.
- New page-only components: `src/components/public/contact-form.tsx`, `company-page-info.tsx`, `company-photo-credits.tsx`, `company-pages.module.css`.
- New localized copy/map parser: `src/lib/company-page-copy.ts`, `src/lib/company-office-map.ts`.
- Four local WebP files listed above.
- Tests: `tests/company-pages.test.ts`, `tests/platform/company-pages.spec.ts`.
- Configuration/documentation: `.env.example`, this document.

## Verification

Coverage includes both pages in three languages, two themes and six viewport widths (1920, 1440, 1280, 1024, 768, 390): 72 page/language/theme/width combinations. Browser checks verify overflow, image loading/alt text, headings, metadata, structured data, keyboard FAQ behavior and working booking/registration links. Contact cases validate all three languages, retained values after a failed request, duplicate-submit protection and direct PostgreSQL inspection after a successful submission. Database writes are restricted to the isolated `dispech_multirole_e2e` database.

Page-scoped automated WCAG A/AA checks passed in both light and dark themes. Map parser tests cover missing configuration, valid embeds/directions, verified-coordinate fallback and invalid/untrusted URLs. All 24 unit tests and all 12 affected browser/integration/regression tests passed. The latter include the 72 requested page combinations, real contact persistence in all three languages, existing public booking/management behavior and the original Git design comparisons. TypeScript, ESLint, the production build and `git diff --check` passed. The source fingerprint check again confirmed that only the two permitted existing application pages changed.

Lighthouse 13.9.1 audited the final production server with its default simulated mobile settings. It was installed only in a temporary directory, not as an application dependency. Local HTML/JSON reports are in `test-results/lighthouse/`.

| Page | Performance | Accessibility | SEO | Best Practices | LCP | CLS | Total blocking time |
| --- | --- | --- | --- | --- | --- | --- | --- |
| About | 94 | 100 | 100 | 96 | 2.6 s | 0 | 40 ms |
| Contact | 98 | 100 | 100 | 96 | 2.0 s | 0 | 120 ms |

Both Best Practices scores reflect the existing shared `/favicon.ico` returning 404. No new page image failed to load. The shared favicon/global metadata were left unchanged to honor the requested scope. Scores are local lab measurements, not production field measurements; actual office-map performance must be checked when a verified embed is configured.
