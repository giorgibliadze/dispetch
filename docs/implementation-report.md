# Implementation report

Current runtime behavior is described in [Unified workspace cleanup](unified-workspace.md). Earlier demo-mode/reset descriptions below are historical and have been superseded.


Subsequent presentation refinements and current screenshot baselines are documented in [UI refinement](ui-refinement.md). The reference-parity figures below record the original clone phase.

An independent Next.js application was built in this workspace, preserving the inspected reference layout, Georgian text, four demo roles and navigation/service screens. It runs against local PostgreSQL through Prisma, with migrations, synthetic seed, Docker Compose, environment template and automated tests.

## Implemented behavior

Marketplace/detail views; create/edit/cancel and admin delete/status changes; driver assignment/offers and transport progression; profile catalog/edit/reviews/photos; simulated identity, authorization QR/expiry/revoke/use; notary requests; tracking/photo comparisons; held/released demo payments and invoices; insurance; bookings; dealer bulk VIN entry; terminal lookup; SOS/reverse routes; referral and notice histories; commission/driver blocking/complaints; languages, appearance and responsive navigation.

Business data is database backed. The browser's only localStorage use is language and appearance. PostgreSQL tables represent listings, drivers, offers, authorizations, server sessions and service aggregates. Referential constraints, transaction boundaries, server validation, role checks, duplicate-active-VIN/capacity checks and optimistic revision conflicts are implemented. APIs are gated by explicit DEMO_MODE; role selection is never a production authentication mechanism.

## Verification

Final command results and visual metrics are recorded below after the final verification run. Earlier tests found and fixed stylesheet/reset import paths, delayed theme binding, JSONB key-order comparison bugs and driver-transition comparison bugs.

## Limits

- The reference has demo roles, not production sign-in. This app intentionally rejects business APIs when DEMO_MODE is false; real accounts and tenant authorization are not implemented.
- Reference interactions were preserved in an imperative JavaScript compatibility module rather than fully refactored into typed React feature modules. TypeScript strict checking covers application/server/test code, not that browser module.
- Remaining simulated services use JSONB aggregates. The workspace UI fetches the full demo dataset and filters locally; a separate paginated SQL search endpoint is included. Whole-snapshot writes have revision protection but are not the desired API for large-scale concurrent use.
- Automated tests cover representative workflows, navigation and responsive views, not every action permutation. Initial-marketplace screenshot similarity does not prove complete visual parity in every view, language or theme.
- No real payments, GPS, insurer, AI service, terminal, SMS/chat delivery, KYC or notary provider is connected. Reference demo photo comparison is a local pixel-difference calculation.
- Reference-asset ownership was not independently verified beyond their use in the user-requested reproduction.

## Local use

See README. Copy .env.example to .env, install with pnpm, generate Prisma, start Compose, deploy migrations, seed, then run pnpm dev. Application: http://localhost:3100; database: localhost:35433. The database is persisted in a Docker volume. Demo reset is shared and intentionally destructive to this application's synthetic fixtures only.

## Final verification results (21 December 2026)

| Check | Actual result |
| --- | --- |
| Prisma generate, migrate deploy, seed | Passed with Prisma/adapter 7.10.1 and PostgreSQL 17; three migrations applied |
| `pnpm typecheck` | Passed |
| `pnpm lint` | Passed; generated Playwright assets excluded |
| `pnpm test` | 8 unit tests passed |
| `pnpm test:e2e` | 15 browser tests passed against `next start` in 45.6 seconds |
| `pnpm build` | Passed; root and five API/error routes generated |
| `pnpm audit` | Zero advisories after compatible Effect 3.22.1 override |
| Reference screenshot comparison | 1440, 1280, 1024, 768 and 390px captures have matching dimensions and 0.000% pixels exceeding per-channel delta 20 |

Screenshots: `docs/screenshots/reference-WIDTH.png`, `implementation-WIDTH.png`, `diff-WIDTH.png`; machine-readable metrics in `comparison.json`. The 0.5% regression threshold is enforced by `pnpm test:visual`. These numbers describe only the settled initial marketplace under the captured environment. All role navigation was exercised without browser page errors in the navigation test. Expected invalid-input and forbidden/stale-write API errors were explicitly tested.

Browser workflow coverage includes creation/cancellation, driver take/start/deliver, offer acceptance, simulated held payment, refresh persistence, theme/language, notices/reset, stale-write rejection, identity/authorization/QR/one-time release, notary request, booking and insurance request.

Restart smoke test also passed: a saved listing-note marker survived stopping/restarting the production application and restarting this project's PostgreSQL container. The fixture reset then restored the original synthetic records. The production server was left running at http://localhost:3100.
