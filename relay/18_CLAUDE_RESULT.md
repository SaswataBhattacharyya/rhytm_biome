# Relay 18 — Claude result: microbe loading animation (rev 2: rod, breaststroke)

**Status: DESIGN_READY (revision 2)**. This is a design handoff only. Codex owns the web and native components, their integration and their verification.

**Owner revision (rev 1 → rev 2):** the round crawler became a **slim rod** that **swims by breaststroke**. The cilia sweep forward folded, reach, then push back hard, which drives the body forward in a surge. A glide follows. This file replaces the rev 1 result.

**Deliverable:** `design-lab/evidence/claude-session-r18/loader.html`
- One standalone file of about 107 KB. It works offline.
- Hanken Grotesk is embedded from `design-lab/web/app/fonts`. There are no other external assets.

**What the preview shows:**
- compact and large versions in light and dark, in context ("Loading tests", "Checking payment", "Loading your report");
- animated versions beside still ones;
- a size ladder (20–96 px) with optional footprint outlines;
- **eight frames across one stroke**;
- an anatomy diagram and a spec table;
- a live demo of the accessible status;
- controls for Site Pause, simulated reduced motion, lap length (2.0–2.8 s) and footprint outlines.

**Scope:** I wrote only to `design-lab/evidence/claude-session-r18/` and to this file. I changed no component source.

## Findings to review first
1. **[Measured] Compact minimum is 24 px.**
   - At 20 px the rod is about 7 × 3 px and the cilia are hard to see. The swim reads only as a jerky orbit.
   - From 24 px the rod plus cilia read clearly.
   - Large is clear from 48 px.
2. **[Design decision] Light-theme contrast comes from the rim, not the fill.**
   - In light theme the body fill (`#D9B26A`) is only **1.99:1** on white.
   - The silhouette therefore comes from the rim and cilia, `#8A764F`: **4.39:1** on `#FFFFFF` and **4.16:1** on `#F8F9F8`.
   - In dark theme the rim, `#E9D6B1`, is **8.38:1** on `#0F3D3E` and **10.96:1** on `#1E242B`.
   - The illustration is decorative. The text label carries the meaning.
3. **[Design decision] Bubbles show the direction.**
   - A wake arc behind a rod read as a tail, so three fading outline bubbles sit on the path behind the body instead.
   - They give the still pose a direction.
4. **[Design decision] The motion is not uniform.**
   - Each lap has 4 strokes. In each stroke the rod almost stops while the cilia reach forward, then surges about half a quarter-lap on the push, then glides.
   - This reads as swimming, not rotation. The trade-off: the loader looks jerkier than a spinner, by intent.
5. **[Behaviour] Pause and still states.**
   - The site's Pause freezes a running loader in place, with no jump.
   - A loader that **starts** still shows the mid-push pose: body at about 10 o'clock, cilia sweeping back, bubbles behind. That happens under reduced motion, when Pause is already on, or with `.is-still`.

## 1. Visual spec (viewBox `0 0 100 100`, fixed square footprint)

| Part | Compact (24–32 px, default 24) | Large (48–96 px, default 64) |
|---|---|---|
| Path | Circle around (50, 50), clockwise, R 26. Not drawn | R 28 |
| Body | Rounded rect 35 × 15.2 (end radius = half-width), long axis along travel. Rim stroke 4.4 | 34 × 12.4 (≈ 2.7 : 1). Rim stroke 2.3 |
| Lean into the turn | +8° nose-in from the tangent | Same |
| Cilia | 3 pairs, length 8.6, stroke 4.2 | 4 pairs, length 9.2, stroke 1.9 |
| Cilia placement | From +0.55 rx (shoulders) to −0.45 rx. The rear pair is 12 % shorter. Outer flank 1.05 × length and 1.08 × amplitude; inner flank 0.95 × and 0.92 ×. Quadratic curve, bend 0.16, round caps, roots under the rim | Bend 0.20 |
| Bubbles | 3 outline circles behind the body on the path, at 60° / 80° / 97°. r 3.6 / 2.8 / 2.1, stroke 2.6, opacity 0.55 / 0.36 / 0.20 | At 56° / 72° / 86°. r 2.7 / 2.1 / 1.6, stroke 1.3, opacity 0.55 / 0.38 / 0.22 |
| Interior | None (for legibility) | Two membrane lines at ±0.5 ry (rim colour, 38 %, stroke 0.9). Elongated nucleoid loop 0.46 rx × 0.30 ry with a gentle ripple, offset 1.5 toward the tail, stroke 1.4. Three granules, r 0.8 |

**Colours**

| Role | Light | Dark |
|---|---|---|
| Body | `#D9B26A` | `#D9B26A` |
| Rim, cilia, bubbles | `#8A764F` | `#E9D6B1` |
| Nucleoid and granules | `#7A6447` | `#6E5A3C` |

The rim colours are the microscope's `rimColor(ochre, theme)`.

**Status layout:** unchanged from rev 1.
- **Compact row:** `inline-flex`, gap 8 px, minimum height 24 px.
- **Large block:** column, gap 12 px, reserved minimum height 160 px.

## 2. Motion spec (one clock: `--rbl-T`, default 2.4 s per lap; 4 strokes per lap, each T/4 = 0.6 s)

**Cilia stroke.** All pairs move together. Rear pairs lag by up to 3.5 % of a stroke.

Angles are measured from straight out (perpendicular to the body); + means toward the tail. `s` = +1 for the inner flank and −1 for the outer flank. `a` = 0.92 (inner) or 1.08 (outer).

| Phase | Angle (× s·a) | Length | Easing to next |
|---|---|---|---|
| 0 % glide, trailing | +46° | 86 % | `cubic-bezier(0.35, 0, 0.45, 1)` |
| 20 % recovery, folded, sweeping forward | +10° | 58 % | `cubic-bezier(0.3, 0, 0.5, 1)` |
| 40 % reach | −58° | 100 % | `cubic-bezier(0.55, 0, 0.35, 1)` |
| 58 % end of power sweep back | +54° | 100 % | `cubic-bezier(0.3, 0, 0.6, 1)` |
| 100 % | = 0 % | | |

**Surge and glide (orbit).** Within each stroke, the body moves along that stroke's 90° of arc as follows:

| Stroke phase | Share of the 90° covered | Easing to next |
|---|---|---|
| 0 % | 0 | `cubic-bezier(0.3, 0.5, 0.6, 0.9)` (glide fading into recovery) |
| 40 % (reach) | 0.10 | `cubic-bezier(0.6, 0.05, 0.75, 0.6)` (power stroke, surge) |
| 58 % | 0.62 | `cubic-bezier(0.12, 0.6, 0.5, 0.85)` (glide, decelerating) |
| 100 % | 1.0 | |

The web version generates the orbit `@keyframes` from this table: 4 strokes × 3 rows, ending at 360°.

**Body pulse** (per stroke):

| Phase | Scale |
|---|---|
| 0 % | 1 |
| 40 % (reach) | (0.95, 1.08), gathered |
| 58 % (push) | (1.06, 0.92), stretched |
| 100 % | 1 |

**Loop.** The stroke and pulse are exact quarters of the lap, so the loop is seamless at any T in the tunable range of 2.0–2.8 s.

**React Native translation (proposal for Codex)**
- **Clock:** one shared value `t ∈ [0, 1)` that loops linearly over T, using Reanimated or `Animated.loop` with the native driver.
- **Orbit:**
  - `k = floor(4t)` and `u = frac(4t)`.
  - `rotate = 90·(k + P(u))`, where `P` interpolates (0 → 0, 0.4 → 0.1, 0.58 → 0.62, 1 → 1) with the easings above.
- **Each cilium:**
  - `u_i = frac(4t − p_i)`.
  - angle = `s_i · a_i · A(u_i)`, with A = (0 → 46, 0.2 → 10, 0.4 → −58, 0.58 → 54, 1 → 46) degrees.
  - Length scale = (0.86, 0.58, 1, 1, 0.86).
- **Pulse:** same `u`, using the table above.
- **Drawing:** react-native-svg primitives (rect, quadratic paths, circles). That is 6 or 8 cilia transforms per frame.
- **Still:** render at `t = 0.875`, which is stroke phase 0.5 (mid-push). Do not start the loop.
- **Lifecycle:** stop the loop when the loader unmounts or goes offscreen.

**Web CSS (in the preview)**
- Classes are `.rbl`, `.rbl--compact` and `.rbl--large`. Set the size with `--rbl-size` and the lap with `--rbl-T`.
- Each cilium has the custom properties `--s`, `--a` and `--p`, which are used inside `@keyframes`.
- The orbit keyframes are injected once by script (`injectOrbitKeyframes`). For production, Codex can inline them as static CSS; there are 13 stops.
- **Codex to verify in Safari and Firefox.** I checked Chrome only. Keyframes that read custom properties are the part most likely to differ.

## 3. Reduced motion and Pause
- **Triggers:** any one of these:
  - `@media (prefers-reduced-motion: reduce)`;
  - `[data-motion='paused']` on an ancestor (the site's Pause);
  - `.is-still` on the loader.
- **Effect:** each trigger sets `animation-play-state: paused` on every part.
- **Still pose:** mid-push, with the cilia sweeping back, the body stretched slightly and the bubbles behind it. It still reads as "on its way". The label carries the state.
- **Where the preview demonstrates it:**
  - still cards in both themes;
  - the still row in the size ladder;
  - the frame strip (frame 300 ms, marked *);
  - `screens/os_reduced_motion_fullpage.png`.

## 4. Accessibility pattern (unchanged)
- **SVG:** `aria-hidden="true" focusable="false"`.
- **Status region:** render a `role="status"` region before loading starts. Set its text once, then once more on completion. Never re-render the text while the loader animates.
- **Progress:** show no percentage and no timer.
- **Left to Codex:** wording for slow, offline, failure and cancel states, and checkout behaviour.

## 5. What I checked (Chrome 153, headless Playwright; `motion_check.py` → `motion_check.json`)

| Check | Result |
|---|---|
| Orbit runs, non-uniformly | Orbit angles sampled at 150 ms steps: 11.6, 78.1, 89.3, 97.2, 121.6, 171.8°. The steps vary between surge and glide, as designed |
| Cilia move as paired strokes | 8 distinct stroke angles at one instant on the large loader: inner and outer flanks mirror each other with the front-to-back lag |
| Seamless loop | Pixel-identical at t = 0 and 2.4 s, and at 0.2 s and 2.6 s. Different at 1.2 s |
| Site Pause and simulated reduced motion | Orbit and every cilium transform unchanged over 500 ms |
| OS reduced motion | Motionless, mid-push pose; the note is shown |
| `.is-still` instances | Motionless |
| Fixed footprint | Rendered boxes exactly 20/24/32/48/64/96 px. The large status block is 160 px |
| Decorative SVG | All 67 loader SVGs have `aria-hidden="true"` and `focusable="false"` |
| Status demo | "Loading tests", then "Tests loaded" |
| Console errors | 0 |
| Visual review | 3× screenshots in `screens/` and `loader_preview.mp4` (about 7 s, light and dark) |

**Not checked (all for Codex):**
- Safari, Firefox, Android and iOS;
- screen readers;
- frame cost on low-end devices;
- integration into real loading states.

## 6. Files (`design-lab/evidence/claude-session-r18/`)
- `loader.html`: the preview, which is the deliverable.
- `loader_preview.mp4`: the recording.
- `motion_check.py` and `motion_check.json`: the checks above.
- `screens/`:
  - `context_light_dark.png`
  - `sizes_3x.png`
  - `frames_3x.png`
  - `anatomy_3x.png`
  - `os_reduced_motion_fullpage.png`
  - `preview_fullpage.png`
