# Local synthetic daily check-in API

The API is a NestJS application with the Fastify adapter. It verifies local Supabase Auth access tokens using the configured issuer's asymmetric JWKS. The database uses a private schema, a limited runtime login, and per-transaction row policies. Use only generated synthetic data. Starting the API requires `RB_SYNTHETIC_PILOT=1` and binds it to loopback.

From the workspace root, install and build with `npm ci` and `npm run build`. To check generated client types, run `npm run contract:generate -w @rb/api-client -- --check`. Regenerate without `--check` when the implemented OpenAPI routes change.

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

Run `npm run build` and then `node apps/api/scripts/verify-layout-publication.mjs` with `RB_TEST_DATABASE_URL` and `RB_TEST_LAYOUT_PUBLISHER_ID` set. Use a disposable database and a granted synthetic UUID. The test restores the starting settings by publishing a new revision. The public endpoint and role-protected save routes are described in the core contract.

## Synthetic catalogue

Apply the catalogue migration after the daily foundation. For an existing pilot, apply this migration once. Seed the published read model using the same sample data as the design-lab fixture.

```bash
docker exec -i rhythm-biome-foundation-test psql -U postgres -v ON_ERROR_STOP=1 --single-transaction \
  < supabase/migrations/20261119000100_catalogue_public_reads.sql
RB_CATALOGUE_SEED_DATABASE_URL=postgresql://postgres:local-test-admin@127.0.0.1:55432/postgres \
  node apps/api/scripts/seed-catalogue.mjs
```

The seed leaves existing rows intact. The API runtime role can read only published catalogue rows and has no catalogue write grants. The four public routes require no sign-in. Missing and unpublished details return 404. Enable connected reads with `NEXT_PUBLIC_RB_CATALOG_SOURCE=api` on web and `EXPO_PUBLIC_RB_CATALOG_SOURCE=api` on Android, using the existing API base settings.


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

Both routes use the existing signed-in synthetic API at port 3211 and return HTTP 200 with `{ data }`. This pilot has one built-in fictional address, **Sample delivery address**, with PIN `560001` and ID `d0000000-0000-4000-8000-000000000001`. Use that sample selection. There is no address entry or storage in this slice.

| Operation | Request |
| --- | --- |
| Check delivery | `POST /v1/serviceability/check` with `{ postal_code, cart_id }`. Supply the current cart ID when checking from checkout. A syntactically valid unsupported PIN returns `serviceable: false`. The sample PIN returns a synthetic three-day ETA. |
| Quote | `POST /v1/carts/{id}/quote` with `Idempotency-Key` and `{ delivery_address_id, currency: "INR", cart_revision }`. Use the confirmed cart revision. |

The server reads current published prices and eligibility and returns the per-line allocations and final total in integer paise, with synthetic shipping of 9900 paise and zero taxes or discounts. It returns no eligible payment methods. Handle `EMPTY_CART`, `ITEM_UNAVAILABLE`, `REVISION_CONFLICT`, malformed input, and 404 for an unknown cart or sample address. An identical retry with the same key returns the original quote, even if it has since expired or the cart changed. A new quote takes a new key. Verify the returned revision and expiry before drawing it, and discard it when the cart or delivery selection changes. The quote lasts 15 minutes. The server validates the fixed sample address directly. A prior PIN check does not create a server-side prerequisite in this pilot.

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

An order uses the server quote’s total, freezes its line amounts, and clears the confirmed cart in the same transaction while incrementing its revision. An identical retry returns the original order. A different key for the same owned quote and revision returns the same order as well. For a quote with no order, handle `QUOTE_NOT_FOUND`, `QUOTE_EXPIRED`, `QUOTE_REVISION_CONFLICT` or `REVISION_CONFLICT` and return the customer to review. An already accepted order can be recovered after quote expiry. Account history is isolated. All orders are synthetic with `payment_state: pending` and `fulfillment_state: sandbox_only`. Saved addresses, payment simulation and fulfillment are later work.
