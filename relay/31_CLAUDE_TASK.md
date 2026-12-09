# Relay 31 · Four-tab app, web Account and connected pilot

Implement the owner-approved next pass in [Active implementation](../Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/implementation/ACTIVE_IMPLEMENTATION.md). For this relay, the owner's prompt delegates implementation and local verification of the app, website and first sandbox backend slice to Claude. Follow the project's privacy and release gates. Codex will review the source and evidence before Git delivery. The [future roadmap](../Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/implementation/FUTURE_ROADMAP.md) is outside this relay.

## Begin from the approved source

- Use Claude Code on the local host with terminal access. Read [CLAUDE.md](../CLAUDE.md), the [native specification](../Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/implementation/NATIVE_SOLUTIONS_PLAN.md) and the [development and repair guide](../Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/implementation/DEVELOPMENT_AND_REPAIR.md). Read the API and domain specs when connecting the pilot.
- Start from `/tmp/rhythm-biome-claude-review` on `design/premium-b-scroll`. Run `git status --short --branch` and record HEAD before editing. Relay 29/30 changes were present in its working tree. Read `relay/30_CLAUDE_RESULT.md` there and preserve that work. Use this brief from the planning workspace if the checkout lacks it. If the checkout moved, locate the genuine branch and Relay 30 source. Preserve Git history and worktree changes. Record any missing baseline and complete independent work where possible.
- Inventory the working API, fixtures, catalogue and account routes before choosing changes. Record which checks use reviewer fixtures, an integrated local API, or provider sandbox services.

## 1. Implement the native app

- Build exactly four bottom tabs in this order: **Our Solutions, Marketplace, Log, Account**. Our Solutions launches first. Keep the top-left menu, wordmark and storefront cart. Route old Explore links to their specific destination when possible and the old root to Our Solutions. Keep current public deep links and sign-in return paths.
- On Our Solutions, guests start at the solution icons. Show up to two eligible signed-in updates above discovery, ordered by action needed, report ready, then meaningful delivery or lab status. Each opens the correct item and participant. Use the same verified data as Account. Add one **Log how you feel today** shortcut when eligible. The form and history live in Log, with saved and pending states reflected accurately.
- Below the icon row, use the seven approved Variant B features in a sharp 3:2 carousel with a preview of the next slide. Support swipe, pause and idle auto-advance. Suspend autoplay during interaction, backgrounding and reduced motion. Follow with Personas, Wellness and Coming soon entries. Preserve Scalp detail and its current purchase flow. Baby and Pets open their Coming soon destinations. Preserve Individual and Couples selection and the dedicated Vaginal Wellness route.
- In Marketplace, use one All/Kits/Products/Combos filter row and consistent square packshots from the website. Match media by catalogue identity and variant. Use two columns at ordinary phone sizes and one when narrow or with large text. Keep the existing cart, pricing and availability. Android Back restores the tab, filter, scroll, carousel position and selections where applicable.
- In Account, surface orders, kit registration, tracking, reports, progress, retests, Profile and Settings. For guests, sign-in resumes the intended destination. The drawer shares Profile and Settings routes and groups About, Science, the microbe glossary, and the full How it works guide under **Help & information**. Add contextual guide links on solution, kit, product and combo details, and relevant video links during registration or sample return.
- Match the website's branded support panel and one-shot logo animation, with reverse motion on close and reduced-motion support. Open one configurable company WhatsApp Business number when approved and configured. Keep FAQs & Support as fallback. Keep light and dark gradients and the native specification's compact type and touch targets.

## 2. Verify Variant B and implement web Account

- Run `start-dev.sh` and `start-prod.sh` against the approved source, using distinct ports and isolated build output or sequential runs. Use a separate build copy when the owner is running a server from the checkout. Check seven scenes forward and back, the exit to discovery, responsive image parity, reduced motion, and the Coming soon links. Keep the public menu and existing storefront behavior.
- Keep Account opening `/account`. Add an Overview with the next verified action and routes for Profile, Settings, saved addresses, privacy and consent, and Help & Support. Reuse checkout addresses and persistent settings. Use a desktop sidebar and a compact phone menu. Preserve signed-out return paths and current order/report links.
- Preserve the five caption/transcript-ready walkthrough placeholders. Use existing guide routes with contextual anchors for kit registration and sample return. Keep WhatsApp configuration and fallback behavior aligned with native.

## 3. Connect and test the pilot

- Reuse existing API contracts and persistence. Implement or repair gaps for Profile, Settings, addresses and the shared next-action logic. Use authenticated and participant-scoped data. Cover no updates, competing updates, check-in saving, sign-out and account switching. Account Overview and Our Solutions must derive updates from the same rules.
- Exercise one published kit and one standalone product through checkout, sandbox payment and fulfilment. Continue the kit through dispatch, registration, return, lab status and reviewed report access. Verify wrong-account access is denied through normal authorization checks, repeated actions are safe, and interrupted sign-in or purchase resumes correctly. Use only synthetic accounts and test providers. If credentials or a provider are unavailable, exercise the integrated local path where possible and name the exact unverified sandbox step. Keep reviewer scenarios separate from connected checks.
- Run Scalp sim2 from Reviewer tools. Add or reuse sim3 for a ready report and verify the CTA opens that report for that participant. Include a competing-updates scenario covering priority and routing.

## Android emulator · Start here before editing

The local host has the Android SDK and AVD used in Relay 29/30. Try ADB in the same Claude Code session that will edit the app. If its sandbox blocks the local ADB socket, use Claude Code's normal approval for the host terminal. A cloud-only session needs to be reopened in Claude Code locally for host emulator control.

```bash
/usr/bin/adb devices -l
/usr/bin/adb -s emulator-5554 shell getprop sys.boot_completed
/usr/bin/adb -s emulator-5554 shell pm path host.exp.exponent
```

If no emulator is running, start the existing launcher in a dedicated terminal and wait for boot status `1`:

```bash
/home/riki/web_dev/html_editor/.local/android-arm64/start-emulator.sh
```

Use the actual serial from ADB. Run Metro from the edited checkout, or sync an isolated copy after the final edit if dependencies or build output are shared with the owner's server. Use the project's supported Node version and lockfile. If needed, install from `design-lab` with `npm ci --include=dev --workspace @rb-lab/mobile --workspace @rb-lab/shared` in the isolated copy. Relay 30 used Node 22. Leave CI mode unset so reloads work.

```bash
cd /tmp/rhythm-biome-claude-review/design-lab/mobile
EXPO_OFFLINE=1 EXPO_PUBLIC_RB_REVIEW_SCENARIOS=1 ../node_modules/.bin/expo start --go --localhost --port 8103 --clear
```

From a second host terminal, use the same free port in all commands. Use the project's development build if a native module requires it. For connected checks, use the documented local API binding and its own ADB reverse port as needed.

```bash
/usr/bin/adb -s emulator-5554 reverse tcp:8103 tcp:8103
/usr/bin/adb -s emulator-5554 shell am start -W -a android.intent.action.VIEW -d exp://127.0.0.1:8103 host.exp.exponent
/usr/bin/adb -s emulator-5554 reverse --list
```

Verify Metro's working directory and confirm the running app shows this relay's four tabs. Test via emulator touch or ADB input and capture actual screenshots using the emulator UI or `adb exec-out screencap -p`. Run the guest path, sign-in resume, carousel swipe and autoplay pause, Marketplace filters and Back, Log before and after save, support sheet open and reverse close, sim2 and sim3. Check both themes, large system text and reduced motion. Verify TalkBack if available and report coverage. Keep the review bundle, emulator and port available at handoff when possible. Avoid stopping the owner's servers.

## Acceptance and return

- Run web and native type/lint checks, the production web build, and focused API tests for changed behavior. Capture desktop and phone web evidence and Android screenshots of the new tabs, product imagery and signed-in states. Report fixture, connected local, and provider-sandbox evidence separately. Record iOS, Safari and physical-device coverage separately.
- Write `relay/31_CLAUDE_RESULT.md` with the checkout, branch, HEAD, change summary, test commands and results, evidence paths, exact blockers, and live ports or session handles. Keep baseline edits identifiable for review and production credentials and generated build output out of the patch. Leave the reviewed source on Variant B for Codex to verify and deliver to Git. Continue unaffected implementation if one test environment is blocked.
