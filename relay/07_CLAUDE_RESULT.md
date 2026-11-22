# Relay 07 — Claude result

**Status: SOURCE_READY**

The web and Android catalogue for Tests and Products is written in source under `design-lab/`. It includes:

- lists and direct detail routes
- a hover preview and a manual product gallery
- loading, empty, error-with-retry and unavailable states
- two independent section-visibility keys
- one shared, typed data source with an explicit fixture

**What was tested:** the web pages ran in Claude's cloud harness (headless Chrome with software rendering) against the fixture source, and the shared catalogue logic ran under Node.

**What was not tested:** the Android screens were not rendered. There is no Expo, emulator or React Native types in this session; the Android files were syntax-parsed and loosely type-checked against the shared API only. No connected endpoint was called.

**Files I did not touch:** the supplied fixture, manifests, lockfiles, backend, OpenAPI, planning docs and Codex evidence.

| Check | State |
|---|---|
| Shared catalogue logic: price formatting, fixture scenarios, visibility, HTTP adapter, source selection | **RUN — 6/6 pass** (`catalog_tests.json`) |
| Web catalogue walkthrough, states, visibility, keyboard, galleries, 390/1440 × light/dark | **RUN — pass** (`web7_results.json`, 16 screenshots, `video/r7_gallery.mp4`) |
| Gutter microbes vs catalogue column at 1100, 1280, 1440 and 1920 px | **RUN — 0 overlaps** (`ambient7.json`) |
| Homepage regression (microscope, hit-test, knowledge cards, reduced motion, overflow, ambient) | **RUN — pass**, 0 page errors (`r2_regression.json`) |
| `tsc` on `@rb-lab/shared` (local TypeScript 7.0.2) | RUN — pass |
| Android files: esbuild parse + loose type-check against shared types | RUN — pass. Not a substitute for `npm run typecheck` |
| Workspace `typecheck`, `lint` and `web:build` (Next 15.5) | **NOT RUN — delegated to Codex** |
| Connected catalogue endpoints (`/v1/catalog/*`) | **NOT RUN — delegated to Codex** (adapter covered by mocked-fetch test) |
| Android walkthrough at standard and 200 % text, TalkBack labels, Android Back | **NOT RUN — delegated to Codex** |
| Real-GPU browser pass | **NOT RUN — delegated to Codex** |

---

## 1. What was built

### Shared — `design-lab/shared/src/catalog/` (new)

| File | Purpose |
|---|---|
| `types.ts` | `TestType`, `Product`, `Sku`, `Media`, `CatalogList<T>`, `CatalogDetail<T>`, copied field-for-field from `18_OPENAPI.yaml`. The generated client has no catalogue routes yet (gap 1). |
| `source.ts` | **One typed `CatalogSource` interface**: `listTests`, `getTest(id)`, `listProducts`, `getProduct(slug)`. Details return `null` for 404. Errors are a typed `CatalogError` (`network` / `unavailable`). Also holds the shared `PREVIEW_LABEL` and the pilot purchase note. |
| `fixture.ts` | Reads the **Codex-supplied `catalog-fixture.json` unchanged**. Explicit review scenarios: <br>• `sample` (default) <br>• `gallery`: adds two original, labelled synthetic products, one with three images and one with one image <br>• `empty` <br>• `slow` (2.5 s) <br>• `error` <br>• `flaky`: the first read fails and the retry succeeds |
| `http.ts` | Connected adapter for the public GET routes. No auth header. Unwraps `{data}`; 404 → `null`; network → `network`; other failures → `unavailable`. |
| `visibility.ts` | Stable section keys and the **one checked-in configuration**; `visibleSections()` filters before rendering. |
| `detail.ts` | Detail section order shared by web and Android, default SKU (the first available one), "From" price. |
| `format.ts` | `formatINR` with Indian digit grouping and no `Intl`: ₹2,499 · ₹199 · ₹1,24,999 · ₹199.50. `spokenINR` gives the screen-reader wording. |
| `config.ts` | `selectCatalogSource`: the fixture by default; the connected adapter only when the build sets `*_RB_CATALOG_SOURCE=api` and an API base. |

### Web

| Route / file | Behaviour |
|---|---|
| `/tests` | Compact rows: title, domain and specimen, price. Preview label. Cross-link to Products. |
| `/tests/[id]` | Back link, domain eyebrow, title, preview label, price, specimen, pilot booking note. Then, in the order from plan 36: **About this test** (key `test.description`) and **Specimen and eligibility**. Unknown ID → "This test isn’t available" with a link back. |
| `/products` | Cards with media reserved at 4:3, size count, an "available sizes" note and price. The whole card is one link. |
| `/products/[slug]` | Manual gallery (or brand fallback), title, preview label, price for the selected available size, size radios (the unavailable size is disabled and labelled **Unavailable**), pilot note, **About this product** (key `product.description`). Unknown slug → not-available page. |
| `components/catalog/ProductMedia.tsx` | **Card hover preview:** starts after a 350 ms intentional mouse hover, with a 450 ms crossfade every 1.4 s. Only one card animates at a time. It stops and resets to the cover on leave, offscreen, window blur or hidden tab, an open dialog, Pause, reduced motion or unmount. Extra images load only on first hover. Touch and keyboard never autoplay. <br>**Detail gallery:** previous/next buttons, thumbnails marked `aria-current`, arrow keys, touch swipe and an "Image n of m" live counter. A single image shows no controls. **No media** → brand-lockup fallback labelled "… — no image yet". |
| Shell | Same site header and footer. The quiet gutter microbes are kept: the column is capped at 860 px so they stay clear of it from 1100 px up. The homepage **Book a kit** link still goes to `/tests`. |

### Android

| File | Behaviour |
|---|---|
| `app/(tabs)/explore.tsx` | **One section at a time**, chosen with a compact selector: **Learn** (the full knowledge library), **Tests**, **Products**. Home's shortcuts still work: `section=learn` opens Learn, and `section=catalogue` (or `tests`) opens Tests. Tab count unchanged. |
| `src/components/catalog.tsx` | Compact list rows (64 dp minimum, wrap under large text, one TalkBack label per row including the spoken price). Preview label, error-with-retry, empty and loading states. Manual gallery: paging swipe, **Previous image / Next image** buttons, "n of m", numbered thumbnail buttons; no autoplay; animation off under reduced motion. Brand fallback. Size radios (`accessibilityState: checked/disabled`; the unavailable size reads "unavailable"). |
| `app/catalog/test/[id].tsx`, `app/catalog/product/[slug].tsx` | Each detail is its own stack screen with a "‹ Tests" / "‹ Products" back row. **Android Back returns to Explore with the same section selected**, because Explore's state stays alive under the stack. Same section order and visibility filtering as web. |
| `src/data/CatalogProvider.tsx` | Picks the source (fixture by default; `EXPO_PUBLIC_RB_CATALOG_SOURCE=api` plus the API base to connect). Holds the reviewer-only scenario and hidden-section overrides for the session. |
| `app/settings.tsx` | Reviewer tools (shown only when reviewer mode is on): catalogue scenario chips and **Hide Test detail · description** / **Hide Product detail · description** switches. Codex's and earlier relays' content is kept. |
| `app/_layout.tsx` | Adds the catalogue provider and the two stack routes. |

**Original assets:** `web/public/catalog-preview/` and `mobile/assets/catalog-preview/` hold `pouch-1..3.png` and `single-1.png`, about 10 kB each. They are abstract shapes in the Rhythm Biome palette, each labelled "SYNTHETIC PREVIEW · n of m", generated for this project. Provenance is in `ASSETS.md`. No reference assets were used.

---

## 2. Section visibility keys

| Key | Name | Screens | Default |
|---|---|---|---|
| `test.description` | Test detail · description | web `/tests/[id]`, Android test detail | shown |
| `product.description` | Product detail · description | web `/products/[slug]`, Android product detail | shown |

Defaults live in `shared/src/catalog/visibility.ts` (`CATALOG_VISIBILITY`). These sections are always shown: title, price, preview label, specimen and eligibility, variants, purchase note and navigation. Review overrides are `?hide=` on web and Reviewer tools on Android. Overrides never grant data access. Unknown keys are ignored.

**Hide/show checks (web harness):**

| Case | Sections rendered | Gap after the pilot note |
|---|---|---|
| Test detail, default | `test.description`, `specimen` | 28 px |
| Test detail, `hide=test.description` | `specimen` only | **28 px** (same spacing, no empty heading) |
| Product detail with `hide=test.description` | `product.description` (unaffected) | 28 px |
| Product detail, `hide=product.description` | none (no heading, no section) | — |
| Test detail with `hide=product.description` | `test.description`, `specimen` (unaffected) | 28 px |
| Back to the list with a section hidden | `/tests?hide=test.description`, the override carries over, and reopening keeps it hidden | — |

The shared tests also confirm that the config file alone (`test.description: false`) filters the same way.

---

## 3. Web walkthrough results (fixture)

| Acceptance item | Observed |
|---|---|
| Browse → detail → return | Tests: row → `/tests/a000…0001` → browser Back → `/tests`. Products: card → `/products/sample-storage-pouch` → "All products" → `/products`. |
| Direct URLs | Valid test ID → "Gut microbiome kit"; unknown ID → "This test isn’t available"; valid slug → "Sample storage pouch"; unknown slug → "This product isn’t available". |
| Prices | Test **₹2,499**. Available SKU **₹199** (Small, selected by default). Large shows "Unavailable", disabled. Arrow keys skip the unavailable size. In the gallery scenario, the next size updates the price (₹349). |
| States | `slow`: skeleton with `aria-busy`, then rows. `empty`: "No products are published yet." `error`: alert with **Try again**, still failing on retry. `flaky`: retry recovers. Unpublished detail → not-available page. |
| Media fallback | The empty-media product shows the brand fallback on its card and detail, with no gallery controls. |
| Preview label | "Preview · sample items and prices" on both lists and both details. The pilot booking note appears on both details. |
| Fixture controls kept out of navigation | Links outside the catalogue carrying `catalog=`/`hide=`: **0**. |
| Keyboard and focus | Rows get a 3 px solid focus outline; Enter opens the detail. Arrow keys move through the size radios. Gallery arrow keys change the image. |
| Hover preview | No change before the intent delay. After about 1.9 s, image 2 and `running`. Card geometry is identical while running. Leaving resets to the cover. After rapid hover across three cards, only the last settled card runs. **Clicking the card mid-sequence opens the detail.** These each stop the preview: Pause (and no start while paused), window blur, scrolling offscreen. Under reduced motion it never starts. A single-image card mounts one image and never runs. |
| Detail gallery | Next → 2; previous twice wraps to 3; thumbnail → 2 (`aria-current`); ArrowRight → 3; counter "Image 3 of 3"; touch swipe left → 1; the active image's alt text is exposed. Single image → 0 controls. |
| Layout | Horizontal overflow **0 px** on all four catalogue pages at 390 and 1440 px in light and dark (16 screenshots in `shots/`). |
| Homepage | Header and hero **Book a kit** → `/tests` and the list loads. The microscope runs (80 organisms) with no errors. The Relay 02 regression passes. |

---

## 4. Contract and schema gaps (for Codex)

1. **The generated `@rb/api-client` has no `/v1/catalog/*` routes or schemas.** The UI uses types copied field-for-field from `18_OPENAPI.yaml` (`shared/src/catalog/types.ts`). After regeneration, swap them for `components['schemas'][…]`; nothing else changes.
2. **`TestType` lacks the later test-detail modules** listed in plans 35/36: kit contents, collection/return steps, turnaround, sample report and FAQ. Only the description, specimen and eligibility are rendered. The section order is ready for the others.
3. **No server-side 404 status on web.** Details are read client-side through the source, so an unknown URL shows the not-available page with HTTP 200. True 404 responses need a server-side read in the Next route once the connected source exists.
4. **`Product` has no format/size grouping beyond `Sku.format` and `size_label`,** and no usage, ingredients or safety fields. The picker lists SKUs by `size_label` and shows `format` beside it.
5. **No published/visibility layout read yet.** The section configuration is checked in as plan 35 asks. Codex can serve it later through the versioned layout read without changing the renderers.
6. **Shared `tsconfig.json` has no `resolveJsonModule`.** `shared/src/catalog/fixture.ts` imports the supplied JSON. Web and Expo already allow JSON imports, but a standalone `tsc` on shared with TS 5.9 may need `"resolveJsonModule": true` (Codex-owned config).

## 5. Requested config (no new dependencies)

- **Connect the web catalogue:** `NEXT_PUBLIC_RB_CATALOG_SOURCE=api` plus `NEXT_PUBLIC_RB_API_BASE`.
- **Connect the Android catalogue:** `EXPO_PUBLIC_RB_CATALOG_SOURCE=api` plus `EXPO_PUBLIC_RB_API_BASE`.
- **Default:** without these, both clients use the fixture.
- **CORS:** catalogue reads are unauthenticated GETs from `http://localhost:3210`.

---

## 6. Changed files (all under `design-lab/`)

**New**

- `shared/src/catalog/{types,source,fixture,http,visibility,detail,format,config,index}.ts`
- `web/components/catalog/{CatalogContext,CatalogShell,CatalogBits,ProductMedia,TestsList,TestDetail,ProductsList,ProductDetail}.tsx`
- `web/app/tests/[id]/page.tsx`, `web/app/products/[slug]/page.tsx`
- `web/public/catalog-preview/{pouch-1,pouch-2,pouch-3,single-1}.png`
- `mobile/src/components/catalog.tsx`, `mobile/src/data/CatalogProvider.tsx`
- `mobile/app/catalog/test/[id].tsx`, `mobile/app/catalog/product/[slug].tsx`
- `mobile/assets/catalog-preview/{pouch-1,pouch-2,pouch-3,single-1}.png`
- `evidence/claude-session-r7/**`

**Modified**

- `shared/src/index.ts` (exports `catalog`)
- `web/app/tests/page.tsx`, `web/app/products/page.tsx` (placeholders replaced)
- `web/app/globals.css` (catalogue styles appended)
- `mobile/app/(tabs)/explore.tsx`
- `mobile/app/_layout.tsx`
- `mobile/app/settings.tsx`
- `README.md`
- `ASSETS.md`

**Kept as on the host:** Codex's draft-base-revision fix in `DailyCheckIn.tsx`, the web `account/log` page and the HomeContent copy were synced in before starting and left untouched.

## 7. Review instructions

**Web**

- `/tests` and `/products` from the header, the footer or **Book a kit**.
- Fixture scenarios (append to any catalogue URL; the params carry over between catalogue pages):

  | Param | Shows |
  |---|---|
  | `?catalog=gallery` | multi-image and single-image cards |
  | `?catalog=slow` | loading state |
  | `?catalog=empty` | empty lists |
  | `?catalog=error` | read failure with retry |
  | `?catalog=flaky` | retry recovers |

- Visibility: `?hide=test.description` or `?hide=product.description`.

**Android**

1. Home → Explore tests → Tests. Open the kit, then press Back: you should land on Tests again.
2. Products → pouch: Small ₹199, Large Unavailable, brand fallback.
3. Profile → Reviewer tools → Reviewer mode → scenario `gallery` for the swipeable three-image product, `error` for retry, and the Hide switches for each description.
4. Repeat at the largest system font and with TalkBack.

**Scripts:** `evidence/claude-session-r7/scripts/` contains `check_web7.py` (with its SPA harness) and `catalog_tests.ts`.

**Stopped at source handoff.**
