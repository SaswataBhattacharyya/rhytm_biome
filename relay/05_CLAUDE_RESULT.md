# Relay 05 — Claude result

**Status: SOURCE_READY — conditional on Codex installing one requested dependency (`expo-secure-store`) before bundling Android.**

All the UI and client logic for M2 is written under `design-lab/`. Two things stand between it and running:

- **Dependency:** the Android code imports `expo-secure-store`, which is not installed yet. Expo cannot bundle the app until Codex adds it (section 4).
- **Unrun checks:** this session has no React, React Native or Next type packages, no Expo and no emulator. The web and native UI files were only compiled or syntax-parsed with esbuild, never type-checked.

What I could test, I tested:

- The shared client logic (session, per-account outbox, HTTP and fixture adapters) passed a 14-case suite under Node against a fixture backend that follows the pilot API's rules.
- The web sign-in and Progress screens ran in a headless Chrome harness against that fixture.

Nothing here touched the real Auth service or API. I did not read any Auth keys or account passwords, and I took no remote or GitHub action.

| Check | State |
|---|---|
| Shared client logic (`shared/src/daily`), 14 cases | **RUN — 14/14 pass** (`evidence/claude-session-r5/daily_tests.json`) |
| `tsc --noEmit` on `@rb-lab/shared` (local TypeScript 7.0.2) | RUN — pass |
| Web sign-in and Progress, fixture backend, headless Chrome | RUN — pass (`web5_results.json`, screenshots) |
| Relay 02 web regression (homepage, header, hit-test, cards, reduced motion) | RUN — pass, 0 page errors |
| `npm run typecheck` / `lint` / `web:build` (web and mobile) | delegated to Codex — NOT RUN |
| Real sign-in against local GoTrue and the API (web and Android) | delegated to Codex — NOT RUN |
| Browser check against the connected API | delegated to Codex — NOT RUN |
| Android emulator: offline write, process restart, retry, 409 recovery, sign-out and isolation, TalkBack, large text | delegated to Codex — NOT RUN |

---

## 1. What was implemented

### Shared pilot client — `design-lab/shared/src/daily/` (new)

| File | Purpose |
|---|---|
| `contract.ts` | Imports the **types only** from Codex's generated `packages/api-client/src/schema.ts` (Profile, DailyLog, LogInput, Progress, Error). No runtime dependency is added. Also holds the pilot constants (definition ID, `synthetic_daily_logging` / `demo-1`, the five moods), `buildLogInput` (complete = one manual mood answer; partial = no answers; `dose_outcomes: []`), a profile-timezone date function mirroring the API's `localDateAt`, inclusive date-range checks and `coverageOf` (missing = expected − complete − partial). |
| `backend.ts` | The **replaceable `DailyBackend` port** and typed `DailyError` kinds (network, invalid_credentials, unauthorized, session_expired, consent_required, conflict, not_found, validation, unavailable). Also the `SecureKV` storage port, `MemoryKV` and the idempotency key generator. |
| `http.ts` | Connected adapter. GoTrue password and refresh-token grants, `POST /logout?scope=local`, and the five implemented `/v1/me` paths with `Idempotency-Key` on writes. 15 s timeout. Tokens appear only in the `Authorization` header, never in URLs or logs. |
| `fixture.ts` | In-memory preview backend that follows the API's rules: consent required before writes, base-revision check, idempotency receipts with a request hash, accounts isolated, refresh token revoked on sign-out. It has review controls (offline, dropped response, token expiry) and two public placeholder fixture accounts. |
| `session.ts` | `SessionManager`: restore, sign in, sign out, refresh ahead of expiry, one shared refresh after a 401, and an `expired` state that keeps the user id but no tokens. |
| `outbox.ts` | Per-account outbox under the storage key `rb.outbox.v1.<userId>`. **Each item is written to storage with its exact Idempotency-Key before it is sent**, and removed only after a 200. States are pending, conflict (with the server copy), blocked (consent needed) and rejected. Flushes are single-flight. `keepMine` applies the edit on top of the current server revision with a fresh key; `discard` drops it. |
| `config.ts` | Picks the backend: connected only when both base URLs are set, otherwise the fixture. |

### Web

| Change | Behaviour |
|---|---|
| `DailySession.tsx` (new), wrapped around everything in `app/layout.tsx` | Session held **in page memory only**: no localStorage, sessionStorage, IndexedDB or cookies. A reload signs the browser out. A badge shows "Connected · synthetic pilot (host)" or "Fixture preview · not connected to an account". |
| `/sign-in` (`SignInForm.tsx`) | States: checking session, submitting ("Signing in…"), wrong credentials (focused alert, fields marked invalid, password cleared), offline, service unavailable, session ended, already signed in. `?next=` accepts same-site paths only. |
| `/account/progress` (`ProgressView.tsx`) | Signed-out and session-ended screens, profile timezone, default last 7 days, presets for 7, 14 and 30 days, From/To date inputs with inline validation (start after end, more than 366 days, start in the future). Shows complete / partial / missing as patterned bar segments with text and an aria-label, plus count cards. Has refresh and try-again, and an offline state. Results are reset when the account changes, and late responses are ignored. |
| Header | The "Sign in" link becomes "Your progress" while signed in. Nothing else on the homepage changed. |
| `AccountPage.tsx`, `globals.css` | Same shell as the existing stub pages; responsive at 390 px with no overflow; light and dark. |

### Android

| Change | Behaviour |
|---|---|
| `src/data/secureStore.ts` (new) | `SecureKV` over **expo-secure-store** with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. **No plaintext fallback**: if secure storage is unavailable it falls back to a memory-only store, and the UI warns that nothing survives a restart. |
| `src/data/DailyProvider.tsx` (new), wrapped in `_layout.tsx` | Owns the backend, session manager and the current account's outbox. Flushes after restore or sign-in, when the app returns to the foreground, after each save, on "Retry now", and on a 10 / 30 / 60 / 120 s back-off. Sign-out wipes that account's session, remembered timezone and queue. |
| `app/sign-in.tsx` (new stack screen) | Email and password fields (secure entry; the password is cleared after each attempt), screen-reader announcements, and the same error states as web. |
| Log tab → `src/components/DailyCheckIn.tsx` (new) | Dates come from the **profile timezone** (`GET /v1/me`, remembered for offline restarts), showing today and the previous six days. Base revision comes from `GET /v1/me/logs/{date}` (404 → 0); edits keep the day's original timezone. Two save actions: complete (needs a mood) and partial. Status banners for each state: <br>• **Saved to your account · revision N** <br>• **Pending — not saved to your account yet** (offline, retrying, or session ended → sign in) <br>• **Choose which check-in to keep** on 409: shows your edit next to the account version, with *Keep my edit* or *Use the account version* <br>• consent card ("Allow synthetic logging") <br>• rejected (discard) |
| Specimen Log | Moved intact to `SpecimenLog.tsx`. Still opens via `log?state=…` deep links and at `/log-specimen` in reviewer mode. |
| Settings → Account card | Email, connection mode, count of check-ins still on the device. **Sign out** asks for confirmation if anything is unsent, because sign-out deletes it. "Forget this account on this device" is offered when the session has ended. |

Home keeps its approved compact layout. Its Check in row opens the connected Log.

---

## 2. Evidence by M2 acceptance item (client logic)

These results come from Node against the fixture backend (`daily_tests.json`). A process restart is simulated by building new session and outbox objects over the same stored data, which is the role the Android secure store plays.

| M2 item | Result |
|---|---|
| Android offline write | Offline save → state `pending`; **0 requests reached the server**; the stored item holds the exact Idempotency-Key. |
| Process restart | New objects restore the session (`signedIn`, same user) and the queued item **with the same key**. |
| Retry exactly once | Two triggers fired at the same moment after restart share one flush: **`putLogReceived = 1`, `putLogCommitted = 1`**; queue empty afterwards. |
| Lost response | Server commits but the reply is lost → the item stays pending (not shown as saved). The retry with the same key gets the stored receipt: committed 1, replayed 1, **revision stays 1**. |
| Explicit stale-revision recovery | Edit with base revision 1 while the server is at 2 → `conflict` / `REVISION_CONFLICT`, server copy fetched (revision 2), server data untouched. *Keep my edit* → revision 3 with the local mood. *Use the account version* → local edit discarded, server kept. |
| Consent missing | → `blocked`, nothing saved; after granting consent → saved. |
| A failed request never looks saved | A 422 (future date) → `rejected`, 0 commits. |
| Expired session | Expired access token → refreshed transparently. Revoked refresh token → `expired`; the queue is kept; the stored record contains **no tokens**; the expired state survives a restart; signing in as the same user sends the queue. |
| Sign-out and account isolation | A's pending queue is invisible to B on the same device; B's server read is null; A's queue survives B's session. When A signs out, A's queue and session are wiped from storage and the refresh token is rejected. |
| Web Progress update | After the "phone" saves today (complete), yesterday (partial) and 3 days ago (complete), a separate "web" session reads **2 complete / 1 partial / 4 missing of 7**. B reads 0 / 0. |
| HTTP adapter | Against a mocked fetch: correct grant URLs and bodies, `Idempotency-Key` and Bearer headers, definition ID, `dose_outcomes: []`, no tokens in URLs. Error mapping checked: 400 → invalid credentials or session expired, 401, 404 → null, 409 code kept, network failure → `network`. |

**Web harness** (`web5_results.json`, `shots/r5_*.png`):

| Area | Result |
|---|---|
| Sign-in errors | Wrong password: alert focused, password cleared, `aria-invalid` set. Offline: "Can’t reach the sign-in service…". Loading label shows "Signing in…". |
| Sign-in by keyboard | Enter submits and lands on `/account/progress`. |
| Progress counts (Ada) | Last 7 days 2 / 1 / 4. Last 30 days 3 / 1 / 26. Custom 2-day range 1 / 1 / 0. |
| Range validation | Start after end shows "The start date must be on or before the end date." |
| Errors and recovery | Offline → try again recovers. Expired → "Your session ended…" with sign-in. |
| Isolation | On the same page and fixture, Ben sees 0 / 0 / 7. After sign-out the coverage is cleared. Ada signs in again and sees 2 / 1 / 4. A reload shows the signed-out view. |
| Storage | localStorage and sessionStorage empty, `document.cookie` empty, no token strings anywhere. |
| Layout | No horizontal overflow at 390 px (light and dark) or 1440 px (dark). The date inputs overflowed at 390 px and were fixed. |
| Homepage | Unchanged. Relay 02 regression passes (hit-test 0 violations over 1269 points, card dialog, list, reduced motion, panel float, ambient), 0 page errors with the session provider mounted. |

**Native UI evidence: none.** The screens were written against the same tested logic but have not been rendered.

---

## 3. Test gaps for Codex (M2 verification)

1. **Install `expo-secure-store` first**, then run `typecheck` and `lint` for shared, web and mobile, then `web:build`.
2. **Real sign-in:** web and Android against GoTrue on :55433 and the API on :3211 with both synthetic accounts.
3. **Android M2 workflow:**
   1. Sign in, allow synthetic logging, save today.
   2. Turn on airplane mode, save another day, and check it shows Pending.
   3. Force-stop the app, relaunch, turn airplane mode off. The item should be sent once with the same key (check the API receipt or count).
   4. Web Progress should then show the update.
4. **409 on device:** edit the same day on a second session (for example via `auth-smoke`-style curl), then on Android use *Keep my edit* and *Use the account version*.
5. **Sign-out and isolation on both clients:** sign out with something unsent (confirm dialog), then sign in as the other account.
6. **Expired session:** wait out the access token (or revoke the refresh token), save, then sign in again and check the send.
7. **Hermes runtime checks:**
   - `Intl.DateTimeFormat` with `timeZone` / `formatToParts`. If unsupported, the app falls back to the device date and shows a "Device date in use" banner.
   - `crypto.getRandomValues` is probably absent; idempotency keys then fall back to `Math.random` with a timestamp. That is adequate for a dedupe token, or add `expo-crypto`.
8. **GoTrue checks:**
   - CORS for browser calls from `http://localhost:3210` to `:55433`.
   - Support for `/logout?scope=local` on v2.197.0.
9. TalkBack and 200 % font scale on the sign-in screen, the Log status banners and the reconcile card.

---

## 4. Requested dependency and config changes (Codex-owned)

| Request | Exact usage |
|---|---|
| **`expo-secure-store`** (mobile) | `cd design-lab/mobile && npx expo install expo-secure-store` (SDK 54). Imported only in `mobile/src/data/secureStore.ts`: `getItemAsync`, `setItemAsync`, `deleteItemAsync`, `isAvailableAsync` and `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. No config plugin is needed for Android. **Required: Metro won't bundle without it.** |
| Web env (build time) | `NEXT_PUBLIC_RB_API_BASE=http://127.0.0.1:3211` and `NEXT_PUBLIC_RB_AUTH_BASE=http://127.0.0.1:55433`. Without them the web uses the fixture preview. |
| Android env + forwarding | `EXPO_PUBLIC_RB_API_BASE=http://127.0.0.1:3211`, `EXPO_PUBLIC_RB_AUTH_BASE=http://127.0.0.1:55433`, then `adb reverse tcp:3211 tcp:3211` and `adb reverse tcp:55433 tcp:55433`. |
| Cleartext HTTP on Android | Expo Go and debug builds allow it. A standalone or release build would need `expo-build-properties` → `android.usesCleartextTraffic` for the loopback pilot only. |
| API CORS | Already `WEB_ORIGIN=http://localhost:3210`. Note that the web origin must match exactly (localhost vs 127.0.0.1). |
| Contract types | Imported by relative path (`../../../../packages/api-client/src/schema`, type-only). Optionally link `@rb/api-client` into design-lab and switch the import. No runtime client dependency was added. |
| Optional | `expo-crypto` for cryptographic idempotency keys. A **durable web session**, if wanted, would be an httpOnly cookie exchange in Next route handlers owned by Codex; the web `SessionManager` store is the place to swap it in. |

---

## 5. Contract mismatches and gaps

These are also recorded in `CONTRACT_GAPS.md`.

1. **Progress has no per-day data.** `series` is empty and only counts are returned, so web Progress can't show *which* days were complete, partial or missing. Requested: per-day status for the range, or a ranged `GET /v1/me/logs?from&to`.
2. **Logout scope.** GoTrue `/logout` defaults to global scope, which would end the phone's session when the web signs out. The clients send `scope=local`; please confirm it on the pinned GoTrue.
3. **Consent is a separate step.** Writes return 403 until `synthetic_daily_logging` / `demo-1` is granted. The Log shows a consent card and re-queues blocked items after the grant. There is no real notice text yet.
4. No mismatch with the generated types was found for the paths used. The consent list is `{ data: Consent[], meta }`, as the contract says.

---

## 6. Changed files (all under `design-lab/`)

**New**

- `shared/src/daily/{contract,backend,http,fixture,session,outbox,config,index}.ts`
- `web/components/{DailySession,SignInForm,ProgressView,AccountPage}.tsx`
- `mobile/src/data/{secureStore.ts,DailyProvider.tsx}`
- `mobile/src/components/{DailyCheckIn,SpecimenLog}.tsx`
- `mobile/app/{sign-in,log-specimen}.tsx`
- `evidence/claude-session-r5/**`

**Modified**

- `shared/src/index.ts` (exports `daily`)
- `web/app/layout.tsx`
- `web/app/sign-in/page.tsx`
- `web/app/account/progress/page.tsx`
- `web/app/globals.css`
- `web/components/SiteHeader.tsx`
- `mobile/app/_layout.tsx`
- `mobile/app/(tabs)/log.tsx`
- `mobile/app/settings.tsx` (keeps Codex's earlier edits and the Relay 04 reviewer tools; the static `DEMO_USER` card is replaced by the Account card)
- `README.md`
- `CONTRACT_GAPS.md`

**Not touched:** manifests, lockfiles, `apps/api`, `packages/api-client`, migrations, planning docs, Codex evidence, the homepage motion, and Home layout.

**Behaviour change to note:** `rhythmbiome-d0://log?mood=…` now opens the connected Log without a preselected mood. `?state=…` still opens the specimen states.

---

## 7. Review instructions

**Fixture preview (no services needed)**

1. Open `/sign-in` and sign in as `ada.fixture@example.test` with password `fixture-preview`.
2. In the browser console, `window.__rbFixture.editElsewhere('<ada id>', '<date>', 'good')` seeds check-ins.

**Connected**

1. Set the env vars in section 4 and rebuild.
2. Web: `/sign-in` → `/account/progress`.
3. Android: Log tab → Sign in → allow synthetic logging → choose a mood → Save, then run the offline/restart and 409 steps in section 3.
4. Sign out from Profile and display → Account.

**Scripts:** `evidence/claude-session-r5/scripts/` contains `daily_tests.ts`, which bundles with esbuild for Node, and `check_web5.py` with its single-page harness entry and stubs.

**Stopped at M2.**
