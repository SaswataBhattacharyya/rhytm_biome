# Relay 04 — Claude result

**Status: SOURCE_READY**

All four items are implemented in `design-lab/` source within the write scope.

- Manifests, lockfile, shared contracts and fixtures, native package identity, planning docs and Codex host evidence are unchanged.
- No dependency change is needed.
- No GitHub or remote action was taken.

Web measurements come from **Claude's cloud harness**: an esbuild bundle of the real components with a `next/link` stub, run in headless Chrome 153 with SwiftShader. A "before" bundle built from the Relay 03 commit ran beside it for comparison.

The native changes are **source only**. This session has no Expo, Android emulator or React Native type packages, so the native files were only syntax-parsed with esbuild.

| Check | State |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm run web:build` | delegated to Codex — NOT RUN |
| Real-GPU browser fullscreen toggle (F11) on the host | delegated to Codex — NOT RUN |
| Android launch, Home / Explore / sheet / Back, large text, TalkBack | delegated to Codex — NOT RUN |
| Native TypeScript type-check | delegated to Codex — NOT RUN (only an esbuild syntax parse ran here, and it passed) |
| Web engine `tsc --noEmit` (harness tsconfig) | RUN — pass |
| Harness checks, before/after recordings, Relay 02 and 03 regressions | RUN — results below |

---

## 1. Changed files (all under `design-lab/`)

| File | Change |
|---|---|
| `web/microscope/engine.ts` | **FIELD-RESIZE-01.** `resize()` now calls `refit()` when the viewport changes. `refit()` rescales every mover (position and steer target) into the new size, then matches the density of a fresh load: <br>• Shrinking puts the most crowded or off-screen organisms to sleep. <br>• Growing wakes sleeping organisms in the sparsest places, then adds new ones by best-candidate sampling. <br>Organisms fade in and out over 0.6 s. Indices never change, so hit identities stay stable. Busy organisms (hovered, crossing, in an encounter) are never put to sleep. Small changes such as the mobile URL bar are ignored (6 % hysteresis), and capacity is capped at 120. Draw order is kept depth-sorted. `snapshot()` gains `capacity`, `field` and `halves`, and there is a new `resizeEvents()` hook. |
| `web/components/MicroscopeStage.tsx` | Releases an active crossing before `engine.resize()`, so the organism is rescaled with the rest. Exposes `__rbD0.resizeEvents()`. |
| `web/components/LowerAmbient.tsx` | **NEW, AMBIENT-LOWER-01.** `DriftLane`: one low-contrast SVG organism per gap between lower sections, using the existing light ambient treatment. No WebGL and no second lens. |
| `web/components/HomeContent.tsx` | Adds five drift lanes: before Meet the microbes, How testing works, Three areas and FAQ, and a quieter one above the footer. |
| `web/app/globals.css` | `.drift-lane` / `.drift` / `.drift-body` styles and keyframes. The organism stays inside the 72 px band above each heading. Light and dark opacity tokens, Pause freezes the motion and reduced motion parks the organism at a resting position. `.lower` gets `overflow-x: clip`. |
| `mobile/app/(tabs)/index.tsx` | **NATIVE-HOME-01.** Compact Home: <br>• one main action card <br>• one **Check in** row that opens Log, hidden when the main action is already the check-in <br>• compact status rows (active test, "Logged N of the last 7 days" → Progress, or a first-visit report row) <br>• a single **Meet the microbes** row that opens Explore <br>Mood and routine chips and the full knowledge list are removed from Home. |
| `mobile/app/(tabs)/explore.tsx` | Explore now holds the full knowledge library (`MeetMicrobes` + sheet) and the catalogue placeholder. `?section=catalogue` puts the catalogue first. |
| `mobile/src/components/knowledge.tsx` | **NATIVE-SHEET-01** focus lifecycle and safe-area height (details in section 2). The empty-card check is shown only in reviewer mode. |
| `mobile/src/components/ui.tsx` | `Screen` adds an opaque status-bar scrim and the `?reviewer=` deep-link handler. `StateSwitcher` renders only in reviewer mode. New `ListRow` (at least 56 dp, wraps under large text). |
| `mobile/src/theme/ThemeProvider.tsx` | `reviewer` / `setReviewer`, stored locally under `rb-d0-reviewer`. This is a local key, not the shared `PREF_KEYS`. |
| `mobile/app/settings.tsx` | Adds a "Reviewer tools" card with a Reviewer mode switch. Codex's Relay 01 edits are kept; the switch markup is factored into a local `Switch` row. |
| `README.md`, `ASSETS.md` | Relay 04 hooks, reviewer-mode activation and provenance of the original drift art. |
| `evidence/claude-session-r4/**` | Results JSON, screenshots, before/after recordings and scripts. |

---

## 2. Evidence by acceptance ID

### FIELD-RESIZE-01: field follows enlarge and shrink — MET (harness)

**Root cause (confirmed in code and harness).** Movers stayed in the old pixel space and the field count was set once. After widening, every organism sat in the old left strip, and the roaming lens over the right half was empty.

Results are visible microbes in the left/right halves, plus the number inside the lens. `field_before.json` and `field_after.json` have the full data.

| Scenario | Relay 03 (before) | Relay 04 (after) |
|---|---|---|
| 390×844 → 1440×900, 0.8 s after | left 38 / right **0**; lens **0**; total 39 | left 37 / right 41; lens 6; total 80 (+41 added) |
| … over the next 16 s (minimum per half; lens min / median / max) | right **0**; lens 0 / 0 / 0 | left ≥ 32, right ≥ 34, every third ≥ 20; lens 5 / 6.5 / 8 |
| … back to 390×844 | 39 active | 39 active (41 asleep); lens 1 / 3.5 / 7 |
| 656×800 → 1920×1080 | left 48 / right **0**; lens **0** | left 39 / right 40; lens 4 / 5 / 6 over 16 s |
| … back to 656×800 | 48 | 48 (32 asleep); lens 3 / 4 / 5 |
| Fresh load 1440×900 | lens 6 / 9 / 10 | lens 6 / 9 / 11 (unchanged path) |
| Fresh load 1920×1080 | lens 5 / 6.5 / 8 | lens 6 / 7 / 8 |

- **Screenshots:** `shots/r4_before_390_to_1440.png` (empty right half and empty lens) against `shots/r4_field_390_to_1440.png` (both halves covered, populated lens). Also `r4_field_656_to_1920.png`, `r4_field_1440_back_to_390.png` and `r4_field_fresh_1920.png`.
- **Recordings:** `video/r4_resize_before.mp4` and `video/r4_resize_after.mp4` (656 → 1440 → 656).

**Interactions across resize** (`field_interact.json`):

| Case | Result |
|---|---|
| Active crossing during resize | The crossing is released first: org #40 is handed back and rescaled. A new crossing then starts on the new layout (org #45, navbar). The engine never holds more than one crossing. |
| Hover latch during resize | The organism stays visible. The latch clears because the pointer is no longer over the moved target, which is the intended safe cleanup. |
| 12 rapid 390 ↔ 1920 toggles | Ends with 80 active (left 41 / right 39); capacity grew only to 86; no page errors. |

**Preserved.** These Relay 02 and 03 results are unchanged:

- density 1440 lens 8 / 9 / 10
- mid-scroll resize: progress and total still match
- hit-test: 0 violations across 1278 points
- wriggle: target latched and the matching card opens
- encounter phases at 8.6 / 13.2 / 15.3 / 16.9 s
- LIFE-01 bounds: 3 pushes, 38.7 px/s, 3.0 rad/s
- REVEAL-01: services at scrollY 910 / 860 with no glass
- ROAM-MOBILE-01: 15.5 %, 8 s
- crossings: 0 control-hit violations in all four runs

### AMBIENT-LOWER-01: subtle lower-homepage motion — MET (harness)

- Five drift organisms, one per gap. There are about 4.7–4.9 on screen on average across the page, but usually only one or two are in view at a time.
- The lower page has no WebGL and no lens.
- **Legibility check** (`ambient_results.json`): 40 animation phases at 390, 768, 1440 and 1920 px in both themes. Each organism's box was tested against every visible heading, paragraph, list item, button, summary, link, knowledge card, step and category chip, and the footer. **0 overlaps in all 320 samples.** Collapsed FAQ answers are hidden and excluded; an open answer is in normal flow above the lane.
- **Pause:** all five animations report `paused`, and positions moved 0 px over 1.5 s.
- **Reduced motion:** 0 drift animations; organisms rest at fixed positions with 0 overlaps; no horizontal overflow (scrollWidth 390).
- **Screenshots:** `shots/r4_lower_390_light.png`, `r4_lower_390_dark.png`, `r4_lower_1440_light.png`, `r4_lower_faq_1440_dark.png`. The footer lane runs at 40 % strength as the quiet fade-out.

### NATIVE-HOME-01: compact Home and Explore library — SOURCE ONLY (device checks NOT RUN)

| State (fixture) | Home shows |
|---|---|
| Pending test action (default) | Main card "Finish your test questionnaire" → Check in row → active-test status row → "Logged 5 of the last 7 days" row → Learn: Meet the microbes row |
| First visit | Main card "Choose your first test" (→ Explore with the catalogue first) → Check in row → "See what a report contains" row → Learn row |
| Partial failure | Main card "Log today / Start check-in" (opens Log; no duplicate Check in row) → test-status error banner with Retry → week row → Learn row |
| Loading | Compact skeletons |

- Mood, routine and symptom inputs remain only in Log. `/log?mood=` and other `?state=` deep links still work.
- All five tabs are unchanged and reachable. Home → Log works directly through the main action or the Check in row.
- **Reviewer mode** is off by default. Turn it on in Profile and display → Reviewer tools → Reviewer mode, or with `adb shell am start -a android.intent.action.VIEW -d "rhythmbiome-d0://?reviewer=1"` (`?reviewer=0` turns it off). It reveals the state switchers on Home, Log and Reports and the Explore empty-card check. All existing synthetic states remain testable.
- Font scaling is untouched: `allowFontScaling` stays at its default. Rows have a minimum height but no fixed height, so text wraps instead of truncating. Touch targets are at least 56 dp for rows and at least 48 dp for switches and chips.

### NATIVE-SHEET-01: sheet focus lifecycle and status-bar overlap — SOURCE ONLY (device checks NOT RUN)

- **Cause (likely, not confirmed).** The old code fired untracked `setTimeout` focus requests through `findNodeHandle`:
  - one to the title 150 ms after every content change, with no check that the Modal had shown
  - one to the opener 250 ms after close, which was never cancelled

  On rapid open and close, or after unmount, these can target a view that is detached or covered. Without the full warning text, the exact message remains unconfirmed.
- **Fix:**
  - Focus requests go through `focusLater()`, which returns a cancel function used as the effect cleanup.
  - The title is focused only after the Modal's `onShow` **and** once the content has settled.
  - Changing card, retrying, closing or unmounting cancels any pending request.
  - The opener is stored by key. Its focus is restored 350 ms after dismissal, and reopening first cancels the restore.
  - Closing is idempotent across Back, backdrop and Close.
  - Focus is sent with `AccessibilityInfo.sendAccessibilityEvent(ref, 'focus')`; `findNodeHandle` is removed.
- **Status bar:**
  - `Screen` draws an opaque canvas-coloured scrim over the top inset, so scrolled text no longer passes behind the Android system icons on any tab.
  - The sheet's maximum height is the smaller of 88 % of the window and the window height minus the top inset minus 24 dp.
  - The sheet header row wraps under large text.

---

## 3. Remaining issues and limitations

1. **Native is unverified.** Codex should run `npm run typecheck`, `npm run lint` and Expo on emulator-5554. The `sendAccessibilityEvent` argument has a defensive type cast that the RN 0.81 types may not need. If anything flags it, the fallback is the previous `findNodeHandle` + `setAccessibilityFocus` pair inside the same cancellable `focusLater`.
2. **Not captured here:** Android launch, card, Back, rapid open/close, large text at 200 % and TalkBack.
3. **Web results are harness-only (SwiftShader).** A real fullscreen toggle (F11) has not been checked on the host. The resize path is the same `window.resize` event.
4. **Lens count is slightly lower after a transition.** The median is 6.5 after 390 → 1440, against 9 on a fresh 1440 load, with the same total of 80. Woken and rescaled organisms keep their depth mix and narrow-screen 0.85 size scale, so in-focus counts differ a little. The lens stayed at 5 or more over 16 s, but tuning is possible if the owner wants identical counts.
5. **The drift lanes are deliberately sparse,** one organism per gap. Dark-theme drift organisms are faint by design.
6. `docs/implementation/STATUS.md` is outside my write scope, so Codex should record Relay 04 there. `web/microscope/skimmers.ts` is still an empty stub that Codex may delete.

---

## 4. Review instructions

**Web**

1. Run `npm run web:build`, then start the production server on 3210.
2. Load the page narrow (about 656 px), then go fullscreen (F11): microbes should fill both halves within about 1 s, and the roaming lens should show microbes. Exit fullscreen and check the field again.
3. Load fresh at full width for comparison.
4. Optional checks in the browser console: `__rbD0.snapshot().halves` and `__rbD0.resizeEvents()`.
5. Scroll past the service cards: one faint microbe crosses each gap between sections, never behind text. Turn on Pause in Display and check it stops; with OS reduced motion the microbes are still.

**Android**

1. Home should show one main card, Check in, status rows and Meet the microbes.
2. Tap Meet the microbes: Explore opens on the library. Open a card, press Back, then open and close rapidly. With TalkBack, focus should land on the card title and return to the row.
3. Scroll any tab: text should not pass under the status icons.
4. Turn on Profile → Reviewer tools → Reviewer mode: the state chips appear.
5. Repeat with system font size at its largest.

**Scripts:** `evidence/claude-session-r4/scripts/` holds `check_field.py`, `check_field_interact.py` and `check_ambient.py`, plus the Relay 02 and 03 regression scripts. Pass a base URL as the first argument where supported; the default is `http://127.0.0.1:4777/`.

**Stopped at M1.**
