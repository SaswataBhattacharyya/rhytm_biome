# 07 — Advertising spaces and future advertiser platform

[Planning index](00_README.md)

## 1. Strategy

Reserve app layout components, slot identifiers and a feature flag now; launch paid ads only after privacy, clinical safety, brand policy and advertiser operations are approved. When ads are off or no approved campaign is eligible, slots collapse completely. No dependence on ad revenue or third-party tracking for core functionality.

## 2. Proposed placements

| Slot ID | Location | Creative | Phase / guardrail |
|---|---|---|---|
| `home_feed_01` | Home, below core actionable cards | 2:1 banner | Later; not between urgent health tasks |
| `explore_banner_01` | General public Explore landing | 2:1 banner | Later; contextual to general marketplace only |
| `explore_feed_01` | General product discovery feed | 1:1 native card | Later; visually labelled and distinguishable |
| `education_footer_01` | General educational content, if built | 2:1 banner | Later; no personalized report content |

**No ads:** onboarding/consent, eligibility, test questionnaire, sample collection instructions, payment/checkout, personal report pages, daily log, symptom-driven screens, private notifications, account/privacy screens or AI health conversations. Do not infer health interests from category browsing for ad targeting. Keep general contextual ads independent of any health-related page or profile. Editorial recommendations and paid placements are separate records; sponsors cannot influence clinical findings or ranking of scientific recommendations.

Display persistent “Sponsored” label, accessible imagery, clear CTA, advertiser identity and safe destination. Limit frequency, avoid interstitials/autoplay, preserve accessibility and provide hide/report controls. No blank placeholders when disabled.

## 3. Advertiser onboarding

```mermaid
flowchart TD
    A[Advertiser applies / invitation] --> B[Business identity and contact verification]
    B --> C[Review category, products, claims and policy]
    C --> D{Approved advertiser?}
    D -- No --> E[Reject / request corrections]
    D -- Yes --> F[Portal access and billing agreement]
    F --> G[Create campaign and upload creative]
    G --> H[Creative, landing page and placement review]
    H --> I{Approved campaign?}
    I -- No --> J[Revise and resubmit]
    J --> H
    I -- Yes --> K[Schedule and activate within budget]
    K --> L[Aggregated performance reporting]
    L --> M[Pause / renew / expire]
```

Future external portal: organization profile, role-based member invitations, business/brand details, approved categories, billing and tax details as applicable, campaign name and dates, budget, placement selection, creative upload/preview, destination URL, status, invoices and aggregate metrics. Admin reviews advertiser identity, claims evidence, product categories, creative and destination. Health-related ads require qualified review; reject unsupported health claims, misleading cures, unsafe products and privacy-invasive destinations. No advertiser can self-publish or access user health information.

Start with manually approved direct-sold fixed-duration or fixed-fee placements; add CPM/CPC billing only after event validation, fraud controls and reconciliation are robust. Advertiser payments are a separate B2B billing ledger from consumer commerce; use verified provider accounts, invoices and approved policy.

## 4. Modular ad content contracts

```json
{
  "slot_id": "home_feed_01",
  "screen": "home",
  "component_type": "sponsored_banner",
  "aspect_ratio": "2:1",
  "enabled": false,
  "max_impressions_per_session": 1,
  "allowed_campaign_categories": ["approved_general_wellness"],
  "fallback": "collapse"
}
```

```json
{
  "id": "camp_demo_01",
  "advertiser_id": "adv_demo_01",
  "version": 1,
  "status": "draft",
  "slot_ids": ["home_feed_01"],
  "creative": {
    "asset_id": "asset_ad_demo",
    "headline": "Example sponsored banner",
    "cta": "Learn more",
    "destination": {"type": "approved_https", "url": "https://example.invalid/sponsor"},
    "disclosure": "Sponsored"
  },
  "schedule": {"starts_at": "2026-12-01T00:00:00Z", "ends_at": "2026-12-31T23:59:59Z"},
  "billing": {"model": "fixed_fee", "currency": "INR", "budget_minor": 1000000},
  "targeting": {"mode": "general_context_only", "locale": ["en-IN"]},
  "review_status": "pending"
}
```

Consumer endpoint proposal: `GET /v1/placements/{slot_id}` returns approved renderable creative and expiring opaque impression token, or no fill. No user health data, purchase history of health products, test type, report access, questionnaire or symptom values in the request or selection process. Server checks placement feature flag, content safety, campaign dates, available quota, review status and frequency controls. Use first-party delivery and safe URL allowlisting, not arbitrary advertiser scripts or SDK trackers.

Future endpoints: `POST /v1/placements/events` for deduplicated impression/click events; `/v1/advertiser/profile`, `/campaigns`, `/assets`, `/campaigns/{id}/submit-review`, `/campaigns/{id}/metrics`, `/invoices`; `/v1/admin/advertisers`, `/campaigns`, `/placements`, `/campaigns/{id}/approve`, `/pause`. Actual authentication and event definitions belong in the formal API specification.

## 5. Privacy, analytics and moderation

Do not target or measure ads using microbiome results, test ownership, purchases of sensitive products, questionnaire answers, symptom logs, AI transcripts, menstrual data or inferred health categories. Do not transmit raw user identifiers or health information to advertisers, ad networks, tracking pixels or destination URLs. Keep ad logs isolated; use minimal first-party session-level controls, short-lived event tokens and limited retention. No cross-app tracking, audience exports, retargeting or individual conversion paths. A general home slot is not allowed to personalize from that user's health dashboard.

Report aggregate eligible impressions, clicks, click-through rate, delivery by slot/date and approved spend/invoice amounts with minimum aggregation thresholds. Define valid impression visibility, bot/duplicate filtering and metrics reconciliation before charging by impression/click. No claims of clinical effectiveness. Provide campaign pause, global kill switch, creative revision review, user complaint workflow and prompt takedown. Legal/privacy/product review must validate the model before activation.

## 6. Shared future-feature architecture (v0.2)
Advertising stays off in production initially: no SDK initialization, data collection, ad network calls or blank placements. Reserve API/layout contracts and feature registry entries now; enable onboarding/campaign flows only in approved staging or later pilot following review. Apply the same flag and role enforcement to future practitioner onboarding and image uploads, while keeping their data domains separate from ads. See [14](14_PROFESSIONAL_SUPPORT_AND_HEALTH_MEDIA.md).


## v0.3 implementation note
v0.3: reserve finite component slots and API contracts, no ad SDK/init or permission in launch app. Admin and advertiser screens in [19](19_WEB_ADMIN_AND_PORTALS.md); backend flag off by default.
