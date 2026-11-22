# Navigation review — Relay 10 baseline

Check the ability to leave every route without a purchase, form submission or sign-in. Use the [ongoing navigation checklist](../Rhythm_Biome_Codex_Planning_Pack_v0.4/33_RELAY_AND_USER_REVIEW_GATES.md#navigation-acceptance-for-every-new-or-changed-page) when adding or changing a destination. The [Relay 11 host review](11_CODEX_REVIEW.md) extends this baseline to orders. The [Relay 12 host review](12_CODEX_REVIEW.md) covers the storefront, sample viewer and signed-in Account paths. The [Relay 13 host review](13_CODEX_REVIEW.md) checks exits and sign-in return for the staff visibility editor.

## Explicit website return links — 22 November 2026

Chromium passed 27 direct-entry return checks at each of 390 and 1440 px in the [connected preview](http://localhost:3213/). Each check opened a fresh tab, located the visible return link and clicked through to its destination.

| Entry | Verified return |
| --- | --- |
| Tests, Products and Dashboard | Back to home above the page content |
| Test detail, report sample and product detail | All tests, back to the parent test, and All products respectively. Invalid catalogue links also returned to their lists. |
| Daily log, Progress, Reports, Your tests and order history | Back to Dashboard above the account navigation |
| Direct order detail | Back to Your orders, including before sign-in |
| Checkout and cart | Back to cart, then Continue shopping to Tests |
| Sign-in | Cancel sign-in returned Home or to Checkout when opened with that return destination. |
| Experts, Rate us and an unknown page | Explicit links returned Home. Both available and hidden Experts entries were covered. |
| Admin Hub, Visibility and unknown admin page | Exit Admin Hub returned Home. Both child pages also returned to the Admin Hub. |

Browser Back returned from test and product details to their originating lists at both widths. On the connected synthetic account, the visible links returned from Daily log and Your orders to the Dashboard after sign-in. The production build passed. This pass covered the website.

## Website

Connected Chromium passed at 390 and 1440 px. The check used the [local pilot](http://localhost:3210) and a synthetic account for the signed-in cases.

| Entry or page | Verified return |
| --- | --- |
| Home, How it works and FAQ | Browser Back returned from the anchors to Home. Escape closed Menu or Display. Browser Back and Escape closed a knowledge card and returned to the page. Browser Back restored focus to its opener. |
| Tests and Products | Site logo returned Home. From the list, opening a detail and using browser Back returned to that list. The visible All tests or All products control worked from both ordinary entry and a direct URL. Unknown detail URLs offered the appropriate catalogue link. |
| Cart and checkout | The cart’s Continue shopping link opened Tests. Checkout’s Back to cart worked with and without sign-in. Browser Back from the signed-in checkout returned to the cart. |
| Sign in | Cancel worked from direct sign-in, Cart and Product. Cancelling from Product cleared the saved purchase intent. Successful sign-in returned to Cart, and browser Back skipped the completed sign-in form. |
| Daily log, Progress and Reports | Each returned Home through the logo. From Daily log, View your progress opened Progress and browser Back returned to the log. |
| Experts | Site logo returned Home. Escape closed Read more and restored focus to the opener. |
| Unknown page | The 404 screen linked to Home. |

## Android

Connected Expo Go on emulator-5554. The emulator used temporary reduced motion so UI Automator could read controls on screens with continuously animated art. The original animation settings were restored after testing.

| Ordinary journey | Verified return |
| --- | --- |
| Home → Cart → Checkout | Android Back returned to Cart. The native header Back returned from Cart to Home. |
| Explore → Tests or Products → Detail | Android Back from the kit and visible Back from the product returned to the original Explore section without requiring a purchase. |
| Explore → Microbe card | Android Back closed the sheet and returned to the knowledge list. |
| Log → Progress | Android Back returned to the last visited tab, Log. |
| Reports → Explore tests | The action opened Tests. Android Back returned to Reports. |
| Reports → Profile and display | The native header Back returned to Reports. |
| Reports → Sample report | Android Back returned to the sample report list state. |

| Fresh app link | Verified return |
| --- | --- |
| Product detail | Back to Products opened Explore with Products selected. |
| Unavailable test | Android Back opened Explore with Tests selected. |
| Sample report and unavailable report | Android Back and the unavailable state’s Back to Reports button both reached Reports. |
| Profile and display | Visible Back opened Home. |
| Cart and checkout | Visible Back on Cart opened Explore → Tests. Android Back from Checkout opened Cart. |
| Sign in | Visible Back opened Home. |
| Reviewer Log | Back to Log opened the Log tab. |
| Progress | Android Back opened Home. |
| Unknown page | Go to Home opened Home. |

Workspace typecheck, web and Android lint, and the connected Next production build passed. The Google and recovery flows remain reviewer previews, and this pass used the connected email/password pilot. Relay 11 order pages were outside the tested build.
