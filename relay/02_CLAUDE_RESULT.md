Status: SOURCE_READY

# Relay 02 — Claude result (microbial realm + knowledge cards)

18 November 2026. The source for stages A–D of planning 34 and the learning interaction is written back to the host. **Next build/lint/typecheck, real-browser checks and every Android check: Delegated to Codex — NOT RUN.** The harness evidence below comes from my cloud session (esbuild bundle of the real components with a `next/link` stub, headless Chrome 153 + SwiftShader). It is not Next and not native verification. This is not M1 approval.

## 1. Session, inputs, write scope

| Item | Actual |
|---|---|
| Session | Cloud Claude linked to the owner's computer (file stage/commit only; no host shell, npm registry or adb) |
| Read | root `CLAUDE.md`; `relay/01_CODEX_REVIEW.md`, `relay/02_CLAUDE_TASK.md`, `relay/README.md`; pack `34`, `31`, `33`, `29`, `30`, `25`, `AGENTS.md`, `00_README.md`; `contracts/knowledge-cards.openapi.json`, `knowledge-card.example.json`, `KNOWLEDGE_CARD_AUTHORING.md`; Codex host screenshots |
| Baseline | Re-staged **current host** design-lab source (not my Relay 01 cache) before editing |
| Codex fixes preserved | `mobile/package.json` (RN 0.81.5), `package-lock.json`, Log JSX escaping, `T[]` array notation in Home/Settings/ui, named ESLint export — all untouched or carried over byte-for-byte (verified by diff/grep) |
| Not touched | package.json files, lockfile, toolchain configs, generated native dirs, `evidence/codex-host/`, planning docs/contracts, `STATUS.md`, reference apps, asset sources, Relay 01 files |
| Write-back | 38 files via `device_commit_files`, mtime-guarded against the staged versions, **0 rejected** |

## 2. Changed files

**Shared (TS source)**
- `shared/src/knowledge.ts` *(new)* — ContentFields-exact types, 6 placeholder fixtures (4 `microbe_explainer`, 2 `knowledge_note`), replaceable async `KnowledgeTransport` + fixture implementation (latency, error injection, cursor/limit, kind/key/locale filters, abort), `loadKnowledgeCard` (ready / missing / error), validator, morphology→key map, `DEMO_MISSING_KEY`, placeholder notice
- `shared/src/microbes.ts` — denser seeded field with no pinned instances; morphology↔illustration-ref mapping
- `shared/src/index.ts` — exports knowledge

**Web**
- `web/microscope/layout.ts` — authored roam loop (Catmull-Rom), headline-avoiding excursion rule, `realmAt` stage mapping
- `web/microscope/engine.ts` — density from lens area, roam clock, capture-and-glide, spread, 1.35× enlarge, per-organism hold + wriggle, frame data for hit-testing, **no composite pass after passage**, review `snapshot()`
- `web/microscope/shaders.ts` — translucent envelope, inner membrane line, nucleoid-like loops, granules, hover wriggle, passage ripple
- `web/microscope/skimmers.ts` *(new)* — decorative Canvas2D organisms riding control edges
- `web/microscope/hitTargets.ts` *(new)* — pointer-only free-space targets with latch
- `web/components/MicroscopeStage.tsx`, `HomeContent.tsx`, `LensPoster.tsx`, `DemoStub.tsx`; *(new)* `KnowledgeProvider.tsx`, `MeetMicrobes.tsx`, `KnowledgeArt.tsx`, `AmbientAccents.tsx`
- `web/app/globals.css` — overflow root-cause fix, panel float, dialog, list, targets, ambient accents

**Native**
- `mobile/src/components/knowledge.tsx` *(new)* — Meet the microbes list + accessible Modal sheet
- `mobile/src/components/art.tsx` — `KnowledgeArt`; empty-state `MicrobeSpot` gently drifts (stops under Pause/reduced motion/hold)
- `mobile/src/theme/ThemeProvider.tsx` — `holdMotion()` temporary pause that never changes the saved choice
- `mobile/src/components/ui.tsx` — `Txt` accepts a React 19 `ref` (focus to sheet title)
- `mobile/app/(tabs)/index.tsx` — Meet the microbes section on Home

**Docs/evidence**: `README.md`, `ASSETS.md`, `CONTRACT_GAPS.md`, `evidence/claude-session-r2/` (11 PNG, `harness-checks.json`, `harness-check-script.py`)

## 3. Acceptance (planning 34) — implemented vs evidence

| ID | Implemented in source | Harness evidence (not host) | Host/native |
|---|---|---|---|
| REALM-01 | 80 instances at 1440×900, 39 at 390×844, all four morphologies, continuous drift in/out | In-lens count over 24 samples: **1440: 8–11 (median 9)**; **390: 4–8 (median 5)**. Visible: 75 at p=0 → **18 at p=1** (1440); 31 → **12** (390) | NOT RUN |
| REALM-02 | Roam only at top; capture pose; sine glide to centre over p 0–0.4; expansion; spread up to 2.0×; enlarge 1.35× | Roam ≈35 px/s at top; first scroll step lens vs roam pose **2.6 px**; roam pose frozen during scroll ✔; max lens move **25.7 px per 25 px scroll** (no snap); forward vs reverse at the same scroll: **0.0 px**; roam resumes at top (3.4 px/0.5 s); enlarge ratio **1.350** (36.0 → 48.6 px); resize mid-transition: no errors, same 80 instances | NOT RUN |
| REALM-03 | Rim/handle/sheen/refraction fade by p≈0.74; **lens pass skipped entirely at p ≥ 0.86** (composite off at 875 px scroll on 1440×900); envelopes + interiors coherent in body space | `composite:false` at p=1 on both widths; DPR-2 realm capture shows interiors | NOT RUN |
| REALM-04 | Lens drawn beneath DOM; skimmers on a `pointer-events:none` overlay, fading while a control is hovered/pressed/focus-visible; targets exclude all interactive/text/panel rects | 30 frames, **1,188 sample points, 0 interceptions**; every hero/header control centre resolves to itself; scene, overlay and target container all `pointer-events:none` | NOT RUN |
| LEARN-01 | Hover → latched target + held organism + wriggle; click/tap → card; list → same card; missing key → "Content coming soon" | Hovered index matched, wriggle 1.0 after 350 ms, target stayed put; scene click opened "A rod-shaped illustration" with placeholder notice; list opened the same title; missing key ✔; error → "Try again" → ready ✔ | NOT RUN |
| LEARN-02 | `<dialog>` modal + explicit Tab trap, named Close, Escape, backdrop, browser/Android back (one history entry), focus return, world paused while open, prior pause restored | Focus stayed in dialog over 5 Tabs ✔; Escape closes, focus to list heading (scene opener isn't focusable) ✔; Close returns focus to list item ✔; motion paused while open, resumed after ✔; user Pause still paused after close ✔; back closes without reload, URL unchanged ✔; reduced motion: **0** engine/overlay chunks, 0 targets, poster click + keyboard list open cards ✔ | Native sheet + Android Back: NOT RUN |
| CONTENT-01 | Client side only: exact ContentFields shape, placeholders flagged, no public-placeholder path | All 6 fixtures valid against the **contract's ContentFields JSON Schema** (jsonschema 4.26, Draft 2020-12) and the local validator; all 6 **rejected as PublicCard** (draft never public) | Revision/conflict/role/review gates are backend work — Codex |
| AMBIENT-01 | Stub pages: 4 gutter organisms (CSS), hidden < 1100 px, frozen by Pause/reduced motion; native empty-state accents; no lens elsewhere | 1440: organisms at x 160–260 / 1184–1288 vs content column 388–1052 → no overlap; hidden at 900 px; paused under Pause | NOT RUN |
| Floating panels | Idle float on `li` wrappers; paused on hover/focus-within/active; off with Pause/reduced motion | `panel-float` → `paused` on hover → `none` with Pause/reduced motion | NOT RUN |
| Overflow | **Root cause**: `.hero-copy::before` scrim with a −64 px horizontal inset ran past the viewport (26 + 600 + 64 ≈ 690, matching host 691). Fixed inset; hero clips decorative overflow without a scroll container | scrollWidth = clientWidth at **390 / 656 / 1440**, home and stub, top and bottom; no offending elements | Host recheck NOT RUN |

Representative tuning (in-lens 10 wide / 6.5 narrow, count 24–80, spread 2.0×, enlarge 1.35×, gather 0–0.4, composite off 0.86, roam ~30 px/s, ~8/5 targets) is **provisional** for M1.

## 4. Package/config requests

None. No dependency, manifest, toolchain or lockfile change is needed. Plain WebGL2 meets the requested effects in the harness; no renderer migration proposed.

## 5. Known defects and risks

1. **Harness-only artifact to confirm on host:** in headless SwiftShader, after the lower page enters, a band at the top of the viewport (height = visible `.lower` height) captures as unpainted. It persists across redraws and vanishes when `.lower` is hidden, so it looks like a compositor occlusion artifact with the fixed WebGL layer. Codex's earlier host IAB capture of the same layout shows no band. Please check the services/lower transition in real Chrome.
2. Web back-to-close relies on Next ≥14.1 native `history.pushState` integration (current state is spread, so `__NA` is kept). Harness has no Next router — **verify no reload/navigation on Back in the real build**.
3. Pointer users who open a card from the scene get focus returned to the "Meet the microbes" heading (scene targets are intentionally not focusable). Owner may prefer another landing spot.
4. Native: `findNodeHandle` for screen-reader focus, `Modal navigationBarTranslucent`, and `Txt` ref-as-prop are untested on device; TalkBack focus order and Back behaviour need Codex checks.
5. Lens briefly passes behind the lede/buttons during the hero-actions excursion (by design, short); on narrow layouts the navbar excursion is skipped so it never crosses the headline.
6. Up to ~240 draw calls/frame at 80 instances; no device performance measured (SwiftShader timings are not representative).
7. Web TSX/native TSX type-checking against real React/RN/Next types was not possible offline.

## 6. Contract gaps (detail in `design-lab/CONTRACT_GAPS.md`)

Public `PublicCard` forbids placeholders, so D0 uses local `DemoKnowledgeRecord` fixtures; Codex should confirm there's no public preview channel. Also: canonical illustration-ref registry, key assignment per morphology vs variant, locale fallback policy, conditional GET once the HTTP transport exists.

## 7. Reproducible checks

- Shared: `tsc --noEmit -p shared/tsconfig.json` → pass (local TS 7.0.2). Web `.ts` modules (engine, layout, skimmers, hitTargets, themeBoot) → pass.
- esbuild resolve of all native route files + `knowledge.tsx` → pass.
- Harness script: `design-lab/evidence/claude-session-r2/harness-check-script.py` (expects the harness at :4777). Results: `harness-checks.json`.
- Host (Codex, NOT RUN): `npm run typecheck && npm run lint && npm run web:build`; browser at 390/656/1440 light+dark with `?targets=1` and `window.__rbD0.snapshot()`; reduced motion; WebGL-disabled; route teardown to stubs; Android Home → Meet the microbes → sheet → TalkBack + Back + Pause.

## 8. Handoff

Claude has stopped. Owner: tell Codex **"Relay 02 source ready."** M1 visual approval remains with the owner after Codex's host review.
