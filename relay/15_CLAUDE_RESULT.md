# Relay 15 — Claude result: lightweight public web and search foundation

**Status: SOURCE_READY**

All source is under `design-lab/web/`. Evidence is in `design-lab/evidence/claude-session-r15/`.

Nothing outside that scope was touched:
- No changes to manifests, lockfiles, backend, API, OpenAPI, the generated client, Android, Admin Hub implementation or `STATUS.md`.
- No routes or endpoints were invented. Server reads use the existing public catalogue and visibility adapters only.
- No new SDK or dependency.

**Most important findings**
1. **[Verified, real Next R14 build]** Before this relay, `/tests` and `/products` sent only an h1 and a loading skeleton with JavaScript off. Every page shared one generic description. The pilot build was already noindex.
2. **[Verified, fixture SSR harness]** After this relay, Tests, Products and the test/product detail pages render their cards, prices, primary actions and return links in HTML, with distinct titles and descriptions. Hydration of that HTML with the same data produced **0 mismatches**.
3. **[Measured, real Next R14 build with fonts patched]** Switching the brand fonts to WOFF2 and no longer preloading the data face cuts the mobile first visit from **415 KB to 365 KB on Home (−12 %)**. Repeat visits are unchanged at about 1.3 KB.
4. **[Owner decision needed]** The WOFF2 files are a lossless container conversion of the supplied OFL fonts. The glyphs are verified identical. IBM Plex Mono carries the Reserved Font Name "Plex". I believe [Likely] that a lossless format conversion is not a "Modified Version" under OFL 1.1, but please acknowledge it, or revert `layout.tsx` to the TTFs (a one-line change).
5. **[NOT RUN]** A release-like `next build` / `next start` of the Relay 15 source cannot run in this session (no Next install, no network). The Relay 15 measurement and the real-Next metadata checks are delegated to Codex (§6).

## 1. What changed

### Metadata and search (`web/lib/seo.ts`, new)
| Piece | Behaviour |
|---|---|
| `PAGE_COPY` | Distinct title and description for Home, Tests and Products, matching what each page shows (table below) |
| `testMetadata` / `productMetadata` | The title comes from the public record. The description is the record's description, or, when the description section is hidden, a composed line built only from title and price. **Preview** gets "Test preview — Rhythm Biome" and **missing** gets "Test not available — Rhythm Biome"; both are always noindex |
| `indexingAllowed` | True only when **all** of these hold: `RB_SEARCH_INDEXING=allow`, `RB_PUBLIC_ORIGIN` is an approved https origin, and the catalogue is connected to the API |
| `approvedOrigin` | https only; no path, query, hash or credentials; refuses localhost, 127.*, .local, .test, .example, example.com, .invalid and .localhost |
| `publicPage` | Adds a canonical and og:url only when indexing is allowed |
| `PRIVATE_METADATA` | Noindex/nofollow |

| Page | Title | Description |
|---|---|---|
| Home | Rhythm Biome — microbiome tests and daily check-ins | Rhythm Biome kits and daily check-ins help you understand your microbiome over time. Book a kit, or see how testing works. |
| Tests | Microbiome tests — Rhythm Biome | Compare Rhythm Biome microbiome tests. Each test has its own page with how it works and the kit it uses. |
| Products | Products — Rhythm Biome | Accessories and supplies sold separately from tests. Each product has its own page with sizes and prices. |

**Private routes:**
- New segment layouts export noindex for `account`, `orders`, `cart`, `checkout`, `sign-in`, `rate-us`, `experts` and `tests/[id]/sample`. `admin` already had one.
- `experts` is included because the directory is off by default. Remove that layout when the directory is approved for search.

**`app/robots.ts` and `app/sitemap.ts` (new):**
- While indexing is not allowed (every build today): robots says `Disallow: /` and the sitemap is empty.
- When allowed: robots allows `/`, disallows the private prefixes, and lists the sitemap and host. The sitemap lists `/`, `/tests`, `/products` and each published test and product from the same server reads.

**Root layout:** robots follows `indexingAllowed()`, so the synthetic build stays noindex/nofollow everywhere.

### Server-rendered public catalogue
- **`lib/serverCatalogue.ts` (new):** server reads through the **same** adapters the client uses. There is no second fetch path:
  - `createHttpCatalog` when connected, otherwise the fixture source.
  - Each read is wrapped in React `cache` and is failure-tolerant: a failed read falls back to the existing client fetch.
  - Preview ids never read the API.
  - `readHiddenDescriptions` reads the existing public visibility route. If that read fails, descriptions count as hidden, so a hidden description is never leaked into HTML or metadata.
- **`app/tests/page.tsx` and `app/products/page.tsx`:** async server pages with `revalidate = 300`. They pass `initial` to the existing `TestsList`/`ProductsList`. The "Back to home" link is kept.
- **Detail pages:**
  - `generateMetadata` uses the record.
  - The page passes `initial` to `TestDetail`/`ProductDetail`.
  - `lib/catalogueRoute.ts` is rewritten to take the read, so the not-found check and the render share one cached read.
- **`CatalogContext.useCatalogRead(read, deps, initial?)`:**
  - The seed is shown immediately and refreshed in the background.
  - A refresh error keeps the seed on screen.
  - The seed applies to the first read only, so a route change never shows stale data. It survives StrictMode's development re-run.
- **Unchanged:** booking wording ("Book a kit"), return links ("Back to home", "All tests", "All products") and the magnifying-glass Home experience.

### Small performance changes
| Change | Where | Effect |
|---|---|---|
| Brand fonts served as WOFF2: lossless, glyph-verified, reproducible (`app/fonts/README.md`) | `app/layout.tsx`, `app/fonts/*.woff2` | 184 → 134 KB of font on Home |
| IBM Plex Mono `preload: false` (used for prices and step numbers, not above-the-fold headings) | `app/layout.tsx` | Removes 2 preloads; on Home these drop from the critical path, and on Tests/Products the data face loads only when used |
| Product card cover `loading="lazy"` (below the fold on the list) | `ProductMedia.tsx` | Image deferred until near the viewport |

The TTFs and OFL licences are kept unchanged beside the WOFF2 files.

## 2. Production prerequisites for real indexing (not enabled)
All of the following must be true. Until then every page is noindex, robots disallows everything and the sitemap is empty.

| # | Prerequisite | Owner |
|---|---|---|
| 1 | Owner-approved public origin set as `RB_PUBLIC_ORIGIN=https://<origin>` (https, no path) | Owner |
| 2 | `RB_SEARCH_INDEXING=allow` set **only** on the production deployment | Owner / Codex |
| 3 | Catalogue connected: `NEXT_PUBLIC_RB_CATALOG_SOURCE=api` plus `NEXT_PUBLIC_RB_API_BASE` (fixture or synthetic content can never be indexed) | Codex |
| 4 | Public copy approved and sample/synthetic labels removed for published records | Owner |
| 5 | Search console verification and sitemap submission | Owner (follow-on, out of scope) |

Once these hold:
- Canonicals are `RB_PUBLIC_ORIGIN + path`.
- Detail pages for unpublished, preview or missing records stay noindex and are left out of the sitemap.

`seo_tests.ts` covers this behaviour with **8/8** fixture tests:
- origin gate
- the three-way indexing condition
- synthetic distinct titles, noindex and no canonical
- production canonical and og:url
- test detail (hidden description never used; preview and missing noindex)
- product detail
- private prefixes
- snippet trimming

## 3. JavaScript-off delivery
| Route | Real Next R14 build (before) | Relay 15 source, fixture SSR harness (after) |
|---|---|---|
| `/` | h1, lede, nav, Book a kit, How it works, generic description | Same content; Home title and description; 17 links |
| `/tests` | h1 and skeleton only | h1, lede, 6 cards (Gut plus 5 labelled previews) with detail links, Back to home; no skeleton |
| `/products` | h1 and skeleton only | h1, lede, pouch card with price and link, Back to home; no skeleton |
| `/tests/<gut>` | (dynamic; not in the static build) | h1, sections, price, Add kit to cart, All tests |
| `/tests/unknown` | — | "This test isn't available", All tests, noindex |
| `/products/sample-storage-pouch` | — | h1, price, Add to cart, reviews, All products |

All of these pages are noindex/nofollow with no canonical at 390 and 1440 px, light and dark (prefers-color-scheme works without JS). Screenshots are in `evidence/.../nojs/`.

**Still hydration-only (call-out):**
- Home "Meet the microbes" card list (`aria-busy` skeleton) and its knowledge card. The sentence pointing to them is visible without JS, so the cards may need a no-JS fallback or a wording change.
- The description bodies on test and product detail pages, until published visibility is known. They are withheld in HTML on purpose.
- The cart body, checkout, account, orders and the sign-in form behaviour. These are private and stay client-side.
- Admin Hub (out of scope).
- The magnifying-glass scene. Its static reduced-motion fallback is preserved.

## 4. Measurement
**Method:**
- Playwright Chromium 153 (`/usr/bin/google-chrome`, SwiftShader).
- CDP `Network.loadingFinished` `encodedDataLength` per request.
- First visit = fresh context. Repeat visit = same context, second navigation. 2.5 s settle for prefetches.
- Viewports: mobile-390 (DPR 3) and desktop-1440.

**Server:** `next_static_server.py` serves Codex's **real Relay 14 `next build` output** with:
- gzip
- `/_next/static` cached as `public, max-age=31536000, immutable`
- HTML with ETag/304

Loopback has no throttling, so the LCP values are noise-level and are not reported as results.

"After" is the same R14 build with **only the font change applied** by `scripts/project_fonts.py`. This is a projection, not a Relay 15 build.

**First visit, transfer (KB)**
| Route | Viewport | Before total | After total | Font before → after | JS | CSS | HTML | Images | RSC prefetch | Engine chunks |
|---|---|---|---|---|---|---|---|---|---|---|
| `/` | 390 | 415.1 | **365.2** | 183.9 (3) → 134.2 (3) | 191.8 | 14.2 | 11.4 | 5.3 | 7.6 | 3 (Home only, as designed) |
| `/tests` | 390 | 396.4 | **268.5** | 183.9 (3) → 56.2 (1) | 173.2 | 14.2 | 6.8 | 5.3 | 12.2 | 0 |
| `/products` | 390 | 396.4 | **268.5** | 183.9 (3) → 56.2 (1) | 173.2 | 14.2 | 6.8 | 5.3 | 12.2 | 0 |
| `/`, `/tests`, `/products` | 1440 | same totals as 390 | same | same | same | | | | | same |

**Repeat visit:** 1.3–1.4 KB on every route, before and after (HTML revalidation plus the RSC prefetch; everything else is served from cache).

**JS loaded before the load event:** Home 154.7 KB (390) / 174.2 KB (1440); Tests 146–158 KB; Products 143–162 KB. That is within the proposed ≤180 KB public-shell budget **on the R14 build**. Relay 15 adds no client modules, so it is expected to stay within budget, but this is **not measured**.

**How to read the Tests/Products "after" figure.** In the R14 build those pages show only a skeleton, so the data face is never requested. With Relay 15 the server-rendered prices will request IBM Plex Mono Regular (+38 KB) and possibly Medium (+39 KB). The expected Relay 15 first visit is therefore about **307–346 KB**, against 396 KB before [Likely]. The HTML grows by about 2–3 KB gzip (card markup plus a roughly 0.3 KB gzip seed in the RSC payload). The fixture SSR harness renders `/tests` at 5.5 KB gzip, against 6.6 KB for the R14 page with its full Next shell.

**Layout stability:**
- R14 desktop `/tests` and `/products` showed CLS 0.03 from the skeleton swap.
- The Relay 15 HTML no longer contains that skeleton.
- The CLS of a real Relay 15 build is **not measured**.

**Magnifying-glass engine (SPA harness, R15 source):** requested on `/` only. **Not** requested on `/tests`, `/products`, either detail page, `/cart`, `/checkout`, `/sign-in`, `/admin` or `/admin/catalogue/kits`. The real-Next baseline agrees: 3 engine chunks on Home, 0 elsewhere.

**Proposed, not done (needs owner approval):** a Latin subset of the fonts would cut font bytes further. Spec 27 requires owner-approved subsets, so I did not subset.

## 5. Verification (which checks used real Next and which used fixtures)
| Check | Basis | Result |
|---|---|---|
| Before baseline: HTML content, metadata, transfer, engine chunks | **Real Next** (Codex's R14 `.next` build) | Recorded in §3 and §4 |
| Font projection | **Real Next** R14 build, fonts patched | −49.7 KB first visit on every route |
| Metadata helper | Fixture unit tests (`seo_tests.ts`) | 8/8 |
| No-JS headings, nav, primary actions, cards, return links, noindex, no canonical; 7 public routes × 390/1440 × light/dark | **Fixture SSR harness**: the real page modules and `generateMetadata` under React 19 `renderToString`, with Next stubs | All pass. The only skeleton is the Home cards (hydration-only, called out) |
| Hydration of the SSR HTML with the same seeded data; 7 routes × 390/1440 | Fixture SSR harness plus `hydrateRoot` | 0 hydration or recoverable errors, 0 page errors, 0 horizontal overflow |
| Return links: ordinary path and direct entry (7 flows × 390/1440) | JS on: SPA harness. JS off: SSR harness with plain anchor clicks | 28/28 pass |
| Keyboard order (Home, Tests, Products) | SPA harness | Skip link → logo ("Rhythm Biome home") → Tests → Products → Book a kit → Sign in → Menu → page content; visible focus outline |
| Reduced motion (Home) | SPA harness | `reduce`: no canvas, 0 running animations, 6 cards. Default: canvas plus 12 animations |
| Engine not loaded on shop/admin | SPA harness, plus real Next for Tests and Products | Confirmed |
| Catalogue and storefront regression: `check_web7_r12`, `8_r12`, `9_r12`, `12` | SPA harness, same scripts run against the R14 and R15 builds and compared | Only volatile differences (order ids and times, one animation opacity sample) |
| Admin inventory regression: `check_web14` | SPA harness | Passes; the failure entries are the script's intentional fault injections |
| Shared suites | Node | storefront 12/12, cart 16/16, catalog 6/6, checkout 15/15, daily 14/14, orders 17/17, publishing 17/17, inventory 11/11 |
| Type check | `tsc`, strict shared plus loose web with stubs | Shared: 0 errors. Web: only the known stub artefacts (TS2307/2347/2694/2709/2315 and similar); none in the new code paths |

## 6. NOT RUN — delegated to Codex
1. **`next build` and `next start` of the Relay 15 source**, then:
   ```sh
   python3 evidence/claude-session-r15/scripts/measure.py http://127.0.0.1:<port> r15-release <out.json> / /tests /products
   ```
   Compare against `measure/baseline_real_next_r14.json`. Confirm on the real build:
   - transfer by type
   - CLS on desktop `/tests` and `/products`
   - JS before load is still ≤180 KB
   - engine chunks only on `/`
2. **Real-Next metadata.**
   - View-source of `/`, `/tests`, `/products`, a test detail, a preview test, an unknown test and the pouch: titles, descriptions, `robots: noindex, nofollow` and no canonical.
   - `/robots.txt` = `Disallow: /`; `/sitemap.xml` is empty.
   - Private routes are noindex through their new layouts.
3. **JS-disabled pass on `next start`** (fixture, then connected): the same headings and links as §3. Also confirm that a hidden description stays out of both HTML and `<meta name=description>` when the visibility read fails.
4. **Connected catalogue:** the server reads use the configured API, preview ids never reach the API, and `revalidate = 300` matches the publishing expectations (an unpublish disappears within 5 minutes, or the owner prefers on-demand revalidation).
5. **Production-mode indexing dry run** with `RB_PUBLIC_ORIGIN` set to a staging https origin and `RB_SEARCH_INDEXING=allow` on a connected build. Check the canonicals, the robots allow list and the sitemap entries. Do not deploy.
6. Workspace lint and type check with real Next types (`MetadataRoute` in `robots.ts`/`sitemap.ts`).
7. Device download measurements on Android browsers (follow-on, per the task).

## 7. Harness caveats and contract notes
- The SSR harness stubs `next/link`, `next/navigation` and `next/font`. It merges metadata root → segment → page in the same order as Next, but it does not reproduce Next's streaming or the RSC payload.
- The SPA harness uses the client-only fallback path for `/tests` and `/products` (no seed). That is the same path the source falls back to when a server read fails.
- **Contract note (no endpoint invented):** the public catalogue has no "published at"/"updated at" field, so the sitemap carries no `lastModified`. Adding one would be a Codex contract change and is optional.

## 8. Files
**Modified (13):**
- `web/app/layout.tsx`
- `web/app/page.tsx`
- `web/app/tests/page.tsx`
- `web/app/products/page.tsx`
- `web/app/tests/[id]/page.tsx`
- `web/app/products/[slug]/page.tsx`
- `web/lib/catalogueRoute.ts`
- `web/components/catalog/{CatalogContext,TestsList,ProductsList,TestDetail,ProductDetail,ProductMedia}.tsx`

**New (17):**
- `web/lib/seo.ts`
- `web/lib/serverCatalogue.ts`
- `web/app/robots.ts`
- `web/app/sitemap.ts`
- `web/app/{account,orders,cart,checkout,sign-in,rate-us,experts}/layout.tsx`
- `web/app/tests/[id]/sample/layout.tsx`
- `web/app/fonts/{HankenGrotesk-Variable,IBMPlexMono-Regular,IBMPlexMono-Medium}.woff2`
- `web/app/fonts/README.md`

**Evidence** (`evidence/claude-session-r15/`):
- `measure/`: baseline, projection and font conversion
- `ssr/`: SSR HTML and report
- `nojs/`: 17 PNGs
- `checks/`
- `regressions/`: logs plus R14-vs-R15 diffs
- `shared/`: suite outputs and tsc
- `scripts/`:
  - the servers and `measure.py`
  - the SSR, hydration and site build scripts
  - the no-JS and return-link checkers
  - `convert_fonts.py` and `project_fonts.py`
  - the brotli shim and Next stubs
  - `seo_tests.ts`, `entry15.tsx`, `build15.sh`
