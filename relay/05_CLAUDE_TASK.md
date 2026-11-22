# Relay 05 — connect the daily check-in UI

M1 visual direction approved on 18 November 2026. The next gate is M2. Use the existing dark/light compact UI to let a synthetic account sign in, record a check-in on Android, and see the same date range in web Progress.

Read [CLAUDE.md](../CLAUDE.md), the [API pilot guide](../apps/api/README.md) and the [existing screen expectations](../Rhythm_Biome_Codex_Planning_Pack_v0.4/15_SCREEN_WIREFRAMES_AND_INTERACTIONS.md) where relevant. Inspect current files and generated types before authoring. The pilot only has a manual mood answer. Existing routine, report, and commerce previews remain specimen areas.

Claude owns frontend source under `design-lab/` and `relay/05_CLAUDE_RESULT.md`. Codex owns backend, client generation, runtime wiring, manifests, dependency lockfiles, local secrets and testing. Request any required packages and configuration in the result file with exact usage. Use the existing API client contract. Keep the backend adapter replaceable in frontend preview code and make fixture versus connected state clear. Do not access the temporary Auth keys or account passwords.

Implement the UI for these flows.

- Local synthetic sign-in and sign-out on both clients. Support loading, invalid sign-in, expired session and offline states. Keep user-specific state scoped by user. Use a secure-storage port on Android for persisted sessions and queued check-ins, with no plaintext fallback or credential logging. Establish web session handling with Codex without persistent sensitive data in browser local storage.
- Log uses a date and the returned profile timezone. Show pending and saved states. Persist the queued request and its exact idempotency key across Android process restart through the secure-storage port. On 409 keep the local edit visible and offer an explicit reconciliation action. A failed request must not appear saved.
- Web Progress reads a selected inclusive date range via the same account and API. Show complete, partial and missing coverage clearly. Preserve keyboard access and responsive layout. Keep the approved homepage motion and compact Home layout.
- In the result, list implemented behavior, actual checks, test gaps, requested dependency/config changes, and any contract mismatch. Mark host build, real sign-in, browser, emulator and offline/restart tests as delegated if unavailable. Return at M2 for Codex verification and owner review.

M2 acceptance requires Android offline write, process restart, retry exactly once, web Progress update, explicit stale-revision recovery, and sign-out/account isolation on both clients. The backend tests already cover concurrent retry, stored receipt after server restart and account isolation. Client behavior needs its own evidence.
