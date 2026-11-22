# Relay 06 — Claude result

**Status: SOURCE_READY**

All three Android Log defects from the Relay 05 host review are fixed in source. The fixes sit in shared, platform-free client code (`design-lab/shared/src/daily/`), with the Android provider and Log screen wired to it.

- **Tested:** the new regression suite passes 7/7 and the Relay 05 suite still passes 14/14, both run under Node against the fixture backend.
- **Not tested:** the native screens were not rendered. This session has no Expo, emulator or React Native types. The two native files passed an esbuild parse and a loose type-check against shared types only.

Within scope:

- Only the files in section 1 changed. Home, ui, tabs, web, manifests, lockfiles, API and schema are untouched.
- No new dependencies.
- No credentials or Auth keys were used; only the synthetic fixture.

| Check | State |
|---|---|
| Relay 06 regression suite (`relay06_tests.json`) | **RUN — 7/7 pass** |
| Relay 05 client suite rerun (`relay05_tests_rerun.json`) | **RUN — 14/14 pass** |
| `tsc --noEmit` on `@rb-lab/shared` | RUN — pass |
| Native files: esbuild parse + loose type-check (React/RN stubbed; checks use of the shared API only) | RUN — pass. Not a substitute for `npm run typecheck` |
| Workspace typecheck / lint / web build | delegated to Codex — NOT RUN |
| Emulator rerun: account version, conflict lock, reconnect banner, sign-out/isolation, restart | delegated to Codex — NOT RUN |
| TalkBack / 200 % text on the Log conflict and profile cards | delegated to Codex — NOT RUN |

---

## 1. Root causes and source changes

| Host finding | Root cause | Fix |
|---|---|---|
| **Use the account version showed stale Good r1** | The Log loaded the day once and refetched only after a *successful write*. Discarding the edit wrote nothing, so the old Good r1 remained on screen. The 409 snapshot (Okay r2) was never shown either. | The Log now takes its account data from the new `DayReader`, a per-account record of each day's confirmed state. Confirmed writes **and 409 snapshots** update it immediately. New `Outbox.useServerVersion(id)` **reads the account copy first, then drops the device edit, and issues no write**. If the read fails, the edit and the conflict stay, and the card offers "Try the account version again". The next edit starts from the reader's revision (r2). |
| **Normal saves stayed enabled during a conflict** | Nothing checked for a pending conflict before saving. | Both save buttons are disabled for that date while the conflict is unresolved, with a caption explaining why. As defence in depth, `Outbox.enqueue` refuses with `UNRESOLVED_CONFLICT` for that date. Other dates are unaffected. *Keep my edit* is unchanged: same mood, new `base_revision` and a fresh idempotency key. |
| **Stale "last known timezone" warning after sync** | The profile and consent were fetched once when the screen opened. A successful flush never re-checked them, and an empty outbox produced no recovery signal at all. | The new `AccountMeta` owns timezone and consent; `tzSource` is either `server` or `cached`. The new `AccountController.tick()` re-checks a stale profile on every recovery pass, **even with an empty outbox**, then flushes, and checks again after a successful flush. It reports `recovered` when the service comes back. The provider retries on foreground, on "Retry now", after saves and on a 10/30/60/120 s back-off while anything is stale. When the profile is confirmed, the warning disappears and the Log refetches the visible day. |
| **Late responses** (task requirement) | A slower, older request could overwrite newer data. | `DayReader` tags every request with a sequence number. Superseded responses, older revisions and anything arriving after the account switch are dropped. |

**Files**

- **New:**
  - `shared/src/daily/account.ts` (`DayReader`, `AccountMeta`)
  - `shared/src/daily/controller.ts` (`AccountController`)
- **Modified (shared):**
  - `shared/src/daily/outbox.ts` (`useServerVersion`, `hasConflict`, conflict guard in `enqueue`)
  - `shared/src/daily/index.ts` (exports)
- **Modified (Android):**
  - `mobile/src/data/DailyProvider.tsx` is now a thin scheduler around `AccountController`. The secure store, per-account isolation, sign-out wipe and single-flight flush are preserved.
  - `mobile/src/components/DailyCheckIn.tsx`:
    - **Day data:** the selected day comes from `DayReader` (refetched on date change and after recovery).
    - **Saving:** saves are locked during a conflict; the conflict card shows load/retry states.
    - **Profile notice:** a separate block shows "Profile not verified" / "Check again" and disappears once the profile is confirmed.
    - **Draft:** it holds your selection until you save, change date or the queue changes, so a reconnect or metadata refetch doesn't wipe a selection you haven't saved. Each account gets its own screen instance.
- **Evidence:** `evidence/claude-session-r6/{relay06_tests.json, relay05_tests_rerun.json, scripts/}`

---

## 2. Actual checks (Relay 06 suite)

All runs use the fixture backend, which follows the API's revision, idempotency, consent and isolation rules. The "second session" is an independent `SessionManager` on the same fixture server.

| # | Scenario (from the task) | Result |
|---|---|---|
| 1 | Device saves Good (r1) → another session saves Okay (r2) → device's Low → 409 → **Use the account version** | Conflict snapshot r2 is shown at once; **0 writes** during accept; queue empty; day shows **Okay · revision 2** as saved; the next edit sends `base_revision 2` and saves as r3. |
| 2 | Same conflict, but the account copy can't be read (offline) | Accept fails with `network`; **the edit and conflict stay**; marked unreachable. Back online, the retry succeeds and shows Okay r2. |
| 3 | Explicit choice required | Partial save for the conflicting date → `UNRESOLVED_CONFLICT`, edit untouched (same key, still Low). Another date still saves (r1). **Keep my edit** sends exactly one request with `base_revision 2` and a **new key**; server and device agree on Low · revision 3. |
| 4 | Late responses | Two reads of one day finishing out of order: the older is ignored. A confirmed `set()` (r3) is not overwritten by a late r2 read. A response for another date doesn't affect this one. After the account switch, a late response is dropped. |
| 5 | Reconnect with an **empty outbox** | Restart offline: timezone `cached` (Asia/Kolkata), status `offline`, retry scheduled although nothing is queued. Back online, `tick()` sets the source to `server`, consent `granted`, `recovered: true`, no further retries, and the warning clears. Reachability events: `false` → `true:recovered`. |
| 6 | Reconnect with pending writes + a stale edit | One commit (the queued partial day, now confirmed in the reader). The stale today edit becomes a conflict that keeps Low. `recovered: true`. |
| 7 | Isolation + cold restart | After a restart, the item keeps the same key. Two concurrent passes produce **exactly one** request (received 1, committed 1). Account B on the same device sees an empty outbox and a null day. |

The Relay 05 suite (offline write, restart, exactly-once, lost response, both reconcile paths, consent, validation, expired session, sign-out and isolation, web Progress, HTTP adapter) reran **14/14**.

---

## 3. Remaining host checks (Codex)

1. `npm run typecheck` and `npm run lint` (shared, web, mobile), then the web build. The web is unchanged but imports `@rb-lab/shared`, which gained exports.
2. **Emulator: account version** (the host review's exact steps):
   1. Fresh date, Good r1 on the device.
   2. A second session saves Okay r2.
   3. The device edits to Low and gets the conflict card, and **both save buttons are disabled** for that date only.
   4. Tap *Use the account version*. Expect "Saved to your account · Okay · revision 2", no PUT in the API log, and the next save going out with base 2.
3. **Use the account version with the API route dropped:** expect "Couldn’t load the account version… Your edit is still here", then reconnect and *Try the account version again*.
4. **Reconnect banner:**
   1. Cold-start with the API route dropped: expect "Profile not verified".
   2. Restore the route **with an empty queue**, then foreground or wait up to 10 s. Expect the warning to clear and the day to refetch.
   3. Repeat with a pending write.
5. Re-confirm the Relay 05 flows still pass: offline write, restart and replay, *Keep my edit*, sign-out confirmation and isolation, web Progress.
6. TalkBack and 200 % text on the conflict card, the disabled-save caption and the profile notice.

**Known limits:**

- The draft is per screen, not per date. Switching days resets it to that day's queued edit or account copy.
- The back-off can wait up to 120 s before retrying on its own; foreground and "Check again" retry immediately.

**Stopped at M2.**
