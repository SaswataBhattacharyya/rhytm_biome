# Relay 08 — Claude result

**Status: SOURCE_READY** — stopped at source handoff for owner visual review.

The web trust sections from plan 36 ("Experts, testimonials and ratings") are written in source under `design-lab/web/`:

- homepage **Experts** preview and **Testimonials**, directly below the service-card sequence, each hideable on its own
- an original, directly reachable **Experts directory** at `/experts`
- a read-only **Ratings and reviews** section on product detail, with a sample-rating state and a designed empty state
- Read more on every card that has more to read, opening an accessible dialog that returns focus and scroll position
- web-local, typed, visibly synthetic fixtures and visibility config, using the four stable keys from plan 36

**What was tested:** the web pages ran in Claude's cloud harness (headless Chrome, software rendering) with the fixture catalogue. Homepage microscope, catalogue and reveal regressions were re-run against the Relay 07 baselines.

**What was not tested:** no Next build, lint or full TSX type-check (no `@types/react` or Next in this session). No real-GPU browser. No connected catalogue endpoint. Android was out of scope and was not changed.

**Files I did not touch:** `shared/`, the supplied fixture, manifests, lockfiles, backend, OpenAPI, planning docs, `ASSETS.md`, `CONTRACT_GAPS.md` and `STATUS.md`.

| Check | State |
|---|---|
| Home, `/experts`, reviews and empty-review state at 390 and 1440 px, light and dark | **RUN — pass**: 16 view sets, 0 page errors (`web8_results.json`, 34 screenshots) |
| Card geometry: equal height and width per group, aligned Read more, visible ellipsis, nothing outside its card | **RUN — pass** at 390, 900 and 1440 px and at 200 % root text |
| Paging: controls only on overflow, no autoplay, focus kept, instant under Pause, smooth when motion is allowed | **RUN — pass** |
| Dialogs: modal, labelled, focus contained, Esc / backdrop / × close, focus and scroll restored, page locked while open | **RUN — pass** |
| Touch: swipe snaps to the next card; tap opens and closes the dialog | **RUN — pass** (real CDP touch events) |
| Hiding each of the 4 keys independently: no heading, link or gap | **RUN — pass** |
| Motion: reveal when allowed; static under Pause and under reduced motion | **RUN — pass** |
| Catalogue regression (`check_web7`, 114 values) | **RUN — identical to Relay 07** |
| Homepage regression (overflow, hit-test, knowledge cards, reduced motion, Pause, ambient) | **RUN — pass**, 0 page errors (`r2_regression.json`) |
| Microscope → services sequence (REVEAL-01) | **RUN — identical to Relay 03/07 values** (`r3_reveal_regression.json`) |
| `tsc --strict` on `web/lib/trust/*.ts` (local TypeScript) | RUN — pass. TSX was esbuild-parsed only |
| Workspace `typecheck`, `lint`, `web:build`, Next SSR of `/experts` | **NOT RUN — delegated to Codex** |
| Connected-catalogue product detail with reviews (`NEXT_PUBLIC_RB_CATALOG_SOURCE=api`) | **NOT RUN — delegated to Codex** |
| Real-GPU browser pass, screen-reader pass, browser-zoom pass | **NOT RUN — delegated to Codex** |

---

## 1. What was built

### Data and visibility — `design-lab/web/lib/trust/` (new, web-local by scope)

| File | Purpose |
|---|---|
| `visibility.ts` | `TRUST_SECTIONS` registry and `TRUST_VISIBILITY` defaults for `home.experts`, `experts.directory`, `home.testimonials` and `product.ratings_reviews`. `parseHiddenTrust()` reads the review-only `?hide=` override, which is shared with the catalogue keys. `isTrustVisible()` checks one key. |
| `fixtures.ts` | Typed synthetic data: 6 experts, 5 testimonials and 5 reviews for `sample-storage-pouch`, plus `summarize()` (a preview-only average and count) and `reviewsFor()`. Names, roles and copy vary in length on purpose. Every item is labelled as a sample. There are no outcome, diagnostic or treatment claims. |

### Components — `design-lab/web/components/trust/` (new)

| File | Purpose |
|---|---|
| `useTrust.ts` | Shared hooks: <ul><li>`useTrustVisibility` (config plus override, and keeps `?hide` on links)</li><li>`useReveal` (fade with a 12 px offset, applied only to groups still below the fold when motion is allowed)</li><li>`useClamped` (detects a clamp that is truncating text)</li><li>`useReadMore` (records the opener and scroll position, then restores both on close)</li></ul> |
| `CardRail.tsx` | One row of equal cards. Cards per view come from the container width in rem: 1, then 2 from 34 rem, then 3 from 54 rem. Larger text therefore gives fewer, wider cards. Previous/Next buttons and an "N–M of T" readout appear only when the row overflows. The end buttons use `aria-disabled`, so focus is never dropped. Native swipe uses scroll snap. There is no autoplay. |
| `ReadMoreDialog.tsx` | A native modal `<dialog>`. It is labelled by its heading and closes with Escape, a backdrop click or the × button. |
| `TrustCards.tsx` | Expert, testimonial and review cards and their full views. <ul><li>Each card reserves the same space for media, name, role and excerpt. The excerpt uses `line-clamp`, which shows an ellipsis.</li><li>The card foot is pinned to the bottom, so Read more shares one baseline.</li><li>Read more appears when there is extra copy or the clamp is hiding text.</li><li>Portraits are an original organism drawn by the existing shared `MicrobeSvg`, labelled "illustrated placeholder, no photo". No image files were added.</li><li>`Stars` is decorative (`aria-hidden`). The rating is always shown as text too.</li></ul> |
| `HomeTrust.tsx` | Homepage Experts ("Experts behind the method") and Testimonials ("In customers' words"). They are separate sections with separate labels. The "Meet all experts" link and the dialog's directory link render only when `experts.directory` is on. |
| `ExpertsDirectory.tsx` | `/experts` body. <ul><li>Grid of all 6 experts. Each card is a stable anchor at `/experts#<slug>`. Rows share one height once there are 2 or more columns.</li><li>A note keeps expert profiles distinct from customer testimony and clinical claims.</li><li>Under `?hide=experts.directory` it shows an "isn't available" state.</li></ul> |
| `ProductReviews.tsx` | `product.ratings_reviews`. <ul><li>**With reviews:** a sample average shown as "4.2 out of 5", stars, "5 sample reviews", a note that the average is computed from the synthetic reviews, 3 previews and "Read all 5 sample reviews".</li><li>**With none:** a designed "No reviews yet" panel with no stars, number or count.</li></ul> |

### Route and integration

| File | Change |
|---|---|
| `web/app/experts/page.tsx` (new) | Server page in the existing catalogue shell. It calls `notFound()` when `TRUST_VISIBILITY['experts.directory']` is false. |
| `web/components/HomeContent.tsx` | `<HomeTrust />` is placed after `DriftLane 0`, directly below the services, and before Meet the microbes. The header comment is updated. |
| `web/components/catalog/ProductDetail.tsx` | `<ProductReviews slug={product.slug} />` sits after `.product-layout`, so it spans the full width below the gallery and info. Codex's slug prop and 404 path are unchanged. |
| `web/app/globals.css` | One appended block, "trust sections (Relay 08)". Type is in rem. Star tokens are defined for each theme. The page behind an open dialog is locked, with `scrollbar-gutter: stable` so the layout does not shift. Reveal and dialog motion are turned off under `data-motion='paused'` and `prefers-reduced-motion`. |

Before editing, I synced the host to the local copy, including Codex's Relay 07 integration (`catalogueRoute.ts`, the async detail pages, `not-found.tsx`, the client-aliased `types.ts` and the CatalogContext cleanup). That sync is a separate baseline commit.

## 2. Visibility keys

| Key | Controls | When hidden |
|---|---|---|
| `home.experts` | Homepage Experts section and its link | Not mounted. Testimonials moves up to exactly y = 2388, the same position Experts had. |
| `experts.directory` | The `/experts` route and **every** link to it (the homepage button and the dialog link) | Homepage preview stays. Links on the page = 0, including inside an open dialog. The route shows the unavailable state (preview override) or `notFound()` (config). |
| `home.testimonials` | Homepage Testimonials | Not mounted. Meet the microbes moves up to exactly where Testimonials started (3027). |
| `product.ratings_reviews` | Product detail Ratings and reviews | No section and no heading. The article ends at `.product-layout`, with 0 px of extra space. Independent of `product.description`. |

Review override: `?hide=home.experts,product.ratings_reviews` (it can be combined with catalogue keys). Internal trust links keep it.

**Known preview limit:** in a real Next server render, a `?hide=` override takes effect after hydration, so the section may show for one frame. Checked-in config (`TRUST_VISIBILITY`) has no such flash. The published layout read should replace this override (gap 3).

## 3. Measured results (`evidence/claude-session-r8/web8_results.json`)

**Geometry** (px; identical in light and dark):

| View | Experts rail | Testimonials rail | `/experts` grid | Review previews |
|---|---|---|---|---|
| 1440 | 6 cards, 357 × 353, 3 per view, "1–3 of 6" | 5 cards, 357 × 286, "1–3 of 5" | 3 columns, 249 × 353, all equal | 3 × (249 × 276) |
| 900 (resize) | 406 × 353, 2 per view, "1–2 of 6" | — | — | — |
| 390 | 350 × 353, 1 per view, "1 of 6" | 350 × 286, "1 of 5" | 1 column, 349–353 | 272–276 |
| 1440 at 200 % root text (32 px) | 544 × 626, 2 per view | 544 × 493 | 1 column, 780 wide | 1 column, 474–479 |
| 390 at 200 % root text | 350 × 676 | 350 × 493 | 671–676 | 516–521 |

Further checks on the same views:

- **Read more:** sits 21 px above the card bottom on every card, or 41 px at 200 % text.
- **Containment:** 0 elements outside their card, and 0 px of page overflow, in every view.
- **Mixed lengths:** the long name, role, bio and attribution are clamped with an ellipsis. Cards without extra copy show no Read more: Meera K., and three short testimonials.
- **Single column:** at 1 column (390), rows are not stretched to one height. Each card keeps its reserved space, so heights differ by at most 5 px.

**Paging:**

- No scroll movement in 3 s (no autoplay).
- With Pause on, Next moves at once: `scrollLeft` = 1120 immediately.
- With motion allowed, Next slides: `scrollLeft` = 0 immediately, then 1120 when it settles.
- Focus stays on Next. At the end, Next is a no-op with `aria-disabled`, and Previous returns to "1–3 of 6".

**Dialogs:**

- The dialog is `:modal`, labelled by the expert name, and focus starts on Close.
- Tab stays inside the dialog or passes to the browser UI; it never reaches background content.
- Wheel scrolling behind an open dialog leaves `scrollY` at 2300.
- Escape, a backdrop click and the × button all return focus to the opener.
- After closing, `scrollY` is restored exactly: 2300 → 2300 on home and 415 → 415 on `/experts#nandini-rao`.
- At 390 the dialog stays 9 px inside the left edge and 23 px inside the right edge.
- The link from a homepage dialog goes to `/experts#priyanka-raghunathan-dsouza`, with that card in view.

**Reviews:**

- The average reads "4.2 out of 5", with the group label "Sample rating 4.2 out of 5 from 5 sample reviews".
- The star fill is 84 %. Stars use `aria-hidden`.
- Each card shows its rating as text.
- "Read all" opens a dialog with all 5 reviews, and focus returns to the button.
- The empty state appears on `preview-single-image` with 0 aggregate elements and 0 stars.
- The gallery regression still pages "Image 2 of 3".

**Motion:**

| Mode | Experts below the fold at load | 60 ms after scrolling in | 760 ms after |
|---|---|---|---|
| Allowed | `pending`, opacity 0 | `in`, opacity 0 (transitioning) | opacity 1 (last card too) |
| Pause | no hold, opacity 1 | 1 | 1 |
| Reduced motion | no hold, opacity 1 | 1 | 1 |

**Contrast** (text against card surface, worst case):

- Light: testimonial context 7.6:1, reviews note 6.4:1.
- Dark: 6.1:1 and 7.8:1.
- Read more: 15.6:1 in light and 11.3:1 in dark.

**Regressions:**

- The catalogue harness matches Relay 07 exactly (114 of 114 values).
- REVEAL-01 is unchanged. Services first become visible at scrollY 910 at 1440 and 860 at 390, after composite-off at 860 and 800.
- The homepage regression shows 0 page errors, 0 overflow and an unchanged ambient result.
- Its remaining differences are run-to-run sampling: which organism was hit first, and density medians within ±1.
- I limited the old overflow heuristic to page-level overflow by excluding cards scrolled inside `.trust-track` (`scripts/check_r2_r8.py`). Their off-screen cards were reported as false offenders, while `scrollWidth` equalled `clientWidth` everywhere.

## 4. Data and contract gaps (for Codex)

1. **No contract for experts or testimonials.** Publication needs approved profiles (name, role, credentials, affiliations, photo with consent, optional approved quote) and approved, permissioned testimonials, each with a publish state. The preview shapes in `fixtures.ts` are a suggestion only.
2. **No review read model.** Product detail needs a server-computed average and count from eligible, moderated, published reviews, plus paged review previews. The preview computes them locally from a fixture keyed by `slug`. Over the connected catalogue, only a product whose slug matches `sample-storage-pouch` shows samples; every other product shows the empty state. I have not checked whether Codex's seed uses that slug.
3. **Visibility registry.** The four keys live in `web/lib/trust/visibility.ts` as scoped. They should join the shared section registry and the versioned layout read when the Admin Hub contract exists. `experts.directory` also needs server-side route control: today it is `notFound()` driven by checked-in config.
4. **Portraits.** There is no photography or media contract for people. Cards use the original organism placeholder.

## 5. Changed files (all under `design-lab/web/` plus evidence and this result)

```
web/lib/trust/visibility.ts               new
web/lib/trust/fixtures.ts                 new
web/components/trust/useTrust.ts          new
web/components/trust/CardRail.tsx         new
web/components/trust/ReadMoreDialog.tsx   new
web/components/trust/TrustCards.tsx       new
web/components/trust/HomeTrust.tsx        new
web/components/trust/ExpertsDirectory.tsx new
web/components/trust/ProductReviews.tsx   new
web/app/experts/page.tsx                  new
web/components/HomeContent.tsx            +HomeTrust below services
web/components/catalog/ProductDetail.tsx  +ProductReviews after product layout
web/app/globals.css                       +Relay 08 block (appended)
evidence/claude-session-r8/               results JSON, scripts, 34 screenshots, 3 videos
relay/08_CLAUDE_RESULT.md                 this file
```

No new dependencies, assets, fonts or logo changes.

## 6. Owner visual review

- Screenshots are in `evidence/claude-session-r8/shots/`. They cover:
  - `home_experts_*` and `home_testimonials_*`
  - `experts_*`
  - `reviews_*` and `reviews_empty_*`
  - `dialog_*`
  - `large_text_*`
  - `touch_dialog_light_390`
- Videos are in `evidence/claude-session-r8/video/`:
  - `r8_trust_motion_1440.mp4`: the microscope → services → Experts sequence, a reveal, paging, a dialog and Testimonials
  - `r8_trust_paused_1440.mp4`: the same with Pause
  - `r8_trust_motion_390.mp4`
- To try it live, run `npm run web:dev`, then open `/`, `/experts`, `/products/sample-storage-pouch` and `/products/preview-single-image?catalog=gallery`.
- Add `?hide=home.experts`, `?hide=home.testimonials`, `?hide=experts.directory` or `?hide=product.ratings_reviews` to check each key.

Decisions for the owner:

1. **Section titles:** "Experts behind the method" and "In customers' words".
2. **Placement:** directly below the services, ahead of Meet the microbes.
3. **Mobile rails:** show one full card at a time, with no peek of the next card.
