# Relay 16 — Claude result: Admin Hub catalogue copy editor

**Status: SOURCE_READY**

Source is under `design-lab/web/` and `design-lab/shared/src/admin-catalogue/`. Evidence is in `design-lab/evidence/claude-session-r16/`.

Nothing outside the write scope was touched:
- No changes to migrations, API, OpenAPI, generated types, configs, manifests, lockfiles, Android, `STATUS.md` or customer pages.
- No endpoints were invented. The editor uses only `GET`/`PUT /v1/admin/catalogue/{kind}/{id}/copy` and the existing return allowlist, which Codex had already extended for this route.
- No new dependency.

**Most important findings**
1. **[Verified, synthetic mock]** A published edit reached an open customer test page in 26.4 s (the 30 s visibility check, no focus event) and an open Tests list 0.5 s after a focus event. An unpublished edit stayed private: the public detail returned 404, the catalogue revision did not advance and the open list never showed it. This ran against **Claude's synthetic mock** (`scripts/mock_api_r16.py`), not Codex's API (§5).
2. **[Verified]** **What customers see:** the description appears only in **About this test** / **About this product**, as a single paragraph, and only while Section visibility shows that section. Test list cards for families with presentation copy (Gut, for example) keep their own summary. A title edit appears everywhere. The editor's field hints say this so staff aren't surprised.
3. **[Design choice, please review]** On a revision conflict, the field the staff member edited keeps their text. A field they did not touch now shows the latest saved text, so another editor's change to the other field is not overwritten. Nothing saves until staff tick **"I've compared my draft with revision N"** and choose **Save my draft as the new version**. Each field is labelled "your edit" or "not changed by you, latest text kept".
4. **[Likely, host check]** `/admin/catalogue/tests/<id>` (without `/copy`) has no page of its own. I expect Next to fall back to `admin/[...rest]` (the "not found" recovery page), but this needs confirming on the real build. Kits copy links go to the same recovery page.
5. **[Uncertain, contract]** The API limits are applied to the trimmed text, counted in characters (code points). This matches JSON Schema `maxLength`. If the service counts UTF-16 units, a title near 120 characters that contains emoji could get a 422. The editor handles that ("didn't accept this text"), but the counting rule should be confirmed.

## 1. What was built

### Shared (`shared/src/admin-catalogue/`)
| File | Contents |
|---|---|
| `copy.ts` (new) | Generated-schema types (type-only import) and the API limits (title 1–120, description ≤1200, counted in code points). <br>`validateCopy` handles trimming, a required title and an empty description. `copyBody` builds the exact three-property body; text is trimmed and CRLF becomes LF. <br>`parseCopyResponse` is a strict parser: any extra or wrong field is rejected. <br>`createHttpCopy` adds the bearer and `Idempotency-Key` headers. Its error mapping is 401, 403, 404, 409 `REVISION_CONFLICT` / `IDEMPOTENCY_CONFLICT`, 422 and 5xx. A malformed 2xx response counts as uncertain. <br>`newCopyKey` generates the idempotency key. Link helpers `copyEditorHref` / `copyListHref` / `filtersFromQuery` parse and rebuild filters rather than echoing them. |
| `copyEditor.ts` (new) | `CopyEditorController` with these states: loading, signed out, denied, missing, unavailable, and ready. Ready has these phases: idle, saving, saved, failed, uncertain and conflict. It also includes the conflict merge (`mergeOntoLatest`) and the page-memory draft stash. |
| `copyFixture.ts` (new) | A **synthetic** adapter with the same contract: publisher-only, serialized saves, stale-revision and key-reuse conflicts, exact replay and an audit trail. It shares the synthetic inventory rows. Review controls: 503, dropped request, lost acknowledgement after commit, malformed 2xx, latency, and `externalEdit` to simulate another editor saving first. |
| `config.ts` | `selectCopyPort` returns the connected adapter only when the catalogue reads the API. In connected mode it ignores every fixture option, so a fixture setting cannot grant access. |
| `index.ts` | Exports the three new modules. |

### Web
| File | Change |
|---|---|
| `app/admin/catalogue/{tests,products}/[id]/copy/page.tsx` (new) | Async server page. It passes the `id` and the list's `search`/`status` to the client editor. The admin layout keeps the page noindex and nofollow. |
| `components/admin/CopyEditor.tsx` (new) | The editor page (§2). |
| `components/admin/useCopyEditor.ts` (new) | Picks the adapter and keeps one controller per record and account. A draft stays in page memory for the same account. Any session sign-out or account change clears it, even when the editor isn't open. A confirmed save asks this tab's visibility refresher to re-check immediately. |
| `components/admin/InventoryPage.tsx` | Each Tests and Products row gets **Edit copy**, a button-styled link with an accessible name like "Edit copy for Gut microbiome test". The link carries the list's filters. Kits stays read-only, with wording explaining that kit offers are edited with their test. |
| `components/admin/useInventory.ts` | Exports `inventoryPort` so the synthetic copy adapter shares the same rows. Saved titles then show in the list. |
| `app/globals.css` | One appended admin-only section (`.copy-*`, `.inv-actions`, `.inv-edit`). Existing rules and tokens are unchanged. |

## 2. Editor behaviour
- **Access first.** Nothing editable renders before the protected GET succeeds:
  - Signed out: no request is sent; the page shows **Sign in** with `next=` set to the same editor URL and its filters.
  - 403: the shared denied view.
  - 404, or an id the route doesn't accept (for example uppercase): "This test/product isn't in the catalogue", with no API call for an invalid id.
- **Ready state** shows:
  - a status badge, the saved revision, unsaved edits and the record ID;
  - a publication note: a published record goes customer-facing after the storefront refresh (open pages within about 30 s or on focus, server-built lists within 5 min); an unpublished record stays private;
  - **Title** (required, live character count, inline error) and **Description** (optional, plain text, may be empty);
  - **Save changes**, and **Discard edits** (active only when there are unsaved edits).
- **Saving:**
  - each new body gets a fresh key;
  - fields are read-only while saving, and further submits are ignored;
  - an unchanged draft (after trimming) sends nothing;
  - invalid fields show an error summary that takes focus, with `aria-invalid` on the fields;
  - after a save, the outcome region takes focus.
- **Failures:**
  - **Uncertain** (no response, or a malformed 2xx): the draft is kept, and **Retry** sends the exact body and key.
  - **503**: same as uncertain.
  - **Edit after a failure**: the kept request is dropped, so the next save uses a new key.
  - **`REVISION_CONFLICT`**: the latest version is fetched and shown beside the draft. An explicit review is required, then the save goes on the new revision with a new key. **Use revision N instead** replaces the draft.
  - **`IDEMPOTENCY_CONFLICT`**: a fresh read. If the record moved, it becomes a conflict; otherwise staff save again with a new key.
  - **401**: signed out, with the draft kept for the same account.
  - **403**: denied, with the draft dropped.
  - **404 on save**: missing.
- **Exits on every state:**
  - Shown in all states, including direct entry: ← Back to Tests/Products (filters kept), ← Back to Admin Hub, Exit Admin Hub, plus a footer with the same three links.
  - **In-app links with unsaved edits** (or a save in flight) open an inline "Leave without saving?" panel offering **Keep editing** or **Discard and leave**.
  - **Reload, close or typing an address** triggers the browser's `beforeunload` prompt.
  - **Browser Back is never blocked.** A draft left that way is kept in this tab's memory for the same account. On return it is offered back with **Unsaved edits restored** and **Discard these edits**. If the record changed meanwhile, the return opens the conflict review instead.
- **Account changes.** Explicit sign-out, an account change or permission loss clears kept drafts. A session expiry keeps them, so signing in again resumes.
- **Privacy.** Admin pages are noindexed by the admin layout and have no customer navigation entry.

## 3. Verification

| # | Check | Source | Result |
|---|---|---|---|
| 1 | Shared copy suite (`copy_tests.ts`) | Node, synthetic adapter + HTTP stub | **22/22** (cases listed below) |
| 2 | Existing shared suites | Node | storefront 12/12, cart 16/16, catalog 6/6, checkout 15/15, daily 14/14, orders 17/17, publishing 17/17, seo 8/8. inventory 10/11: the old Relay 14 test expects filters to be **dropped** from sign-in returns. Codex's baseline (`navigation.ts`) now deliberately keeps `search`/`status` for catalogue pages, so the test expectation is outdated. This is not a regression. |
| 3 | UI, fixture build (`check_web16.py`) | SPA harness + synthetic adapters | All flows below pass, with 0 page errors |
| 4 | UI, connected adapters (`check_web16c.py`) | SPA harness + **Claude's synthetic mock** | All flows below pass, with 0 page errors |
| 5 | Type check | `tsc` | Shared: 0 errors in Relay 16 code (the only errors are React typings for Codex's `catalog/useRead.ts`, which this sandbox lacks). Web: only the known stub artefacts. |

**Shared copy suite cases (22):**
- validation and plain-text body
- strict parse
- links and allowlist (accepts editor paths with filters; rejects kits, external, protocol-relative and uppercase ids)
- adapter selection (fixture never in connected mode)
- access: signed out, customer, staff, missing and invalid ids
- published save
- unpublished save, and an empty description
- invalid and unchanged drafts send nothing
- lost acknowledgement: same key, one commit
- dropped request, 503 and malformed 2xx
- editing drops the kept request
- duplicate submit
- conflict: untouched field takes the latest text
- conflict on the same field
- Use latest
- two editors: one winner
- `IDEMPOTENCY_CONFLICT`
- expiry keeps the draft
- denial clears it
- sign-out or another account clears it
- kept draft on a moved record leads to review
- 401 and 404 during save
- HTTP wire format and errors

**Fixture-build UI flows (check 3):**
- **Inventory:** Edit copy on Tests and Products, carrying filters. None on Kits. Reached by keyboard (Tab ×4 from search), and Enter opens it.
- **Cold signed-out link:** gate, 0 reads, Sign in, then back to the same editor with `?search=pouch&status=published`.
- **Customer:** denied, with all exits.
- **Missing:** unknown id makes 1 read; invalid id makes 0.
- **Ordinary path:** filtered list → editor → published save (revision 2; the inventory row shows the new title) → Back to Tests restores `?search=gut&status=published` → browser Back returns to the editor → Back again returns to the list.
- **Unpublished product:** private note; saved with an empty description.
- **Retries:** lost acknowledgement → Retry (same key, 1 commit, 1 replay); 503 → Retry (same key).
- **Conflict:** Save is disabled until the review box is ticked; the other editor's title is preserved.
- **Duplicate submit:** a click, a forced click and Enter while saving produce 1 PUT.
- **Validation:** empty and 121-character titles block the save.
- **Dirty guard:** the leave panel, Keep editing, Discard and leave, Back then Forward restores the draft, reload shows the `beforeunload` prompt, Discard edits works.
- **Sign-out:** explicit sign-out clears the draft.
- **Keyboard order:** skip link → logo → Exit → Back to Admin Hub → Back to Tests → Title → Description → Save → footer exits. Focus outlines are visible.
- **Layouts:** editor, conflict and inventory at light/dark × 1440/390 and 390 @200 %: **0 px horizontal overflow**. The only targets under 44 px are the 22 px checkbox and the radios, each inside a 44 px label.

**Connected-mock UI flows (check 4):**
- **Access:** signed out sends 0 requests; customer is denied; staff sees "Connected · 127.0.0.1:4799".
- **Published pickup** by open customer pages: §5 below.
- **Unpublished edit stays private:** public 404, catalogue revision unchanged at 3, absent from the open list.
- **Wire format:** every PUT carried a bearer token, a `copy.*` Idempotency-Key, `application/json` and exactly `base_revision`, `description`, `title`.
- **Lost acknowledgement:** uncertain, then Retry with the same key: 1 commit. Chrome's own automatic resends were also replayed rather than committed.
- **Conflict:** the other editor's description was preserved; the save went on base 3 with a new key.
- **Permission removed mid-edit:** denied, with no fields left on screen.
- **Access and refresh revoked mid-save:** signed out, then sign-in returned to the same editor with the draft restored.

Screenshots (26) are in `evidence/claude-session-r16/shots/`:
- editor states: signed out, denied, missing, published, unpublished, saved, uncertain, conflict, validation, leave prompt, restored
- layout set, and inventory with the Edit copy actions
- customer page after a published edit
- the connected conflict

## 4. Harness caveats
- An SPA router stands in for Next. The editor route emulates the server page's `params`/`searchParams`. Metadata and noindex come from the admin layout and were not rendered here.
- Connected sessions are in memory only (existing behaviour). A full reload of an editor in connected mode signs out: the `beforeunload` prompt warns first, and a draft is not kept across a reload.
- 200 % text is emulated through the root font size.

## 5. NOT RUN — delegated to Codex (connected review)
1. Production build, workspace typecheck and lint, including the new `[id]/copy` routes and the `react-hooks` lint comments.
2. **Against the real API (3214) with a temporary publisher:**
   - 401/403/404/422 on both kinds
   - published and unpublished edits on a Test and a Product
   - lost-response retry (same key, one audit row)
   - simultaneous edits (one winner; the loser sees the conflict review)
   - key reuse returning `IDEMPOTENCY_CONFLICT`
   - permission removed mid-edit
   - non-copy fields unchanged
   - emoji near the 120-character limit (finding 5)
3. **Customer readers on the real stack:**
   - an open web page picks up a published edit through `X-Catalogue-Revision`; check the header is exposed to the browser origin, as the mock does with `Access-Control-Expose-Headers`
   - prerendered `/tests` and `/products` refresh within 5 minutes
   - **Android** picks up the edit on foreground or within 30 s
   - an unpublished edit stays private on both
4. **Next routing:**
   - `/admin/catalogue/tests/<id>` and `/admin/catalogue/kits/<id>/copy` fall to the admin recovery page (finding 4)
   - a cold signed-out deep link survives the real sign-in round trip with its filters
   - browser Back to the filtered list
   - noindex on the editor
5. A screen reader pass on the editor and its conflict panel.

## 6. Files
**New:**
- `shared/src/admin-catalogue/{copy,copyEditor,copyFixture}.ts`
- `web/app/admin/catalogue/tests/[id]/copy/page.tsx`
- `web/app/admin/catalogue/products/[id]/copy/page.tsx`
- `web/components/admin/CopyEditor.tsx`
- `web/components/admin/useCopyEditor.ts`

**Modified:**
- `shared/src/admin-catalogue/{config,index}.ts`
- `web/components/admin/{InventoryPage.tsx,useInventory.ts}`
- `web/app/globals.css` (appended admin section only)

**Evidence** (`evidence/claude-session-r16/`):
- `shots/`
- `checks/` (fixture and connected-mock results)
- `shared/` (suite outputs, tsc)
- `scripts/`:
  - `copy_tests.ts`
  - `check_web16.py`, `check_web16c.py`
  - `mock_api_r16.py` (synthetic)
  - `entry16.tsx`, `build16.sh`
