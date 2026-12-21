# Reference analysis

Inspected https://autoload-ge.affablefoxglove64.chatgpt.site on 21 December 2026 using Chromium, live navigation and the publicly served HTML, CSS and JavaScript. Original capture is retained in `docs/reference/`; screenshots in `docs/screenshots/`. `browser-inventory.json` records every role-specific navigation view and visible action labels.

The reference is a single-page Georgian application. Internal views are selected by role/navigation state, not separate URL paths. The exception is `#verify=CODE` for document verification. Roles: customer, driver, administrator and terminal. No real sign-in, account registration or production identity provider was found. Two simulated drivers can be selected. Seven synthetic transport listings cover open, assigned, transit and delivered states; cancellation is available through actions.

The fixed navy sidebar is 238px wide, with an orange identity/accent, white cards, gray page background and system Georgian typography. A header contains theme, language, reset, notifications and demo indicators. Main content has introduction, warning, four metrics, filtered marketplace and a detail column. The original responsive CSS supplies tablet and mobile layouts, including a mobile menu and stacked details. No redesign was performed.

Captured initial screenshots at 1440, 1280, 1024, 768 and 390px. Navigated every sidebar view for each role, captured each, and inspected form/action handlers. Direct browser and script inspection both informed implementation. Navigation-level coverage is broader than action-level test coverage: not every possible combination of every button, upload, export and validation failure has been exercised. Do not interpret screenshots as proof of all workflows.

External contact links retain the public reference destinations. Driver photos are the reference's explicitly synthetic demo profiles. Reference assets are used only for this requested reproduction; no separate ownership or license was independently established. No iframe embeds the reference.
