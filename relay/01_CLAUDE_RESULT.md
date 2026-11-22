Status: SOURCE_READY

# Relay 01 — Claude result (revision 2, cloud source authoring)

18 November 2026. Complete intended D0 frontend source delivered to the host. **Host install, lockfile, build, lint, type checks, browser checks and Android run: Delegated to Codex — NOT RUN.** This is not build verification and not M1 approval.

## 1. Session and paths

| Item | Actual |
|---|---|
| Session type | Claude cloud session linked to the owner's computer via Claude Desktop. File transfer only: no shell on the host, no `adb`, no npm registry access (`npm view next version` → network error) |
| Instructions read | root `CLAUDE.md`; pack `AGENTS.md`, 29, 30, 31, 32, 33, 15 (Home/Log/Report sections), 09/26 (staged, skimmed); `relay/01_CLAUDE_TASK.md` rev 2, `relay/README.md`, `relay/D0_FIXTURE_EXPECTATIONS.md`; logo/font READMEs, report colour system/tokens, `design-tokens.proposed.json` |
| Not read | Report PDFs, credentials, reference-app source (not needed) |
| Authoring path (cloud) | `/mnt/user-data/outputs/design-lab/` |
| Host destination | `/home/riki/Documents/ChatGPT/rhythm_biome/design-lab/` — 89 files written by `device_commit_files`, 0 rejected; presence confirmed with a host directory listing afterwards |
| Outside `design-lab/` | Only this file. No edits to root manifests, plans, `STATUS.md`, OpenAPI, original assets or reference apps |

## 2. Structure and entrypoints

```
design-lab/
  package.json            npm workspaces: shared, web, mobile (single specimen manifest)
  README.md  ASSETS.md  CONTRACT_GAPS.md  .gitignore
  shared/src/             tokens.ts · fixtures.ts · microbes.ts · index.ts   (@rb-lab/shared, TS source)
  web/                    Next.js App Router (@rb-lab/web)
    app/layout.tsx          fonts (next/font/local), pre-paint theme script, PrefsProvider
    app/page.tsx            homepage → components/HomeContent.tsx
    app/{tests,products,sign-in,account/{reports,log,progress}}/page.tsx   honest destination stubs
    components/             SiteHeader, DisplaySettings, MicroscopeStage, LensPoster, MicrobeSvg, PanelArt, …
    microscope/             engine.ts (WebGL2) · shaders.ts · layout.ts (p → lens)
  mobile/                 Expo Router, Android (@rb-lab/mobile)
    app/_layout.tsx         fonts, theme, stack
    app/(tabs)/             index (Home) · explore · log · reports · progress
    app/reports/[id].tsx    synthetic report layout
    app/settings.tsx        Light/Dark/System, Pause motion
    src/                    theme/ThemeProvider.tsx · components/ui.tsx · components/art.tsx
  scripts/instance_hanken.py
  evidence/claude-session/  harness screenshots + recording (see §6)
```

Complete file list: §10.

## 3. Dependencies — all PROVISIONAL

I could not query the registry. Codex should resolve, then pin by generating the single `design-lab/package-lock.json`. No lockfile was hand-written. No native `android/` folder was generated.

| Package | Declared | Notes |
|---|---|---|
| next / eslint-config-next | `15.5.x` | Any stable App Router version with `next/font/local` + `transpilePackages` should work |
| react / react-dom | `19.1.0` (web and mobile) | Same version in both so npm hoists **one** React. RN 0.81 requires an exact match |
| expo | `~54.0.0` | Run `npx expo install --fix` in `mobile/` to align every `expo-*`/RN package to the SDK actually chosen |
| react-native | `0.81.4` | — |
| expo-router `~6.0.0`, expo-font `~14.0.0`, expo-splash-screen `~31.0.0`, expo-status-bar `~3.0.0`, expo-system-ui `~6.0.0`, expo-navigation-bar `~5.0.0`, expo-constants `~18.0.0`, expo-linking `~8.0.0`, expo-dev-client `~6.0.0` | SDK 54 set from memory | Verify |
| react-native-reanimated `~4.1.0` + react-native-worklets `0.5.1` | — | Reanimated 4 needs the New Architecture (`newArchEnabled: true`) |
| react-native-svg `15.12.1`, react-native-safe-area-context `~5.6.0`, react-native-screens `~4.16.0`, @react-native-async-storage/async-storage `2.2.0`, @react-navigation/native `^7.1.8` | — | — |
| typescript `~5.9.2`, @types/react `~19.1.10`, eslint 9 | dev | — |
| **Not used** | three, gsap, R3F, Anime.js, Motion | See §5, decision D1 |

If Codex picks a newer Expo SDK, React must stay identical across `web` and `mobile`.

## 4. Asset copy needs

None outstanding. Supplied binaries were copied into `design-lab/` byte-for-byte; all 18 copies were checked by SHA-256 (`ASSETS.md`). Derived: four static Hanken Grotesk weights for Android, made from the supplied variable TTF by `scripts/instance_hanken.py` (fontTools 4.67.0). OFL 1.1, no Reserved Font Name; Codex may regenerate them. No logo was recreated and no font was substituted.

## 5. Behaviour: implemented vs omitted

### Web (homepage specimen)

| Acceptance | Implemented in source | Evidence status |
|---|---|---|
| LENS-01 | Four original morphologies (hairy sphere, short-projection rod, rod with two long strands, curved chain). Seeded colours and smooth correlated paths (12–30 s cycles). Appendages flex from the root while staying attached. Wrap-around happens only outside the visible area (margin > largest organism). A slow global focus plane softens off-plane organisms gently. Four organisms are seeded inside the opening lens | Harness screenshots/recording (§6). Host: NOT RUN |
| LENS-02 | Fixed orthographic CSS-px projection. `layout.ts` changes only aperture centre/radius, blur/tint, sheen, refraction, rim and handle. Organism scale never reads `p` | `__rbD0.trackedDiameter(0)` gave the same value (30.144 px at 1440 wide) before and after scrolling; same organisms at the same size across p=0…1 frames. This is a by-construction model check, not a pixel measurement |
| LENS-03 | Handle fades by p≈0.4. Sheen/refraction and outside blur fade 0.35→0.75. Rim fades 0.75→1 and ends outside the frame. Panels stay in normal DOM order, 2 per row ≥720 px, 1 per row below | Harness scroll sheets |
| NAV-01 | Blends at top (≤24 px). Hides after 12 px of accumulated downward scroll; shows after 12 px upward. Uses transform only. Stays visible while focus is inside, a menu/popover is open, or for 700 ms after an anchor jump. Keyboard focus reveals it instantly. Escape closes the menu/popover and returns focus. Skip link; `scroll-padding-top` | Harness: top→hidden→(6 px up stays hidden)→(60 px up shown)→hidden→focus shows; Escape returns focus (desktop Display, 390 px Menu) |
| THEME-01 | Light/Dark/System. Inline `<head>` script applies the theme before first paint; saved in `localStorage` (`rb-d0-theme`); follows the OS while System. Organism identity and clock survive a theme change. Dark: lighter membrane outline plus small soft glow | Harness: switch preserved scroll; persisted across reload (after the fix in §7). First-paint flash in a real Next SSR build: NOT RUN |
| MOTION-01 | Pause stops the render loop (aperture still follows scroll on demand). OS reduced motion → static SVG poster, engine chunk never requested. No WebGL2 / context loss / shader error → poster. Loop also stops when hidden/offscreen; canvas fades before lower content | Harness: frames change before Pause and are identical after; reduced motion made 0 engine requests; `--disable-webgl` showed the poster |
| WEB-ISO | Engine loaded only by `MicroscopeStage` via `import()`; stub routes import no scene code; engine disposes GPU objects/listeners on unmount | esbuild split the engine into its own chunk (≈17 KB minified). Next chunk graph and route teardown: NOT RUN |
| UI-01 | Exact master/report values; supplied lockups and fonts | Contrast of derived roles computed (§6) |

Every specimen link goes somewhere real: panels/nav/CTA → stub pages that explain the D0 limitation, or in-page anchors.

### Native (Android)

| Screen | States | Notes |
|---|---|---|
| Home | first visit · pending test action · loading (skeleton) · partial failure (section-level error + Retry) | One primary action. Mood chips deep-link into Log with that mood. 7-day coverage uses filled / half / dashed plus text, labelled "not a health score". Small animated four-microbe illustration (Reanimated; still when Paused or OS reduced motion) |
| Log | empty · partial · entered · demo acknowledgement · offline/pending · conflict | "Not recorded" ≠ "None". Save disabled until something is recorded. Acknowledgement says "Recorded in this demo … not sent to a server … restarting clears it". Offline makes no outbox claim. Conflict shows both versions; user chooses. Optional note field for the keyboard check |
| Reports | no reports · processing/review (no result link) · unavailable (Retry) · synthetic layout | — |
| Report `[id]` | Placeholder sections with Lab-measured / Self-reported / Method labels (text + icon). Gut band uses charcoal text (10.7:1). PDF button explains its limitation. Unknown id → "not available" | — |
| Explore, Progress | Limitation and no-data states (no fake 0%) | Keeps the five tabs complete (UI-02) |
| Settings | Light/Dark/System, Pause (AsyncStorage), reduced-motion notice, synthetic profile `demo_user_01` / "Demo account", package/version | Status bar, window background and nav-bar button style themed |

Identity: app label **Rhythm Biome D0**, package **com.rhythmbiome.d0specimen**, scheme `rhythmbiome-d0`, Metro port **8090**. Review deep links are in `design-lab/README.md`.

### Omitted on purpose (scope)

Full catalogue/checkout, auth, real progress views, questionnaire, backend/API client, persistence, Admin, assistant, public 3D on functional routes, native 3D, any deployment.

### Decisions for owner/Codex review

- **D1 — Plain WebGL2 instead of the proposed Three.js + GSAP.** The scene is a 2D orthographic field plus one composite pass, and scroll progress is a single clamped number. Three.js/GSAP would add weight without using their features. The engine is isolated, so it can be swapped if the owner prefers Three.js. Reversible.
- **D2 — Native fonts are static instances** of the supplied variable font (Android limitation).
- **D3 — A visible "D0 specimen state (synthetic)" chip row** on native screens, so reviewers can reach every state without a backend.

## 6. Tool evidence available in this session (not host verification)

Harness: the actual source components bundled with esbuild 0.28.2 (React 19.2.8, `next/link` stubbed, no Next.js). Served by http-server and driven by Playwright with Chrome for Testing 153 (SwiftShader WebGL2). **This proves rendering logic and interactions in Chrome; it does not prove the Next.js build, SSR, real device GPUs or Android.**

| Check | Result |
|---|---|
| `tsc --noEmit` (TS 7.0.2 local) on `shared/` and `web/microscope/*`, `web/lib/themeBoot.ts` | Passed, 0 errors |
| esbuild parse of all 40 `.ts/.tsx` files | 0 failures |
| esbuild bundle-resolve of all 10 native route files (packages external) | All relative imports and the shared alias resolve |
| Web TSX/native TSX typecheck against real React/RN/Next types | **NOT RUN** (types not available offline) |
| Page errors during all harness runs | 0 |
| Keyframes p = 0 / 0.25 / 0.5 / 0.75 / 1 / 1.6, light + dark, 1440×900 and 390×844, real scrolling, `?t=8` | Captured and inspected → `evidence/claude-session/web-*-scroll-*.png`, `web-1440-*-p0.png` |
| ~28 s recording: 9 s drift, then scroll reveal and reverse | `evidence/claude-session/web-1280-light-drift-9s-then-scroll-reveal-and-reverse.mp4` (25 fps, SwiftShader) |
| Reduced motion / no WebGL | `web-1440-light-reduced-motion-poster.png`, `web-390-dark-webgl-disabled-poster.png` |
| Contrast (WCAG formula) of derived roles | textMuted 7.61:1 on white, 8.02:1 on charcoal; warning/danger/success light ≥7.46:1 on white; dark variants ≥5.91:1 on teal surface |
| Static Hanken weights | 400/500/600/700, no `fvar`; visually distinct in a test render |

## 7. Known defects and risks

1. **Fixed in session:** a saved Light/Dark choice was overridden by System on first mount. Fixed with a `ready` gate in `PrefsProvider`; harness re-check shows dark persists across reload.
2. **Fixed in session:** the header "Book a kit" button wrapped onto two lines at 390 px. It is now hidden below 480 px (hero CTA plus a menu entry cover it).
3. In the harness, the hero copy at p≈0.25–0.5 can sit over the sharpening field while it scrolls out. A soft scrim is present; owner visual review needed.
4. Native keyboard handling uses `KeyboardAvoidingView behavior="padding"` with edge-to-edge. Verify the sticky Save button sits above the keyboard on the emulator.
5. `expo-navigation-bar` button styling may be a no-op or warn under edge-to-edge; wrapped in try/catch.
6. Mobile web lens: 8 organisms on narrow screens, so the field after full expansion is very sparse. This is a tuning choice for review.
7. SwiftShader frame timing is not representative. No performance budget (27) has been measured.
8. Native screens have never been rendered. Expect first-run layout issues; Codex should report concrete defects.
9. The `next lint` / FlatCompat ESLint config is provisional and may need adjusting for the chosen Next version.

## 8. Contract gaps

See `design-lab/CONTRACT_GAPS.md` (13 rows: home next-action, coverage enum, section-level errors, log template/ACK/idempotency/conflict payload, report status/section shapes/private PDF, preference sync, auth return-to). No endpoint was invented and OpenAPI was not touched.

## 9. Proposed commands for Codex — all NOT RUN

```bash
cd /home/riki/Documents/ChatGPT/rhythm_biome/design-lab
# inspect scripts first; then
npm install                                   # generates the single lockfile
(cd mobile && npx expo install --fix)         # align SDK packages
npm run typecheck && npm run lint
npm run web:build && npm run web:start        # http://localhost:3210  (dev: npm run web:dev)
#   keyframes: /?lens=0|0.25|0.5|0.75|1&t=8   static: /?static=1
cd mobile && npx expo prebuild --platform android --clean
npx expo run:android --port 8090 --device emulator-5554   # package com.rhythmbiome.d0specimen; do not wipe the emulator
adb -s emulator-5554 shell am start -a android.intent.action.VIEW -d "rhythmbiome-d0://log?state=conflict"
```

Ports 3191/8081/8082 are avoided.

## 10. Changed files (host, all new)

```
relay/01_CLAUDE_RESULT.md
design-lab/.gitignore
design-lab/ASSETS.md
design-lab/CONTRACT_GAPS.md
design-lab/README.md
design-lab/package.json
design-lab/scripts/instance_hanken.py
design-lab/shared/package.json
design-lab/shared/tsconfig.json
design-lab/shared/src/{index,tokens,fixtures,microbes}.ts
design-lab/web/{package.json,next.config.mjs,tsconfig.json,eslint.config.mjs}
design-lab/web/app/{layout.tsx,page.tsx,globals.css,icon.svg,apple-icon.png,favicon.ico}
design-lab/web/app/fonts/{HankenGrotesk-Variable.ttf,IBMPlexMono-Regular.ttf,IBMPlexMono-Medium.ttf,OFL-HankenGrotesk.txt,OFL-IBMPlexMono.txt}
design-lab/web/app/{tests,products,sign-in}/page.tsx
design-lab/web/app/account/{reports,log,progress}/page.tsx
design-lab/web/components/{DemoStub,DisplaySettings,HomeContent,LensPoster,Logo,MicrobeSvg,MicroscopeStage,PanelArt,PrefsProvider,SiteFooter,SiteHeader}.tsx
design-lab/web/lib/themeBoot.ts
design-lab/web/microscope/{engine,layout,shaders}.ts
design-lab/web/public/brand/rhythmbiome-horizontal-{light,dark}.svg
design-lab/mobile/{package.json,app.json,tsconfig.json,metro.config.js,eslint.config.js}
design-lab/mobile/app/{_layout.tsx,settings.tsx,+not-found.tsx}
design-lab/mobile/app/(tabs)/{_layout,index,explore,log,reports,progress}.tsx
design-lab/mobile/app/reports/[id].tsx
design-lab/mobile/src/theme/ThemeProvider.tsx
design-lab/mobile/src/components/{ui,art}.tsx
design-lab/mobile/assets/brand/{rhythmbiome-horizontal-light,rhythmbiome-horizontal-dark,rhythmbiome-app-icon,rhythmbiome-app-icon-light,rhythmbiome-icon-simplified-white}.png
design-lab/mobile/assets/fonts/{HankenGrotesk-Regular,HankenGrotesk-Medium,HankenGrotesk-SemiBold,HankenGrotesk-Bold,IBMPlexMono-Medium}.ttf
design-lab/mobile/assets/fonts/{OFL-HankenGrotesk,OFL-IBMPlexMono}.txt
design-lab/evidence/claude-session/ (8 PNG + 1 MP4)
```

`STATUS.md` was not updated because it is outside the Relay 01 write scope. Codex may record this handoff there.

## 11. Handoff

Claude has stopped authoring. Owner: return to Codex with **"Relay 01 source ready."** Codex owns the package/config changes needed to run the specimen and reports them back. M1 owner review happens only after Codex has a runnable specimen and truthful evidence.
