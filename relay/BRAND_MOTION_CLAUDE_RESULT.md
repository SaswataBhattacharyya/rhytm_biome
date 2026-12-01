# Brand motion — Claude result: app opening and test intros

**Status: DESIGN_READY.** This is an owner-direct request from 27 Nov 2026. Codex had not issued a relay task for it, so this file has no relay number. It is a design handoff only. Codex owns the native and web implementation, the feature flag and verification.

**Owner request (summary):**
- App opening uses the main Rhythm Biome logo. The outer dots turn clockwise and the arcs turn anticlockwise; the centre stays fixed. RHYTHMBIOME then appears below and Home opens.
- A progress bar appears only if something has to download.
- Each test gets a similar small animation when the user opens it.
- The test animations must be removable if the CEO does not like them.
- Everything must stay light enough for any OS, any phone RAM, and PCs.
- The Relay 18 microbe loader stays for every other wait in the app.

**Deliverables:** in `design-lab/evidence/claude-session-brand-motion/`.
- `brand_motion.html`: a standalone preview of about 118 KB that works offline. It has interactive phones in light and dark, a slow-start simulation, the three test-intro modes, reduced motion and a spec table.
- `brand_motion_preview.mp4`: a 20 s recording.

**Scope:** I wrote only to that folder and to this file. I changed no component, token, manifest or asset.

## Findings to review first
1. **[Design decision] The logo is reused, not redrawn.**
   - The geometry is copied verbatim from `02_icon/full/svg/*` and `01_logo/stacked/svg/*`.
   - Each icon is split into its three existing layers: 18 dots, 3 arcs and the centre mark.
   - Both outer layers repeat every **120°**, so a one-third turn ends exactly on the static logo. There is no snap at the end, and a waiting loop can stop after any turn.
   - **[Measured]** The layered render matches the official file. The master icon differs by at most 4/255 per pixel. The gut icon has 5 anti-aliased edge pixels above 32/255, out of 40 000.
2. **[Recommendation] Ship vector code, not video files.**
   - The owner wrote "loading videos". Videos would cost hundreds of KB to MBs each, need a decoder at launch and blur at large sizes.
   - This design is two rotating layers per icon: about 1.2 KB per icon plus about 5 KB for the wordmark. It needs no Lottie or other library.
   - The MP4 is for review only.
3. **[Platform constraint] The first frame is static, on purpose.** **[Likely]**: Codex should confirm against current platform documentation.
   - iOS launch screens cannot animate.
   - The Android 12+ system splash can show only an icon, inside a circular mask (icon area 288 dp, visible circle 192 dp, with no icon background).
   - So the system splash shows the **still full icon, 144 dp, centred**. The app's own splash view renders the same icon at the same size and position, then animates.
   - If those sizes do not match, users will see a jump.
4. **[Recommendation] Keep the opening short and never block a ready app.**
   - With the app ready, the sequence takes about 1.3 s after the app is visible: 900 ms turn, 150 ms hold, 250 ms fade.
   - Warm resume shows no splash.
   - On the **website**, add no splash. It would delay first paint and search indexing. The app opening is native only.
5. **[Recommendation] Make the test intro switchable remotely, with three modes.**
   - **Full screen (as asked):** 0.95 s each time a test opens. Users open tests repeatedly, so this is a real cost.
   - **In the page header:** the same motion on the test page's icon. It adds no wait.
   - **Off:** a plain screen change.
   - Codex should read the mode from a remote setting such as `motion.testIntro = 'interstitial' | 'header' | 'off'`, so the CEO's decision needs no app release. Remote configuration is backend work, so Codex owns the contract.
   - My recommendation is the header mode, if the CEO finds full screen slow.
6. **[Gap] Protein has no icon.**
   - The app has a protein test, and `reportPalettes.protein` exists, but the logo system has no protein icon. The preview uses the **master icon** as a stand-in.
   - The biobank icon exists but is not an app test.
   - The owner or brand designer should decide whether protein needs its own icon.
7. **[Constraint] Infant and Pet are internal until launch** (logo README). They are in the preview, labelled "internal", and must stay hidden in public builds until release.

## 1. Shared motion: "the turn"

| Layer | Motion |
|---|---|
| Dots (18 circles) | rotate 0 → **+120°** (clockwise) about the icon centre |
| Arcs (3 paths) | rotate 0 → **−120°** (anticlockwise) |
| Centre (core shape) | fixed |
| Easing | `cubic-bezier(0.65, 0, 0.35, 1)` (ease-in-out) |
| End state | identical to the static icon; reset the transforms to 0 afterwards with no visible change |

**Build structure:** draw each layer as its own vector and rotate the **whole layer view**, not paths inside one SVG.
- **Web:** three stacked `<svg>` elements, rotated with CSS or WAAPI `transform`, which the GPU composites.
- **React Native:** three `react-native-svg` layers, each in an `Animated.View`. Rotate them with the native driver or Reanimated on the UI thread, so no JavaScript runs per frame.

## 2. App opening (native)

| Step | Time | Detail |
|---|---|---|
| System still frame | 0 | iOS launch screen or Android system splash. Full icon, 144 dp, centred, on the theme background |
| Hand-off | — | The app's splash view mounts with an identical first frame |
| Turn | 0–900 ms | See section 1 |
| Wordmark | 350–750 ms | Opacity 0 → 1, rises 8 dp, `cubic-bezier(0.2, 0, 0, 1)`. Size 254 × 21.6 dp, 32 dp below the icon, horizontally centred. Icon position never changes |
| Hold | 900–1050 ms | |
| Exit | 1050–1300 ms | Splash fades out over the already-rendered Home |

**When the app is not ready after the hold:**
- Repeat turns in a **1.2 s rhythm**: a 900 ms turn, then a 300 ms rest.
- When ready, finish the current turn, then exit. The finished turn always ends on the logo, so the exit is seamless.
- **Progress bar:** show it only for a real download whose size is known.
  - It fades in 200 ms. It is 180 × 4 dp, radius 2, 36 dp below the wordmark.
  - Colours: fill in the icon colour; track in the icon colour at 22 %.
  - The label under it shows real amounts. The preview uses synthetic text: "Downloading content · 3.1 of 8.0 MB".
  - Use `role="progressbar"` with a real `aria-valuenow`, or the native equivalent.
  - If the size is unknown, show no bar: the rhythm loop is enough.
  - Codex owns the wording for long waits, being offline and failures.

**Themes** (official logo colourways):

| | Background | Icon | Wordmark |
|---|---|---|---|
| Light | Alabaster `#F8F9F8` | Deep Bronze `#94592A` | Deep Bio-Teal `#0F3D3E` |
| Dark | Deep Bio-Teal `#0F3D3E` | Copper `#B87333` | Alabaster `#F8F9F8` |

**[Note]** The app's dark canvas is charcoal `#1E242B`, so the splash fades from teal into charcoal. If that looks wrong on a device, use the `dark` logo on charcoal instead.

**Reduced motion:** nothing rotates. Show the logo and wordmark still, keep them until the app is ready (at least 600 ms), then fade over 200 ms. The progress bar still shows if needed.

## 3. Test intro

**Colours** (existing `reportPalettes` in `shared/src/tokens.ts`):

| Theme | Background | Icon | Name label |
|---|---|---|---|
| Light | palette `background` | palette `foreground` | charcoal `#1E242B` |
| Dark | charcoal `#1E242B` | palette `background` (avoids a bright full-screen flash at night) | alabaster `#F8F9F8` |

**Mode `interstitial` (full screen)**, 0.95 s:
1. **Start:** build the test page underneath immediately, so the intro adds no network wait.
2. **0–160 ms:** the overlay fades in. The icon (120 dp, centred) scales from 0.9 to 1 over 300 ms.
3. **0–700 ms:** the turn.
4. **220–520 ms:** the test name fades in 26 dp below the icon, rising 6 dp.
5. **750–950 ms:** the overlay fades out, revealing the test page.

**Mode `header`:** a normal screen change (250 ms slide). The 68 dp header icon, on an 88 dp tile, turns once over 700 ms.

**Mode `off`, and any mode under reduced motion:** a normal screen change and a still icon.

**Mapping:**

| Test | Icon | Status |
|---|---|---|
| gut | gut | public |
| skin | skin | public |
| vaginal | vaginal | public |
| infant | infant | internal |
| pet | pet | internal |
| protein | master | no icon yet; see finding 6 |

**Accessibility:**
- The intros are decorative: hide them from screen readers.
- Focus moves to the test page title.
- The splash logo has the label "Rhythm Biome".

## 4. What I checked (Chrome, headless Playwright; `check.py` → `check.json`)

| Check | Result |
|---|---|
| Layered logo vs official SVG (master, 200 px) | Max difference 4/255, 0 pixels above 32 |
| Layered vs official (gut) | 5 of 40 000 edge pixels above 32 (anti-aliasing at layer edges) |
| After a full turn vs official | Identical to the rest state (max 4/255) |
| Directions mid-turn | Dots +53.7°, arcs −53.7°, centre 0° |
| Launch, app ready | 1580 ms from the still frame to Home (250 ms still + 1300 ms + timer overhead) |
| Launch, slow start (synthetic 3.6 s download) | Progress bar shown, reached `aria-valuenow` 100, Home at about 5.2 s after finishing the current turn |
| Full-screen intro | 975 ms to the test page; overlay removed |
| Header mode | Test page present at 0 ms; header rotation ran; no overlay |
| Off mode | No overlay, no rotation |
| OS reduced motion | 0 rotations; reached Home; no test overlay; note shown |
| Console errors | 0 |

**Not checked (all for Codex):**
- Android and iOS builds, including the system-splash hand-off and matching its size;
- Safari and Firefox;
- low-end device frame times;
- the remote-config wiring;
- screen readers.

`check.py` expects copies of `rhythmbiome-icon-master-copper.svg` and `rhythmbiome-icon-gut-teal.svg` next to the HTML, named `ref_master.svg` and `ref_gut.svg`. I did not duplicate the brand assets into the evidence folder.

## 5. Files (`design-lab/evidence/claude-session-brand-motion/`)
- `brand_motion.html`: the preview, which is the deliverable.
- `brand_motion_preview.mp4`: the recording.
- `check.py` and `check.json`: the checks above.
- `screens/`:
  - `launch_frames.png`
  - `test_intro.png`
  - `test_page.png`
  - `preview_fullpage.png`
