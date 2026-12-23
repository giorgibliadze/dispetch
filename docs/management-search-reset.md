# Management search reset

The previous booking and shared management search fields were uncontrolled and only navigated after form submission or another filter changed. Erasing their text left the previous `q` parameter and server-rendered results in place.

Both controls now use `useManagementSearch` and `ManagementSearchInput`. Typing navigates after 275ms; clearing by keyboard, whitespace, or the localized X button navigates immediately. Search changes remove pagination keys while preserving status, sorting, and other existing scopes. Empty searches remove `q` from the URL. Server-side normalization also treats whitespace as an empty search.

Clearing cancels queued debounce callbacks and dispatches a new Next navigation even when its destination matches the current URL. This supersedes an older in-flight search. Browser history changes synchronize the input and cancel queued typing. Existing server queries, 50-record pagination, and full exports remain in use.

Validation covers bookings, drivers, customers, employees, vehicle categories, prices, services, financial transactions, contact messages, and audit logs. `scripts/test-management-search.ts` refuses any database except the isolated `dispech_search_e2e` database. It checks matches, no matches, Backspace, Select All/Delete, X, whitespace, pagination reset, retained filters, queued searches, and deliberately delayed stale responses. It also checks that clearing reflects a newly inserted booking and that full CSV export ignores the current search and page. Synthetic fixtures are created only in that isolated database.

The change preserves layouts, analytics, schema, permissions, and business calculations. New unit coverage is in `tests/management-search.test.ts`.
