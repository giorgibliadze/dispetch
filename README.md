# GATDISPECH.GE

Independent Next.js reproduction of the inspected Georgian vehicle transport demo. Business data persists in PostgreSQL through Prisma. All external services remain simulations.

Requires Node 22.12+ (tested with 24.19), pnpm 12.30.1 and Docker Desktop.

```sh
cp .env.example .env
pnpm install
pnpm db:generate
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open http://localhost:3100. PostgreSQL uses localhost:35433 to avoid existing local services. Run `corepack enable` if pnpm is unavailable, or install pnpm through your normal Node package manager. The checked-in pnpm lockfile pins the dependency graph. Docker stores records in a named volume. `pnpm db:seed` is idempotent; the interface's demo reset intentionally restores all shared synthetic records.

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

End-to-end tests expect the application and seeded PostgreSQL database to be running on the configured ports. They modify and reset only this demo database. `scripts/inspect-reference.mjs` captures the reference navigation and screens. Test screenshots and comparison results are in `docs/screenshots/`. Current UI changes and verification are documented in [UI refinement](docs/ui-refinement.md). The optional Python comparison command requires Pillow (`python3 -m pip install Pillow`) and fails above a 0.5% changed-pixel threshold (per-channel difference greater than 20).

`DATABASE_URL` is server-only. Enable `DEMO_MODE=true` only for synthetic demo use. With demo mode disabled all business APIs deny access. The demo role switch is intentionally not a production login. Read [architecture](docs/architecture.md), [database design](docs/database-design.md) and [implementation report](docs/implementation-report.md) before deployment. The current compatibility UI and aggregate service storage have documented production limitations.
