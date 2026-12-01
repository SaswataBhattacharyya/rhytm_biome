# Relay 19 — Claude result: microbe wriggle and inner-page drift

**Status: SOURCE_READY.** This is a source handoff. Codex integrates it and verifies the production build and browsers.

**Write scope respected:**
- `design-lab/web/microscope/` (`motion.ts`, `engine.ts`, `hitTargets.ts`)
- `design-lab/web/components/MicroscopeStage.tsx`
- `design-lab/web/components/AmbientAccents.tsx`
- the ambient-accent rules in `design-lab/web/app/globals.css`
- evidence in `design-lab/evidence/claude-session-r19/`

No customer shell needed a change. There is no new dependency, deployment or push. Mobile is untouched.

## Summary
1. **Homepage catch and wriggle.**
   - Catch and escape decisions now use the **visible body contour**. Tails, cilia and the padded click target no longer count.
   - A mouse on the body **catches** the organism: it stays in place and bends and stretches in small waves with brief rests (1.15 s wave, 0.55 s rest; the first wave is strongest).
   - This works during the 3 s recovery, and a parked pointer can hold it past the end of recovery without starting a burst.
   - When the mouse moves more than 4 px off the contour, the organism returns to drift.
   - A fresh approach in a **4–20 px band** outside the contour cues one swim. The 0–4 px gap never does.
2. **Inner-page drift.**
   - Catalogue and account pages carry the **enlarged, in-focus look** from below the homepage glass: crisp rim, light membrane band, dotted nucleoid, and a soft halo in dark.
   - Organisms drift slowly and visibly, run and tumble, through measured free space:
     - **≥1240 px:** four organisms in the gutters beside the reading column.
     - **<1240 px:** one organism in the band **beside the back link**, between the header controls and the first content block. This covers phones down to 320 px and tablets.
   - Implementation is SVG plus CSS transforms only. Pause and reduced motion hold them still. The Admin Hub has none.

## 1. Homepage (`motion.ts`, `engine.ts`, `hitTargets.ts`, `MicroscopeStage.tsx`)

| Behaviour | Implementation | Tunable |
|---|---|---|
| Trigger band | `updateEscapes()` cues only when the pointer is moving, approaching, and its contour distance is within `ESCAPE.band = [4, 20]` CSS px. It also cues when one fast frame jumps clean across the band (last frame > 20 px, now < 4 px). The 0–4 px gap and the body itself never cue. | `ESCAPE.band` |
| Existing gates kept | Armed (`ESCAPE.rearm` 34 px back-off), not bursting/recovering, max 3 concurrent, visible and selectable, not in an encounter or crossing. The 30–40 px burst, the turn/push/coast and rod propulsion are unchanged. | unchanged |
| Catch | New `updateCatch()` runs after the escape cues each frame. If the mouse is inside the visible body contour (`bodyDistanceCss ≤ 0`) of a usable organism that is not bursting, that organism is frozen in place and the catch wriggle starts at once. A burst in progress is never caught. | — |
| Wriggle | `caughtWriggleAt()` replays the opening of the WRIGGLE-01 curves (bend, reverse, reach, rock) compressed into 1.15 s waves with 0.55 s rests. Gain is 0.85 for the first wave, then 0.6 ± 0.08. It eases to straight before each rest. | `CATCH_WAVE` |
| Hold past recovery | A frozen organism's recovery clock keeps running (`stepMover`), so recovery ends on time while it is held. A catch disarms the organism (`escArmed = false`), so a parked or jittering pointer can never launch a burst. It re-arms only after the pointer backs off beyond 34 px. | — |
| Release | The organism is released when the pointer is more than `ESCAPE.band[0]` (4 px) outside the contour, leaves the page, a card opens, Pause is turned on, or the scene stops being interactive. It then drifts again, or finishes recovering. A re-catch within 0.4 s continues the same wave, so a momentary pointer blip doesn't restart it. | — |
| Click | Mouse hover no longer latches the padded hit target (`HitTargets` option `mouseLatch: false`). The target keeps following the body, which the catch holds still, so clicking the caught body opens its card. | — |
| Unchanged paths | **Touch and pen:** the target latch and hover wriggle are unchanged. **Keyboard:** "Meet the microbes" is unchanged. **Pause, an open card, reduced motion and the static poster:** no live loop, as before. **Magnifying-glass scroll sequence:** unchanged. **`?escape=0`:** restores the pre-Relay-17 mouse latch. | — |
| Removed | The Relay 17 deferred latch (`latchPending`, `LATCH_SETTLE_MS`, `lastPointerMove`). The contour catch replaces it. | — |
| Small engine fix | The first frame after a resume could have a slightly negative `dt`, because its rAF timestamp can precede the `performance.now()` taken in `start()`. `dt` is now clamped at ≥ 0. This was pre-existing; the clock stepped back a few milliseconds. | — |
| Review hooks | `__rbD0.caught()`, `__rbD0.catches()` (catch and release log with reason). `snapshot().caught` and `.caughtWriggle`. `organisms()[i].caught`. | — |

**Limit:** the contour is the undeformed body. While the body bends during a wriggle, the 4 px release margin absorbs the difference.

## 2. Inner pages (`AmbientAccents.tsx`, `globals.css`)

- **Look.**
  - Four forms in the field palette, at the sizes seen under the glass.
  - On wide screens: rod about 72 px with cilia, flagellate about 120 px with tails, round form about 64 px, chain about 80 px.
  - On phones: one rod, 38–62 px depending on the free band.
  - Each organism is built from the shared shape model (`shapeOf` / `shapeToSvg`), with rim (`rimColor`), a clipped membrane band, a dotted nucleoid, and a halo in dark only.
  - Opacity is 0.86 in light and 0.92 in dark.
- **Motion.**
  - Run and tumble:
    - each run eases along the body axis at 6–11 px/s;
    - swimmers then turn in place for 1.6 s toward the next run;
    - round forms turn slowly and chains sway.
  - There is also a small CSS bob (±4°, 1.7 s for swimmers, 3.6 s otherwise).
  - The keyframes are generated after measuring each zone, so headings match the real path at every width. They regenerate on resize via a ResizeObserver.
  - Each organism starts partway through its loop. Nothing is drawn until the zone has been measured.
- **Where they go.**

  | Width | Placement |
  |---|---|
  | ≥1240 px | Four zones in the gutters. Each zone ends 474 px from the centre (the column is ≤860 px). The vertical bands are clamped to the shell height. |
  | <1240 px | One lane. Left edge: 24 px right of the back link. Top: 8 px below the header's visible controls (measured, so it works when the header wraps to three rows on 320/360 px phones). Bottom: 10 px above the next content block. The lane is at most 360 px wide and needs at least 96 × 40 px. Pages that don't start with a back link get no lane. |

- **Safety.**
  - `pointer-events: none`, `aria-hidden`, `z-index` below content.
  - Pause: `[data-motion='paused']` sets `animation-play-state: paused`.
  - Reduced motion: `animation: none !important`. This is needed because the drift keyframes are set inline. The still first pose remains.
  - The Admin Hub shell does not use the component.

## 3. Checks

All checks ran on the SPA harness: an esbuild bundle of the current design-lab source using the **synthetic catalogue, account and order fixtures**, not a Next production build.
- **Homepage:** Chromium with SwiftShader WebGL2 and real `page.mouse` events.
- **Inner pages:** Chromium.

**Homepage sequence** (`check_web19.json`, clip `r19_home_catch.mp4`, 36 s, flagellate #34; the clip has step labels and a red cursor dot):

| Step | Result |
|---|---|
| 1 Escape | Cue at **19.6 px** from the contour; 38.5 px burst; in `recover` at 1.25 s |
| 2 Catch inside recovery | Caught while `recover` (pointer 9.4 px inside the contour). **0.0 px** movement over 1.2 s; wriggle running |
| 3 Held past recovery | 3.6 s more: recovery finished, **still caught**, **0 new swims**, moved 0.0 px, wriggle still running (tau 6.9 s) |
| 4 Stationary pointer on the body | ±0.8 px jitter for 0.6 s: **0 swims**, still caught |
| 5 Release | Released at **7.6 px** off the contour ("pointer off body"); 0 swims while backing off; drifted 16 px in 1.5 s |
| 6 Fresh approach after release | Second swim, cue at **19.7 px** |
| 7 Click the caught body | Card **"A rod with two long strands"** (flagellate) opened; engine clock did not advance while the card was open; one scene canvas. In a separate run (`/tmp/click19`), the short rod opened **"A rod-shaped illustration"** |
| 8 Parked pointer in the band | One jump to 12 px from a short rod's contour → **one** swim (cue 12.4 px). Pointer then parked for 4.5 s through burst, coast and the whole recovery: **0 further swims**. Four repeat trials gave the same result |

- All logged cue distances are inside the band: 19.6, 19.7, 12.4. No console errors.
- **Catch wriggle timeline** (computed from `motion.ts`, all four forms): wave 0–1.15 s, rest 1.15–1.71 s, wave 1.71–2.85 s, …; peak bend 0.51 rad for the first wave and 0.41 rad later (short rod).

**Inner pages** (`check_ambient19.json` for desktop, `check_ambient19_phones.json` for <1240 px; clip `r19_inner_drift.mp4`, 33 s):
- **Matrix:** pages `/tests/<gut>` (catalogue detail), `/products/<slug>`, `/account`, `/orders`. Widths 1440, 1280, 1024, 390, 360, 320. Light and dark themes.
- **Counts:** 4 organisms at ≥1240 px; 1 at every width below that, including 320 px.
- **Visible drift:** desktop 2–18 px/s over a 3 s sample, depending on run or turn phase. Lane 0.4–12 px/s; the lane's run speed is 11 px/s with 1.6 s turns.
- **Clearance:**
  - Every organism's animation was sought through **80 poses per loop**: 7,680 poses over 48 cases.
  - Each pose's reach circle was tested against all text line boxes, links, buttons, inputs, labels, images and icons, media/cards, and the header CTA: **0 overlaps**.
  - An earlier run reported 0–2.3 px "overlaps" at 320/360 px. That was my check's error: it measured a rotated element's bounding box. It now uses the unrotated size. On screen, the lane is 8 px below "Book a kit".
- **Controls:** `elementFromPoint` at every organism centre never returns the accent. The back link stays hit-testable on every page.
- **Pause:** the real **Menu → Display → "Pause background motion"** toggle (`aria-pressed=true`, `data-motion=paused`) left all 4 organisms motionless for 2 s. The attribute check passed on all 48 cases.
- **Reduced motion** (`reduced_motion='reduce'`): 0.0 px/s everywhere; first pose shown.
- **Admin Hub** (`/admin`): 0 ambient elements.
- No console errors on these pages.

**Static checks:**
- `tsc --strict` on `motion.ts`, `engine.ts` and `hitTargets.ts`: 0 errors in `web/microscope`. The `shared/` errors that remain come from the generated API types, which I did not sync; they are Codex-owned.
- **Not run:** a TSX typecheck of `AmbientAccents.tsx` and `MicroscopeStage.tsx`. `@types/react` is not installed and installs are blocked in this session. esbuild compiles both cleanly.

## 4. Limits and handoff notes for Codex
- **Production build and typecheck:** run `npm run typecheck`, `lint` and a production build, then rerun the checks against `next start`.
  - `/account/tests` became an async server page. The SPA harness cannot render it (React #482); this is a harness limitation, not caused by this change. It uses the same `AccountPage` shell, so it gets the same lane.
- **Browsers:** Chrome only. Verify Safari and Firefox:
  - inline `animation-name` with generated `@keyframes`;
  - `clip-path` on SVG groups;
  - `translate3d` + `rotate` keyframes.

  Also check touch on a real phone; the latch path is unchanged.
- **Long titles and real content:** the lane is measured live and needs no copy change. If the first row of a page is not a back link, that page shows no phone accent by design.
- **Tunable constants:**
  - Homepage: `ESCAPE.band`, `ESCAPE.rearm`, `ESCAPE.recover`, `CATCH_WAVE`.
  - Inner pages: `GUTTER_MIN`, `LANE_MIN_H`, `LANE_MIN_W`, `LANE_MAX_W`, and the per-accent `size`, `speed` and `path`.
- **Evidence** (`design-lab/evidence/claude-session-r19/`):
  - `r19_home_catch.mp4`, `r19_inner_drift.mp4`
  - `check_web19.py/.json`, `check_ambient19.py`, `check_ambient19.json`, `check_ambient19_phones.json`, `rec_ambient19.py`
  - `screens/`: homepage frames, inner pages at desktop, tablet and phone in both themes, and the homepage below-glass reference.
