# OWNER and DISPATCHER access

The current application uses one management sign-in page for both roles:

- Login: `http://localhost:3100/management/login`
- Dashboard after login: `http://localhost:3100/management/dashboard`
- Owner finances: `http://localhost:3100/management/finance`
- Owner analytics/charts: `http://localhost:3100/management/analytics`
- Operational bookings: `http://localhost:3100/management/bookings`
- Operational drivers: `http://localhost:3100/management/drivers`

The management sign-in URL remains absent from public navigation. Open it directly or bookmark it. The account's role controls the dashboard navigation and access; there is no role switcher. Use separate browser profiles/private windows to test both accounts concurrently, or sign out before switching accounts.

## Current database inspection

The intended local PostgreSQL database is `dispech`, accessed through the shared Prisma adapter on localhost:35433. Inspection found one active DRIVER account, **zero OWNER accounts and zero DISPATCHER accounts**. All five migrations are applied. No developer-provided management credentials were configured. No initial management accounts were invented or created with default passwords. Enter your own credentials using the commands below to provision the main database.

## Exact local setup commands

The local preview already runs on port 3100. In a terminal:

```zsh
cd /Users/macbook/Desktop/dispech
./node_modules/.bin/pnpm management:bootstrap
```

The command asks for the OWNER email, a unique phone number, password and password confirmation; then the same details for DISPATCHER. Each password character appears as an asterisk (`*`); the actual password is never displayed or logged. Typing, normal/bracketed paste, Backspace and Enter are supported, including CRLF paste and Unicode. Passwords must meet the existing 12–128 character rule. Invalid lengths or mismatched confirmation retry that role's password without asking for its email/phone again or restarting the command. Terminal input history is disabled, and input settings are restored before continuing or exiting, including errors and Ctrl+C. Neither password goes in the command line or shell history. Use distinct emails and phone numbers not already assigned to another user.

The command creates the missing accounts together in one transaction, verifies that they exist in PostgreSQL, then actually signs in to the running application and checks the role-specific HTML/API routes. The output identifies which roles were created or already existed, verifies finances/charts restrictions, and prints the login/dashboard URLs. It closes only its own temporary verification sessions; it does not log you into your browser or revoke other sessions.

To repeat the login/access verification independently, without creating or changing accounts:

```zsh
cd /Users/macbook/Desktop/dispech
./node_modules/.bin/pnpm management:verify
```

This asks for each role's email and masked password; phone numbers are not needed for verification alone. The same terminal reader and length-validation retries are used.

If the app is not running, start it in another terminal first:

```zsh
cd /Users/macbook/Desktop/dispech
./node_modules/.bin/pnpm start
```

The existing production build must be present for `start`. Alternatively, use the existing `./node_modules/.bin/pnpm dev` command for development. Keep APP_URL equal to the application origin, normally `http://localhost:3100`, and DATABASE_URL pointed at the intended PostgreSQL database. Verification compares the authenticated user IDs against the configured database so a different application/database cannot silently pass the check. Remote verification requires HTTPS; unencrypted HTTP is accepted only for loopback localhost.

If account creation succeeds but the server is unavailable or verification fails, the command explicitly reports that the accounts remain stored. Start/fix the app, then run `management:verify`. Do not reset the database or create replacement users to solve a login error. Existing authentication rate limits still apply; repeated failed logins may require waiting for their existing window to expire.

## Permissions and safe reruns

OWNER receives the existing full owner access, including financial records, analytics/charts, driver and booking operations, employee management, audit, category management and the private ancillary workspace.

The initial DISPATCHER receives all seven existing operational permissions: BOOKING_READ, BOOKING_WRITE, BOOKING_ASSIGN, BOOKING_STATUS, DRIVER_READ, DRIVER_WRITE and DRIVER_REVIEW. Finance, analytics/charts and owner-only management are blocked by the existing role checks at both page and API levels. No authorization implementation or permission enum was changed.

The new command shares the existing owner bootstrap's transaction advisory lock, so concurrent setup cannot create an extra initial owner. If a role already exists, it accepts only matching current credentials and phone details for an active account; it does not overwrite any user, change passwords, promote a driver or silently upgrade dispatcher permissions. Limited dispatcher permissions must be reviewed by the owner in the existing employee-management interface. A conflict on either new account rolls back the whole account-creation transaction. Existing unrelated records remain intact.

The older `owner:bootstrap` command remains available and unchanged. It still creates only the first owner and refuses a second owner. The new combined command can also create the missing dispatcher after an owner has already been provisioned, provided the current owner credentials/phone are supplied.

## Developer/CI credentials

Interactive entry is preferred locally. Automation can supply credentials through a private process environment or secret manager:

- OWNER_BOOTSTRAP_EMAIL, OWNER_BOOTSTRAP_PHONE, OWNER_BOOTSTRAP_PASSWORD
- DISPATCHER_BOOTSTRAP_EMAIL, DISPATCHER_BOOTSTRAP_PHONE, DISPATCHER_BOOTSTRAP_PASSWORD
- Optional *_BOOTSTRAP_FIRST_NAME and *_BOOTSTRAP_LAST_NAME for each role.

Do not commit credentials, use NEXT_PUBLIC_ variables, or include passwords inline in shell commands. The scripts have no default passwords. Missing values in a non-interactive process produce a safe configuration error. No bootstrap endpoint, public registration role option or development control was added to the website.

## Verification and changed files

The interactive reader also has a database-free macOS/POSIX pseudo-terminal regression suite:

```zsh
./node_modules/.bin/pnpm test:management-prompts
```

Six test groups exercise eleven PTY sessions: masked typing/paste, both Backspace encodings, rapid multi-line/CRLF paste across prompts, mismatch retries for both roles with retained email/phone, exact 12/128 boundaries and rejected 10/129 lengths, Unicode editing, verification prompts, keyboard and external Ctrl+C, EOF, and input-stream errors. Terminal settings are compared before Node exits and after the child exits. The real bootstrap and verification commands are exercised and deliberately cancelled before database work; the shared reader fixture checks captured values in memory and never prints passwords or calls account creation/login. Test credentials are generated at runtime. No application/database records are changed by these interactive tests.

Integration testing provisions a fresh, clearly named `dispech_mgmt_bootstrap_e2e_*` database. It uses runtime-generated credentials, applies existing migrations without resetting any database, checks atomic conflict rollback and unchanged driver records, tests concurrent safe reruns, verifies salted password hashes and operational permissions, runs the standalone verification command, and signs both roles in through the actual browser login form. Browser traces are disabled for this test, and subprocess output is checked without printing credential material. The isolated test database is retained; no records or databases are dropped/deleted.

Verification passed against the actual PostgreSQL database `dispech_mgmt_bootstrap_e2e_1797905276496`: account creation, conflict rollback, unchanged existing driver, concurrent safe reruns, standalone verification, and actual browser logins for both roles. OWNER finance/analytics pages and APIs returned 200 and the dashboard displayed charts. DISPATCHER operational pages/APIs returned 200; finance/analytics and other owner-only routes returned 403, with no financial navigation or charts. Public navigation remained free of management links. Verification sessions were closed. The final comprehensive integration run passed in 25.2 seconds. Application and bootstrap TypeScript checks, ESLint, 24 unit tests and Prisma validation also passed. Test database credentials are read from private configuration; no management password is hardcoded in the implementation or test.

Main-database login verification remains pending until you supply your credentials locally; the isolated test result must not be mistaken for provisioned main-database accounts. No main-database management account or default password was created.

Changes: `package.json`; `tsconfig.management.json`; `scripts/bootstrap-management.ts`; `scripts/verify-management.ts`; `scripts/lib/management-bootstrap.ts`; `scripts/lib/management-prompts.ts`; `scripts/lib/management-terminal.ts`; `scripts/test-management-prompts.py`; `tests/fixtures/management-prompts.ts`; `tests/platform/management-bootstrap.spec.ts`; `.env.example`; this document. The existing typecheck command checks the CLI modules as well. No design, application route, authentication implementation, role rules, Prisma schema, migration or existing business record is changed.

The interactive-input correction passed all six PTY test groups (eleven sessions), both TypeScript checks, ESLint and all 24 unit tests. Unlike the earlier database-backed provisioning test above, these prompt regression tests do not create users, sessions, databases or other application records.
