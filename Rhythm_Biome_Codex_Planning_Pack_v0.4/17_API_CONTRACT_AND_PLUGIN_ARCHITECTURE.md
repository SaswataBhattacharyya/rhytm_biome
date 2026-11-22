# 17 — API contract, modules and replaceable provider plugins

[Index](00_README.md) · [API inventory](02_BACKEND_ARCHITECTURE_AND_APIS.md) · [OpenAPI starter](18_OPENAPI.yaml) · [Database](16_DATABASE_SCHEMA_AND_MIGRATIONS.md)

## Runtime architecture

Use a TypeScript monorepo with pnpm workspaces, Expo Router mobile, Next.js website/admin, NestJS with Fastify adapter for API (proposed default; no duplicate business logic in Next.js routes), PostgreSQL via a typed SQL layer and migrations in Supabase CLI. One API deployment and separate worker process from same repo. No microservices, Redis or Kubernetes by default. Use Postgres outbox/jobs initially. Expo SDK stable compatible with native SDKs at build time, Hermes, release build measurements, locked dependencies; run `expo-doctor` and native SDK compatibility spike before locking. Keep the API separate from web rendering even when deployed on one server. No real secrets in repo.

```
apps/{mobile,web,api,worker}
packages/{contracts,api-client,validation,design-tokens,config,testing}
apps/api/src/modules/{identity,catalog,pricing,orders,payments,logistics,clinical,
  questionnaires,reports,wellness,progress,notifications,assistant,admin,future}
apps/api/src/integrations/{payments,logistics,lab,maps,push,whatsapp,calendar,ai,storage}
supabase/{migrations,seed.sql,tests}
```
Each module contains controller, application use cases, domain logic, repository ports, infra implementations and tests. One module owns its tables and mutations. Cross-module transactions through application orchestration, asynchronous side effects through outbox; avoid HTTP between modules in same process. Clients share TS contracts, validation, generated client, design tokens, not heavyweight native components or database models. Feature query keys scoped by user, do not use one store for all data. Keep transient view state local; TanStack Query for server state; SQLite for offline drafts/outbox; secure token/key storage separately.

```mermaid
flowchart LR
  UI[Expo / Next UI] --> SDK[Typed API client]
  SDK --> API[REST auth + validation]
  API --> UC[Domain use case]
  UC --> REPO[Repository port]
  REPO --> DB[(Supabase Postgres)]
  UC --> OUT[(Transactional outbox)]
  OUT --> WORK[Worker]
  WORK --> PORT[Provider interface]
  PORT --> A[Vendor adapter]
  A --> V[External vendor]
  V --> WH[Verified webhook inbox]
  WH --> UC
```

## API conventions and code generation

`/v1` REST prefix; OpenAPI 3.1 in [18](18_OPENAPI.yaml) machine-readable core starter, with explicit extension backlog. Before implementing a route complete its request/response schemas and examples; generate types with openapi-typescript and use a typed fetch wrapper or equivalent. No `any` for money, identity, health answers or provider state. Request validation server-side, generated types don't replace it. Single `data` envelope; list `data` array + `meta.next_cursor` or null, errors `{error:{code,message,request_id,details?}}`. Never return stack traces or PHI in error details. ISO UTC dates, ISO local date, IANA timezone, paise integers, UUID identifiers (provider external refs strings). Query cursor opaque, bounded limit default 20/max 100. Strict allowed filtering/sorting. Public safe cache ETag + max-age; private no shared cache. `/health/live` and `/health/ready` internal/minimal. Compatibility: additive fields allowed, breaking changes new API version or negotiation, tolerate unknown optional UI component with fallback. Client sends platform/build/capabilities, not trusted for authorization.

Auth: consumer obtains session from Supabase Auth; app bearer access token, website server exchanges secure HttpOnly SameSite cookie for verified JWT, CSRF checks for cookie-auth state changes. Backend validates token and ownership; admin requires verified staff role and MFA; no client-generated owner ID. Public config/catalog optionally unauthenticated. Webhooks use independent provider verification, not user bearer auth. Every action rechecks feature gate, role and current state. Errors: 400 malformed, 401 invalid session, 403 unauthorized/feature disabled, 404 missing or inaccessible resource, 409 version conflict/invalid state/idempotency mismatch, 422 valid JSON but invalid answer/quote, 429 throttled, 503 upstream unavailable. Exponential jitter retries for safe GET and idempotent writes only, bounded timeout; never retry ambiguous payment using new key without lookup.

Idempotency-Key on order create, payment session, refund, submit, activation, pickup, assistant confirmation and other side effects. Store actor+operation+key+body hash and result in transaction; same key/body returns prior result; mismatched body 409. Optimistic revision via request `base_revision` or If-Match (choose per contract); mismatch returns current revision, client retains draft. Sync batch each has mutation UUID, operation allowlist, entity, base revision, typed payload; partial result per item. Offline final submit/payment/coupon reservation forbidden. See [10](10_SUPABASE_DATA_AND_SYNC.md).

## Provider ports (TypeScript design, not working implementations)

```ts
interface PaymentPort {
  capabilities(ctx: CheckoutContext): Promise<PaymentCapabilities>;
  createSession(input: PaymentSessionInput): Promise<PaymentSession>;
  retrievePayment(ref: PaymentRef): Promise<VerifiedPayment>;
  verifyWebhook(raw: Uint8Array, headers: Headers): Promise<PaymentEvent>;
  refund(input: RefundInput): Promise<RefundResult>;
  listSettlements(cursor?: string): Promise<SettlementPage>;
}
interface LogisticsPort {
  checkServiceability(input: ShippingInput): Promise<Serviceability>;
  createShipment(input: ShipmentInput): Promise<ShipmentRef>;
  schedulePickup(input: PickupInput): Promise<PickupResult>;
  getTracking(ref: ShipmentRef): Promise<TrackingTimeline>;
  cancelShipment(ref: ShipmentRef): Promise<CancelResult>;
  verifyWebhook(raw: Uint8Array, headers: Headers): Promise<ShipmentEvent>;
}
```
Analogous ports: LabPort (`registerSample`, `getStatus`, `importValidatedResult`), MapPort (`search`, `reverse`, `getDetails`), PushPort (`send`, `getReceipts`), WhatsAppPort (`sendTemplate`, `verifyWebhook`), CalendarPort (`create/update/delete` for authorized OAuth only; device export client adapter), SpeechPort (`transcribe`), AssistantPort (`proposeAction`), AssetPort (`issueUpload`, `issueDownload`, `delete`). Use typed capability flags: available payment methods, COD, pickup slots, sample-approved, live GPS, verified webhooks, map evidence, refund/partial refund. Missing capability returns explicit unavailable, not fake success. Provider configs versioned, select by domain/environment and record chosen provider on attempt/shipment. Changing config affects new transactions only, existing ones stay routed to recorded provider. Never auto-failover a charge after ambiguous provider timeout.

Each vendor adapter normalizes errors to transient/permanent/unknown, redacts logs, sets timeouts, verifies raw webhook bytes where required, deduplicates provider events, and maps state transitions. If provider lacks signed events, use documented auth and reconcile by authenticated API before consequential updates. Use deterministic fake ports for local/CI, not production. Add contract tests per provider, sandbox checks and manual real-device tests. Disabled future features do not load native SDK or make network calls; backend rejects create/execute, but privacy deletion and revocation remain available. No runtime downloadable executable plugins; plugin here means compile-time adapter behind a stable interface, configured server-side.

## Event/worker delivery

Persist outbox alongside domain write. Worker claims via lease/SKIP LOCKED, commits claim, executes external call with stable operation reference, then marks result. Retry with jitter, bounded attempts, dead letter queue with role-gated replay and audit. Reconcile orphan payment/shipping callbacks against provider; stale/out-of-order events never downgrade completed state. Webhooks persist normalized event + hash after verification, return 2xx only after durable acceptance, process asynchronously. Strip or protect provider payloads, no answer values in generic events. Observe queue lag, failures and settlement discrepancies, not contents.

## Contract completion gates

The YAML defines core client flow and named schemas; see its `x-contract-status`. Remaining admin workflows, integrations, support, calendar OAuth, future professional/ads/media endpoints and detailed report component schema must be expanded and validated before those slices ship. Do not infer an endpoint from a UI route or create parallel synonyms: use existing route inventory, update YAML/codegen/tests together, record ADR for breaking decisions. All routes need validation, auth tests, error mapping and fixtures. Pricing calculations live on server; client only renders allocations. Use mock server from OpenAPI during UI development; never embed production keys.


## v0.4 repository-informed addition

Extend existing API/worker contracts as needed for [24](24_CODE_REUSE_AND_REFACTORING.md) publish status and safe provider reconciliation. Use explicit unknown state on ambiguous external outcomes; no blind retry/failover. R0 reconciles schemas/openAPI before implementation.
