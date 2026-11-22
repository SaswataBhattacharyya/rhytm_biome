# Relay 10 — Claude result

**Status: SOURCE_READY**. I stopped at source handoff for the checkout review.

Relay 10 adds a compact sandbox checkout review in source under `design-lab/`, for web (`/checkout`) and Android (`checkout` stack screen). The flow is:

1. From a settled cart, **Continue to delivery**.
2. Select the labelled **Sample delivery address** (PIN 560001), or check another PIN.
3. Review the confirmed items, with **Edit cart** and **Back to cart**.
4. Request a price. The page shows:
   - the server's item amounts, subtotal, delivery, taxes (only when non-zero) and total
   - any price change, called out before the breakdown
   - the expiry, with a countdown and refresh
5. Stop at **Review complete**, with sandbox wording.

Order creation and payment are not started.

All checkout calls go through one shared boundary, `shared/src/checkout/`. It uses the generated `Quote`/`Serviceability`/`QuoteInput` types and the existing account-aware `createApiCaller` transport.

**Every check below used fixtures. None reached the connected pilot.** This cloud session cannot reach the host's loopback services. Web ran in Claude's headless-Chrome harness. That harness is an esbuild single-page build, not a Next build, running against the fixture daily, cart and checkout backends. Android was not rendered: there is no Expo, emulator or React Native type package here.

**Files I did not touch:** API, schema, migrations, seed, OpenAPI, generated client, provider configuration, manifests, lockfiles, planning docs and `STATUS.md`.

## 1. Checks

| Check | Source | State |
|---|---|---|
| Shared checkout logic (`checkout_tests.json`) — see the list below | fixture + mock fetch | **RUN — 15/15** |
| Existing shared suites (cart 16, daily 14, Relay 06 recovery 7, catalogue 6) | fixture + mock fetch | **RUN — 43/43** |
| `tsc --strict` on all of `shared/src` | — | RUN — pass |
| Web walkthrough (`web10_results.json`) — see the list below | fixtures | **RUN — pass**, 0 page or console errors, 0 px horizontal overflow, all checkout targets ≥ 44 px (18 screenshots) |
| Web regressions on the Relay 10 build: Relay 09 cart/sign-in/kit images/provider previews (`check_web9`), Relay 08 trust (`check_web8`), catalogue (`check_web7`) | fixtures | **RUN — pass**. Results match the Relay 09 evidence once clock-time values are normalised |
| Homepage microscope (`r2`) and REVEAL-01 regressions | — | NOT RE-RUN: there were no homepage or motion changes, and `globals.css` only gained appended checkout rules |
| Web and Android TSX: esbuild parse and loose type-check against the real shared types | — | RUN — pass. The remaining errors come only from stubbed React, React Native, Next and expo-secure-store typings, and they are present at baseline. This is not a replacement for workspace `typecheck` |
| Workspace `typecheck`, `lint`, `web:build`, Expo build | — | **NOT RUN — delegated to Codex** |
| Connected serviceability and quote against the local API: accepted PIN, unsupported PIN, 422 malformed PIN, `REVISION_CONFLICT`, `ITEM_UNAVAILABLE`, same-key replay after a dropped response | connected | **NOT RUN — delegated to Codex** (fixture equivalents pass) |
| Connected expired quote and price change: needs the real 15-minute TTL, or a provider or seed change to the price | connected | **NOT RUN — delegated to Codex** |
| Android at standard and 200 % text, number-pad PIN entry, TalkBack announcements, Android Back from checkout to cart, both themes | — | **NOT RUN — delegated to Codex** |

The shared checkout tests cover:
- the sample quote
- unsupported and invalid PIN
- a delivery-check connection failure, then retry
- expiry, then refresh with a new key
- price change
- a stale cart: reload, drop the request, request again
- a lost response, retried with the same key, which replays without a second quote
- an expired replay that is not drawn as ready
- a PIN change, a cart edit, and sign-out while a quote is pending
- an unavailable line and an empty cart
- a blocker while the cart is unsettled
- HTTP routes, bodies and Idempotency-Key
- backend selection

The web walkthrough covers:
- the signed-out state, with a sign-in return to `/checkout`
- the empty cart
- Back to cart
- keyboard Tab to the address card, then Space
- the quote, with focus moved to the price region and a live announcement
- unsupported, invalid and letter-filtered PIN
- the faults `check-offline`, `price-change`, `stale`, `lost-response`, `item-unavailable` (Edit cart → `/cart`) and `unavailable`
- an expired quote after a 20 s TTL, then Refresh
- a cart edit during a pending quote: the old response is dropped, the price is cleared and a notice is shown
- a PIN change during a pending quote
- sign-out during a pending quote, then a different account seeing its own empty cart and no quote
- light and dark themes at 390 and 1440 px, and 390 px at 200 % root text

## 2. What changed

**Shared (`shared/src/checkout/`, new):**
- `types.ts`: schema aliases, `SAMPLE_DELIVERY_ADDRESS`, PIN validation and expiry helpers.
- `backend.ts`: the interface.
- `http.ts`: `POST /v1/serviceability/check` and `POST /v1/carts/{id}/quote` with Idempotency-Key.
- `fixture.ts`: matches the README: 560001 → serviceable, 3-day ETA, no COD; other valid PINs → unsupported with the README reason; ₹99 delivery, 15-minute expiry, same-key replay, `IDEMPOTENCY_CONFLICT`. Its reviewer faults are listed in §4.
- `controller.ts`: holds the response-matching rules (below).
- `config.ts`: checkout follows the cart backend. A connected cart uses the same API base; a fixture cart uses the fixture.

`controller.ts` shows a response only if it matches all of the following:
- the selection version
- the signed-in user
- the cart id and confirmed revision, and the quote's `cart_revision`
- the currency
- the expiry, since a ready quote turns to expired on tick

Its other rules:
- **Cart change:** a cart op start or a new revision clears the quote and any pending response, and shows a notice.
- **PIN change:** clears the delivery result and the quote.
- **Ambiguous failure:** keeps the same request and key for **Retry**.
- **Stale revision:** reloads the cart and drops the request; the customer requests a new price.
- **Unavailable line:** reloads the cart and offers Edit cart.
- **Disposal:** the controller is disposed with the cart controller on account change or sign-out.

**Changes to existing files:**
- `shared/src/cart/intent.ts`: `/checkout` is added to the web and Android return allowlists.
- `shared/src/index.ts`: re-exports the new checkout module.

**Web:**
- `web/app/checkout/page.tsx`, `web/components/cart/CheckoutView.tsx`, new.
- `CartProvider.tsx`: creates and disposes the checkout controller with the cart. `?checkoutFault=` is read at mount.
- `CartView.tsx`: **Continue to delivery** replaces the Relay 09 "next step" note. It is hidden while a change is pending or in conflict.
- `globals.css`: appended checkout block.

**Android:**
- `mobile/app/checkout.tsx`, `mobile/src/components/checkout.tsx`, new.
- `_layout.tsx`: registers the "Delivery and price" stack screen.
- `CartProvider.tsx`: creates and disposes the checkout controller.
- `cart.tsx`: **Continue to delivery** button.
- `settings.tsx`: checkout fault chips under Reviewer tools, fixture only.

## 3. Contract notes for Codex (gaps, not invented endpoints)

1. **No address read or create endpoint is used.** The UI selects the README's sample address id `d0000000-…0001` as a client constant. It shows only its label and PIN, and it invents no street lines. A real address book needs an address endpoint and schema.
2. **Serviceability is not bound to an address id.** It takes `postal_code` and `cart_id`, so the PIN check and the quote's `delivery_address_id` are linked only client-side. Should the server reject a quote whose address PIN was never checked?
3. **Line labels come from the cart.** `Allocation` has no title or quantity, so the breakdown joins `line_id` back to the cart lines. This works only while `quote.cart_revision` matches the cart revision, which the controller enforces.
4. **Price change is detected client-side** by comparing `allocation.base_paise` with the cart line estimate. The fixture `price-change` fault is a shim. The connected API currently prices from the cart line, so a connected price change cannot be produced without a seed or provider change.
5. **Taxes are zero** in the sandbox. The taxes row appears only when `tax_paise > 0`, and the page states "No taxes apply to this sandbox price."
6. **Same-key replay returns an expired quote unchanged.** The UI shows it as expired with **Refresh price**, which uses a new key. Please confirm that this is the intended contract.

## 4. Reviewer instructions (fixture)

- **Web:** add `?checkoutFault=<fault>` to the **first** page load (for example `/sign-in?checkoutFault=price-change`), sign in as a fixture account and add a kit. Then go Cart → **Continue to delivery**.
- **Faults:** `offline`, `check-offline`, `lost-response`, `unavailable`, `expired` (20 s TTL), `price-change`, `item-unavailable`, `stale`, `slow`.
- **Android:** Settings → Reviewer mode → **Checkout fixture fault**.
- Use only the sample delivery address, even in reviewer testing.

## 5. Evidence

The evidence is in `design-lab/evidence/claude-session-r10/`:
- `checkout_tests.json`, `web10_results.json`
- `cart_tests.json`, `shared_suites.json`
- `cart_regression_web9.json`, `trust_regression_web8.json`, `catalog_regression_web7.json`
- `shots/` (18 PNGs)
- `scripts/`: the harness entry, stubs, build, checks, tests and loose tsconfig

No video was recorded this relay.

Full-page screenshots show the sticky site header and skip link mid-page. That is how the harness captures a sticky header, not a layout defect; the viewport screenshots in earlier relays do not show it.

## 6. Next

Codex steps:
1. Run the workspace checks.
2. Run the connected serviceability and quote against the local API on web and Android.
3. Run the Android rendering checks listed in §1.
4. Answer the contract notes in §3.

After that, the owner checkout review can proceed. Order creation and payment remain the following slice.
