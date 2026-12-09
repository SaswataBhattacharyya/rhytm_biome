# Relay 29 · Variant B photography and Android app

Read [CLAUDE.md](../CLAUDE.md), then the [active website plan](../Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/implementation/PREMIUM_WEBSITE_VARIANTS.md) and the [native plan](../Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/implementation/NATIVE_SOLUTIONS_PLAN.md). The owner selected the Relay 28 Variant B design as the only active website design. This relay authorizes the scoped web media and preview work and the native presentation and routing work in those plans. Use the approved site as the visual reference for native.

## Start in the existing checkout

Use `/tmp/rhythm-biome-claude-review`, branch `design/premium-b-scroll`, with existing Relay 28 and image work in the working tree. Run `git rev-parse --show-toplevel`, `git branch --show-current`, and `git status --short` first. Preserve unstaged and untracked work. If the path is absent, find the real working checkout that has those changes and report its path. Recover the existing work before editing. Leave `main` and historical designs intact. Keep work on the review branch for independent Codex verification and separate Git delivery.

## Website

Use the four responsive WebP image pairs already in `design-lab/web/public/journeys/featured/`. Verify or finish the wiring in `design-lab/web/lib/featuredScenes.ts` and `design-lab/web/components/home-b/ScrollFeature.tsx`. Check Couples, Vaginal Wellness, High-Protein Gut and Acne in the actual UI at desktop and phone sizes. Keep GLP-1 and Coming soon art and Claude’s Relay 28 motion, layout and route interaction. Do not replace images that already use the approved assets correctly. Inspect the requested high-density image source and the crop as well as the files.

Serve the same reviewed source through the repo's dev and production launchers. Check each build against the current checkout and exercise a forward and reverse desktop transition in a visible browser with motion enabled, a fine pointer and a viewport at least 1100 px wide. On touch, narrow screens or reduced motion, verify the readable list. Use distinct local ports if an existing preview is occupied. Run sequentially or isolate Next build output so dev and prod cannot overwrite each other. Report the correct preview URL and source root, and leave one working review preview running if possible. Apply the web verification list in the plan.

## Use the Android emulator

Connect at the start and capture the existing native Home before editing when practical. Codex saw `emulator-5554` booted on the host. Confirm access from your own terminal. Use the local shell approval flow if the session blocks ADB. If the emulator is off, use the existing host launch script at `/home/riki/web_dev/html_editor/.local/android-arm64/start-emulator.sh` and wait for Android to boot. Use the serial shown by `adb devices -l` if it changed.

```bash
/usr/bin/adb devices -l
/usr/bin/adb -s emulator-5554 shell getprop sys.boot_completed
```

Start Expo from this checkout on a dedicated free port. Use the repo’s supported Node version and lockfile. If native dependencies are missing, run `npm ci --include=dev --workspace @rb-lab/mobile --workspace @rb-lab/shared` from `design-lab`. On this host Node is also available at `/home/riki/miniforge3/envs/react/bin`. Expo Go is installed on the host emulator.

```bash
cd /tmp/rhythm-biome-claude-review/design-lab/mobile
CI=1 EXPO_OFFLINE=1 EXPO_PUBLIC_RB_REVIEW_SCENARIOS=1 ../node_modules/.bin/expo start --go --localhost --port 8101
```

Keep Metro running and run the following in a second terminal. Use a consistent replacement port in all commands if 8101 is taken. The older app may still be on 8099.

```bash
/usr/bin/adb -s emulator-5554 reverse tcp:8101 tcp:8101
/usr/bin/adb -s emulator-5554 shell am start -W -a android.intent.action.VIEW -d exp://127.0.0.1:8101 host.exp.exponent
```

Implement the native plan. Use Expo Router and existing catalogue, reviewer fixtures and order/report links. Reuse the lightweight art and keep the solution links native. Then exercise the app through emulator touches or ADB inputs. Capture real PNGs using `adb -s emulator-5554 exec-out screencap -p` or emulator UI, and save a short swipe/autoplay recording if available. Demonstrate at least one carousel swipe, advance, tap and Back, Explore entry and a real fixture-based next action. Start Scalp sim2 from Profile and display → Reviewer tools. Test reduced motion and both themes. Verify Log, Reports and Progress still open and supported fixture checkout works. Use only synthetic data. If emulator access is still blocked, record the exact denied or unavailable command and report Android verification as pending.

## Handoff

Write `relay/29_CLAUDE_RESULT.md` with changes, branch and checkout, dev/prod results, emulator serial and Metro port, lint and type checks, tested routes, screenshots and any remaining defects. Keep website and native changes easy to inspect separately. Codex will review the evidence, run independent checks and handle branch delivery. Keep generated output, dependency directories and local configuration out of the change.
