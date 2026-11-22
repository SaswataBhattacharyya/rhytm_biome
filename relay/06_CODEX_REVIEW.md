# Relay 06 host review — 19 November 2026

**M2 is ready for owner review.** Verified on Expo Go on emulator-5554 and the connected Next.js build in local Chromium. Both used the local synthetic GoTrue and PostgreSQL-backed API.

| Check | Observed result |
| --- | --- |
| Build and fixture suites | Workspace TypeScript and lint passed, including after the draft fix below. The connected Next.js production build passed. Independently reran all 21 supplied fixture cases on the host using the workspace's TypeScript compiler. |
| Use the account version | A 409 disabled both ordinary save actions. Disconnecting the API during the account read kept the edit and offered retry. Reconnect and retry showed Okay at revision 5 with no PUT. The next edit saved revision 6. |
| Keep my edit | After a second conflict, Android kept the selected mood with a new key and saved revision 8. The action was reachable and usable at 200% system text. |
| Profile recovery | After a cold restart during API interruption, the cached-timezone notice appeared. With an empty outbox, Check again cleared it, including at 200% text. With a pending write, foregrounding cleared it and confirmed the check-in once the API returned. |
| Restart, retry and web Progress | 19 November stayed pending across an Expo Go force-stop. All attempts used the same idempotency key. Exactly one upstream write returned 200 and the row was revision 1. For 18–19 November, web Progress changed from one complete and one missing to one complete and one partial. |
| Response lost after commit | A loopback proxy forwarded Android's 14 November synthetic check-in to the real API and dropped its successful reply. Android showed Pending while a direct API read returned revision 1. After reconnect and a cold restart, the proxy recorded a second HTTP 200 with the same idempotency key fingerprint. Android showed Saved and the API still returned revision 1. |
| Android sign-out and isolation | Stay signed in preserved the disposable offline edit for 15 November. Confirming sign-out cleared the session, and the API still returned 404 for that day. Account B signed in on the same device, showed its own empty Log and consent prompt, and saw none of account A's pending edits or saved data. |
| Browser sign-out and isolation | In the same Chromium tab, scoped GoTrue sign-out returned 204 and removed the coverage display. Account B showed its own empty coverage. |
| Draft vs background refresh | Codex reproduced a silent overwrite when a user selected a mood offline, then background recovery loaded a previously unseen saved version. Codex pinned the edit's base revision to the first mood change. The same scenario then produced 409, preserved the account's revision 9 and offered both reconciliation actions. Accepting the account version made no write and showed revision 9 as saved. |

## Evidence

- [Account version accepted](../design-lab/evidence/codex-host/relay06-android-accepted.png)
- [Conflict choices at 200% text](../design-lab/evidence/codex-host/relay06-android-conflict-200-choices.png)
- [Profile verification at 200% text](../design-lab/evidence/codex-host/relay06-android-profile-scrolled-200.png) and [after reconnect](../design-lab/evidence/codex-host/relay06-android-profile-online-200.png)
- [Pending after restart](../design-lab/evidence/codex-host/relay06-android-restart-pending.png) and [saved after reconnect](../design-lab/evidence/codex-host/relay06-android-synced.png)
- [Pending after a dropped reply](../design-lab/evidence/codex-host/relay06-android-lost-response-pending.png) and [saved after replay](../design-lab/evidence/codex-host/relay06-android-lost-response-replayed.png)
- [Offline draft preserved through conflict](../design-lab/evidence/codex-host/relay06-android-pinned-conflict.png)

TalkBack service activation reached Android Accessibility Suite onboarding. Spoken announcements and traversal inside the Log still need a TalkBack pass. Session expiry is covered by fixture and backend checks. An end-to-end Android expiry check remains open.

## Owner review

1. Open Rhythm Biome D0 in Expo Go on the running Android emulator. Tap **Home → Check in**. Choose **Today**, pick a synthetic mood and tap **Save changes** or **Save check-in**. Expect **Saved to your account** with the chosen mood.
2. Open [web Progress](http://localhost:3210/account/progress) and sign in as the same synthetic account. Its entry is the first record in the private local account file. To view only that login in your own terminal, run the command below. Choose today's date for both ends of the date range and tap **Show**. Expect one complete day. If already signed in, use **Show** again after the Android save.
3. Check whether picking a day, saving and reading the status feel easy on the compact Android layout. Reply **M2 approved** or describe what you want changed.

```bash
python3 -c 'import json; a = json.load(open("/tmp/rhythm-biome-pilot-accounts.json"))[0]; print(a["email"], a["password"], sep="\n")'
```
