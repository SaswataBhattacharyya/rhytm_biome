# 05 — Pricing, discounts, packages and coupon engine

[Planning index](00_README.md) · [Admin Hub](04_ADMIN_HUB_AND_OPERATIONS.md)

## 1. Objective

Enable administrators to create, schedule, edit, deactivate and audit promotions without changing app code. Use one centralized server-side engine for all products, tests, packages, mobile checkout and AI-assisted carts. No arbitrary executable discount scripts.

## 2. Promotion scope and types

| Scope | Example |
|---|---|
| Specific SKU / variant | 10% off 30-capsule prebiotic, not sachets |
| Product or category | All prebiotics; selected topical items |
| Specific test | ₹500 off standalone gut test |
| All tests / selected test types | 15% off skin and gut tests |
| Entire package | ₹1,000 off gut + skin package |
| Single component inside package | 20% off allocated skin-test portion of a package |
| Selected component combinations | When gut and vaginal tests are bought together |
| Entire cart | 10% off eligible items across mixed cart |
| Shipping | Free shipping or capped delivery discount |
| Quantity / spend tier | Buy two eligible packs; spend above defined threshold |
| Customer eligibility | First order, returning, approved partner/referral cohort (non-clinical eligibility) |

Mechanisms: percentage, fixed amount, fixed final price, tiered discount, buy-X-get-Y, shipping waiver. Fixed price, buy-X-get-Y and complex tiers may be phased in after core percentage/fixed mechanisms. Eligibility may use SKU/product/category/test/package IDs, package membership, quantity, order subtotal, geography/serviceability, schedule, per-user redemption and campaign budget. Do not use report findings or sensitive symptoms as promotional eligibility.

Include/exclude sets and AND/OR grouping support combinations while maintaining determinism. Every rule has explicit scope, prerequisites, effect, maximum, precedence and stacking policy. Avoid trying to enumerate every permutation as a separate feature.

## 3. Admin promotion editor

1. Choose name, internal reason, automatic or coupon-triggered mode.
2. Select eligible scope and inclusion/exclusion rules, including standalone vs package components.
3. Configure effect, thresholds, currency, maximum discount and optional minimum net charge.
4. Set start/end time and display timezone, priority, exclusive group and compatible stacking groups.
5. Configure usage limits (global, per user, budget) and first-purchase restrictions if needed.
6. Preview representative carts, including mixed orders, expired coupons and returns; display allocated amounts and rejected-rule reasons.
7. Submit for approval, publish, schedule, pause or expire. Changes generate new versions. Confirmed orders retain original rule snapshots.

## 4. Coupon management

| Field | Purpose |
|---|---|
| Code | Case-normalized public code; unique, not a credential |
| Linked promotion | Versioned conditions and value |
| Status | Draft / scheduled / active / paused / expired / exhausted |
| Validity | Start/end date and timezone; server-enforced |
| Limits | Total, per account, budget, min eligible purchase |
| Eligibility | First order, specific products/test/package scopes; optional non-clinical cohort |
| Stack policy | Exclusive by default; allow specific groups explicitly |
| Reporting | Reserved/redeemed counts, discount spend, cancellations/refunds |

Admin list: searchable codes, create/bulk import, export safe fields, edit by version, generate random codes, disable, display redemption analytics and history. Define normalization (trim + uppercase), expiration, quote reservation TTL and restoration policy. Avoid enumeration attacks by rate-limiting validation and using generic response errors when appropriate.

## 5. Example rule and coupon JSON

All values illustrative; integer amounts in INR paise.

```json
{
  "id": "promo_skin_component",
  "version": 1,
  "status": "active",
  "trigger": "automatic",
  "target": {"scope": "package_component", "package_ids": ["pkg_gut_skin"], "test_ids": ["test_skin"]},
  "conditions": {"op": "and", "rules": [{"field": "quantity", "op": "gte", "value": 1}]},
  "effect": {"type": "percentage", "basis_points": 2000, "max_minor": 100000},
  "currency": "INR",
  "priority": 100,
  "stack_group": "component_offer",
  "allowed_stack_groups": ["cart_coupon"],
  "exclusive": false,
  "starts_at": "2026-12-01T00:00:00+05:30",
  "ends_at": "2026-12-31T23:59:59+05:30",
  "limits": {"global_redemptions": 500, "per_user": 1, "budget_minor": 50000000}
}
```

```json
{
  "id": "promo_welcome",
  "version": 1,
  "status": "active",
  "trigger": "coupon",
  "target": {"scope": "cart", "exclude_sku_ids": []},
  "conditions": {"op": "and", "rules": [{"field": "first_paid_order", "op": "eq", "value": true}, {"field": "eligible_subtotal_minor", "op": "gte", "value": 100000}]},
  "effect": {"type": "percentage", "basis_points": 1000, "max_minor": 100000},
  "currency": "INR",
  "priority": 50,
  "stack_group": "cart_coupon",
  "allowed_stack_groups": ["component_offer"],
  "exclusive": false,
  "starts_at": "2026-12-01T00:00:00+05:30",
  "ends_at": "2026-12-31T23:59:59+05:30",
  "limits": {"global_redemptions": 1000, "per_user": 1}
}
```

```json
{
  "id": "coupon_welcome10",
  "code": "WELCOME10",
  "promotion_id": "promo_welcome",
  "promotion_version": 1,
  "status": "active"
}
```

These examples deliberately allow the component discount and the cart coupon to stack. An active state does not override the date window.

## 6. Deterministic calculation

```mermaid
flowchart TD
    C[Cart and current price list] --> B[Expand package components and allocate package price]
    B --> E[Validate eligibility, dates, inventory and coupon codes]
    E --> S[Resolve priority, stacking and exclusivity]
    S --> I[Apply item and component discounts]
    I --> P[Apply package-level discounts]
    P --> A[Apply cart-level discount to eligible net lines]
    A --> F[Shipping discount and tax treatment]
    F --> V[Validate floor, caps, rounding and limits]
    V --> Q[Return expiring quote with allocations]
    Q --> O[Reserve redemption and inventory atomically at order creation]
    O --> R[Verified payment consumes redemption; failure releases hold]
```

Proposed default ordering: base price → package price allocation → item/component → package → cart → shipping → tax calculation where applicable. Tax-inclusive prices must be handled consistently; finance approves tax and invoice methodology. Percentage discounts apply to remaining eligible amount, not the original amount unless a separate explicitly supported rule says so. Cart minimum is evaluated on the eligible subtotal at the start of the cart-discount stage in this proposal. All money calculations use integer minor units with deterministic largest-remainder allocation and stable ID tie-breaking. No negative payable lines; constrain caps and quantity.

Within each stage, use priority descending, then stable promotion ID as tie-breaker. Compatibility must be mutual; exclusive rules suppress conflicting lower-ranked rules across overlapping targets according to a documented conflict matrix. Package savings included in the base package price are not an independent stackable promotion. Default is non-stacking; admins can allow explicit compatible groups. Do not promise “best price” unless an optimized combination strategy is separately implemented and tested. Show users what applied and why entered coupons did not apply.

## 7. Worked mixed-cart example (fictional, tax-inclusive)

Gut standalone ₹5,000; skin standalone ₹4,000; bundle selling price ₹8,000. Allocate the bundle price in the 5:4 ratio. Add ₹900 product. Apply 20% skin-component offer and 10% whole-cart coupon (cap ₹1,000). Shipping set to zero solely for this example.

| Component | Allocated base | Component discount | Cart coupon allocation | Final |
|---|---:|---:|---:|---:|
| Gut (package) | ₹4,444.44 | ₹0.00 | ₹444.44 | ₹4,000.00 |
| Skin (package) | ₹3,555.56 | ₹711.11 | ₹284.45 | ₹2,560.00 |
| Product | ₹900.00 | ₹0.00 | ₹90.00 | ₹810.00 |
| **Total** | **₹8,900.00** | **₹711.11** | **₹818.89** | **₹7,370.00** |

Example quote response:

```json
{
  "quote_id": "quote_demo_01",
  "revision": 1,
  "currency": "INR",
  "expires_at": "2026-12-05T10:15:00Z",
  "subtotal_minor": 890000,
  "discount_minor": 153000,
  "shipping_minor": 0,
  "tax_inclusive": true,
  "payable_minor": 737000,
  "applied_promotions": [
    {"id": "promo_skin_component", "version": 1, "amount_minor": 71111},
    {"id": "promo_welcome", "version": 1, "coupon": "WELCOME10", "amount_minor": 81889}
  ],
  "allocations": [
    {"line_id": "line_pkg", "component_id": "cmp_gut", "base_minor": 444444, "discount_minor": 44444, "net_minor": 400000},
    {"line_id": "line_pkg", "component_id": "cmp_skin", "base_minor": 355556, "discount_minor": 99556, "net_minor": 256000},
    {"line_id": "line_product", "component_id": null, "base_minor": 90000, "discount_minor": 9000, "net_minor": 81000}
  ],
  "rejected_coupons": []
}
```

Production quotes also include tax breakdown, shipping allocations, selected variants, price/rule versions, and any eligibility or fulfilment warnings. Display standalone comparison price only if genuine and valid; do not double-count the ₹1,000 built-in package saving as a checkout coupon.

## 8. Checkout, refunds and edge cases

- Quote is an expiring estimate, not a redemption guarantee. On order creation, atomically validate current quote eligibility and reserve stock, coupon count/budget and first-order entitlement. Concurrent checkouts must not over-redeem; release holds on timeout or cancellation. Handle late payment after reservation expiry with reconciliation, not silent double redemption.
- Persist all prices, promotion versions, parent/component allocations and tax breakdown per order. A partial refund defaults to the net amount actually paid for the refundable component (plus legally/policy-required adjustments), not the undiscounted price.
- If an order is partially cancelled and no longer qualifies for a bundle, define a transparent policy before checkout. Default proposal: do not retroactively reprice other items; disallow component cancellation when clearly disclosed and appropriate, or escalate to support. Clinical safety and consumer obligations take precedence. Never issue a negative refund.
- Set explicit coupon reuse/restoration rules for failed, fully refunded and partially refunded orders. Default: failed/unpaid attempts release reservations; paid refunded orders require policy-based restoration rather than automatic reuse.
- Support 100% discounts with a no-payment order path if allowed by finance, not fake payment callbacks. Define whether delivery/tax may remain payable.
- Use preview, automated tests, approval thresholds, audit, pause switch and discount-budget alerts. Never retroactively change confirmed order totals when an admin edits a coupon.


## v0.3 implementation note
v0.3: payment/COD policy in [20](20_INDIA_PROVIDER_INTEGRATIONS.md); all calculations integer paise, preserve immutable allocations, reserve capacity with concurrency tests. Default COD eligible products only, mixed carts containing prepaid-only items require online payment.
