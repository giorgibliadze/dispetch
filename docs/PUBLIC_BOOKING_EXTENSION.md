# Public pages and structured booking

The restored design remains the baseline: the original header, sidebar, footer, palette, typography, cards, buttons and shared dropdowns are retained. Public navigation adds only About, Contact and Drivers. New pages use the original layout and component classes.

## Features and routes

- `/about`: centralized, localized company introduction, services, values, process and safety information. No invented statistics or certifications.
- `/contact`: supplied phone `555004131`, address `berbukis 10`, existing email, configurable hours/social links, and a validated PostgreSQL-backed contact form. Social homepage links are explicitly marked as placeholders until company profile URLs are configured. A map is omitted unless verified coordinates are configured.
- `/drivers` and `/drivers/:id`: approved, active, consented and management-published public profiles only, with category/availability/area/search filters. Cards use actual uploaded photos or an explicit missing-photo state; there are no fabricated reviews or statistics.
- `/booking` and the existing home request modal: category selection, preferred driver or dispatcher selection, vehicle/contact/route details, optional photos, summary and submission receipt. Back/Next retains form values and selected files within the current page. Requests are explicitly unconfirmed until management assigns a driver.
- `/driver/profile`: public-name/description, transporter details, categories, service areas, consent, availability and photo management, alongside the existing private profile.
- `/management/vehicle-categories`: OWNER-only category translations, ordering, active state and image management.
- `/management/contact-messages`: contact inbox for staff with BOOKING_READ; status changes require BOOKING_WRITE.
- Existing management booking/driver details now show category, preferred driver, request details/photos and public-profile review controls. Existing statuses, confirmed-assignment history and financial isolation remain intact.

Public APIs: `/api/public/vehicle-categories`, `/api/public/drivers`, `/api/public/drivers/:id`, `/api/public/contact`, `/api/public/booking-requests`. Existing `/api/public/bookings` remains compatible. Driver APIs add `/api/driver/public-profile`, `/api/driver/availability`, `/api/driver/photos` and photo `/:id` soft hiding. Management APIs add vehicle-category metadata/images, contact-message status, and driver-publication review/photos. `/api/media/:id` authorizes image access on each request.

## Data and review rules

Migration `202612220005_public_booking` is additive. It extends DriverProfile and Booking and adds VehicleCategory, DriverVehicleCategory, StoredImage, DriverPhoto, BookingPhoto and ContactMessage with foreign keys, indexes and constraints. It inserts the four required category definitions in Georgian, English and Russian, with representative local SVG illustrations. These are real editable catalogue configuration, not runtime demo fixtures. Existing records are neither reset nor replaced.

Existing drivers start unlisted, without category assumptions. A driver submits explicit public consent and supported categories. An authorized reviewer with DRIVER_REVIEW must approve the account/capabilities and authorize publication before the directory can expose the profile. Public projections exclude User/account contacts, personal documents, license plate, legacy JSON, bookings and all financial fields.

Public-profile, vehicle/capacity/category or photo changes invalidate publication/review. Availability changes separately and can take effect immediately. Review can approve capabilities for internal assignment without publication: DRAFT plus a review timestamp represents reviewed internal capabilities; PUBLISHED plus explicit consent/authorization represents a public listing. PENDING_REVIEW or REJECTED cannot receive new category-based assignments. Account suspension/deactivation excludes public listing regardless of publication flags.

New booking requests validate an active category and an eligible preferred driver, then store `preferredDriverId` separately while `assignedDriverId` stays null. A unique idempotency key and normalized payload/photo digest make retries return the same reference and prevent duplicate rows; reusing a key with different data is rejected. Confirmed assignment rechecks approval, reviewed category support, availability and capacity under a driver-row lock. Preference alone never grants a driver access to a booking or its photos. Confirmed assigned drivers can access their own booking photos; other drivers and guests cannot.

## Image storage configuration

`MEDIA_STORAGE_PROVIDER=postgres` is the default and stores normalized image bytes durably in PostgreSQL. It requires no external storage and survives application restarts. `MEDIA_STORAGE_PROVIDER=s3` uses a private S3-compatible bucket via the AWS SDK. Configure `S3_BUCKET`, `S3_REGION`, optionally `S3_ENDPOINT`/`S3_FORCE_PATH_STYLE`, and credentials through the SDK workload-identity chain or `S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY`. HTTPS endpoints are required in production. Credentials are server-only. S3 access is proxied through the authorized media route; object keys and credentials are never exposed in public DTOs.

Uploads accept JPEG, PNG and WebP only, up to 5 MB each and 16 million source pixels. Images are actually decoded, oriented, resized to at most 2048px, re-encoded as WebP and stripped of source metadata. SVG uploads, MIME spoofing, malformed images and oversize bodies are rejected. Booking submissions allow four vehicle photos; drivers can keep one current profile photo and six current transporter photos. Previous driver photos are soft-hidden rather than deleting records. Public publication is revoked when photos change. Private media uses `no-store`, `nosniff` and guarded same-origin URLs; Next image optimization is disabled for protected images so authentication is preserved. No temporary local image directory is used in production.

For a reverse proxy or hosting platform, ensure request-body limits accommodate the permitted multipart uploads (up to approximately 21 MB for four vehicle photos). A platform with smaller request limits needs correspondingly smaller permitted uploads or an upload-capable Node service. The S3 adapter requires a real configured private bucket; the default PostgreSQL provider is the fully tested local path.

## Company configuration and content

Company contact configuration is centralized in `src/lib/company.ts`; new localized company/page copy is in `src/lib/public-copy.ts`. `.env.example` lists phone, email, address, hours, social URLs and optional verified map coordinates. Address/hours can be provided per language. Hours remain unconfigured rather than invented. The existing email is reused until changed. Social placeholders are not represented as verified company profiles. Set both coordinates and `COMPANY_COORDINATES_VERIFIED=true` before a map is shown.

## Verification

Automated coverage includes contact persistence/permissions, public-profile consent/approval/publication, category and availability filtering, review invalidation, image validation and ownership, preferred versus confirmed drivers, idempotency, database persistence, booking assignment, browser form/step-state behavior, translations, light/dark modes and mobile/tablet/desktop layout. Tests use the isolated `dispech_multirole_e2e` database; no production business records are mutated by tests. Results are recorded after the final run.

Final verification: all 20 unit tests and all 18 platform browser/API tests passed, including 612 page/language/theme/viewport combinations. Prisma generation and validation, TypeScript checking, ESLint and the production build passed. The local preview returned HTTP 200 for About, Contact, Drivers and Booking. A read-only comparison confirmed every pre-existing business record and original field remained unchanged; one subsequently registered driver was retained.

Known operational limitations: social profile URLs, working hours and verified map coordinates still need operator configuration; S3 credentials/bucket connectivity cannot be verified without real configuration. Draft form state is kept between steps in the current page and is not written to browser persistent storage. Photo content must be reviewed before publication; the application does not perform identity verification or content-recognition services. Existing simulated external integrations remain identified as such.
