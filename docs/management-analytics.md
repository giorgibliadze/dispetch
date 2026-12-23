# Management analytics and compact tables

## Scope

The public website, navigation, header, sidebar, typography, authentication, schema and financial mutation rules are preserved. Analytics is at `/management/analytics`, OWNER only. `/api/management/advanced-analytics` checks OWNER before any business-data query. Existing operational APIs remain available to authorized dispatchers; bulk exports remain OWNER-only.

## Filters and pagination

- Drivers: universal search, approval status, name/creation sorting.
- Customers: universal search (including exact authorized identification lookup), name/creation sorting.
- Employees: search, account status, name sorting; this list contains dispatchers, so a redundant role selector is omitted.
- Categories: search, active status, name/default tariff price/display order sorting.
- Pricing: search, category, ascending/descending price.
- Services: search, active status, name/configured enum order. Services have no editable display-order field; no schema field was invented.
- Finance: shared reporting period, transaction search, date/amount sorting.
- Analytics: one global reporting period; grain and ranking controls affect aggregation/sorting without adding repeated date controls.

Lists use server-side 50-record pages, stable unique-ID tie-breakers, record ranges, totals and numbered navigation. URL filters remain supported; search/filter/sort submission resets pagination while preserving hidden drill-down scopes. Driver cabinet and public directory pagination are unchanged. Configuration options in edit dialogs retain their existing behavior.

## Visual components

Reusable chart containers, KPI cards, statistics tables, period controls, removable filter chips, compact toolbars and pagination reuse existing application tokens. Interactive charts are lazy-loaded SVG components, with keyboard-focusable points, exact-value tooltip panels and legend toggles. No chart dependency was added. The required order is financial line, grouped status bars, status donut/table, commission split, categories, drivers, services, demand heatmap, detailed financial/customer tables. Line commission uses the specific line-chart requirement's green; commission split uses blue.

## Definitions

All date boundaries use Asia/Tbilisi local days, inclusive start and exclusive next-day end. Comparisons use the same number of preceding calendar days. Automatic grain is daily up to 45 days, weekly up to 180, otherwise monthly. Empty buckets are zero-filled.

- Requests, status distribution, completion/cancellation rates: bookings **created** in the period, with their current recorded status. These are not historical status-transition reconstructions.
- Completed bookings and monetary performance: currently COMPLETED GEL bookings with **completion dates** in the period, including archived history.
- Gross, commission and driver share: authoritative BookingFinance snapshots first; legacy fixed-price fallback uses PostgreSQL numeric rounding. Commission is rounded per booking to two decimal places at 15%; driver share is gross minus rounded commission. Summing exact values preserves reconciliation. Calculated driver share is distinct from settled payouts and commission is not net profit.
- Average value: completed gross / price-known completed bookings. Missing prices are reported, never invented. Missing snapshots are disclosed; reports do not write repairs.
- Category/service bar width: completed count / largest displayed completed count. Percentage: completed count / total completed count across all entities. Tables retain request-cohort operational metrics alongside completion-date financial metrics.
- Driver duration: average latest confirmed assignment timestamp to completion, only where timestamps are present and ordered; this is not fabricated driving time.
- Available hours: union of configured working intervals minus active unavailable intervals. Booked hours: union of non-cancelled confirmed service intervals. Utilization: intersection of booked and available intervals / available hours. Historical capacity is N/A when current schedules/rest periods were changed within the selected period; historical availability snapshots do not exist, so active/available counts are N/A for wholly historical periods.
- New customers: Customer creation date in period. Returning customers: distinct stable customer IDs with period activity and earlier booking history. Repeat rate: returning / identified active customers. Retention: previous-period active customer IDs that also appear this period / previous-period active IDs. Zero denominators and missing comparison baselines are N/A. Legacy unlinked bookings are separately counted; sensitive identifiers/documents never enter analytics responses.
- Heatmap creation mode: creation timestamps converted from stored UTC to Tbilisi. Scheduled mode: non-cancelled assigned bookings' actual requested start or valid date/time fallback; unknown service times are omitted rather than assigned to midnight.

Each analytics response is computed in one repeatable-read PostgreSQL transaction so cards/charts/tables share a consistent snapshot. SQL performs aggregations; only bounded dimension pages and aggregated buckets reach the browser. Mutations continue using the existing management refresh mechanism.

## Exports

Bookings, customers, drivers and finance Export All ignore pagination/search/status/date/sort inputs. CSV/XLSX exports use 1,000-record keyset batches within a repeatable-read snapshot, streaming output, cancellation/backpressure handling and audit totals. Archived records are included and identified. Customer identifiers remain masked except through the existing explicit confirmed sensitive-export flow. Formula-like spreadsheet cells are escaped. Existing date-specific completed-finance exports are separately labelled Export selected period.

## Validation

`pnpm typecheck`, `pnpm lint`, `pnpm exec prisma validate`, `pnpm test`, `pnpm build`.

`pnpm test:analytics` requires DATABASE_URL to name **dispech_analytics_e2e**. It refuses the application database. Apply the existing migrations to that isolated database first; enable browser checks with ANALYTICS_BROWSER_CHECKS=true. Fixtures are synthetic and never copied into the application database. Tests check 137 bookings, 111-record management lists, exact snapshots, previous periods, retention, heatmaps, configured working hours, CSV/XLSX completeness, masking/formula safety, audit logs, role denial, empty states and rendered Georgian/English/Russian pages in both themes at 1440/820/390px. Screenshots are written to `/tmp/dispech-analytics-ui`.

Read-only application reconciliation reports one legacy completed booking, GAT-L1003, lacking fixed price, assigned driver or completion date. Its data is preserved; no repair or invented financial amount is applied. Reliable historical availability cannot be recovered without historical snapshots. No migration is needed.

Main implementation: `src/server/analytics/data.ts`, `src/lib/analytics-{period,format,copy}.ts`, `src/components/analytics/*`, `src/styles/analytics.css`, shared management toolbar/period/pagination/filter components, management list services/components, and `src/server/business/full-export.ts`. Test coverage: `tests/analytics.test.ts`, `scripts/test-analytics.ts`.

Final verification: production build passed; application and CLI TypeScript checks passed; ESLint passed; Prisma validation passed; all 47 unit tests passed. The isolated integration suite and 18 analytics browser combinations passed against the final production build, along with seven management list pages. Every chart was captured individually; desktop, tablet, mobile and dark-theme screenshots were inspected. The restarted preview serves the final build on port 3100; public home/About/Contact and management login returned HTTP 200. No application database reset, record deletion, financial repair, schema migration or credential change was performed.
