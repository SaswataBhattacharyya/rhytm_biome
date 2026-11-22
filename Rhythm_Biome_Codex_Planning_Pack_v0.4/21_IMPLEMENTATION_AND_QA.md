# 21 — Codex implementation sequence, performance and release gates

> **v0.5 refinement — 18 November 2026:** [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md) refines ownership and delivery sequence; Claude builds frontends, Codex backend/contracts. Existing acceptance/security/release gates remain binding.

[Index](00_README.md) · [AGENTS](AGENTS.md) · [Research](22_RESEARCH_AND_DECISIONS.md)

Build vertical slices with a working mobile screen, web equivalent, API, database migration, admin operation, tests and synthetic fixtures. First permit the bounded D0 design specimen described in 30, using typed synthetic fixtures to agree the visual system. Then build integrated vertical slices; do not build all UI with dummy data then retrofit backend. The initial output is reproducible local/staging application, not live health/commerce without approvals. Phases are dependency order, not time commitments.

## Backlog / dependencies

| ID | Slice | Depends | Acceptance proof |
|---|---|---|---|
| F01 | Monorepo, CI, environment validation, local Supabase, worker, Expo development build, Next website | none | install, lint, typecheck, build, synthetic seed, health check, deterministic fake integrations |
| F02 | Existing brand asset import, tokens, app/web shells and component registry | F01 | owner assets mapping, 5 tabs, deep links, safe area, reduced motion, mock screen states |
| F03 | Auth, profile, staff MFA/roles, consent and audit | F01 | same user signs in web/mobile, A/B isolation, revocation, cookie CSRF, no enumeration |
| F04 | Catalog, product/test/package/version media, admin publishing | F02,F03 | publish to web+app, fallback component, draft inaccessible, image optimization |
| F05 | Address, pincode serviceability, manual and map pin | F03,F04 | location denied fallback, coordinate confirmation, no unrestricted key |
| F06 | Cart, price engine, stock, quotes and promotions | F04,F05 | deterministic paise, all 05 scenarios, concurrent caps/reservations, stale quote |
| F07 | Orders, payment port, mocked checkout and Razorpay spike/COD | F06 | verified callbacks, duplicate/out-of-order, uncertain attempt retry, partial refund, manual reconciliation |
| F08 | Test booking, pinned dynamic form, offline draft, submit/voice-ready contracts | F07 | paid booking creates unique per-component test, metadata typed in Supabase, later edits preserve historic responses |
| F09 | Warehouse fulfillment, shipment/kit/return tracking and lab intake | F07,F08 | outbound product and kit, rejected sample flow, carrier map evidence, disabled specimen adapter until approved |
| F10 | Report generation/import, review, publish and PDF | F08,F09 | released data matches PDF, owner-only, no draft visibility, correction retains prior record |
| F11 | Routine scheduling, local log/outbox sync and backfill | F03,F02 | offline edits persist, restart, retry, conflict, signout, timezone change, scheduled occurrence stable |
| F12 | Progress page and web analytics | F10,F11 | coverage, known vs unknown, adherence, comparable tests, accessible tables |
| F13 | Inbox, phone reminders, push receipts, WhatsApp optional, calendar export | F07–F12 | correct route, generic text, opt-out, dedupe, invalid token, quiet hours, event preview |
| F14 | Operations dashboard, privacy requests, support, audit, reconciliation and incident runbooks | F03–F13 | staff-only, restore drill, deletion/export verification, settlement variance queue |
| F15 | Real-device performance/security/accessibility, gateway/logistics sandbox, release | F01–F14 | budgets, Play declarations, staged AAB, sign-offs, no flags accidentally on |
| P2-01 | Assistant text/voice, allowed tools and confirmation | F08,F10,F11 | same actions as manual, ambiguous speech resolved, no unauthorized data, failure fallback |
| P2-02 | More detailed trends, optional calendar OAuth, advanced routines | F12,F13 | no misleading score, consent and revoke, stable historical series |
| FUT-01 | Professional onboarding, directory/booking/scoped access | F03,F14 | flag off; verification, jurisdiction and legal review, revoke immediately |
| FUT-02 | Private progress image logging | F11,F14 | flag off; MIME/EXIF/size checks, consent/delete, no diagnosis promise |
| FUT-03 | Advertiser onboarding and campaigns | F04,F14 | flag off; no health targeting, contextual slots only, tenant isolation |

F-series remains release candidate scope. The proposed refined phase order and split of F12 are documented in 30 for review; do not silently remove F-series acceptance gates. Keep manual flows usable before AI. Implement future module contracts and route gates in foundation, full implementation only staged if explicitly approved; do not bundle their SDKs early. Functional flags default false for ads/professional/media, backend gates and public config; no hidden permissions or network requests. If a dependency is unavailable, implement fake and record blocked live gate; do not invent product claims or claim integration complete.

## Commands and CI expectations

Codex defines reproducible scripts: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm contracts:check`, `pnpm db:reset` (local only), `pnpm test:integration`, `pnpm test:e2e:web`, `pnpm test:e2e:android`, `pnpm build`. `supabase start` local; apply migration + seed and separate test roles. API spec lint and codegen drift CI; migration dry-run; secret scan, dependency/license scan, no PHI in logs/artifacts, lockfile. Generate `.env.example` placeholders not working credentials. CI tests fake vendor ports and no charge/send action. Staging sandbox tests manually authorized. Build EAS dev/preview APK and prod AAB with distinct application IDs/environments; don't print signing credentials. Document install and run commands, expected output and troubleshooting.

## Test matrix

| Layer | Test focus |
|---|---|
| Unit | pricing allocations and rounding; stack/exclusivity/caps; questionnaire conditional visibility and typed validation; date/zone/backfill; progress coverage; finite state transitions; provider mapping |
| Contract | OpenAPI request/response validation and generated clients; provider port fixtures, unknown enum, unsupported component, compatibility with prior build |
| DB / API integration | real local Postgres migrations, object-level auth/RLS, staff permission boundaries, transaction rollback, idempotency, race on coupon and stock, duplicate payment and activation, concurrent form/log writes, cross-user FK |
| Web E2E | Playwright: onboarding, admin content publish, buyer checkout, report access, browser back, viewport and keyboard, permission denial, CSRF |
| Mobile E2E | Maestro on Android dev/release-like build: onboarding, tab nav, log offline→restart→sync, checkout return, map permission denied, report deep link, logout wipe, large fonts |
| Vendor sandbox | Razorpay success/fail/abandon/late/duplicate, partial refund, reconciliation; courier serviceability, pickup, stale scan, RTO; Expo receipt, WhatsApp sandbox/template; map key restrictions |
| Clinical validation | scientist-approved form versions, sample chain, metrics units/reference/method, report review and compare gating; no generated medical claims |
| Privacy & abuse | cross-tenant/staff role attack, IDOR, staff MFA, prompt injection, URL upload MIME, private signed-link expiry, cache clear and export/delete, rate-limit, leak prevention |
| Accessibility | TalkBack, 48dp touch, keyboard/focus, contrast, 200% font, reduced motion, no color-only states, chart data table |
| Reliability | provider outage/backoff, worker crash after external action, duplicate events, DB restore and storage restore, no stale key, device clock change, process death |

Representative pricing fixtures: package gut/skin allocation 444444/355556 paise (8,000 INR), skin 20% = 71111 paise, additional 90000 paise product, eligible 10% allocated cart coupon 81889 paise, final 737000 paise; other examples see 05; assert sum allocations. Test COD product only, mixed forbidden, no collection evidence; two attempts/one captured; price changed after quote; sample barcode collision; B cannot read A form/report/signed asset; partial logs never interpreted as no symptoms. Use synthetic data, no real patients.

## Performance budgets (proposed, measured not guarantees)

| Metric | Initial target / measurement |
|---|---|
| Android compressed download | aim ≤35 MB base launch from Play device-specific size; baseline first native build, record regression >10% and investigate |
| Cold startup | p75 ≤3s to interactive Home on budget Android reference device, 30 cold starts; cached warm p75 ≤1s. Separate splash, first frame and interactive timing |
| Local tap feedback | p95 ≤100ms; logging usable offline, no network blocking input |
| Dashboard bootstrap | ≤50 KB compressed target; pagination, no full history/large assets; p95 API server ≤300ms for common read under planned load excluding downstream calls; measure end-to-end separately |
| Animation | 60fps target on representative 60Hz device; record frame time p95, slow/frozen frames; disable heavy effect on weak device/reduced motion |
| Daily quick check-in | typical user ≤30s, moderated usability test; no forced long form |
| Cache | private encrypted SQLite limited to recent logs/drafts and compact summary; target ≤20 MB private cached history (unsynced drafts never evicted) + public images LRU target ≤50 MB; configurable after benchmarks |
| Stability | crash-free sessions ≥99.5% target and monitor ANR/Play vitals; zero unresolved security-critical issues before release |

Benchmark physical budget device (~3–4 GB RAM, supported Android version), mid-tier and modern device; throttled slow 4G plus offline; release builds Hermes, CPU/memory/network traces Android Studio/Perfetto/Play vitals, inspect APK Analyzer. Record reproducible model, OS, build hash, network, sample counts and p50/p75/p95. Use startup trace and no noncritical tasks until home interactive; lazy import/mount, avoid global re-render, virtualized catalog list, Expo Image resize/CDN, limited SVG paths, reuse font files, don't embed catalog/report images, strip dev-only dependencies, avoid duplicate packages, verify AAB split. Measure before adding Rive, chart lib, map or AI native SDK; avoid shipping future SDKs. No claim of achievement until measured. Never trade encryption/authorization for performance.

## Release and deployment

Publish an Android App Bundle and measure the compressed size delivered to each reference handset. Google Play selects the compatible APK splits. Keep sign-in, navigation and offline check-in ready on first launch. Fetch optional public artwork and media only as needed, in device-appropriate sizes, with a bounded cache and an offline fallback. Add Play dynamic delivery only if release measurements show a meaningful benefit over these defaults. [Android App Bundle documentation](https://developer.android.com/guide/app-bundle/)

Treat recent check-ins and the pending write queue as private offline storage. Keep it encrypted, scoped to the signed-in account and excluded from device backups. Protect queue entries from cache eviction and keep the same payload and idempotency key through retries. Sync through the app API when connectivity and the session return. Show pending, saved and conflict states, and remove the local account data on sign-out using the existing unsent-changes confirmation. The server is authoritative for acknowledged entries. The pilot has a SecureStore queue. The bounded recent-history cache and native release measurements are follow-on acceptance work.

Separate local/staging/prod Supabase, payment keys and web/app domains. Use regional TLS ingress, web + API + worker, health probes, rate limiting, connection pool, backups, alerting and logs redacted. DB expand/contract and API backward compatibility before app release; no startup dependency on admin UI. EAS update only compatible JS/assets with matching runtimeVersion, signed and staged; changes to native libs/permissions need new AAB. Google Play current target SDK, developer verification, internal/closed test obligations as applicable, health declaration, Data safety, privacy URL, account deletion inside and web outside, content rating, reviewer login, permission declarations and future feature/ads re-review. Test Google Play App Links, signing cert, update/rollback compatibility. Verify policy at submission. Stage rollout (internal → closed → production staged), monitor crashes/ANRs, API errors, queue lag, payment mismatch, clinical release queue; rollback compatible server/image or disable feature. Avoid destructive migration rollback.

## Release blockers / sign-off table

Product: real brand assets, reference clone/screens permission, launch language/age policy, feature scope. Clinical: approved specimen protocol, question bank, report templates/metrics/claims and sample transport. Finance: GST invoice/tax rules, actual SKU prices, discounts, refund/coupon restoration, COD/prepaid policies, merchant KYC and payout routing. Legal/privacy: DPDP phased obligations, applicable medical/telemedicine and product claims, data processing/provider contracts, retention, minors, privacy notices, Play declarations. Ops: validated shipping warehouses/lab addresses, logistics contracts, WhatsApp templates and support SOP. Engineering/security: real-device tests, migrations, load tests, pen test/authorization, backup restore, API and secret configuration. No production payments, health report release or customer data before applicable owner sign-offs. Future features separately approved.


## v0.4 repository-informed addition

Prepend R0 refinement in [28](28_REPOSITORY_STRUCTURE_AND_GIT_WORKFLOW.md) before F01. Add REF-01–10 tests from [24](24_CODE_REUSE_AND_REFACTORING.md) to F01/F04/F07/F09/F14. Optional WEB-01–03 in [25](25_IMMERSIVE_WEBSITE_ARCHITECTURE.md) and [27](27_WEBSITE_PERFORMANCE.md) are independently gated and never block core functionality. Preserve all F-series test/security gates.
