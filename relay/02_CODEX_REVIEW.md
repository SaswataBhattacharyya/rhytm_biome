# Relay 02 — initial Codex receipt and progress review

18 November 2026. SOURCE_RECEIVED / HOST_CHECKS_PARTIAL / M1 UNAPPROVED. Owner requests understanding/progress before further implementation. No new frontend relay dispatched.

Actual source inspected against latest request; shared/web/mobile typecheck and web/mobile lint pass, no source edits needed. Actual Next production build also passes (13 prerendered outputs). Claude's cloud harness metrics remain self-reported until reproduced on host. No Relay 02 Android runtime or comprehensive browser/history/accessibility/performance tests completed in this receipt review.

Confirmed stale preview explanation: old .next/BUILD_ID timestamp 14:27, incoming engine/HomeContent timestamps ~16:12. User screenshot lacks the new Meet the microbes link and matches the previously served Relay 01 baseline. Source delivery does not update a running production Next build automatically.

Confirmed source-level features: density based on viewport/lens area, authored roaming path, current-pose capture, spread and 1.35x enlargement, final lens-composite removal, translucent illustrative detail, appendage flex with hover amplification, knowledge fixtures/transport/dialog/list/native sheet, ambient accents.

Confirmed requirement gaps:
1. Cards are normal-flow immediately after min-height 100svh hero. Transition runs 1.1 viewport and full composite removal is at 0.86 progress. Service cards can therefore enter while the glass transition is active; there is no explicit reveal-order guarantee. Owner now requires first appearance only after full glass removal. Address with normal-flow staging and accessible static fallback.
2. authoredRoamPoints skips navbar excursion if the path crosses headline/lede, especially narrow stacked layout. Owner expects navbar focus too; devise legible path instead of silently dropping this behaviour.
3. No propulsion/encounter behaviour state machine: appendages flex but no torpedo/pulse modes, collision response, pair transfer/separation or predation vignette. Those are new scope recorded in 34, not a failure against the original Relay 02 task.

Backend: detailed architecture/logical schema and core starter OpenAPI exist, plus formally validated design-time knowledge-card addendum and draft example. No actual shared API, worker, local Supabase stack, executable SQL migrations, integrated persistence/auth/payment/lab/report release is implemented. D0 is synthetic frontend work, not functional app progress.

Next after status alignment: verify updated browser/native build, reconcile exact scene/reveal/behaviour scope into a focused frontend task, retain M1 gate. Do not begin a full game or broadly expand screens.

Preview refresh: stopped our old Next session41698 and started verified Relay02 build in session63467 on port3210. Reloaded the existing IAB tab; new Meet the microbes link and denser field/control-edge skimmers visibly present at 656px. Screenshot design-lab/evidence/codex-host/relay02-current-656.png. This is an initial appearance check, not full interaction/scroll/native acceptance. Backend and new encounter behaviour remain unimplemented.

## Host follow-up before Relay 03

Restarted the existing Relay 02 Next production build. In the in-app browser at 656 CSS px, document width and scroll width both measured 656. The first Meet the microbes button opened a loaded placeholder card. Browser Back dismissed it on the homepage and focus returned to its list button; Escape also dismissed the dialog. Playwright MCP could not launch snap Chromium under its current capabilities, so these checks used the in-app browser.

Started the existing Android AVD, forwarded Metro 8090 and loaded the Relay 02 bundle in installed Expo Go. Verified rendered Home, opening the first card, Android system Back returning to the same list position, and the Reports empty state. An emulator Bluetooth crash dialog appeared over Home once and was dismissed; Rhythm Biome continued rendering. Evidence is in design-lab/evidence/codex-host/relay02-android-{home,knowledge,back,reports}.png. Neither TalkBack nor standalone APK was tested. At deep scroll the Home list can draw behind the status bar; check legibility at large font scale during native QA.

Owner endorsed the five-stage design direction and requested a more convincing hover deformation, varied incidental crossings, and believable stylized motion. Planning 34 and Relay 03 capture the refinement. Existing scene code is still Relay 02; detailed motion/accessibility/performance acceptance remains due on the new build.
