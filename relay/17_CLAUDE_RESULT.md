# Relay 17 — Claude result: directional microbe escape

**Status: SOURCE_READY** (prototype source handoff; Codex owns integration, build, browser verification and follow-up)

Changed files, all inside the write scope:
- `design-lab/web/microscope/motion.ts`
- `design-lab/web/microscope/engine.ts`
- `design-lab/web/microscope/hitTargets.ts`
- `design-lab/web/components/MicroscopeStage.tsx`

The renderer, frame loop and shaders are unchanged. There are no new dependencies, and nothing outside this scope was written. The clip was sent to the owner in chat because no evidence folder is in scope (§5).

## Findings to review first
1. **[Measured, visual]** The 30–40 px burst is shorter than the twin-tailed rod's tails. After a head-on escape, the tail tips end at or near the cursor (see clip, left). The behaviour matches the brief: the tails trail from −X and the body swims toward +X. However, the escape reads less clearly than for the short rod. If the owner wants the tails to clear the cursor, the twin-tailed rod needs about 60–70 px. I kept the brief's range.
2. **[Design decision]** A hit target (radius ≥ 24 px, and wider than a rod's flank) can be reached before the 20 px cue, and today hovering freezes the organism. While the mouse is still moving, the hover hold now waits **200 ms (wall clock)** for the pointer to settle. If it settles, the existing hold and wriggle apply as before. If it keeps approaching, the escape can start.
   - Touch and pen hold at once, as before.
   - An organism that cannot escape (disarmed, frozen or busy) also holds at once.
   - Without this change, broadside approaches to larger rods and most approaches to chains never escaped.
3. **[Design decision]** An escaping organism is never frozen by hover, and its hit target does not latch, so it keeps following the live body. Measured offset between target and body during recovery: **0.4–0.6 px**. A click during recovery opens the card. Once it has recovered, the ordinary hold applies again. If the pointer is still over it at that point, the hold and wriggle start then.
4. **[Harness limit]** SwiftShader renders slowly (about 3–10 fps, slower in the roaming-glass composite at 1440 px). Each engine frame is capped at 0.1 s, so the clip plays in slow motion and some cue distances are logged a frame late (14–19.9 px). The chain test was intermittent because its large target often overlaps header exclusions, which makes it unselectable; the escape is then correctly refused ("no selection target"). Codex should confirm feel and timing on real hardware at 60 fps.

## 1. Behaviour

```mermaid
stateDiagram-v2
  [*] --> Armed
  Armed --> Turn: mouse moving, relative approach, ≤20 CSS px from the visible body
  Turn --> Push: curved turn (rods) / gather (round, chain)
  Push --> Coast: ~40% of the 30–40 CSS px burst at peak speed
  Coast --> Recover: burst covered, or speed down to drift
  Recover --> Disarmed: ~3 s ordinary drift
  Disarmed --> Armed: pointer >34 CSS px away, or pointer left
```

**Cue (engine, each frame, mouse only)**
- The pointer must be within **20 CSS px of the visible body outline**. Appendages are excluded: the distance is measured to a capsule or circle in the body's live pose and scale.
- The mouse must actually move (≥0.75 px since the last frame), and the pointer–body distance must shrink (≥0.25 px) since the last frame.
- The organism must be armed, not frozen, fully faded in, in focus inside the glass (or in a cleared field), at depth ≥0.35, and currently have a selection target.
- It must not be in an encounter, crossing, recoil or steer.
- At most 3 organisms burst at once.

**Parked cursor.** Without movement there is no cue. An organism that recovers next to a parked pointer stays disarmed until the pointer is more than 34 px away or leaves the window. It therefore never loops.

**Per form** (`triggerEscape` / `stepEscape` / `escapeDeform` in `motion.ts`):

| Form | Turn | Push direction | Body flex |
|---|---|---|---|
| Twin-tailed rod | Turns until local +X points away (tails trail from −X); head-on turns away from the cue's side. Glides forward through the turn (curved C-start), 0.14–0.44 s | Along +X | C-bend toward the turn, then the existing escape wriggle at 32 %, damped |
| Short bristled rod | Pivots ≤90° so whichever end is nearer "away" leads (`facing` 0 or π). Includes broadside approaches, and slides about 6 px away while pivoting so the swinging end never sweeps into the cue | Along the long axis | As above |
| Round form | Brief gather (squash) | Straight away | Small pulse |
| Chain | — | Straight away | Bend starting at the leading end, travelling back |

**Push and coast**
- Peak speed is 115 CSS px/s. About 40 % of the distance is covered at peak, then an exponential coast covers the rest.
- The distance is 30–40 CSS px per organism (from its seed), scaled by the realm's spread so it reads the same in every stage.
- On a long frame the burst never overshoots, and recovery starts at drift speed.
- The appendage beat is reused: hard through the turn and push, easing in the coast.

**Recovery.** About 3 s of ordinary drift, with no random events. A second approach during recovery is ignored.

**Preserved behaviour**
- **Scroll stages and controls:** unchanged.
- **Crossings and encounters:** escaping organisms are `busy`, encounters skip them, and `beginCrossing` refuses them; encounter members cannot escape.
- **Pause, open card, reduced motion, static poster:** there is no live loop, so there are no escapes. `start()` clears the previous pointer, so a resumed loop never reads stale movement.
- **Touch, pen and keyboard:** unaffected (mouse-only cue).
- **Lens recoil:** skips escaping organisms.

**Review hooks**
- URL parameter: `?escape=0` turns the cue off.
- On `__rbD0`: `escapes()` (log), `bodyDistance(i, x, y)`, and `snapshot().escapes`, `.disarmed` and `.cue`. `cue` reports why the nearest in-range organism did or didn't escape.

## 2. Checks actually run (Claude session, not Codex hardware)

**Node unit tests** (`escape_tests.ts`, built from the edited `motion.ts`): **13/13**. Burst = push + coast; turn duration ≈ burst start time.

| Approach | Turn | Leads with | Burst | Burst done | Back to drift |
|---|---|---|---|---|---|
| Twin-tailed head-on | 180° | +X (tails trail) | 33.8 px | 1.0 s | 4.0 s |
| Twin-tailed tail-side | 0° | +X | 35.7 px | 0.7 s | 3.7 s |
| Twin-tailed broadside | 90° | +X | 36.0 px | 0.85 s | 3.9 s |
| Short rod head-on | 0° | −X (`facing` π) | 39.2 px | 0.75 s | 3.8 s |
| Short rod tail-side | 0° | +X | 39.2 px | 0.75 s | 3.8 s |
| Short rod broadside | 90° pivot | the nearer end | 37 px + 6 px pivot slide | 1.0 s | 4.0 s |

The suite also covers:
- curved start;
- the burst staying 30–40 CSS px when the realm spread is ×1.6;
- the round pulse and the chain's leading-end bend;
- a second approach during recovery is ignored, and a fresh approach after recovery and backing off triggers again;
- a parked cursor never re-arms;
- 10 fps frames: burst 36 px, recovery drift 8.7 px over 2 s;
- frozen, pair, steer and recoil organisms are skipped.

**Browser** (Playwright Chromium 153 with SwiftShader WebGL2, SPA harness serving the real homepage modules, fixture build). Each approach uses real `page.mouse.move` steps, steered in the organism's live body frame.

| Check | Result |
|---|---|
| Twin-tailed head-on / tail-side / broadside (field cleared, `?lens=1`) | Cued at 19.4 / 17.9 / 19.7 px. Travels at 2–3° to the body axis with the tails trailing. Push + coast 30.6 px each |
| Short rod head-on / tail-side / broadside | Cued at 19.7 / 17.5 / 17.9 px. Travels along the long axis (−X end leading for head-on, 177°). Push + coast 30.9 px |
| Short rod inside the roaming glass (`/`, 1024 × 700) | Cued at 19.2 px, escaped |
| Round form / chain | Cued at 18.3 / 19.9 px (chain intermittent; see finding 4) |
| Repeat runs, 3 each at 1440 and 1024 px | Twin-tailed rod 6/6, short rod 6/6 |
| Second approach during recovery | No burst |
| Click during recovery | Card opened ("A rod with two long strands"); target followed the body to 0.6 px |
| Fresh approach after recovery and backing off | New burst (19.7 px) |
| Cursor parked ahead of a drifting rod (body came within 14.8–17.5 px) | 0 escapes |
| Cursor parked for 5 s right after a burst | 0 extra escapes |
| Touch tap on a target | Card opens, 0 escapes |
| Pause | 0 escapes |
| Reduced motion | Static poster, no engine |
| Keyboard ("Meet the microbes") | Card opens |
| Approaching an encounter member | No escape |
| `?escape=0` | No escape; the hover hold and wriggle work as before |
| Forced crossing (`?cross=demo`) | Still runs |
| An escaping organism | Reports `busy` |
| Deterministic `?t=12` scene with no mouse (roaming, field cleared, mid-scroll) | **Identical state and identical pixels** to the Relay 16 build |
| Page errors | 0 in every run |
| Type check | Strict `tsc` with `noUnusedLocals` on the microscope modules: clean |

## 3. Reproduction steps (any desktop browser with a mouse)
1. Open `/?lens=1` (field cleared) or `/` (roaming glass). Optionally add `&targets=1` to outline hit targets.
2. Pick a twin-tailed rod. Move the mouse steadily toward its head.
   - Within about 20 px of the body it turns away in a curve, darts about 30–40 px with its tails trailing, then coasts and drifts.
   - Run `__rbD0.escapes()` in the console to see the log.
3. Repeat from its tail (no turn, straight push) and from its side (about 90° turn).
4. Pick a short bristled rod and approach broadside. It pivots up to 90° and moves along its long axis. From either end it backs straight away along the axis.
5. While it is drifting (about 3 s), approach again: nothing happens. Click it: the card opens. Close the card.
6. Move the mouse well away, wait a few seconds, then approach again: a new burst.
7. Park the cursor in an organism's path and keep it still: no burst.
8. Pause, an open card, reduced motion, touch taps and keyboard card access behave as before. `?escape=0` gives A/B comparison.

## 4. For Codex
- Workspace build, lint, typecheck and an Android check are not affected (web-only modules).
- Verify feel and timing at 60 fps on real hardware, with mouse and trackpad:
  - the 200 ms hover settle (finding 2), especially chains with their large targets;
  - whether the twin-tailed rod's burst should exceed the brief so its tails clear the cursor (finding 1);
  - frame time with three simultaneous bursts.
- Confirm the escape stays off for touch and pen on hybrid devices (it keys on `pointerType === 'mouse'`).
- Feeding is not touched.

## 5. Clip
`relay17_escape_clip.mp4` was sent to the owner in chat (outside the write scope, so it is not in the workspace). Left: twin-tailed rod, head-on. Right: short rod, broadside. The red dot is the cursor. It is a 10.6 s SwiftShader recording, in slow motion because of the harness frame rate.
