# 36 — Product galleries, help and Admin Hub visibility

Owner direction, 19 November 2026. Extends the [storefront and account plan](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md). Keep the existing Rhythm Biome microscope sequence, navigation behavior, brand assets, light/dark themes and report accents. Use the reference sites for functional patterns with Rhythm Biome’s own composition, imagery, motion and copy.

## Reference findings

- The local BugSpeaks [gut test detail](http://127.0.0.1:3000/projects/bugspeak-a93830d5/website-package/test/gut-microbiome-test/index.html) emphasizes kit scope, inclusions and a step-by-step collection journey. The [product detail](http://127.0.0.1:3000/projects/bugspeak-a93830d5/website-package/product/rychbiome-indus-capsules/index.html) emphasizes media, format/size, price and a purchase action, with benefits and ingredient information lower down. The captured product markup contains a direct WhatsApp link and a separate embedded “Ask BugSpeaks” launcher. External chat and messaging were not exercised.
- Sol Rasa's [collection card](https://github.com/SaswataBhattacharyya/sol_rasa/blob/ea5d421ff1e58a4ed5a47c564019a7e3b4d89913/src/components/CollectionCard.tsx) exposes a gallery in its hover/focus panel. A two-second interval advances the image index even while the panel is closed. The regular [browse card](https://github.com/SaswataBhattacharyya/sol_rasa/blob/ea5d421ff1e58a4ed5a47c564019a7e3b4d89913/src/components/ProductCard.tsx) renders a single image with hover zoom. The [detail gallery](https://github.com/SaswataBhattacharyya/sol_rasa/blob/ea5d421ff1e58a4ed5a47c564019a7e3b4d89913/src/components/ImageCarousel.tsx) uses manual image selection, previous/next and thumbnails. These are source observations at the linked revision.
- Sol Rasa's [Admin Hub](https://github.com/SaswataBhattacharyya/sol_rasa/blob/ea5d421ff1e58a4ed5a47c564019a7e3b4d89913/src/pages/AdminHub.tsx) groups catalogue, collections, orders, returns, analytics, payments and delivery with publishing status. Carry forward its operational coverage and feedback, using separate Rhythm Biome route modules and the shared API. Keep the additional lab, report review, questionnaire, support, notification and access-control capabilities in [19](19_WEB_ADMIN_AND_PORTALS.md).

## Customer experience

| Area | Rhythm Biome behavior |
| --- | --- |
| Test family and detail | Show each kit with an image on its listing card and detail page. Keep the Android list compact with a thumbnail beside the name and price. Use original Rhythm Biome kit imagery, descriptive alt text and the existing branded fallback if media is absent. The detail includes scope, specimen, eligibility, kit contents, collection and return steps, turnaround, and approved sample-report or FAQ sections where available. Put **Add to cart** beside the price when sandbox purchasing is enabled. Use the same content order on web and Android, adapted to screen width. |
| Product cards | Show a cover by default. With two or more images, the media starts a short crossfade sequence after intentional mouse hover. Run only the hovered card in the foreground. Stop on leaving, scrolling it out of view, opening a dialog, leaving the route or pausing motion. Reset to the cover on the next entry. Reserve the media aspect ratio so prices and links stay still. |
| Product detail | Every published product has a directly reachable `/products/[slug]` web page and equivalent native detail. Use a manual gallery with swipe/tap on touch and accessible next/previous or thumbnails on web. Keep format/size, availability and displayed price tied to the selected variant. Put approved usage, ingredients and safety information within reach. Back restores the originating browse context. A missing image uses the branded fallback and a single image needs no carousel. |
| Transitions | Try a restrained crossfade for gallery changes and a small reveal for catalogue sections. Keep navigation and purchases immediate, and preserve link focus, scroll restoration and readable content before or without animation. Respect Pause and reduced motion. On touch and keyboard provide deliberate gallery navigation instead of autoplay. |
| WhatsApp | Put “Chat on WhatsApp” in the Help surface and allow a separately configurable shortcut on eligible public pages. Open the approved Rhythm Biome business destination only after a user click, with a generic greeting at most. Keep test names, order IDs, report values and health details out of deep links. The user-initiated link is independent of opt-in outbound notifications in [06](06_AI_LOGGING_AND_NOTIFICATIONS.md). |
| On-site chat | One Help launcher opens AI chat, FAQs, human support and tickets per [37](37_SUPPORT_CHAT_AND_TICKETS.md). No auto-opening. Provide keyboard dismissal, focus return and a normal Help/Contact route. Keep the launcher clear of mobile tabs, checkout buttons, dialogs and system safe areas. |

Use a single reusable product media behavior and progressively load images. Verify rapid hover between cards, unmount cleanup, reduced motion, missing images, keyboard, touch, deep links and responsive wrapping. The current empty-media fixture remains the fallback case. Use original synthetic media for an additional multi-image preview, with descriptive alternatives and no reused reference assets. Start with a Help preview using approved or marked synthetic FAQs and an in-app support destination. Activate the external shortcut only after the owner provides its business destination.

## Experts, testimonials and ratings

The captured BugSpeaks home includes “What Experts Say,” a team teaser, science and company milestones, and quiz and newsletter entry points. Its Experts page lists practitioners and partner organizations. About has a team section and timeline. Sampled test and product pages use education, FAQs and recommendation sections. The local third-party reviews widget did not start in the earlier walkthrough, so its live rating behavior remains unverified. Use the observed page roles with Rhythm Biome’s content, imagery, branding and motion.

| Module | Placement and content | Visibility key |
| --- | --- | --- |
| Experts | A homepage preview leads to a dedicated Experts directory. Cards show a photo or branded fallback, name, role and short bio. Full bios can include approved credentials and affiliations. Educational expert quotes can appear here when approved. | `home.experts`, `experts.directory` |
| Testimonials | A homepage section uses short excerpts with attribution and a full reading view. Keep expert commentary, customer testimony and any clinical claims distinct. Publish only approved quotes with permission. | `home.testimonials` |
| Ratings and reviews | Product detail shows the approved average and count when reviews exist, with short review previews and full reading views. Use a clear empty state when there are no reviews. Later link eligible order-item reviews from the dashboard with ownership, reminder and moderation rules in [35](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md). | `product.ratings_reviews` |

Match card size within each group at the same breakpoint. Reserve consistent media and text space, limit excerpts to a few lines with an ellipsis when truncated, and align **Read more** actions. Provide the full copy on a detail view or in an accessible dialog without expanding one card inside the row. Let cards grow or reflow at larger text sizes. Keep titles and rating labels readable on both themes.

Use a short fade with a small offset when a group enters view and a short crossfade or slide for manual paging. Keep the existing microscope and service reveal timing. Show content immediately in Pause and reduced-motion modes, and keep keyboard and touch controls usable throughout. Skip prev/next when all cards fit.

Relay 08 uses explicitly synthetic profiles, quotes and sample ratings in an isolated read-only preview. Later publication needs approved expert data and quotes, moderated reviews, and verified counts computed from eligible published reviews. Add these keys to the Admin Hub registry when the publishing contract is connected. Hiding a section removes its layout footprint. Disabling the Experts capability separately controls its directory route and links.

## Admin Hub → Catalogue

The Admin Hub is a private, permission-controlled web console for staff. Its **Products**, **Tests** and **Kits** pages manage records through the backend that feeds the public website and Android app.

Relay 14 starts with three publisher-only inventory pages backed by the shared API. The Kits inventory initially reads the pilot kit offer embedded in each test. Independent kit records and the create, publish, hide and archive actions follow with the corresponding write contract.

Sol Rasa’s Products editor provides the reference workflow: open the product list, select an item to edit or choose **New product**, update details and media, then **Save and publish**. It also has a confirmation before deletion and shows publishing progress. Apply that list-to-editor workflow to all three Rhythm Biome pages. Keep each page searchable and filterable by status, with Back to Hub and Cancel available.

- **Add or edit:** Create a record, save a draft or preview it, then publish through the shared API. Show saved and storefront publication status separately so a queued or failed change is clear.
- **Hide or show:** Temporarily remove or restore a record through an explicit visibility control on its row and editor. Show the effect on related tests, kits and products before saving.
- **Remove:** Confirm removal with the record name and affected links. Allow unused drafts to be deleted. Archive previously published or referenced records so they leave the storefront while orders, test registrations, fulfillment and reports retain their history. Show the archived state to staff.

| Page | Owns |
| --- | --- |
| Tests | Public test name, images, description, labelled feature icons, how it works, sample PDF, associated report family and eligible kit links. |
| Kits | Purchasable kit SKUs, links to their test, contents, price, stock and availability, dispatch and sample-return setup. |
| Products | Standalone product details, variants/SKUs, media, price, inventory, availability and optional related-test links. |

Offer independent publication and visibility controls for each Test, Kit and Product. The section checklist below still controls presentation blocks. Hiding a test removes its catalogue entry and blocks new purchases of its linked kits through that test. Hiding a kit removes the option from the test; when no purchasable kit remains, a published test can show its information with a clear unavailable state. Hiding a product removes it from browse and recommendations. Revalidate purchase eligibility on the server at cart and checkout, explain any affected cart line, and keep existing orders, test registration, fulfillment and reports accessible to their authorized customers. Verify independent hide and restore on web and Android, including direct links and a cart opened before publication changed.

## Admin Hub → Content → Section visibility

Register the web footer map (`footer.location_map`), general feedback link (`footer.rate_us`), and individual social links (`footer.instagram`, `footer.facebook`, `footer.linkedin`, `footer.whatsapp`). In the corresponding site settings, let authorized editors enter approved business URLs and choose an approved public storefront or headquarters address for the map. Render a social icon with an accessible name only after its destination is published and its switch is on. Keep the map hidden by default. A hidden map leaves no space and loads no map provider.

Keep `home.experts` and the public Experts directory hidden by default. Show the Experts menu link only when the public directory is enabled and published. Keep professional applications and any future delivery staff onboarding behind separate off-by-default capability controls in the Admin Hub. Staff previews use authorized accounts. Publishing the expert showcase does not enable applications or booking.

Add a protected page at `/admin/content/layouts/visibility` under the existing layout editor. Give the owner a searchable checklist grouped by screen and platform with each section’s name, where it appears, and its published state. Label the column **Hide section** so checking a box clearly means it will be hidden. Web and Android share the default. Preview the resulting screen before saving, with clear scope and an unsaved-change indicator. Examples: homepage featured packages, product description, dashboard recent orders, public WhatsApp shortcut and chat launcher.

**Save changes** applies the edited set as one published layout revision for a user with publish permission. Editors without that permission can save a draft for approval. Keep existing approval rules for regulated or mandatory content. Record actor, target screens/platforms, before/after settings and timestamp. Show the applied version only after the server confirms the commit. Refresh web and app caches through the published layout/version mechanism without rebuilding either client. Preserve the last-known-good version if a request fails.

Codex will define the admin read/write/draft/publish contract before implementation, reusing the versioned public layout read in [18](18_OPENAPI.yaml). Validate the stable section registry, submitted keys, scope and revision on the server. Use optimistic revision checks and retry-safe publish semantics. A stale save shows the newer version and keeps the editor’s changes for review instead of overwriting. Rollback republishes a prior selection as a new audited revision. Route capability settings and backend authorization stay independent of visibility checkboxes. Essential consent, checkout disclosure and accessible support/privacy paths are governed by the rules in [35](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md).

Acceptance in the sandbox:

1. Hide two independent sections, save once, and verify the same published version after a refresh on web and Android. Hidden content leaves no empty heading or space. Restore one section without affecting the other.
2. Reopen Admin and verify persisted switches. A stale or unauthorized save changes nothing. A lost acknowledgement can be retried without duplicate revisions. Rollback restores the prior settings and records a new audit entry.
3. Turn off the Help launcher while leaving normal Contact reachable. Switch off the optional WhatsApp shortcut independently. Disabled external capabilities do not initialize a provider or consume any customer data.

## Publishing to the website and app

The website’s Admin Hub is the editing surface. The shared backend is the source of published content and catalogue data for the website and app. One approved publish applies to both by default. Web-only placements such as the website footer can be scoped explicitly. Prices, stock, order updates and payments use their existing authoritative domain APIs.

1. **Save, preview, publish.** Keep draft changes private. On approval, persist one immutable published revision and a durable change event together. Include the revision identifier and affected content groups in the update signal. Retry delivery safely and ignore stale or duplicate signals.
2. **Refresh both clients.** Invalidate affected web caches after publication. An online, open Android app receives a lightweight version change signal and re-fetches affected views. It also checks the revision on launch and resume, and uses a bounded foreground recheck if the signal is missed. After a connection loss, fetch the current published revision on reconnect and replace the cached content only after a successful read. Keep the last usable public content available offline. Neither platform needs a new deployment for data and content changes supported by its current UI.
3. **Keep publication reliable.** Show draft, published revision, and failed or pending delivery status where observable. Rollback publishes a new revision with the previous settings. Revalidate kit and product visibility, availability and price server-side before checkout. Customer-specific changes use scoped refresh and authorized reads. Publishing a catalogue update does not send a customer notification by default.
4. **Handle client compatibility.** Publish only compatible content to a client. When a layout or capability needs a newer app build, use its minimum version and supported fallback. Native code changes follow the app release process.

Verify on the website and an already-open Android emulator: add, hide and restore a test, kit or product; change a supported layout or gallery; publish while Android is offline and reconnect; roll back; check a stale cart and an existing order. Record the observed public revision and propagation time on both platforms, confirm that drafts remain private, and exercise retry after failed publication.

## Sequence and ownership

- **Relay 07, B2/F04:** Claude builds original test/product browse and detail, hover preview, the manual detail gallery and the first two visibility keys using the supplied fixture boundary. Codex owns seed, read contracts and browser/emulator verification.
- **Relay 08:** Claude builds the website trust sections for visual review while Codex prepares media, cart, order and sandbox payment contracts.
- **B2 visibility slice:** Claude builds the protected visibility screen and catalogue publishing UI after Codex agrees the contract. Codex implements validation, versioning, role checks, audit, publication and cross-client cache behavior. Pilot with the existing two description keys before registering other sections.
- **Account/support slice:** Add the Help launcher, AI answers, human handoff, tickets and optional WhatsApp link in the sequence defined in [37](37_SUPPORT_CHAT_AND_TICKETS.md). Preserve the account dashboard, analytics, orders and review reminders from [35](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md). Decide business destination and live provider activation at their release step.
