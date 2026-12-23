# Analytics KPI visual refinement

Only `/management/analytics` header, period control and upper KPI area are refined. Existing Shell title/action slots retain the orange route branding, sidebar, typography, preferences and navigation.

Four primary cards use the requested blue/green/amber/purple accents, 3px top borders, rounded tinted Lucide icon containers, exact GEL values and compact comparisons. Sparklines use existing recorded aggregate buckets and appear only with a reliable non-zero comparison baseline and complete financial snapshots; missing average samples are never synthesized.

A single operational panel groups booking performance and driver/customer metrics. Actual completion/cancellation percentages drive the only two progress indicators; absolute request counts never become progress percentages. Inverse cancellation trends retain their existing favorable/unfavorable interpretation. Historical availability remains N/A where the existing reporting data has no reliable snapshot.

The existing reporting-period component is reused with a calendar icon and analytics-scoped styling. The selected range appears once below the header; the lengthy existing calculation explanation and comparison dates are available through a keyboard-accessible information tooltip with Escape dismissal. All existing language and theme persistence is preserved.

Changes: `src/components/analytics/kpi-overview.tsx`, `kpi-overview.css`, `calculation-info.tsx`, the upper portion of `dashboard.tsx`, analytics-only Shell props in `src/components/platform/management-screen.tsx`, and new localized keys in `src/lib/analytics-copy.ts`. Test coverage: `scripts/test-kpi-visual.ts`, guarded to the existing isolated `dispech_analytics_e2e` database.

No reporting query, financial calculation, schema, authorization policy, chart implementation, statistical table, booking interface, driver interface or public page is modified. The dashboard source from the existing data-quality notice through all charts/tables is byte-for-byte unchanged.

Browser verification covers Georgian/English/Russian, light/dark, and widths 1920/1440/1280/1024/820/390. It checks real KPI values against the existing exact GEL formatter, exact accent tokens, consistent dimensions, responsive grids, no overflow, meaningful rate bars, accessible tooltip dismissal, working reporting-period navigation and honest empty comparisons. Screenshots: `/tmp/dispech-kpi-ui`.

Final verification: the production build, application/CLI TypeScript checks, ESLint and all 50 unit tests passed. The final browser suite passed all 36 language/theme/viewport combinations, including real monetary values, exact accents, equal card dimensions, keyboard and click/touch tooltip activation, period switching, empty states and no horizontal overflow. Desktop, tablet and phone screenshots were inspected in both themes. The final preview is running on port 3100. No application database records were modified.
