# Logistics business expansion

The extension keeps the existing frame, global styles, language flags and themes. New controls reuse the existing cards, forms, tables, dropdowns and confirmation dialogs. Additional services appear on the public homepage only after OWNER activation.

## Company configuration still required

The supplied company name is **georgiandispetch**. No registration number, tax details or document retention period were supplied. No commercial prices or equipment capabilities were invented.

Use `/management/login` and the existing management bootstrap commands to access management. Public navigation does not expose management login. In the OWNER account configure:

1. **Settings:** verified billing address/details, explicit invoice confirmation, and an approved document collection purpose/retention period.
2. **Fixed service prices:** actual GEL prices. Optional exact-route rules use `pickup → destination`, normalized for case and whitespace; no geocoding or inferred service areas are used. Specific rules override general rules; equally specific conflicting rules require correction.
3. **Services:** actual durations, slot intervals, active services and transporter types. Service images can be selected from included local assets. Additional services start inactive.
4. **Drivers:** reviewed equipment/service capabilities, public profile approval and actual working schedules. No equipment support or working hours are enabled automatically.

Sensitive document collection is rejected until retention is configured. Invoice issuance is rejected until OWNER confirms billing details. Unpriced requests require dispatcher assistance and cannot be completed, including requests submitted through the retained legacy intake APIs.

## Implemented functionality and access

| Function                                      | OWNER | DISPATCHER                                       | DRIVER / public                                |
| --------------------------------------------- | ----- | ------------------------------------------------ | ---------------------------------------------- |
| Operational bookings, assignment and status   | Yes   | Granted operational permissions                  | Driver sees assigned bookings only             |
| Driver account creation/edit/archive          | Yes   | No                                               | Driver edits own allowed profile fields        |
| Driver document review and approval           | Yes   | Granted review permission                        | Own documents only                             |
| Dispatcher accounts, identity and credentials | Yes   | No                                               | No public management registration              |
| Customer records and CSV/XLSX exports         | Yes   | Operational contact information through bookings | Guest booking submission                       |
| Prices, services, equipment configuration     | Yes   | Read customer-facing booking price only          | Configured active service booking              |
| Internal finances, commission and charts      | Yes   | No                                               | No                                             |
| Completed customer invoice download           | Yes   | Granted booking-read permission                  | No                                             |
| Company/privacy settings                      | Yes   | No                                               | Own password/session settings remain available |

`DRIVER_WRITE` is denied centrally for dispatchers even on stale accounts and removed by migration. Default dispatchers have six operational permissions. Owner-created dispatcher onboarding validates an 11-digit personal number and identity photograph in one transaction; identity numbers remain strings, encrypted with a blind lookup and masked last four digits. Credential changes revoke sessions and outstanding recovery tokens. Driver and booking archival preserve history, require confirmation and are audited.

## Document storage and retention

Private identity/license/insurance/transporter photographs are **encrypted PostgreSQL bytea**, separate from public `StoredImage` photos. Private S3 document storage is not implemented; existing S3 settings continue to apply to profile/vehicle photographs. No sensitive files are written under `public/` or delivered through permanent public URLs.

Run the explicit developer command:

```sh
pnpm privacy:key
```

It adds a random `DATA_PROTECTION_KEY` to local `.env` without printing the value or replacing an existing key. Deploy the same 64-hex-character key through the secret manager on every instance. Back it up separately from PostgreSQL; losing or casually rotating it makes existing encrypted records unreadable. Never commit `.env`. Use deployment-managed TLS, restricted database access and encrypted backups.

Images are limited to JPEG/PNG/WebP and 5 MB. Actual signatures, decoded dimensions, pixel count and single-frame content are validated; images are re-encoded and metadata stripped. There is no antivirus service integrated; re-encoding is not presented as malware scanning.

Authenticated `/api/private-documents/:id` checks ownership/role, returns no-store images and logs access. Driver documents are accessible to the driver and authorized management reviewers. Dispatcher identity documents are OWNER only. Customer identity documents require authorized operational access. Public driver projections never contain identity documents, private object keys or personal numbers. Replaced/expired documents cannot be delivered.

Every upload stores its expiry under the policy approved at upload time. Policy changes do not silently rewrite previous expiries. Configure explicit maintenance, with matching backup retention:

```sh
pnpm privacy:purge                 # report only
pnpm privacy:purge -- --apply      # purge expired encrypted bytes; retain metadata/history
```

No seed, data reset or automatic replacement is added to application startup. Any retrospective retention-policy change requires an approved data migration rather than an unexplained rewrite of existing records.

## Scheduling and booking policy

Schedules and unavailable periods persist in PostgreSQL. Drivers manage their own schedules; OWNER can manage all schedules and reviewed capabilities. Schedule changes/unavailable periods cannot invalidate confirmed future bookings.

Public calendars expose only day states and available clock times: green available, red occupied, gray rest/unavailable, yellow partial. All local scheduling uses Asia/Tbilisi; requested start/end are stored as UTC timestamps. Service duration is configurable and captured on the booking; management can confirm an individual booking's actual duration through the time editor. Service defaults are estimates for preferred-time requests, not a promise that all trips take the same duration.

Pending requests retain a preferred driver/time without reserving the calendar. Assignment locks the driver, rechecks capability/schedule/time conflicts and uses a PostgreSQL exclusion constraint to prevent overlapping active confirmed ranges. Legacy confirmed bookings without ranges conservatively block their transportation day until staff supplies a time range. Cancellation/archive releases occupancy; historical financial records remain.

The seven-stage public/management wizard validates service-specific fields, consistent starting/driving conditions, optional vehicle photographs and conditional container fields. Fuel/SOS have their own request fields; fuel delivery does not require vehicle details by default. SOS provides dispatcher contact without a 24/7 claim unless the OWNER explicitly confirms that setting.

Customer, vehicle, protected document reference, booking, service, time and price snapshot are committed transactionally. Idempotency protects retries and concurrent submissions. Customer matching uses encrypted identity plus a keyed lookup. Guest submissions never overwrite an existing verified customer's information; each booking keeps its submitted contact snapshot.

## Prices, money and invoices

Only configured prices apply. Client prices are checked against server rules; existing booking snapshots never change automatically when a rule changes. Missing prices are visible as pending/assistance required. The OWNER can explicitly fill a missing snapshot from configured rules.

Completion creates an immutable Decimal snapshot with 15% company commission and 85% driver payout, rounded to two decimals. Example verified in the isolated database: `100.05 GEL = 15.01 commission + 85.04 driver payout`. Unique ledger keys prevent duplicate posting. Free services create zero snapshots without violating the existing positive-payment constraint. Reassignment/repricing after financial snapshot creation is blocked.

The finance overview separates completed gross/commission/payout from paid balances, outstanding amounts and recorded expenses. Cancelled bookings are excluded from earned totals; their historical ledger rows are retained. Existing manual finance records remain available. Refunds and partial settlement workflows beyond the existing transaction/payment controls are not newly implemented.

Completed booking invoices are generated server-side for authorized OWNER/DISPATCHER accounts. Issued number, language, customer-facing snapshot and PDF bytes persist. Repeated downloads return the same bytes. OWNER can void an invoice with a reason; a subsequent issue creates a new revision/number. Booking editing/status changes cannot silently alter an active issued invoice. Internal commissions, payouts, identity photographs and personal numbers are excluded.

PDFs embed licensed Noto Sans / Noto Sans Georgian fonts from `assets/invoice-fonts/` with the SIL Open Font License. Registration/tax information is included only when configured; no VAT number or rate is fabricated.

## Data exports and filters

Booking tables support server-side search, status, customer, driver, assignment, service, body type, condition, public price, creation/transport dates and sorting, with filters retained during pagination. Operational projections exclude financial snapshots and encrypted identities.

OWNER-only CSV and XLSX exports cover customers, bookings, drivers and finance, respecting supported active/date filters. CSV uses UTF-8 with BOM and proper quoting; spreadsheet cells are protected against formula injection. IDs are masked by default. Full customer-ID export requires explicit confirmation, owner authorization and an audit entry. Standard exports never contain document images, credentials, password hashes or tokens. Exports are limited to 50,000 rows; narrow filters for larger datasets.

## Migrations and modified areas

- `202612220006_business_expansion`: additive business tables/relations, nullable booking snapshots, private documents, schedules, service catalog, exclusion/check constraints and dispatcher permission correction.
- `202612220007_invoice_sequence`: stable invoice numbering sequence.
- `202612220008_service_fields`: persisted service-specific booking information and representative service assets.
- `202612220009_business_integrity`: query indexes and balanced/nonnegative finance snapshot constraints.

Implementation areas: `prisma/schema.prisma`, `src/server/business/`, new business API route handlers, `src/components/business/`, the existing booking wizard and management/driver screens, safe operational projections and permission checks, localized business copy, invoice fonts/service assets, and developer/test scripts. Global identity styles (`public/style.css`, `src/styles/refinement.css`, `src/styles/design-system.css`) are unchanged.

## Reproducible verification

Use isolated synthetic databases only. The business test runner refuses every database name except `dispech_business_expansion_e2e`, generates runtime credentials and synthetic photographs, and never resets/deletes real business records.

```sh
pnpm prisma validate
pnpm typecheck
pnpm lint
pnpm test
pnpm test:management-prompts
pnpm build
DATABASE_URL='postgresql://…/dispech_business_expansion_e2e' pnpm db:migrate
DATABASE_URL='postgresql://…/dispech_business_expansion_e2e' pnpm test:business
DATABASE_URL='postgresql://…/dispech_business_expansion_e2e' pnpm test:business:ui
pnpm test:platform  # existing isolated dispech_multirole_e2e server on :3101
```

The business API tests verify real logins, ownership/review, retention gates, encrypted document persistence, owner dispatcher/driver management, customer deduplication and verified-record protection, filters/exports, price immutability, Decimal commission, idempotent ledger, invoice authorization/persistence/revisions, service bookings, direct PostgreSQL overlap rejection, rest periods and persistence after an actual app restart.

The browser matrix covers 306 role/page/calendar combinations in ka/en/ru, light/dark and 390/820/1440px, with actual seven-stage submissions in each language, no horizontal overflow and dropdown keyboard dismissal. Screenshots are saved under `/tmp/dispech-business-ui`. Older regression tests retain registration, recovery, authentication, original-frame, contact, legacy intake and lost-response retry coverage, updated where the new requirements supersede the old controls.

## Final verification results

- Prisma validation, TypeScript (application and both CLI projects), ESLint, 33 unit tests and the production build passed.
- All five database-backed API phases passed, including Tbilisi financial date boundaries, active export filters, inactive-equipment exclusion, historical document access and direct PostgreSQL conflict rejection.
- The 306-combination browser matrix passed in all supported languages/themes/sizes, including calendar interaction and committed booking submissions.
- A separate real-browser document flow passed: preview, actual XHR upload, replacement, authenticated delivery, OWNER review and refreshed DRIVER status.
- All 28 existing regression scenarios were verified. The final complete run passed 27; its remaining restart test assumed a newly registered driver would be on the first page of retained fixtures. The query was scoped to its own synthetic driver and its focused rerun passed. The seven-stage lost-response retry test also passed, with exactly one committed record.
- Actual macOS PTY password tests passed all six groups, without invoking database writes.
- Retention maintenance dry-run/apply tests passed against expired synthetic documents; encrypted bytes were purged while metadata and audit history remained.
- Working PostgreSQL migrations 006–009 were applied after isolated testing. All nine migrations are current; read-only Prisma comparison reports no schema drift.
- Original-row fingerprints match after migration: 1 User, 3 Driver profiles, 9 Bookings, 7 Listings, 1 Offer, 4 StoredImages, 2 DriverPhotos, 2 BookingPhotos, 4 VehicleCategories and 4 WorkspaceState records. No original business record was deleted or replaced. No production sample accounts, prices, customers or bookings were inserted.
- The migration backup was validated with `pg_restore --list`; it is mode 600 at `/tmp/dispech-before-business-expansion-final.dump` inside the PostgreSQL container. This temporary local backup is not a substitute for an off-container encrypted backup/recovery plan.
- A private storage key was generated locally without logging its value; `.env` remains Git-ignored. Preserve that key separately and securely for recovery/deployment.
- The working preview was restored on port 3100. Public-page and unauthenticated private-API smoke checks passed without business writes.

Company name is configured as `georgiandispetch`; registration number remains blank. Approved retention/billing details, actual prices, actual equipment and working schedules still require OWNER configuration. Invoice/document gates remain intentional until configured. No malware-scanning integration or overnight working-window support is claimed.

Where a global `pnpm` is unavailable, use `./node_modules/.bin/pnpm` (installed in this workspace), or `npm run <script>` for package scripts. Initial management provisioning remains `npm run management:bootstrap`, using developer-provided credentials through masked prompts.

To repeat only the document browser flow alongside the API suite:

```sh
BUSINESS_DOCUMENT_BROWSER_CHECKS=true DATABASE_URL='postgresql://…/dispech_business_expansion_e2e' pnpm test:business
DATABASE_URL='postgresql://…/dispech_business_expansion_e2e' pnpm test:business:maintenance
```
