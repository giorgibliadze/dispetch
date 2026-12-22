# Original design restoration

The reference is commit `5e91666` (`input style fix`), the last commit before the uncommitted multi-role implementation. Review used `git log`, `git show`, `git diff`, the retained `src/components/reference-markup.ts` and screenshots under `docs/screenshots/design-system-baseline-*`.

The multi-role implementation had replaced the original frame with a new shell and added an independent visual layer. This correction restores the original `.sidebar`, `.brand`, `.workspace-context`, `.shell`, `.top`, `.breadcrumb`, `.intro`, support block and footer, including the original responsive sidebar behavior. The public page again uses the original `.stats`, `.workspace`, `.board`, `.filters` and `.details` structure; the replacement hero and service-card landing layout is removed. Driver entry points remain in the role-appropriate sidebar. Public transportation requests use the original new-listing/modal interaction and the existing authenticated-platform booking API.

The new driver and management pages now use the existing `.suite-card`, `.doc-card`, `.stat`, `.form-grid`, `.primary`, `.ghost`, `.tag` and dropdown components. The independent root palette, typography, header, navigation and responsive overrides were removed from `platform.css`; remaining CSS adapts new tables/forms/charts to existing tokens and classes. Booking status colors remain yellow/green/red through the existing tag treatments. The language flags, original chevrons, language persistence, and light/dark/system switching are retained.

`public/style.css`, `src/styles/refinement.css`, `src/styles/design-system.css` and the retained reference markup are unchanged from the reference commit. Original interface copy is reused from the existing translation catalog. No dependencies, routes, API handlers, authentication services, permissions, Prisma models or migrations were changed by this UI correction. The multi-role backend changes remain present; there was no full rollback.

## Public-data boundary

The former anonymous screen showed internal shipment records and counters. Those cannot be shown to guests while preserving the new access rules. The original empty-board/detail presentation is used for public visitors; private counters display a dash. Internal rows remain available through the authorized cabinets, and public request submission remains available. Records were not replaced with invented public/demo data. The recoverable design source is complete; this visible content difference follows the retained authorization requirements, rather than missing design assets.

## Verification

The original-design test checks the three original stylesheet files byte-for-byte against Git. It compares the restored public frame with the original Git markup/styles at 1440, 1024, 768 and 390px, using identical non-sensitive text/empty-state content to isolate layout from role/data differences. It checks component geometry, fonts, colors and radiuses and also verifies the original mobile sidebar and booking modal interactions.

The full platform suite continues to verify guest, driver, dispatcher and owner access; private data boundaries; actual booking/registration/login/recovery/finance submissions; and 450 language/theme/viewport page combinations. Business-write tests use only the separate `dispech_multirole_e2e` database. The production business-record snapshot remains available for read-only comparison. Final command results are appended after verification.

Final verification: TypeScript, ESLint, the production build, all 16 unit tests and all 13 Playwright tests passed. The original-style/Git geometry comparison passed at all four tested widths; role and functional tests include all three languages, both themes and 450 page/viewport combinations. The production snapshot comparison confirms the original 7 listings, 2 drivers, 1 offer, 0 authorizations and 4 workspace aggregates remain unchanged. Restored captures are available in `test-results/restored-original-1440.png`, `restored-original-1024.png`, `restored-original-768.png` and `restored-original-390.png`.
