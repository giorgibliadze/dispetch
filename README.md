# GATDISPECH.GE

A logistics platform built with Next.js, PostgreSQL and Prisma, with separate public, driver and private management environments. Georgian, English and Russian interfaces share the existing navy/orange design, SVG language flags and persisted light/dark/system themes. Unconnected external services remain clearly identified as simulations.

Requires Node 22.12+ (tested with 24.19), pnpm 12.30.1 and Docker Desktop.

```sh
cp .env.example .env
pnpm install
pnpm db:generate
docker compose up -d
pnpm db:migrate
pnpm dev
```

Open http://localhost:3100. PostgreSQL uses localhost:35433 and persists records in its Docker volume. Starting or building the application never creates accounts, seeds data or resets records. `pnpm db:seed` is an explicit development-only, non-overwriting fixture command.

Public visitors can submit transportation requests and register as drivers. All registered drivers start as DRIVER/PENDING. The private login is `/management/login`; it is absent from public and driver navigation. Create the first OWNER with `pnpm owner:bootstrap` after supplying the documented secure environment variables. There are no production default credentials. Only OWNER can create or manage dispatchers. Anonymous legacy session cookies no longer grant access.

See [the current implementation and setup report](docs/MULTI_ROLE_PLATFORM.md) for the route structure, role/permission matrix, schema changes, bootstrap instructions, SMTP configuration, security boundaries and known integration limitations.

```sh
pnpm exec prisma validate
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm start
```

`pnpm test:e2e` runs the authenticated browser/API suite against an isolated database and server on port 3101; follow the report's test setup first. It creates and updates test records exclusively in `dispech_multirole_e2e`. Tests cover role restrictions, ownership, booking workflows, financial isolation, recovery, translations, themes and responsive layouts. The former pre-authentication tests under `tests/e2e` and screenshot references are retained as historical baselines, superseded by `tests/platform`.

The original document/terminal and other simulated workflows remain OWNER-only at `/management/workspace`. Primary bookings and finances use the new relational models; the old stored quotes are never treated as paid revenue. Existing business records were preserved and compared against a pre-migration snapshot. `scripts/check-business-records.ts` provides read-only capture/compare verification.

Presentation history: [dropdown design system](docs/global-design-system.md), [workspace cleanup](docs/unified-workspace.md), [UI refinement](docs/ui-refinement.md), and [earlier architecture](docs/architecture.md). Their old anonymous-role descriptions are historical; the current report defines authentication and authorization.

[Original design restoration](docs/ORIGINAL_DESIGN_RESTORATION.md) records the UI correction against pre-multi-role commit `5e91666`, including preserved original styles, role/data boundaries and regression checks.

[Public pages and multi-step booking](docs/PUBLIC_BOOKING_EXTENSION.md) documents the directory/publication rules, vehicle catalogue, contact inbox, idempotent booking requests, image storage configuration and new verification coverage.

[Persistence and synchronization correction](docs/PERSISTENCE_AND_SYNC.md) records the database investigation, automatic list refresh, booking retry safety, restart verification and initial owner configuration requirement.
