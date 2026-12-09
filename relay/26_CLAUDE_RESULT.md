# Relay 26 · Variant B · Claude result

**6 December 2026 · Status: SOURCE_READY_FOR_CODEX_VERIFICATION.** Built in the implementation checkout `/tmp/rhythm-biome-claude-review`. Nothing has been pushed. The owner handles pushes.

## Git refs

| Ref | Commit | Contents |
| --- | --- | --- |
| Starting point (`main`, unchanged) | `64b975b` | Update Rhythm Biome storefront and reviewer flows |
| **Shared commit** (start C here) | **`08726c3`** | Premium website: shared web shell for variants B and C |
| `design/premium-b-scroll` head | `7414291` | Premium website B: caption and image in motion on Home |

Start C from the shared commit:

```bash
git switch -c design/premium-c-collage 08726c3
```

The shared commit contains no GSAP and no B homepage code. In a temporary worktree it passed `tsc --noEmit` and `eslint .` on its own. This result file sits in a separate docs commit on top of the B head. The planning plan and the relay 26/27 task files were untracked at the start, and I left them untracked.

## Photo readiness

- All five supplied WebPs are present in `design-lab/web/public/journeys/covers/`. I generated no stills.
- No higher-resolution originals exist in the checkout or the planning workspace. I found none for the couple, meditation, scale, dumbbell or skin photos.
- Following the plan, the frame is capped at 34 rem (544 px). It keeps a fixed 16:10 proportion and uses per-scene crop positions.
  - The Vaginal Wellness portrait is composed inside the frame on a lavender or slate mat. It is not cropped.
  - The GLP-1 crop keeps the scale. The couple's faces, the dumbbell and the skin detail stay in frame at 1440 px and 375 px.
- **Gap · sharpness:** four sources are 320–348 px wide. At 544 px they are upscaled about 1.6–1.7×, and about 3.4× on a 2× screen. They read as soft at desktop size. GLP-1 (720 px) is fine. **I recommend asking the owner for originals of the couple, meditation, dumbbell and acne photos.** The layout needs at least about 1100 px wide sources for 2× screens.
- Missing photo: the frame keeps its size, and a themed mat shows the journey icon. The caption and link stay usable. I checked this by forcing a 404.

## Files by scope

**Shared (`08726c3`)**
- `web/app/globals.css`
  - Static gradient on a fixed `body::before` layer: `--scene` → mix → `--canvas`, per theme, with a plain print style. `.lower` and `.admin-root` are now transparent.
  - Removed the magnifier, scene, runway, drift and ambient styles.
  - Single-column hero. Coming soon, Scalp badge and holding-page styles.
- `web/components/MicrobeLoading.tsx` + `.module.css`
  - The master logo turn from `brandIcons.master`: three stacked SVG layers. Dots turn +120°, arcs −120°, the centre stays fixed. 900 ms turn plus 300 ms rest, eased `cubic-bezier(.65,0,.35,1)`.
  - Deep Bronze on light, Copper on dark. 24 px compact and 64 px large, so stable sizes.
  - A 120 ms fade-in, so fast waits never flash. It is still with Pause or reduced motion, and stops offscreen and in hidden tabs.
  - The same name and props, so all ~30 callers keep their text, `role="status"`, `announce`, `active` and `payment`.
- Deleted from the runtime path: `web/microscope/*`, `MicroscopeStage.tsx`, `LensPoster.tsx`, `LowerAmbient.tsx` and `AmbientAccents.tsx`. I also removed them from `CatalogShell`, `AccountPage` and `DemoStub`.
- `web/components/HomeContent.tsx`
  - It now has an `opening(hero)` slot for the variant feature and exports `HomeHero`.
  - `#ways-to-start` targets the discovery section.
  - Home gets the Coming soon list. Trust, learn links and footer are unchanged.
- `web/lib/featuredScenes.ts`: five scenes in plan order, used by both variants. Each has a caption, a description line, a link, an image, a crop and a fit. The lines reuse approved journey descriptions and make no claims.
- Renamed to **Our Solutions**:
  - `SiteHeader`, `SiteFooter`, the `shared/src/storefront/site.ts` menu label, the `/journeys` title and H1, and the How it works CTA.
  - The journey-detail persona return and the `not-found` return.
  - Account "Explore Our Solutions".
  - The `/journeys` URLs and anchors are unchanged.
- `web/components/ComingSoon.tsx` and `ComingSoonPage.tsx`, plus `app/journeys/babies` and `app/journeys/pets`:
  - The pages have a heading, Coming soon, one return to `/journeys#coming-soon`, noindex, and no catalogue or purchase path.
  - Simple icons: a generic rattle and paw, original outline drawings.
- Scalp: a **Coming soon** badge on its card and a note on its detail page. Purchase is unchanged.
- `DisplaySettings`: **Pause motion** with a description. Science copy no longer mentions drifting art.

**B only (`7414291`)**
- `web/components/home-b/ScrollFeature.tsx` + `.module.css`, and `web/app/page.tsx` wires them in.
- `web/package.json` adds `gsap` `3.13.0` (exact) to `@rb-lab/web` only. `design-lab/package-lock.json` gained 6 lines.
- `design-lab/evidence/claude-session-r26/*`: 17 stills.

## B design

- **Opening (≥1100 px).**
  - The H1 is on the left, with the lede and the two links on the right.
  - Below them are **Skip to ways to start** and **View all featured solutions**.
  - Below those are **Featured solutions** with a `01 — 05` counter, then scene 1, a caption beside a large photo.
  - At 1440×900 the whole first scene is in the opening view.
- **Motion.**
  - One GSAP ScrollTrigger timeline, scrubbed (0.45 s), runs over a native-scroll runway: 4 × 70vh plus a 35vh hold. The stage is `position: sticky`, vertically centred below the header band. Nothing is pinned with fixed positioning, and the page continues straight into "Find where to start".
  - **Per transition:**
    - The outgoing caption parts lift out.
    - Three letters shared by both captions turn 360° and drop into the incoming caption's matching letters, then fade as the real caption settles.
    - The outgoing frame tilts −4° and drops.
    - The incoming frame swings in from +5° behind a left-to-right clip mask.
    - A persistent plate behind the frame rocks slightly.
  - Snap points sit on settled scenes, so captions are always fully legible at rest. Scrolling up reverses the same timeline.
- **Accessibility.**
  - Only the settled scene's link is interactive. The other four are `inert` and `aria-hidden`.
  - Glyphs, the plate and the counter are `aria-hidden`.
  - Each link is named by its caption (`aria-labelledby`), with the line as its description.
  - The photo and caption share one link and one hit area.
  - View all switches to the in-flow list and focuses its heading.
- **In-flow list** is used for no-JS, width under 1100, height under 680, root font above 19 px, reduced motion, Pause motion and View all. It is the same DOM: on wide screens the first row matches scene 1, so switching modes causes no jump above the fold.
- **Lifecycle.**
  - GSAP and ScrollTrigger load dynamically, only in stage mode, and only on Home.
  - `gsap.context().revert()` runs on a mode change or unmount. It clears the inline styles, glyphs, `inert` and `aria-hidden`.
  - A font-load refresh runs.
- **Back.**
  - The clicked scene is stored in `sessionStorage`.
  - On return, the page scrolls to that scene before the trigger exists, so the snap does not read it as a fling. The active link is synced from the trigger's progress.

## Preview

```bash
cd /tmp/rhythm-biome-claude-review && ./start-dev.sh
```

Open http://127.0.0.1:3210/ at 1440×900 or wider. Use `PORT=3290 ./start-dev.sh` if 3210 is busy. For the slow loader use `/tests?catalog=slow`, and for a fast load use `/tests?catalog=sample`.

## Checks I actually ran

These ran in Chromium, through the Claude desktop browser pane, against `next dev`, with the fixture catalogue and a synthetic, signed-out session.

| Check | Result |
| --- | --- |
| `npm run typecheck` (shared, web), `npm run lint` (web) | Pass on the B head. The shared commit also passes alone in a worktree |
| `npm run build -w @rb-lab/web` | Pass. `/` first load is 154 kB with a 7.6 kB page chunk. GSAP sits in separate lazy chunks |
| Server HTML without JS (`next start`) | One H1. All 5 featured links. `data-mode="list"`. Skip link present. No scene, lens or drift markup |
| Forward / settle / reverse, wheel | 1→2→4→5 forward and 5→4→2 reverse. Counter, visible caption and the single interactive link agree. Glyphs hidden when settled |
| No scroll trap after scene 5 | Scrolled through into "Find where to start", the trust cards and the footer |
| Back from a scene | Opened Vaginal Wellness from scene 2, then Back restored scene 2 with the matching link (y 815 vs 800 before) |
| Keyboard | Skip → View all → active scene link (focus ring) → "Choose your persona". View all + Enter gave list mode and focus on "Featured solutions", and Tab walks all 5 links |
| Pause motion (Menu toggle) | Stage → list with the same opening composition. Un-pausing returns to the stage |
| Resize 1440 → 1000 → 1440 | Stage → list (0 inline styles, 0 inert) → stage. No horizontal overflow |
| Phone 375×812 | List. scrollWidth 375. Photo above caption. GLP-1 crop keeps the scale |
| Light and dark gradient | Both shown on Home, Our Solutions and Baby Health |
| Loader, slow fixture | Mark plus "Loading tests…" in the status region. Removed when the 6 cards appear. Seeked turn at 225/450/675/900/1199 ms gave dots +8.5/+60/+111.5/+120/+120°, arcs mirrored, core 0° |
| Loader, fast fixture | Cards rendered in 46 ms. The mark's 120 ms fade-in means it is never visible |
| Couples → kit → return | `/tests/…0004?journey=intimate-health&option=couples` shows "Back to journey → …?option=couples" |
| Marketplace combos | The Couples combo links to `?option=couples&from=marketplace-combos`, which shows "Back to Marketplace → ?category=combos" with Couples selected |
| Vaginal Wellness | Separate page. Individual kit only. Return to `#wellness` |
| Scalp | Coming soon note. "Add kit to cart" and "Add product to cart" present |
| Direct links | `/journeys/babies` and `/journeys/pets` give 200 and noindex, with one return to `#coming-soon`. `/journeys/not-a-journey` gives 404 "Journey unavailable". `/science#meet-microbes` shows 8 static cards and no ambient elements |
| Console | No errors apart from the 404s I caused deliberately (missing-photo test and unknown journey) |

## Evidence (`design-lab/evidence/claude-session-r26/`)

| File | Shows |
| --- | --- |
| `desktop-1440-light-opening.jpg`, `desktop-1440-dark-opening.jpg` | Opening composition and gradients |
| `desktop-1440-light-forward-1to2-mid.jpg`, `-late.jpg`, `-scene2-settled.jpg` | Forward transition: glyphs and masked frame |
| `desktop-1440-dark-reverse-2to1-mid.jpg`, `desktop-1440-dark-scene2-settled.jpg` | Reverse and settled scene |
| `desktop-1440-dark-exit-after-scene5.jpg` | Page continues past the feature |
| `desktop-1440-dark-paused-list.jpg`, `desktop-1440-dark-view-all-heading-focus.jpg`, `desktop-1440-dark-keyboard-scene-focus.jpg` | Static, View all and keyboard states |
| `phone-375-dark-opening-list.jpg`, `phone-375-dark-list-glp1-crop.jpg` | Phone in-flow list and crops |
| `desktop-1440-dark-missing-photo-fallback.jpg` | Missing-photo fallback |
| `loader-compact-light-midturn-450ms.png` | Logo mark mid-turn during the slow fixture wait |
| `desktop-1440-dark-our-solutions-coming-soon.jpg`, `desktop-1440-light-baby-health-direct.jpg` | Coming soon list and holding page |

These are stills only. I made no motion recording: the pane runs as a hidden page, so I could not capture video. Codex should record the forward and backward B motion for the CEO review.

## Gaps and deviations for Codex

1. **Not tested:** Safari/WebKit, Firefox, touch and trackpad momentum, keyboard PageDown/Space/End through the stage, OS reduced-motion emulation (it uses the same list path as Pause, via `matchMedia`), 200% text, and high-density screens.
2. **Loader coverage is partial.** The browser pane was hidden, so IntersectionObserver never fired there. I verified the turn by seeking the CSS animation.
   - Not exercised: sign-in, cart, checkout, payment verification, orders, the large 64 px mark, staff pages, slow-to-error and retry.
   - The callers' text, `role` and retry code are untouched.
3. **Fling snap on programmatic jumps.** ScrollTrigger snap reads a large instant jump as a fling and can carry on to a later scene. I avoided this on Back by scrolling before creating the trigger. Keyboard End/Home and anchor jumps that land inside the runway should be checked.
4. **Focus hand-off.** A scene link that holds focus stays interactive until it loses focus, so a link is never made inert under the user. While someone scrolls with a link focused, two links can be briefly interactive, and the focused one may be visually hidden.
5. **Dependency.** I installed with Node 18.19 / npm 9.2, which gave an EBADENGINE warning (the workspace asks for Node ≥ 20.19). Please re-verify the lockfile with the project's Node. `next build` shows the existing multiple-lockfile `outputFileTracingRoot` warning. The owner's main workspace has a local `next.config.mjs` fix for it that is not in this checkout.
6. **Already in the baseline:** on phones the H1 sits tight under the second header row. B only scopes its hero padding to ≥1100 px.
7. **Owner wording review:** the Scalp note ("Shown for review. The purchase options below still work.") and the scene lines.
8. **Not updated:** `docs/implementation/STATUS.md`. It is outside this brief's write scope and left for Codex.
9. **Decorative art:** small `MicrobeSvg` accents remain on trust and review cards. They do not move.
