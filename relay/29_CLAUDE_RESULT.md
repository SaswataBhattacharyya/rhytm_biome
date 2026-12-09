# Relay 29 · Claude result: Variant B photography and Android app

**Checkout:** `/tmp/rhythm-biome-claude-review` (git top level), branch `design/premium-b-scroll`, base `348a0d6` (Relay 28). Native changes are uncommitted on this branch for Codex review. Codex handles Git delivery and the push.

The website needed no source changes in this relay, so this relay's diff is native only. Evidence is in `design-lab/evidence/claude-session-r29/`: `web-*` for the website and `android-*` for the emulator.

## Website (no code changes)

The four sharp image pairs were already wired in `lib/featuredScenes.ts` and `components/home-b/ScrollFeature.tsx`. They arrived in the working tree before the Relay 28 commit and are part of `348a0d6`:

- **Sources:** `src` + `smallSrc`, with `srcSet` "720w, 1536w" and `sizes` matching the frame.
- **Priority:** scene 1 loads eager with high fetch priority; the others load lazily.
- **Frame:** the dimensions (`--ratio`) are fixed and the photo falls back to a placeholder if it fails to load.

GLP-1 still uses its approved cover. The Scalp, Baby and Pets art is unchanged.

| Check | Result |
| --- | --- |
| Source served on `:3210` | `next dev` process cwd is `/tmp/rhythm-biome-claude-review/design-lab/web` (the owner's dev server, left running) |
| Dev, 1280×800, fine pointer, motion on | Stage mode. Wheel sequence went 0→1→2→1 and every transition completed. The active photo is `vaginal-wellness-hero.webp` with the 1536 source chosen. `web-01`, `web-02` |
| Production launcher | `./start-prod.sh` with `PORT=3211`, run from an isolated rsync copy of this checkout. Its own `npm ci` and `.next` keep it from touching the dev server's build output. `next build` passed and the server is ready on `:3211` |
| Prod, 1280×800 | Wheel sequence went 0→1→2→3→2→1→0. Every transition completed, and no hidden letters or frames were left on the active scene. `web-04` |
| Phone 375 px, DPR 2 | List mode. All four heroes chose the 1536 source because the 750 px slot is wider than 720; GLP-1 used its 720 cover. `web-03` |
| Acne close-ups | All four tiles are sharp at desktop size (`web-02`) |

**Method note:** the browser pane was hidden during these checks, so it paused animation frames. GSAP's ticker was stepped by a script at 16 ms intervals, and the timeline ran its normal course on that clock. Codex should repeat the forward and reverse check in a visible window.

## Native app (Expo Router, `design-lab/mobile`)

| File | Change |
| --- | --- |
| `src/data/featured.ts` (new) | The five website scenes in website order and wording (caption, line, solution, native route, accent, 720 px photo, alt). It also holds journey card art and the Coming soon entries (Scalp / Baby / Pets, with website copy and alt text). |
| `assets/journeys/*.webp` (new) | Copies of the approved web files: the four `-hero-720` photos, the GLP-1, Gut Wellness, Skin Wellness and Scalp covers, the Scalp collage, and the Baby and Pets report art. |
| `src/components/FeaturedBanner.tsx` (new) | Home solutions banner (behaviour listed below this table). |
| `src/components/journeys.tsx` (new) | Shared discovery pieces: journey cards built from `PERSONAS` / `WELLNESS_PROGRAMMES`, Find where to start, the Coming soon group, and the Coming soon badge. |
| `app/journeys/[slug].tsx` (new) | Native solution detail. Intimate Health offers Individual and Couples (`?option=couples`), and Vaginal Wellness is separate. The page lists **Kit + products**, resolved from the active catalogue by kit title as on the web, then the journey's **Combo** bundle. Each row opens the existing kit or product page for Add to cart, sign-in return and checkout. Scalp shows a Coming soon preview label and keeps its purchase rows. The back control follows the origin (`from=home`, the Explore section, or Explore when opened by direct link with no history). |
| `app/journeys/soon/[kind].tsx` (new) | Baby and Pet Coming soon screens: logo, badge, title, caption, report art and "Back to Coming soon". There is no cart path. |
| `app/(tabs)/index.tsx` | Home layout (described below this table). |
| `app/(tabs)/explore.tsx` | Sections are now **Personas · Wellness programs · Marketplace · Learn**, with wrapping chips so all four stay visible. Marketplace has **All / Kits / Products / Combos**. Old links (`?section=tests|catalogue|products|learn`) still resolve. |
| `src/components/account.tsx` | `useNextAction()` is shared by Home and Account and uses the same `accountNextAction` and sim2 logic. Account behaviour is unchanged except that "Browse tests" now opens Marketplace → Kits. |
| `src/components/catalog.tsx` | `ProductsSection({ only })` filters to products or combos (`*-bundle`). |
| `src/components/ui.tsx` | `Screen` paints a static SVG backdrop matching the website's `--page-gradient` (scene → 55 % mix → canvas at 72 %) in both themes. The status-bar scrim uses `scene`. Cards and banners are slightly rounder (20 and 18). Readable surfaces stay opaque. |
| `src/data/CatalogProvider.tsx` | The fixture catalogue defaults to the `journeys` scenario, matching the website's `serverCatalogue.ts`, so journey kits and products resolve. Reviewer scenario picks still override it. |
| `app/_layout.tsx` | Registers the two journey routes (header hidden; each draws its own back control). |

### Banner behaviour (`FeaturedBanner.tsx`)

- One scene at a time, in a horizontal paging view. Image, caption and "View solution" form one `link`.
- Previous and next buttons use shaftless chevrons, with a position indicator ("Solution n of 5", polite live region).
- Autoplay advances every 6 s while Home is focused and the app is in the foreground. A swipe, a button press or an autoplay step restarts the countdown, and a finger on the banner holds it.
- There is no autoplay, and no Pause control, under Pause motion, OS reduced motion or a screen reader. Otherwise a Pause/Play control is shown.
- Scenes that aren't showing are hidden from accessibility services.

### Home layout (`index.tsx`)

- **Guest, or signed in with nothing active:** the banner leads, followed by Find where to start, Coming soon and a text link to Learn.
- **Customer with an active journey** (order attempt, cart, order, or the sim2 Scalp kit): "Your next step" with the real action comes first, then Check in, then Discover (the banner) and the rest.
- **Removed:** the decorative microbe cluster and the "Meet the microbes" art row.
- **Reviewer fixture states:** still available through ?state= or a quiet "Reviewer · fixture Home states" button. That view now has "Back to customer Home".

## Android verification

- **Emulator:** `emulator-5554` (`sdk_gphone64_arm64`). `adb devices -l` listed it and `sys.boot_completed` returned 1. No approval was needed.
- **Metro:** `expo start --go --localhost --port 8101` with `EXPO_OFFLINE=1 EXPO_PUBLIC_RB_REVIEW_SCENARIOS=1`, Node 22.23.2, run from the isolated build copy. That copy had its own `npm ci` from the lockfile; edits made in the checkout were rsynced into it before each reload.
  - The first run used `CI=1`, which disables reloads, so Metro was restarted without it.
  - The reverse port mapping `tcp:8101` is in place. The older app's mapping on 8099 is also still present.

| Check | Result | Evidence |
| --- | --- | --- |
| Before (older bundle) | Home showed the reviewer fixture state with the microbe cluster | `android-00-before` |
| Photo fit | Fixed: Android sizes a bundled image at its own dp size unless width and height are set, so photos showed zoomed into the top-left. They now use explicit 100 % fills. | `android-01` |
| Autoplay | Advanced with no input (two captures 6.5 s apart differ), and the recording steps High-Protein → Acne | `android-02/03`, `android-banner-swipe-autoplay.mp4` |
| Swipe (autoplay paused) | High-Protein → Acne (next) → High-Protein → GLP-1 (previous ×2) | `android-04…07` |
| Tap and Back | Couples → Intimate Health with **Couples** selected, Couples kit ₹15,999, External Intimate Care and Intimate Care Bundle. Android Back returns to Home on the Couples scene. | `android-08…10` |
| Explore | Personas list with photos, Scalp labelled Coming soon, chips wrap. Marketplace → Combos lists the journey bundles. | `android-11…13` |
| Coming soon | Group with Scalp, Baby and Pet. Baby screen shows the art; "Back to Coming soon" returns to the group. | `android-14/15` |
| Light theme | Home and Explore with the wheat gradient | `android-16/17` |
| Scalp sim2 | Profile and display → Reviewer tools → Start sim2. Signed in through the reviewer Google fixture (fixture account; no password typed). Account shows "Kit on its way". | `android-18` |
| Signed-in next action | Home leads with **Your next step · Kit on its way · View Scalp kit**. It opens the order (Simulation 2, SB-SCALP-0201), and Back returns to Home. | `android-19/20` |
| Log, Reports, Progress | Each tab opens with its existing content and controls | `android-21-*` |
| Direct link without history | `exp://…/--/journeys/intimate-health?option=couples` opens Couples with "Back to Personas" | `android-22` |
| Fixture checkout | Couples kit → Add kit to cart → View cart → Continue to delivery → sample fictional address (PIN 560001 delivers) → Get price (₹16,098) → **Sandbox order placed**. No payment is collected. | `android-23…25` |
| Explore → detail → Back | Wellness programs → Vaginal Wellness (Vaginal kit ₹11,999 and External Intimate Care) → Back returns to Wellness programs | `android-27` |
| OS reduced motion | `transition_animation_scale` set to 0 (React Native's Android signal). The Pause control disappears and the banner stays on "Solution 1 of 5" past 6 s. The scale was restored to 1.0 afterwards; `animator_duration_scale` was already 0 and was left as found. | `android-26` |
| Dark theme | Home, Explore, journey detail and Coming soon | `android-01`, `08…15` |

## Commands and checks

- **Type check:** `npm run typecheck` (shared, web, mobile) on Node 22 in the isolated copy synced from this checkout: **pass**.
- **Lint:** `npm run lint` (web and mobile): **pass**, with no warnings shown.
- **Web build:** `next build` through `start-prod.sh`: **pass**.

## Open gaps for Codex

1. **iOS** was not run, so there is no iOS evidence.
2. **TalkBack** was not run. Autoplay is coded to stop when a screen reader is on, and the announcements were not heard on a device.
3. **Pause motion:** the in-app setting was not toggled separately. It uses the same `motionOff` flag as OS reduced motion, which was tested.
4. **Brand waits:** loading states still use the existing `MicrobeLoading` animation. The plan asks for the master mark where needed. Replacing the loaders touches many screens and was left alone. The Learn library keeps its microbe illustrations because they are content, not decoration.
5. **Banner spacing:** the banner's height follows its tallest scene, so one-line captions leave a gap above the controls.
6. **Sign-out on restart:** force-stopping Expo Go signs the fixture account out (the in-memory fixture session). This is existing behaviour, but it affects resuming a sim2 review.
7. **Website check:** forward and reverse were driven on a scripted animation clock in a hidden pane. Repeat them in a visible window on real trackpad or wheel hardware.
8. **Isolated build copy:** the production check and Metro ran from `/tmp/claude-1000/…/scratchpad/prodcopy`, an rsync of this checkout plus `packages/`, with its own `node_modules` and `.next`. The owner asked for this so the dev server on `:3210` stayed untouched; that copy is not part of the change.
9. **Running previews:** dev `:3210` (owner's tab), prod `:3211` (Claude tab "r29 build copy") and Metro `:8101` (Claude tab "r29 metro 8101") are all still running.
10. **`STATUS.md`** was not updated.
