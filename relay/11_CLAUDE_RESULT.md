# Relay 11 — Claude result

**Status: SOURCE_READY**. I stopped at source handoff for sandbox order confirmation and history.

Relay 11 adds an explicit sandbox order step, a confirmation page, **Your orders** and an order detail page. They are written in source under `design-lab/` for web and Android. The Relay 10 delivery and quote steps are unchanged.

**Every check below used fixtures. None reached the local API.** This cloud session cannot reach the host's loopback services. Web ran in Claude's headless-Chrome harness, which is an esbuild single-page build rather than a Next build, against the fixture daily, cart, checkout and orders services. Android was not rendered.

**Start state:** before writing, I took in the 11 files Codex changed in `design-lab/` after Relay 10 (navigation and Back handling, `SignInForm`, `not-found`) and built on them.

**Codex edits during this relay:** two more files changed on the host while I was working.
- `mobile/src/navigation/back.ts` gained the tab entries. The modification-time guard refused my first write, so I merged my two order entries onto Codex's version.
- `web/components/SignInForm.tsx` changed its cancel and return handling. I did not edit it, and it still uses the same return allowlist.

The web harness ran against the earlier `SignInForm`.

**Files I did not touch:** API, schema, migrations, OpenAPI, generated client, provider configuration, manifests, lockfiles, planning docs and `STATUS.md`.

## 1. What the customer gets

| Step | Web | Android |
|---|---|---|
| After a current quote | A **Confirm your sandbox order** box with the reviewed total beside **Place sandbox order**. It says the order is a test record, no payment is collected, no kit ships and payment stays pending. | The same, in the checkout screen |
| While sending | The button reads **Placing order…** and further taps do nothing. **Refresh price** is disabled. | The same; TalkBack announces "Placing your sandbox order" |
| Order returned | Replaces checkout with `/orders/{id}?placed=1`, titled **Sandbox order placed**. Focus moves to the confirmation, and the cart is reloaded from the API (now empty). | Opens `orders/[id]` with `placed=1` and announces the confirmation |
| No answer (lost response, offline, 5xx, session ended) | A **Sandbox order not confirmed** prompt with **Check order status**, which resends the same request. **Place sandbox order** stays blocked until the attempt is settled. | The same prompt |
| Stale cart, expired quote, quote not found or revision conflict | "…so no order was created." The page returns to the existing quote or cart review, and a fresh explicit confirmation is required. | The same |
| History | **Your orders**, newest first, 10 per page with **Show more orders**. Focus moves to the first new row. Covers loading, empty, error with **Try again**, sign-in and an "all orders" end note. | The same; TalkBack focus moves to the first new row |
| Detail | Order reference, placed date and time, **Payment pending**, "Sandbox only · nothing ships", frozen line items and total | The same |
| Where history is reached | Account section tabs on every account page (**Your progress · Daily log · Your orders**), the header menu when signed in, the confirmation page and the recovery prompt | Settings → Account → **Your orders**, the confirmation screen and the recovery prompt |

## 2. Checks

| Check | Source | State |
|---|---|---|
| Shared order logic (`orders_tests.json`) — see the list below | fixture + mock fetch | **RUN — 17/17** |
| Relay 10 checkout logic after adding `invalidateQuote` and `resetQuote` | fixture | **RUN — 15/15** |
| Existing shared suites (cart 16, daily 14, Relay 06 recovery 7, catalogue 6) | fixture + mock fetch | **RUN — 43/43** |
| `tsc --strict` on all of `shared/src` | — | RUN — pass |
| Web walkthrough (`web11_results.json`) — see the list below | fixtures | **RUN — pass**, 0 page or console errors, 0 px horizontal overflow, no target under 44 px (28 screenshots) |
| Relay 10 checkout regression (`check_web10` on the Relay 11 build) | fixtures | **RUN — pass with expected changes** (see below) |
| Relay 09 cart, Relay 08 trust and Relay 07 catalogue regressions | fixtures | **RUN — identical** to the Relay 10 evidence once clock-time values are normalised |
| Web and Android TSX: esbuild parse and loose type-check against the real shared types | — | RUN — pass. The only remaining errors are stub artefacts that were already present before this relay (`globals.css` import, `TrustCards` `MouseEvent`, `expo-secure-store` options). This is not a replacement for workspace `typecheck` |
| Workspace `typecheck`, `lint`, `web:build`, Expo build | — | **NOT RUN — delegated to Codex** |
| Connected order creation, double tap, lost response, stale cart, expired quote, retry after expiry, history and detail against the PostgreSQL-backed API on web and Android | connected | **NOT RUN — delegated to Codex** (fixture equivalents pass) |
| Reload or app restart, then recovery of the **same** order from a persistent server | connected | **NOT RUN — delegated to Codex** (see the harness limit below) |
| Two synthetic accounts on one device: B never sees A's attempt, orders or order link | connected | **NOT RUN — delegated to Codex** (fixture equivalent passes) |
| Android at standard and 200 % text, both themes, TalkBack names and announcements, Back from confirmation, order detail and Your orders | — | **NOT RUN — delegated to Codex** |
| Homepage microscope and REVEAL-01 | — | NOT RE-RUN: no homepage or motion changes |

The shared order tests cover:
- success, with frozen lines and total, the cart reloaded empty, the quote reset and the attempt cleared
- a double tap (one order, no replay)
- blockers: expiry, a pending edit, a cart changed elsewhere
- a lost response, then **Check order status** with the same key, giving the same order
- a reload restoring the attempt for the same account
- a retry after quote expiry returning the accepted order
- server `QUOTE_EXPIRED`, then refresh and a fresh confirmation
- an unaccepted request after expiry ending as "no order was created"
- stale cart: the cart reloads and a new price is required
- `QUOTE_REVISION_CONFLICT`, `QUOTE_NOT_FOUND` and `IDEMPOTENCY_CONFLICT`
- a different key for the same quote returning the same order
- account switching: a pending response is dropped on account change, B sees nothing of A, and A recovers the same order later
- history cursor pagination: 23 orders in pages of 10, 10 and 3, no duplicates, newest first
- history and detail offline, then retry
- a reopened order on a fresh controller
- the attempt store: per-account keys, clear only by matching key, drop records older than 7 days or malformed, and the sessionStorage adapter
- the HTTP routes, headers and body
- backend selection
- the return allowlist

The web walkthrough covers:
- signed-out history, sign-in return to `/orders`, and the empty state
- account tabs with `aria-current`
- a bad `next` path falling back
- placement by keyboard, confirmation focus, history row and detail
- the cart empty afterwards
- a double tap giving one order
- a lost response, the prompt, recovery and one order
- a reload with an unconfirmed attempt: Ben sees nothing, and Ada sees the prompt
- the `stale` and `quote-expired` faults, then a new price and placement
- a client-side 20 s expiry hiding the order button until refresh
- Ben opening Ada's order link: "We couldn't find this order in your account."
- sign-out while sending, then Ben, then Ada: one order, recovered to its confirmation
- history pagination with focus, and history offline then retry
- light and dark themes at 390 and 1440 px, and 390 px at 200 % text, for checkout, confirmation and history

**Expected Relay 10 changes.** In the Relay 10 checkout regression, the "Review complete" stop is replaced by the order confirmation box, and the sandbox note's wording changed. The target list gains **Place sandbox order** (48 px). Overflow and console errors are unchanged.

**Harness limit (reload).** The fixture services live in page memory, so a browser reload also resets the fixture "server". After a reload, the web check confirms the parts that do not depend on server state:
- the attempt survives in sessionStorage;
- it is shown only to the account that started it;
- **Check order status** resolves to a definite answer and shows **No order was created**.

Recovering the **same** order after a reload is verified in the shared tests, which keep one server across the reload. It still needs the connected check.

## 3. How it works (shared, `shared/src/orders/`)

**Modules:**
- `types.ts` — `Order`, `SandboxOrderLine` and `OrderInput` from `@rb/api-client`; payment labels, dates and summaries.
- `backend.ts` — the port.
- `http.ts`:
  - `POST /v1/orders` with `Idempotency-Key`
  - `GET /v1/orders?limit=&cursor=`
  - `GET /v1/orders/{id}`
- `fixture.ts` — follows `OrderController`'s validation order. Its reviewer faults are listed in §6.
- `config.ts` — orders follow the cart and checkout backends.

**`attempts.ts`** keeps one unconfirmed attempt per account:
- **Contents:** the exact payload, the key, the total, the item summary and the quote expiry. No credentials, address or health data.
- **When saved:** before the request leaves.
- **When removed:** only on a returned order or a definite rejection.
- **Scope:** read back only for the same account id.
- **Where:** web uses sessionStorage (this tab; survives a reload). Android uses the secure store from `DailyProvider`, which is now exposed as `kv`, or memory when that store is unavailable.

**`placement.ts`** places the order:
- It allows placing only when all of these hold:
  - the store has been read
  - nothing is sending
  - there is no unconfirmed attempt
  - the quote is current and unexpired
  - the quote's `cart_revision` equals the confirmed cart revision
  - no cart change is pending
  - the session is the initiating account
- A tap sets `sending` synchronously, so a double tap sends nothing extra.
- A response is applied only if the controller is live, the session is still the initiating account and the response answers the request in flight.
- Confirmation only happens on a returned order. It clears the attempt, resets the quote and reloads the cart.
- No answer leaves the attempt for **Check order status**. That also covers retry after expiry, which the server honours for an accepted order.
- `QUOTE_EXPIRED` marks the quote expired. `QUOTE_REVISION_CONFLICT` and `QUOTE_NOT_FOUND` clear it. `REVISION_CONFLICT` reloads the cart and clears the quote. Each of these means no order was created and needs a fresh explicit confirmation.

**`history.ts`** handles Your orders and order detail:
- Responses are checked against the account and the load generation.
- 404 means "not in your account".
- A confirmed order is shown at once and added to the top of the list.
- Nothing is persisted.

**Lifetime and navigation:**
- Placement and history are created and disposed with the cart and checkout controllers in both providers, so they never outlive the account.
- `/orders` and `/orders/{uuid}` are added to the web and Android sign-in return allowlists.
- Android: `orders/index` and `orders/[id]` stack screens are registered, with cold-start Back destinations (Settings, Your orders) in Codex's `navigation/back.ts`.

**Other edits:**
- `AccountPage` now renders the account tabs, which also appear on Your progress and Daily log.
- The site footer no longer says "no ordering, accounts". It now says sandbox orders take no payment and ship nothing.

## 4. Contract notes for Codex (gaps, not invented endpoints)

1. **The `Order` has no frozen price breakdown.** It has no subtotal, delivery, discount or tax, so the detail page shows the frozen line amounts and the total, with "The total includes sandbox delivery." Please add frozen `subtotal_paise`, `shipping_paise`, `discount_paise` and `tax_paise` if the order page should itemise them.
2. **`order_number` is `SB-` plus the full UUID** (39 characters), which is hard to read or say. The UI shows it in full in a monospace font. Screen-reader labels use "reference ending …" in lists and spell it out in the detail. A short human reference would help.
3. **`OrderInput.payment_method` allows `cod`, but the API returns 422.** The UI only ever sends `online`. Should the generated enum be narrowed?
4. **The `Order` has no delivery address.** The detail page shows "Sandbox only · nothing ships" and no address. This waits for saved addresses.
5. **There is no lookup by quote or idempotency key.** Recovery relies on resending the original `POST`, which the README guarantees returns the original order. If the device loses its stored attempt, the order still shows in history.
6. **Page size:** the UI requests `limit=10` (the API's default is 25, maximum 100).
7. **Privacy choice to confirm:** the unconfirmed attempt is kept per account through sign-out, so the same account can recover it after signing back in. It holds a quote id, key, total and item titles. If you'd rather clear it on sign-out, recovery after sign-out would then rely on history alone.
8. **Web reload:** web session tokens are memory-only, so a reload signs the customer out. The attempt is shown again after signing back in to the same account in the same tab.

## 5. Evidence

The evidence is in `design-lab/evidence/claude-session-r11/`:
- `orders_tests.json`, `web11_results.json`
- `checkout_tests.json`, `cart_tests.json`, `shared_suites.json`
- `checkout_regression_web10.json`, `cart_regression_web9.json`, `trust_regression_web8.json`, `catalog_regression_web7.json`
- `shots/` (28 PNGs)
- `scripts/`: the harness entry, stubs, build, checks, tests and loose tsconfigs

Full-page screenshots draw the sticky header and skip link mid-page; that is a capture artefact.

## 6. Reviewer instructions (fixture)

- **Web:** add `?orderFault=<fault>` and/or `?checkoutFault=<fault>` to the **first** page load (for example `/sign-in?orderFault=lost-response`). Sign in as a fixture account, add a kit, then go Cart → Continue to delivery → sample address → Get price → **Place sandbox order**.
- **Order faults:**
  - `lost-response`: the order commits, then its response is lost
  - `unavailable`: 503 before the order commits
  - `stale`: the cart changes elsewhere just before the order
  - `quote-expired`: the server treats the quote as expired
  - `slow`: 2 s latency
  - `history-offline`: the next history or order read fails
  - `history-many`: 23 labelled synthetic past orders, for pagination
- **Android:** Settings → Reviewer mode → **Order fixture fault**. Your orders is under Settings → Account.

## 7. Next

Codex steps:
1. Run the workspace checks.
2. Run connected order creation, recovery, isolation and history on web and Android.
3. Run Android at 200 % text and with TalkBack.
4. Answer the contract notes in §4.

Then comes the owner review of sandbox order confirmation and history. Payment simulation, saved addresses and fulfilment remain later slices.
