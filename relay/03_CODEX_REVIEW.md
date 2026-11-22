# Relay 03 — host review

18 November 2026. SOURCE_READY received. M1 awaits explicit owner review.

- Ran `npm run typecheck`, `npm run lint` and `npm run web:build` in design-lab. All passed. Next 15.5.29 prerendered 13 outputs and reported 119 kB First Load JS for the home route.
- Restarted the production server at localhost:3210. At width 656 the live scene rendered with no horizontal overflow. Observed a glass-free service section after the hero transition; `?static=1` rendered with a zero-height runway. Captured the hero and the service section in codex-host evidence.
- Existing Expo Go on emulator-5554 opened the same Android specimen through Metro 8090. Verified the dark Log view rendered. Relay 03 did not modify the native source; Relay 02 evidence covers the sheet and Reports. Standalone Android build, TalkBack and font-scale QA remain pending.
- Detailed deformation, encounter/crossing timing and activation guarantees are recorded as cloud harness results in 03_CLAUDE_RESULT.md. Host checks above are smoke checks. Crossing fade while focused/pressed and frame pacing on a physical device remain unmeasured.

## Owner review

1. Open http://localhost:3210/ and scroll slowly through the lens into the service cards, then reverse. Check the handoff to the cards and that the glass disappears completely.
2. Hover a rod or chain in the lens. Check for a bend and pull around the midpoint, then click during the motion to open the card. Try http://localhost:3210/?cross=demo for more crossings and http://localhost:3210/?encounter=1 for the pair. Try Book a kit during a crossing.
3. In Android Expo Go, check Home, Log and Reports. On Home, scroll to Meet the microbes, open a card and press Android Back. Report any design changes or explicitly approve M1.

Local processes at receipt: Next 55644 on 3210, Metro 90478 on 8090, emulator-5554. Use synthetic inputs only. The next functional milestone is B0+B1, with shared auth/consent and cross-client daily logs.

## Public repository checkpoint

The target repository was empty, with main configured as default. Prepared a source-only commit in a separate checkout, 117a3b7b075101f072f7b5c87536f25f4e9e05da. Included the design-lab source, lockfile, runtime assets and a progress README. Existing third-party font license files were kept byte-for-byte. Git HTTPS push could not authenticate; the GitHub connector's contents write returned 403 Resource not accessible by integration. No remote write succeeded. Recovery bundle /tmp/rhythm-biome-relay03.bundle verified. Retry after authorized GitHub write access is available.

Follow-up: after the owner authenticated GitHub CLI, the push succeeded. Remote main was verified at 117a3b7b075101f072f7b5c87536f25f4e9e05da. The owner confirmed the three manual checks and gave follow-up feedback. See 04_CLAUDE_TASK.md for the next visual pass.
