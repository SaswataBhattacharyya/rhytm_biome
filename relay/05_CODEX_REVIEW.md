# Relay 05 host review

Tested on 18 November 2026 with Next.js in local Chromium, Android Expo Go on emulator-5554, and the same local GoTrue and PostgreSQL-backed API. The test used two synthetic accounts. M2 is blocked pending Relay 06 and a repeat host check.

| Check | Host result |
| --- | --- |
| Dependency and build | SDK 54 SecureStore installed and lockfile updated. Workspace typecheck, lint and Next production build passed before the runtime checks. |
| Android write with API unavailable | On A, a partial check-in for 16 November stayed pending. The API returned 404 for that day. The intermediary disconnected only API requests, leaving Auth and Metro available. |
| Android process restart and retry | Force-stopped Expo Go and relaunched it while the API connection was still unavailable. The date stayed pending and retry reused the same key. After reconnecting and foregrounding Android, the interceptor saw one upstream write returning 200. The saved row was revision 1. |
| Android to web Progress | Chromium signed in independently as A. For 16–18 November, coverage changed from 1 complete, 1 partial, 1 missing to 1 complete, 2 partial, 0 missing. B had 0 complete, 0 partial, 3 missing. |
| Android Keep my edit | A second session wrote revision 3. Android displayed the conflict, then submitted its Low mood with a fresh key after Keep my edit. API and app agreed on revision 4. |
| Android Use the account version | **Fail.** Starting from Good at revision 1, a second session wrote Okay at revision 2. Android offered both versions after a 409. Use the account version left the server at revision 2, but Android displayed Good at revision 1 as saved. |
| Regular save during a conflict | Both normal save actions remained enabled for the conflicting date. The app should require an explicit reconciliation choice for that date. |
| Android recovery banner | **Fail.** After the successful sync of 16 November, the same screen still showed the last-known-timezone offline warning alongside Saved to your account. |
| Android sign-out and isolation | Queued a disposable edit for 15 November while the API was disconnected. Stay signed in preserved the one-item queue. Confirming sign-out removed the signed-in view. After reconnecting, the day was still 404. B signed in on the same emulator and saw its own empty Log and consent prompt, with no pending item in Settings. |
| Web sign-out and isolation | In the same Chromium tab, GoTrue scoped logout returned 204, the signed-out screen hid coverage, and signing in as B showed only B's coverage. |

## Emulator evidence

- [Pending after Expo Go process restart](../design-lab/evidence/codex-host/relay05-android-m2-pending-after-restart.png)
- [Saved after reconnect with stale offline warning](../design-lab/evidence/codex-host/relay05-android-m2-after-sync.png)
- [Conflict showing the account's Okay at revision 2](../design-lab/evidence/codex-host/relay05-android-m2-conflict.png)
- [Stale Good at revision 1 after accepting the account version](../design-lab/evidence/codex-host/relay05-android-m2-use-account.png)
- [Low at revision 4 after keeping the local edit](../design-lab/evidence/codex-host/relay05-android-m2-keep-mine.png)

For a repeat test, use fresh dates within the account's seven-day window and a second authenticated session to create the newer revision. For offline recovery, disconnect the Android app's API route only, leave Metro reachable, and verify pending and saved states against API reads. Test both with a pending write and with an empty queue. See the [local pilot guide](../apps/api/README.md) for startup.

Host acceptance still needs the Relay 06 retest and owner review. The fixture suite covers expired sessions and lost responses. Those two scenarios, TalkBack and 200% text on the connected screens still lack emulator evidence. Web Progress currently receives aggregate counts. The per-day API request in the Relay 05 result is separate from the M2 coverage check.
