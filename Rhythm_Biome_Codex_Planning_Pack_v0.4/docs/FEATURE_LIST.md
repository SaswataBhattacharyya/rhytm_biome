# Rhythm Biome feature list

**Status as of 29 November 2026.** **Pilot** means available in a local or sandbox build using synthetic data. **Partial** means a preview or limited workflow exists and the remaining work is listed. **Planned** means the customer or staff workflow still needs to be delivered.

## Website

| Feature | Status |
| --- | --- |
| Interactive magnifying-glass homepage with roaming microbes, directional cursor escape, a scroll-through reveal, and clickable “Did you know?” cards. Light, Dark and System themes, Pause and reduced-motion support. | Pilot. Knowledge cards use sample content. |
| Navbar with Tests, Products, Book a kit, Sign in or Account, and Menu. Home includes Explore tests, Shop products, How it works and FAQs. | Pilot |
| Tests and Products catalogues with individual detail pages. Product card hover galleries and manually controlled detail galleries. | Pilot. Owner-approved copy, media and publication are still needed. |
| Experts, testimonials, product ratings and reviews, and general Rate us feedback. | Partial. Sample trust sections and Rate us page exist. Experts starts hidden. Eligible-order reviews, reminders and moderation are planned. |
| About us, Science, Blog and guides. Configurable Instagram, Facebook, LinkedIn and WhatsApp links, plus an optional store or headquarters map. | Planned expansion. The map starts hidden. |
| Search-friendly public catalogue and useful, answerable FAQ pages. | Partial. Public web search foundations exist. Approved editorial content and production indexing checks are pending. |

## Android and iOS app

For device verification, store distribution and the installable website, see the [post-MVP cross-platform plan](../38_CROSS_PLATFORM_RELEASE_AND_WEB_APP.md).

| Feature | Status |
| --- | --- |
| Compact Home and five tabs for Home, Explore, Log, Reports and Progress. Account opens from the profile button. | Pilot. Android emulator verified for key journeys. The iOS JavaScript export passed and an installed iPhone build remains to be tested. |
| Explore sections for Tests, Products and Learn, with detail screens and return paths. | Pilot |
| Branded cold-start animation, test intros and vector microbe loader. Theme and reduced-motion settings. | Pilot. Test intros can be previewed with synthetic entries. |
| Daily mood check-ins, previous-day entry, secure on-device queue, reconnect sync, and conflict resolution with **Keep my edit** or **Use the account version**. | Pilot. Web Progress can read check-in coverage. Web check-in entry, broader routines and trend analytics are planned. |
| Notifications for order, test and report milestones, check-in reminders and review prompts. | Planned |

## Shared customer features

| Feature | Status |
| --- | --- |
| Six report-aligned test families: Gut, Skin, Vaginal, Infant, Pet and Protein. **Book a kit → Tests → Test details → Add kit to cart** when the linked kit is published and available. | Partial. The six families appear in the catalogue preview. Availability is managed per test and kit. Approved kit instructions, images and public sample-report PDFs remain content and publishing work. |
| **Products → Product details → Choose a variant → Add to cart**. Cart supports quantity changes, removal and estimated totals. | Pilot |
| Checkout with saved addresses, PIN-code serviceability, delivery quote, price and stock checks, and safe retry when a response is lost. Order history and order detail are available on both platforms. | Pilot. The local delivery policy and orders are synthetic. |
| Razorpay hosted payment flow and payment status recovery. | Partial. Sandbox support exists. Merchant activation, signed webhook verification, reconciliation, refunds and live settlement remain pending. |
| Account with Your orders, Your tests, Reports, Daily log and Progress. Email/password sign-in with a show/hide control. | Pilot. Google sign-in and email-code password recovery need production wiring and verification. |
| Your tests checklist: register kit, complete questionnaire, follow collection instructions, and track sample return and lab status. Reports appear after review with a private PDF download. | Partial. Account pages and synthetic report layouts exist. Registration, lab intake, release and private PDF access need to be connected. |
| Help and FAQs, AI answers grounded in approved content and current catalogue data, human handoff, ticket history and a separate WhatsApp support shortcut. | Planned beyond the existing public FAQ. Typed chat comes first. Voice input and report-aware assistance are later. |
| Packages and offers, including explicit kit or product inclusions and eligible promotions. | Planned |

## Web Admin Hub

| Feature | Status |
| --- | --- |
| Separate Tests, Kits and Products inventories with search and filters. Create drafts, edit copy, publish, hide, archive and restore as supported by each item type. | Pilot. New tests get a linked kit that can be published separately. |
| Cover-image upload with alt text, product categories, packed shipping weights, stock counts per kit or variant, and audited adjustments. | Pilot. Staff-managed multi-image galleries are planned. |
| Publish supported section visibility changes to web and app through the shared API. | Partial. Initial controls cover test and product descriptions. Social links, map, public expert sections and other optional modules are planned controls. |
| Deployment-time first super admin, owner-only staff grants and protected payment-key settings with an audit trail. | Pilot. Production staff access and merchant setup still need verification. |
| Operations for fulfillment, lab and report review, support queues and analytics, feedback, verified reviews, promotions, and website analytics. | Planned expansion. Cloudflare and Clarity are proposed for public-site analytics. |
| Expert onboarding and booking, optional owned-delivery agent onboarding and WhatsApp delivery OTP, and a shipment workflow using carrier status for third-party deliveries. | Planned and gated. Delivery provider selection is deferred. |

## Shared release requirements

- Keep touch targets accessible, text readable at large sizes, motion optional, and every workflow easy to leave or return from. Verify Safari, Android and iOS on devices before release.
- Keep downloads and page loads light. Cache public assets and secure account data separately. Use the shared API and Supabase for synchronized customer data.
- Provide actionable errors and request references. Shared staff-controlled verbose diagnostics and a weekly encrypted backup rotation retaining seven backups remain rollout work.
- Verify hosted staging, production sign-in and recovery, real payment and report access, Android Play App Bundle installation, and iOS device distribution before opening the pilot to customers.

[Current implementation and verification](implementation/STATUS.md) · [Customer workflows](../35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md) · [Admin publishing](../36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md) · [Support plan](../37_SUPPORT_CHAT_AND_TICKETS.md)
