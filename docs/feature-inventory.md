# Feature inventory

| Area | Existing behavior carried into implementation |
| --- | --- |
| Workspace | Customer, driver, admin, terminal role switching in explicit demo mode; two demo drivers |
| Marketplace | Seven seed listings, selection/details, VIN/model/number/route search, condition/status filters, price/newest sorting, empty state |
| Listings | Creation, editing, duplicate active VIN rejection, cancellation, admin deletion and status override |
| Transport | Driver take/offer, customer accept/select, assigned → transit → delivered, capacity calculations |
| Drivers | Two profiles/photos, availability/sort, profile edits, photo uploads and completed-order reviews |
| Documents | Simulated driver identity, expiring authorization, QR generation/lookup, revoke, terminal single-use release |
| Notary | Simulated request, date/time/service, history/cancellation |
| Tracking | Simulated GPS/ETA, stage progress, resized photo uploads, pixel comparison demo |
| Finance | Simulated held/released funds, invoice download, insurance requests/cancellation |
| Booking | Driver/date/time booking and cancellation |
| Dealer | Multiple VIN entry, synthetic VIN scanner, order summary |
| Terminal | VIN/order lookup and simulated readiness |
| SOS | Requests, completion and reverse-route transport |
| Referrals | Simulated invitation and bonus history |
| Notices | Persisted history, communication preferences, test notice |
| Administration | Totals, commission, blocking, complaints |
| Preferences | Georgian/English/Russian text and light/dark/system theme |
| Support | Telephone, email, WhatsApp, Viber external links |

Business records load from PostgreSQL; only appearance/language preferences use browser localStorage. Integrations remain labeled simulations. See implementation report for tested workflows and limitations.
