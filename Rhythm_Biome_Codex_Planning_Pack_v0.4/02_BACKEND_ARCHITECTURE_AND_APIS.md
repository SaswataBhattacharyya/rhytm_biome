# 02 — Backend architecture, APIs and integrations

[Planning index](00_README.md) · [Content contracts](03_CONTENT_MODELS_AND_JSON_CONTRACTS.md)

## 1. Recommended architecture

Start with a modular monolith exposing versioned REST/JSON APIs, backed by a relational database, object storage, a job queue and a durable event outbox. Keep module boundaries explicit so that high-load integrations can be extracted later. Supabase PostgreSQL, Auth and Storage are the selected foundation; Expo mobile, recommended Next.js web and Node/TypeScript API share domain contracts. Hosting and integration vendors remain open.

```mermaid
flowchart LR
    APP[Mobile app] --> GW[API gateway / auth]
    WEB[Consumer website] --> GW
    ADM[Admin web app] --> GW
    PRO[Future professional portal] --> GW
    ADV[Future advertiser portal] --> GW
    GW --> CORE[Domain modules]
    CORE --> DB[(Supabase PostgreSQL: scoped domains)]
    CORE --> OBJ[Supabase Storage / private reports]
    CORE --> OUT[Transactional outbox]
    OUT --> WORK[Queue workers]
    WORK --> INT[Provider adapters]
    INT --> EXT[Payments / courier / lab / messaging / AI]
    EXT --> WH[Signed webhook intake]
    WH --> WORK
    CORE --> AUD[Audit and observability]
```

## 2. Domain ownership

| Domain | Entities and responsibility |
|---|---|
| Identity & consent | User, session, profile, roles, preferences, consent records |
| Content & catalog | Product, SKU, test definition, package, media, taxonomy, layout, version |
| Pricing | Price list, promotion, coupon, quote, redemption, discount allocation |
| Commerce | Cart, order, order line, payment, refund, invoice, inventory reservation |
| Fulfilment | Shipment, warehouse, pickup, tracking events, courier adapter |
| Testing | Test instance, kit, barcode, sample, collection, lab QC, lifecycle |
| Questionnaires | Form definition, immutable version, assignment, draft, response |
| Reports | Template, metric set, report instance, scientific review, published version |
| Wellness | Supplement routine, dated daily log, observations, trend aggregation |
| Assistant | Conversation, allowed tool actions, confirmations, action audit |
| Notifications | Event, template, preferences, delivery attempt, reminder schedule |
| Admin configuration | Provider reference, secret reference, addresses, roles, flags, audit |
| Advertising | Slot, advertiser, campaign, creative, placement decision, non-health events |
| Progress | User-scoped derived metrics, coverage and scientifically comparable report views |
| Professional support (future) | Verified practitioner, availability, appointment, scoped access grant, encounter |
| Health media (future) | Consent, private asset, log attachment, comparison, deletion lifecycle |
| Calendar/maps | Calendar connection and event mapping; address coordinates, tracking location evidence |

A domain owns writes to its data; other domains use internal APIs/events. Advertisers never access protected health stores. Inventory counts, payment totals and report publication are authoritative on the server.

## 3. API conventions

- Base path `/v1`, JSON UTF-8, opaque IDs; dates ISO 8601 UTC except local-date logging. Monetary amounts are integers in minor units (INR paise in examples).
- Separate public catalog, authenticated user, admin, advertiser and webhook authorization boundaries; never accept a user ID from the client as proof of ownership.
- Mutation idempotency keys for checkout, payment creation, refunds, booking-related requests and assistant executions. Replay safe; reject same key with different payload.
- Standard pagination (`cursor`, `limit`), filtering, locale, version and ETag/conditional GET where appropriate. Use `If-Match` for conflicting admin edits.
- Use server-side price calculation and state validation; clients cannot set payment success, report status, lab status, discount totals or admin permissions.
- Return stable machine-readable errors plus safe messages and request IDs. Never include secrets or clinical data in error logs.
- Maintain OpenAPI definitions, JSON Schemas and contract tests before implementation. Sample JSON in this pack is not a formal schema.

Example error:

```json
{
  "error": {
    "code": "QUOTE_EXPIRED",
    "message": "Refresh your cart to continue.",
    "request_id": "req_demo_001"
  }
}
```

## 4. Consumer API inventory (proposed)

Endpoints are representative; define exact bodies, permissions and state transitions in OpenAPI later. All paths below are relative to `/v1`.

| Method / path | Purpose |
|---|---|
| Supabase Auth password recovery | Auth owns recovery code generation, verification and sessions. Configured SMTP delivers the code. See [provider plan](20_INDIA_PROVIDER_INTEGRATIONS.md#password-recovery-code-delivery). |
| GET/PATCH `/me` | Profile |
| GET/PUT `/me/preferences`, `/me/consents` | Channel settings and consent state/history |
| GET/POST `/me/addresses` | Saved addresses |
| GET/PATCH/DELETE `/me/addresses/{id}` | Address management; past order snapshots retained |
| GET `/app/config`, `/app/layouts/{screen}` | Public-safe flags, supported layouts and minimum app version |
| GET `/catalog/products`, `/catalog/products/{slug}` | Published catalog and SKUs |
| GET `/catalog/tests`, `/catalog/tests/{id}`, `/catalog/packages`, `/catalog/packages/{id}` | Published test and package content |
| POST `/serviceability/check` | Delivery/pickup feasibility by postal code and item constraints |
| POST `/carts`, GET `/carts/{id}` | Create/retrieve cart |
| PUT/DELETE `/carts/{id}/items/{line_id}` | Set quantity or remove (new line via client-generated opaque ID) |
| POST `/carts/{id}/quote` | Price, tax, delivery, promotions and allocations; optional coupon codes |
| POST `/orders` | Create pending order from valid quote, reserve inventory |
| POST `/orders/{id}/payment-sessions` | Provider checkout session; no raw card data |
| GET `/orders`, `/orders/{id}` | History and details |
| GET `/orders/{id}/shipments` | Split product/kit tracking |
| POST `/orders/{id}/cancellation-requests` | Request cancellation; server checks eligibility |
| GET `/me/tests`, `/me/tests/{id}` | Test-instance summaries and status |
| GET `/me/tests/{id}/questionnaires` | Assigned form versions and status |
| GET `/me/questionnaires/{id}` | Definition + draft state |
| PATCH `/me/questionnaires/{id}/draft` | Autosave answers with revision checking |
| POST `/me/questionnaires/{id}/submit` | Validate and submit reviewed responses |
| POST `/me/tests/{id}/kit-activation` | Bind barcode after server verification |
| POST `/me/tests/{id}/pickups` | Request pickup slot |
| GET `/me/tests/{id}/timeline` | Kit, sample and lab events |
| GET `/me/reports`, `/me/reports/{id}` | Authorized, released report data |
| POST `/me/reports/{id}/download-link` | Short-lived signed PDF URL |
| GET `/me/routines`, POST `/me/routines` | Supplement routine |
| PATCH/DELETE `/me/routines/{id}` | Update or end schedule |
| GET `/me/logs?from=...&to=...` | Date-range logging and missing dates |
| GET/PUT `/me/logs/{local_date}` | Read/write one dated log (revision check) |
| GET `/me/trends?from=...&to=...` | Aggregates, coverage and missingness |
| GET `/me/notifications`, PATCH `/me/notifications/{id}` | Inbox and read state |
| POST `/assistant/sessions`, `/assistant/sessions/{id}/messages` | Text/voice transcript and proposed actions |
| POST `/assistant/actions/{id}/confirm` | Confirm and execute authorized action |
| POST `/me/privacy/requests` | Export/deletion request workflow |

Example server-side quote request:

```json
{
  "delivery_address_id": "addr_demo_01",
  "coupon_codes": ["WELCOME10"],
  "currency": "INR"
}
```

The order creation body carries the quote ID and quote revision, not user-supplied totals. See [05](05_PRICING_DISCOUNTS_AND_COUPONS.md) for the quote response and calculation rules.

## 5. Admin and advertiser API boundaries

Admin paths use `/v1/admin/...`; advertiser paths use `/v1/advertiser/...`. Separate permissions for read/create/edit/review/publish/disable. Typical admin resources: `catalog/products`, `catalog/skus`, `catalog/tests`, `catalog/packages`, `media`, `questionnaires`, `report-templates`, `log-templates`, `price-lists`, `promotions`, `coupons`, `warehouses`, `lab-locations`, `providers`, `settlement-configs`, `notification-templates`, `feature-flags`, `orders`, `tests`, `reports`, `audit-events`, `advertisers`, `campaigns`.

For publishable content: `POST /admin/{resource}/{id}/versions` creates draft; `POST .../versions/{version}/submit-review`, `/approve`, `/publish`, `/retire` enforce workflow. Provider secret updates use write-only operations, never general config reads. Advertiser endpoints see only their own accounts, campaigns, assets and aggregated reports. See [04](04_ADMIN_HUB_AND_OPERATIONS.md) and [07](07_ADVERTISING_AND_ADVERTISER_PORTAL.md).

## 6. Integrations and events

| Adapter | Responsibilities |
|---|---|
| Payment | Hosted checkout, verified webhooks, capture, refund, reconciliation, settlement references |
| Courier | Serviceability, shipment label, outbound delivery, pickup scheduling, return tracking |
| Laboratory/LIMS | Sample accession, QC/rejection, processing, approved structured results; optional manual fallback |
| Push | Device token management and generic/private-safe notification delivery |
| WhatsApp | Opt-in, approved template mapping, message status, opt-out |
| AI/speech | Transcript handling, model gateway, approved action tools, privacy controls |
| Object storage | Signed upload/download, access policy, scanning, image derivatives and PDF versioning |

Key events: `order.payment_confirmed`, `order.cancelled`, `payment.refunded`, `shipment.updated`, `test.created`, `questionnaire.submitted`, `sample.received`, `sample.rejected`, `report.published`, `routine.updated`, `daily_log.saved`, `notification.requested`, `promotion.published`.

Events contain ID, type, version, occurrence time and minimal entity references. Do not put questionnaire answers or report content in general-purpose event messages.

```mermaid
sequenceDiagram
    participant App
    participant API
    participant Pay as Payment provider
    participant Queue as Outbox / workers
    App->>API: Create order using valid quote + idempotency key
    API->>Pay: Create checkout session
    API-->>App: Session reference
    App->>Pay: Hosted payment UI
    Pay->>API: Signed payment webhook
    API->>API: Verify signature, amount, currency, order and deduplicate
    API->>Queue: Commit confirmed order and event atomically
    Queue->>API: Assign tests, allocate inventory, create fulfilment tasks
    Queue->>Queue: Schedule notification
    App->>API: Fetch verified order status
```

Validate provider signatures on raw request bodies where required; use timestamp/replay controls, unique event IDs, retry/backoff, dead-letter queue and manual reconciliation. Handle out-of-order status callbacks via legal transitions and provider verification. A failed fulfilment task does not reverse a successful payment automatically; surface it for resolution. Never confirm payment from a client redirect alone.

## 7. Deployment, security and reliability

Separate dev/staging/production, provider test/live accounts, scoped service identities and managed secrets. Encrypt transport and stored sensitive data, enforce object-level authorization, restrict health-data access by role and purpose, protect exports and backups, redact telemetry and use audit trails. Define retention/deletion schedules and restore tests with legal/clinical input. Use rate limits, abuse monitoring, dependency scanning, CI/CD and migration/rollback procedures. Provider outage, duplicate webhook, inventory race, expired quote and invalid sample are mandatory integration test cases.

## 8. v0.2 API extensions
All routes relative to `/v1`; proposals only. Use ownership checks, versioned schemas and server feature enforcement. See [10](10_SUPABASE_DATA_AND_SYNC.md) for sync contracts and [12](12_USER_ANALYTICS_AND_PROGRESS.md) for metric definitions.

| Method/path | Purpose |
|---|---|
| GET `/me/bootstrap` | Compact authenticated dashboard + revisions + flags; no complete report or health history |
| GET `/me/sync?cursor=...` | User-scoped changes and tombstones; pagination/expiry |
| POST `/me/sync/mutations` | Allowlisted offline draft/log mutations with per-item idempotency and revision |
| GET `/me/progress?from=...&to=...&domain=...` | Coverage, adherence, symptom series and comparable report references |
| GET `/me/progress/metrics/{id}` | Metric drilldown and provenance |
| POST `/maps/search`, `/maps/reverse-geocode` | Rate-limited provider proxy, minimal request data |
| GET `/shipments/{id}/map` | Verified tracking/map evidence and timestamp, or unavailable |
| POST `/me/devices`, DELETE `/me/devices/{id}` | Register or revoke own push token (DELETE by device ID) |
| GET/POST `/me/calendar/events` | Explicit calendar export intent and mapping |
| DELETE `/me/calendar/connections/{id}` | Disconnect optional synced calendar |
| GET/PUT `/admin/features/{key}` | Role-gated rollout, kill switch, audit |
| GET `/professionals`, POST `/consultations` | Future approved directory / own booking; separate practitioner routes in 14 |
| POST `/me/health-media/upload-intents`, `/me/health-media/{id}/complete` | Future gated signed upload and validation |
| GET/DELETE `/me/health-media/{id}` | Future authorized access/deletion |

All protected routes validate Supabase access token, resolve actor and role, check ownership and apply DB authorization. Public/mobile keys are never elevated; server-only jobs with elevated role must explicitly scope each operation. Calendar OAuth, media and professional creation return `FEATURE_DISABLED` when unavailable; revocation/deletion of existing data remains possible after shutdown. The website-only Admin Hub publishes shared versioned configuration via the same service; a config revision or event invalidates client caches. Sensitive data responses use private/no-store HTTP caching; mobile encrypted cache is explicit and separate.


## v0.3 implementation note
v0.3 implementation defaults and API starter: [17](17_API_CONTRACT_AND_PLUGIN_ARCHITECTURE.md), [18](18_OPENAPI.yaml). Core paths in YAML; complete additional planned endpoints before implementation. Use Supabase Auth directly for auth, not duplicate OTP proxy by default. `/me/progress` is canonical; `/me/trends` is an earlier proposed alias, do not implement duplicate endpoint. All new money fields explicitly suffixed `_paise`. Earlier examples use illustrative IDs; production internal UUID. Provider webhooks use raw body verification, not consumer JWT.
