# 19 — Website, Admin Hub and future portals: detailed screen plan

For customer account summaries, review notifications and publisher control of optional sections, see [35](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md).

> **v0.5 refinement — 18 November 2026:** Read [29](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) for current UI/brand/motion requirements and [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md) for phased delivery and Claude/Codex ownership. Current local asset/reference availability and test limits are in [32](32_REVIEW_FINDINGS_AND_EVIDENCE.md); historical repository research is not a current verification. These additions supersede conflicting earlier visual, missing-input and sequence language; release safeguards remain.

[Index](00_README.md) · [Admin operations](04_ADMIN_HUB_AND_OPERATIONS.md) · [Pricing](05_PRICING_DISCOUNTS_AND_COUPONS.md)

One Next.js website, public marketing/catalog, signed-in consumer area and protected admin area; future `/professional` and `/advertiser` namespaces. Shared identity via Supabase, but route authorization and scopes checked at API independently. Consumer and admin browser sessions separated where feasible; do not infer role from user metadata editable by client. No admin code/credentials in mobile bundle. Use existing brand; dense operational tables rather than mobile-style decorative animation. Server rendering/public caching only for nonpersonal content.

## Information architecture

| Route | Screen / core actions | Role and safeguards |
|---|---|---|
| `/` `/shop` `/tests` | public landing/catalog/education | public approved content only |
| `/account/*` | dashboard, orders, tests, questionnaires, reports, logs, progress, addresses, preferences | own data, no shared cache, same API as mobile |
| `/admin` | action queue, KPI, integration health, exceptions | role-filtered counts; no PHI on overview |
| `/admin/catalog/products` | list/filter/search, create product, variant SKU, upload image, inventory preview | catalog editor, publisher approval |
| `/admin/catalog/tests` | test type/version, eligibility, collection, method, form/report binding | clinical review required |
| `/admin/catalog/kits` | linked tests, SKU, contents, price, stock, dispatch and sample return | catalogue and logistics scopes |
| `/admin/content/collections` | merchandising groups, featured items, layout order, media and preview | shared publishing contract in [36](36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md) |
| `/admin/catalog/packages` | component picker, quantity, allocation weights, preview price | commerce + clinical approval as applicable |
| `/admin/content/forms` | field builder, branching graph, required/optional, test preview, versions | clinical author/reviewer, pinned assignments |
| `/admin/content/reports` | section/chart registry, preview with synthetic metrics, constraints | clinical QA; template separate from patient result |
| `/admin/content/logs` | question sets, scope, metric mappings, version | clinical review; no retrospective mutation |
| `/admin/content/layouts` | supported component order, surface preview, image/CTA, dates, flag | content publisher, whitelist routes |
| `/admin/content/layouts/visibility` | search by screen/platform, check Hide section, preview, save, history/rollback | editors draft, publisher applies; server validation and audited revision in [36](36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md) |
| `/admin/prices` | price list, effective dates, tax class, comparison prices | finance approval; no conflicting periods |
| `/admin/promotions` | rule builder, eligibility tree, exclusions, priority/stack, caps, simulator | maker/checker, immutable versions |
| `/admin/coupons` | search, create/bulk import preview, status, max uses, budget, expiry, pause | audit; pause preserves usage history |
| `/admin/inventory` | balances by SKU/warehouse, adjustment reason, reservations | operations; no direct SQL |
| `/admin/orders/[id]` | timeline, payment attempts, allocations, fulfill/cancel, refund request | scoped operations and finance |
| `/admin/orders` `/admin/returns` | order queue, return eligibility, intake, disposition and refund status | operations and finance, audit and approvals |
| `/admin/analytics` | commerce, inventory and fulfillment aggregates with trend filters | scoped aggregates and authorized exports |
| `/admin/payments` | mismatch queue, pending charge, refund state, settlement reconciliation, COD overdue | finance, masked refs, approvals |
| `/admin/warehouses` `/admin/labs` | origin address/map, contact, pincode, provider mapping, active status | operations; historical snapshots stay pinned |
| `/admin/shipments` | AWB, label, pickup, evidence scan, failed delivery/NDR/RTO | logistics; limited address access |
| `/admin/samples` | accession/barcode, QC, rejection/recollection, chain-of-custody events | lab staff mapped to lab |
| `/admin/reports/[id]` | import, structured metrics, PDF preview, QA, release/correct | reviewer separate from author; no draft public URL |
| `/admin/support` | inbox, availability, queue assignment, ticket timeline and live/asynchronous replies | role-scoped access per [37](37_SUPPORT_CHAT_AND_TICKETS.md) |
| `/admin/support/analytics` | demand, knowledge gaps, escalation, feedback and response times | de-identified aggregates per [37](37_SUPPORT_CHAT_AND_TICKETS.md) |
| `/admin/notifications` | channel/template config, delivery failures, preview, quiet hours | operations; no raw PHI copy |
| `/admin/settings/site` | public site links, footer, business location, visibility preview | authorized publisher, platform-scoped as applicable |
| `/admin/settings/delivery` | service coverage, methods, dispatch and return rules | logistics roles, provider secrets managed separately |
| `/admin/settings/providers` | vendor config, sandbox/live, secret update, connection test, rotate/rollback | write-only secrets; MFA + audit |
| `/admin/settings/settlements` | merchant refs, masked bank destination, verification/approval status | finance dual control, vendor onboarding |
| `/admin/settings/features` | per-platform capability/min build, staged rollout, kill switch | privileged release manager; disable server too |
| `/admin/team` `/admin/audit` | users/roles, audit event filter, revoke, safe export | security admin; immutable audit |
| `/admin/privacy` | export/delete workflow, retention exception review | privacy officer role; tracked SLA |
| `/admin/advertising/*` | gated placement, advertiser review, campaign, creative/claims and billing | future, separate datasets |
| `/admin/professionals/*` | gated registry review, credentials, suspensions, disputes | future, verified roles only |
| `/professional/*` | application, availability, appointments, consent-limited report/log access, notes, settlements | future, scoped grant and expiry |
| `/advertiser/*` | application, campaign, creative, budget/billing, aggregate analytics | future, tenant isolation, no health data |

## Wireframes

```
[Logo] Admin Hub       [environment: STAGING] [MFA profile]
[Dashboard]           [Open tasks] [Integration failures] [Review queue]
[Catalogue]           [search/filter] [status] [New]
[Clinical]            +-----------------------------------------------+
[Pricing]             | Name | Version | Status | Updated | Actions |
[Orders]              +-----------------------------------------------+
[Lab]                 [Cursor pages] [Export if authorized]
[Settings]            [Action drawer preview + reason + submit]
```

```
Promotion builder
[Scope: SKU / category / standalone test / package / component / cart / shipping]
[Targets picker] [AND/OR groups] [exclude] [min amount/quantity]
[Benefit: % / fixed paise / free ship / other supported type]
[Stack group] [exclusive] [priority] [max discount] [coupon optional]
[Start/end + timezone] [budget/total/per customer cap]
[Simulate: select sample cart, quantities, pincode, date, existing code]
[Base -> component allocations -> rule adjustments -> tax -> final amount]
[Save draft] [Submit approval] [Publish if reviewer]
```

```
Provider settings
[Type] [Vendor] [Sandbox/Live] [Status + health timestamp]
[Public settings: merchant ID, pickup location reference, enabled capability]
[Secret: ******** (configured; last rotated date)] [Replace secret]
[Test connection] [Submit approval] [Activate new version] [Rollback]
[Settlement: masked approved destination / vendor verification required]
```

## Publishing and permission model

Draft → validation → preview → submit → independent approve → publish → retire/rollback via new version. Reviewer cannot approve own high-risk change. Content revisions immutable. Record diff/hash, actor, time, reason, affected platform and capability. Use server-side ACL with distinct catalog editor/publisher, clinical author/reviewer, warehouse ops, lab tech, support, finance maker/checker, security admin, privacy officer, advertising reviewer and professional verifier. Default deny, object scope (lab/warehouse/tenant), MFA step-up for provider secrets, settlements, refunds, role grants, clinical release and exports. Superadmin not everyday account; break-glass short duration reason + alert. Registration doesn't grant staff/pro roles.

Credential storage: write-only API creates versioned secret ref in managed secret store; no readback, no plaintext in browser local storage, no secret joins in exports, no raw secrets in logs. Provider test action sandbox first and limited sample request, not billable real transaction. Settlement destination changes must be performed/verified through gateway's actual merchant/KYC workflow; app cannot redirect already accepted transactions with config change. Store masked/verified reference, reconcile. For addresses and provider mapping validate pincode and carrier serviceability; preserve order and sample snapshots.

## Acceptance

All screens support search/filter/pagination, draft recovery, no access/loading/empty/error states, confirmed destructive action, revision conflict resolution and audit. Browser receives private no-store response; no health fields in URL or telemetry. CSV export limited columns and permissions; spreadsheet formula escape; audit export. Admin adds product, form, price/coupon and publishes, mobile+web reflect update through ETag/refresh. Historical order/form stays unchanged. Add provider config and rotate with old transaction routing intact. Staff without clinical role cannot access raw health data or publish. Future flags off deny public and admin activation endpoints except designated staging administration. See [21](21_IMPLEMENTATION_AND_QA.md).


## v0.4 repository-informed addition

Public landing may include isolated 3D experience per [25](25_IMMERSIVE_WEBSITE_ARCHITECTURE.md); account, store and admin remain lightweight. Adapt provider-operation panel and media preview workflows per [24](24_CODE_REUSE_AND_REFACTORING.md), with separate role-scoped routes.
