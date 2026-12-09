# Relay 31 · Claude result: four-tab app, web Account and connected pilot

**Checkout:** `/tmp/rhythm-biome-claude-review`, branch `design/premium-b-scroll`, HEAD `348a0d6` (Relay 28), recorded with `git status --short --branch` before editing. The Relay 29 and 30 changes were in the working tree and are preserved. Relay 29, 30 and 31 are all uncommitted on this branch, and nothing is staged, for Codex to review and deliver. The brief was read from the planning workspace (`relay/31_CLAUDE_TASK.md`) because the checkout lacks it.

**Evidence:** everything is in `design-lab/evidence/claude-session-r31/`.

- `baseline-*`: the Relay 30 app, captured on the emulator before any edit.
- `android-*`: the Relay 31 app.
- `web-*`: the website.

## Three kinds of check

| Kind | What it means here |
| --- | --- |
| **Reviewer fixtures** | Client-side synthetic data that needs no server: fixture sign-in, sim2, sim3 and the competing-updates scenario. The Android and web walkthroughs in the next two sections ran in this mode. |
| **Connected local** | Two forms:<br>• **API tests:** the real Nest API against a disposable migrated Postgres container (`postgres:17-alpine`), sessions signed with a local key as `foundation.test.ts` does, Razorpay mocked at `fetch`.<br>• **UI run** (after the owner approved GoTrue): real local Supabase Auth (`supabase/gotrue:v2.197.0`, already on the host), the API on 3221, the website in connected mode on 3213 and the app on the emulator. See **Connected local run** below. |
| **Provider sandbox** | **None ran.** There are no Razorpay test keys on this host. In the connected UI run the two payments were recorded by local admin SQL (`sandbox_payments.paid_at`), clearly not a provider confirmation. |

## 1. Native app (`design-lab/mobile`)

| Area | Change |
| --- | --- |
| Tabs | Exactly four tabs: **Our Solutions · Marketplace · Log · Account** (`app/(tabs)/_layout.tsx`, new `solutions`, `bag` and `account` line icons in `art.tsx`). Our Solutions launches first. |
| Moved screens | Reports moved to `app/reports/index.tsx` and Progress to `app/progress.tsx`; both now open inside Account with a native header. |
| Old links | `app/explore.tsx` redirects old links: personas/wellness → `/discover/…`; kits/tests/catalogue/products/combos → `/marketplace?filter=…`; learn → Microbe glossary; the root → Our Solutions. `/discover/marketplace` → Marketplace. `?tab=marketplace` → Marketplace. `/account` is now the Account tab. |
| Header | Compact: Menu at top left, the existing wordmark, and Cart on storefront screens (`ui.tsx` `AppHeader`, `HeaderMenu.tsx`). Log and Account hide Cart. |
| Our Solutions | Order on screen (`app/(tabs)/index.tsx`, `src/components/solutions.tsx`):<br>• Up to two verified updates and the **Log how you feel today** shortcut, signed-in only.<br>• The solution icon row: the website's icon masks, tinted with each journey's accent.<br>• The 3:2 carousel of the seven Variant B scenes, with a preview of the next slide.<br>• Register a kit, then the Personas and Wellness lists, then Coming soon. |
| Carousel | The caption sits on the image as a chip. Previous/next and Pause controls are 48 dp. Autoplay stops during a gesture, in the background, with a screen reader, with Pause motion or reduced motion, and when the carousel is scrolled off screen. |
| Log shortcut | Reads the real day state: **Logged today**, *Saved on this phone · waiting to sync*, or the conflict text. |
| Updates | `src/data/CareProvider.tsx` merges three sources: connected `/v1/me/bootstrap`, sim2, and sim3/competing.<br>• A failed refresh keeps the last copy and marks it cached.<br>• Sign-out or an account switch clears it.<br>• Each update opens one destination:<br>&nbsp;&nbsp;– `/care/[id]` (kit and sample status for one participant, with registration and return)<br>&nbsp;&nbsp;– `/reports/[id]?participant=`<br>&nbsp;&nbsp;– `/orders/[id]`<br>&nbsp;&nbsp;– `/checkout` |
| Marketplace | One All/Kits/Products/Combos filter row that scrolls sideways. Square, contain-fit packshots with even padding; name and price always in the same place (`MarketplaceGrid`). Two columns normally; one when the screen is under 360 dp or text is 1.25× or larger. The filter lives in the route, so Back restores it, and the tab keeps its scroll. Cart, pricing, availability and detail pages are unchanged. |
| Account | Guests get Sign in, which returns to `/account`. Signed in:<br>• **Your updates**: every update, plus the cart.<br>• **Your care**: Orders & deliveries, Kits & samples, Reports, Progress & retests (with a retest placeholder).<br>• **Your account**: Profile, Settings, Help & information.<br>New `/profile` shows identity, the check-in timezone, consent, saved-address guidance and Sign out. |
| Drawer and support | `AppChrome.tsx`. The drawer holds Profile and Settings (Sign in for guests) and **Help & information**: Chat with us, How it works, Science, Microbe glossary, About Rhythm Biome, FAQs & Support.<br>The support sheet plays the website's logo motif: dots turn +120° and arcs −120° once on open, and the same turn reverses on close. Both are still under reduced motion.<br>**Chat on WhatsApp** appears only when `EXPO_PUBLIC_RB_WHATSAPP_NUMBER` is set (shared rule `supportWhatsAppUrl`). Otherwise only FAQs & Support shows.<br>Back, Close and the backdrop all close it, and focus returns to the control that opened it. |
| Help & information | `app/help/[topic].tsx` covers index, how-it-works, science, microbes, about and support.<br>How it works shows the five video-guide slots (placeholders, captions to follow). `?guide=register\|return` scrolls to "Register and use your kit".<br>FAQ, Science and About copy now lives in shared `storefront/help.ts`. |
| Guide links | A quiet **How it works** link on solution (and therefore combo), kit and product details (`guide.tsx`). Video-guide links appear during registration and sample return in `/care/[id]` and in the sim2 panel. |
| Reviewer tools | Settings → Reviewer tools gains **Start sim3 · Report ready** and **Start Competing updates**. Exit simulation clears all scenarios. |
| Sign-in return | The native allowlist adds `/`, `/marketplace` (with `?filter=`), `/profile`, `/settings`, `/care/<uuid>` and `/reports/<uuid>`. Log and Settings sign-in links now pass `next`. Cold-link Back fallbacks are updated in `navigation/back.ts`. |

## 2. Website (`design-lab/web`)

| Area | Change |
| --- | --- |
| Account | `/account` still opens Account. **Overview** leads with the next verified action (the first of the shared `careUpdates`), then Other updates, the cart, and a Profile link (`components/account/AccountDashboard.tsx`). |
| Account menu | A desktop sidebar and a compact **Account menu** on phones (`AccountNav.tsx`, existing dashboard CSS). It is also applied to Kits & samples, Reports, Daily log and Progress. **Sign out** is at the end. |
| New pages | `/account/profile` — display name via `PATCH /v1/me` when connected.<br>`/account/settings` — the existing theme and motion controls, plus notification choices via `/v1/me/settings` when connected.<br>`/account/addresses` — reuses checkout's `SavedAddresses` and the same address data.<br>`/account/privacy`<br>`/account/help` — WhatsApp when configured, FAQs & Support, How it works and the guide anchors.<br>All five keep the signed-out return path (allowlist updated). |
| Kits & Reports | Kits & samples lists each test with a `#test-<id>` anchor and guide links. Reports lists released reports, and `?report=<id>` opens one for its participant (sim3 fixture or connected `/v1/me/reports/{id}`). |
| Guides | The five walkthrough placeholders are kept and now come from shared `WALKTHROUGHS`, with `#video-guides`, `#guide-register` and `#guide-return` anchors. Kit and product pages gain a quiet How it works link; journeys already had one. |
| Support launcher | Same WhatsApp rule as the app, with FAQs & Support as the fallback. |
| `start-dev.sh` | `--sim sim3` and `--sim competing` join `--sim sim2`. |

The public navigation, Variant B, gradients, Coming soon routes and storefront behaviour are unchanged.

## 3. Connected pilot (`apps/api`, `supabase/migrations`)

**Migration `20261208000100_care_pilot.sql`** adds:

- account settings, shipments, test bookings (one per physical kit; Couples = self + partner), test events and reports;
- operations staff grants (`care_operators`, with `can_release` for clinical reviewers);
- row policies: customers read only their own rows and only released reports; operators read and write all rows;
- report first-view, recorded through a narrow security-definer function.

**Customer routes** (`src/care.ts`) reuse the starter-contract paths: `GET /v1/me/tests`, `GET /v1/me/tests/{id}`, `POST …/kit-activation` (printed code, stored hashed), `POST …/pickups` (sample sent), `GET …/timeline`, `GET /v1/me/reports`, `GET /v1/me/reports/{id}`, `GET /v1/orders/{id}/shipments`, and `GET/PUT /v1/me/settings`.

- `GET /v1/me/bootstrap` now fills `active_tests` and `active_orders`. That projection feeds the shared update rules, so the website Account Overview and the app's Our Solutions both derive from it.
- Order reads report the shipment state in `fulfillment_state`.

**Operations routes** (pilot only, not in the starter contract): `POST /v1/operations/orders/{id}/dispatch` (paid orders only; returns the printed kit codes once), `…/delivered`, `POST /v1/operations/tests/{id}/lab` (lab received → processing → delayed with a new estimate), `…/report` (prepared report, in review), and `POST /v1/operations/reports/{id}/release` (needs a second, release-enabled operator; supersedes earlier versions).

All writes take an `Idempotency-Key`. Repeating a completed step returns the current record.

**Test `test/care.test.ts`** — connected local; Postgres is real, Razorpay is mocked. It covers:

- Gut microbiome kit order and a standalone Sample storage pouch order: cart → quote → order.
- An order attempt with no session is rejected, then the retry with the same key creates exactly one order. Parallel replays return identical responses.
- Test payment goes `created` → `paid` for the exact amount. Another account sees 404.
- Dispatch is refused before payment and refused for a customer token. Repeat dispatch is idempotent; a second dispatch is rejected.
- The product order ships with no test booking.
- Delivery.
- Registration:
  - another account's attempt is 404;
  - a wrong code returns `KIT_CODE_MISMATCH`;
  - "sample sent" before registration returns `KIT_NOT_REGISTERED`;
  - a correct code registers the kit (case-insensitive and repeat-safe).
- Sample sent, then lab received, delayed (with an estimate) and processing; an invalid jump returns `STATE_CONFLICT`.
- A prepared report is hidden from its owner. Self-release is 403. A second reviewer releases it, and a parallel retry is identical.
- Bootstrap shows report-ready and not-yet-viewed. Another account gets 404 on the report. The owner opens it as "You", after which bootstrap no longer lists the test.
- The timeline has all 8 states in order.
- Settings: defaults, save, idempotent replay, a stale revision returns `REVISION_CONFLICT`, and the other account is unaffected.

## Connected local run (real local Auth, API, website and app)

**Setup** (scripts in `scratchpad/pilot/`, none in the patch):

- Network `rb-r31`, containers `rb-r31-pg` (Postgres, 127.0.0.1:55442) and `rb-r31-auth` (GoTrue, 127.0.0.1:55443).
- Order: the foundation migration and README roles (`rb_test`, `rb_auth`, `auth` schema), then GoTrue (it creates the real `auth` tables), then every later migration including `20261208000100_care_pilot.sql`, then `seed-catalogue.mjs`.
- `generate-auth-fixture.mjs` wrote the Auth env and two synthetic accounts (`review-a`, `review-b` @example.test, mode 0600; no passwords in this file). The README's sign-in smoke (ports changed to 55443/3221) passed: ES256 JWKS, two sessions, isolation, refresh and logout.
- API `api.sh`: `RB_SYNTHETIC_PILOT=1`, issuer 55443, `WEB_ORIGIN=http://127.0.0.1:3213`, port **3221** (3211 is the production website).
- Two synthetic staff accounts (`review-packer`, `review-reviewer`) were signed up in local Auth and granted in `care_operators` (only the reviewer can release). `ops.mjs` drives the operations routes with their real tokens.
- Website `web-connected.sh`: dev server on **3213** from the second isolated copy with `NEXT_PUBLIC_RB_API_BASE=http://127.0.0.1:3221`, `NEXT_PUBLIC_RB_AUTH_BASE=http://127.0.0.1:55443`, `NEXT_PUBLIC_RB_CATALOG_SOURCE=api`.
- App `metro-connected.sh`: Metro 8103 with the matching `EXPO_PUBLIC_RB_*` values, plus `adb reverse` for 3221 and 55443.

| Step | Surface | Result | Evidence |
| --- | --- | --- | --- |
| Sign in with resume | Website | Real password sign-in for `review-a` (badge "Connected · synthetic pilot") returns to `/account`. "No updates right now" before any order. | |
| Profile, Settings, Saved addresses | Website | Display name saved (`profiles.revision` 2). Check-in reminders on (`account_settings.revision` 2). A fictional address added through Account → Saved addresses, then offered at checkout. All confirmed in the database. | |
| Kit order | Website | Marketplace → Gut microbiome kit (How it works link present) → Add to cart → Continue to delivery → saved address → server price ₹2,598 → Place sandbox order → **SB-2E04DF7C…** | |
| Standalone product | Website | Sample storage pouch · Small, the same path → **SB-EC50B3F8…** (₹298) | |
| Payment pending | Website | Overview leads with **Complete your payment** for both orders (from the connected bootstrap) | |
| Dispatch | Operations | Refused with `PAYMENT_REQUIRED` while unpaid. Payment then recorded by **local admin SQL**. Kit order dispatch made one test booking with a printed code; product order dispatch made a product shipment only. Kit order marked delivered. | |
| Updates | Website | **Register your kit** (Gut microbiome kit · for you) first, then **Your order is on its way** (the product order) | `web-05` |
| Sign in and updates | App | Real sign-in for `review-a` on the emulator returns to Account with the same two updates, in the same order, on Account and Our Solutions | `android-41`, `42` |
| Registration | App | Wrong code shows "That code doesn't match this kit…". The printed code registers the kit, and the screen moves to **Send your sample back** with the return video-guide link. | `android-43`, `44` |
| Sample return | App | "I've sent my sample" → **Sample on its way to the lab**; the database shows `sample_sent` | `android-45` |
| Lab and report | Operations | Lab received → processing → report prepared (in review) by the packer → released by the second (reviewer) account | |
| Report ready | App | Our Solutions shows **Your report is ready** (Gut microbiome kit · for you) | `android-46` |
| Report access | App | Account → Reports lists it; Read report opens "Gut microbiome kit report · For you · Connected pilot". After viewing, the launch update settles, leaving only the product delivery. | `android-49`, `47`, `48` |
| Report access | Website | Reports lists the released report, and it opens "For you" | `web-06` |
| Wrong account | API with `review-b`'s real token | 404 for A's report, test, order and shipments, and for activating A's kit. B's bootstrap is empty. | |
| Sign-out and switch | App | Profile → Sign out → Account shows the guest sign-in. Signing in as `review-b` shows "No updates right now" and only the check-in shortcut: nothing of A's carried over. | `android-50` |

**Fixed during the connected run** (all type-checked and linted again; API suite 9/9 again):

1. The app's "I've sent my sample" sent `Content-Type: application/json` with no body, which the API rejects with 400. JSON content type is now sent only with a body, in the app and in the website's account calls.
2. The app's Our Solutions and Account re-read the connected updates only at sign-in and on returning to the foreground. They now also refresh when the tab regains focus.
3. Viewing a report correctly removes it from the update list, but the report screens and lists were built from that list, so a viewed report became "not available". `GET /v1/me/reports` now includes title and participant (`care.ts`). The app's report route trusts the API in connected mode, and both Reports lists read `/v1/me/reports` (shared `fetchReleasedReports`).

**Not shown in the UI run:** I released the report earlier than planned (a command I meant to hold back still ran), so the "hidden before release" state was not captured in the app. The API test still covers it.

## Android emulator (actual app)

These are the reviewer-fixture runs; the connected app run is in the section above.

**Setup:** `emulator-5554` (already booted); `pm path host.exp.exponent` OK.

- Metro: fresh, `--clear`, port **8103**, run from the isolated copy (`scratchpad/prodcopy/design-lab/mobile`, synced from this checkout with `rsync --delete`; the working directory is printed in the tab).
- Command: `EXPO_OFFLINE=1 EXPO_PUBLIC_RB_REVIEW_SCENARIOS=1 ../node_modules/.bin/expo start --go --localhost --port 8103 --clear` on Node 22.
- Device: `adb reverse tcp:8103 tcp:8103`, then `am start … exp://127.0.0.1:8103`.

Later small edits were synced, and Metro's fast refresh picked them up. Every Android result is in reviewer-fixture mode.

| Check | Result | Evidence |
| --- | --- | --- |
| Baseline (before edits) | Relay 30 app: Home/Explore/Log/Reports/Progress | `baseline-01…03` |
| Guest Our Solutions | Four tabs, compact header, icon row, carousel with next-slide preview; autoplay had reached 7 of 7 | `android-01` |
| Marketplace filters | All shows 2-column packshots. Combos lists Individual and Couples separately. | `android-02`, `03` |
| Combo → Back | Couples opens with **Couples test** selected and a How it works link. Back returns to Marketplace with **Combos** still selected. | `android-04`, `05` |
| Drawer | Guest drawer: Sign in, Settings, then the Help & information group | `android-06` |
| Support sheet | Opens with the logo turn. Android Back plays the reverse turn, then returns to the same tab and filter. WhatsApp is unset, so only FAQs & Support shows (fallback verified). | `android-07…10` |
| Sign-in resume | Account guest → Sign in → reviewer Google fixture → back on **Account** | `android-11…13` |
| Log before and after save | Shortcut "Log how you feel today" → Log (consent, then mood Good) → "Saved to your account · revision 1" → Our Solutions shows **Logged today ✓** | `android-14…17` |
| sim3 | Updates in order: **Your report is ready** (Skin Wellness · for you), then **Your kit is on its way** (Gut). Read report opens the Skin Wellness report "For you". Track order opens kit status. Back returns to Our Solutions. | `android-18…21` |
| Competing updates | Partner's Couples kit (action) first, then the report; the third is under **View all updates (3)**. Register opens the partner's kit with the register guide link. Account lists all three. | `android-22…24` |
| sim2 (Scalp) | Our Solutions update "Your kit is on its way" → kit status with the sim2 panel → kit delivered → register guide (scrolls to that slot) → register with the review code → Our Solutions now shows **Send your sample · Return steps** | `android-25…29` |
| Old deep links | `explore?section=kits` → Marketplace/Kits. `explore` → Our Solutions. `discover/marketplace?filter=products` → Marketplace/Products. `reports` → Reports. | `android-30-*` |
| Dark theme (in-app) | Our Solutions, Marketplace, Account, drawer | `android-31…34` |
| Large text 1.3 + reduced motion | `font_scale 1.3` plus system animator, transition and window scales set to 0. No Pause control; the carousel stayed on 1 of 7 for more than 10 s. Marketplace switches to one column; tab labels stay on one line. | `android-35`, `36` |
| Swipe and autoplay | Paused: swipe back 6→5→4 and forward; it stays put while paused. Play resumes autoplay (3→4 within 7.5 s). | `android-39` |
| TalkBack | **Partial.** It was enabled over ADB, but its first-run "Allow notifications?" prompt covered the app and UI dumps are unavailable while it runs. It was then disabled again. Labels and roles were checked through the accessibility tree instead. | `android-37` |

Afterwards the system font scale, animation scales and accessibility services were restored, and the app theme was set back to System (`android-38`).

## Website (visible browser pane)

| Check | Result | Evidence |
| --- | --- | --- |
| Dev launcher `:3210` | The owner's running `start-dev.sh` (this checkout), left running. Desktop 1280: Next ×6 goes 1→7, Next is then `aria-disabled`; Prev ×6 goes 7→1, Prev disabled. Promise block absent. Coming soon links go to Scalp, Babies and Pets. A real wheel scroll on scene 7 hands off to the page (`scrollY` 0→500). | |
| Production `:3211` | `start-prod.sh` in the isolated copy. `next build` passed with the new `/account/*` routes. The same seven-scene sequence completes forward and back. Clicks sent during a running transition are ignored, so a 1.5 s cadence skips some steps; 2.6 s is clean. | |
| Phone 375 px, DPR 2 | List mode, all seven captions, 1536 sources chosen | |
| Account sign-in return | `/account/settings` as a guest → Sign in (`next=/account/settings`) → back on Settings | |
| Overview on desktop | Sidebar plus "No updates right now" (fixture account, no scenario) | `web-01` |
| Competing updates (`:3212`) | Reviewer dev server from a second isolated copy with `start-dev.sh --sim competing`. Partner register first, then report, then kit on its way: the same order as Android. Read report opens Skin Wellness "For you". | `web-02` |
| Phone Account menu | Collapsed **Account menu** toggle, which expands to both groups | `web-03`, `04` |
| Kits & samples, Help, guide anchors | `#test-<id>` items; Help links to `#guide-register` and `#guide-return`; `/how-it-works#guide-register` lands on "Register and use your kit" (5 slots kept) | |

## Commands

| Command | Result |
| --- | --- |
| `npm run typecheck` (shared, web, mobile) in the isolated copy | **pass** |
| `npm run lint` (web, mobile) | **pass** |
| `next build` via `start-prod.sh` | **pass** |
| API: `npm run build` | **pass** |
| `RB_TEST_DATABASE_URL=… RB_TEST_ADMIN_DATABASE_URL=… node --test dist/test/*.test.js` | **9/9 pass**, including the new care test and the existing foundation test |

The disposable database for the API run was set up as follows:

- Started with `docker run --rm --name rb-r31-pg -p 127.0.0.1:55442:5432 postgres@sha256:a77aa…`.
- The foundation migration was applied, then the README's test roles and a minimal `auth.users` stub so the super-admin migration applies, then all later migrations in order.
- That first container was stopped after the run. The connected run uses a fresh `rb-r31-pg` (with real GoTrue tables instead of the stub), and the final 9/9 run used it.

## Live previews at handoff

| Preview | Port | Where |
| --- | --- | --- |
| Metro (Relay 31 bundle, **connected mode**) | 8103 | Claude tab "r31 metro connected 8103"; emulator-5554 is running it, signed in as `review-b` |
| Pilot API | 3221 | Claude tab "r31 pilot api 3221" |
| Local Auth (GoTrue) and Postgres | 55443, 55442 | Docker containers `rb-r31-auth`, `rb-r31-pg` (network `rb-r31`) |
| Connected website (dev) | 3213 | Claude tab "r31 web connected 3213" |
| Production website (fixture) | 3211 | Claude tab "r31 prod 3211" |
| Owner's dev website | 3210 | Untouched |

The Relay 30 previews (prod 3211 and Metro 8102) and the earlier fixture-mode Metro and `--sim competing` server (3212) were stopped. The fixture walkthroughs were captured before that. The pilot database also holds the extra synthetic rows from the final API test run.

## Gaps and blockers

1. **Provider sandbox:** Razorpay test mode was not exercised because no test keys are on the host. In the API test payment confirmation ran against a mocked provider; in the connected UI run payments were recorded by local admin SQL. The real hosted-link flow, reconciliation and the website's Prepare/Check test payment buttons are still unverified. (Connected sign-in is now verified with local GoTrue.)
2. **Carrier and lab:** dispatch, delivery and lab status come from operations endpoints, not a carrier or lab integration. There are no webhooks, notifications or retest scheduling.
3. **Contract:** the new routes extend the starter schemas (participant, title, order and report fields on `TestBooking`, plus scalp in `domain`). `packages/api-client/src/schema.ts` was **not** regenerated, and `/v1/operations/*` is not in `18_OPENAPI.yaml`. Codex should decide the contract shape.
4. **TalkBack:** only partly checked (row above). iOS, Safari and physical devices were not run.
5. **Web reduced motion:** the pane cannot emulate `prefers-reduced-motion`. App reduced motion was verified.
6. **Native addresses and notifications:** app Profile points to checkout and website address management, and app Settings has no notification toggles (the website has them against the API). Web Account has no registration form: website kit status links to the guide, and registration ran in the app.
7. **Fixture sessions:** the web fixture session is in memory, so a full reload signs out (existing behaviour). In-app navigation was used for the Account checks.
8. **WhatsApp:** no number is configured. Before release, confirm who monitors it and test the release build.
9. **Imagery:** carousel slides use the 720 px heroes, which are sharp at the emulator's density. 1536 px native crops for high-density phones are not bundled.
10. **Leftover code:** `HeaderAccount.tsx`, `FeaturedBanner` (only `Chevron` and `journeyHref` still used) and the Relay 30 `Marketplace` list and `DiscoveryPanels` remain for now; nothing renders them except legacy code paths.
11. **Records not updated:** `STATUS.md` (planning workspace) was not updated. Provenance of the Gut and Skin Wellness hero photos is still for Codex to record (`ASSETS.md` has a Relay 31 row).
