# 16 — Supabase relational schema and migration blueprint

[Index](00_README.md) · [Data and sync](10_SUPABASE_DATA_AND_SYNC.md) · [Contracts](03_CONTENT_MODELS_AND_JSON_CONTRACTS.md)

Implementation-ready logical schema; Codex must create and test executable SQL migrations in local Supabase. No production migrations or real data supplied. Use managed Supabase Postgres with region selected after latency/privacy review. Supabase Auth identity, domain writes via central API only, Postgres and private object storage authoritative. Start modular monolith; schemas below are ownership boundaries, not separate databases.

## Conventions

All domain primary keys `id uuid default gen_random_uuid()` unless stated; identity refs `auth.users.id`. `created_at timestamptz not null default now()`, `updated_at`, `revision bigint not null default 1` for mutable entities; mutable row update increments revision within transaction; published snapshots immutable. Money `bigint` integer paise, nonnegative checks, `currency char(3)` default INR. Date-only local log plus IANA timezone and UTC timestamps; quantities positive integers; metric numeric with explicit unit. JSONB only for flexible versioned definitions/snapshots/provider payloads, not a catch-all user profile. FK restrict deletion of financial/clinical history; use controlled privacy workflow/pseudonymization, not cascade indiscriminately. `U` unique, `FK` foreign key, `?` nullable. Owner on each child either direct `user_id` with composite FK consistency or derived by join; never trust owner from body. Public UUIDs are not authorization.

## Entity map

```mermaid
erDiagram
 PROFILE ||--o{ ADDRESS : owns
 PROFILE ||--o{ ORDER : places
 ORDER ||--|{ ORDER_LINE : contains
 ORDER_LINE ||--o{ ORDER_COMPONENT : allocates
 ORDER_COMPONENT ||--o| TEST_BOOKING : creates
 TEST_BOOKING ||--o{ QUESTIONNAIRE_ASSIGNMENT : requires
 QUESTIONNAIRE_VERSION ||--o{ QUESTIONNAIRE_ASSIGNMENT : pins
 QUESTIONNAIRE_ASSIGNMENT ||--o{ QUESTIONNAIRE_RESPONSE : records
 QUESTIONNAIRE_RESPONSE ||--o{ QUESTIONNAIRE_ANSWER : contains
 TEST_BOOKING ||--o{ SAMPLE : supplies
 TEST_BOOKING ||--o{ REPORT : publishes
 REPORT ||--o{ REPORT_METRIC : measures
 PROFILE ||--o{ DAILY_LOG : records
 DAILY_LOG ||--o{ DAILY_LOG_ANSWER : contains
 PROFILE ||--o{ SUPPLEMENT_ROUTINE : sets
 SUPPLEMENT_ROUTINE ||--o{ SCHEDULED_DOSE : generates
 SCHEDULED_DOSE ||--o| SUPPLEMENT_INTAKE_LOG : records
 ORDER ||--o{ PAYMENT_ATTEMPT : pays
 ORDER ||--o{ SHIPMENT : fulfills
```

## Data dictionary

Tables grouped below. All listed names qualify with schema prefix; routes map to entities through repositories. DDL migration must enforce FK, uniqueness, allowed statuses, positive checks and owner constraints. Financial and clinical event tables append-only; corrections reference prior row. Where `version` is present enforce U(parent, version). `status` enum/check from documented transitions, default draft where appropriate. Future tables may be created only after security review; do not expose via PostgREST.

### identity and authorization (`identity`)

| Table | Columns beyond defaults / keys |
|---|---|
| profiles | user_id uuid PK FK auth.users, display_name?, date_of_birth? only if necessary, locale, timezone, onboarding_state, account_state |
| user_health_profiles | user_id FK, revision, effective_at, source_response_id?, approved typed fields, U(user_id,revision) |
| health_profile_values | user_id FK, metric_key, value_type, typed value, unit?, source_answer_id?, effective_at, U(source_answer_id,metric_key) |
| user_addresses | user_id FK, label, recipient_name, phone, line1, line2?, landmark?, city, state, postal_code, country, lat?, lng?, location_source?, accuracy?, confirmed_at; lat/lng range check |
| consent_records | user_id FK, purpose, policy_version, action grant/revoke, effective_at, channel, notice_hash; append only |
| staff_members | user_id FK U, state, mfa_required, approved_at |
| roles / permissions | code U, description |
| role_permissions / staff_roles | composite PK of respective FKs; optional expiry on staff_roles |
| user_devices | user_id FK, installation_id, platform, push_token encrypted/restricted, enabled, last_seen_at; U(user_id,installation_id) |
| privacy_requests | user_id FK, type export/delete, status, requested_at, verified_at?, completed_at?, retention_reason? |
| support_tickets | user_id FK, category, subject, status, assigned_staff_id?, closed_at?; notes separate restricted messages |

### content and catalog (`catalog`)

| Table | Columns / keys |
|---|---|
| media_assets | object_key U, bucket, kind, bytes, width?, height?, mime, sha256, visibility, alt_text, scan_state |
| products | slug U, state, current_version_id?, category_id FK, brand |
| product_versions | product_id FK, version, title, description, ingredients, usage, safety, metadata jsonb, review_status, approved_by?, published_at? |
| categories | slug U, parent_id? FK self, label, sort_order, state |
| skus | product_id FK, sku_code U, format, size, unit, weight_g, dimensions_json, tax_code, state |
| product_media | product_version_id FK, media_id FK, role, sort_order, composite U |
| test_types | code U (gut/skin/vaginal), slug U, state, current_version_id? |
| test_versions | test_type_id FK, version, name, specimen_type, instructions_json, eligibility_json, method_id?, expected_days_low/high, review_state, published_at? |
| packages | slug U, state, current_version_id? |
| package_versions | package_id FK, version, name, description, pricing_mode, review_state, published_at? |
| package_components | package_version_id FK, component_key, kind sku/test, sku_id? FK, test_version_id? FK, qty, allocation_weight numeric >0; U(package_version_id,component_key), exactly one ref |
| content_layouts / content_layout_versions | key U, surface; layout_id FK, version, schema_version, components jsonb, min_capability, state, published_at? |
| feature_flags | key PK, enabled, rollout_pct 0..100, environment, min_build?, rules_json restricted, effective_at, U(key,environment) if multi-env |

### commerce (`commerce`)

| Table | Columns / keys |
|---|---|
| price_lists | name, currency, channel?, status, start/end |
| prices | list_id FK, kind sku/test/package, exactly one corresponding subject FK, amount_paise, compare_at_paise?, tax_class, starts_at, ends_at?; non-overlap per subject/list |
| warehouses | code U, name, verified address_snapshot jsonb, timezone, active, provider_location_ref? |
| inventory_balances | warehouse_id FK, sku_id FK, available_qty, reserved_qty, revision; U(warehouse_id,sku_id), nonnegative |
| inventory_movements | inventory_id FK, delta_available, delta_reserved, reason, source_ref, event_key U |
| inventory_reservations | order_id FK, inventory_id FK, qty, expires_at, status; U(order_id,inventory_id) |
| carts | user_id FK, currency, status, revision; at most one active per user/channel as product decides |
| cart_items | cart_id FK, line_id uuid, kind, sku_id?/test_version_id?/package_version_id? exactly one, qty; U(cart_id,line_id) |
| quotes | cart_id FK, user_id FK, cart_revision, currency, subtotal_paise, discount_paise, tax_paise, shipping_paise, total_paise, expires_at, address_snapshot, rule_version_snapshot, quote_hash U, status |
| quote_allocations | quote_id FK, line_id, component_key, qty, list/base/discount/tax/final_paise, applied_rules jsonb; U(quote_id,line_id,component_key) |
| orders | user_id FK, quote_id FK U, order_number U, currency, subtotal/discount/tax/shipping/total_paise, payment_state, fulfillment_state, address_snapshot, settlement_config_version_id? FK, accepted_at? |
| order_lines | order_id FK, line_id, source_kind, source_version_ref, title_snapshot, qty, amount_paise; U(order_id,line_id) |
| order_components | order_line_id FK, component_key, subject_ref, qty, allocation_snapshot jsonb, final_paise, tax_paise; U(order_line_id,component_key) |
| order_events | order_id FK, event_key U, type, actor_ref, occurred_at, reason? |
| promotions / promotion_versions | name, state; promotion_id FK, version, scope, condition_tree jsonb, benefit_json, stack_group, priority, starts_at, ends_at?, cap_paise?, approved_by? |
| coupons | code_normalized U, promotion_version_id FK, state, start/end, max_uses?, per_user_limit?, budget_paise? |
| coupon_redemptions | coupon_id FK, user_id FK, order_id FK, state reserved/redeemed/released, amount_paise, expires_at?; U(coupon_id,order_id) |
| discount_allocations | order_component_id FK, promotion_version_id FK, coupon_id? FK, amount_paise, sequence; U(component,promotion_version,sequence) |
| payment_attempts | order_id FK, provider, provider_order_ref?, provider_payment_ref?, amount_paise, currency, status, method, created_at, verified_at?; unique provider refs when non-null; multiple attempts allowed |
| payment_events | attempt_id FK, provider_event_id, kind, amount_paise?, occurred_at, normalized_fields; U(provider,provider_event_id) via explicit provider column |
| refunds / refund_allocations | order_id FK, attempt_id? FK, provider_ref?, amount_paise, state, reason, idempotency_key U; refund_id FK, component_id FK, amount/tax_paise; U(refund,component) |
| settlement_config_versions | provider, merchant_account_ref, masked_dest, version, state, verified_at?, maker/checker, effective_at; no raw bank secret |
| settlement_entries | provider, provider_settlement_ref, attempt_id? FK, refund_id? FK, gross/fee/tax/net_paise, settled_at, state, reconciliation_ref; unique provider settlement entry reference |
| cod_collections | order_id FK, shipment_id FK, expected_paise, collected_paise?, remitted_paise?, status, carrier_ref, evidence_ref?, collected_at?, remitted_at?; U(shipment_id) |
| invoices | order_id FK, invoice_number U, document_asset_id FK, tax_snapshot, issued_at, type invoice/credit_note, supersedes_id? |
| shipments | order_id FK, direction outbound/product/kit/return_sample, warehouse_id? FK, origin/destination snapshots, provider, external_id?, awb?, status, eta_start/end?, last_event_at; U(provider,external_id) |
| shipment_items | shipment_id FK, component_id FK, qty; U(shipment_id,component_id) |
| shipment_events | shipment_id FK, event_key U, normalized_status, occurred_at, received_at, location_label?, lat/lng?, source, evidence_type scan/live/none |
| pickup_requests | test_id FK, shipment_id? FK, address_snapshot, requested_window, provider_slot_ref?, status, scheduled_at? |

### clinical (`clinical`)

| Table | Columns / keys |
|---|---|
| test_bookings | user_id FK, order_component_id FK, unit_index, test_version_id FK, status, lab_location_id? FK, questionnaire_gate, financial_gate; U(order_component_id,unit_index) |
| lab_locations | code U, name, address_snapshot, provider_ref?, active, capabilities_json |
| kits | barcode U, lot, expiration_date, test_type_id FK, assigned_test_id? FK, state, activated_at?; unique active assignment if protocol one kit/test |
| samples | test_id FK, kit_id FK, sample_barcode U, attempt_no, specimen_type, collected_at?, received_at?, accession_ref?, qc_state, rejection_reason?; U(test_id,attempt_no) where one sample/attempt; support protocol-specific aliquots with separate child rows |
| sample_events | sample_id FK, event_key U, state, occurred_at, actor, reason?, source |
| questionnaire_templates | key U, purpose, test_type_id? FK, state |
| questionnaire_versions | template_id FK, version, schema_version, definition JSONB, hash, status, clinical_approved_by?, published_at? |
| questionnaire_assignments | user_id FK, test_id FK, version_id FK, purpose, status, active_response_id?, due_at?; U(test_id,purpose) |
| questionnaire_responses | assignment_id FK, revision, state draft/submitted/superseded, supersedes_id? FK, source manual/voice/mixed, submitted_at?, response_hash?, U(assignment_id,revision); one live draft |
| questionnaire_answers | response_id FK, question_key, value_type, value_text?, value_number?, value_boolean?, value_date?, value_json?, unit?, missing_reason?, answered_at, source; U(response_id,question_key); exactly one valid typed value or explicit missing reason |
| report_templates / report_template_versions | key U, domain; template_id FK, version, schema_version, definition JSONB, status, approved_by?, published_at? |
| assay_methods / reference_versions | method_code, version, specimen, protocol, status; method_id FK, version, cohort/provenance JSONB, approved_at? |
| lab_imports | sample_id FK, provider, external_result_ref, received_at, asset_id?, content_hash, status, reviewer_id?; U(provider,external_result_ref,content_hash) |
| reports | user_id FK, test_id FK, sample_id FK, template_version_id FK, version, status, method_id FK, reference_version_id? FK, sections JSONB, pdf_asset_id? FK, supersedes_id?, reviewed_by?, released_at?, content_hash; U(test_id,version) |
| report_metrics | report_id FK, metric_code, numeric_value?, categorical_value?, unit?, taxonomy_id?, reference_low/high?, method_id FK, quality_state; U(report_id,metric_code,taxonomy_id) with nulls not distinct or equivalent |
| report_events | report_id FK, event_key U, transition, reason, actor, occurred_at |

### wellness (`wellness`)

| Table | Columns / keys |
|---|---|
| daily_log_templates / daily_log_versions | key U, domain; template_id FK, version, schema_version, definition JSONB, approved_by?, published_at? |
| daily_logs | user_id FK, local_date, timezone, definition_version_id FK, status partial/complete, recorded_at, retrospective bool, revision; U(user_id,local_date) |
| daily_log_answers | log_id FK, question_key, metric_code, typed values as above, unit?, missing_reason?, observed_at, source; U(log_id,question_key) |
| daily_log_revisions | log_id FK, revision, changed_at, changed_by, previous/new protected snapshot or diff; U(log_id,revision), retention controlled |
| supplement_routines | user_id FK, sku_id? FK, manual_label?, dose, unit, state, start/end_date, timezone |
| routine_versions | routine_id FK, version, schedule jsonb, start/end_date, timezone; no retroactive schedule change |
| scheduled_doses | routine_version_id FK, user_id FK, local_date, slot_key, scheduled_at, active; U(routine_version_id,local_date,slot_key) |
| supplement_intake_logs | user_id FK, scheduled_dose_id FK U, outcome taken/not_taken/skipped/unknown, recorded_at, revision |
| metric_definitions | metric_code, version, kind, units, scale, aggregation, source_type, comparable_group, status; U(metric_code,version) |
| progress_daily_aggregates | user_id FK, local_date, metric_code, definition_version, value?, observed_count, expected_count, source_revision, generated_at; U(user_id,local_date,metric_code,definition_version) derived/cache only |
| health_media / log_media_links | future: user_id FK, private_asset_id FK, capture_date, consent_ref, state, delete_at?; log_id FK, media_id FK, composite PK, enforce same owner |

### internal, integrations and communication (`ops`)

| Table | Columns / keys |
|---|---|
| provider_configs | kind, provider, environment, version, enabled, public_config JSONB, secret_ref, verified_at?, effective_at; U(kind,provider,environment,version) |
| provider_events | provider, external_event_id, type, received_at, payload_hash, protected_payload_ref?, processing_state, error_code?; U(provider,external_event_id) |
| outbox_events | event_id UUID PK, topic, version, entity_ref, minimal payload, occurred_at, available_at, attempts, lease_until?, processed_at? |
| jobs / dead_letters | job_key U, type, entity_ref, state, next_run_at, attempts, last_error_code?, lock_until?; dead letter job ref, reason, resolution |
| idempotency_keys | actor_scope, route, key, request_hash, response_ref/status, expires_at; composite PK(actor_scope,route,key) |
| user_change_log | user_id FK, monotonically increasing bigint cursor, entity_kind/id, revision, operation upsert/delete, created_at; U(user_id,cursor) |
| sync_mutations | user_id FK, installation_id, mutation_id, payload_hash, status, result_ref?, created_at; U(user_id,installation_id,mutation_id) |
| audit_events | actor_id?, action, target_type/id, request_id, reason?, redacted_diff, occurred_at; append-only, no health answer values or secrets |
| notification_preferences | user_id FK, event_kind, channel, enabled, local_time?, timezone, quiet_hours_json; U(user_id,event_kind,channel) |
| notifications | user_id FK, event_key, generic_message, route_key, resource_id?, read_at?, created_at; U(user_id,event_key) |
| notification_templates | key, channel, locale, version, approved_text, provider_template_ref?, state; U(key,channel,locale,version) |
| notification_deliveries | notification_id FK, channel, destination_ref, state, provider_message_ref?, attempts, last_attempt_at; U(notification_id,channel,destination_ref) |
| calendar_connections | user_id FK, provider, secret_ref?, scope, status, connected_at, revoked_at? |
| calendar_event_links | user_id FK, connection_id? FK, installation_id?, internal_event_key, external_event_id?, state; U(user_id,installation_id,internal_event_key) or provider connection equivalent |
| assistant_sessions / assistant_messages | user_id FK, state, consent_ref?, expiry; session_id FK, role, protected_content_ref?, created_at, expires_at; no default audio retention |
| assistant_actions | session_id FK, typed_action, validated_args JSONB restricted, state, expires_at, confirmation_at?, command_id U |

### future professional and advertising (`future`)

| Table | Columns / keys |
|---|---|
| professional_profiles | user_id FK U, approved_name, profession, specialty, jurisdiction, registry_ref, verification_state, profile_state |
| professional_verification_docs | professional_id FK, asset_id FK, verification_type, expiry?, reviewer, state |
| availability_slots | professional_id FK, starts_at, ends_at, timezone, fee_paise, state, reservation_expires_at?; prevent overlapping active slots |
| consultations | user_id FK, professional_id FK, slot_id FK, state, fee_snapshot, payment_ref?, consent_ref; ensure one active booking/slot |
| health_access_grants | user_id FK, professional_id FK, consultation_id FK, resource_type, resource_id, scope, expires_at, revoked_at? |
| consultation_notes | consultation_id FK, author_id FK, revision, protected_text, author_signed_at?, access_state |
| advertisers / advertiser_members | business name, verification state, business_ref; advertiser_id FK, user_id FK, role, state, U(advertiser_id,user_id) |
| ad_placements | key U, surface, slot_contract, state |
| campaigns | advertiser_id FK, status, budget_paise, start/end, allowed_contexts, approval_ref? |
| ad_creatives | campaign_id FK, asset_id FK, title, destination_url, claims_review, state |
| ad_daily_aggregates | campaign_id FK, placement_id FK, date, impressions, clicks, cost_paise, U(campaign,placement,date); no patient IDs |
| advertiser_billing_entries | advertiser_id FK, campaign_id? FK, amount_paise, purpose, state, provider_ref? |

## RLS, API role and storage

Use unexposed domain schemas, `REVOKE` public/anon/authenticated table grants except deliberately reviewed exposure; enable RLS as defense in depth. API user paths verify Supabase JWT signature/issuer/audience/expiry and derive identity; use restricted non-owner DB role with transaction-local identity context set only by verified API. Example policy pattern (adapt to actual roles): `USING (user_id = nullif(current_setting('app.user_id', true),'')::uuid)` and matching `WITH CHECK`; pool uses transaction-scoped `set_config(..., true)` and no session leakage. Keep separate least-privileged worker/staff roles; staff policy needs verified permissions, purpose and object scope, not unconditional service_role. Supabase service role bypasses RLS and is restricted to specifically reviewed server operations, never normal user queries. For any explicit PostgREST views/functions, use auth.uid() policies/security invoker, no write exposure. Enable FORCE RLS where appropriate and test roles are not owners/BYPASSRLS. No health data in publicly cached responses. Staff MFA, action permission, and explicit grants for professional access; advertiser isolation.

Storage buckets: public approved catalog derivatives only; private reports, raw lab imports, progress media, verification docs, private consent/export. Object names opaque; upload intents bind owner/type/size/TTL; validate MIME bytes, scan, strip EXIF, quarantine then publish. No signed URL in analytics or logs. Signed download short-lived (60–300s target) after owner check; access revocation limits future URLs, previously downloaded files cannot be recalled. Delete lifecycle covers derivatives, caches and backups per policy.

## Index & transaction plan

Index every FK used in joins, owner+date on logs, user+updated_at on orders/reports, assignment+status, provider refs and outbox pending/available partial index. Normalize coupon code via upper/lower invariant; unique quote/order, payment ref, activation barcode, outbox event. Catalog filter on state/category; cursor stable `(updated_at,id)` or monotonic change cursor. Use `EXPLAIN ANALYZE` with realistic synthetic distribution. No blanket GIN of sensitive JSON unless specific query justified.

Quote/order: serial transaction locks stock+coupon capacity in stable order, creates reservation + immutable allocations + outbox; payment callback transaction validates amount/currency/order, locks order and handles state idempotently. Expiration reconciles late successful payments before release; refund if fulfillment impossible. Log/form transaction updates revision, typed answers, audit + change cursor atomically. Submit immutable version in same transaction; on correction new response/report revision. Worker uses SKIP LOCKED/lease and idempotent consumers, never external request inside DB transaction.

## Migration sequence and tests

1. Roles/schema, identity/consent, audit/outbox/idempotency. 2. media/catalog/templates/config. 3. commerce, pricing, allocations, inventory, payments. 4. test/sample, questionnaire, report. 5. wellness/sync/metrics. 6. notification, maps, calendar, support. 7. gated future scaffolding only. Seed deterministic synthetic users and test data; no real PHI. Use expand/backfill/validate/contract migrations, backward-compatible API rollout, schema drift check in CI, migration dry-run against restored staging; destructive changes require approval and tested restore. Tests with two users, admin role subsets and anonymous, no cross-owner read/write via API or direct database, FK mismatches, immutable history, race/concurrency, backup recovery including storage. Restore RPO/RTO design targets 24h/4h initially, choose actual backup/PITR plan and drill before launch. See [21](21_IMPLEMENTATION_AND_QA.md).


## v0.4 repository-informed addition

During R0 reconcile existing tables with [24](24_CODE_REUSE_AND_REFACTORING.md): provider-operation identity, lease/recovery, pinned config, safe refs and media derivatives/publish state. Extend existing schema only where missing; do not create duplicate order or provider tables. Add migration and auth tests before code generation.
