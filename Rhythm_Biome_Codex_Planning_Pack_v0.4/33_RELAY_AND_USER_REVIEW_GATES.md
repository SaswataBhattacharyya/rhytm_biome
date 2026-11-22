# 33 — Claude / Codex relay and owner review gates

18 November 2026. Latest owner instruction authorizes attempting local Claude collaboration, implementation within agreed scope, and browser/Android testing. This supersedes earlier statements that the task stops at handoff preparation. [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md) still governs phases and engineering ownership; [29](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) plus latest [34](34_MICROBIAL_REALM_AND_KNOWLEDGE_CARDS.md) govern design. No production deployment, live provider action or private report upload is implied.

## Actual access and operating model

Claude Desktop is installed at `/usr/bin/claude-desktop`; no standalone `claude` command was found on PATH. The installed Desktop supports its own local Code environment, but this Codex session currently exposes neither a Claude connector nor native desktop control. Do not claim that a task was dispatched, started or completed without a Claude response/file result. Do not scrape account tokens, invoke undocumented internal Desktop engines, or install a second CLI merely to bypass the missing interface.

Revision 2 supports the owner-reported file-capable cloud Claude session: Claude authors actual Next.js/Expo source in `design-lab/` and transfers files; Codex resolves dependencies/lockfile, runs builds and performs browser/Android checks locally. Local Code with the same project folder and Worktree off remains optional. Source-only ZIP delivery is allowed if host write-back is unavailable. The owner starts/resumes Claude and tells Codex when a return file is ready. This is a manual dispatch relay, not an autonomous background connection. Shared files transfer work, not notifications. No file watcher or continued work after a chat has ended is assumed. If a supported authenticated CLI/connector becomes available later, verify it with a small read-only response before replacing this dispatch step.

[Desktop session setup](https://code.claude.com/docs/en/desktop) and [Linux support](https://code.claude.com/docs/en/desktop-linux) were checked for current local Code/folder/worktree guidance. Tool and account permissions must be established in the actual session.

## Ownership and turn-taking

- Claude owns D0 frontend source and authored manifests under `design-lab/`. In cloud-authoring mode, Codex owns dependency resolution, generated lockfile and minimal config/build adjustments after handoff. Do not overlap writes. This is a bounded design lab, not the final production scaffold. It may use approved logo/font originals and synthetic fixtures. Do not initialize a remote, move original plans or alter reference sources.
- Codex owns backend/contracts, host execution/toolchain work, integration review and relay request files. During D0 it prepares fixture expectations and runs tests; it does not replace Claude's visual implementation.
- No overlapping edits. Claude finishes a handoff before Codex validates its files. Codex records defects and sends a small follow-up task; Claude repairs frontend defects. Backend defects stay with Codex. If review cannot run due to a tool/build problem, report that specific problem rather than treating screenshots as a pass.
- Original brand sources and private report PDFs remain unchanged. Both agents must use synthetic accounts and clinical data. Local Claude execution still uses Anthropic's model service; only scoped authorized project material should be supplied. Do not read whole private report PDFs or credentials into either model.
- Shared production scaffold/lockfile is coordinated by Codex after D0 direction review. Do not create competing backend services or retroactively infer finalized API endpoints from design fixtures.

## Each relay packet

The first request is `relay/01_CLAUDE_TASK.md` revision 2; Claude writes `relay/01_CLAUDE_RESULT.md` with explicit BLOCKED, PARTIAL_SOURCE or SOURCE_READY status. A blocker report is welcome and its existence never signals completion. State actual session/mount/destination paths, changed files, dependencies/assets needed, implemented versus missing behavior, and contract gaps. Unavailable execution checks are delegated to Codex and marked NOT RUN. Codex adds actual build/test exit status, screenshots/recordings, ports and process handles to its review. SOURCE_READY is not build verification or owner approval. Codex writes `relay/01_CODEX_REVIEW.md` only after checking the return. Subsequent request/result/review files increment the number. No empty success receipt or automatic advancement.

On a visual failure: Codex records the failing acceptance ID, reproduction, observed versus expected behavior, screenshot if safe, and file scope. Claude fixes and reruns relevant checks; Codex rechecks changed behavior. Do not exhaustively repeat unrelated passing tests.

## Navigation acceptance for every new or changed page

Trace each new destination from its real entry points on the website and Android. Verify browser Back or Android system Back. Every page below the main entry point must also have a visible, labelled way back to its parent or another appropriate destination. Put it near the top for detail and form pages so the user can leave before filling anything in. Returning from a detail page should restore the originating list, tab, selection or filter where applicable. Confirm that a customer can leave a test, product, cart or checkout without signing in, submitting a form or buying anything.

Open direct URLs or app links in a fresh session. For a page without in-app history, confirm a visible path to its parent or another sensible destination. Cover signed-out, empty, loading, unavailable and invalid-link states where the screen supports them. Check that dismissing a modal or sheet restores the underlying screen and keyboard focus where applicable. After successful sign-in or an irreversible step, Back should avoid resubmission and authentication loops. Record entry, exit control and observed destination. Rerun the full route inventory at each release gate.

## Owner milestones — stop at each gate

| Gate | Concrete reviewable result before asking owner | Owner decision / manual test | What waits |
|---|---|---|---|
| M0 — relay access | Request packet ready; Claude returns its local path, tools and scoped work acceptance | Use file-capable Claude or Local Code; confirm source write-back/attachment reaches Codex | Claude execution cannot be claimed before this |
| M1 — visual direction (D0) | Runnable website + native Home/Log/Report specimen; both themes, lens recording, browser screenshots, Android evidence and Codex review | Owner tries the steps below; approve appearance/motion or give changes | Broad screen expansion and production scaffold adoption |
| M2 — first real daily workflow (B0+B1) | Shared synthetic account; native log → API → web Progress; offline pending/conflict/retry proof | Owner tests quick-log comfort, wording and cross-client continuity | Commerce/test journey expansion; routine fixes continue |
| M3 — full sandbox journey (B2+B3) | Fake/sandbox kit order → form → sample timeline → reviewed synthetic report; relevant admin screens | Owner verifies service offering, checkout comprehension, instructions and report clarity; qualified reviewers approve content | Live commerce/report use and unapproved policy assumptions |
| M4 — release candidate (B4+B5) | All F01–F15 evidence, denied cross-user access, privacy/support, device budgets, restore/recovery, release checklist and rollback | Guided physical Android phone test; owner approves production release separately | Deployment, live payments, real samples and report release |

Gates require an explicit owner response recorded with scope/date; silence is not approval. Owner may request a narrower review or change gate order. Do not stop for routine reversible bug fixes; stop for unresolved contradictions that change product scope, clinical/commerce policy, cost commitments or the reviewed visual direction. Ask one focused question with alternatives and consequence. Continue independent safe work while waiting; do not cross the dependent gate.

## M1 manual test card — hand over only when runnable

Agents replace placeholders with verified URLs/commands and the exact emulator app label/package/build. Do not tell the owner to guess ports, install unknown software or use a blank screen.

1. Open the supplied local website URL at ordinary browser zoom. At the top, check the logo/header feels part of the hero, all four microbe shapes are recognizable, and the copy/Book a kit action are readable.
2. Watch the opening. Look for attached appendages, a short push and coast, and occasional crossings that approach controls from different sides with quiet gaps. Check the labels and try clicking a control during a crossing. Use the supplied review seed/time if the team gives one for a rare encounter.
3. Scroll slowly down into the service panels. Watch the roaming lens settle centrally and expand focus, then pass through glass: microbes become modestly larger and farther apart, with translucent illustrative interiors. Confirm rim, handle, shine and refraction are gone before the service cards enter. Panels read in normal order, with two per row on desktop and one on a narrow screen.
4. Continue down, then scroll upward. The header should hide on downward movement and reappear on upward movement; returning to the top restores the blended header. Open its menu, use Tab/Enter/Escape, and verify focused controls stay visible.
5. Hover a free-space rod or chain. Look for the anchored midpoint, alternating bends and a pull-and-release. Click during that movement to check the target stays steady. Open its placeholder card; test Close/Escape and the equivalent Meet the microbes list. Visit another customer page: quiet ambient microbes avoid fields and charts. Switch Light, Dark and System using the named setting. Dark microbes should have a quiet glow and clear outline; text must remain readable. Enable Pause, then OS/browser reduced motion: every action still works with a still background.
6. In the Android emulator, open the exact installed Rhythm Biome specimen identified by the agents. Visit Home → Log → Reports and back. Try an empty/pending state and the theme setting; check bottom actions remain reachable above the keyboard. D0 is synthetic: no persistence or medical-result claim.
7. Increase device font size and narrow the browser. Check labels and buttons do not clip. Record device/viewport, theme, step and what felt wrong. Reply “M1 approved” or list requested changes. Formal scale/accessibility measurements are the agents' job.

At M2/M3/M4 provide a fresh test card tied to the actual build and test data, including exact synthetic login, steps, expected results, recovery steps and what to report. Never use real patient details or require a live purchase for a manual test.

## Current relay state

M0 updated: owner relayed Claude's cloud-session blocker; no source delivered. Revision 2 permits cloud source authoring and delegates all host execution to Codex. Host npm registry lookup succeeded after approved escalation; no install/build completed. Android emulator `emulator-5554` is reachable through host ADB; sandbox-only ADB cannot bind its listener and required an approved host execution. No Rhythm Biome app is installed by this relay yet. Existing reference emulator/server state must not be wiped, killed or assumed to be the target app.

M1 now also requires 34 acceptance (REALM/LEARN/CONTENT/AMBIENT). Relay 01 source is received; it is the old-brief baseline. Relay 02 implements the revised direction. SOURCE_READY and passing builds never imply owner approval.
