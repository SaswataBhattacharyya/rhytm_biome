# Variant B recovery

Continue from branch `design/premium-b-scroll`. The persistent checkout on this machine is `/home/riki/Documents/ChatGPT/rhythm_biome/.variant-b-recovery/checkout`. This branch starts from GitHub main at `64b975b57bf6f31b8ef8b21f06273e3bebc8b0cc`. The recovery combines Claude’s file history and recorded edits with the saved Codex artwork. The original local commit IDs, screenshots, and pilot database were unavailable.

The branch includes the Variant B scroll animation, responsive homepage and solution photos, the four-tab Android app, the website Account dashboard, the care API and migration, and the Relay 26 and 28–31 briefs and result notes. Treat the paths, preview sessions, and test accounts in the original result notes as historical.

## Review

- Run `./start-dev.sh` from this checkout for the web preview, or `./start-prod.sh` for a production build and preview. Run the launchers one at a time.
- The dev launcher accepts `--sim sim2`, `--sim sim3`, or `--sim competing`. These select the Scalp, released-report, and competing-updates fixtures respectively.
- For Android, start Metro from `design-lab/mobile` on Node 22 with `CI=1 EXPO_OFFLINE=1 ../node_modules/.bin/expo start --go --localhost --port 8103`. Run `adb -s emulator-5554 reverse tcp:8103 tcp:8103`, then `adb -s emulator-5554 shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:8103 host.exp.exponent`. The recovered app opens in Expo Go.

## Verification

- The production web build, web and mobile lint, and shared, web, and mobile type checks passed.
- Chromium verified the scroll transition in both directions, the responsive image selection, the mobile reduced-motion fallback, and public and Account route responses.
- Android Expo Go loaded the restored app and displayed Our Solutions, Marketplace, Log, and Account.
- All nine API tests passed against a fresh disposable PostgreSQL database with synthetic fixtures and mocked payment confirmation.
- Connected sign-in, Razorpay test-mode checkout, and a new end-to-end Android care walkthrough remain to be verified on the recovered branch. The API contract follow-up described in the Relay 31 result is still open.
