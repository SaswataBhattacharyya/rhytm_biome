# Durable handoff — 1 December 2026

## Kit orders and check-in coverage — 1 December 2026

The current catalogue stays in place. **Your tests** on web and native now lists sandbox orders that contain a kit. The list can page through order history, and the order detail and full order history remain available. New order snapshots record the item kind. Existing orders without that marker are still in Your orders. Kit registration, individual kit steps and personal report release remain separate milestones.

Android Progress now reads the same check-in summary as web, with 7-, 14- and 30-day ranges in the account timezone. It shows complete, partial and missing days and updates when the screen is reopened. Web Progress offers a retry when its initial account profile request fails.

Chromium walked the sandbox kit purchase from the landing page at desktop and phone widths and verified the Your tests → order detail → Your tests path. A simulated profile outage at phone width recovered on retry. Android 16 in Expo Go verified kit checkout, order history, the ordered-kit list and hardware Back. The fresh bundle verified the 7- and 30-day Progress ranges and return to Account. After saving a fixture mood, Progress showed one complete and six missing days. The kit illustration now fits the native detail screen. The API suite passed 8/8 with disposable PostgreSQL and a synthetic Auth fixture, including order snapshot item kind. Design-lab type checks and lint passed. [Web Your tests](../../../design-lab/evidence/codex-host/qa-2026-12-01/web-your-tests-390.png) · [Android kit](../../../design-lab/evidence/codex-host/qa-2026-12-01/android-kit-detail.png) · [Android Your tests](../../../design-lab/evidence/codex-host/qa-2026-12-01/android-your-tests.png) · [Android Progress](../../../design-lab/evidence/codex-host/qa-2026-12-01/android-progress.png)

The production Next.js build and lint passed. A direct Android link to a missing order also exposed a working Back to Your tests action. The local web preview runs on port 3241. The Android emulator uses the Expo Go bundle on port 8099.

Next connected customer milestone is kit registration and status. Use the existing B3 plan for ownership checks, sample return and reviewed release. Private staging setup, payment-provider verification and iOS device checks remain pending.

**Web storefront and Dashboard polish.** Test and product pages drop repeated preview badges and catalogue copy. The kit header retains the feature icons, availability and cart action. Dashboard rows show labels only, and shared Back links use a chevron. Next production build passed. Chromium verified equal test cards, keyboard focus, the chevron’s reduced-motion behavior, product navigation, all five Dashboard return paths and sandbox add-to-cart at 390 and 1440 px. [Gut kit](../../../design-lab/evidence/codex-host/qa-2026-12-01/web-gut-cleanup-1440.png) · [Skin test](../../../design-lab/evidence/codex-host/qa-2026-12-01/web-skin-cleanup-1440.png) · [Dashboard](../../../design-lab/evidence/codex-host/qa-2026-12-01/web-dashboard-cleanup-390.png)

## Compact account screens — 29 November 2026

Android Account now groups destinations into Orders and tests and Check-ins below one contextual action. Your tests has a direct route to Your orders, and Reports leads to the test catalogue for sample reports. The web account pages use matching status panels. Native synthetic report screens and test-animation previews require Reviewer mode and the fixture catalogue. Connected kit registration and personal report release are still pending.

Workspace typecheck, lint, the Next.js production build, the Android APK build and the Expo iOS export passed. Chromium verified fixture sign-in, keyboard navigation, Your tests → Your orders, Reports → Tests, return links and the test-motion preview at 1440, 390 and 320 px, with doubled text at 320 px. [Web Your tests](../../../design-lab/evidence/codex-host/qa-2026-11-29/web-your-tests-390.png) · [Web Reports](../../../design-lab/evidence/codex-host/qa-2026-11-29/web-reports-390.png) · [Android Account](../../../design-lab/evidence/codex-host/qa-2026-11-29/android-account.png)

Android 16 verified Account → Your tests → Your orders and Account → Reports → Explore and their hardware Back routes. Reports has a visible Back to Account when entered from Account. A direct link to a synthetic report state kept the ordinary Reports view with Reviewer mode off. [Android Reports](../../../design-lab/evidence/codex-host/qa-2026-11-29/android-reports.png). TalkBack and iOS device checks remain pending.

At 200% Android text size, a cold-opened Your tests page has an accessible 48 dp Back control and a separate title. A capture taken immediately after changing font scale through ADB showed temporary clipping in the body. The settled screen rendered fully and Back returned to Account. [Settled large-text screen](../../../design-lab/evidence/codex-host/qa-2026-11-29/android-your-tests-large-text.png)

## Compact web Dashboard — 28 November 2026

The signed-in Dashboard now has one contextual next action, compact groups for Orders and tests and Check-ins, and a smaller sign-in settings row. Account pages use their Back links. The header Menu still links directly to Your orders, and the footer reflects the signed-in state. The Dashboard labels Your tests and Reports as awaiting a connected service.

Workspace typecheck and lint passed, as did the Next.js production build. Local Chromium verified sign-in, all five Dashboard destinations and their Back links, the header and footer account links, and sign-in settings at 1440, 390 and 320 px with light and dark themes and doubled Dashboard text at 320 px. The sandbox kit order recovered from a lost response, showed exactly one order and returned to shopping. [Desktop Dashboard](../../../design-lab/evidence/codex-host/qa-2026-11-28/web-dashboard-1440-light.png) · [Phone Dashboard](../../../design-lab/evidence/codex-host/qa-2026-11-28/web-dashboard-390-dark.png) · [Doubled Dashboard text](../../../design-lab/evidence/codex-host/qa-2026-11-28/web-dashboard-320-large-text.png) · [Order recovery](../../../design-lab/evidence/codex-host/qa-2026-11-28/web-order-recovery-after-dashboard.png)

The fixture preview serves the production build locally on port 3210. The next connected account milestone is to show registered kits and their next steps in Your tests, then surface reports on release. The wider route audit and iOS device checks remain open.

## Compact Android Home and Log — 28 November 2026

Android 16 at 360 dp verified both guest catalogue shortcuts and hardware Back to Home, fixture sign-in returning to Home, and the signed-in Check in shortcut. The new date control opens the seven-day picker on demand. On the emulator, Yesterday opened and collapsed the picker, accepted a mood save, and reported that it was saved. Returning to Today loaded its own check-in. The technical connection label in Log now appears in Reviewer mode. The secure storage warning still appears when needed. Native TypeScript, lint, the local Android APK build and the iOS Expo JavaScript export passed. [Guest Home](../../../design-lab/evidence/codex-host/qa-2026-11-28/android-home-guest-compact.png) · [Signed-in Home](../../../design-lab/evidence/codex-host/qa-2026-11-28/android-home-member-compact.png) · [Previous day saved](../../../design-lab/evidence/codex-host/qa-2026-11-28/android-log-previous-day-saved.png)

At 200% text after a cold launch, Android verified guest and signed-in Home, date disclosure and selection, and hardware Back from Log to Home. Standard text was restored and the app reopened on Home. TalkBack and iOS device checks remain pending. [Large-text Home](../../../design-lab/evidence/codex-host/qa-2026-11-28/android-home-member-large-text.png) · [Large-text date choices](../../../design-lab/evidence/codex-host/qa-2026-11-28/android-log-date-large-expanded.png)

## Storefront regression check — 28 November 2026

The web kit and product purchase controls keep their position when cart feedback changes. Chromium verified delayed adds, consecutive adds and a lost add response with a safe retry at desktop and phone widths, including doubled text. The 390 px fixture walkthrough followed sign-in, Dashboard, Tests, Kit, Cart, Delivery, a lost order response, order history and back to shopping. Recovery showed exactly one order in history. See [browser evidence](../../../design-lab/evidence/codex-host/qa-2026-11-28/web-order-recovery.png) and [WEB-002](../ISSUES.md#web-002--add-kit-to-cart-jumps-during-loading-and-confirmation). Signed-in visual polish and the complete exit-path audit remain open.

The current local Android APK installed and ran on a temporary Android 16 virtual device (`emulator-5554`, 360 dp wide, standard text). The first boot attempts hit a guest kernel panic with 3 GB RAM. The guest booted with 4 GB. The fixture walkthrough verified sign-in, Tests → Gut kit → Cart → Delivery → quote → order confirmation → Your orders with one record → order detail → Continue shopping. Hardware Back returned from kit and product details to their lists and from order detail to history. From Delivery both hardware Back and Edit cart returned to Cart. With a signed-out cold checkout link, visible and hardware Back both returned to Cart from the sign-in gate. Evidence includes the [delivery quote](../../../design-lab/evidence/codex-host/qa-2026-11-28/android-checkout-quote.png), [direct entry](../../../design-lab/evidence/codex-host/qa-2026-11-28/android-checkout-direct.png) and [order history](../../../design-lab/evidence/codex-host/qa-2026-11-28/android-order-history.png). The [signed-in layout issue](../ISSUES.md#ui-001--reduce-visual-density-in-the-signed-in-experience) records the first-run Log layout at this width. Native lost-response recovery, large text, TalkBack, iOS device checks and live payment remain pending for this flow.

## Native checkout and accessibility — 28 November 2026

The Android and iOS checkout now returns to Cart from all explicit cart actions, including from a direct checkout entry and quote recovery. The installed stack router passed checks with and without Cart in the history. Knowledge-card source links now have a 48 × 48 dp minimum. Native typecheck, lint, and Expo JavaScript exports for both platforms passed. See the Android walkthrough above and [NAV-001 and APP-001](../ISSUES.md#native-controls).

## Release readiness and next milestone

The local pilot covers catalogue and Admin Hub inventory, cart, saved addresses, checkout quotes, test order history, and daily check-ins. Its API startup requires synthetic mode and loopback Auth. The first hosting milestone is a private, synthetic-only staging build with the web storefront on Cloudflare, the existing Node API on a Node-capable host, and an isolated managed Supabase project. Verify the Cloudflare adapter and public storefront routes before choosing a production host. Prepare an explicit staging API profile and rehearse migrations, runtime permissions and managed Auth using synthetic accounts. Keep the current local mode available.

For the first paid kit pilot, connect kit registration, fulfillment, and a reviewed report release end to end for the tests being sold. Verify recovery email and Google sign-in, saved addresses and payment on web and native, signed Razorpay Test Mode events, duplicate and out-of-order events, refunds, settlement reconciliation, monitoring, and backup restore. Use the verified business settlement account configured with Razorpay. Super-admin payment credentials remain server-side. The approved production domain and deployment, merchant activation, verified settlement destination, and publication approvals are owner gates. The fuller release also needs the remaining catalogue and account UI polish, broader test coverage, support and reviews, Android Play AAB testing and iOS device/App Store testing.

Ordinary web sign-ins land on the redesigned Dashboard. Earlier Chromium checks confirmed that cancelling sign-in from a kit returns to that kit. Broader polish for the connected account screens remains open.

Release preflight applied all migrations to disposable PostgreSQL with a minimal Auth fixture, seeded the test catalogue, and passed all five API tests with a restricted runtime role. The disposable database was removed. Managed Supabase and Razorpay Test Mode still need a staging rehearsal.

## Approved brand motion

- **A1 and A2** — Android and iOS use generated vector system splashes and a matching 144 dp opening. A1 turns the official logo layers on cold launch, fades in the outlined wordmark and reveals the entry screen. A2 repeats on a 1.2-second cycle while startup is still waiting. Its conditional progress UI requires known download byte counts. There is no startup download feeding it today.
- **A3, A4 and A5** — Your tests entries select a 950 ms interstitial, a single turn in the header tile, or a still tile. The destination builds under A3 without adding a network dependency and appears during the 200 ms fade-out. Review with synthetic entries on [local web](http://localhost:3265/account/tests?reviewer=1) or enable Reviewer mode and open Your tests on native. Connected accounts still need the registered-kit workflow. The client accepts `motion.testIntro` from a configured JSON endpoint. Publishing that configuration in production is a [contract gap](../../../design-lab/CONTRACT_GAPS.md#brand-motion).
- **A6** — Both surfaces use the shared vector microbe loader at 24 and 64 units across loading states, including catalogue, check-in, account, reports, cart, order and checkout. Native follows Reduce Motion and the app motion preference. Web follows OS reduced motion and site Pause. There is no media player buffering screen in this slice.

Owner choices live in [brandMotion.ts](../../../design-lab/shared/src/brandMotion.ts). D1 interstitial, D2 Your tests only, D3 no web opening, D4 every native cold start, D5 Deep Bio-Teal `#0F3D3E` also set in native app config, D6 master logo for Protein, D7 standard 2.4-second payment lap. Infant and Pet test-specific icons are excluded. The intro follows the approved preview's charcoal backplate with the test colour on the icon in dark mode.

Workspace type checks, lint, Next production build, Android/iOS JS exports and native prebuild passed. Chromium verified all three modes, invalid-config fallback, light and dark interstitials, reduced motion, Pause and return navigation. Checkout fixtures verified the loader, delayed confirmation and retry. On Android API 36 the locally signed standalone build completed cold starts in light and dark. Recordings show the same centred logo bounds and background across system splash and A1, followed by the wordmark and Home. Expo Go verified warm resume without replay, hardware Back to Your tests, the Gut interstitial and its static fallback under reduced motion. A subsequent standalone recording confirmed the Gut intro covers the destination until the fade-out, and hardware Back returned to Your tests. Chromium verified the same reveal order. Home's large loader moved normally and held the same frame under reduced motion. Generated iOS vector launch assets and storyboard were inspected. The actual iOS system hand-off needs a Mac or device. The conditional A2 branch still needs a deliberately slow-start walkthrough. No deployment or Git push.

Evidence: [Android standalone launch](../../../design-lab/evidence/codex-host/brand-motion-android-launch.png), [web intro](../../../design-lab/evidence/codex-host/brand-motion-web-test-light.png), [Android intro and hand-off](../../../design-lab/evidence/codex-host/brand-motion-android-test-handoff.png), [Android Home loader](../../../design-lab/evidence/codex-host/brand-motion-android-loader.png), [web payment loader](../../../design-lab/evidence/codex-host/brand-motion-web-payment.png).

## Relay 19 motion verification

The local Next production build at http://127.0.0.1:3269/ includes Relay 19. Codex removed the skipped-band shortcut so a fast pointer can land directly on the body and catch it. Type checks, lint and the production build passed. Chromium verified catch during recovery, continued wriggle with a stationary pointer after recovery, and a new escape only after release and reapproach. Catalogue detail and Your tests showed moving accents at 320, 390 and 1440 px in both themes. Reduced motion stopped their animation. Pages without a suitable back-link lane have no phone accent.

Chromium also verified the animated 24 px loader with the slow catalogue fixture and the Gut interstitial from the Your tests reviewer list. Native launch and its prolonged waiting branch were outside this web relay. Safari, Firefox and a real phone touch check remain open.

## Saved delivery addresses

Connected checkout on web, Android and iOS can add, select, edit and remove fictional addresses. The sample address remains available. The API keeps each address private to its account and binds quotes to saved address revisions. A later edit or removal requires a fresh quote before creating a new order. Existing orders stay available. Clients keep an unconfirmed mutation available for retry with the same key and clear address details on sign-out. The sandbox still uses PIN 560001 and creates no shipment. Apply the [address migration](../../../supabase/migrations/20261127000500_sandbox_delivery_addresses.sql) before the updated API.

All five API tests and the catalogue stock verifier passed against disposable PostgreSQL. Chromium at 390 px verified sign-in return with synthetic auth, the connected address API, validation, cancel, a committed response lost and retried without duplication, stale address recovery on order placement, edit, remove confirmation and an explicit return to Cart. Contract generation, type checks, lint, the production Next build and Android/iOS exports passed. Device walkthroughs are pending. Before live fulfillment, add a protected immutable delivery destination and carrier integration.

## Failure testing and microbe loader design

The [development guide](DEVELOPMENT_AND_REPAIR.md#failure-scenarios-for-functional-changes) now records fault scenarios and outcomes for slow and interrupted connections, restart, retry, auth, checkout and payment recovery. Select the relevant cases per implementation slice and exercise full journeys at milestone review. The sandbox regression now simulates a provider timeout, checks the request reference and stock hold after expiry, then confirms the same order can recover when the provider responds. All five API tests and the connected PostgreSQL stock verifier passed. The disposable database was removed. Device network tests and signed staging webhook tests are pending.

[Relay 18](../../../relay/18_CLAUDE_RESULT.md) is integrated in catalogue, delivery, pricing and payment on web and mobile. The same 2.4-second surge-and-glide loop runs across those screens. Payment keeps a visible status message throughout the wait. Type checks, lint, the production Next build and both Expo exports passed. Chromium verified the motion, Pause, reduced motion, and recovery from a delayed fixture payment failure with a request reference. See the [payment screenshot](../../../design-lab/evidence/codex-host/microbe-loader-payment-390.png). Android Expo Go on emulator-5554 showed the loader moving across successive slow Tests frames and holding still across slow Products frames with Pause enabled. See the [Android loading screen](../../../design-lab/evidence/codex-host/microbe-loader-android-motion.png). Native checkout and payment, iOS device testing, Safari and the live payment provider still need walkthroughs. The emulator uses the existing HtmlEditorPlayApi36Arm64 virtual device and the Expo fixture preview on port 8098.

## Storefront stock and sandbox reservations

The shared API uses staff stock counts to determine availability on the website and app, and checks requested quantities on cart edits, quotes and sandbox orders. The two storefronts receive availability flags. Raw counts stay in the Admin Hub. An unset opening count retains the legacy purchase rules. A sandbox order reserves stock atomically, and the losing customer's cart remains intact when two buyers try to order the last unit.

Apply the [reservation migration](../../../supabase/migrations/20261127000400_sandbox_stock_reservations.sql) before updating the API. The order holds stock for 15 minutes before a payment attempt starts. Once payment preparation has started, only confirmed unpaid expiry or cancellation releases the hold. Paid orders remain allocated pending fulfillment. Add provider reconciliation, including holds without a confirmed gateway response, and fulfillment stock deductions before enabling live payments.

The [stock and reservation integration check](../../../apps/api/scripts/verify-catalogue-stock.mjs) passed against disposable PostgreSQL with a restricted API role and simulated Razorpay responses. It covered last-unit contention, a safe order retry, the losing cart, unopened expiry, late payment rejection, partial payment and paid allocation. Connected Chromium at 390 px verified a Product detail updating from available to unavailable on focus, disabled purchase, the Kit unavailable notice, and returns to both lists. All five API tests, generated contract check, type checks, lint, the production Next build and Android/iOS Expo exports passed. Native device walkthrough and live payment verification remain open.

Next is the saved-address checkout slice. Codex owns implementation.

## Staff stock counts

The Kit and Product editors in Admin Hub have a Stock counts disclosure. Staff can enter a physical count and the reason for the adjustment, independently for each Kit or Product variant. An uncounted item stays distinct from zero. Saving records the staff account, previous and new count, reason and revision in the same transaction. A stale edit requires a fresh count and review. An uncertain response can be retried using the same request key.

Apply the [stock migration](../../../supabase/migrations/20261127000300_admin_catalogue_stock.sql) before rolling out the API. The [stock verifier](../../../apps/api/scripts/verify-catalogue-stock.mjs), the Kit and Product shipping weight verifiers, and all five API tests passed against disposable PostgreSQL. The generated contract, type checks, lint and production web build passed. Connected Chromium at 390 px verified both editors with synthetic staff sign-in, including opening counts, a saved zero, required reasons, concurrent edits, retained drafts, lost-response retry, and Back to Products and Kits. This slice changed the staff web editor and API.

## Product variant shipping weights

Catalogue publishers can save and clear packaged weights for existing variants under Admin Hub → Catalogue → Products → Edit copy. Each variant has its own revision and audit receipt. Older variants start with an empty weight. Weights are private packing data. The API keeps them out of the public catalogue. Shipping prices continue to use the existing delivery policy.

Apply the [variant weight migration](../../../supabase/migrations/20261127000200_admin_product_shipping_weight.sql) before rolling out the updated API. The [integration check](../../../apps/api/scripts/verify-product-shipping-weight.mjs) and the Kit weight check passed against disposable PostgreSQL with a restricted API role. The API suite passed 5/5. The generated contract, workspace type checks, lint and production web build passed. At 390 px, connected Chromium used synthetic staff sign-in and a real local catalogue API to verify save, clear, retry after a committed response was lost, independent variants, and Back to Products. This slice changed the web Admin Hub and API.

Next is staff stock adjustments with an audit reason, followed by storefront availability and atomic order reservations. Keep uninitialized stock distinguishable from a measured count of zero when introducing the purchase gate.

## Product categories and walkthrough cadence

Staff can set or clear a Product category under Admin Hub → Catalogue → Products → Edit copy. The pilot uses the six report families as optional labels. The connected website and app display the label on product cards and detail screens after a catalogue refresh. Existing products can remain uncategorized. Older save requests that omit the field keep the saved category. Category changes use existing publisher permissions, copy revisions and audit records. No migration is needed.

The [category integration check](../../../apps/api/scripts/verify-product-category.mjs) passed against disposable PostgreSQL. The API suite passed 5/5. At 390 px, Chromium verified staff sign-in return, saving and clearing a category, the customer Products list and detail, the visible returns on both surfaces of the website, and browser Back. See the [product detail screenshot](../../../design-lab/evidence/codex-host/product-category-web-390.png). Web production build, type checks, lint and Android/iOS Expo exports passed. Native device navigation is pending. The temporary web server, API and database were stopped.

The [development guide](DEVELOPMENT_AND_REPAIR.md#milestone-walkthroughs) calls for broader route maps and screenshots once most core journeys are connected. Owner checks are reserved for complete journeys and release candidates. Batch non-blocking repairs around related feedback or before release and keep the [navigation issue](../ISSUES.md#navigation) open until the broader walk is done. Next catalogue work is SKU weights and stock controls.

## Catalogue cover uploads

Codex added one staff-managed cover per Kit and Product. In Admin Hub → Catalogue, open **Manage visibility** on a Kit or **Edit copy** on a Product. Staff can select a JPEG, PNG or WebP, enter image description text, preview, save and remove it. Tests take their cover from the published linked Kit. Product covers appear before existing gallery images. Both storefronts read the same published catalogue. Saving a cover keeps the record's current publication status.

The [cover migration](../../../supabase/migrations/20261127000100_admin_catalogue_cover.sql) introduces an independent revision and publisher-only writes. The API checks input bytes, limits decoding, and serves a JPEG up to 1,200 pixels per side and 512 KiB. It strips source metadata and uses a white background for transparent inputs. Draft previews use private, no-store responses. After an item is hidden or an image is removed, the public API stops serving the old image immediately. Previously cached responses can remain for up to 60 seconds. This bounded pilot stores only the derivative in PostgreSQL. Move catalogue images to the planned object storage before expanding to managed multi-image galleries.

The [cover integration check](../../../apps/api/scripts/verify-catalogue-cover.mjs) passed against disposable PostgreSQL using a restricted API role and synthetic publisher. It verified upload limits, invalid bytes, permissions, retries, stale revisions, private previews, publication and removal. API regressions passed 5/5. Connected Chromium at 390 px verified staff sign-in return using a local synthetic signer, oversized-file guidance, product upload and removal, Back to Products, and published image rendering on the product detail and both Tests views. The production Next build, workspace type checks, lint and Android/iOS Expo exports passed. Device rendering is pending.

Next is product categories, variant weights and stock controls, followed by managed galleries. Saved addresses, production sign-in and recovery, payments, kit registration and reports, support and reviews, and release checks remain in the queue. Delivery-agent OTP stays planned for Rhythm Biome's own delivery workflow. Codex owns implementation.

## Kit shipping weight and delivery policy

Codex added a private **Shipping weight** field under Admin Hub → Catalogue → Kits → Manage visibility. Publishers can enter or clear a packed weight in whole grams. The API uses a separate weight revision and audits writes with idempotent retries. The weight supports packing records. The checkout calculation remains independent. Apply [the Kit weight migration](../../../supabase/migrations/20261124000100_admin_kit_shipping_weight.sql) before using the connected editor.

The API suite passed 5/5 in disposable PostgreSQL. The targeted weight check verified access, input validation, concurrent replay, stale edits, clearing and archival. The connected Next production build, type check, lint and generated contract check passed. Chromium at 390 px verified sign-in, validation, save, clear, Back to Kits and reopen. Test services, the disposable database and the temporary Auth account were removed. No device was attached, and this slice changes the web Admin Hub and API.

The [delivery handover plan](../../20_INDIA_PROVIDER_INTEGRATIONS.md#proof-of-delivery-for-outbound-kits-and-products) now requires a shipment OTP for an assigned agent delivering a Kit or Product through Rhythm Biome's workflow. Carrier selection, agent tooling and code delivery are deferred. This does not affect sign-in or password recovery.

Next is catalogue cover and gallery uploads shared across web and app, then product categories, variant weights and stock. Other release work includes saved addresses, Google sign-in and email-code recovery, production offline sync, live payments and reconciliation, kit registration and report release, support and reviews, and Android/iOS/Safari staging checks. Codex owns implementation.

## Super-admin setup and payment sandbox

Codex added a deployment-time first-owner setup, owner-only staff grants for verified Auth accounts, and owner-only payment settings. Razorpay test keys are encrypted and write-only. Changes use revision checks and write an audit entry. Apply migrations 20261123000400 and 20261123000500. The [API setup guide](../../../apps/api/README.md#first-super-admin-and-razorpay-test-payments) lists the setup variables and local test steps.

Connected web and native order details can prepare and query a hosted Razorpay test link. The API verifies the reference, currency and total before recording a test payment. Payment tests cover lost-response recovery, mismatched provider values, and account isolation. A disposable run used local Supabase Auth and PostgreSQL with simulated Razorpay responses. Chromium at 390 px checked the owner settings and its Back link, the hosted link in customer order details, and the return to Your orders. The temporary verification accounts and payment records were cleaned up. The Next build, web/mobile lint and Android/iOS exports passed. No Android device was attached for a walkthrough. No merchant keys or bank details have been set. Live gateway activation, signed webhooks, reconciliation, refunds, settlement and device QA remain open.

The remaining implementation queue includes catalogue media, categories, variants, weights and inventory, saved addresses and production authentication, kit registration through lab reports, support and review workflows, and release QA. Feeding remains a later motion feature. Codex owns implementation. Claude can review specific design work when needed.

## Catalogue draft creation and archival verified

Staff can create a draft Test for any of the six report families and its linked unpublished Kit, or create a draft Product with one INR-priced SKU. Test and Kit publication remain separate. Tests, Kits and Products have confirmed archive and restore actions. Restoring leaves the record unpublished. Existing orders keep their original snapshots.

Connected Chromium verified both draft forms at phone width, retrying the same create after a lost response, publication and archival on an open customer page, direct-link recovery, and keeping the Archived filter through staff sign-in and Back from the editor. The local API and PostgreSQL checks verified permission denial, duplicate prevention, unique product URLs, archived inventory filtering, stale checkout rejection and access to existing orders. Production build, generated contract, type checks, lint, the API suite and Android/iOS exports passed. A native device walkthrough remains open because ADB had no connected device.

The [local Admin Hub preview](http://localhost:3236/admin) is in session 57770. The synthetic API is on 3237 in session 74605 and Auth on 55433. The lifecycle migration was applied to the disposable local pilot and verification records were removed. Work is local. Codex owns the next slice for catalogue media and variants. Feeding stays in the motion plan.

## Independent Kit visibility implemented

The owner approved the Relay 17 escape preview. Feeding remains planned. Codex added independent Kit publication under Admin Hub → Catalogue → Kits → Manage visibility. The [migration](../../../supabase/migrations/20261123000200_admin_kit_publication.sql) preserves existing cart IDs. Publishing a Test and its Kit makes the Kit orderable. Hiding the Kit leaves a published Test available with an unavailable message in the website and app. Existing orders stay accessible.

Connected Chromium verified staff sign-in and hide, an open customer page refreshing on focus, direct Test links, Back to Kits and See all tests, checkout recovery after a quote, and restored Add to cart. API and PostgreSQL checks covered customer permission denial, independent parent status, hidden cart edits and quotes, order placement, and existing order replay. The workspace type checks, web/mobile lint, API test suite, generated contract check and Android/iOS exports passed. A native screen walkthrough remains pending because ADB had no connected device.

The [local production preview](http://localhost:3234/admin/catalogue/kits) runs in session 85737, the synthetic API on 3235 in session 61092, and local Auth on 55433. The migration was applied to the disposable local test database and temporary test records were cleaned up. Work is local. Next is catalogue record creation and archival. Codex owns the implementation.

## Relay 17 escape preview ready for review

The [Relay 17 source and result](../../../relay/17_CLAUDE_RESULT.md) are in the workspace. The local Next development preview is on [3219](http://localhost:3219/) (started in session 72679). Use [the cleared field](http://localhost:3219/?lens=1) to try the motion without waiting for the glass. Web lint and typecheck passed. Playwright on the local Next app verified a short rod reacts to a real mouse approach within 20 CSS px and opens its card when clicked during recovery. Reduced motion skips the live canvas. No page errors were seen. Final motion feel, timing on real hardware and whether the twin-tailed rod needs a longer burst are open for visual review.

The feeding interaction remains in [plan 34](../../34_MICROBIAL_REALM_AND_KNOWLEDGE_CARDS.md#later-interactive-feeding-study). Independent Kit management is the next Codex implementation slice.

## Test and Product publication verified

Staff can publish, hide and restore existing Tests and Products from their Admin Hub editor. Changes require confirmation and use the existing stale-revision and retry handling. The API records a publication audit entry. Hiding a Test also removes its currently linked kit offer from the storefront. Independent Kit management, record creation and archival remain open.

Connected Chromium and PostgreSQL checks covered authorization, stale edits, retry after a lost response, fresh and open storefront pages, direct links, and return to filtered inventory. Checkout rejected a hidden item after a quote and kept existing orders available. The shared mobile catalogue reader picked up hide and restore on foreground refresh against the local API. Workspace build, lint, type checks, generated contract checks and 24 shared editor assertions passed. Android and iOS bundle exports passed. Native screens still need a device walkthrough.

The local [production preview](http://localhost:3219/) is in session 83677 with API 3220 in session 13464 and Auth 55433. The next implementation slice is independent Kit management. Work is local and Codex owns the implementation.

## Relay 16 verified and implementation transferred to Codex

Codex owns implementation, integration and verification. Claude is reserved for focused visual design. The connected catalogue editor passed production Chromium checks for save, conflict review, sign-in return, browser Back and recovery links. Checkout now rechecks item availability at order placement and gives customers a path back to their cart. [Verification and local process details](../../../relay/16_CODEX_REVIEW.md)

Next is Admin Hub publish, hide and restore for existing Tests and Products, followed by independent Kit management. Device verification remains open. Work is local.

## Architecture fixes before Relay 16

The [public visibility response](../../18_OPENAPI.yaml) now carries an independent catalogue revision. PostgreSQL advances it in the same transaction as a published catalogue change. Web and mobile use the existing foreground check to refresh visible reads and keep the last successful result if a request fails. There are no new runtime dependencies or polling loops. A connected Chromium run verified a published edit, retention during a failed refresh, recovery, unchanged-revision request suppression and no revision change for a private draft. The synthetic review records and account were removed.

Sign-in returns now use the shared navigation module. It supports the Relay 16 editor path and its validated inventory filters. Route validation passed 23 assertions. Chromium passed 54 direct-entry return checks, catalogue browser Back and signed-in account return checks. Cancel sign-in returned to each staff inventory's original search and status filters. Build, lint, typecheck, PostgreSQL integration and generated contract checks passed.

Expo now targets Android and iOS. Metro exported both targets at approximately 4.4 MB of Hermes bytecode each, excluding native binaries and assets. These are bundle outputs. Store delivery size, runtime smoothness, real iPhone and Android tests, and physical-browser compatibility remain release checks. The [release plan](../../21_IMPLEMENTATION_AND_QA.md#release-and-deployment) includes both native platforms and the responsive-browser option for other phone OSes.

At 390 px, the final production homepage transferred 176,969 bytes of same-origin JavaScript with reduced motion and 196,927 bytes with motion, observed 1.8 seconds after DOM readiness. Both reloads transferred zero JavaScript bytes in that window. The reduced-motion load requested three fewer JavaScript files. Public pages still rendered with JavaScript disabled and the pilot stayed excluded from search.

[Relay 16](../../../relay/16_CLAUDE_TASK.md) can use the shared return module and existing catalogue refresh. Revisit shared staff-editor save logic once the copy editor source lands. Work is local. The production preview is on [3213](http://localhost:3213/) in session 60326 with API 3214 (session 32454) and Auth 55433.

## Relay 15 verified and Relay 16 ready

The [production web review](../../../relay/15_CODEX_REVIEW.md) covers connected catalogue rendering without JavaScript, search exclusions, transfer measurements and 54 direct-entry return checks. The Next preview remains on [3213](http://localhost:3213/) in session 77131 with API 3214 (session 25051) and Auth 55433. Search indexing remains off. Real-device Android performance and font redistribution review remain pending.

The publisher-only Test and Product copy API, generated client and PostgreSQL migration are implemented. Connected verification passed for permissions, retries, concurrency, audit and public reads. [Relay 16](../../../relay/16_CLAUDE_TASK.md) is ready for Claude to build the Admin Hub editor and preserve the list return paths. Creation, publication, hiding, archival and independent Kits remain separate. Work is local.

## Relay 14 verified and Relay 15 ready

The [connected inventory review](../../../relay/14_CODEX_REVIEW.md) covers staff access, real linked test and kit rows, server filters, paging, draft privacy and return paths. Production Next is running on [3213](http://localhost:3213/) in session 82216 with API 3214 in session 21250 and Auth 55433. Temporary publisher credentials and catalogue drafts used during review were removed.

[Relay 15](../../../relay/15_CLAUDE_TASK.md) covers lightweight public web pages and search. The [release performance plan](../../21_IMPLEMENTATION_AND_QA.md#performance-budgets-proposed-measured-not-guarantees) records Android App Bundle delivery and private offline log sync. The [web plan](../../27_WEBSITE_PERFORMANCE.md#search-and-answer-discovery) defines public caching and search. Android download and real-device performance are pending measurement. Catalogue record write controls remain a follow-on.

## Website return navigation

Added explicit return links to the catalogue lists, Dashboard and account pages, checkout, Experts and the sign-in loading and signed-in states. The [route audit](../../../relay/NAVIGATION_REVIEW.md#explicit-website-return-links--22-november-2026) records 54 direct-entry browser checks, browser Back on the catalogue and connected account returns. The production build passed and is running at [port 3213](http://localhost:3213/) in session 62880 with API 3214 and Auth 55433. Relay 14 remains ready for dispatch.

## Latest — Relay 13 connected review and Relay 14 ready

[Relay 13 host review](../../../relay/13_CODEX_REVIEW.md) records the staff visibility editor’s connected permission, publish, retry and conflict checks. Workspace typecheck, lint and Next production build passed. Expo Go used a connected Android bundle. The two visibility switches were restored to shown.

The publisher-only catalogue inventory read is ready for [Relay 14](../../../relay/14_CLAUDE_TASK.md). Local PostgreSQL verification covered permission, filtering, pagination, the linked pilot kit offer and public isolation of an unpublished test. The API suite and generated contract check passed. Catalogue writes and independent kit records remain later phases. The [storefront plan](../../35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md#booking-and-shopping-flow) now names the action at each step and records guest cart as a recommended future change.

The isolated web preview uses 3213 (session 60587), API 3214 (session 41334) and Auth 55433. Metro 8094 (session 25714) serves Expo Go on emulator-5554 using the same API. Work is local. Dispatch the next relay through the [relay guide](../../../relay/README.md).

## Latest — Relay 12 connected review and Relay 13 ready

[Relay 12 host review](../../../relay/12_CODEX_REVIEW.md) records connected storefront, checkout and Account checks in Chromium and Android Back checks, including Account navigation at 200% Android text. Web typecheck, lint and production build passed, as did Android typecheck and lint. The Gut report sample is synthetic. Five of the six families remain preview entries in the connected pilot. TalkBack and a standalone Android build remain pending.

The two-switch Admin Hub publication API, generated contract and PostgreSQL migration are implemented and verified locally. It checks publisher permission, saves an immutable revision, and rejects stale saves and mismatched retries. [Relay 13](../../../relay/13_CLAUDE_TASK.md) is ready for Claude to build the protected editor and connect web and Android refresh. Catalogue record management and the remaining Sol Rasa-inspired Admin Hub modules are phased separately. The owner dispatches the next relay from [the relay guide](../../../relay/README.md).

The final production preview runs on 3213 (session 90927) using the new API on 3214 (session 35672) and Auth on 55433. The original pilot API on 3211 was used for the connected checkout walkthrough. Metro 8093 (session 24273) served Expo Go on emulator-5554. Work is local.

## Latest — Relay 11 connected review and Relay 12 ready

Claude's latest source in the workspace is Relay 11. Workspace typecheck and lint, the production web build and both local PostgreSQL integration tests passed. Connected Chromium and Expo Go each placed a sandbox order and checked confirmation and history. The Android emulator also verified cold-link return paths and opened the web order from the same account. The web review checked direct links and account isolation. Codex fixed the guest order-detail link on web and the native return paths for orders. See the [Relay 11 host review](../../../relay/11_CODEX_REVIEW.md) for coverage and outstanding device checks.

[Relay 12](../../../relay/12_CLAUDE_TASK.md) is ready for Claude to build the public storefront and signed-in account entry, with an explicit six-test preview and the existing magnifying glass. The shared Admin Hub publication contract is a separate upcoming slice. The isolated production preview used port 3212 (session 47990), API 3211, Auth 55433 and Metro 8090 (session 35645) with emulator-5554 (session 74704). Work is local.

## Latest — Navigation acceptance added for web and Android

The owner asked for a return path from every page. The [navigation review](../../../relay/NAVIGATION_REVIEW.md) records the Relay 10 route walkthrough and the [review checklist](../../33_RELAY_AND_USER_REVIEW_GATES.md#navigation-acceptance-for-every-new-or-changed-page) applies to every future route. The active Relay 11 packet includes the equivalent checks for checkout, order confirmation, history and detail.

The connected website on 3210 is session 6843. Metro restarted on 8092 in session 2998. The API and Auth endpoints are unchanged. Navigation changes are local. Claude’s order screens are awaiting source handoff.

## Latest — Relay 10 connected and Relay 11 ready (21 November 2026)

Verified connected checkout review in Chromium and Expo Go on emulator-5554, including the sample address, delivery estimate, server quote and Android Back. Workspace typecheck, lint, Next production build and contract drift check passed. Checkout TalkBack, 200% Android text and a standalone APK remain unverified. See the [host review](../../../relay/10_CODEX_REVIEW.md).

Added durable quotes, transactional sandbox order creation and account-scoped order history. Applied the migration to the disposable local pilot. PostgreSQL integration verified stale cart and quote rejection, duplicate-order prevention, cart clearing, and cross-account isolation. [Relay 11](../../../relay/11_CLAUDE_TASK.md) is ready for manual Claude dispatch. It covers order confirmation and history on web and Android. Saved addresses, sandbox payment and fulfillment remain later work.

Connected previews use Next 3210 (session 47370), API 3211 (22816), Auth 55433 and Metro 8092 (14527). Android Back returned to Cart. Work is local.

## Latest — Relay 09 host review and Relay 10 handoff (21 November 2026)

Integrated Claude's kit imagery, shared cart and auth previews. Next build, web and Android lint and workspace typecheck pass. Connected Chromium verified the sign-in return and explicit kit-add confirmation. Android emulator-5554 showed that same account's persisted kit. [Host review](../../../relay/09_CODEX_REVIEW.md) records the remaining device checks.

Added the authenticated sandbox serviceability and quote routes with generated types, replay behavior and PostgreSQL integration checks. The running API verified the accepted PIN, quote and account isolation. [Relay 10](../../../relay/10_CLAUDE_TASK.md) is ready for manual Claude dispatch to build the checkout review with a single sample delivery address. Orders and payment remain a later slice. Google and recovery remain reviewer previews pending provider configuration.

Current web 3210 is session 67778, API 3211 is 27573, and Metro 8092 is 14527. Android has reverse forwards for Metro, API 3211 and Auth 55433. The split cart host on 3222 is unnecessary for this review. Work is local.

## Latest — Password visibility verified and Relay 09 ready

Added the default-masked password eye control to web and Android. Web and Android typecheck and lint and the Next production build passed. Chromium at 390 px dark and 1440 px light verified keyboard toggle, value retention, and clearing and remasking after a simulated connection failure. Android emulator-5554 verified masked → visible with the value intact → masked on the existing Expo preview. Refreshed http://localhost:3210 (session 56542), API 3211 and Auth 55433. The existing Metro remains on 8092.

[Relay 09](../../../relay/09_CLAUDE_TASK.md) is ready for manual Claude dispatch. It covers kit images, the connected sandbox cart and reviewable Google sign-in and password recovery UI on both surfaces. The [account plan](../../35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md#sign-in-and-account-recovery) records real provider enablement and acceptance criteria. The current pilot uses email/password. Codex will wire and verify OAuth and recovery mail in the next auth integration pass. No provider credentials or delivery settings were changed. This update is local.

## Latest — Homepage service cards aligned

Fixed all four Start where you are cards after the owner's narrow-window screenshot. The cards use equal rows, two-line descriptions with ellipses as needed, and a Read more link to the existing destination. Removed the arrows. Web typecheck, lint and production build passed. Chromium measured identical card dimensions at 320×560, 390×600, 720×500, 768×600 and 1440×900 and verified keyboard navigation at 768×600. Evidence is in `design-lab/evidence/codex-host/service-cards/768-short.png`.

The refreshed preview is http://localhost:3210 (session 64662), with catalogue API 3211 and Auth 55433. This replaces the earlier review site on 3220. Cart API 3222 remains separate. The card polish is local. Relay 09 remains the active Claude packet.

## Latest — Relay 08 published and Relay 09 ready

Published the Relay 08 web Experts, Testimonials and sample Ratings UI plus the signed-in sandbox cart API, migration and generated contract on `main` at [7929040](https://github.com/SaswataBhattacharyya/rhytm_biome/commit/79290400edc5adb1e8c06eaaea23d9bc008704a4). Verified the remote ref. Web and Android type checks, lint, Next build, contract generation check and the API PostgreSQL suite passed. Verified the connected reviews and empty-state behavior at phone and desktop widths in both themes. [Web review and caveats](../../../relay/08_CODEX_REVIEW.md).

[Relay 09](../../../relay/09_CLAUDE_TASK.md) is prepared for manual Claude dispatch. Claude owns the kit imagery and connected Cart UI on web and Android. Codex owns the API and connected verification. The cart migration was applied to the disposable local pilot and signed-session tests covered persistence across app restarts, account isolation, unavailable SKU, stale/concurrent writes, quantity and removal, and duplicate retries. Quote, order, sandbox payment and the live content publication workflow remain pending. No deployment.

Local review runs at http://127.0.0.1:3220 (Next session 72143) with API on 3222 (session 21762) and the existing synthetic Auth on 55433. Review screenshots are under `design-lab/evidence/codex-host/relay08/`. The isolated Git publish checkout is `/tmp/rhythm-biome-publish.HaNcdHrf`.

## Latest — Relay 08 web trust brief ready

Checked the local BugSpeaks inventory and sampled the home, Experts, About, gut test and product markup. Plans 35 and 36 now map the broader page families and specify equal-size cards, short excerpts and Read more, original motion, visibility keys and synthetic content. [Relay 08](../../../relay/08_CLAUDE_TASK.md) is ready for manual Claude dispatch and stops at source handoff. The purchase contracts remain Codex work and are independent. Planning only.

## GitHub progress snapshot

Published Relay 04–07 website and Android source, the shared synthetic API, generated client, OpenAPI contract and database migrations to `main` at [9431f4e](https://github.com/SaswataBhattacharyya/rhytm_biome/commit/9431f4e8003580bf58facaac4e01b7c5a2b27489). Verified the remote ref. Backend build, generated contract check, and frontend type checks and lint passed. The public README records test-kit imagery and Add to cart as the next sandbox checkout work. The separate checkout is `/tmp/rhythm-biome-publish.HaNcdHrf`. Private reference materials, local evidence and credentials stayed in the workspace. No deployment.

## Latest — Catalogue walkthrough approved

The owner approved Relay 07 and asked for a kit image card and Add to cart. Both are recorded in the [storefront plan](../../36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md) for the next sandbox purchase slice on web and Android. The [relay guide](../../../relay/README.md) records the cart acceptance before the next frontend brief.

## Previous — Relay 07 connected catalogue ready for walkthrough

Received [Claude’s source](../../../relay/07_CLAUDE_RESULT.md) and the owner’s instruction to continue. Implemented the local published catalogue read model, migration, seed and shared generated types. Web and Android now read the API. Verified public reads, draft exclusion, account-route auth, connected Next web at 390/1440 in both themes, and Expo Go on emulator-5554 at 100% and 200% system text. See the [host evidence and owner checks](../../../relay/07_CODEX_REVIEW.md). This is a catalogue checkpoint on the way to M3. The next slice is the sandbox purchase contract and frontend handoff.

Preview processes for this walkthrough are the API on 3211 (session 91616), Next on 3210 (session 4493) and Expo Metro on 8092 (session 26869). Auth remains on 55433. Android reverse uses 8092, 3211 and 55433.

## Previous — Catalogue interactions and Admin Hub checklist specified

Read Sol Rasa collection, browse, detail gallery and Admin Hub source at commit ea5d421ff1e58a4ed5a47c564019a7e3b4d89913. Confirmed the BugSpeaks capture has distinct WhatsApp and chat entries. The owner chose Help and FAQs with a support handoff for the first chat launcher. [36](../../36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md) defines the hover-only product preview, manual product gallery, protected visibility checklist and publishing acceptance. Updated [Relay 07](../../../relay/07_CLAUDE_TASK.md) for the gallery slice. No runtime changes or dispatch. The relay remains prepared for the pending M2 decision.

## Previous — BugSpeaks reference and storefront plan

Verified local HTML Editor project access and sampled the linked BugSpeaks package in Chromium. The 1,256-row inventory supplies page families. Replayed Shop → cart → simulated sign-in → shipping; the captured dashboard shows the empty state. Added [35 — Storefront, customer account and section visibility](../../35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md) and updated [Relay 07](../../../relay/07_CLAUDE_TASK.md) with first-slice visibility checks. The plan adds no runtime changes. M2 approval is still pending, with the manual Claude prompt ready in the [relay guide](../../../relay/README.md).

## Previous — Relay 07 packet ready for M2 approval

Recorded Dashboard → Progress and the owner’s expanded [support requirements](../../37_SUPPORT_CHAT_AND_TICKETS.md). AI chat, speech input, agent handoff, tickets and analytics are planned for later slices. The owner reports checking Android logging and web Progress. Explicit M2 approval is still pending.

Prepared the [Claude catalogue task](../../../relay/07_CLAUDE_TASK.md) and its [shared synthetic fixture](../../../design-lab/shared/src/catalog-fixture.json). Validated all four public list/detail fixture responses against the existing OpenAPI. The first B2/F04 pass covers one test, one product with two variant availability states, compact Android Explore, and responsive web lists and detail. Claude owns the UI and Codex owns the catalogue API, seed and connected verification. Catalogue implementation and dispatch await the owner's M2 decision. The [relay guide](../../../relay/README.md) has the exact Claude prompt.

Completed the local Android lost-response scenario. The API committed a synthetic check-in, the proxy dropped the successful response, and Android showed Pending. After restart and reconnect, Android retried with the same key and showed Saved at revision 1. The [M2 review](../../../relay/06_CODEX_REVIEW.md) has evidence. TalkBack announcements and native session expiry remain open.

Left Expo Go on Rhythm Biome Home on emulator-5554 with the direct API reverse restored. The test proxy is stopped. Web Progress on 3210 returned HTTP 200. No deployment or Claude dispatch.

Owner reached the old web Daily log placeholder after sign-in. Updated its homepage card and destination to explain Android entry and link directly to web Progress. Connected Next build and lint passed. Local Chromium verified Daily log → Progress → Sign in → one complete day for the synthetic account. The refreshed Next preview is on port 3210, session 41020.

## Previous — Relay 06 verified, M2 owner review

The shared synthetic daily check-in pilot is ready for M2 owner review. Workspace typecheck, lint, connected Next production build and both supplied fixture suites passed. Android verified both conflict choices, disabled ordinary writes during conflicts, empty and nonempty outbox recovery, one replayed write across a cold restart, and 200% text on both recovery screens. The website showed the new partial day and passed account-switch isolation.

Codex made a one-file Android fix to pin an unsaved mood draft to its original base revision. The reproduced overwrite became a 409 after the fix, and accepting the account version preserved the server revision. No backend, web UI or dependency changes in this pass. [Owner review and evidence](../../../relay/06_CODEX_REVIEW.md). Wait for explicit M2 approval before starting commerce and the sandbox kit journey. TalkBack speech/navigation, real-device expiry and lost-response checks remain open.

Verified Android sign-out confirmation and account switching again. Restored direct adb reverse to API 3211, stopped the temporary disconnect proxy and restored font scale and screen reader settings. Current preview handles are Next 80207 on 3210 and Metro 23490 on 8091, with the existing API 10185 on 3211 and Auth on 55433. No push or deployment in this pass.

## Previous — M2 host verification and Relay 06 dispatch

The shared Android-to-web check-in pilot ran against local GoTrue and the PostgreSQL-backed API. An offline test edit survived Expo Go force-stop and retried with the same idempotency key. One upstream write saved revision 1. Web Progress showed the change, and Android and web sign-out/account isolation checks passed with two synthetic accounts.

Android's Keep my edit flow passed. Use the account version discarded the local edit but displayed the old check-in and revision as saved. Ordinary saves remained enabled during the conflict. The last-known-timezone warning also persisted after a confirmed online save. See [Relay 05 host review](../../../relay/05_CODEX_REVIEW.md) for reproduction and screenshots.

The next step is the owner dispatching [Relay 06](../../../relay/06_CLAUDE_TASK.md) using the [relay prompt](../../../relay/README.md). Claude owns the narrow native fixes. Codex reruns the emulator and browser before asking the owner for M2 approval. Connected-flow TalkBack, 200% text and real-client expiry and lost-response scenarios remain unverified.

Live previews verified at Next 3210 (session 32041) and Metro 8091 (session 74338), with API 3211 (session 10185) and local Auth 55433. Expo Go is on Home. Direct adb reverse for 3211 was restored and the temporary API disconnect proxy was stopped. Only synthetic data was used. No push or deployment in this pass.

## Previous — Relay 05 running locally, Android density pass

Owner requested a more compact Android dashboard using Clovia and RentoMojo as density references. Home now groups the next action and kit status, pairs the two small shortcuts at standard text sizes, and uses a flat library entry. On narrow screens or when text is enlarged, the shortcuts stack. Shared native headings, card padding and tab icons are smaller, with the existing navigation and accessible action sizes retained. Home's kit and weekly summary still use design fixtures.

Installed SDK 54 SecureStore and updated the specimen lockfile. Workspace TypeScript, lint and Next production build passed. Local Chromium signed in through GoTrue and rendered Progress from the real pilot API. Android ran in Expo Go with the Log pointed at the pilot. Checked Home in both themes, tapped Check in, Progress and Meet the microbes, and verified that the shortcuts stack and all tab labels fit at 160% text size. Screenshots are under `design-lab/evidence/codex-host/relay05-android-home-*.png`. Cross-device writes, restart and offline replay, conflicts and full M2 acceptance are pending.

Current handles: Next session 32041 at http://localhost:3210, Metro session 74338 at 8091 on emulator-5554, with adb reverse for 8091, 3211 and 55433. The previous Metro also listens at 8090. Keep credentials outside the repository. Local only.

## Latest — M1 approved and synthetic daily API verified

18 November 2026. Owner said the changes were done nicely and asked to proceed. Recorded M1 approved for Relay 04's visual direction. This does not close the previously open TalkBack or full desktop F11 evidence items. No repeat visual review was requested.

Codex built the first executable B0/B1 backend slice in `apps/api`, with one PostgreSQL migration, private schema, restricted runtime role and owner row policies. Profile, bootstrap, paginated consent history and append-only audit, dated synthetic check-in, and Progress coverage are live locally. Generated `@rb/api-client` exposes only these routes. Root npm lockfile covers the product API/client. The earlier D0 workspace and its lockfile remain intact.

The clean migration, generated-client drift check, TypeScript build and integration suite passed. Tested anonymous/wrong-audience/expired tokens, profile revisions, concurrent consent and log replay, wrong-key payload conflicts, stale revisions, direct row isolation, append-only audit, consent cursor isolation, process restart and generated client over HTTP. Separate GoTrue smoke using two password sign-ins verified asymmetric JWKS, A/B isolation and Progress, refresh, logout and rejection of the revoked refresh token. Dependency audit found zero vulnerabilities after the Zod update.

Live handles: web Next 83120 at 3210, Expo Metro 95415 at 8090, emulator-5554. API session 10185 at loopback 3211. Docker `rhythm-biome-foundation-test` at loopback 55432 and `rhythm-biome-pilot-auth` at loopback 55433 on `rhythm-biome-pilot`. Verify handles before reuse. Key and synthetic password files are private, mode 0600, outside the repo in /tmp. Use the [pilot guide](../../../apps/api/README.md) to recreate. Local only, no new push or deployment.

[Relay 05](../../../relay/05_CLAUDE_TASK.md) is ready for the owner to pass to Claude. M2 still needs the Expo and web UI integration, secure native outbox, cross-client end-to-end and owner checks. Account lifecycle, approved consent, routines and batch sync remain follow-on work.

## Previous — Relay 04 running for owner review

Relay 04 source received. All typechecks, web/mobile lint and the Next production build passed. Opened the website in the in-app browser and Rhythm Biome D0 Home in Expo Go on emulator-5554. Live previews use Next session 83120 (port 3210) and Metro session 95415 (port 8090, adb reverse active). See [host review](../../../relay/04_CODEX_REVIEW.md) for screenshots and owner review steps. Both preview services are left running.

Production web build verified in local Chromium with a 390 → 1440 px live resize: 38 visible on left, 42 on right, six in lens, no horizontal overflow. Lower-page lanes animate and honor reduced motion. Actual desktop F11 remains for the owner. Old Metro stderr identifies the sheet warning as a stale accessibility focus target. Compact Home is visible on emulator. Relay 04 sheet interactions, large text and TalkBack still need device evidence.

B0 contract advanced in 18_OPENAPI.yaml: explicit null clears a display name, empty patches are rejected, stale revisions conflict, and account-level bootstrap actions can omit a resource ID. YAML and 13 focused assertions passed. Consent behavior, generated clients, authentication, migrations and the B1 round trip remain pending. M1 awaits the owner's explicit decision. Public GitHub remains at Relay 03.

## Previous — Relay 03 published and Relay 04 ready

Owner completed GitHub CLI login as SaswataBhattacharyya. Pushed the reviewed public snapshot to main and verified remote ref 117a3b7b075101f072f7b5c87536f25f4e9e05da via git ls-remote. The push uses the separate checkout in /tmp/rhythm-biome-relay03-publish. No private source assets, reference apps or local evidence were staged. No deployment.

Owner's manual checks passed for wriggle/activation, glass removal and native sheet. Fullscreen coverage, lower-homepage ambient motion, Android Home compactness and sheet focus/safe-area polish remain open. Source inspection confirmed a resize mismatch (canvas dimensions update but mover coordinates do not). The screenshot accessibility warning was truncated; no matching historical entry was found in the current emulator log scan. No frontend code changed in this pass.

Planning 34 and relay/04_CLAUDE_TASK.md define the next bounded UI work. Owner resumes Claude using relay/README.md. Codex verifies the returned source on host and brings M1 back to the owner. Backend B0/B1 remains at contract preflight pending the M1 gate. Earlier push-blocked entries below are historical.
 
## Historical — Relay 03 built and shown for M1 review

Relay 03 source received. Local TypeScript, lint and Next production build passed. Website restarted at port 3210 (session 55644); live hero and glass-free services visually inspected at 656px; static fallback has zero-height runway. Expo Go on emulator-5554 is connected to Metro 8090 and rendered the dark Log tab. See relay/03_CODEX_REVIEW.md and host screenshots. Physical-device frame pacing, TalkBack and standalone Android build remain pending.

Owner authorized a progress push to public SaswataBhattacharyya/rhytm_biome. Repository was empty; staged a curated design-lab snapshot and public progress notes. Keep private source reports, the original asset library, reference apps and local relay evidence in the workspace. M1 still awaits explicit approval. B0/B1 remain the first shared functional slice and have no running API yet.

## Historical — Relay 03 dispatch

Owner endorsed the five-stage direction and requested motion polish before M1. Updated planning 34 (WRIGGLE-01, CROSS-01, LIFE-01/02 and existing stage regression checks), M1 review steps in 33, the root entrypoints, and relay/03_CLAUDE_TASK.md. Scope is existing WebGL2 web scene polish. Claude remains frontend owner. No scene source changed in this pass, no direct Claude dispatch, and M1 remains open.

Relay 02 host follow-up recorded in relay/02_CODEX_REVIEW.md. Browser at 656px showed no horizontal overflow and confirmed placeholder loading, Back/Escape dismissal and Back focus return. Android Expo Go ran Home, knowledge sheet and system Back, and Reports empty state on emulator-5554. Screenshots are in design-lab/evidence/codex-host. Native TalkBack, font scale/edge-to-edge and standalone APK remain pending. Playwright MCP Chromium was blocked by snap capabilities; in-app browser supplied the browser evidence.

Local backend preflight found Node 22.23.1 and a reachable Docker 29.6.2 daemon. This workspace is a planning/specimen copy with no usable Git checkout discovered; no Supabase CLI on PATH, no production-shaped API/database/worker created. Preserve the M1 gate for production scaffold adoption. Start B0 with the existing bootstrap/profile/consent contracts, synthetic accounts, local migrations and owner-isolation verification. B1 first vertical proof is a native log through the shared API, retry and restart verification, and the same state on web Progress. Commerce and lab/report fixtures remain later phases.

Live handles at check: Next 79722 port3210, Metro 90478 port8090, AVD launcher 34066 with emulator-5554, Expo Go and reverse tcp:8090. Verify before resuming. Existing unrelated services untouched. User resumes Claude using relay/README.md and reports SOURCE_READY. Codex then rebuilds, tests the motion and hands the owner a guided M1 review.

---

## Historical — Relay 02 receipt

Relay 02 SOURCE_READY received (38-file write-back per Claude). Actual files inspected. Shared/web/mobile TypeScript and web/mobile lint pass on host. Actual Next production build passes (13 prerendered outputs); see relay/02_CODEX_REVIEW.md. No Relay 02 Android runtime, browser history/focus/performance acceptance yet. M1 unapproved; no next Claude dispatch.

Screenshot sparsity corresponds to old build: .next BUILD_ID timestamp 14:27; revised source timestamps ~16:12 Asia/Kolkata. A production next start does not hot-reload new source. Current-source features: denser field, roam, staged spread/1.35x enlargement, no final glass composite, knowledge fixtures/dialog/list and native sheet. New-source limits: narrow navbar excursion skipped, services not gated until after glass removal. Appendage flex exists; no burst/encounter/conjugation/predation state machine. User further behaviour/reveal-order clarification recorded at end of 34. Preserve playful concept with reviewed science labels and calm accessible controls.

Backend remains architecture/logical schema/API starter/design-time knowledge contract only: no executable API/worker/Supabase migrations or shared backend integration implemented. Planned stages remain B0 foundation→B1 logs→B2 commerce→B3 lab/report→B4 operations→B5 release. No percentage completion asserted.


## Latest — source received, revised realm / Relay 02 prepared

Original objective remains Claude web/Android frontends with Codex shared backend and local tests, phased owner gates. User confirmed subtle microbes across customer pages while forms/charts/checkout remain clear. Authoritative latest creative scope: 34_MICROBIAL_REALM_AND_KNOWLEDGE_CARDS.md; 29/25/31/AGENTS/CLAUDE reconciled. Four morphologies are not four instances. Fixed-scale rule retired for expansion then modest enlargement after glass passage. Accessible selectable knowledge placeholders planned now; real reviewed content/publishing later. Contracts and JSON example in contracts/, formally validated design-time only.

Claude 89-file D0 source received, its 01 result preserved. Host npm lockfile created; Expo RN aligned to 0.81.5. Next 15.5.29 production build and shared/web/mobile types pass. Minor JSX/type/lint fixes preserve visual design; final lint/types verified separately below. Actual Next IAB light/dark/menu/Escape/scroll checked; horizontal overflow found at 656px (691px document), assigned Relay 02. No full web QA/performance claim.

Actual Android source rendered in existing Expo Go: Home and Log screenshots inspected. Reopened existing AVD without wipe; it later exited cleanly, reason unknown. Reports/dark/keyboard/font-scale and standalone dev build remain unverified. No dedicated Android build toolchain ready (SDK platforms/build-tools absent). No app identity/release success claim. Dependency audit: 56 advisories (43 high/13 moderate) after alignment; machine output retained, supported-framework remediation pending before release. No force fix.

See relay/01_CODEX_REVIEW.md for actual evidence, commands, limits and changed files. relay/02_CLAUDE_TASK.md is ready for manual dispatch; relay/README.md contains exact prompt. No verified direct Claude interface. Claude may edit frontend source; Codex owns manifests/lockfile/contracts now. No simultaneous frontend editing after dispatch. SOURCE_READY never approves M1. Owner has not approved M1; next manual action is resume Claude with Relay 02, then return result for Codex tests and concrete review.

Live handles: Next server exec 41698 port3210, Metro63272 port8090. Emulator15298 ended exit0; verify handles before resuming. Existing unrelated3191/8081/8082 untouched. Host evidence in design-lab/evidence/codex-host. No production deployment, remote push, private report use/transmission or live provider action. Earlier sections below are historical.


## Current update — cloud authoring / host execution

Owner pasted Claude's blocker response: cloud session can transfer files but lacks host shell/npm/adb. This is a relayed self-report; no source/result files received. Relay 01 revision 2 now supports that session: Claude authors frontend code/config, Codex resolves dependency versions and lockfile, builds and runs browser/emulator tests. No plain-HTML substitute or invented evidence. Result statuses BLOCKED/PARTIAL_SOURCE/SOURCE_READY are accepted and never auto-advance a gate. See relay/01_BLOCKER_REPORTED.md and current relay/README.md.

Codex host registry preflight: sandbox npm failed EAI_AGAIN; approved host npm lookup succeeded (Next 16.4.6 metadata; not a pinned choice). No install/build yet. Native emulator reachability is established from prior check, not app validation. No running task/server created. Next required action: send revised relay prompt to Claude, then return source files or source-only ZIP. No direct Claude control/automatic dispatch established. M1 remains unapproved.

Earlier sections below are historical where they still require Local Code exclusively.

## Active relay update (supersedes prior planning-only scope)

Owner now authorizes local Claude/Codex collaboration, implementation within phased scope, browser/Android tests, and explicit owner review milestones. Read 33 and relay/README.md. Relay 01 is prepared with D0 task, exclusive design-lab write scope, synthetic fixture expectations and owner gates M0–M4. No result or running Claude job has been verified.

Access checks: Claude Desktop installed; no standalone claude on PATH; CUA exposes browsers but no native apps; no Claude connector found. Therefore owner must start a Local Code session on this exact workspace and tell Codex when the result is ready. Do not pretend there is an automatic watcher/dispatch. User action requested through an asynchronous question; dependent Claude work waits.

Android: host ADB successfully sees emulator-5554 sdk_gphone64_arm64; sandbox ADB listener startup fails, host escalation approved. No device wipe/reset or app installation performed in this relay setup. No current test server/job started.

Next: owner dispatches relay/01_CLAUDE_TASK.md in Local Code; Claude writes relay/01_CLAUDE_RESULT.md; Codex reviews actual files and browser/emulator evidence; provide verified preview/manual steps; stop for explicit M1 approval. No production deployment/live integration authorized. Previous v0.5 ZIP remains a planning snapshot, not the active relay packet.

---

The following records the previous planning review.

## Objective and authority

Prepare a coherent phased plan for Rhythm Biome website and Android app. Claude designs/builds both frontends, including admin frontend as needed; Codex owns shared backend, contracts and integration support. Preserve the owner's microscope concept, existing branding and scientific/commerce safeguards. No frontend implementation requested from Codex in this review.

Read root START_HERE.md and CLAUDE.md, pack AGENTS.md, then 29 (visual authority), 30 (phase/ownership authority), 31 (copyable prompt), 32 (review evidence). Files 01–28 retain domain detail except where explicitly superseded. Original ZIPs unchanged. Extracted folder name stays v0.4; refinement is v0.5.

## Completed

- Reviewed local plans, supplied branding and prototype reference sources; reconciled tab order, themes, lens behavior, asset availability and D0 versus vertical-slice delivery.
- Created 29–32, proposed machine-readable tokens, contrast checks, current reuse/asset records and Claude instructions.
- Browser inspection: Clovia catalogue/variant sheet; Duo dashboard/practice preview. Native emulator reachable; original Duo exercise observed. Local Clovia native launch stalled at Expo spinner.
- API text inventory: 58 paths / 68 operations; contract gaps recorded, no formal schema validation.
- Local Markdown links, token palette consistency and handoff archive content checked at closeout; see verification entry below.

## Pending / next action

1. Owner opens this workspace in Claude Code and uses 31. Nothing has been sent to Claude automatically.
2. Claude completes D0: web microscope + service panels/navbar, native Home/Log/Report specimen, light/dark, responsive/reduced-motion/fallback states, synthetic data, recorded browser/emulator evidence. Review before propagating visual system.
3. Codex completes R0 implementation prerequisites and shared foundation/contracts; integrate approved frontend per 30. Full core includes F01–F15; basic logs may precede commerce, full report comparisons require report pipeline. No delivery dates promised.
4. Pin repository revisions, choose compatible tool versions and lockfile, formally validate/expand OpenAPI per slice, then build/retest. Missing source does not block clean implementation.

## Blockers and limits

- Native local reference did not load; no Rhythm Biome app exists to validate. Fresh isolated dev-build setup required, not repair of unrelated prototypes.
- Remote source access/pins, final product/clinical fixtures, policies, provider accounts and production approvals remain unresolved. Safe synthetic design work can proceed.
- Planning review is not clinical/legal/security approval. Real report PDFs remain private source assets and are excluded from portable archive.

## Permissions and live processes

Authorized: local review, planning edits, reference inspection, handoff preparation. No external messaging, Claude upload, live transactions or deployment performed.

Existing unrelated servers 3191/8081/8082 were left running. Review-only Clovia static server on 3194 was started by Codex (exec session 77106) and stopped at closeout. Temporary in-app browser tabs may show local reference pages; they are not a deployed Rhythm Biome product. Emulator remains running; do not reset or wipe it. No continuing job is required for this handoff.

## Verification closeout

Passed: 40 Markdown files checked, 213 local links resolve; token JSON parses; all six report palettes exactly match supplied JSON; all six master colors match logo rules; eight proposed body/action role pairs exceed 4.5:1. OpenAPI text inventory confirms 58 paths / 68 operations (not formal schema validation). Documentation archive integrity and extension allowlist checked. Native loading-state capture retained. No Rhythm Biome runtime tests applicable yet.

## Final verification for Relay 02 dispatch

Final shared/web/mobile typecheck and web/mobile lint all exit 0, no warnings after minimal fixes. OpenAPI addendum and schema negative checks pass; 18 copied assets match byte-for-byte; local Markdown link targets checked with no missing targets. The core 18 starter is still not formally validated/expanded. No new-brief visual implementation yet.

Preview refresh: stopped our old Next session41698 and started verified Relay02 build in session63467 on port3210. Reloaded the existing IAB tab; new Meet the microbes link and denser field/control-edge skimmers visibly present at 656px. Screenshot design-lab/evidence/codex-host/relay02-current-656.png. This is an initial appearance check, not full interaction/scroll/native acceptance. Backend and new encounter behaviour remain unimplemented.

## Relay 03 checkpoint closeout

Prepared and verified local commit 117a3b7b075101f072f7b5c87536f25f4e9e05da and /tmp/rhythm-biome-relay03.bundle. Public GitHub push is blocked by missing local Git credentials and a connector 403. No remote write was verified. Next owner actions are to review the running specimen for M1 and enable repository write access so Codex can push the staged snapshot. B0 contract preflight is recorded in PLAN_REFINED.md.

## Private staging preparation — 2026-11-27

The API has a synthetic staging profile for managed Supabase Auth and certificate-verified PostgreSQL. It binds to the host-assigned port, limits browser CORS to the configured HTTPS origin, exposes a liveness route, and retains the restricted database role check. Web and native use the same hosted Auth adapter and its publishable key. The default local profile continues to bind on loopback. See the [API staging runbook](../../../apps/api/README.md#private-staging-setup).

Verified against a disposable PostgreSQL 17 instance with all migrations and synthetic catalogue data. All eight API tests passed. The real staging API process started with the trusted certificate, rejected the untrusted certificate, returned a healthy liveness response, served the configured CORS origin and returned 401 for signed-out account reads. An injected transport checked hosted Auth headers and invalid configuration handling. Web and native type-check and lint passed. The Next production build passed and warned about workspace root inference from the two lockfiles. Verify file tracing on the target host.

The connected Supabase account exposed no projects. Managed migrations, HTTPS ingress, real hosted sign-in and checks on Android and iOS remain pending. The disposable API and database were stopped. No deployment or payment was made.

The next bounded milestone is a private reviewer deployment with synthetic sign-in, catalogue, cart, delivery quote and sandbox order, with a verified return path on web and Android. Follow with Razorpay test-mode confirmation, failure and reconciliation before enabling any live payment. A paid pilot also needs merchant and settlement verification, production Auth and data controls, backup restore and an end-to-end kit and report workflow. UI polish and later features can proceed independently of staging.

### Local reviewer launch verification

The bounded goal is a private synthetic staging review through sandbox order and return navigation. Keep live payments and production rollout for separate milestones. Local setup and public synthetic credentials are in the [preview runbook](../../../design-lab/README.md#run-the-local-preview).

Next development server remains running on port 3210 (exec session 27954). Chromium verified synthetic sign-in to Dashboard and cancel back to a test. The installed Android preview on emulator-5554 opened the fixture sign-in route, accepted the same demo credentials and showed signed-in settings. The emulator and app remain running. This check used the installed preview build and did not rebuild it.

The hosted milestone remains pending. It needs the approved staging hostname and access to an isolated managed Supabase project.

### 2026-12-10: debug logging and kit finder Back (commit 9b64227, Claude)

- Implemented: shared debug logger with personal-data removal (`design-lab/shared/src/debug`, 5 node:test checks pass), mobile auto-logging (screens, API, errors, start-up, perf over budget, kit finder/check-in/cart ids), Settings → Reviewer tools → Debug logging, local collector `design-lab/tools/debug-collector.mjs`.
- Measured: store release bundle contains no logger strings, no redaction code and no debug network rule; debug preview APK (`EXPO_PUBLIC_RB_DEBUG=1`) delivered live logs from emulator-5554 to the collector.
- Measured on emulator-5554: kit finder Android Back steps Question 2 → 1 → intro → Home both from the Home card and from the cold link `rhythmbiome-d0://kit-finder`. iPhone swipe uses the same `usePreventRemove` path but is untested until the Mac.
- Not done: website `?debug=1` wiring, API-side request ids, logo loader, dark mode / large text / TalkBack checks.

## 2026-12-10 · Round D: profile addresses, pickers, app parity (Claude)

Implemented (commits e9d698a and the follow-up app-fix commit on design/premium-b-scroll):
- Web: searchable country/state pickers (SearchSelect) replace native selects; the State select closing on click is fixed; the full ISO country list is used. Saved addresses live in Profile as Home/Work/Other tabs with + to add; the name and mobile number come from the profile; the cart auto-selects the first address. /account/addresses redirects to /account/profile#addresses.
- Shared: COUNTRY_NAMES, IN_STATES and AVATAR_PRESETS moved to @rb-lab/shared.
- App: the cart is the checkout (address chips, items with qty, discount code, GST-inclusive totals, terms, Pay with a test payment sheet); /checkout redirects to /cart. Profile has an avatar, personal details, searchable pickers and the address book (AsyncStorage preview store). The header shows the avatar, and the cart icon hops or shakes. The Shop filter is an equal-width segmented control. "Sandbox" wording is removed from the order screens; the cart reloads itself after sign-in.

Measured:
- Local web build: flow.cjs passed 8/8 (sign in, profile save, address add, add to cart, checkout total + coupon, orders tabs, settings, admin coupons), with 0 page errors.
- Android release APK on emulator-5554, checked by hand: Shop filters fit; profile save; State picker selects in one tap; address saved with the profile phone; after an app restart the cart fills the address and phone; WELCOME10 → ₹2,348; test payment success → "Order placed" RB-xxxxxxxx.

Not done: the production Vercel deploy of this round was blocked by the session's permission check and is waiting on the owner.

## Round E (2026-12-10) — website kit finder; app chat, account, header and menu parity

- Implemented (web): Home "Find where to start" gains a "Not sure where to start?" card that drops in and bounces when scrolled into view (off with reduced motion / paused motion). "Find my kit" opens a dialog running the shared KIT_FINDER_V0 flow (intro → questions → safety → result) with placeholder SVG doodles per question that change on each option pick, and slide transitions between questions. Result links to the journey/product with its card photo.
- Implemented (app): floating Chat with us button (logo, bottom right, above the tab bar) on the same kinds of screens as the website, opening the support sheet; header now logo · cart · profile picture or Sign in · menu (right); menu slides from the right with the website's groups (Shop, Learn incl. Chat with us, Your account, Display) and a signed-in picture/name row; Account tab uses the website's menu (Your care: Orders & deliveries, Kits & samples, Reports, Progress & retests, Daily log; Your account: Profile, Settings, Privacy & consent, Help & Support; Sign out); new Privacy & consent screen; profile photo upload via expo-image-picker (square crop, stored locally as a preview), with avatars as the alternative.
- Measured: web tsc pass; local Playwright kit-finder run at 1280 and 390 wide reached the result with no page errors. App tsc pass; release APK on emulator: header, menu (signed out and in), chat sheet, account list, privacy screen, photo pick → crop → saved and shown in header/menu/account.
- Placeholder: the doodles are interim art to be replaced with the owner's hand-drawn illustrations.
- Round E follow-up (app): Home kit-finder card now falls, lands with a jelly squash/stretch, doodle pops, button wiggles, bubbles drift (starts once Home has settled and the card is on screen; off with paused/reduced motion). Kit finder shows the website's placeholder doodles (react-native-svg port in src/components/kitDoodles.tsx), which pop with a ring of dots on each pick; single-choice answers wait 0.7 s so the change is visible, and stages slide in from the side. Measured on emulator via screen recording frames and screenshots. Website deploy verified live; the stray "design-lab" Vercel project no longer serves.

## Expo SDK 58 upgrade (2026-12-11, branch design/expo-58) — needed for Xcode 27 / App Store from April 2027

- Implemented: Expo 54.0 → 58.1.2, React Native 0.81.5 → 0.88.2, React 19.1 → 19.3 (web aligned to React 19.3 so the npm workspace has one React; root `overrides` pin react/react-native/reanimated/worklets; lockfile regenerated; web keeps eslint-plugin-react-hooks 5.2.0). Code: core-component ref types (src/types/refs.ts), navigation hooks/theme now imported from expo-router (SDK 58 bundles its own navigation; importing @react-navigation/native crashed at start), StyleSheet.absoluteFillObject → absoluteFill, NavigationBar.setStyle, android.edgeToEdgeEnabled removed (always on). app.json: image-picker photo permission text; camera, microphone and Face ID permissions removed.
- Measured: expo-doctor 20/20; typecheck (shared/web/mobile) pass; web build + flow.cjs 8/8 + kit finder pass; Android release APK (arm64 test build) 34.6 MB (was 46 MB), minSdk 24 (Android 7.0), targetSdk 36; emulator walkthrough of Home, Solutions, Shop, Log, Account, sign-in, profile (saved photo kept), cart, menu, kit finder: no crashes, same look. iOS project generated on Linux (no build): deployment target iOS 16.4, SceneDelegate present.
- Not done: iOS build/run (needs the Mac: `npx expo run:ios` or open ios/*.xcworkspace after `pod install`); expo-dev-client still bundled in release builds.
- Note: the fixture sign-in keeps tokens in memory, so a cold restart shows "Your session ended" (unchanged by the upgrade).
