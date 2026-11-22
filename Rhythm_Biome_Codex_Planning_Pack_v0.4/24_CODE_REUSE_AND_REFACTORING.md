# 24 — Code reuse, refactoring and operational patterns

[Index](00_README.md) · [Evidence](23_EXISTING_REPOSITORY_AUDIT.md) · [Implementation](21_IMPLEMENTATION_AND_QA.md)

Adopt the useful behaviour, not the legacy stack. User direction remains Expo, shared API, Supabase, web-only Admin Hub and existing brand. Maintain Next/Nest/Fastify as proposed in v0.3 unless Codex records a justified ADR and gets owner approval for a material change.

| Reference pattern | Decision | Target slice / owner |
|---|---|---|
| Radix/shadcn primitives, typed form/schema patterns | conditional component-level reuse after accessibility/license review; web only | F02 `apps/web`, shared tokens |
| Product media manifest, image crop/preview | refactor into DB metadata + worker | F04 catalogue/assets |
| staged publishing and publish status | refactor into draft/version/approval/publish | F04 content service |
| Admin product editor, sender address selector, config panels | interaction reference, split into dedicated routes | F04/F05/F14 |
| Checkout summary, progress offers, standard/express choices | reimplement against pricing and shipment capability ports | F06/F07 |
| Stripe, Sendcloud and Spain-centric business rules | do not copy; replace with India provider adapters and approved policy | F07/F09 |
| independent order/payment/delivery states, package allocations | adapt logical model, preserve existing v0.3 schema | F07/F09 |
| provider operation panel and retry recovery tests | port scenarios, not legacy service | F07/F09/F14 |
| return workflows and verified purchase reviews | reserve configurable product-only workflow; reviews optional, no health claims or inappropriate sample returns | F09/F14 / later review |
| developer simulator and setup split | recreate using fake adapters, local seed, CI and documented commands | F01 |
| Django admin bypass and fixed dev credentials mentioned in reference README | reject; use real local Auth + seeded roles, no bypass even in local | F01/F03 |
| local spreadsheet/fs content + prebuild rebuild, tracked virtualenv | reject as production architecture | F01/F04 |
| Portfolio hero and animated intro | adapt timing principles and brand assets, no blocking splash | F02/WEB-01 |
| landscape scene | unknown source; defer direct reuse, independent prototype | WEB-01/02 |

## Content editor upgrade

```mermaid
flowchart LR
 A[Admin edits draft] --> B[Validate fields and media]
 B --> C[Private staging upload]
 C --> D[Worker generates derivatives]
 D --> E[Preview mobile and web]
 E --> F[Approve version]
 F --> G[Atomic DB publish + outbox]
 G --> H[Public asset manifest / cache invalidation]
 G --> I[App and web revalidate API]
```

- Replace rebuild-on-edit with schema version, publish revision, status `draft/processing/ready/published/failed/retired`, review and audit. Old published content remains active if staging fails. Revert by publishing an approved version, not deleting history.
- Product/category/test/package assets reference existing model from 03/16; add derivative and focal metadata fields if missing. Example media metadata (illustrative, reconcile existing naming before implementation):

```json
{
  "asset_id": "asset_demo_01",
  "kind": "public_product_image",
  "alt": "Demonstration supplement carton",
  "focal_point": {"x": 0.5, "y": 0.45},
  "fit": "contain",
  "variants": [
    {"role": "thumbnail", "width": 360, "height": 480, "mime": "image/webp", "object_key": "catalog/demo/v1/thumb.webp"},
    {"role": "detail", "width": 900, "height": 1200, "mime": "image/webp", "object_key": "catalog/demo/v1/detail.webp"}
  ]
}
```

- Admin upload via authorised signed upload, verify bytes/MIME/dimensions, reject decompression bombs, normalise EXIF, worker resize, no arbitrary shell/path from request. Use accessible preview and upload progress. JSON/CSV bulk import as validated draft with dry-run, row errors and duplicate SKU check; no automatic publish or overwriting sold SKUs. Public store data only; no questionnaire/report/media mix.

## Provider operations: important addition from Sol Rasa

Map these semantics to existing provider-operation/integration event/outbox tables in 16; do not create a parallel order state machine. If fields are missing, add migration and API contract before coding.

- Persist operation UUID, operation type, target type/id, unique business/idempotency key, adapter and config version, payload digest, redacted provider reference, attempt count, status, next retry, last safe error category and actor/audit correlation.
- States: `queued → in_flight → succeeded`, `retryable_failed`, `unknown`, `permanent_failed`, `manual_review`. Store verified response/ref before progressing business state. Claim jobs transactionally; use lease expiration and recovery; never hold DB transaction through network call.
- Retry only known safe failures. If external provider might already have captured payment or created label, query provider by reference/idempotency key, reconcile, then resume locally. Never blindly retry or switch provider after timeout. Manual review if no safe lookup. Cancellation/refund/shipment void are separate explicit operations.
- Admin sees status, attempts, last update, redacted reference, reconcile action, reason and safe retry eligibility. No raw webhook payload, secrets or unrestricted replay button. Role scope and audit required. Provider configs are versioned; historical operations stay pinned; payment settlement change requires approval.

```mermaid
flowchart TD
 A[Persist operation] --> B[Worker claims]
 B --> C[Call adapter with stable key]
 C -->|Verified success| D[Save provider reference]
 D --> E[Apply domain transition once]
 C -->|Timeout or uncertain| F[Mark unknown]
 F --> G[Provider lookup / reconcile]
 G -->|Already succeeded| D
 G -->|Confirmed absent; safe| B
 G -->|Unresolved| H[Manual review]
 C -->|Permanent error| H
```

## Commerce and support workflow improvements

- Orders screen separates payment, fulfilment, shipment and sample/test milestones. Package-level labels and item allocations support partial fulfilment. Show customer action eligibility from server, never a hardcoded five-minute rule. Cancellation deadline, return window, refund eligibility and operational auto-ready require owner-approved policy; default automated shipment disabled until approved. Never equate specimen return with merchandise return.
- Checkout summary displays line pricing, per-component allocation, offer reason, delivery rate, tax, final amount and quote expiry; use integer INR paise. Show threshold progress only from server eligibility, no manipulative urgency. COD tracked separately. Delivery method options derived from origin/destination, weight and carrier capability, rechecked when address/cart changes.
- Optional post-delivery verified product reviews: only delivered purchased eligible item, moderation/claims review, one review per item, no sensitive health content in public reviews. Scope and policy approval required; not a new MVP requirement. Support ticket may link order/sample reference with least-privilege access.
- Developer simulator uses synthetic products, accounts, test bookings, scenario clock and fake providers; scenarios: normal paid, late capture, duplicate webhook, paid then cancellation, ambiguous label, partial refund, COD remittance, sample rejection. Production fails startup if mock mode or dev seeds configured. No shared passwords or copied Sol Rasa data.

## Acceptance tests from reference patterns

| ID | Scenario | Required proof |
|---|---|---|
| REF-01 | publish invalid draft/worker fail | current version unaffected, safe error and retry, no rebuild |
| REF-02 | publish valid product/media | both clients fetch revision, no stale price accepted, derivatives and alt visible |
| REF-03 | repeated fulfilment Ready | same shipment/provider reference, one external creation |
| REF-04 | provider response saved, worker stops before local transition | resume transition without second external operation |
| REF-05 | pending/unknown label creation | blocked duplicate; reconcile or manual queue |
| REF-06 | failed operation retains saved response | verify response before admitting retry |
| REF-07 | prior full/partial refund exists | reconcile allocations, no double refund |
| REF-08 | checkout timed out after capture | verified lookup, one confirmed order/booking; no second gateway charge |
| REF-09 | permission/policy change | server rejects stale action; role/ownership and audit verified |
| REF-10 | fake provider in prod, tracked env/cache | startup/CI fails safely |

Codex must record a reuse ledger: source repo/revision/path, intended target, observed behaviour, decision, license/ownership check, security review, tests and evidence. Use the smallest reviewed adaptation; if blocked, implement a clean equivalent under new contracts. No direct imports from external reference checkouts.
