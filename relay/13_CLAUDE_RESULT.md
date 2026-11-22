# Relay 13 — Claude result: Admin Hub visibility and published updates

**Status: SOURCE_READY**

Source is written under `design-lab/`. Evidence is in `design-lab/evidence/claude-session-r13/`. No changes were made to manifests, lockfiles, dependencies, API, migrations, OpenAPI, the generated client, database grants or `STATUS.md`. No parallel endpoints were created; the code uses only the three contract routes.

The connected API was not reachable from Claude's session. All browser checks ran in Claude's esbuild SPA harness, not a Next build, in two modes:
- **Fixture build (port 4795):** a labelled SYNTHETIC publishing fixture held in page memory.
- **Connected build (port 4796):** the real HTTP adapters pointed at `r13/mock_api.py`, a SYNTHETIC mock of the three contract routes plus GoTrue-shaped sign-in. It is evidence tooling only and is not Codex's API.

Every connected check against Codex's service, and all Android runtime checks, are **NOT RUN — delegated to Codex** (§5).

## 1. What changed

### Shared (`shared/src/publishing/`, new)
| File | Purpose |
|---|---|
| `visibility.ts` | Contract types, a strict response parser (exactly two boolean keys, integer revision ≥ 1, parseable `published_at`, no extra properties), the editor rows with the web/Android effect copy, search, and retry-safe key generation (`vis.<time>.<random>`, matching the contract pattern). |
| `ports.ts` | Public and admin ports. `createHttpVisibility` follows existing conventions: the public GET sends no `Authorization` and uses `no-store`; admin calls send bearer, `Idempotency-Key` and the exact JSON body. A 2xx body that fails validation counts as an uncertain outcome. |
| `refresher.ts` | `VisibilityRefresher`, shared by web and Android (rules in the next table). |
| `editor.ts` | `VisibilityEditorController`, a platform-neutral state machine (rules in the next table). |
| `fixture.ts` | SYNTHETIC service stand-in with the same rules as the contract (publisher list on the service side, immutable audited revisions, `REVISION_CONFLICT`, `IDEMPOTENCY_CONFLICT`, 422). It also provides one-shot reviewer faults: `fail`, `lost`, `conflict`, and read faults. |
| `config.ts` | `selectVisibilityBackends`: connected when the catalogue source is `api` and an API base is configured, otherwise the fixture. |

**Refresher rules (`refresher.ts`)**
- At most one read in flight; extra triggers join it.
- A result applies only if its revision is newer; older and equal revisions are ignored and counted.
- Offline, aborted, malformed and failed reads keep the last valid revision and mark the state stale.
- The 30 s recheck runs only while the client is active.
- An optional cache is scoped per API with a hashed key and validated on load.
- Propagation is recorded as time applied minus `published_at`.

**Editor rules (`editor.ts`)**
- **Access** comes only from the protected GET:
  - 401, after the session's single refresh → signed out
  - 403 → denied, with no controls rendered
- **Save:** one atomic PUT of both settings, on the current base with a new key.
- **Lost response:** the phase becomes `uncertain`, and Retry resends the exact same body and key.
- **5xx:** the phase becomes `failed`, the edits are kept, and Retry resends the same request.
- **Changing a checkbox** drops the pending request, so the next save uses a new key.
- **`REVISION_CONFLICT`:**
  - The latest values are loaded and only the rows this editor changed are carried onto them, so another editor's change to a different row is never overwritten.
  - "Apply my edits" saves on the new base with a new key.
- **`IDEMPOTENCY_CONFLICT`** and **422** drop the pending request and explain why.
- **Session end:** if the session ends before a save, the draft is kept in a page-memory stash. Only the same account resumes it after the sign-in round trip. It is never stored.

### Other shared changes
- `daily/fixture.ts` adds `FIXTURE_STAFF_ACCOUNT` (`staff.fixture@example.test`, same placeholder password). It can sign in, but publishing rights come only from the service's publisher list. It is kept out of `FIXTURE_ACCOUNTS`, so customer sign-in hints never mention staff.
- `cart/intent.ts`: the web return allowlist adds the exact paths `/admin` and `/admin/content/layouts/visibility`. Returning to them grants nothing; the protected GET still decides access.

### Website
- **Routes (new):**
  - `app/admin/layout.tsx`: `robots` noindex/nofollow/nocache
  - `app/admin/page.tsx` (Admin Hub)
  - `app/admin/content/layouts/visibility/page.tsx`
  - `app/admin/[...rest]/page.tsx`: unknown admin route, with Back to Admin Hub and Leave Admin Hub
- **Components (new, `components/admin/`):**
  - `AdminShell`: logo · Admin Hub · environment chip · account · **Exit Admin Hub**, plus **Back to Admin Hub** below the hub. It does not use the customer header or menu, and no customer page links here.
  - `AdminGate`: checking / signed out / session ended / denied / unavailable states. None renders a control; each has exits, and denied also offers Sign out to use another account.
  - `AdminHub`: Section visibility, with its published revision, as the first live module. Later modules are listed as "Not available yet" with no links.
  - `VisibilityEditor`:
    - search box
    - table with a **Hide section** checkbox per row, published state, a "Will be hidden/shown" marker, and Web/Android/keeps effect copy
    - published revision and time, pending-edit count ("not visible to customers")
    - **Save changes** and **Reset form**
    - status region for publishing / success / failed with Retry / uncertain with Retry
    - conflict panel comparing latest values with yours, marked "Your edit" / "Not edited by you", with Apply my edits / Use the latest values
    - leave guard with Keep editing / Discard and leave
    - focus moves to each outcome
    - phone layout stacks the rows
  - `useVisibilityEditor`: builds the controller from the existing in-memory `SessionManager` and reloads on session changes.
- **Customer side:**
  - `components/publishing/VisibilityProvider.tsx` (new) is mounted in `app/layout.tsx` inside `DailySessionProvider`, so there is one refresher per page lifecycle. Triggers: page load, window focus, tab visible, `online`, and 30 s while visible. It stops when hidden and writes nothing to browser storage.
  - `CatalogContext.tsx`: `hidden` = the published hidden keys plus the `?hide=` override, which now applies **only with the fixture catalogue**. Connected clients always use the published values. The two optional description bodies wait for the first published answer, so a hidden one never flashes.
  - The existing `visibleSections` renderers are unchanged. The heading and its space go; title, price, specimen, eligibility, kit choice, navigation and add-to-cart stay.
- `globals.css` gains an appended Admin Hub block in both themes, with no scene or ambient motion.

### Android
- `src/data/CatalogProvider.tsx`:
  - The same `VisibilityRefresher` runs once per app lifecycle. Triggers: app launch, `AppState` active, and 30 s while active; it stops in the background.
  - A connected app caches the last valid public revision in the existing AsyncStorage, under a key scoped to `EXPO_PUBLIC_RB_API_BASE` and validated on load. The fixture mode has no cache.
  - `hidden` = published keys plus the Reviewer tools toggles, now exposed as `reviewerHidden`.
- `app/settings.tsx`: Reviewer tools show the published revision, its source, stale/error state, last propagation and a "Check published settings now" button. The override switches are relabelled "also hide on this device (session only)".
- No new Android routes; staff editing is web-only.

## 2. Checks run (actual results)

| Check | Command | Result |
|---|---|---|
| Publishing unit tests | esbuild bundle of `publishing_tests.ts` → node | **17/17 pass** |
| Existing shared suites | same method | storefront 12/12, cart 16/16, catalog 6/6, checkout 15/15, daily 14/14, daily_r6 7/7, orders 17/17 |
| Strict shared typecheck | `tsc -p tsc_shared.json` | rc=0, no output |
| Loose web/Android typecheck | `tsc -p webcheck` / `mobilecheck` (admin, publishing and layout files added to `webcheck`) | No errors beyond the known stub artefacts. One new artefact: the stub's non-generic `MouseEvent` (TS2315 in `AdminShell`, same class as TrustCards) |
| Fixture-mode browser check | `python3 check_web13.py http://127.0.0.1:4795` | rc=0, all error buckets empty |
| Connected-mode browser check | `python3 check_web13c.py http://127.0.0.1:4796 http://127.0.0.1:4797` | rc=0; only expected HTTP status logs from injected faults |

The unit tests cover strict parsing, single-flight reads, ignoring older results, keeping the last valid revision, background stop, the scoped cache, the protected-GET access states, an atomic save, toggling back as a new audited revision, lost-acknowledgement replay, 5xx retry, the conflict merge without overwriting, `IDEMPOTENCY_CONFLICT`, permission loss, the draft stash, the HTTP wire format and error mapping, and the return allowlist.

### Fixture mode (`web13_fixture_results.json`)
- **Signed out**
  - Direct links to `/admin`, the visibility page and `/admin/catalog/tests` render 0 checkboxes and no Save.
  - Every page has Exit Admin Hub → `/`; the editor and the unknown route also have Back to Admin Hub → `/admin`.
  - Sign in → `/sign-in?next=%2Fadmin%2Fcontent%2Flayouts%2Fvisibility` → staff sign-in returns to the editor, ready with 2 checkboxes.
- **Customer (Ada)**
  - Hub and editor are denied with 0 controls.
  - `?role=publisher&admin=1` and `localStorage rb.role=publisher` are still denied.
  - Go to your account → `/account`; Sign out → signed-out state.
  - No `a[href^="/admin"]` on Home, Tests, Account or test detail, including the open Menu.
- **Staff editor**
  - Search: "product" → 1 row, "android" → 2, "Test detail" → 1, "zzz" → empty message, and Clear search → 2.
  - Keyboard: search → Tab → `hide-test-description` → Space → "1 unsaved change · not visible to customers" → Tab Tab → Save changes → Enter. Result: revision 2, focus on the status region.
- **Customer view in the same tab**
  - Test detail lost "About this test" and its heading; price, specimen and add-to-cart stayed.
  - Product description stayed (independent).
  - One save of hide product + restore test gave revision 3: the test About is back and the product About is gone.
  - Reset form cleared the pending edit.
  - The audit shows revisions 1 (seed), 2 and 3 with actor, before and after.
- **Failures**
  - **Lost:** the UI shows `uncertain` while the server had committed revision 4. Retry sent the same key and body (logged), the service replayed it (`publishReplayed`=1), and the result is revision 4 with no duplicate.
  - **5xx:** `failed` with the edits kept and the server still at revision 4. Retry gave revision 5.
  - **Conflict:** the panel compares "Test: Shown → Hidden (Your edit)" with "Product: Shown → Shown (Not edited by you)"; Save is disabled and focus is on the panel heading. Apply → revision 7 on base 6 with a new key, and the other editor's product change is preserved.
- **Leave guard**
  - Back to Admin Hub with an edit opens the dialog, with focus on its text.
  - Keep editing stays with the edit intact.
  - Exit → Discard and leave → `/` with nothing published.
  - Browser Back returns to the editor with no pending edits.
  - Footer Back to Admin Hub → hub; Exit → `/`; `/admin/nope/deeper` → not-found page with both exits.
- **Public read failures:** offline, malformed and unavailable each kept revision 7 (stale with an error kind, description unchanged). Recovered on `online`. Recheck on while visible, off when hidden, on again when visible.
- **Fixture `?hide=`** still works (fixture only).
- **Layout:** editor (with an edit), conflict state and hub at light/dark × 1440 / 390 / 390 @200 % text all have 0 px horizontal overflow and no interactive target under 44 px.

### Connected mode against the synthetic mock (`web13_connected_results.json`)
The staff browser and the customer browser were separate browser contexts.
- **Propagation:**
  - **30 s recheck:** applied **28.1 s** after `published_at`; the description disappeared 27.0 s after save confirmation. No focus or reload was used.
  - **Window focus:** applied **1.2 s** after `published_at`, roughly the time between save confirmation and the focus event in the script.
  - **Published while the customer was offline, then back online:** applied **2.1 s** after `published_at`; visible 0.26 s after reconnect.
- **Independence:** the product description stayed while the test description was hidden.
- **`?hide=` is ignored in connected mode;** published values win.
- **Public failures:** malformed (200 with a bad body), 503, browser offline, and a server-dropped connection all kept the last valid revision with `stale` and an error kind.
- **Lost acknowledgement:** the mock committed and dropped the socket.
  - **Finding:** Chrome automatically resent the PUT with the same `Idempotency-Key`, and the server replayed it. The mock had to drop those resends too to reach the UI's `uncertain` state.
  - Retry then gave a single commit (`committed_delta`=1) with 3 replays in total.
- **5xx:** failed → Retry → new revision.
- **External publish between load and save:** conflict; the merge kept the other editor's product change; Apply → new revision.
- **Session end:** access tokens expired and refresh tokens revoked, then Save → signed out, 0 controls, nothing published. Sign in → back to the editor with the edit restored from the stash → Save → published.
- **Permissions:** publisher grant removed during the session → Save → 403 → denied with 0 controls. Customer account: `/admin` and the editor are both denied.
- **Background:** the hidden tab stopped the recheck; 0 reads in 32 s.

### Regressions on the Relay 13 build (same harness)
| Suite | Differences vs R12 evidence | Assessment |
|---|---|---|
| `check_web12.py` (storefront, navbar, magnifier/reduced motion, catalogue exits, account) | 4 | Order IDs and timestamps only |
| `check_web10.py` (checkout) | 17 | Clock times in quote expiry text only |
| `check_web11.py` (orders) | 32 | Random order references and timestamps only |

Screenshots (30 PNG) are in `evidence/claude-session-r13/shots/`. They cover signed-out, denied, hub, the editor (pending, success, uncertain, conflict, leave guard), customer test/product with descriptions hidden, and the connected conflict and denied states. They are in light/dark at 1440/390 and 390 @200 %.

## 3. Harness caveats
- An SPA router stands in for Next. Its `router.replace` pushes history, so browser Back after sign-in returns to the sign-in form. In Next, `replace` skips it, as verified by Codex in Relay 09/10.
- 200 % text is emulated with the root font size, the same method as earlier relays.
- The connected run uses Claude's synthetic mock, not Codex's service. Behaviour of the real service, including the database revision table, RLS and the audit actor, is unverified here.

## 4. Contract gaps and notes (no routes invented)
1. **No audit/history read.** The contract has no editor endpoint for revision history or rollback, so the editor cannot show history. Rollback can be done by saving earlier values, which creates a new audited revision. A history read is a future contract item.
2. **No draft or approval workflow.** Plan 36 describes editors without publish rights saving drafts for approval. The contract supports publish only, so a non-publisher gets "denied".
3. **Section registry is client-side.** Only `test.description` and `product.description` are publishable. `test.sample_report`, the footer and the trust keys stay checked-in or review-only until a registry endpoint exists.
4. **Push signal is not in scope.** Pilot propagation depends on the 30 s recheck, focus or return.
5. **Clock skew.** Propagation uses client time minus server `published_at`, so it includes any clock skew.
6. **Production gate.** `?hide=` is now fixture-only on web. Codex should still confirm that production builds never select the fixture visibility backend. It is selected only when the catalogue source is not `api`.

## 5. NOT RUN — delegated to Codex
- Workspace typecheck and lint, Next production build, and Expo build.
- **Connected website against Codex's service:**
  - local publisher grant
  - protected GET 401/403/200
  - atomic PUT, idempotent retry, stale revision, toggle-back revision
  - confirm the audit actor
  - Next routing of `/admin/[...rest]`
  - `robots` metadata on admin pages
- **Android runtime against the connected API:**
  - published revision applied on launch, on return to foreground and on the 30 s recheck
  - recheck stopped in the background
  - AsyncStorage cache scoped to the API (offline cold start shows the last valid revision)
  - Reviewer tools readout
  - test/product detail with hidden descriptions
  - independent hide and restore across web and Android from one save
  - observed propagation time on both platforms
- TalkBack, and a screen reader on the admin web pages.
- Android 200 % font scale on the changed detail screens.
