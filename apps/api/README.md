# Rhythm Biome synthetic pilot API

The API is a NestJS application with the Fastify adapter. It verifies Supabase Auth access tokens using the configured issuer's asymmetric JWKS. The database uses a private schema, a limited runtime login, and per-transaction row policies. Use only generated synthetic data. Starting the API requires `RB_SYNTHETIC_PILOT=1`. The default local profile binds to loopback.

From the workspace root, install and build with `npm ci` and `npm run build`. To check generated client types, run `npm run contract:generate -w @rb/api-client -- --check`. Regenerate without `--check` when the implemented OpenAPI routes change.

## Private staging setup

1. Use a separate Supabase project. Disable public signup, use an active ES256 or RS256 JWT signing key, and provision synthetic reviewer accounts. Apply the SQL migrations in order with an operator connection and seed the sample catalogue. Give the API a separate login that inherits `rb_api`.
2. On the Node host, set `RB_API_PROFILE=staging`, `RB_SYNTHETIC_PILOT=1`, `SUPABASE_AUTH_ISSUER=https://<project-ref>.supabase.co/auth/v1`, `WEB_ORIGIN=https://<staging-site>`, and the host-assigned `PORT`. Set `DATABASE_URL` in the host's secret store using the restricted login and the direct or session-pooler PostgreSQL connection. Staging verifies the database certificate and hostname. Omit TLS query options from the URL and set `RB_DATABASE_CA_PEM` to the trusted database CA in PEM format when the default trust store needs it.
3. Serve the API behind HTTPS and restrict staging ingress to reviewers and test devices. Configure the browser origin exactly. CORS only governs browser requests. Start the API and check `GET /healthz` through the staging ingress. This is a liveness probe. The database role and connection are verified on startup.
4. For web builds, set `NEXT_PUBLIC_RB_API_BASE` to the staging API origin, `NEXT_PUBLIC_RB_AUTH_BASE` to the issuer above, `NEXT_PUBLIC_RB_AUTH_PUBLISHABLE_KEY` to the project's publishable key, and `NEXT_PUBLIC_RB_CATALOG_SOURCE=api`. Leave production indexing disabled. Use the equivalent `EXPO_PUBLIC_RB_*` values for Android and iOS. The publishable key is the only Supabase API key needed by these clients. Keep database credentials and payment secrets server-side.
5. Check synthetic sign-in and refresh, account isolation, web and Android cart sync, and checkout through delivery quote and sandbox order. Exercise a rejected request, retry and return navigation on web and Android before handing out reviewer access. Run the provider test-mode payment and reconciliation walkthrough separately before considering a paid pilot.

[Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys) · [Connecting to PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Database TLS](https://supabase.com/docs/guides/platform/ssl-enforcement)

## Fresh local environment

Reuse the existing services if they are already running. These commands create two dedicated containers and two local fixture files. The database on port 55432 is disposable. The passwords below are public placeholders for these loopback-only test roles. The signing key and account passwords are generated separately with mode 0600.

```bash
docker network create rhythm-biome-pilot
docker run -d --rm --name rhythm-biome-foundation-test --network rhythm-biome-pilot \
  -e POSTGRES_PASSWORD=local-test-admin -p 127.0.0.1:55432:5432 \
  postgres@sha256:a77aa70e641402a21411b92b721c58d10f23b50ae5fdd2333efd22d166e1e5f7
docker exec rhythm-biome-foundation-test pg_isready -U postgres
# Continue once pg_isready reports that PostgreSQL accepts connections.
docker exec -i rhythm-biome-foundation-test psql -U postgres -v ON_ERROR_STOP=1 --single-transaction \
  < supabase/migrations/20261118000100_daily_foundation.sql
docker exec rhythm-biome-foundation-test psql -U postgres -v ON_ERROR_STOP=1 -c \
  "create role rb_test login password 'local-test-api'; grant rb_api to rb_test; create role rb_auth login password 'local-test-auth'; create schema auth authorization rb_auth;"

node apps/api/scripts/generate-auth-fixture.mjs /tmp/rhythm-biome-pilot-auth.env /tmp/rhythm-biome-pilot-accounts.json
docker run -d --rm --name rhythm-biome-pilot-auth --network rhythm-biome-pilot \
  --env-file /tmp/rhythm-biome-pilot-auth.env -p 127.0.0.1:55433:9999 supabase/gotrue:v2.197.0
```

Run the API in a separate terminal.

```bash
RB_SYNTHETIC_PILOT=1 \
  DATABASE_URL=postgresql://rb_test:local-test-api@127.0.0.1:55432/postgres \
  SUPABASE_AUTH_ISSUER=http://127.0.0.1:55433 WEB_ORIGIN=http://localhost:3210 PORT=3211 \
  npm run start -w @rb/api
```

Run the real sign-in smoke test after `http://127.0.0.1:55433/health` responds. The smoke provisions both `example.test` accounts in local Auth and exercises check-in, isolation, refresh and logout. It does not print fixture passwords or tokens.

```bash
RB_SYNTHETIC_ACCOUNTS_FILE=/tmp/rhythm-biome-pilot-accounts.json node apps/api/scripts/auth-smoke.mjs
```

API paths and response shapes are in [the core contract](../../Rhythm_Biome_Codex_Planning_Pack_v0.4/18_OPENAPI.yaml). The generated `@rb/api-client` handles the currently implemented paths. Framework reference for the HTTP adapter and JWT verification. [NestJS Fastify guide](https://docs.nestjs.com/techniques/performance) · [Supabase JWT guide](https://supabase.com/docs/guides/auth/jwts)

## Pilot behavior

- Web preview uses the local API at `http://127.0.0.1:3211` and Auth at `http://127.0.0.1:55433`. Android can use the same loopback addresses with ADB reverse for ports 3211 and 55433. Auth is a standalone local GoTrue service. Its auth endpoints are directly under the base URL.
- Use an exact `Idempotency-Key` on each consent or log write. Keep it with the queued payload across network failures or process restarts. Use `base_revision: 0` for a missing day. Once a log exists, use its current revision. A stale revision or reusing a key for changed data returns 409. Keep the unsent change and show a reload/reconcile choice.
- Current definition ID is `7ec13659-af4c-4ccf-b7c0-778ee655deed`. Allowed manual mood values are `low`, `meh`, `okay`, `good`, and `great`. A complete check-in sends one mood answer and an empty `dose_outcomes` array. A partial check-in may omit the mood by sending an empty `answers` array. The sample grant is `synthetic_daily_logging` / `demo-1`. Real consent, account lifecycle, routines, and report data are follow-on work.
- A logged day affects the completed or partial count. A missing day contributes to expected coverage only. The pilot has no adherence or clinical data.
- Logout invalidates the refresh token. Signed access tokens can remain valid until expiry. Both clients must clear their local session and user-scoped cached data on logout. Verify account changes with two synthetic accounts.

The database schema was exercised with PostgreSQL and the application with the separately running Supabase Auth service. Full Supabase local-stack setup, approved notices and production account lifecycle are future work.

## Catalogue visibility publication

Apply `supabase/migrations/20261121000200_catalogue_layout_publication.sql` to the disposable pilot after the earlier migrations. Publish access requires both a verified account and a grant in `rb_private.layout_publishers` issued by the database owner. Use the UUID of a dedicated synthetic publisher. The runtime login can read its own grant and has no write access to grants. A public layout read returns the current revision and two visibility settings. Saves append an audited revision. Restore previous values by publishing them against the current revision.

The subsequent `20261122000100_admin_catalogue_inventory.sql` migration lets the same publisher role read inventory through `GET /v1/admin/catalogue/{kind}` for `tests`, `kits`, or `products`. This staff read includes unpublished rows. The public catalogue stays filtered to published records. Pilot kit rows represent the existing kit offer linked to the test. The endpoint supports literal search, a publication-status filter and cursor paging.

Apply `20261123000200_admin_kit_publication.sql` after the Test and Product publication migration. Staff can read a linked Kit at `GET /v1/admin/catalogue/kits/{id}/copy` and save its visibility at `PUT /v1/admin/catalogue/kits/{id}/publication` with the current revision and a fresh idempotency key. A published test with a hidden kit remains public with `kit_available: false`. New cart quantities, quotes and orders require both records to be published. Existing order snapshots and cart removal continue to work.

Apply `20261123000300_admin_catalogue_lifecycle.sql` next. Staff can send an idempotent `POST /v1/admin/catalogue/tests` or `POST /v1/admin/catalogue/products` to create a draft. A Test creates one linked unpublished Kit. A Product starts with one SKU. Inventory accepts the `archived` filter. The publication endpoint also accepts `archived`. Restore to `unpublished` before editing or republishing. Retrying creation with the same input and key returns the original record. Creation and status changes write an audit receipt in the same transaction.

After `20261124000100_admin_kit_shipping_weight.sql`, catalogue publishers can save or clear a Kit's packaged weight through the Kit editor. Weight is stored in whole grams with its own revision. Run `node apps/api/scripts/verify-kit-shipping-weight.mjs` using a disposable database and the synthetic publisher settings below. The script creates a synthetic draft Kit, archives it and leaves the audit trail in that database.

Apply `20261127000200_admin_product_shipping_weight.sql` to enable packaged weights per Product variant in the Product editor. The private weight records and their revisions stay independent of copy, publication and the storefront response. Run `node apps/api/scripts/verify-product-shipping-weight.mjs` against a freshly migrated disposable database with the synthetic catalogue seeded.

Apply `20261127000300_admin_catalogue_stock.sql` before deploying the private stock editor. Catalogue publishers set whole-unit physical counts with a reason. The audit captures the previous count, new count, actor and revision. An absent opening count reads as null. Apply `20261127000400_sandbox_stock_reservations.sql` before rolling out the stock-aware API. Public catalogue availability is a boolean. The API rejects quantities above available stock when changing a cart, quoting or placing a sandbox order. An uncounted item keeps its existing availability rules. Orders hold their quantities for 15 minutes. Once payment preparation begins, the hold stays until the server verifies an expired or cancelled provider link with zero paid. Verified paid orders continue using stock pending fulfillment. A timed-out or partially paid link keeps its hold for reconciliation. Existing orders created before this migration have no reservations.

Run `node apps/api/scripts/verify-catalogue-stock.mjs` against a freshly migrated disposable database with the synthetic catalogue seeded. Set `RB_TEST_DATABASE_URL` to the restricted API role, `RB_TEST_LAYOUT_PUBLISHER_ID` to the synthetic publisher, and `RB_TEST_ADMIN_DATABASE_URL` to the disposable database owner. The verifier advances reservation expiry in the database and simulates Razorpay responses without making external requests.

Run `npm run build` and then `node apps/api/scripts/verify-layout-publication.mjs` with `RB_TEST_DATABASE_URL` and `RB_TEST_LAYOUT_PUBLISHER_ID` set. Use a disposable database and a granted synthetic UUID. The test restores the starting settings by publishing a new revision. The public endpoint and role-protected save routes are described in the core contract.

## Synthetic catalogue

Apply the catalogue migration after the daily foundation. For an existing pilot, apply this migration once. Seed the published read model using the same sample data as the design-lab fixture.

```bash
docker exec -i rhythm-biome-foundation-test psql -U postgres -v ON_ERROR_STOP=1 --single-transaction \
  < supabase/migrations/20261119000100_catalogue_public_reads.sql
RB_CATALOGUE_SEED_DATABASE_URL=postgresql://postgres:local-test-admin@127.0.0.1:55432/postgres \
  node apps/api/scripts/seed-catalogue.mjs
```

The seed leaves existing rows intact. The four public routes require no sign-in and serve published records. Staff routes need an authenticated publisher grant. Missing, unpublished and archived public details return 404. Enable connected reads with `NEXT_PUBLIC_RB_CATALOG_SOURCE=api` on web and `EXPO_PUBLIC_RB_CATALOG_SOURCE=api` on Android, using the existing API base settings.


## Sandbox cart

Apply the cart migration after both catalogue and check-in migrations. Run the tests after the catalogue seed so the cart suite has the synthetic kit and enabled and disabled pouch sizes.

```bash
docker exec -i rhythm-biome-foundation-test psql -U postgres -v ON_ERROR_STOP=1 --single-transaction \
  < supabase/migrations/20261119000200_sandbox_cart.sql
RB_TEST_DATABASE_URL=postgresql://rb_test:local-test-api@127.0.0.1:55432/postgres npm test
```

All cart endpoints require a signed-in synthetic account. One cart persists per account across web and Android.

| Operation | Request |
| --- | --- |
| Open or resume | `POST /v1/carts` with an `Idempotency-Key` and no body. Use a fresh key for a new open operation. |
| Reload | `GET /v1/carts/{id}` |
| Add or set quantity | `PUT /v1/carts/{id}/items/{line_id}` with `Idempotency-Key` and `{ kind, subject_id, quantity, base_revision }`. Use a client-generated UUID on add and reuse the existing line ID for an existing kind and subject. `kind` is `test` or `sku`. Send the desired final quantity from 1 to 10. |
| Remove | `DELETE /v1/carts/{id}/items/{line_id}?base_revision=N` with `Idempotency-Key` |

Every success returns `{ data: Cart }`. Use the returned revision for the next change. Keep the same key, route and payload when retrying an operation with an unknown outcome. A successful retry replays its original cart snapshot. It may be older than a cart you just read. On a revision conflict, reload before offering a new edit. The server rejects missing, unpublished or unavailable items and prevents duplicate lines for the same kit or SKU. The stored unit price is the catalogue price at the last accepted line change. Label cart totals as estimated.

## Sandbox checkout review

Apply `20261127000500_sandbox_delivery_addresses.sql` before running this API revision. The built-in **Sample delivery address** still works with PIN `560001` and ID `d0000000-0000-4000-8000-000000000001`. In connected checkout, customers can use it or save a fictional address. The sandbox serves only the sample PIN and never ships orders. Use fictional details throughout.

| Operation | Request |
| --- | --- |
| Check delivery | `POST /v1/serviceability/check` with `{ postal_code, cart_id }`. Supply the current cart ID when checking from checkout. A syntactically valid unsupported PIN returns `serviceable: false`. The sample PIN returns a synthetic three-day ETA. |
| Quote | `POST /v1/carts/{id}/quote` with `Idempotency-Key` and `{ delivery_address_id, currency: "INR", cart_revision }`. Include `delivery_address_revision` for a saved address. |
| List saved addresses | `GET /v1/me/addresses`. Returns the signed-in account's addresses, up to 10. |
| Add a saved address | `POST /v1/me/addresses` with `Idempotency-Key` and `AddressInput`. |
| Edit a saved address | `PATCH /v1/me/addresses/{id}` with `Idempotency-Key`, full `AddressInput` fields, and `base_revision`. |
| Remove a saved address | `DELETE /v1/me/addresses/{id}?base_revision={revision}` with `Idempotency-Key`. |

The server reads current published prices and eligibility and returns the per-line allocations and final total in integer paise, with synthetic shipping of 9900 paise and zero taxes or discounts. It returns no eligible payment methods. Handle `EMPTY_CART`, `ITEM_UNAVAILABLE`, `REVISION_CONFLICT`, malformed input, and 404 for an unknown cart or sample address. An identical retry with the same key returns the original quote, even if it has since expired or the cart changed. A new quote takes a new key. Verify the returned revision and expiry before drawing it, and discard it when the cart or delivery selection changes. The quote lasts 15 minutes. The server checks the selected address and PIN independently of the PIN preview. For a saved address, it validates ownership and revision when quoting and checks the saved revision again before creating an order. Handle `ADDRESS_CHANGED` by reloading the addresses and asking the customer to select one and request a fresh price.

The clients keep address details in memory. The database keeps saved addresses private to their owner. Address save receipts keep the record ID and a request fingerprint. Replaying a save returns the current address for that ID, or 404 if it has since been removed. The same retry cannot recreate a removed address. Sandbox quotes keep the saved address ID and revision. The sandbox needs no shipping destination on the order. Before launch, define and test immutable fulfillment destinations, restricted staff access, retention and the carrier integration.

## Sandbox orders

Apply the order migration after the sandbox cart migration. It persists new quotes so the server can validate them at order creation. Quotes made before the migration can still replay for review. Request a fresh quote before creating an order.

```bash
docker exec -i rhythm-biome-foundation-test psql -U postgres -v ON_ERROR_STOP=1 --single-transaction \
  < supabase/migrations/20261121000100_sandbox_orders.sql
```

| Operation | Request |
| --- | --- |
| Place sandbox order | `POST /v1/orders` with `Idempotency-Key` and `{ quote_id, quote_revision, payment_method: "online" }`. Returns 201 with `{ data: Order }`. The enum value is a contract placeholder for a pending online payment. There is no payment action in this slice. |
| List account orders | `GET /v1/orders?limit=25`. Returns `{ data: Order[], meta: { next_cursor } }`. Pass `cursor` to continue. |
| Read account order | `GET /v1/orders/{id}`. Returns `{ data: Order }`. |

An order uses the server quote’s total, freezes its line amounts, and clears the confirmed cart in the same transaction while incrementing its revision. An identical retry returns the original order. A different key for the same owned quote and revision returns the same order as well. For a quote with no order, handle `QUOTE_NOT_FOUND`, `QUOTE_EXPIRED`, `QUOTE_REVISION_CONFLICT` or `REVISION_CONFLICT` and return the customer to review. An already accepted order can be recovered after quote expiry. Account history is isolated. All orders are synthetic with `payment_state: pending` and `fulfillment_state: sandbox_only`. These orders have no fulfillment workflow.

## First super admin and Razorpay test payments

Apply `20261123000400_super_admin.sql` and `20261123000500_sandbox_payments.sql` before starting this API revision. The migration role must be able to access Supabase Auth tables and own the private functions. The runtime continues to use the restricted API role.

For the first setup, inject these values through the deployment's secret runner and run `node apps/api/scripts/bootstrap-super-admin.mjs` once:

| Setup variable | Purpose |
| --- | --- |
| `RB_SETUP_DATABASE_URL` | Privileged setup connection to the same database used by Auth and the API |
| `SUPABASE_AUTH_ISSUER` | Trusted Auth endpoint including any base path, such as `/auth/v1` |
| `RB_SETUP_AUTH_KEY` | Server key authorized to create Supabase Auth users |
| `RB_SUPER_ADMIN_EMAIL` | An unused email address controlled by the owner |
| `RB_SUPER_ADMIN_PASSWORD` | Initial password of at least 16 characters |

Keep the setup database connection, Auth administration key and owner password out of the running API and client environments. If Auth created the account but database setup failed, rerun with the same email and password. A completed setup refuses to replace the owner.

The owner signs in and opens **Admin Hub → Staff and payment settings**. A staff member registers and verifies an email before the owner grants catalogue and publishing access. That access cannot grant additional admins or manage payment credentials. The owner can save, replace or reset Razorpay test keys. Secrets are write-only and encrypted at rest with AES-256-GCM. The runtime needs a deployment-managed 32-byte `RB_GATEWAY_ENCRYPTION_KEY` as 64 hexadecimal characters. Keep a secure backup of that encryption key.

Set `RB_RAZORPAY_TEST_ENABLED=1` on the synthetic API to enable connected order details. Place a sandbox order, select **Prepare test payment**, and use Razorpay's hosted page. Return to the order and select **Check test payment**. The API only confirms payment after Razorpay verifies the order reference, INR currency and exact order amount. A retry uses the existing order reference again. Confirmed test payments appear in **Your orders**. Already issued links can remain usable at Razorpay until they expire. Resetting or replacing credentials stops new checks of unpaid orders pinned to the old revision. Verified receipts remain visible.

The API logs server failure codes, route templates and request references. Public errors for payments give an action and a reference. Set `RB_DEBUG_DIAGNOSTICS=1` temporarily to include the provider failure phase and HTTP status in server logs. Credentials, request bodies and provider response bodies stay out of these logs. Both API profiles serve synthetic data and test payments. Live checkout requires a verified settlement account, production Auth and hosting, and signed webhooks with reconciliation, refunds and fulfillment handling. Any optional customer-facing QR or bank transfer must be verified against the specific order before it can count as paid.
