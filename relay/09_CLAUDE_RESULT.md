# Relay 09 — Claude result

**Status: SOURCE_READY** — stopped at source handoff for the cart and sign-in walkthrough.

Relay 09 is written in source under `design-lab/` for web and Android:

- kit images on the Tests list and detail
- **Add to cart** beside the price on kit and product detail
- a Cart screen that stops at review
- a sign-in round trip that resumes the selection for one confirmation
- **Continue with Google** and **Forgot password?** as labelled reviewer fixtures, gated off in the connected pilot

All new cart calls go through one shared boundary, `shared/src/cart/`, over the existing session and HTTP behaviour.

**Every check below used fixtures. None reached the connected pilot.** This cloud session cannot reach the host's loopback services on ports 3210, 3211, 3222 or 55433. Web ran in Claude's headless-Chrome harness, an esbuild single-page build rather than a Next build, against the fixture backend, cart and catalogue. Android was not rendered: there is no Expo, emulator or React Native type package here.

**Files I did not touch:** schema, migrations, seed, OpenAPI, provider configuration, manifests, lockfiles, the supplied fixture JSON, planning docs and `STATUS.md`.

| Check | Source | State |
|---|---|---|
| Shared cart logic: open/resume, separate lines, quantity, remove, unavailable size, repeated taps, lost response then retry, older replay ignored, two-client conflict and re-apply, service error then discard, account isolation, reused key, HTTP routes and headers, backend selection, return allowlist, intent expiry, provider fixture, `adoptSession` | fixture + mock fetch | **RUN — 16/16** (`cart_tests.json`) |
| Existing shared suites after the HTTP refactor (daily 14, Relay 06 recovery 7, catalogue 6) | fixture + mock fetch | **RUN — 27/27** |
| `tsc --strict` on all of `shared/src` | — | RUN — pass |
| Web walkthrough: kit images, sign-in return, cart, faults, isolation, size restore, Google and recovery states, keyboard, both themes at 390 and 1440, 200 % text | fixtures | **RUN — pass**, 0 page errors, 0 px overflow (`web9_results.json`; 44 screenshots captured, 38 kept) |
| Web regressions: catalogue (`check_web7`), Relay 08 trust sections (`check_web8`), homepage microscope (`r2`), REVEAL-01 | fixtures | **RUN — pass**; see §5 for the expected position shifts |
| Web and Android TSX: esbuild parse and loose type-check against the real shared types | — | RUN — pass. Remaining errors come only from stubbed React, React Native and Next typings. This is not a replacement for workspace `typecheck` |
| Workspace `typecheck`, `lint`, `web:build`, Expo build | — | **NOT RUN — delegated to Codex** |
| Connected cart (port 3222) and pilot email/password sign-in resuming the same cart selection, on web and Android | connected | **NOT RUN — delegated to Codex** |
| The same account's cart shown on web and Android; never the other account's lines; stale update across two real clients | connected | **NOT RUN — delegated to Codex** (fixture equivalents pass) |
| Android at standard and 200 % text, keyboard open, TalkBack names, Android Back, both themes | — | **NOT RUN — delegated to Codex** |
| Real-GPU browser pass and browser zoom | — | **NOT RUN — delegated to Codex** |

---

## 1. What was built

### Shared — `design-lab/shared/src/`

| File | Change |
|---|---|
| `cart/types.ts` (new) | `Cart`, `CartLine` and `CartLineInput` from the generated `@rb/api-client` schema; `CartItemRef`; estimate helpers in paise |
| `cart/backend.ts`, `cart/http.ts` (new) | The `CartBackend` port, plus the connected adapter for `POST /v1/carts`, `GET /v1/carts/{id}`, `PUT /v1/carts/{id}/items/{line_id}` and `DELETE …?base_revision=N`, each with `Idempotency-Key`. Line ids are client-generated v4 UUIDs |
| `cart/fixture.ts` (new) | In-memory mirror of `apps/api/src/cart.ts`. <ul><li>Same rules: one cart per account, quantity 1–10, 30 lines, `REVISION_CONFLICT`, `CART_LINE_CONFLICT`, `ITEM_UNAVAILABLE`.</li><li>Receipts replay the original snapshot; a reused key with different data returns `IDEMPOTENCY_CONFLICT`.</li><li>Reviewer faults: `offline`, `lost-response`, `unavailable`, `conflict` (another client writes first) and `slow`.</li></ul> |
| `cart/controller.ts` (new) | `CartController`, one per account. <ul><li>At most one unsettled change at a time.</li><li>**No response:** the outcome is unknown. Retry resends the exact request with the same key; Discard reloads the cart.</li><li>**Success** is shown only after the server confirms.</li><li>**Revisions:** a lower revision never replaces a higher one on screen.</li><li>**Conflict:** the controller reloads and offers the change again; the user must confirm it.</li><li>**Unavailable item:** a notice is shown and the cart reloads.</li></ul> |
| `cart/intent.ts` (new) | `safeReturnTo` allowlists exact internal web and Android routes and review-only query keys, and rejects absolute URLs, `//`, `\`, `%2f`, fragments and anything over 300 characters. Also holds the one-time pre-sign-in intent (30-minute expiry), stored in `sessionStorage` on web and in memory on Android |
| `cart/config.ts` (new) | `selectCartBackend`: connected only with a connected sign-in and a cart API base. `*_RB_CART_API_BASE` (for the separate pilot on port 3222) takes priority over `*_RB_API_BASE`. With a fixture sign-in it uses the fixture cart. With a connected sign-in but no base it returns `null`, and no cart is offered |
| `auth/provider.ts` (new) | <ul><li>`AuthProviderPort`: the Google and recovery interface Codex implements.</li><li>`authCapabilities`: preview on the fixture backend; off in connected mode until a flag and the adapter both exist.</li><li>`createProviderFixture`: Google success, cancel and failure; neutral recovery; valid, expired and used links; single-use reset; a fault option for retry states.</li><li>`checkNewPassword`: at least 10 characters, not the email, confirmation must match.</li></ul> |
| `daily/http.ts` | Extracted `createApiCaller`, the same transport and error mapping, now shared by daily and cart. `createHttpBackend` uses it; behaviour is unchanged (daily suites 14/14) |
| `daily/session.ts` | `adoptSession()` for non-password sign-in (Google fixture now, Codex's PKCE exchange later). It wipes the previous account's local data when the account changes |
| `daily/fixture.ts` | `userIdFor()` for the fixture cart, and `providerSession()` for the Google fixture only |
| `catalog/fixture.ts`, `catalog/http.ts` | Kit imagery: <ul><li>`withPreviewKitMedia` gives the sample kit its synthetic illustration when the source has no usable media. Real `TestType.media` always wins, and other kits keep the branded fallback.</li><li>New `brokenmedia` scenario: the image URL fails, so the fallback shows.</li><li>The `gallery` scenario adds a second kit with no image.</li></ul> |
| `catalog/source.ts` | Purchase note now says the cart is sandbox-only and that checkout comes later |

### Web — `design-lab/web/`

- **`components/cart/CartProvider.tsx`** (in `app/layout.tsx`): one controller per signed-in account, kept in memory. The intent is cleared on sign-out. `?cartFault=` applies to the fixture only.
- **`components/cart/AddToCart.tsx`**, beside the price on `TestDetail` and `ProductDetail`:
  - **Signed out:** saves the item and option, then goes to `/sign-in?next=<this page>`.
  - **On return:** shows "Add … to your cart?" with **Add to cart** and **Not now**.
  - **States:** Adding… → "✓ Added to your cart. View cart" only after the server confirms. An unconfirmed change shows Try again and Check cart. A conflict shows Add again and Not now.
  - **Unavailable size:** the button is disabled and the reason is shown.
- **`components/cart/CartView.tsx`, `app/cart/page.tsx`:**
  - One line per kit or size, showing option, unit price, quantity stepper (44 px targets, named per line), estimated line total and Remove.
  - Labelled "Estimated subtotal".
  - Pending lines are dimmed and dashed, with "Updating to N…"; the subtotal says it will refresh.
  - Empty state, signed-out state and unavailable-build state.
  - It stops at review with a "Next step" note. There is no fake checkout button.
- **`components/catalog/KitMedia.tsx`:**
  - Square list thumbnail and a 4:3 detail image with alt text and fixed width and height.
  - On error it falls back to the branded panel in the same box.
  - Preview art is labelled "Synthetic illustration · not the final kit".
- **`SiteHeader.tsx`:** cart link with an icon and count. Its accessible name reads like "Cart, 2 items". It also appears in the mobile menu.
- **`SignInForm.tsx`** plus **`components/auth/`** (`PasswordField`, `GoogleSignIn`, `RecoveryFlow`, `useAuthProvider`):
  - **Eye control:** the shared field reuses Codex's control on all three password inputs. It starts masked, keeps the typed value when toggled and re-masks on submit.
  - **Autofill and keyboard:** `username` and `current-password` / `new-password` autocomplete; Enter submits.
  - **Return:** `next` is checked by `safeReturnTo`.
- **`globals.css`:** one appended "Relay 09" block.
- **`public/catalog-preview/kit-gut.png`:** the original illustration (see ASSETS.md).

### Android — `design-lab/mobile/`

- **`src/data/CartProvider.tsx`** (in `_layout.tsx`): the same per-account controller. It reloads on foreground and keeps the intent in memory. Reviewer tools can set a fault; changing it resets the fixture cart.
- **`src/components/cart.tsx`:** `AddToCart`, `CartContent` and `useScreenIntent`. Same states and copy as web, with TalkBack announcements.
- **`src/components/HeaderCart.tsx`:** cart button in `AppHeader`, 48 dp, count in its label. It is a separate file to avoid a require cycle with `ui.tsx`.
- **`app/cart.tsx`:** stack screen "Your cart". It reloads on focus.
- **Kit images (`catalog.tsx`):** a compact 56 dp thumbnail on Tests rows and a full `KitImage` (4:3, labelled) on detail. Both fall back to the branded panel on `onError`.
- **Detail screens:** `catalog/test/[id].tsx` and `catalog/product/[slug].tsx` place Add to cart by the price. The product screen restores the size chosen before sign-in.
- **`app/sign-in.tsx`:**
  - Now a `KeyboardAvoidingView` plus `ScrollView`, so it scrolls with the keyboard open and at large text.
  - Eye control on every password field, with autofill content types.
  - Return key moves to the next field or submits.
  - Saved-selection banner.
  - Google preview in a labelled `Modal`; Back counts as Cancel.
  - Full recovery flow, including a reviewer deep link `?recovery=valid|expired|used`.
  - After sign-in it goes back to the originating detail, or to `next` when there is no back stack.
- **`app/settings.tsx`:** reviewer "Cart fixture fault" selector.

## 2. Behaviour rules (both platforms)

| Rule | Implementation |
|---|---|
| Product adds use the selected SKU | `subject_id` is the SKU id. An unavailable size gives `item = null`: the button is disabled and the reason shown. The fixture and the API also reject it with `ITEM_UNAVAILABLE` |
| Success only when confirmed | The notice is set only after a 2xx response. Before that the UI shows "Adding…" or "Not confirmed yet" |
| Retry without duplicates | The unsettled change keeps its idempotency key, route, body and base revision. Retry resends them exactly |
| Newer revision wins | `accept()` ignores any snapshot older than the one on screen |
| Conflict | Reload, then "Your cart changed somewhere else… Apply / Add again" or "Keep latest". Nothing is re-sent automatically |
| Sign-in round trip | Signing in from a detail page creates an intent (item, option, allowlisted page, expiry) and preserves the selection. The intent is confirmed or dismissed once and is never added from a callback; this holds for Google too |
| Account scope | The controller is keyed by user id and disposed on sign-out or account change. `adoptSession` wipes the previous user. Cart contents are never stored on the device |
| Provider gating | <ul><li>Fixture backend: the Google and Forgot-password controls are shown, labelled as reviewer fixtures.</li><li>Connected pilot: both are hidden until Codex sets `NEXT_PUBLIC_RB_AUTH_GOOGLE=1` / `…_RECOVERY=1` (or the Expo equivalents) **and** wires the adapter (`hasConnectedAdapter`).</li><li>Email/password is unchanged.</li></ul> |

## 3. Web results (`evidence/claude-session-r9/web9_results.json`; all fixtures)

**Kit images**
- The list thumbnail loads (natural width 1200).
- The detail image is 4:3 (ratio 1.333), with `width=1200` and `height=900` and alt text "Synthetic illustration of the sample gut kit…". The visible label is present.
- Add to cart sits 39 px from the price.
- In the `brokenmedia` scenario, the list and detail both show the branded fallback in the same 4:3 box ("Gut microbiome kit — no image yet"). The second kit, which has no media, shows the fallback too.

**Round trip**
- Signed out, the page says "You'll sign in first, then confirm." Tapping Add goes to `/sign-in?next=%2Ftests%2F…`, which shows the saved-selection banner.
- Signing in (Enter key) returns to the kit and shows "Add Gut microbiome kit to your cart?". The header still says "Cart", so nothing has been added yet.
- After **Add to cart**: the button reads "Adding…" and the status "Adding to your cart…", with no success text. Then "✓ Added to your cart. View cart" appears and the header reads "Cart, 1 item".

**Product**
- Small is selected and Large is disabled. Adding gives "Cart, 2 items".
- Tapping twice while the first request is in flight adds only once ("Cart, 3 items" means kit 1 and pouch 2).
- The gallery product chosen as **Medium** before sign-in comes back with Medium selected and the confirm prompt. **Not now** clears the prompt, keeps Medium and adds nothing.

**Cart page**
- Two separate lines: Gut microbiome kit (no option) at 1 × ₹2,499, and Sample storage pouch · Small at 2 × ₹398.
- "Estimated subtotal · 3 items ₹2,897".
- Pressing + marks the line pending ("2", dashed) with "Updating — the total will refresh…". After confirmation it shows ₹4,998 and a subtotal of ₹5,396.
- Remove pouch, then remove kit, leaves "Your cart is empty." with browse links.

**Faults**

| Fault | What happened |
|---|---|
| `lost-response` | "No connection. We couldn't confirm this change. It may already be in your cart." No success was shown and the header stayed "Cart". Try again gave "✓ Added", "Cart, 1 item" and one line at quantity 1, so no duplicate |
| `unavailable` | Same banner. Check cart shows an empty cart with nothing committed |
| `conflict` | "Your cart changed somewhere else. We loaded the latest version." Add again gave one line at quantity 1 |

**Isolation**
- Ada adds the kit, then signs out: the header shows "Cart".
- Ben signs in: "Your cart is empty.", 0 lines.
- Ada signs back in and resumes her line.

**Untrusted `next`**
- `next=https://evil.example/` and `next=//evil.example` both went to `/account/progress` after sign-in.

**Eye control and form**
- Starts masked; the button is named "Show password".
- Toggled: the type becomes `text`, the typed value is kept and the name becomes "Hide password".
- A failed submit re-masks, clears the password, shows an alert and moves focus to it.
- Autocomplete is `username` / `current-password`.

**Google (fixture)**
- The labelled dialog opens.
- Cancel and Escape both give "Google sign-in was cancelled. Try again, or sign in with your email."
- Simulated error gives "Google sign-in didn't complete. Nothing was changed." with Try again.
- Success returns to the kit page signed in, with an empty cart.
- With a saved selection, it returns to the confirm prompt and the cart is still empty; nothing is auto-added.

**Recovery (fixture)**
- The request form opens with the email from the sign-in field filled in. Sending gives the neutral "If an account exists for…" message and "Resend in 30 s".
- An expired link gives "This link has expired" and a used link gives "This link has already been used". Each offers **Send a new link**.
- A valid link opens the new-password form: two masked fields with named eye controls.
- Validation shows "Use at least 10 characters." and "The passwords don't match.", re-masks, and moves focus to the first invalid field (`aria-describedby` = its error).
- Saving gives "Password updated" while still signed out. Back to sign in keeps the email with an empty password.
- `?authFault=recovery` shows the error once, then a retry succeeds.
- The deep link `?recovery=expired` opens the expired view.

**Layout**
- Tests list, kit, sign-in, product and cart in light and dark at 390 and 1440 px: 0 px horizontal overflow everywhere. The header cart target is at least 44 px.
- At 200 % root text (390 and 1440): 0 px overflow on sign-in, kit and cart, with 44 × 44 steppers.

**Keyboard**
- Add to cart is reached in 12 Tabs. Enter adds, and focus moves to the status region.
- Cart controls have accessible names, e.g. "Decrease quantity of Gut microbiome kit" and "Remove Gut microbiome kit".

## 4. Integration points for Codex

1. **Cart API base.** Set `NEXT_PUBLIC_RB_CART_API_BASE=http://127.0.0.1:3222` and `EXPO_PUBLIC_RB_CART_API_BASE` (with `adb reverse tcp:3222 tcp:3222`), and add the preview origin to the cart API's CORS. Without the variable, the daily API base is used.
2. **Kit media.** The pilot seed has no `TestType.media`. Until it does, the client shim shows the synthetic illustration for `a0000000-…-0001` only. Seed real media (an absolute `uri`) and the shim steps aside. Removing it is one line in `catalog/http.ts`.
3. **Google.** Implement `AuthProviderPort.completeGoogle` as a PKCE redirect with allowlisted web and Android callbacks.
   - The callback route should validate the flow once, exchange the code, call `SessionManager.adoptSession` and navigate to `safeReturnTo(next)`.
   - On web, a saved intent survives the redirect in `sessionStorage`. On Android it is held in memory; it needs `SecureKV` if the OS may kill the app during the browser hand-off.
   - When enabled, the button should follow Google's published branding assets. No Google artwork is included here.
4. **Recovery.** Implement:
   - `requestRecovery`: neutral response; rate-limited server-side.
   - `openRecoveryLink`: the callback exchanges the link for a reset-only session.
   - `resetPassword`: update the password, then end the recovery session without signing in.

   Then set `hasConnectedAdapter: true` in `web/components/auth/useAuthProvider.ts` and `mobile/app/sign-in.tsx`, and turn on the flags.
5. **Contract gaps** (not invented here):
   - No unavailable-line state: a cart line whose SKU later becomes unavailable has no flag.
   - There is no price-changed indicator. `unit_price_paise` updates only on a line change.
   - There is no cart-merge story for a future guest cart.
   - The minimum password length (10 in the UI) should match the Auth configuration.

## 5. Regressions

- **Catalogue (`check_web7`, 124 values):** identical apart from one NaN-to-NaN timing field.
- **Relay 08 trust sections (`check_web8`):**
  - Every relationship holds: equal geometry, aligned Read more, dialogs and focus restore, each hide key, motion and large text.
  - Homepage section positions are 39 px lower at 1440 and 75 px lower at 390. This comes from Codex's service-card change after Relay 08 (cards now show **Read more**, two-line clamp). Hidden sections still take over each other's slots exactly.
  - Review cards moved by 1 px because of the new purchase-note copy.
- **Homepage microscope (`r2`):** 0 page errors, 0 overflow at 390, 656 and 1440 px, ambient unchanged, reduced motion requests no engine and keeps the knowledge list, Pause persists (`r2_regression.json`).
- **REVEAL-01:** identical to Relays 03, 07 and 08. Composite turns off at 860 / 800, and services first become visible at scrollY 910 / 860 (`r3_reveal_regression.json`).
- **Gallery, Log and Progress:** the source is untouched, apart from the shared sign-in and session additions above.

## 6. Changed files

- **Shared:** `cart/{types,backend,http,fixture,controller,intent,config,index}.ts` (new); `auth/{provider,index}.ts` (new); `index.ts`, `daily/{http,session,fixture}.ts`, `catalog/{fixture,http,source}.ts`.
- **Web:**
  - New: `components/cart/{CartProvider,AddToCart,CartView}.tsx`, `components/auth/{PasswordField,GoogleSignIn,RecoveryFlow}.tsx`, `components/auth/useAuthProvider.ts`, `components/catalog/KitMedia.tsx`, `app/cart/page.tsx`, `public/catalog-preview/kit-gut.png`.
  - Changed: `components/SignInForm.tsx`, `components/SiteHeader.tsx`, `components/catalog/{TestsList,TestDetail,ProductDetail}.tsx`, `app/layout.tsx`, `app/globals.css`.
- **Android:**
  - New: `src/data/CartProvider.tsx`, `src/components/{cart,HeaderCart}.tsx`, `app/cart.tsx`, `assets/catalog-preview/kit-gut.png`.
  - Changed: `app/sign-in.tsx`, `app/_layout.tsx`, `app/settings.tsx`, `app/catalog/test/[id].tsx`, `app/catalog/product/[slug].tsx`, `src/components/{catalog,ui}.tsx`.
- **Docs:** one provenance row in `ASSETS.md`.
- **Evidence:** `evidence/claude-session-r9/` (results JSON, scripts including `make_kit.py`, screenshots, video).

No new dependencies.

## 7. Walkthrough for the owner and Codex

**Fixture preview** (no services needed):
1. Open `/tests` → the kit → **Add to cart**. Sign in as `ada.fixture@example.test` with the password `fixture-preview`.
2. Confirm the add, then open `/products/sample-storage-pouch` → **Add to cart** → `/cart`.
3. Try `?cartFault=lost-response`, `conflict` or `unavailable`, and `/tests?catalog=brokenmedia`.
4. On `/sign-in`, try **Continue with Google** and **Forgot password?**.

**Connected** (Codex): set the cart base (§4.1), then sign in with a pilot email/password account from a kit detail page on web and Android, and run acceptance steps 1–4 from the task. Record connected results separately from these fixture results.
