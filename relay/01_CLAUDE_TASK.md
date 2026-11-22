# Relay 01 — Claude authors D0; Codex runs and verifies it

Revision 2, 18 November 2026. Supersedes the local-Code-only requirement in revision 1.
Status: READY FOR AUTHORING. No source handoff or build has been verified.

## Execution modes

The owner relayed a Claude cloud-session response: that session can read/write project files but cannot run commands on this computer or reach npm. That does not block source authoring. **Use the existing file-capable session if it can deliver actual files.** Local Code remains an option, not a prerequisite.

Claude owns frontend design and source. Codex owns local dependency resolution/install, generated lockfile, start/build/lint/type checks, browser/emulator execution, backend/contracts and review. Unavailable Claude tools are explicitly delegated to Codex; never fabricate command output or screenshots. No substitute plain-HTML-only demo is requested: deliver actual Next.js and Expo source/configuration for the same bounded D0.

## Read and locate

Read root `CLAUDE.md`, pack `AGENTS.md`, then 29 (visual authority), 30 (phases), 32 (reference evidence), and 33 (relay/gates). Read only needed supplied logo/font/report-color files; never private source PDFs or credentials.

Confirm your actual session type and file-transfer capability. Host destination is `/home/riki/Documents/ChatGPT/rhythm_biome`; a cloud session may have a different mount path. Use its documented file tools; do not pretend a cloud path is the host path. Deliver files to the intended host destination if supported. If write-back is unavailable, provide a source-only ZIP attachment with a complete relative-path manifest for the owner to save here; Codex can inspect/extract it. No broad workspace or private asset upload.

## Exclusive authoring scope

Write `design-lab/` frontend source/config and `relay/01_CLAUDE_RESULT.md`. Suggested structure: `design-lab/web/` (Next.js), `design-lab/mobile/` (Expo), shared tokens/fixtures where useful. Keep one specimen workspace manifest declaring both apps. Do not create a backend, edit OpenAPI/generated API types, root manifests, plans, original assets or reference apps. Do not copy proprietary reference artwork/code/fonts.

You may author package manifests and standard frontend config. If you cannot query compatible versions, clearly mark dependency choices PROVISIONAL in the result; Codex will resolve and pin them before installation. Do not hand-write a lockfile or fabricate generated native/build files. After handoff, Codex owns package/config changes required to run the specimen and reports them back. No simultaneous writes: stop authoring when you hand off.

Use supplied original logo/font files, or reference exact source paths and list the asset-copy task for Codex if cloud file tools cannot read binary assets. Do not recreate the logo or replace the fonts. Binary access must not block layout/source work.

## Design deliverable

Build the responsive microscope homepage and native Home, Log and Report states in both themes. Follow 29 for the expanding-aperture transition, smooth sparse microbes, glass shine/refraction fade, stable microbe scale, service panels and blended/down-hide/up-show navbar. Use original coherent artwork/components, not a generic dashboard or static wireframe. Keep the mobile app native and action-led. No public 3D on functional routes or in native screens.

Use minimum justified tooling; proposed Three.js/GSAP for the web island and SVG/Reanimated for native. Supply Pause, reduced-motion/static behavior, keyboard/menu focus handling and sensible loading/error/empty/pending states. Every specimen control must navigate or clearly explain its synthetic limitation. This is a bounded D0, not every product screen.

Follow `relay/D0_FIXTURE_EXPECTATIONS.md`. No real prices, clinical scores/thresholds/interpretation, patient identity, lab result/PDF or endpoint invention. Report layouts can use explicit synthetic placeholders and pending/empty states. No persistence claim beyond what code actually does.

## Handoff status is explicit

Write `relay/01_CLAUDE_RESULT.md` even if blocked. Its existence is never a success signal. Begin with exactly one status:

- `Status: BLOCKED` — no reviewable source delivered. State capability gap and partial files, if any.
- `Status: PARTIAL_SOURCE` — some source delivered, list incomplete parts. Codex may review only that portion.
- `Status: SOURCE_READY` — complete intended D0 source delivered; host build and visual validation still pending.

Never write `M1 approved`, `verified` or `tests passed` without actual supporting evidence. Only the owner approves M1 after Codex review.

Include: session type and actual source/destination paths; complete changed-file list; structure and entrypoints; provisional/pinned dependencies; asset-copy needs; proposed start/test commands labeled NOT RUN if so; behavior implemented versus omitted; available tool evidence; known defects; contract gaps. For unavailable shell/browser/adb, write `Delegated to Codex — NOT RUN` rather than blocking source authoring. A source ZIP must contain code/config only: no node_modules, secrets, private reports, original reference apps or generated outputs.

Local Code sessions may run available checks and attach evidence, but Codex still verifies. Avoid occupied ports 3191/8081/8082. No reset/wipe of emulator. Native target needs its own Rhythm Biome package identity; Codex handles installation if you cannot.

Stop after the source handoff. Tell the owner to return to Codex with “Relay 01 source ready” (or “Relay 01 blocked”). Codex builds/tests, records specific frontend defects and sends the next focused repair packet. M1 review happens only when a runnable specimen and truthful evidence exist. Do not expand scope or deploy.
