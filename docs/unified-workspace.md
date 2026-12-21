# Unified workspace cleanup

Removed the reset button, fixture-reset endpoint, demo role/driver switchers, scenario helpers (synthetic VIN scanner, example terminal lookup, test notification, tracking-step control and identity reset), environment banner, photo/order/header badges and sample footer. Obsolete handlers, styles, translations and reset-dependent test scripts were removed. The header retains language, appearance, notifications and the existing avatar.

## Session and permissions

Workspace initialization now reads its role and driver from the existing PostgreSQL session. It no longer overwrites the role with customer on every load. Role-specific navigation and existing authorization functions remain intact. A static sidebar label shows the current role; it cannot change it. Verification navigation, including #verify links, no longer grants terminal permissions. Only terminal/admin roles receive the release action.

The browser-writable role endpoint and reset endpoint have been deleted. Session metadata returned by GET /api/workspace is read-only and stripped from client mutation payloads. Forged session metadata cannot change the authenticated role. The demo-mode environment gate is removed; the existing session checks guard business APIs. There is no new account system or external identity provider. The legacy session table name, existing records and permission rules are retained without a Prisma migration.

## Data preservation

No business rows are deleted, reset, re-seeded or renamed by this cleanup. Legacy aggregate keys and stored organization/driver identifiers remain unchanged to preserve relationships. Display-only cleanup removes sample-name suffixes while preserving values submitted to the backend. Document codes stay intact. Synthetic development fixtures remain in prisma/ and are available only through the explicit development seed command, never runtime imports or startup.

Simulation warnings remain on unconnected GPS/ETA, payment, insurance, identity/notary, terminal and communication services. Simulated authorization documents retain their legal-validity watermark. These notices describe the service, not the entire logistics workspace.

## Verification

A read-only snapshot of listings, drivers, offers, authorizations and workspace aggregates was captured before implementation. The regression suite exercises navigation, role-specific UI via intercepted read-only metadata, removed endpoint behavior, preferences, responsive layouts, and persistence across refreshes without submitting/resetting business records. Actual final results are recorded after verification below.

## Build and storage checks

- TypeScript and ESLint passed after regenerating Next.js route types for the removed endpoints.
- Production build passed and exposes only the root, error page, listings API and workspace API.
- All 12 unit tests passed, including assertions that runtime code cannot import fixtures or expose the removed reset/role controls.
- Read-only database comparison passed: all 7 listings, 2 drivers, 1 offer and 4 state aggregates are structurally identical after JSON normalization, including timestamps; authorization records remain unchanged (currently none).
- No Prisma schema edits or migrations were made, and no seed command was run. The development seed command now refuses production mode.

Current screenshot regression baselines use `unified-baseline-WIDTH.png`; capture the current application with the five responsive screenshot tests before running `pnpm test:visual`. Earlier reference/refinement baselines remain historical artifacts.

Final production verification: all **23 Playwright tests passed in 1.2 minutes**, including all language/theme combinations at five viewport widths. The development-phase 14-test run also passed. Business-flow tests are intentionally non-destructive: they exercise read-only navigation and forms without submitting business mutations, and role-specific UI uses intercepted metadata rather than changing database roles. The 12 unit tests cover retained authorization rules and the new runtime/developer boundaries. The application remains running at http://localhost:3100.
