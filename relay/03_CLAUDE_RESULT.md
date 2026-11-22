# Relay 03 — Claude result

**Status: SOURCE_READY**

Motion polish (WRIGGLE-01, CROSS-01, LIFE-01, small LIFE-02) is implemented in website source under `design-lab/`, and REVEAL-01 and ROAM-MOBILE-01 are corrected. Native UI, shared contracts and fixtures, package/config/lockfiles, planning docs and Codex evidence are unchanged. No new dependencies.

All measurements below come from **Claude's cloud harness**: an esbuild bundle of the real components with a `next/link` stub, served statically and driven by Playwright with Chrome 153 using SwiftShader (software GL). **They are not host evidence.**

| Check | State |
|---|---|
| `next build` / `next dev` on host | delegated to Codex — NOT RUN |
| Real-GPU browser check (desktop + phone viewport) | delegated to Codex — NOT RUN |
| Android / Expo | not in scope (native untouched); NOT RUN |
| `tsc --noEmit` over engine, layout, motion, crossings, hitTargets, components (harness tsconfig) | RUN — pass |
| Harness checks, recordings and the Relay 02 regression | RUN — results below |

---

## 1. Changed files (all under `design-lab/`)

| File | Change |
|---|---|
| `web/microscope/motion.ts` | **NEW.** Pure-TS behaviour model: seeded movers (drift / push / coast / turn / pulse / steer / pair / recoil) with bounded angular velocity and acceleration; escape-wriggle timeline `wriggleAt()`; `EncounterDirector` (LIFE-02); CPU mirror of the GPU deformation. |
| `web/microscope/crossings.ts` | **NEW.** `CrossingLayer` replaces the button orbits with seeded incidental crossings around hero CTAs and navbar controls. It is a Canvas2D overlay with `pointer-events: none`, hidden when idle. |
| `web/microscope/engine.ts` | Rewritten scene loop on `motion.ts`. It adds per-organism deformation uniforms, a latched hover freeze, crossing handoff (`beginCrossing` / `endCrossing`), the encounter link ribbon, review hooks (`setTime`, `previewWriggle`, `triggerEncounter`, `events`) and an extended `snapshot()`. The composite, blur and lens pipeline from Relay 02 is unchanged. |
| `web/microscope/shaders.ts` | The organism vertex shader gains midpoint-anchored `deform()` (bend, stretch, rock, plus squish and pull for round forms) and a per-strand phase attribute. The fragment shader gains a solid-dot mode for the encounter bead. |
| `web/microscope/layout.ts` | Per-point `pace` on the roam path. A new phone navbar excursion route keeps loop points below the reading block on stacked layouts (ROAM-MOBILE-01). |
| `web/microscope/hitTargets.ts` | Skips organisms that are hidden while they are handed to the crossing layer. |
| `web/microscope/skimmers.ts` | Retired. It is now an empty module (`export {};`). **Codex may delete the file.** I left it in place because deleting is a change to the file list. |
| `web/components/MicroscopeStage.tsx` | Wires in `CrossingLayer`. Adds `data-scene="live"` on `<html>` while the engine runs (removed on fallback and cleanup), the review params `?cross=demo`, `?crossSeed=`, `?encounter=1`, and new `window.__rbD0` hooks. |
| `web/components/HomeContent.tsx` | Adds a `.realm-runway` spacer after the hero, sized from `COMPOSITE_OFF_AT` and `TRANSITION_VIEWPORTS` (REVEAL-01). |
| `web/app/globals.css` | Runway rules: height 0 by default; full height only under `:root[data-scene='live']`, so reduced motion and the WebGL fallback have no empty gap. Adds a crossing overlay note. |
| `README.md`, `ASSETS.md` | Relay 03 sections: review hooks, skimmers retirement, provenance for the original encounter link art ("abstract link — not a depiction of conjugation"). |
| `evidence/claude-session-r3/**` | Harness results JSON, screenshots, 4 MP4 recordings and the scripts that produced them. |

---

## 2. Evidence by acceptance ID

### WRIGGLE-01: midpoint-anchored escape wriggle — MET (harness)

- **Sequence.** The timeline (`motion.ts → wriggleAt`, 1.9 s) is: opposing bend about the midpoint → reverse → stretch with recoil → rock of both halves → second, smaller bend → settle to 0. A softer follow-up runs after 3.4 s and then every 3.6 s at 0.55 gain while hover continues. The envelope eases in (×8/s) and out over 0.35 s.
- **Rendering.** Deformation happens on the GPU about the body midpoint. Rod and chain bodies are resampled with two-ring triangulation, so the silhouette actually curves; it is not a rigid rotation.
- **Filmstrip** (`shots/r3_wriggle_filmstrip.png`, data in `wriggle_filmstrip.json`). Changed-pixel share against τ=0 peaks at about 11 % for shortRod, 9 % for flagellate, 5 % for chain and 28 % for hairy. All forms return to near 0 at τ=1.9, which confirms the settle.
- **Morphology note (per task).**
  - Round and hairy forms do not bend. They use a short squish, pull and rock instead.
  - Chains bend more subtly (amplitude 0.5) because their individual cells would distort at higher amplitude.
  - Flagellate strands carry independent per-strand phase.
- **Target stability.** In the live harness, hovering a flagellate gave 10 samples from τ 0.25 to 1.98 with `target_transform_same: true` on every sample. A click at τ 2.05 opened the matching card ("A rod with two long strands"). The recording `video/r3_wriggle.mp4` shows a click at τ 0.75 opening "A rod-shaped illustration".

### CROSS-01: incidental crossings replace orbits — MET (harness), one item unmeasured

- **Orbits retired.** The repeating per-button orbit loop is removed (`skimmers.ts` is empty). Crossings are drawn from free-swimming organisms near a control. Selection requires all of these:
  - within a 110 px band of the control
  - heading toward the control
  - depth ≥ 0.3
  - radius ≤ 24 px
  - seeded chance check
- **Pacing.** A global cooldown of 6–12 s and a per-host cooldown of 14–24 s give quiet gaps. The organism keeps its identity and angle through the handoff.

| Run (engine-seconds) | Crossings | Passes (no crossing) | Gap between crossings | Hosts | Variants | Control hit violations |
|---|---|---|---|---|---|---|
| 1440 normal (70.1 s) | 2 | 11 | 44.9 s | hero "Book a kit", navbar "Book a kit" | corner | 0 |
| 390 normal (98.5 s) | 2 | 12 | 64.5 s | hero "How it works" | corner | 0 |
| 1440 `?cross=demo` (28.2 s) | 1 | 0 | – | hero "Book a kit" | edge | 0 |
| 390 `?cross=demo` (44.6 s) | 2 | 8 | 24.0 s | hero "Book a kit", navbar "Menu" | corner, edge | 0 |

- Recordings: `video/r3_cross_desktop.mp4` (1280×800, demo, 47 s) and `video/r3_cross_phone.mp4` (390×844, demo, 37 s). The phone log shows crossings at 1.7 s and 18.1 s (hero, edge) and at 35.0 s (navbar Menu, corner) with passes in between.
- Controls stay usable. The overlay has `pointer-events: none` and is hidden when idle. Hit-tests found 0 violations in all runs.
- **Hover, focus and press suppression is implemented but NOT MEASURED.** While the host is `:hover`, `:focus-visible` or `:active`, the crossing fades to 0.18 alpha. Codex should verify this on the host.

### LIFE-01: bounded steering, appendages, push/coast — MET (harness)

Sample of 31.7 engine-seconds:

- **Modes observed:** drift, push, coast, turn, pulse, steer and recoil. Pair is covered under LIFE-02.
- **Bounds:** at most 3 concurrent pushes (cap 3), maximum speed 38.7 px/s, maximum heading rate 2.95 rad/s. The aimed-turn cap is 3 rad/s; before the fix the instant heading set reached 5.65.
- **Appendages:** strands and hairs carry their own phase attribute and beat independently of body heading.

### LIFE-02: rare reproducible encounter — MET (harness), small scope

- **Phase timeline** with `?encounter=1`, which is deterministic and seeded: approach at 8.5 s → pair at 13.0 s (shortRod + flagellate, link peak 1) → separate at 15.3 s → cleared at 16.9 s.
- **Normal cadence:** the next encounter comes after 30–55 s, and only one runs at a time.
- **Pair art:** `shots/r3_encounter_pair.png` shows the pair with its abstract link ribbon and bead inside the lens. The link is original art and does not depict a biological process.
- **Interruption:** hovering a member during approach logs `interrupted` and clears the encounter.
- **Dialog:** engine time freezes while a knowledge dialog is open.
- **Lens-cued recoil:** a rare recoil (20 % chance on a rim pass, 12 s cooldown) appears in the logs, for example a chain at 2.3 s in the recording.
- Recording `video/r3_encounter.mp4` (24 s) is supplemental. The pair is small at this scale, so the snapshot timeline above is the primary timed evidence.
- **Deferred:** predation and any other vignettes.

### REVEAL-01: services only after full glass removal — MET (harness)

| Viewport | Composite off at scrollY | First service content visible | Progress at that point | Rim / sheen / handle |
|---|---|---|---|---|
| 1440×900 | 860 | 910 | 0.919, composite false | 0 / 0 / 0 |
| 390×844 | 800 | 860 | 0.926, composite false | 0 / 0 / 0 |

- Runway height is 878 px at 1440 and 824 px at 390.
- With reduced motion the runway is 0 px and the services heading sits at 924 px in a 900 px viewport, so there is no blank gap.
- The direct `#meet-microbes` anchor still works.

### ROAM-MOBILE-01: legible phone navbar excursion — MET (harness)

- **390 px:** the lens reaches the navbar "Menu" control; the minimum centre-to-control distance is 98 px against a lens radius of 133 px. The lens centre is over the headline block for 15.5 % of the loop, the longest stretch is 8 s, and that stretch is the navbar excursion itself. Screenshot: `shots/r3_roam_nav_390.png`.
- **1440 px:** the excursion reaches "Book a kit", and the lens is never over the headline block (0 %).

### Relay 02 regressions — PASS (harness)

Source: `r2_results.json`. I fixed two test-script bugs: a renamed snapshot field, and a `DOMRect.querySelectorAll` error in the ambient check. No product code changed for this.

| Area | Result |
|---|---|
| Overflow at 390 (home and stub, top and bottom) | none |
| Hit-test | 30 frames, 1287 points, 0 violations; all overlays have `pointer-events: none` |
| Learn (scene) | dialog opens with correct title and focus on Close; world paused while open; user Pause preserved after close |
| Learn (list) | opens same card; focus returns; missing, error and retry views work; Back closes |
| Reduced motion | no engine or overlay chunks requested; 0 targets; poster click and keyboard list open cards; panel float off |
| Panel float | idle animation `panel-float`, paused on hover, off with Pause |
| Ambient (stub) | 4 accents, none over the content column, hidden at 900 px |
| Density and gather | lens at 1440: 8–10 visible; enlargement ratio 1.35; composite off at p1; forward and reverse scroll identical |
| Page errors | none |

---

## 3. Known limitations

1. **Harness only.** SwiftShader timing and pixel output differ from a real GPU. Relay 02 already noted a SwiftShader-only banding artifact. Real-browser and `next` checks are delegated to Codex.
2. **The face crossing variant is rare.** It needs a control of at least 150×50 px; current controls produce corner and edge crossings.
3. **Normal crossing cadence is sparse by design:** 2 crossings in 70–100 engine-seconds. Use `?cross=demo` for review. Hover and focus suppression has not been measured.
4. The phone navbar excursion covers the headline for about 8 s in a roughly 55 s loop. This is the trade-off for a legible navbar pass.
5. Chain cells deform slightly under bend. Hairy and round forms use squish and pull rather than bend, as the task's morphology note allows.
6. LIFE-02 is limited to the pair vignette. Predation is deferred.
7. `skimmers.ts` is an empty stub for Codex to delete. I did not update `docs/implementation/STATUS.md` because it is outside my write scope; Codex should record Relay 03 there.
8. No dependency or cross-ownership changes are required.

---

## 4. Review instructions (reproducible)

All parameters are client-only and work on the home route.

| URL / hook | Purpose |
|---|---|
| `/?cross=demo` | Higher crossing chance (0.85) with short cooldowns. |
| `/?crossSeed=N` | Reseed crossings (default 3). |
| `/?encounter=1` | Start the pair encounter as soon as a suitable pair is visible (about 8–13 s). |
| `__rbD0.snapshot()` | Progress, composite, roam pose, hovered, `wriggleTau` / `wriggleEnv`, modes, encounter, crossing. |
| `__rbD0.setTime(s)` | Deterministic fast-forward (motion reset, then stepped at 1/30 s). |
| `__rbD0.previewWriggle(i, tau)` / `__rbD0.hover(i)` | Hold a wriggle pose or a hover freeze. |
| `__rbD0.forceCrossing()`, `crossLog()`, `crossingActive()` | Crossing review. |
| `__rbD0.triggerEncounter()`, `events()` | LIFE-02 review. |

Suggested host check for Codex:

1. `npm run dev -w web` (or your existing script).
2. Open `/?cross=demo` at 1440×900 and 390×844, wait about 40 s, hover a CTA during a crossing and confirm the crossing fades.
3. Open `/?encounter=1` and watch the pair inside the lens at about 13 s.
4. Scroll from top to bottom and confirm no service content appears until the rim, sheen and handle are gone.
5. Re-run the scripts in `evidence/claude-session-r3/scripts/`. They take a base URL: `BASE` at the top of each script. `check_r3.py` covers all IDs, `check_r2.py` the regressions, `rec_r3.py` the recordings.

**Stopped at M1.**
