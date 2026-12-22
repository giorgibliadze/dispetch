# Management usability, tables and financial reporting

This change extends the existing management modules. Public page layouts, the header, sidebar geometry, typography, theme system and language flags are preserved. Presentation rules are scoped under `.management-ui`.

## Delivered workflows

- Compact bordered, rounded table containers; sticky headers; row hover; aligned monetary/numeric columns; localized status badges; horizontal scrolling; consistent action icons/tooltips.
- Management lists with record counts, search/filter/sort controls, active-filter summaries and clear actions. Categories, prices, customers, employees, drivers, completed financial transactions and the settlement ledger paginate on the server. Simple editing uses dialogs with Escape/Cancel and unsaved-edit protection; successful mutations refresh authorized data immediately.
- Booking status tabs display database counts under current filters. The booking table includes customer phone, vehicle/category, service, date/time, price, assignment, creation date and view/edit/invoice/OWNER archival actions. Category and completion-date filters supplement existing filters.
- A grouped single-page management booking form reuses the existing multipart intake, private image handling, idempotency and server-calculated quote checks. The public seven-step booking form is unchanged. Requests start unassigned; assignment continues to use the existing eligibility and scheduling validation.
- OWNER customer creation without customer accounts. Existing customer editing, verified identities, private documents, archival and booking history are preserved.
- OWNER driver creation can include encrypted personal ID, identity/license/insurance/transporter images, categories, service/equipment and initial working days/hours. Collection requires configured retention details. Documents can also be managed on the existing driver detail page. Existing registration without documents remains supported. OWNER can edit account email/phone/active status, revoke sessions, reset passwords, edit profiles, review and archive drivers.
- OWNER dispatcher creation includes identity image/ID, operational permission checkboxes and active status. Editing, deactivation, identity/document review and secure credential resets use existing modules. Existing passwords are never returned.
- Server-side duplicate email/phone prechecks complement database uniqueness constraints. OWNER provisioning continues through the secure bootstrap command; no new public OWNER creation is allowed.
- Category table with localized content, slug, image, display order, status, timestamps and a link to its single authoritative `ServicePrice` rule. Unused categories can be deleted; referenced categories are deactivated and retained. Images can be uploaded/replaced through the existing private management workflow.
- Editable pricing table with service/category/status filters, search, sorting, version checks, confirmation, activation and delete-or-archive. No public client price override is accepted. Temporary initialization tariffs remain labeled until the OWNER explicitly confirms them.

## Statistics and charts

The shared management reporting query provides:

- Database-backed summary cards, operational status counts and values, unassigned bookings, availability counts and registered customer count.
- Clickable status breakdown rows, counts, percentages, status distribution bar and totals.
- Prominent completed booking value and 15% company / 85% driver proportional visualization with exact amounts.
- Driver, service and category statistical tables, including zero-booking entities, totals and driver settlement balances. Grouped data is calculated in PostgreSQL and paginated; service/category links open filtered bookings.
- Completed-booking financial table, daily/monthly tables and corresponding proportional financial bars from the same query results.
- Today, last seven days, current/previous month, current year and custom dates in Asia/Tbilisi. Historical booking statistics include archived records and explicitly distinguish creation, scheduled and completion dates; their links preserve the archive scope. Recognized financial values always use completion dates, including archived completed bookings.
- Finance exports of the completed-booking report reuse its filters, sorting and calculations. The existing ledger export remains available separately.

DISPATCHER receives operational content only. Commission, payouts, profit, financial reports/charts, exports, employees, pricing, category management, customer management and business settings remain OWNER-only on the server. DISPATCHER cannot archive bookings or create/edit/delete drivers, even with a stale `DRIVER_WRITE` permission.

## Accounting rules and historical safety

- COMPLETED implies the customer has paid the full fixed booking price. The generated customer revenue entry is PAID; driver payout remains UNPAID until independently settled.
- Commission uses Prisma Decimal: gross × 0.15, rounded half up to two places. Driver share is the exact remainder. For 200.00 GEL this is 30.00 GEL and 170.00 GEL. For 100.05 GEL this is 15.01 GEL and 85.04 GEL.
- Other statuses do not contribute to recognized completed revenue, commission or driver share. Ongoing values are shown separately.
- Reopening/cancellation preserves snapshots and ledger records and writes a recognition-reversal audit event; reporting excludes their recognition. Re-completion reuses the unique ledger keys and preserves settlement state; restored completion dates are audited.
- Archival does not remove earned revenue. Active invoices block relevant edits/status changes until explicitly voided through the existing audited process.
- Reassignment of an unsettled reopened booking moves its generated payable to the new driver; settled driver payments require manual accounting review and cannot be silently reassigned.
- Existing booking prices remain fixed under the existing snapshot/invoice rules. This task does not make issued invoices or settled historical amounts freely editable.
- Commission is before company expenses. Recorded expenses are deducted separately to obtain the reported company result; actual driver settlement is a separate cash-flow concept.

## Commands

```sh
npm run management:init-tariffs
npm run finance:reconcile                 # read-only dry-run
npm run finance:reconcile -- --apply       # explicit, audited repair
npm run management:bootstrap              # existing secure initial account setup
```

The initializer is explicit and idempotent. It never runs during app startup, never resets the database, matches existing category slugs/names, never overwrites a configured category tariff, and refuses production mode unless explicitly overridden by the developer. Existing categories are retained.

| Slug        | Georgian name    | Temporary GEL |
| ----------- | ---------------- | ------------: |
| hatchback   | ჰეჩბეკი          |        100.00 |
| sedan       | სედანი           |        120.00 |
| crossover   | კროსოვერი        |        140.00 |
| suv         | ჯიპი / SUV       |        160.00 |
| pickup      | პიკაპი           |        180.00 |
| minibus     | მიკროავტობუსი    |        220.00 |
| light-truck | მსუბუქი სატვირთო |        280.00 |

Price precedence is service, then category specificity, equipment specificity and route specificity (weighted 4/2/1); duplicate active rules with identical dimensions are rejected. Category prices use the TRANSPORT rule with that category, no equipment and an empty route, so there is no second pricing source.

Reconciliation creates missing snapshots/generated entries and marks generated completed customer revenue PAID. It never invents a missing fixed price, assignment or completion date, never silently replaces inconsistent historical amounts and flags manually entered accounting records for review. Dry-run makes no writes; repeat apply does not duplicate records.

## Migration and files

Safe additive migration: `prisma/migrations/202612230010_management_improvements/migration.sql`.

It adds encrypted/masked driver identity fields, the temporary/confirmed price markers and booking reporting indexes. No table/column/record is dropped.

Main implementation areas:

- `src/components/management/`: scoped styles, table/filter helpers, dialogs, employee table, compact booking form and shared reports.
- Existing management screen, reusable server tables, business pricing/customer/service/account components and category management panel.
- `src/server/management/`: validated Tbilisi reporting filters, database aggregation and OWNER account controls.
- Existing booking/driver/finance/customer/category/pricing/account services and corresponding authorized API handlers.
- `src/server/business/finance-ledger.ts`: reusable transactional completion accounting.
- `src/lib/management-copy.ts`: additional ka/en/ru management labels.
- Explicit initialization/reconciliation scripts and isolated database/browser tests.

## Management URLs

- `/management/login` — hidden from public navigation.
- `/management/dashboard`, `/management/bookings`, `/management/bookings/new`, `/management/drivers`.
- OWNER: `/management/customers`, `/management/users` (existing employees alias), `/management/vehicle-categories`, `/management/prices`, `/management/services`, `/management/finance`, `/management/analytics`, `/management/settings`.

## Local migration, initialization and reconciliation

- A validated, mode-600 PostgreSQL-format backup was saved inside the local PostgreSQL container at `/tmp/dispech-before-management.dump` before migration.
- The additive migration was applied to local `dispech`; all ten migrations are current.
- Explicit local initialization created seven categories and seven temporary prices, with no prior prices overwritten. The original four categories were retained.
- Read-only reconciliation found one legacy completed booking, `GAT-L1003`, missing required accounting inputs (fixed price, assigned driver and/or completion date). It was preserved; no price/payment was invented and no automatic accounting replacement was performed. OWNER must review that booking before it can be reconciled.
- Private pre-migration row fingerprints were captured to verify original business/configuration rows remain unchanged after the additive initialization.

## Verification

- Prisma validation and read-only schema comparison passed; all ten working-database migrations are current, with no drift.
- Application/CLI TypeScript checks, ESLint, 38 unit tests and the final production build passed.
- Management integration tests passed against `dispech_management_e2e`: category CRUD/archive, initializer idempotency, pricing/confirmation/conflicts, original booking-price preservation, driver/dispatcher/customer creation, encrypted documents, account editing/deactivation/reset, duplicate lookup, filters/pagination, automatic customer-paid recognition, exact commission/share, reopen/cancel/archive behavior, invoice guards, active-filter exports, aggregation consistency and idempotent reconciliation.
- The rendered management browser matrix passed **270** role/page/language/theme/viewport combinations (ka/en/ru; light/dark; 390/820/1440px), with no root horizontal overflow or browser runtime errors. Screenshots were reviewed and saved under `/tmp/dispech-management-ui`.
- Actual app restart retained authentication, bookings, financial snapshots and invoice numbers.
- All five existing business API phases, PostgreSQL scheduling-conflict checks and the existing restart persistence suite passed on their isolated synthetic database.
- All **28** existing platform regression scenarios were verified across the full run and focused reruns. The full run passed 21; five failures involved stale preview assets during a rebuild/restart, one needed the retained owner-chart compatibility marker, and one had an outdated selector for the new single-page booking form. After restarting the final preview, six focused cases passed. The final finance case passed after its test opened the new Add transaction dialog before entering data. No database reset was used to obtain these results.
- The real lost-response booking test passed: a committed response was deliberately replaced with a 503, entered values remained, repeated clicks did not duplicate submission, and retry returned the same single database record.
- The existing secure management bootstrap/verification commands passed actual OWNER/DISPATCHER login, owner chart/finance access and dispatcher exclusion checks.
- Original-row fingerprints verified **239 original rows unchanged** after migration and explicit initialization. Existing users, credentials, bookings, financial records and configuration were preserved.
- The working preview was restored at `http://localhost:3100`. Public routes returned 200; unauthenticated management report/finance/pricing APIs returned 401. Public design tokens and original frame geometry passed their existing regression checks.

Reproduce the new suite only with the isolated synthetic database:

```sh
DATABASE_URL='postgresql://…/dispech_management_e2e' npm run db:migrate
DATABASE_URL='postgresql://…/dispech_management_e2e' npm run test:management
npm run typecheck
npm run lint
npm test
npm run build
```

The management test runner refuses other database names and generates synthetic credentials/documents at runtime. Existing working-database credentials and real documents were not used in tests.

Known configuration limits: tariffs are temporary until OWNER confirmation; document collection requires approved retention details and the stable private-storage key; invoice issuance requires verified billing details. The existing fixed-price/invoice restrictions remain in place, so issued invoices and settled historical amounts cannot be silently rewritten. The one unpriced legacy completion requires explicit owner review. No external integration was represented as newly implemented.
