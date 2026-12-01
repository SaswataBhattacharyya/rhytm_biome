# 04 — Internal Admin Hub and operational control

[Planning index](00_README.md) · [Pricing engine](05_PRICING_DISCOUNTS_AND_COUPONS.md)

## 1. Admin Hub navigation

A separate secure web console, not a privileged mode in the consumer app.

| Section | Controls |
|---|---|
| Overview | Orders, pending payments, inventory, test pipeline, delayed pickups, pending metadata, reports awaiting review, integration alerts |
| Catalogue & CMS | Separate Products, Tests and Kits pages, plus packages, media, categories, app banners, translations, drafts and publishing. See [36](36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md#admin-hub--catalogue) for catalogue ownership and publication rules. |
| Forms & report templates | Questionnaire and daily-log builders, report page layouts, clinical review, version history |
| Inventory & warehouses | Stock, lots/expiry, reservations, dispatch and return locations, stock adjustments |
| Orders & logistics | Payments, shipments, pickup requests, tracking, cancellation, refund and exceptions |
| Laboratory & reports | Barcode/sample identity, lab routing, QC, status, structured import, clinical approval, release and revisions |
| Pricing & promotions | Price lists, discounts by target, coupons, eligibility, stacking, scheduling, preview, usage and audit |
| Customers & support | Scoped profile/order lookup, support requests, preferences and consent history; health access restricted |
| Integrations & settings | Provider accounts, secure credential rotation, payment settlement, addresses, templates, flags and connection health |
| Advertising (future) | Placements, advertiser approval, campaign review, billing/reports, kill switch |
| Security & audit | Roles, privileged approvals, audit logs, sessions, export requests and access review |

### Full Sol Rasa Admin Hub coverage

Use the full navigation and operational workflows in the [Sol Rasa Admin Hub source](https://github.com/SaswataBhattacharyya/sol_rasa/blob/main/src/pages/AdminHub.tsx) as the reference. Adapt each area to a dedicated Rhythm Biome module, with a role-aware overview, clear action feedback, and links back to the hub. The private web console manages the shared backend for both customer platforms.

| Sol Rasa area | Rhythm Biome implementation |
|---|---|
| Products | Products, Tests, Kits and Packages editors with search, media previews, draft/publish, hide/show and removal. Track linked records and preserve order history. |
| Collection | Merchandising and site content editor for collections, homepage order, banners, media, and published sections. Include the footer, social destinations, optional map and independently controlled Experts content. Preview web and Android placements. |
| Admins | Staff invitations, role assignment, revocation, sessions and audit, with separate roles for clinical, lab, support, logistics and finance work. Keep professional and delivery-staff onboarding configurable and off by default. |
| Payment details | Provider configuration, connection test, sandbox/live state, masked settlement details and finance reconciliation. |
| Payment structure | Tax, delivery fees, price rules, discounts and coupons, with quote preview and approvals. |
| Delivery details | Courier setup, service coverage, dispatch and return locations, shipping methods and connection status. Keep product delivery, test-kit dispatch and specimen transport distinct. |
| Orders | Searchable order queue, order detail, payment status, fulfillment, shipment tracking, proof-of-delivery source and dispute handling. [Handover policy](20_INDIA_PROVIDER_INTEGRATIONS.md#proof-of-delivery-for-outbound-kits-and-products) |
| Returns | Return eligibility, request review, return shipping, refund and reconciliation. Apply distinct rules to products, kits and specimens. |
| Analytics | Commerce and operations overview with filters, covering sales, orders, inventory and fulfillment. Add aggregate test pipeline and support metrics with scoped access. |

Retain the existing Rhythm Biome modules for questionnaires, report templates and release, sample tracking, AI and human support, tickets, reviews, notifications, and privacy. See [19](19_WEB_ADMIN_AND_PORTALS.md) for screen routes and [36](36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md#publishing-to-the-website-and-app) for shared publication.

Build in slices: first staff access and catalogue/content publishing verified on web and Android, then checkout configuration, orders, delivery and returns, then analytics and remaining operational modules as their data and workflows become available. Keep the planned lab/report and support milestones in [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md).

### Website and Admin Hub analytics

- **Admin Hub** gets a staff-only overview modelled on SolRasa’s Analytics page. Start with date-filtered order counts, confirmed payments and refunds, available stock and fulfilment status from the shared backend. Define paid totals from verified payment records and show refunds separately. Keep sandbox and live totals separate. Verify the figures against seeded orders, failed payments, duplicate provider events and refunds. Start with links to provider dashboards for staff who already have access.
- **Cloudflare Web Analytics** covers traffic and performance on approved public pages. Start with explicit page scope and verify the beacon’s payloads. Keep queries containing account or checkout information, private paths and clinical routes outside the collection boundary. [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/)
- **Microsoft Clarity** is optional for heatmaps and usability research on approved generic marketing pages after opt-in, provider eligibility and privacy review. Little Gorilla uses an asynchronous loader restricted to its production hostname, alongside a Cloudflare beacon and explicit security-header rules. For Rhythm Biome, add a document boundary so client-side navigation cannot carry an active tracker into account, sign-in, checkout, reports, logs, test-specific journeys, support or admin. Use strict masking and inspect referrers, clicked URLs and network requests as well as recorded content. Keep replay off until tests show that decline, withdrawal and navigation to excluded pages stop collection. [Little Gorilla analytics integration](https://github.com/ashucodesbio/Littlle-Gorilla/commit/e61fb8e5e5de719258739e6381bc538a72136a9b) · [Clarity URL and consent FAQ](https://learn.microsoft.com/en-us/clarity/faq/)

The Android and iOS apps use the same first-party order and payment records for Admin Hub reporting. Keep third-party tracking SDKs out of the mobile bundles. Both website integrations start disabled. Check that blocking either provider leaves sign-in, buying and logging usable, and use only synthetic activity for staging verification.

## 2. Permissions and approval model

| Role | Access boundary |
|---|---|
| Owner / security administrator | Role delegation, security settings, emergency controls; not automatically unrestricted clinical access |
| Integration administrator | Provider status, approved non-secret settings and read-only connection checks. Credential changes require the super admin. |
| Finance | Payments, reconciliation, tax configuration, promotions, refunds and settlement changes under approval |
| Catalog manager | Product content, media, pricing proposals and merchandising; no health records |
| Logistics operator | Address/parcel/kit details necessary for fulfilment; no questionnaires or report content |
| Lab operator | Assigned test/sample details, relevant metadata and lab updates only |
| Clinical reviewer | Approved-scoped results, questionnaire/report templates, review and publication |
| Support agent | Minimal order/status information; restricted, audited escalation for sensitive cases |
| Advertising manager | Advertiser and campaign operations only; no health records |
| Auditor | Read-only approved audit views with sensitive values redacted |

MFA for privileged accounts, no shared admin logins, least privilege, environment-scoped roles, time-bound elevation and explicit access revocation. Dual approval for bank/settlement changes, privileged role escalation, sensitive credential changes, exceptional refunds and clinical publication where required. Do not let the requesting actor approve their own high-risk change. Set refund and discount approval thresholds as configurable policy.

## 3. Integration settings: keys and passwords

Give every setting one authoritative place to enter or change it. Validate required values during setup and fail closed if they are absent. Optional integrations stay disabled until configured and tested.

| Where | Values and control |
|---|---|
| Server setup or hosting secret manager | Database and privileged Supabase credentials, deployment credentials, provider secrets required by the platform itself (such as Auth SMTP or Google OAuth), encryption keys, backup identity and target configuration. The first super admin enters email and password once via the existing bootstrap, using a hidden prompt or secret injection. Remove the bootstrap password from the deployment environment after success. Generate strong encryption keys only on first setup, preserve them across redeploys, and recover them from a separate secure store. |
| Admin Hub → Staff and payment settings / provider settings | The super admin enters, replaces and resets backend-managed provider credentials such as payment and webhook secrets. Extend the same controls to other backend-managed integrations when added. Ordinary staff can view permitted status and manage their assigned non-secret settings. Only the super admin can add or revoke admins. Reauthenticate with MFA before sensitive changes in production and retain the existing dual-approval policy where applicable. |
| Public configuration | Browser-safe project identifiers, Supabase publishable keys, and approved analytics tag IDs may ship to clients. Enter deploy-bound values during setup and editable public settings in Admin Hub. Cloudflare management tokens, privileged Supabase keys and provider secrets are server-only. |

```mermaid
flowchart LR
    A[Super admin] --> B[Write-only credential form]
    B --> C[Server-side credential storage]
    C --> D[Scoped backend adapter]
    A --> E[Public-safe provider configuration]
    E --> D
    D --> F[Provider connection test]
    F --> G[Masked health and audit status]
```

| Provider type | Editable settings (examples) | Secret-only values |
|---|---|---|
| Payment | Merchant account reference, currency, checkout mode, enabled methods, callback configuration | API secret, webhook signing secret |
| Courier | Account identifier, permitted service levels, pickup/warehouse routing, webhook URL | API token/password, webhook signing secret |
| Lab/LIMS | Approved endpoint, lab IDs, routing, result schema/version, sync interval | API key/client secret, signing credentials |
| WhatsApp | Business/phone account IDs, approved template mapping, supported locale | Access token, webhook signing secret |
| Supabase Auth email recovery | Configure SMTP and the password recovery template during setup. Admin Hub can show a redacted status. | Store SMTP credentials in Supabase Auth configuration. |
| App notifications and push | Sender identity, service/project ID, template mapping | Service credentials and API keys |
| AI/speech | Model/provider selection, usage limits, enabled actions, retention config | API key/service identity |
| Storage | Bucket/container reference, CDN origin, upload size limits | Scoped identities or credentials if necessary |

Use allowlisted provider endpoints and scoped service identities. Keep the current pilot’s AES-256-GCM encrypted payment records in a restricted server-only table with `RB_GATEWAY_ENCRYPTION_KEY` held separately by deployment. Use a managed secret store for production root keys and for provider credentials where the selected host supports secure write-only updates. Any database-backed provider secret stays authenticated ciphertext under versioned keys. Keep secrets out of ordinary settings tables, frontend bundles, exports, logs, analytics and Git. Show only configuration status, safe fingerprints, last rotation and connection results. A failed replacement leaves the previous configuration active. Reset is an explicit audited action. Keep sandbox and live settings separate. Store user passwords through Auth and keep raw card details, bank login credentials and OTPs out of application records. Show actionable errors with a request ID and keep detailed server diagnostics redacted.

Example admin provider response (no live keys):

```json
{
  "id": "provider_payment_01",
  "type": "payment",
  "adapter": "configured_payment_adapter",
  "environment": "production",
  "enabled": false,
  "merchant_account_ref": "merchant_demo",
  "credential_status": {"configured": false, "last_rotated_at": null},
  "connection_status": "not_tested",
  "revision": 1
}
```

Server-side only: secret reference and access scope. A masked admin response never includes secret references that grant access. Connection test must not make a real charge or send user health information.

## 4. Warehouses, pickup locations and delivery routing

Support many addresses and purpose-specific routes. Keep customer addresses separately from company locations.

| Location type | Use |
|---|---|
| Product warehouse | Dispatch products, lot inventory, return destination if suitable |
| Test-kit fulfilment centre | Outbound kits and supplies |
| Customer address | Delivery and authorized sample pickup; selected at checkout/return scheduling |
| Laboratory receiving centre | Biological sample collection route and receipt |
| Product return centre | Return inspection and inventory disposition |
| Billing office | Invoice issuer details, not necessarily dispatch address |

```json
{
  "id": "loc_warehouse_01",
  "name": "Primary fulfilment centre (example)",
  "purposes": ["product_dispatch", "kit_dispatch"],
  "address": {"line1": "DEMO ADDRESS", "city": "Bengaluru", "region": "Karnataka", "postal_code": "000000", "country": "IN"},
  "timezone": "Asia/Kolkata",
  "contact_ref": "ops_contact_demo",
  "carrier_pickup_location_ref": "carrier_location_demo",
  "supported_fulfilment_classes": ["ambient"],
  "active": false,
  "revision": 1
}
```

Admin controls serviceable origins/destinations, operating hours, dispatch cut-offs, holidays, courier priority, test-specific lab destination, packaging constraints, temperature/sample requirements, and pickup contact. Match inventory and serviceability at checkout; reserve stock atomically; split mixed carts when needed. Keep immutable addresses and provider route snapshots on confirmed shipments. A location change applies to future shipments unless an authorized reroute is recorded. Validate real postal codes and carrier registration before activation. Biological sample returns must follow approved collection, packaging and transport protocols; a normal product return route is not a substitute.

## 5. Payments and settlement

Payment gateway collects using hosted/approved checkout. Admin can configure merchant account routing, available methods, currencies, settlement destination references, invoice/legal business details, refund policies, reconciliation and payout monitoring. The destination bank account must be configured and verified through the payment provider's authorized process; changing a field in the app must not silently redirect funds.

Settlement change flow: propose → verify finance authority/provider account → independent approval → provider verification/activation → confirm status → audit and notify designated finance/security contacts. Show only masked bank account details/reference, status, activation date and approval history. Never collect bank passwords. Reconcile orders, captures, refunds, fees, chargebacks and settlements against provider reports; flag discrepancies. Keep account/route snapshots per transaction. Separate payment received by the merchant from later provider settlement.

## 6. Admin publishing and operational workflows

- Catalog: draft → validation → preview → authorized approval → scheduled/immediate publish → archive. Price updates never edit confirmed orders.
- Questionnaire/template: clinical review required; version pinned to bookings. Form/report compatibility validated before assigning to test definitions.
- Reports: lab upload/API → validate sample identity, metric schema and QC → clinical review → publish → notification. Corrections produce revisions; users see latest and correction notice.
- Logistics: create fulfilment task → allocate inventory/warehouse → courier label and tracking → exception queue → delivery/return verified.
- Promotions: draft → simulate representative carts → approval → schedule/activate → redemption audit → pause/expire.
- Support: search by order/test reference, access only necessary fields; never ask an agent to manually enter payment success or fabricate lab status. Exceptional overrides require reason, permissions and audit.

## 7. Operational dashboard and audit

Show actionable queues: payment pending/mismatch, stock reservation failure, dispatch overdue, failed pickup, sample rejected, metadata overdue, lab turnaround overdue, result review pending, refund pending, notification failure, secret expiry, provider errors and promotion budget alerts. Export only permitted fields; watermark/report exports where appropriate. Audit actor, role, action, resource, prior/new non-sensitive values, time, reason, approval and request ID. Retain according to approved policy, alert critical changes and prevent ordinary users from editing audit history.

## 8. Website-only Admin Hub and new controls
- `/admin` on the website is the single operational hub; separate admin MFA, server authorization, role-specific views and audited approval. App has no admin screen. Web and mobile consume the same published catalog, questionnaire versions, report instances, pricing and feature registry.
- Add a Feature & Releases page: audience, platform, min compatible build, start/end, preview environment, approver, publish, rollback, global kill switch. Default off: advertising, practitioner directory/portal, consultations, health image capture/upload, calendar OAuth. UI hiding is not authorization; deny future endpoint creation server-side and avoid background processing while off.
- Add Progress configuration: approve semantic metric codes, chart types, clinical comparison rules, display text and coverage policy. Staff cannot manually inflate individual progress scores or view private logs without permitted purpose.
- Add provider settings for map/geocoding keys, courier capability (scan-only / live location), notification transport, calendar OAuth; credentials write-only, public SDK map keys restricted to package/signature/origin as applicable. Add address pin preview for warehouses and labs, never expose exact internal locations unnecessarily.
- Future practitioner queue: identity, credential verification, renewal, specialties, appointment availability, revocation, complaints and consent-aware access review. Media queue limited to technical quarantine/abuse review with purpose-scoped access; no broad photo browsing.
- Preview published config in mobile/web at supported versions; record actor, revision, diff, approval and effective time. Cache invalidation and rollout monitoring are part of publishing. See [09](09_TECH_STACK_MOBILE_WEB_PERFORMANCE.md) and [14](14_PROFESSIONAL_SUPPORT_AND_HEALTH_MEDIA.md).


## v0.3 implementation note
v0.3: detailed Admin Hub route/editor plan in [19](19_WEB_ADMIN_AND_PORTALS.md). Actual payment destination changes follow provider KYC and settlement approval, store masked version refs only. Proposed providers and COD policy in [20](20_INDIA_PROVIDER_INTEGRATIONS.md).


## v0.4 repository-informed addition

Use [24](24_CODE_REUSE_AND_REFACTORING.md) for publish job status, provider-operation review/reconcile, masked references and safe retry eligibility. Split admin editor by domain; do not port the large Sol Rasa component. Add scoped controls to existing routes. See [36](36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md) for section visibility, atomic publishing and conflict handling.
