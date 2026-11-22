# Relay 12 — Claude result: storefront and account

**Status: SOURCE_READY**

Source and fixtures are written under `design-lab/`. Evidence is in `design-lab/evidence/claude-session-r12/`. No changes were made to manifests, lockfiles, API, migrations, OpenAPI, catalogue publication or `STATUS.md`. The orders, check-in, checkout and microscope engine are unchanged apart from the documented label and allowlist additions below.

Every web check ran in Claude's esbuild SPA harness (`entry12.tsx` → `public12`, port 4794), not a Next build. Host and Android checks are listed under **NOT RUN — delegated to Codex**.

## 1. What changed

### Shared (`shared/src/`)
| File | Change |
|---|---|
| `storefront/tests.ts` (new) | Presentation fixture for the six report families: Gut, Skin, Vaginal, Infant, Pet, Protein. Holds the approved report-palette accents, kit options (Pet: Dog kit / Cat kit), feature icons, how-it-works steps, specimen/timing ("To be confirmed"), and sample state (Gut: synthetic; others: unavailable). Exports `buildStorefrontTests`, `findStorefrontTest`, `isPreviewTestId`, `isPurchasable` and `syntheticSample`. Preview ids are `preview-<family>`. |
| `storefront/site.ts` (new) | Menu destination registry. About us, Science, Blog and Help & FAQs are unpublished, so they are not shown. Also: footer config (Rate us; social slots off with null URLs; map hidden), `validSocialUrl` (https only, host allowlist, no bare root, no credentials), the `footerMap` provider allowlist, and `accountInitials`. |
| `storefront/account.ts` (new) | `accountNextAction` (priority: check order → finish checkout → view latest order → book first kit) and the `DASHBOARD_SECTIONS` registry, with Tests and Reports marked not connected. |
| `cart/intent.ts` | The return allowlist adds `/account` and `/account/(progress\|log\|reports\|tests)` on web, and `/account` on Android. |
| `catalog/visibility.ts` | Adds the `test.sample_report` key (default shown). |

### Website (`web/`)
- **Navbar** (`SiteHeader.tsx`)
  - The bar shows the logo, **Tests · Products · Book a kit · Sign in · Menu**. Signed-in customers see an initials avatar (aria-label "Account" → `/account`) in place of Sign in.
  - The cart count is now on the Menu button ("Menu, cart, N items"). The header cart icon and the Display button moved into the Menu.
  - The Menu has grouped sections: Shop (+Cart), Learn (+Experts only when enabled), Your account, and Display.
  - Under 760 px the header uses two rows.
  - Blended header, hide/reappear, Escape with focus return, and reduced motion are preserved.
- **Experts hidden by default** (`lib/trust/visibility.ts`, `useTrust.ts`, `app/experts/page.tsx`)
  - `home.experts` and `experts.directory` now default to false.
  - A `?show=` review override exists, but `?hide=` always wins.
  - `/experts` returns `notFound()` unless shown.
- **Home** (`HomeContent.tsx`, `PanelArt.tsx`)
  - The magnifying-glass scene is unchanged.
  - Two equal cards, **Explore tests** and **Shop products**, with no arrows.
  - Book a kit and How it works stay in the hero.
  - Section order: testing steps → (optional Experts) → Testimonials → FAQs → microbe knowledge entry.
- **Catalogue** (`TestsList.tsx`, `TestDetail.tsx`, `TestFeatures.tsx`, `KitMedia.tsx`, `CatalogContext.tsx`)
  - Six equal cards, each with an image slot and a branded accent fallback, plus labelled original SVG feature icons.
  - A preview note is shown.
  - The `previewTests` flag is on with the fixture source and is set with `?testPreview=six|off`.
  - Test detail has these sections:
    - kit choice (radio fieldset) or a single kit summary
    - What's in the kit
    - How this test works
    - Who it's for and timing
    - a sample slot
    - a "See all tests" exit
  - Preview-only tests show "Not on sale yet" and have **no add control**.
- **Sample viewer** (`tests/[id]/sample/page.tsx`, `SampleReportView.tsx`, `public/samples/gut-sample-synthetic.pdf`)
  - The Gut PDF is a 2-page **synthetic** sample, labelled SYNTHETIC on every page. It was generated with `make_sample_pdf.py` (reportlab, HankenGrotesk from the repo's mobile fonts).
  - It contains no data from any private report PDF.
  - The other five families show an "unavailable" page.
  - Every page links back to the test and to Tests.
- **Add to cart**: `AddToCart.tsx` adds a `label` prop; test detail uses "Add kit to cart". Book a kit leads to `/tests`.
- **Account**
  - New `/account` Dashboard: one next action, plus links to Your orders, Your tests, Reports, Daily log and Progress.
  - New `/account/tests`. `/account/reports` is now an AccountPage with a "Not connected yet" note and "Back to Dashboard".
  - `AccountNav` has 6 entries.
  - Order confirmation, sign-in returns and order history are unchanged.
- **Footer** (`SiteFooter.tsx`)
  - Rate us link → `/rate-us`, a labelled DemoStub with no form and with exits.
  - Social links render only when `validSocialUrl` passes; none are configured.
  - The map iframe renders only when `footerMap()` passes; it is hidden by default, so no map provider is initialized.
  - The logo height changed from 28 to 31 px (≈142 px wide, at or above the 140 px minimum).

### Android (`mobile/`)
- **Header and Account**
  - `HeaderAccount.tsx` shows initials or a person icon (label "Account") → `/account`.
  - New `app/account.tsx` (Dashboard with next action, a direct **Your orders** entry, and section links) and `app/account-tests.tsx`.
- **Explore**: order is Tests, Products, Learn, with Tests as the default. Compact Home and existing tabs are kept.
- **Catalogue**
  - `TestsSection` uses `buildStorefrontTests`, with equal-height cards and accent fallbacks.
  - `catalog/test/[id].tsx` follows the web order and handles preview-only tests.
  - New `catalog/sample/[id].tsx` has its own BackHandler for cold links.
  - Settings has "Six-test preview" chips (auto/six/off).
- **Navigation**: `_layout.tsx` adds Stack screens; `navigation/back.ts` adds `account → /` and `account-tests → /account`.

## 2. Checks run (actual results)

| Check | Command | Result |
|---|---|---|
| Storefront unit tests | esbuild bundle of `storefront_tests.ts` → node | **12/12 pass** |
| Shared regression suites | same method | orders 17/17, checkout 15/15, cart 16/16, daily 14/14, daily_r6 7/7, catalog 6/6 |
| Strict shared typecheck | `tsc -p tsc_shared.json` | rc=0, 0 lines |
| Loose web/mobile typecheck | `tsc -p webcheck`, `tsc -p mobilecheck` | No errors beyond the known stub artefacts (TS2347/2709/2307, SecureStoreOptions, globals.css, KnowledgeProvider/CardRail, TrustCards) |
| Relay 12 browser check | `python3 check_web12.py http://127.0.0.1:4794` | rc=0; **all 21 error buckets empty**; 0 px horizontal overflow in every layout (light/dark × 390/1440/390 @200 % text) |
| Keyboard path to add | `python3 kb_r12.py` | 9 Tabs: Skip → logo → Tests → Products → Book a kit → Account → Menu → All tests → **Add kit to cart**. Enter adds; focus moves to `add-status`; cart stepper names intact |

### What `check_web12` verified
- **Navbar**
  - 5 bar items at 1440 and 390; at 390 the two-row header is 135 px; logo 147 px.
  - Menu groups present; Escape closes and restores focus to Menu.
  - Header hides on scroll down and reappears on scroll up.
  - Signed-in shows "AF" → `/account`; the Menu label carries the cart count.
  - The Experts menu entry appears only with `?show=experts.directory`.
- **Home**
  - Two equal cards (508×180 desktop; 350×264 stacked at 390); no arrows.
  - Order: how-it-works → testimonials → FAQ → meet-microbes.
  - Experts hidden by default and shown with `?show=home.experts`.
  - Reduced motion: magnifier runway 0, no float.
- **Tests**
  - Six equal cards (248×481 desktop; 350×534 at 390). Gut shows ₹2,499; the other five show "Not on sale yet".
  - All six detail exits work by browser Back (scroll position restored) and by the "All tests" link.
  - Direct entry to all six ids works; an unknown id lands on `/tests`.
  - `?testPreview=off` shows the connected catalogue only (Gut).
  - Preview details have no add button. Book a kit → `/tests`.
- **Kit choice**: Pet Dog/Cat radio changes with the arrow keys.
- **Sample**
  - Gut "View sample report" opens the viewer; PDF returns 200 `application/pdf`.
  - Unavailable pages for the other five work; all back routes work.
  - `?hide=test.sample_report` removes the slot.
- **Account**
  - Guest → Sign in → returns to `/account`.
  - Next action by state: first use "Book your first kit"; cart present "Finish your order"; after a sandbox order "Your latest order" → order page → Back returns to `/account`.
  - Your tests and Reports show "Not connected yet" plus Back to Dashboard. Checked with Ben at 390.
- **Footer**
  - Rate us page has no form and has exits.
  - No social links and no map element or iframe are rendered; no map request is made.
  - Logo 142 px.
- **Hidden defaults**: `/experts` returns 404 with a Home link.
- **Targets**: only the logo link (32 px high) and inline text links are below 44 px.

Screenshots are in `evidence/claude-session-r12/shots/` (42 PNG): nav, menu, home, cards, tests, pet, detail, sample, account, footer and rate-us, in light/dark at 390/1440 and 390 @200 %.

## 3. Regression runs against R11 evidence (same harness, public12)

| Suite | Differences | Assessment |
|---|---|---|
| `check_web10.py` (checkout) | **0** | Sandbox checkout unchanged |
| `check_web11.py` (orders) | 14 | Expected: `headerCart` is null (cart moved into Menu by spec); AccountNav has 6 entries; random order-reference tails |
| `check_web9_r12.py` (adapted) | 7 | Expected: 6 test cards; "Account" header label; brokenmedia `img:true` is a harness artefact (the selector matches the fallback logo `<img>`). Keyboard `tabs_to_add=30` came from the old script matching the label "Add to cart"; re-run with the new label in `kb_r12.py` gives 9 Tabs, a working add, and focus on `add-status` |
| `check_web8_r12.py` (adapted, `?show` for experts) | 98 | Position offsets from the taller header and new section order; experts links carry `?show`; one motion-opacity timing sample. No functional loss |
| `check_web7_r12.py` (adapted) | 10 | Expected: 6 cards; new detail sections; new `test.sample_report` key |

The original web7/8/9 scripts fail on `.header-cart`, `.catalog-row` and default-visible Experts, all of which the Relay 12 spec changed. The `_r12` copies adapt only those selectors and defaults.

## 4. NOT RUN — delegated to Codex
- Workspace typecheck and lint, Next production build, Expo/EAS build (dependencies and lockfiles are Codex-owned).
- Real Next routing for `/experts` `notFound()`, `/tests/[id]/sample` and `/account*` (the harness emulates them).
- Connected catalogue plus connected cart with `testPreview=six`: confirm preview ids never reach the cart API. The UI renders no add control and `isPurchasable` is false, but connected-mode network behaviour is unverified.
- **Android:**
  - rendering of Explore (Tests default), the test cards, test detail, sample and Account
  - system Back from `account`, `account-tests`, `catalog/test/[id]` and `catalog/sample/[id]`
  - cold-start deep links to the same four routes
  - the HeaderAccount initials
  - TalkBack and 200 % font scale
- Host-level visual review of the synthetic sample PDF on the target devices.

## 5. Contract gaps (no routes invented)
1. `TestType.domain` allows only `gut | skin | vaginal`. Infant, Pet and Protein have no domain value. There are also no fields for kit options, feature list, how-it-works steps, specimen, turnaround or sample asset. All of these live in `shared/src/storefront/tests.ts` as presentation fixture data until the contract carries them.
2. There are no endpoints for account **tests** (kit registration/status) or **reports**. Both sections are labelled "Not connected yet".
3. There is no section-visibility registry API. Keys used client-side: `home.experts`, `experts.directory`, `test.sample_report`, the footer config (social slots, map) and menu destinations.
4. There is no approved public sample PDF. Only the labelled synthetic Gut sample ships; the other families show "unavailable".
5. The `?show=` and `?testPreview=` review overrides should be stripped or ignored in production builds. This is a release-gate decision for Codex and the owner.

## 6. Notes for review
- The Experts defaults were flipped to hidden, as the task required. Review links need `?show=home.experts,experts.directory`.
- Header cart icon removed; the cart lives in the Menu, with its count on the Menu button.
- Footer logo size corrected to meet the 140 px minimum.
- Android Explore now opens on Tests.
- Feature icons are original simple SVG glyphs. No assets from `clovia-editable-source/` or `duolingo-editable-source/` were used. Private report PDFs were not read, used or shared.
