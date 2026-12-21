# UI refinement

Current runtime behavior is described in [Unified workspace cleanup](unified-workspace.md). Earlier demo-mode/reset descriptions below are historical and have been superseded.


The existing layout, navigation, navy/orange identity and business behavior are preserved. A presentation-only stylesheet refines spacing, heading weights, numeric alignment, card edges, form dimensions, button states and focus rings. Light-mode primary buttons use a slightly deeper orange to improve white-label contrast. Hidden mobile-sidebar shadows and tablet-logo clipping were corrected. Reduced-motion preferences disable transitions.

## Header preferences

A typed React component provides matching compact controls with local vector flags for Georgian, English and Russian, and Lucide Sun/Moon/Monitor icons for the existing light/dark/system modes. Menus include native language names, localized theme labels, selection backgrounds/checkmarks, chevron rotation, outside-click dismissal, Escape, arrow/Home/End keys, typeahead, focus restoration and normal Tab navigation. Inactive menus are inert and hidden from accessibility APIs. Triggers announce the selected value through accessible descriptions.

The original native selects remain hidden as compatibility hooks. Choosing an option dispatches their existing change events; the existing translation/theme scripts remain authoritative for switching and persistence. A DOM-state subscription synchronizes the React controls. The translation walker skips the React-owned preference subtree to avoid competing DOM updates. An inline initialization script reads the existing theme key before paint; it also handles unavailable storage without losing the system preference.

No backend, database schema, API endpoint, route or business service was changed. Verification uses navigation and preference interactions without submitting or resetting business records.

## Verification

- TypeScript and ESLint passed.
- Final production-mode run: all 15 selected frontend/navigation/responsive tests passed in 1.7 minutes. Nine tests cover the refinement directly, plus the existing navigation test and five viewport captures.
- Production build passed.
- Language/theme matrix: Georgian, English and Russian × light, dark and system × 1440, 1280, 1024, 768 and 390px.
- Keyboard, outside click, Escape, Tab, persisted preferences, live system appearance changes, deferred-script theme initialization and reduced motion checked in Chromium.
- Form/dialog and service-card tour in all three languages and both rendered palettes.
- Dropdown opening preserves heading position; target controls pass the 4.5:1 text-contrast check; the tested screens and dropdowns have no horizontal overflow.
- Screenshots: `docs/screenshots/refined-WIDTH-LANGUAGE-MODE.png` and `refined-form-LANGUAGE-MODE.png`.

Original reference images and clone-phase comparison metrics remain historical artifacts. Current visual regression compares `implementation-WIDTH.png` against the reviewed `refined-baseline-WIDTH.png` captures, with output in `refinement-comparison.json`. Run the five `responsive screenshot` Playwright tests before `pnpm test:visual`. Update the refined baselines only after intentional visual review. This verification is Chromium based, not a claim of exhaustive browser or assistive-technology certification.
