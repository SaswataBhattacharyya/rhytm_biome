# Relay 14 — Claude result: Admin Hub catalogue inventory

**Status: SOURCE_READY**

All source is written under `design-lab/` (staff web and shared only). Evidence is in `design-lab/evidence/claude-session-r14/`.

Nothing outside that scope was touched:
- Android and customer storefront source are unchanged.
- No changes to dependencies, manifests, lockfiles, API, database, OpenAPI, the generated client or `STATUS.md`.
- No routes were invented.

The local services were not reachable from Claude's session. Results are therefore recorded in two separate groups:
- **Synthetic adapter run (fixture build, port 4797):** the labelled in-memory adapter `createInventoryFixture`, which follows the same GET contract.
- **Connected-adapter run against Claude's synthetic mock (port 4798 → 4799):** the real HTTP adapter pointed at `r14/mock_api.py`. The mock is evidence tooling only, not Codex's API.

Connected verification against Codex's local API is **NOT RUN — delegated to Codex** (§5).

## 1. What changed

### Shared (`shared/src/admin-catalogue/`, new)
| File | Purpose |
|---|---|
| `inventory.ts` | Types imported (type-only) from the generated schema, the same pattern as cart, catalog and orders: `AdminCatalogueInventoryItem`, `AdminCatalogueInventoryResponse`, and the `listAdminCatalogueInventory` path/query types. Also:<ul><li>strict response parser that matches `additionalProperties: false`</li><li>filter normalisation (search trimmed and capped at 100; status `published`/`unpublished`/none)</li><li>query builder</li><li>per-kind staff copy; Kits are labelled **linked kit offers** with no counts or SKU fields</li><li>`Published`/`Unpublished` labels</li><li>`createHttpInventory`: bearer `GET /v1/admin/catalogue/{kind}?search&status&limit=25&cursor`</li></ul>A 200 whose body fails validation counts as `unavailable`. |
| `controller.ts` | `InventoryListController`, a platform-neutral state machine (rules below). |
| `fixture.ts` | SYNTHETIC adapter with the same contract as the API (details below). |
| `config.ts` | `selectInventoryPort`: connected when the catalogue reads the API (same rule as Relay 13), otherwise the fixture. |

**Controller rules (`controller.ts`)**
- Access comes only from the protected GET:
  - 401, after the session's one refresh → signed out (or session ended)
  - 403 → denied
- No rows render before a 200.
- A filter change restarts paging. Every read carries a generation number, and a response for older filters is discarded and counted.
- **Load more** follows `next_cursor` for the current filters only and removes duplicate rows by id.
- First-page failure → error with Retry.
- Later-page failure → the loaded rows are kept, and Retry repeats the same cursor.

**Synthetic adapter (`fixture.ts`)**
- Publisher-only, decided by the service-side list.
- Rows ordered by id, case-insensitive title search, status filter, limit.
- The opaque cursor is bound to its kind and filters, so reusing it under other filters → 422.
- One-shot reviewer faults: `fail`, `network`, `malformed`, plus a latency control.
- Rows are invented and labelled. The storefront's preview tests are absent.

**Return allowlist (`shared/src/cart/intent.ts`):** adds the exact paths `/admin/catalogue/(tests|kits|products)`. Filters are not carried through sign-in.

### Website
- **Routes (new):**
  - `app/admin/catalogue/tests/page.tsx`
  - `app/admin/catalogue/kits/page.tsx`
  - `app/admin/catalogue/products/page.tsx`

  Their parent `app/admin/layout.tsx` keeps noindex/nofollow. Other `/admin/catalogue*` paths fall through to the existing admin recovery page.
- **Components (new):**
  - `admin/useInventory.ts`:
    - one controller per page mount, reloaded on session change
    - initial filters read from `?search=&status=`
    - filter changes rewrite the URL with `history.replaceState`, so a direct link, reload or browser Back restores them
  - `admin/InventoryPage.tsx`:
    - the Relay 13 `AdminShell` with **Back to Admin Hub** (top) and **Exit Admin Hub** (bar), plus both again in a footer nav
    - the Relay 13 `AdminGate` for checking / signed out / session ended / denied / unavailable
    - granted view:
      - "Read-only for now" note, plus a synthetic-rows note in fixture mode
      - search form (`role="search"`, Enter submits, 400 ms typing debounce)
      - status radio group: All / Published / Unpublished
      - Clear filters
      - polite live summary ("Showing 25 products · more available for these filters.")
      - loading skeleton, filter-aware empty messages, error with Retry
    - read-only table:
      - Title (Kits: "Kit offer") · Status badge · Linked test (Kits only) · Record ID
      - stacked compact rows on phones, with inline labels
    - **Load more** moves focus to the first new row
    - no write controls of any kind
- **Changed:**
  - `admin/AdminHub.tsx`: a new **Catalogue** section with Tests, Kits and Products cards above Content. The old "Catalogue" later-slice entry became "Catalogue record editing — Not available yet".
  - `admin/AdminShell.tsx` / `AdminGate.tsx`: widened the `AdminPath` type for the three paths.
  - `globals.css`: appended an inventory block in both themes.
- No link was added to any customer navigation.

## 2. Checks run (actual results)

| Check | Command | Result |
|---|---|---|
| Inventory unit tests | esbuild bundle of `inventory_tests.ts` → node | **11/11 pass** |
| Existing shared suites | same method | publishing 17/17, storefront 12/12, cart 16/16, catalog 6/6, checkout 15/15, daily 14/14, daily_r6 7/7, orders 17/17 |
| Strict shared typecheck | `tsc -p tsc_shared.json` | rc=0, no output |
| Loose web typecheck | `tsc -p webcheck` (new admin files and Codex's `BackLink` added) | No errors beyond the known stub artefacts |
| Synthetic adapter browser check | `python3 check_web14.py http://127.0.0.1:4797` | rc=0, every error bucket empty |
| Connected adapter vs synthetic mock | `python3 check_web14c.py http://127.0.0.1:4798 http://127.0.0.1:4799` | rc=0; only the expected 403/401/400 status logs from the permission and session checks |

The unit tests cover strict parsing, query building, the adapter contract (publisher-only, ordering, search/status, cursor bound to filters), kits linking real tests, preview exclusion, no extra fields, paging, the stale-read discard (including a late Load more), retry on the first and later pages, signed-out / denied / expired states, duplicate removal, the HTTP wire format and error mapping, and the allowlist.

### Synthetic adapter run (`web14_fixture_results.json`)
- **Signed out, fresh session** (direct links to all three pages, with `?status=unpublished`):
  - the "Sign in" gate, 0 rows, 0 inventory reads
  - links: Back to Admin Hub → `/admin`, Exit/Leave → `/`
  - Sign in → `/sign-in?next=%2Fadmin%2Fcatalogue%2F<kind>` → staff sign-in returns to the same page with its rows (tests 4, kits 3, products 25)
  - The filter in the original link is not carried through sign-in.
- **Customer (Ada)**
  - All three pages are denied with 0 rows and no filter form, including with `?role=publisher`.
  - Back to Admin Hub → `/admin` (denied); Exit → `/`.
  - No `a[href^="/admin"]` in the customer header or menu.
- **Staff**
  - The hub shows Tests / Kits / Products → their routes, then Section visibility.
  - Each page opens from its card and Back returns to `/admin`.
  - **Tests:** 4 rows.
  - **Kits:** 3 linked kit offers with a Linked test column; every link points to a listed test.
  - **Products:** 25 rows with more available.
  - None of the 5 storefront preview tests appear. No create/edit/publish/hide/archive/delete/save controls or checkboxes exist on any page.
- **Filters (Tests)**
  - "skin" + Enter → 1 row, with `?search=skin` in the URL.
  - Adding Published → empty: "No tests match “skin” with status Published." Clear filters → 4 rows.
  - Unpublished → 3 rows.
  - Typing "draft" with no Enter → debounced to 1 row.
  - Back to Admin Hub, then browser Back → the page returns with `?search=draft&status=unpublished`, the radio checked and the same row.
- **Filter change during a read (Products):** the first read was held for 1.5 s (Unpublished); Published was clicked 150 ms later. The final view shows only published rows (10), the URL is `?status=published`, and `discarded`=1.
- **Paging**
  - 25 rows → Enter on Load more → 28 unique rows, no more button, focus on row 26.
  - A network failure on Load more keeps 25 rows and shows "…The rows above are still current." with **Retry loading more** → 28.
  - A 503 on the first page after a filter change shows "Couldn’t load products." with Retry → 10 published rows.
- **Keyboard (Kits):** search → Tab → Search → Tab → status radio "All" → ArrowRight → Published, which reloads to 1 kit offer.
- **Unknown routes:** `/admin/catalogue`, `/admin/catalogue/orders` and `/admin/catalogue/tests/<id>` show the admin recovery page with Back to Admin Hub and Leave.
- **Section visibility regression:** the editor loads; a save hides the test description on the customer test page; restoring it shows the description again.
- **Layout:** Kits, Products, the empty Tests page and the hub at light/dark × 1440 / 390 / 390 @200 % text all have 0 px horizontal overflow and no interactive target under 44 px.

### Connected-adapter run against Claude's synthetic mock (`web14_connected_mock_results.json`)
- **Customer:** 403 on all three pages → denied with 0 rows.
- **Staff:** the environment chip shows "Connected · 127.0.0.1:4799", with no synthetic note.
  - Kits: 2 linked offers with their linked test ids.
  - Tests: 2.
  - Products: real cursor paging 25 → 50 → 60 rows, unique and ordered by id, ending with no more button.
  - Search "Mock product 1" → 10 rows; adding Published → 2.
- **Requests:** all 19 inventory requests carried `Authorization: Bearer …`. The query string was exactly `search`, `status`, `limit=25` and `cursor` as set.
- **Filter change while the server held a read 2 s:** the final rows are published only and the URL is `?status=published`.
- **Failures:**
  - 503 → message, then Retry → 25 rows.
  - Dropped connection on Load more → rows kept, then Retry → 50.
  - Malformed 200 → "temporarily unavailable", then Retry → 25.
- **Finding:** Chrome silently resends a GET whose connection was dropped. The mock also drops resends that arrive within 0.8 s, so the UI's failure path could be exercised (`inventoryDropped`=3).
- **Permission removed mid-session** → denied with 0 rows. **Access and refresh revoked** → signed out with 0 rows.

### Regressions on the Relay 14 builds (same harness)
| Suite | Result vs Relay 13 evidence |
|---|---|
| `check_web13` (Section visibility, fixture) | The original script clicks the first hub card, which is now **Tests**, so it timed out. `check_web13_r14.py` targets the visibility card by href (one-line change) and passes. Differences: hub card list (expected) and revision timestamps |
| `check_web13c` (visibility, connected mock) | Passes. Differences are timestamps and mock counters |
| `check_web10` (checkout) | No differences beyond clock times |
| `check_web11` (orders) | One difference: the cross-account order not-found text no longer includes "Your orders". **Caused by Codex's post-Relay-13 `OrderDetailView` edit** (baseline), not this relay |
| `check_web12` (storefront) | Tests list scroll positions are 44 px larger. **Caused by Codex's new "Back to home" `BackLink` on `/tests`** (baseline), not this relay |

Screenshots (25 PNG) are in `evidence/claude-session-r14/shots/`: hub, Tests, Kits, Products, empty, first-page failure, later-page failure, signed-out, denied and session-ended, in light/dark at 1440/390 and 390 @200 %.

## 3. Harness caveats
- An SPA router stands in for Next, and the routes are emulated.
- 200 % text is emulated through the root font size.
- The connected run used Claude's synthetic mock. The real service's cursor format, search semantics, ordering and permission checks are verified only by Codex's run.

## 4. Contract notes and gaps (no routes invented)
1. **No total count.** The response has no total, so pages say "Showing N … more available" rather than "N of M".
2. **Kit rows carry only `linked_test_id`.** The linked test's title is not in the row, so the Kits page shows the id. Resolving titles would mean extra Tests reads; a `linked_test_title` field, or a decision to look titles up client-side, is a contract choice.
3. **Search scope is undefined.** The contract does not say which fields `search` matches; the synthetic adapter and the mock use title only. If the API also matches ids, staff can paste an id.
4. **Filters are not carried through sign-in.** The return allowlist accepts exact paths only, so `?search`/`?status` are dropped on the sign-in round trip (they persist across Back and reload).
5. **Write slice still pending.** Create/edit/publish/hide/archive, record detail routes and the related-effects preview await the record write contract.

## 5. NOT RUN — delegated to Codex
- Workspace typecheck and lint, and the Next production build.
- **Connected inventory against the local API:**
  - publisher grant
  - 401/403 on all three pages
  - real rows, including the unpublished test
  - kit offers linked to tests
  - server-side search and status, including empty results
  - cursor paging and the stale-filter behaviour
  - 503 retry
  - five preview tests absent
- Next routing of the three pages and of unknown `/admin/catalogue*` paths. Noindex on the new pages.
- Section visibility regression on the real stack.
- A screen reader pass on the inventory pages.
