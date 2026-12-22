# PostgreSQL persistence and view synchronization

## Findings

The initial read-only investigation found a healthy PostgreSQL container, the intended `dispech` database on localhost:35433, and all five migrations applied. The database already contained one registered driver (a connected User and DriverProfile) and eight Bookings, separately from two legacy catalog profiles and seven legacy Listings. Registration and the current public booking wizard already awaited real Prisma transactions; their records were not disappearing from PostgreSQL.

The reproducible defect was view synchronization. An integration test opened the owner and dispatcher driver lists, registered a driver, verified the committed User and DriverProfile directly in PostgreSQL, and then timed out after 20 seconds because both open lists stayed empty. Mutation route handlers did not invalidate dependent routes, and open lists had no mechanism to refresh when another session wrote data. The shared creation form also navigated before refreshing, leaving previously visited list routes vulnerable to stale client navigation state.

There were two additional lifecycle gaps: operational and compatibility public booking creation had no retry key, although the newer public wizard already had one; and the Prisma adapter could receive an undefined DATABASE_URL and fall back to PostgreSQL connection defaults. These are now addressed.

The public homepage is deliberately not an authorized booking-management list: its empty legacy board does not query or disclose private customer requests. Pending, unconsented or unpublished drivers are also intentionally excluded from the public directory. Those privacy rules have not been weakened. The ancillary simulated workspace remains isolated from account registration and real booking workflows; its legacy JSON is not used as a fallback for operational queries.

## Changes

- Prisma initialization now requires an explicit PostgreSQL DATABASE_URL. Runtime reads and writes still share the same singleton client and adapter. No credentials are sent to the client or included in error logs.
- Successful mutation handlers invalidate the affected management/driver pages and, for driver/category changes, the public directory, driver details and booking page. Invalidation runs after the handler has completed; an invalidation failure is logged separately and cannot misrepresent a committed database write as a failed transaction.
- The shared form clears client routing state before navigating to its destination. A synchronous submission guard blocks duplicate events and remains locked while navigating. Errors preserve the form contents.
- Booking forms retain one UUID across failed responses and retries. Operational and compatibility public booking APIs use the existing unique Booking.submissionKey and payload hash to arbitrate concurrent requests in PostgreSQL. A retry returns the committed record; different payloads or creators reusing a key receive a conflict. Existing callers without a key remain compatible and should supply one for retry safety. The newer public wizard retains its existing idempotency and photo transaction implementation.
- Read-only driver/booking lists, dashboards, analytics, audit and the public directory refresh when opened or focused. Local mutations notify other same-origin tabs through BroadcastChannel, carrying no record data. Visible read-only views also refresh every ten seconds to pick up changes from other users/devices. Hidden tabs wait until visible again. Editing/detail pages and creation forms are not periodically refreshed, preserving unsaved work. There is no global cache disabling, browser business-record store or new dependency.
- Server failure logs now include the method, route, error type and Prisma error code, without SQL, credentials, passwords or submitted values. Existing localized error text remains unchanged.
- A pre-existing duplicate translation property prevented TypeScript compilation. The earlier, shadowed property was removed; the effective English/Russian labels remain exactly the same.

## Driver and booking lifecycles

Registration still hashes the password, creates User and the linked DriverProfile, and writes its audit entry in one transaction. A session is created only after that transaction commits. Both management lists include pending registrations. Public eligibility continues to require an active approved driver account, consent, management publication/review and enabled category support. Profile/photo/category changes retain the existing review invalidation rules. There is no new manual account-creation feature or automatic conversion of legacy simulated profiles into user accounts.

Guest structured requests still save contact/vehicle/category/route/date/time/comments, preferred driver and normalized photo references atomically, beginning IN_PROGRESS and unassigned. Preferred and confirmed drivers remain separate. Owner/dispatcher creation uses the existing operational fields and permissions, now with optional retry safety. Existing assignment transactions, capacity/category eligibility checks, assignment/status histories and owner-only finance rules are preserved. Assigned drivers can retrieve only their own bookings.

## Database and configuration

No schema, migration, database record, seed or database credential was changed for this correction. The five existing migrations remain current. Prisma Client generation and schema validation use the installed Prisma version. No reset, destructive migration, automatic seed or mock fallback was introduced.

The main database had no OWNER or DISPATCHER account at inspection. An existing driver account must not be promoted automatically to solve visibility. To enable management access, provision the initial owner using the existing `pnpm owner:bootstrap` command with the OWNER_BOOTSTRAP_* environment variables documented in MULTI_ROLE_PLATFORM.md, then create dispatchers through owner management. Automated accounts exist only in the isolated test database.

## Verification

Tests exclusively use `dispech_multirole_e2e`, with explicit database-name guards. The new persistence tests directly query PostgreSQL for connected users/profiles, booking identities and assignment/status relationships. They test automatic synchronization of both owner and dispatcher lists, simultaneous booking retries, conflicting key reuse, and a response lost *after* the database commit. The latter verifies that the browser shows an error, retains all entered values, retries the same key, navigates back to an up-to-date list and leaves exactly one database row.

The restart test launches a production server process against the isolated database, registers and reviews a driver, publishes category support and a photo, submits a guest request, assigns it and completes it. It logs out and back in, terminates the server, launches a fresh server process, and verifies the driver, public profile/photo bytes, booking details, confirmed assignment, status, histories and role restrictions again through APIs and direct PostgreSQL queries. Neither application process seeds or restores the records.

Final results: all 22 platform browser/API/integration tests passed together (2.9 minutes), including 612 page/language/theme/viewport combinations and the two-process restart/photo-persistence check. All 20 unit tests passed. TypeScript, ESLint, Prisma generation/validation/migration status, the production build and `git diff --check` passed. The original Git design token/frame comparisons passed. Home, registration and booking returned HTTP 200 on the restored main preview at localhost:3100.

Read-only fingerprints confirmed all pre-existing main-database rows in User, Driver, Booking, both booking histories, VehicleCategory, DriverVehicleCategory, StoredImage, DriverPhoto, BookingPhoto, ContactMessage and FinancialTransaction were unchanged. The separate legacy Listing/Driver/Offer/Authorization/WorkspaceState snapshot comparison also passed. Test records were never created in the main database. An initial full run reached a test-account login limit; isolated per-test rate windows were corrected, and the complete final run then passed with production rate limiting still enforced.

## Modified files for this correction

- `src/lib/db.ts`, `src/lib/data-sync.ts`
- `src/app/layout.tsx` (adds a component that renders no markup)
- `src/components/platform/data-sync.tsx`, `src/components/platform/api-form.tsx`
- `src/components/public/booking-wizard.tsx`, `src/components/public/profile-editor.tsx`, `src/components/public/photo-upload.tsx` (success notifications only)
- `src/server/platform/http.ts`, `src/server/platform/revalidation.ts`
- `src/server/platform/bookings.ts`, `src/server/platform/booking-submission.ts`
- `src/schemas/platform.ts`
- `src/lib/reference-copy.ts` (removes the shadowed duplicate key only)
- `tests/platform/persistence.spec.ts`, `tests/platform/restart.spec.ts`
- `docs/PERSISTENCE_AND_SYNC.md`, `README.md`

The existing working tree also contains earlier authorized platform work. This correction does not revert or overwrite those unrelated changes. No CSS, layout markup, colors, typography, dropdown styling, status colors or translation values were redesigned.
