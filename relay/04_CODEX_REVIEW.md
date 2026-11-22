# Relay 04 host review

18 November 2026. Claude source received and built. M1 awaits the owner's visual review.

| Acceptance item | Host evidence |
|---|---|
| Build | Shared, web and mobile typecheck passed. Web and Expo lint passed. Next.js production build passed with 13 prerendered outputs. |
| FIELD-RESIZE-01 | Local Chromium with SwiftShader ran the production build. A 390 × 844 to 1440 × 900 live viewport resize without reload raised the active count from 39 to 80. The wide field had 38 left and 42 right, with six in the lens, no horizontal overflow and no page errors. Desktop F11 on the owner's browser remains for manual review. |
| AMBIENT-LOWER-01 | Five decorative lanes are present in the production build. All five animated with regular motion and stopped under emulated reduced motion. Claude's overlap sweep is recorded in the source result. |
| NATIVE-HOME-01 | Expo Go on emulator-5554 bundled and rendered the default compact Home. Observed the single Resume questionnaire CTA, separate Check in row, compact status rows, and five bottom tabs. |
| NATIVE-SHEET-01 | Previous Metro logs confirm `sendAccessibilityEvent() dropping event: Cannot find view with tag` from the old delayed focus request in `knowledge.tsx`. The new source compiles and launched. Relay 04 sheet interaction, large-text layout and TalkBack focus are still pending device review. |

## Owner review

1. Open [the website](http://localhost:3210/). Widen the desktop browser or enter fullscreen. Watch the lens roam over both halves. Scroll below the service cards and look at the gaps between the knowledge cards, testing steps and FAQ. Expect quiet intermittent movement.
2. In the Android emulator, open **Rhythm Biome D0** in Expo Go. On **Home**, tap **Check in** to open **Log**. On **Explore**, tap the first microbe, then use Android Back. Try opening and closing it quickly a few times to check for the earlier warning. Report whether the compact Home has the right amount of information.

The browser and Expo preview are left running for review. Local evidence is in [the wide web capture](../design-lab/evidence/codex-host/relay04-web-wide.png) and [the Android Home capture](../design-lab/evidence/codex-host/relay04-android-home.png). Relay 04 is local. Relay 03 remains the published baseline recorded in STATUS.

## Backend contract work

The design-time core OpenAPI contract now defines clearing a display name with explicit null, omitting unchanged fields, rejecting revision-only requests, and returning a conflict for a stale revision. Bootstrap can omit a resource ID for an account-level action. The YAML parsed and 13 focused assertions passed. API implementation and migrations are pending B0.
