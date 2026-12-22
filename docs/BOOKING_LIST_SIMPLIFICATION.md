# Management booking list simplification

Only the management booking list and its query/pagination/export paths were changed. Existing table columns, status colors, booking actions, permissions and financial calculations are preserved. No schema migration or working-database data change is required.

## Interface and queries

- One universal search field, one sorting dropdown (newest/oldest/price ascending/price descending), existing booking status links, OWNER CSV/XLSX export actions and authorized Create booking action.
- Excess date, driver, customer, category, service, assignment and price-range controls are removed from this page. Their validated server-side filters remain supported for dashboard drill-down URLs.
- Dashboard scopes are retained when searching, sorting, switching statuses or paging. A short scope notice offers a clear action without showing a second filter form.
- Exactly 50 records per full page. Default order is creation date descending, then unique ID ascending. Count and rows are read under one repeatable-read transaction. Out-of-range pages resolve to the last available page.
- Range/total text and Previous, Next and bounded numbered links are directly beneath the table. Search/sort/status changes remove the page parameter. Pagination preserves the query scope and disables prefetching additional pages.
- The DRIVER cabinet retains its existing pagination; unrelated lists are unchanged.

## Complete booking export

OWNER booking exports always include every booking in the existing authorized business scope, including archives. Incoming search/status/page/sort/date/driver/category parameters are intentionally ignored for this dataset. Other export datasets retain their previous behavior.

CSV and XLSX are generated on the server in stable ID-keyset batches of 1,000 under a repeatable-read snapshot. The response streams instead of assembling all records into one memory buffer, respects backpressure and releases the transaction on cancellation. XLSX adds another worksheet if the Excel row limit is reached. There is no 50-row or former 50,000-record booking-export cap.

Existing business-facing export columns are preserved, with Archived and Archived at added. Private documents, personal ID numbers, credentials, tokens and internal financial information remain excluded. Formula protection remains applied. Export audit metadata records row count, format, full scope and inclusion of archives. DISPATCHER bulk-export requests are denied before data generation; both management roles retain authorized individual completed-booking PDF access.

## Implementation areas

- `src/components/platform/management-screen.tsx`: compact booking workspace only.
- `src/components/management/booking-list-tools.tsx`, `booking-pagination.tsx` and booking-scoped additions to `management.css`.
- `src/lib/booking-pagination.ts`, additional ka/en/ru booking-list labels.
- `src/server/platform/bookings.ts`: management list page size and consistent row/count snapshot.
- `src/server/business/booking-export.ts`, booking-only dispatch in `exports.ts`, and booking export labels/query behavior in the existing client component.
- `scripts/test-booking-list.ts`, pagination unit tests and the corresponding package/typecheck entries.

## Verification

The isolated test runner refuses database names other than `dispech_booking_list_e2e`. It retains previous synthetic fixtures rather than resetting databases and generates its credentials at runtime.

```sh
DATABASE_URL='postgresql://…/dispech_booking_list_e2e' npm run db:migrate
DATABASE_URL='postgresql://…/dispech_booking_list_e2e' npm run test:booking-list
npm run typecheck
npm run lint
npm test
npm run build
```

Verification passed:

- TypeScript checks for the app and CLI/test scripts; ESLint; all 40 unit tests; production build; Git whitespace checks.
- 137-booking synthetic cohort: 125 active rows split 50/50/25, stable creation-date/ID ordering, no duplicate/skipped IDs, older-page search by every requested field, full-database status/price ordering and dashboard-scope queries.
- Another 1,001 archived fixtures exercised multiple streaming export batches. CSV and XLSX contained every booking in the isolated database despite deliberately restrictive search/status/page/sort/archive query parameters, including all archived fixtures and their archive indicators. Export audit row counts and OWNER-only access passed.
- Existing OWNER/DISPATCHER create/view/edit/PDF actions passed; DISPATCHER archival and bulk export were denied.
- 36 rendered role/language/theme/viewport combinations passed (OWNER/DISPATCHER, ka/en/ru, light/dark, 390/820/1440px), with no horizontal page overflow or runtime errors. The final mobile/desktop screenshots were reviewed and retained under `/tmp/dispech-booking-list-ui`.
- Actual browser interactions verified numbered/Previous/Next links, range text, retained drill-down parameters, page-one resets for search/status/sort, complete OWNER CSV downloads under active filters, and DISPATCHER completed-invoice PDF downloads.

The working database was not seeded, reset or used for test mutations. No schema or financial-calculation changes were made.
