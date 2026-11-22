# 10 — Supabase health data, metadata and synchronization

[Index](00_README.md) · [APIs](02_BACKEND_ARCHITECTURE_AND_APIS.md) · [Content](03_CONTENT_MODELS_AND_JSON_CONTRACTS.md)

## Data model (logical, not migration SQL)
Use Supabase Postgres as source of truth; Supabase Auth owns identity, Storage owns binary assets. API validates domain actions. Separate private schemas for clinical, wellness, commerce, professional and internal operations; expose only explicitly authorized interfaces. UUID primary keys, FKs, UTC timestamps, local dates/timezone, revision numbers and audit of material changes.

| Table | Key fields and constraints |
|---|---|
| profiles | user_id PK/FK auth.users, locale, timezone, minimal identity |
| user_health_profiles | user_id, revision, approved typed profile fields, source and effective date |
| user_addresses | id, user_id, structured text, optional lat/lng, source/accuracy, confirmed_at |
| consent_records | user_id, purpose, policy_version, granted/revoked_at, source; append-only |
| questionnaire_templates / questionnaire_versions | stable form ID, version, definition JSONB, published status/hash; unique form/version |
| questionnaire_assignments | id, user_id, test_id FK, version_id FK, status; unique per test/form purpose |
| questionnaire_responses | id, assignment_id, revision, status, submitted_at, supersedes_id, immutable snapshot after submit |
| questionnaire_answers | response_id, question_key, value_type, typed value columns/structured JSONB, unit, explicit missing reason; unique response/question |
| test_bookings / samples | user_id, order component, specimen type, barcode, QC status and history |
| reports / report_metrics | test_id, report version, release status, metric code/value/unit, assay/method/reference version |
| daily_log_templates / versions | stable definition and published JSONB version |
| daily_logs | id, user_id, local_date, timezone, definition_version, revision, status, recorded_at; unique user/local_date |
| daily_log_answers | log_id, question_key, metric_code, typed value/unit, nullable unknown, observed_at |
| supplement_routines / scheduled_doses | user_id, product or manual item, dose schedule, version, dates; immutable dated occurrence IDs |
| supplement_intake_logs | user_id, scheduled_dose_id, outcome, recorded_at, revision; unique occurrence |
| user_devices / notification_preferences | user_id, installation ID, token, channel, schedule, consent, active state |
| calendar_connections / calendar_event_links | user_id, provider, encrypted token reference if OAuth, app event key and external ID |
| health_media / log_media_links | future private asset metadata, consent/state, log FK, owner, retention |
| professional_profiles / consultations / health_access_grants | future scoped practitioner identity, verification, appointment, specific user resource scope, expiry/revocation |
| sync_mutations / user_change_log | user_id, device_id, mutation_id + payload hash/result, monotonic cursor, entity/revision/tombstone |

Index ownership filters and user/local_date, assignment/test, report release and cursor; design constraints to prevent child rows referencing another user's parent. Retain submission revisions, not overwrites; corrections produce superseding records. No giant JSON patient blob; JSONB for definitions, complex answer types and snapshots. Map answers to reusable health profile fields only through approved semantic mapping, explicit user intent/consent, effective timestamp and provenance; historic answers never silently replaced. Research reuse separate approval/consent and minimization, not default.

```mermaid
erDiagram
 PROFILES ||--o{ TEST_BOOKINGS : owns
 TEST_BOOKINGS ||--o{ QUESTIONNAIRE_ASSIGNMENTS : assigns
 QUESTIONNAIRE_VERSIONS ||--o{ QUESTIONNAIRE_ASSIGNMENTS : pins
 QUESTIONNAIRE_ASSIGNMENTS ||--o{ QUESTIONNAIRE_RESPONSES : revisions
 QUESTIONNAIRE_RESPONSES ||--o{ QUESTIONNAIRE_ANSWERS : contains
 TEST_BOOKINGS ||--o{ SAMPLES : collects
 TEST_BOOKINGS ||--o{ REPORTS : produces
 REPORTS ||--o{ REPORT_METRICS : measures
 PROFILES ||--o{ DAILY_LOGS : records
 DAILY_LOGS ||--o{ DAILY_LOG_ANSWERS : contains
 PROFILES ||--o{ SUPPLEMENT_ROUTINES : schedules
 SUPPLEMENT_ROUTINES ||--o{ SCHEDULED_DOSES : generates
 SCHEDULED_DOSES ||--o| SUPPLEMENT_INTAKE_LOGS : records
 DAILY_LOGS ||--o{ LOG_MEDIA_LINKS : attaches
 HEALTH_MEDIA ||--o{ LOG_MEDIA_LINKS : links
```

## API write and sync lifecycle
Mobile or website -> authenticated API -> validate token, role, assignment/version, visibility/conditional rules and expected revision -> transaction writes typed answers and snapshot, audit and outbox -> return canonical revision -> refresh summary. Autosave draft with debounce and on navigation; final questionnaire submission is online, explicitly reviewed, and server verifies required visible questions. Clinical corrections controlled. Draft not submitted is not a lab result. Same procedure for AI/manual entry; no AI direct DB access.

```mermaid
flowchart TD
 A[User edits log or form] --> B[Encrypted local draft + mutation in one transaction]
 B --> C{Online and authorized?}
 C -- No --> D[Pending sync badge]
 D --> C
 C -- Yes --> E[API validates owner, schema, revision, idempotency]
 E --> F{Applied?}
 F -- Yes --> G[Canonical revision / ACK, remove queue item]
 F -- Conflict --> H[Fetch server state, keep local changes, review]
 F -- Retryable --> D
 F -- Permanent rejection --> I[Show correction or discard]
 G --> J[Pull user-scoped cursor changes and refresh Progress]
```

Proposed batch body for `/v1/me/sync/mutations` (client doesn't supply owner):
```json
{
  "device_id": "device_demo",
  "mutations": [{"mutation_id":"mut_demo_001","type":"daily_log.upsert_answer","entity_id":"log_demo","expected_revision":3,"payload":{"local_date":"2026-11-17","timezone":"Asia/Kolkata","question_key":"bloating","value":2},"client_recorded_at":"2026-11-17T14:00:00Z"}]
}
```
Result per mutation: `applied`, `duplicate`, `conflict`, `invalid`, or `retryable`, canonical revision, safe error, server timestamp. Idempotency scoped to user/device/mutation ID and payload hash; durable result stored atomically; retry exponential backoff, bounded batch and queue. `GET /me/sync` returns cursor, entity revisions and tombstones; expired cursor triggers scoped fresh snapshot without dropping unsynced drafts. Multiple devices: non-overlapping field changes may merge only under explicit server rules; same-field conflict prompts review, no silent last-write-wins. Offline allowed: logs/drafts, optional routine edits only when designed; not checkout, payment, consent, final submission or report publication. Server clock authoritative for timestamps; user's original local date stored and validated. No reliance on background sync completion; foreground/reconnect and visible pending states.

## Authorization and storage
RLS on exposed tables and Storage; deny by default, revoke unnecessary grants, use own-user policies and verified staff roles. Prefer user-scoped DB access preserving RLS; server jobs using elevated secrets must have narrow actions, explicit ownership validation and audit because elevated roles may bypass RLS. Keep secrets server-only; no broad direct client domain writes. Admin MFA, no clinical access for fulfilment/advertising. Signed URL only after API checks object ownership and feature/consent policy, short TTL, private buckets for reports, health images, practitioner credentials; public bucket/CDN for approved catalog only. Access logs avoid payloads/URLs. Define deletion/retention by data class including backup lifecycle and legal holds, user export, revoke sessions, purge local cache. Test two-user read/write denial, cross-role, signed URL expiry, logout, schema migrations, backup restore and conflict retries.

References: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Storage access](https://supabase.com/docs/guides/storage/security/access-control).


## v0.3 implementation note
v0.3: detailed schema ownership, fields, policies and migration sequence in [16](16_DATABASE_SCHEMA_AND_MIGRATIONS.md). No production SQL included. Core sync contract [18](18_OPENAPI.yaml); finish typed operation unions before shipping.
