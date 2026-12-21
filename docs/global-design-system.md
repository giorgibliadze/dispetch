# Global dropdown and UI refinement

The existing layout, navigation, navy/orange identity, language flags, translations, routes and business handlers are preserved. This change adds a shared presentation layer for the workspace's selects, including controls generated dynamically by the existing screens.

## Components and design tokens

- `DropdownChevron`: one Lucide ChevronDown, 16px and 1.8 stroke, used in header menus and workspace dropdowns. The chevron rotates 180 degrees over 180ms while open. Native dropdown arrows are removed where this custom affordance is rendered; a matching SVG supplies the initial no-JavaScript/loading fallback.
- `WorkspaceSelects` and `select-registry`: progressive enhancement for existing single-select controls. Their original elements retain names, values, options, disabled/required constraints and form participation. Existing input/change handlers receive events from the original select. No application business renderer, backend, API or translation implementation is changed.
- Native multiple/expanded listboxes retain their original interaction model and have no misleading dropdown arrow.
- Shared tokens govern borders, backgrounds, input/control heights, radii, icon color, spacing, selected/hover states, menu shadows and 180ms motion. Toolbar/header controls stay compact; form selects align with 44px form fields. Narrow filters wrap to avoid crowding their text and arrows.

The registry observes newly rendered controls and translated option text. React-owned content reuses the existing localization exclusion, while the underlying native options remain available to the existing translation walker. Selection displays synchronize after filtering, clear/reset operations and view replacement. There are no additional data requests, packages or stored business data.

## Interaction and accessibility

Combobox/listbox semantics, selected-option checks, disabled options/groups, arrow/Home/End navigation, typeahead, Escape, Tab, outside dismissal and focus restoration are provided. Native required validation is retained; an invalid control focuses its visible trigger and announces the browser's validation message. Native FormData values and multiple selections are preserved.

Menus fit the viewport, flip above a control when needed, and follow scrolling/resizing. The browser Popover API places menus in the top layer, including above modal dialogs and clipping cards. A fixed-position fallback is provided when that API is unavailable. Closed menus are inert and hidden from accessibility APIs. Reduced-motion settings disable transitions. Header and workspace dropdowns share dismissal coordination so opening one closes the other.

## Surfaces inspected

Marketplace status/condition/sort filters; driver availability, sorting, order and review controls; authorization and identity selectors; notary order/service/time controls; tracking stage selection; payment method; booking order/driver controls; SOS condition; new/edit listing condition; administrator status dialogs; all role-specific sidebar views and header preferences.

## Verification approach

Browser checks cover selection/filtering/sorting, values across DOM replacement, clear behavior, native constraints, disabled/grouped options, FormData and a native multiple-select fixture. Inventory checks open the dropdowns in every customer, driver, administrator and terminal view, including accessible modals. Additional checks cover Georgian/English/Russian and light/dark palettes at desktop, tablet and mobile widths, measuring arrow alignment, text separation, menu bounds and page overflow. Existing language/theme tests also cover 1280px/1024px, system mode, persistence and reduced motion.

Business records are checked against a read-only pre-change snapshot. No business record is submitted, reset or deleted by these verification flows. Role-specific UI tests intercept read-only session metadata; they do not change database roles. Current verification is Chromium-based and does not claim exhaustive assistive-technology/browser certification.

## Verified implementation checks

TypeScript, ESLint and the production build passed. All 12 existing unit/runtime-boundary tests passed. The read-only record check confirms that listings, drivers, offers, authorizations and workspace aggregates match their pre-change snapshot. No backend, API, Prisma schema, database logic, route, translation dictionary or dependency changes were required.

Screenshots for the new form treatment are saved as `design-system-form-WIDTH-LANGUAGE-MODE.png`. The current visual regression baselines are `design-system-baseline-WIDTH.png`; older unified/refinement captures are retained as historical artifacts. Run the responsive screenshot tests before `pnpm test:visual`. Final production-browser results are recorded below after completion.

Final production verification: **33 Playwright tests passed in 7.0 minutes**. This includes all dropdown inventory checks, localized light/dark service-surface audits at 1440/768/390px, header/theme matrix checks at 1440/1280/1024/768/390px, native FormData/validation/multiple-selection checks, and the existing navigation/persistence/runtime-boundary regressions. The production server remains available at http://localhost:3100.
