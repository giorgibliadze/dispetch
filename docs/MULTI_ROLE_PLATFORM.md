# Multi-role logistics platform

The public site, driver cabinet and management dashboard use server-authenticated PostgreSQL accounts. No user can select a role. Public registration creates DRIVER accounts with PENDING approval. The initial OWNER is created only by the developer command below; only the owner can create dispatchers.

## Setup and owner bootstrap

1. Install dependencies with `pnpm install` and configure `DATABASE_URL` and `APP_URL` using `.env.example`.
2. Run `pnpm db:generate` and `pnpm db:migrate`. Never run a reset command against an existing database.
3. Supply `OWNER_BOOTSTRAP_EMAIL`, `OWNER_BOOTSTRAP_PHONE`, `OWNER_BOOTSTRAP_PASSWORD` (12–128 characters), and optionally `OWNER_BOOTSTRAP_FIRST_NAME` / `OWNER_BOOTSTRAP_LAST_NAME` through a secure local environment. Run `pnpm owner:bootstrap`. The command refuses a second owner and never promotes an existing account. Unset the bootstrap variables afterwards; do not commit them or use `NEXT_PUBLIC_` variables. Avoid putting passwords directly in shell history.
4. Sign in at `/management/login`. There are no default production credentials and no public management link.
5. Run `pnpm build` and `pnpm start`. The build uses webpack because this machine's Turbopack CSS worker cannot bind its internal process port.

Set the real HTTPS `APP_URL` in production. Cookies are HttpOnly, SameSite=Strict and use the Secure `__Host-` prefix in production. Terminate HTTPS at a trusted reverse proxy. Set `TRUST_PROXY=true` only when that proxy strips and overwrites incoming forwarding headers; otherwise rate limiting conservatively shares one client bucket.

Configure `SMTP_URL` and `MAIL_FROM` for password-recovery delivery. Reset links expire after 30 minutes, are stored hashed, are single-use and revoke existing sessions. Recovery responses do not expose whether an account exists. Without SMTP, messages remain in PostgreSQL's EmailOutbox; users will not receive mail. `pnpm mail:preview` is an explicit development-only command for queued messages. Delivery failures remain queued; an automatic delivery retry worker is not included.

## Routes

- Public: `/`, `/terms`; no-account request submission at `POST /api/public/bookings`.
- Driver: `/driver/login`, `/driver/register`, `/driver/forgot-password`, `/driver/reset-password`, `/driver/dashboard`, `/driver/bookings`, `/driver/bookings/:id`, `/driver/profile`, `/driver/settings`.
- Management: `/management/login`, recovery/reset pages, `/management/dashboard`, `/management/bookings`, `/management/bookings/new`, `/management/bookings/:id`, `/management/drivers`, `/management/drivers/:id`, `/management/finance`, `/management/analytics`, `/management/users` (also `/management/employees`), `/management/audit`, `/management/settings`.
- Auth APIs: `/api/auth/{register,login,logout,me,forgot-password,reset-password,password,sessions}`.
- Operational APIs: `/api/management/bookings`, booking `/:id`, `/:id/assignment`, `/:id/status`, `/:id/archive`; `/api/management/drivers`, driver `/:id`, `/:id/approval`.
- Driver APIs: `/api/driver/bookings`, `/api/driver/bookings/:id`, `/api/driver/profile`.
- Owner APIs: `/api/management/{finance,analytics,employees,audit}`, finance/employee `/:id`.

All resource mutations validate a strict schema on the server, reject extra fields, require a matching Origin and use transactional writes. Booking updates use version checks. Assignment locks the driver row and requires an approved active driver account. Status changes and assignments retain actor/time/reason history. Cancellation requires a reason. Archive is reversible and never deletes a booking.

## Access matrix

| Capability | Guest | Driver | Dispatcher | Owner |
| --- | --- | --- | --- | --- |
| Public booking request | Yes | Yes | Yes | Yes |
| Own driver profile / assigned bookings | No | Yes | No | Management view |
| Create/edit bookings | No | No | BOOKING_WRITE | Yes |
| View operational bookings | No | Own only | BOOKING_READ | Yes |
| Assign drivers | No | No | BOOKING_ASSIGN | Yes |
| Change status | No | No | BOOKING_STATUS | Yes |
| View/edit/review drivers | No | Own profile only | DRIVER_READ / DRIVER_WRITE / DRIVER_REVIEW | Yes |
| Finance, charts, analytics | No | No | No | Yes |
| Manage employees and audit | No | No | No | Yes |
| Change password / revoke own sessions | No | Yes | Yes | Yes |

Permission changes take effect on the next request because session resolution reads the current user and permissions from PostgreSQL. Deactivation revokes all employee sessions. Driver suspension blocks new assignments while preserving access to previously assigned work and the profile; approval status is distinct from authentication. Driver booking queries are scoped to the authenticated profile. Operational queries explicitly select fields independently of financial and legacy JSON models; driver queries additionally omit internal notes.

## Database and record preservation

Migration `202612210004_multirole` adds User, Session, PasswordReset, Booking, booking histories, FinancialTransaction, AuditLog, RateLimitBucket and EmailOutbox with foreign keys, indexes and constraints. Prisma DriverProfile maps to the original physical Driver table, preserving its identifiers and columns. Existing Listing records are imported once into Booking with stable references and their original dates. Legacy status delivered maps to COMPLETED, cancelled to CANCELLED, and all other states to IN_PROGRESS; assignment remains separate. New primary bookings have exactly three statuses: IN_PROGRESS, COMPLETED and CANCELLED.

FinancialTransaction uses PostgreSQL DECIMAL(14,2), GEL and Prisma.Decimal arithmetic. Paid revenue minus paid expenses determines net profit; unpaid entries are reported separately. Quotes from old listings are deliberately not recorded as received revenue. Charts use database totals; conversion to Number is confined to drawing bar widths, never financial calculations.

No records were reset or deleted. A pre-migration SQL backup was saved outside the repository at `/tmp/dispech-before-multirole.sql`, and original-column snapshots were compared after migration. The original 7 listings, 2 driver records, 1 offer, 0 authorizations and 4 workspace aggregates remained unchanged.

The existing service workspace is retained at OWNER-only `/management/workspace` for compatibility with document, terminal, photo and other simulated workflows. Its old listing quotes and stored JSON are isolated from the new ledger and operational API projections. `/api/workspace` and `/api/listings` no longer accept anonymous legacy sessions; old session rows remain inert to preserve records. These additional service workflows still use their existing legacy records and simulated integrations; they are not live external services or the new ledger. Development fixtures remain available only through explicit `pnpm db:seed`; they never initialize or replace runtime data.

## Interface and verification

The new shells reuse the established navy/orange palette, shared dropdown implementation, SVG language flags, Lucide icons and persisted light/dark/system preference. New labels cover Georgian, English and Russian. Dropdowns preserve native form values, keyboard navigation, Escape/outside dismissal and consistent ChevronDown icons. Mobile tables scroll within their containers.

- `pnpm db:generate`; `pnpm exec prisma validate`
- `pnpm typecheck`; `pnpm lint`; `pnpm test`; `pnpm build`
- `pnpm test:e2e` or `pnpm test:platform`: the new authenticated suite, using the isolated server below. Old pre-authentication reference tests remain in `tests/e2e` as historical baseline tests and are superseded by `tests/platform` for this role model.

End-to-end tests must use a separate database named `dispech_multirole_e2e`, migrated with its own DATABASE_URL. Run `scripts/platform-fixtures.ts` using that URL (it refuses other database names), then start the built server on port 3101 with that URL and `APP_URL=http://localhost:3101`. Fixture credentials exist only in this isolated test script. No application startup creates accounts. Browser/API tests cover all roles, approval/suspension, assignment/status history, field isolation, IDOR, forbidden pages, exact financial values, recovery, sessions, archive persistence, translations, theme persistence, keyboard controls and 390/820/1440px viewports. `PLATFORM_TEST_URL` and `PLATFORM_TEST_DATABASE_URL` can override the isolated test endpoints.

Known deployment requirements: configure SMTP and HTTPS, provide the initial owner securely, and connect real external services before treating simulated integrations as live. Terms/privacy copy is a functional starting point and should be replaced with the operator's approved policy. PostgreSQL-backed rate-limit and session records are retained; production maintenance can archive expired security/outbox records according to the operator's retention policy.

For a local isolated test setup (with the database container already running):

```sh
docker compose exec -T postgres createdb -U dispech dispech_multirole_e2e
export PLATFORM_TEST_DATABASE_URL='postgresql://dispech:dispech_local@localhost:35433/dispech_multirole_e2e?schema=public'
DATABASE_URL="$PLATFORM_TEST_DATABASE_URL" pnpm db:migrate
DATABASE_URL="$PLATFORM_TEST_DATABASE_URL" pnpm exec tsx scripts/platform-fixtures.ts
pnpm build
DATABASE_URL="$PLATFORM_TEST_DATABASE_URL" APP_URL='http://localhost:3101' pnpm exec next start -p 3101
# In another terminal, with the same test URL environment:
pnpm test:e2e
```

If that test database already exists, reuse it; do not drop or reset it. The test setup expires only rate-limit windows in the explicitly named isolated database so repeated runs remain independent. Fixture imports use insert/upsert with no replacement of existing rows. The retained service workspace uses full document navigation so its imperative scripts initialize correctly when reopened; its duplicate legacy booking, driver and finance navigation is replaced by the primary management screens.

## Verified results — 2026-12-22

Prisma generation/validation, TypeScript, ESLint, production build and `git diff --check` passed. All 16 unit tests and all 11 end-to-end tests passed. Browser coverage includes 450 page/language/theme/viewport combinations across public, driver, authentication and management screens, plus dropdown keyboard/persistence checks and actual booking, registration, recovery, login and financial form submissions. The finance form preserves decimal strings through submission; the browser test confirms an entered `0.10` persists as `0.10`.

Direct API tests verify role/permission enforcement, cross-driver denial, dispatcher financial-field isolation, owner-only pages, approval/suspension, optimistic booking updates, assignment/status histories, archive persistence, recovery/session revocation and per-account login rate limiting. The explicit development seed was run twice only in the isolated database. The final original-column snapshot comparison passed with the original 7 listings, 2 drivers, 1 offer, 0 authorizations and 4 workspace aggregates unchanged. The test server was stopped after verification; the main application preview was restored on port 3100.
