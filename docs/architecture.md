# Architecture

Current runtime behavior is described in [Unified workspace cleanup](unified-workspace.md). Earlier demo-mode/reset descriptions below are historical and have been superseded.


Next.js App Router, React, strict TypeScript server code, Tailwind CSS tooling with the exact inspected reference stylesheet, PostgreSQL/Prisma, Zod and Route Handlers. The initial server page renders reference markup; browser modules attach the established reference interactions. Business data is fetched from the local API before initialization, not read from browser storage.

`src/app/api/`: workspace read/write, SQL-backed listing search/pagination, demo sessions and fixture reset. `src/server/services/`: transactional persistence and business invariants. `src/server/auth/`: server sessions and role checks. `src/schemas/`: server-side validation. `prisma/`: models, migrations and seed. `tests/`: Vitest and Playwright. `public/workspace.js`: preserved reference interaction modules joined inside one private scope, with asynchronous PostgreSQL persistence. `src/components/reference-markup.ts`: static, trusted reference markup; user input remains escaped by the reference renderers.

The application is independent of the reference host at runtime. The screenshot inspector is an optional development tool. No external service calls process payments or sensitive information. No database credentials reach browser bundles.

Compatibility tradeoff: preserving the original imperative browser UI achieved closer visual behavior quickly, but the large JavaScript compatibility module is not a completed React feature-component migration. Server code is strict TypeScript; this browser module is not TypeScript checked. React Hook Form and Lucide are installed but the original forms/icons were retained for parity. Server Actions were not necessary because all mutations use Route Handlers.

The listing API supports paginated SQL search; the preserved UI currently filters its database-loaded workspace snapshot in memory. Entire aggregate snapshots are serialized for writes, with optimistic concurrency. This is suitable for the synthetic demo dataset, not large multi-tenant production traffic. Deployable on Node/Vercel with managed PostgreSQL; keep demo mode disabled on public production deployments unless intentionally publishing synthetic demo data.
