# GATDISPECH.GE

A Georgian logistics workspace built with Next.js and PostgreSQL/Prisma. It uses one consistent interface with navigation determined by the existing server-side session. Language and appearance preferences remain available in the header. External services that are not connected remain explicitly identified as simulations within their screens.

Requires Node 22.12+ (tested with 24.19), pnpm 12.30.1 and Docker Desktop.

```sh
cp .env.example .env
pnpm install
pnpm db:generate
docker compose up -d
pnpm db:migrate
pnpm dev
```

Open http://localhost:3100. PostgreSQL uses localhost:35433. Records persist in the Docker volume. Starting, refreshing, building or restarting the application never seeds or restores business data.

For a development database only, run `pnpm db:seed` explicitly to insert the synthetic development fixtures. This command is not part of startup or deployment. It does not overwrite existing rows. There is no browser reset, scenario selector, role switcher or reset API.

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm test:visual
pnpm build
pnpm start
```

Browser tests use read-only business flows, preference changes and intercepted session metadata for role-specific UI checks. They do not reset or delete business records. `scripts/check-business-records.ts` can capture/compare a read-only snapshot of the business tables; session rows are deliberately excluded because normal browsing may create a session.

`DATABASE_URL` is server-only. Existing HttpOnly session cookies, PostgreSQL session roles and permission checks are retained. The legacy `DemoSession` table name remains to avoid a schema/data migration; it is not a browser role selector. New sessions keep the existing customer default, and existing sessions retain their assigned role and driver across refreshes. Real account/identity-provider integration was not added by this UI cleanup.

See [global dropdown/UI design system](docs/global-design-system.md), [unified workspace cleanup](docs/unified-workspace.md), [UI refinement](docs/ui-refinement.md) and [architecture](docs/architecture.md). Screenshot regression uses the current unified baselines and requires Python Pillow (`python3 -m pip install Pillow`). Historical reference captures remain in `docs/reference/` and `docs/screenshots/`.
