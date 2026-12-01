# 15 — Screen specification and interaction blueprint

[Index](00_README.md) · [UI principles](11_UI_UX_AND_ENGAGEMENT.md) · [API](18_OPENAPI.yaml) · [Delivery](21_IMPLEMENTATION_AND_QA.md)

**Status:** v0.3 implementation target; low-fidelity, not final visual design. Existing Rhythm Biome logo, font files and palette are authoritative. Use the now-supplied local assets mapped in 29; do not invent replacement branding or copy Clovia/Duolingo proprietary assets, code, copy or distinctive characters. Both supplied reference sources and available browser builds have now been inspected; see 32 for evidence, limitations and patterns to retain or reject.

## Architecture and behavior

The customer routes and section controls in [35](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md) refine the screen register below.

Expo Router routes are shells, domain modules own queries/actions and renderers. Use one navigation stack per tab, deep links to named routes, native back gesture/back button, keyboard avoidance, safe areas, and scroll restoration. No WebView for routine screens. A hosted payment handoff is an exception. Server controls data and known slot ordering; no remote JavaScript, arbitrary styles or arbitrary navigation. Lazy-mount map, PDF, AI, charts; no hidden feature SDK initialization.

```mermaid
flowchart LR
  Welcome --> Auth --> Onboarding --> Home
  Home --> Explore --> Detail --> Cart --> Checkout --> Order
  Order --> Test --> Questionnaire --> Sample --> Report
  Home --> Log --> Progress
  Home --> Reports --> Report
  Home --> Profile --> Address
  Home --> Inbox
  Home --> Assistant
  Profile --> Support
```

## Screen register (MVP unless marked)

| ID / route | Primary content and CTA | API/data owner | Required edge states |
|---|---|---|---|
| S01 `/welcome` | Brand, benefits, Continue, sign in | app/config | offline limited, update required |
| S02 `/auth` | Google, email/password, show/hide password, Forgot password and safe Back action | Supabase Auth | Invalid credentials, cancelled Google sign-in and provider unavailable. Recovery has an emailed code, resend cooldown and new password form. Use neutral wording that protects account existence. |
| S03 `/onboarding` | essential profile, goals optional, consent, channel opt-in | me, consents, preferences | save-and-resume, decline optional, no health question required unless needed |
| S04 `/(tabs)/home` | quick log, pending test actions, active order, progress, public banners | me/bootstrap, app/layouts/home | first visit, cached, stale, no booking, partial failure |
| S05 `/(tabs)/explore` | Tests / Products / Packages; search, filters, paginated cards | catalog | no match, sold out, offline browse |
| S06 `/products/[slug]` | image gallery, SKU, price, ingredients, usage, safety, add | catalog/products | unavailable SKU, updated price |
| S07 `/tests/[id]` | scope, collection, eligibility, turnaround, price, book | catalog/tests | unsupported pincode, eligibility stop |
| S08 `/packages/[id]` | component details, allocation/savings, add | catalog/packages | removed component or inactive package |
| S09 `/cart/[id]` | quantities, quote, coupon preview, subtotal | carts, quote | stale cart, stock limit, coupon explanation |
| S10 `/checkout/[id]` | address, shipping, verified quote, eligible payment methods, confirm | serviceability, orders, payment-sessions | quote expired, COD not allowed, payment pending, retry |
| S11 `/orders/[id]` | receipt, payment status, shipment groups, invoice, support | orders, shipments | failed, cancelled, partial fulfillment, refund |
| S12 `/tests/my/[id]` | test checklist, form resume, activate, sample pickup, timeline | me/tests | questionnaire incomplete, QR invalid, rejection/recollection |
| S13 `/questionnaires/[id]` | one question or compact group, progress, skip if allowed, review/submit | me/questionnaires | unknown template type, conflict, offline draft, required answer |
| S14 `/kit/[id]/activate` | scan or manual barcode, validate | kit-activation | camera denied, mismatched/used barcode |
| S15 `/kit/[id]/pickup` | sample prep, eligible windows or request, confirmation | pickups | no slot, reschedule, carrier outage |
| S16 `/shipments/[id]` | actual status, ETA, timestamp, map if evidence | shipments/map | no coordinates, stale scan, failed delivery, RTO |
| S17 `/(tabs)/reports` | by domain, report-ready cards; pending/empty | me/reports | no result, under review, corrected report |
| S18 `/reports/[id]` | summary, diversity, composition, functional insights, recommendations, limitations, PDF | me/reports | missing section, unknown chart, unauthorized, superseded |
| S19 `/(tabs)/log` | mood, routine doses, symptoms, optional extras, save | me/logs, routines | offline local save, pending sync, conflict, partial log |
| S20 `/log/[date]` | past date, existing entries, backfill label | me/logs | missing not zero, future date invalid |
| S21 `/(tabs)/progress` | 7/30/90 days, coverage, adherence, symptoms, measured tests | me/progress | insufficient data, no comparable tests, offline timestamp |
| S22 `/progress/[metric]` | chart + units, accessible data table, coverage and source entries | progress/metrics | unknown / gaps / version mismatch |
| S23 `/profile` | settings, privacy, addresses, orders, tests, support | me | logout with unsynced data warning |
| S24 `/addresses` and `/addresses/edit` | typed address, optional map/pin, pincode, save | addresses, maps, serviceability | denied GPS, no match, invalid pin, manual fallback |
| S25 `/inbox` | message list, unread, deep link | me/notifications | expired target, no notifications |
| S26 `/settings/reminders` | local time, quiet hours, channel, optional calendar export | preferences, calendar | notifications denied, no calendar, export cancelled |
| S27 `/settings/privacy` | consent, export, deletion, cache controls | me/consents, privacy requests | irreversible confirmation; status view |
| S28 `/support` | FAQ / support ticket / contact | support | no monitoring claim; urgent symptom guidance |
| S29 `/assistant` (P2) | chat / mic / transcript review, action card | assistant | denied mic, ambiguous target, timeout, no action, confirmation |
| S30 `/professionals` & appointment detail (future off) | verified directory, fees, slots, scoped sharing | professional/consultation | disabled, no slot, revoked grant |
| S31 `/log/media` & `/progress/photos` (future off) | camera/gallery, preview, compare | health-media | disabled, consent missing, failed upload, delete |

### Home priority and layout

```
[logo]                        [inbox] [avatar]
[Greeting / optional small SVG, not a blocking asset]
[Today's check-in: mood choices + Start/Resume]
[Urgent operational action: sample pickup / form due]
[Routine: 2 tappable dose chips + see all]
[Progress: last 7 days, recorded / missing / partial]
[Active shipment or test: timestamp + next action]
[Explore tests and products]
[Home] [Explore] [Log] [Reports] [Progress]
```
First viewport prioritizes next action and check-in; urgent operational action can precede check-in. Collapse absent sections. Do not expose vaginal/medical details in notification preview by default. Guest browse permitted only for public catalogue; private tabs require authentication. After login resume intended route after authorization.

### Commerce and test booking

```
Explore                   Product detail           Checkout
[Tests|Shop|Packages]     [hero / thumbnails]     [address / change]
[search] [filter]         [name, price, SKU]       [delivery + estimate]
[card][card]              [benefits / limits]     [items + coupon]
[card][card]              [ingredients/safety]     [total + taxes]
[cart badge]              [sticky Add to cart]    [UPI|Cards|Other|COD*]
                                                 [Confirm & pay]
```
Use a stable sticky CTA outside scrolling content, explicit actual price rather than baked into image, accessible price changes and no deceptive countdown. Quote authoritative server-side. Expired quote requires user review, not silent charge. A package line expands to included tests; paid or authorized COD booking creates per-component test instances only once. One consolidated order detail shows split shipments. COD tests default unavailable; if approved, draft form can be made available after COD order acceptance but test processing/release remains gated by approved payment policy. Never mark COD as paid before collection confirmation.

### Daily log and progress

```
Today's check-in            Completion                Progress
[date] [optional backfill]  [small original SVG]      [7|30|90 days]
[How are you? choices]      [Saved locally / synced]  [Consistency heatmap]
[Doses: taken / not / skip] [View progress]           [Adherence + coverage]
[Symptoms: severity]        [Done]                    [Symptom line + gaps]
[+ optional details]                                 [Lab comparisons]
[Save check-in]                                       [Source data]
```
Use 1–3 steps or one sheet based on template complexity, not dozens of mandatory questions. Local interaction feedback immediately; explicit offline pending badge; never claim remote save before ACK. Prompt only relevant symptoms and allow omission. Retrospective edits record date and entry timestamp. Streaks are optional consistency feedback, not clinical scores; no penalty or pressure. Photos/ads/pro features fully hidden, no blank layout gap.

### Form rendering and report visualization

Typed components: text, number with unit, single-select, multi-select, scale, date, yes/no, information, supported validated condition groups. Stable question IDs; preserve prior draft but remove inactive answers from submission unless definition explicitly allows. Visible progress recalculated when paths change. Review lists answers and skipped questions; final submit requires online. Report sections may be reordered only within approved template; always show limitations, method, specimen, reference version and correction state. Charts require labels, accessible table, source and units; incompatible comparisons blocked.

### Browser equivalents

Consumer website: responsive same routes/domain capabilities, desktop header and sidebar, login via same verified identity. Form autosave online, no persistent PHI browser cache by default. Browser back returns to list position; report print/download can differ from mobile. Public marketing and catalogue pages may be SSR cached; personalized routes `Cache-Control: private, no-store`. Admin routes see [19](19_WEB_ADMIN_AND_PORTALS.md).

## UI acceptance / performance

- Original SVG assets delivered as optimized SVG with viewBox, text outside artwork, no remote script/external references; motion in Reanimated transform/opacity, suspend when unfocused and during reduced motion. Optional Rive only after byte/CPU benchmark; not required. Never block a tap or payment status behind a celebration.
- Existing brand tokens imported from supplied assets; semantic success/error/neutral contrast validated, 48dp targets, large font and TalkBack, non-color encoding, predictable focus. No artificial splash delays.
- Test cold/warm startup, low RAM, slow network, keyboard + one-handed use, back gesture, rotation where supported, 200% font, offline, screen reader. Capture real screenshots per screen and compare against approved brand/UI reference; mock user data only.
- Use skeleton only for unknown content; render cache immediately and mark stale; errors preserve inputs, retry per card. No full screen spinners for background refresh. See [21](21_IMPLEMENTATION_AND_QA.md) for measurable gates.
