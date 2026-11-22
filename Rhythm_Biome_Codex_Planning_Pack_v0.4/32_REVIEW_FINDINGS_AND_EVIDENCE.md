# 32 — Review findings and evidence

Review date: 18 November 2026. This is a planning and reference-UI review, not a completed application, clinical review, security audit or release certification. Original ZIPs and reference source remain unchanged. Current direction is consolidated in [29](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) and [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md).

## Findings and resolutions

| Finding | Source / consequence | Resolution |
|---|---|---|
| High: previous immersive proposal changes camera distance and therefore microbe scale | 25 previously moved camera z=8 to z=3; contradicts current owner brief | Replaced with expanding aperture at fixed projection; measurable scale continuity in 29; no camera dolly on scroll |
| High: starter contracts do not cover entire product | 18 inventory: 58 paths, 68 HTTP operations; admin/publishing, operations and several user contracts incomplete | Per-slice contract completion before generated clients; explicit gap register in 30; no claim of backend readiness |
| High: frontend-only full-screen build would create retrofit risk | Many screens and complex commerce/report/sync state | Bounded D0 design specimen, then typed fixtures and integrated vertical slices; Claude owns frontend, Codex backend |
| High: approved accent pairs can fail small-text contrast | Gut copper/yellow 2.59:1, vaginal 3.49:1, infants 3.15:1, pets 2.67:1 | Keep brand/report art intact; app uses contrast-safe text surfaces and category indicators; see calculated evidence below |
| Medium: mobile tab order differs | 01 placed Reports before Daily Log; 11/15 specify Home, Explore, Log, Reports, Progress | Reconciled 01; use five tabs in this order |
| Medium: earlier light-first language omits requested dark theme | 11 | Both themes plus System and saved preference are required; dark microbe glow restrained; reports keep approved rendering |
| Medium: old availability statements are stale | Brand assets and both reference sources now present locally | Asset sources recorded in 29; current review here supersedes old missing-input statements; remote source pins still pending |
| Medium: catalogue imitation would weaken health product clarity | Clovia browser shows crowded promotions, product-name truncation and overlapping lower controls | Borrow hierarchy, variant sheet and visible disabled state; use quieter task-led layouts, full labels and safe-area controls |
| Medium: reference dashboard is not responsive website design | Duo inspected browser build stays mobile-width at the left on desktop | Dedicated desktop layout and responsive service panels; no stretched phone screen |
| Medium: gamified pressure inappropriate for health logging | Duo progression/rewards are educational references | Use immediate clear feedback and optional gentle celebration; no punitive streaks, coercive backfill or inferred health improvement |
| Medium: optional rendering libraries could dominate scope | Three.js, GSAP, Anime.js, Blender were all candidates | Three.js + GSAP only if D0 demonstrates value; native SVG/Reanimated; no second animation engine by default; Blender only for justified assets |

## What was actually inspected

- Local planning pack, supplied brand/logo/font/report-color instructions, reference source and provenance/coverage notes. OpenAPI was inventoried as text; a formal YAML/OpenAPI validator was not run (PyYAML unavailable). This review does not validate every endpoint, migration, provider policy or clinical claim.
- Clovia source: local prototype with categories, catalogue, option sheets and partial bag/address flow. Duolingo source: dashboard and lesson prototype; later exercise content is partly invented. These are interaction references, not production templates. Historical dependency findings in their coverage notes were not rerun or upgraded here.
- Browser: existing locally built Duolingo at localhost:3191, dashboard and food-practice preview. Existing locally built Clovia at localhost:3194, categories → Bras → All Bras → Add to cart variant sheet. Continue is disabled until selection. No checkout, payment or customer submission performed. Runtime builds were not proven byte-identical to supplied source.
- Android: emulator-5554 (sdk_gphone64_arm64) was reachable. Initial original Duolingo rice exercise was visually inspected without submitting an answer. Attempts to open local Clovia through Expo on port 8082 remained on its blue loading spinner; this is **incomplete native validation**, not a pass. Original Clovia shipping data was not inspected or copied. Fresh isolated development-build evidence is required in D0.
- Playwright browser connection was blocked by an already-used MCP profile. Used the available in-app browser instead; did not terminate another browser profile. No Rhythm Biome website exists yet to E2E-test.

Screenshots were visually inspected during this review. The [native loading-state capture](docs/implementation/evidence/native-reference-loading.png) is retained as evidence of the blocked attempt, not successful UI validation; no product screenshot suite is claimed. Reference screenshots containing personal data are excluded. D0 must produce durable screenshots/short motion captures with viewport, device, build revision, theme, commands and limitations.

## Contrast calculation

[Contrast checks](docs/implementation/CONTRAST_CHECKS.md) use WCAG relative luminance on solid sRGB pairs in [proposed tokens](design-tokens.proposed.json). This is numerical evidence only: transparency, motion, glass refraction, chart graphics, actual font size and rendered focus states still require UI testing. Proposed app foregrounds pass the 4.5:1 normal-text criterion on their listed solid backgrounds. Copper and sage remain accents where their text contrast is insufficient.

## Asset and implementation boundaries

Use supplied Rhythm Biome SVGs/fonts with their licenses and report palette instructions. Decorative microbe colors are the owner's explicit exception, not permission to recolor functional UI randomly. Do not copy proprietary reference illustrations, characters, fonts, product photography or app code. Do not put real report PDFs, names, barcodes or health records in fixtures, screenshots, a Claude upload, or public preview. Use synthetic data for every screen state.

No target repository was initialized/reorganized, no runtime dependencies installed, no backend/frontend implementation started, no production service changed and no Claude message/upload sent. Previous remote repository findings in 22/23 remain historical; current commit pins and access are unverified.

## Technical references checked

- [GSAP ScrollTrigger documentation](https://gsap.com/docs/v3/Plugins/ScrollTrigger/): supports the proposed scrubbed/pinned timeline; exact implementation/version must be verified at coding time.
- [Expo development-build introduction](https://docs.expo.dev/develop/development-builds/introduction/): use an isolated native development build for reliable app testing rather than treating a stalled Expo Go session as evidence.

All timing, spacing, scene budgets and phase sequence refinements are implementation proposals, not measured product performance or new approved clinical/business policy.
