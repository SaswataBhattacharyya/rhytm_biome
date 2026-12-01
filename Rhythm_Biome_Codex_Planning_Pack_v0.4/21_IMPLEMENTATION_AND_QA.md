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
| F09 | Warehouse fulfillment, shipment/kit/return tracking and lab intake | F07,F08 | Outbound kit and product with carrier POD where available, duplicate and delayed shipment updates, delivered-but-disputed support flow, rejected sample, disabled specimen adapter until approved. [Handover policy](20_INDIA_PROVIDER_INTEGRATIONS.md#proof-of-delivery-for-outbound-kits-and-products) |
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

Use the [cross-platform release plan](38_CROSS_PLATFORM_RELEASE_AND_WEB_APP.md) for the post-MVP store and installable web app work. The mobile-browser checks below apply before any public website launch.

### Cloudflare staging and mobile browser checks

Start with Cloudflare Workers Free for the Next.js storefront on a `workers.dev` staging hostname once deployment is approved. Evaluate a Workers-compatible Next.js build against the current app and measure cold and warm requests against the free plan’s CPU limit before choosing production hosting. Keep the Nest API on a Node host and use separate staging Supabase Auth and PostgreSQL. The loopback-only synthetic pilot needs a proper staging runtime configuration before the connected flows can run remotely. Check catalogue rendering, sign-in redirects, checkout return, private `no-store` headers and public cache invalidation before moving DNS. Cache public versioned assets and appropriately revalidated catalogue responses. [Cloudflare Next.js guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/) · [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)

Keep mobile web content and actions usable before optional effects or analytics load. Serve responsive images with reserved dimensions and lazy-load the existing magnifying-glass renderer. Verify its still fallback, reduced motion, touch scrolling, navigation back, sign-in and checkout return using Playwright Chromium and WebKit. Measure slow-network first load and repeat visits on Android Chrome and physical iPhone Safari. Check touch targets, visible controls when browser bars and the keyboard resize the viewport, and frame pacing during the glass transition. Compare page transfer size and Core Web Vitals with analytics off and on before enabling tags. Browser WebKit automation is a precheck. Use a real iPhone for release acceptance, with TestFlight for the native app or Xcode Simulator on a Mac for additional coverage. [Apple Xcode requirements](https://developer.apple.com/xcode/system-requirements/) · [TestFlight](https://developer.apple.com/testflight/)

Use the existing Android emulator for normal and large text, system Back, network loss, relaunch and retry checks. Include a physical budget Android phone for release performance measurements. Owner inputs are the preferred launch domain if already chosen, access to the Cloudflare project when staging is ready, and a device for the guided iPhone pass. Set up analytics in staging only after the page boundaries are verified. Use the existing super-admin payment settings for merchant test credentials when a real provider sandbox run is ready.

Publish an Android App Bundle and measure the compressed size delivered to each reference handset. Google Play selects the compatible APK splits. Keep sign-in, navigation and offline check-in ready on first launch. Fetch optional public artwork and media only as needed, in device-appropriate sizes, with a bounded cache and an offline fallback. Add Play dynamic delivery only if release measurements show a meaningful benefit over these defaults. [Android App Bundle documentation](https://developer.android.com/guide/app-bundle/)

Ship an iOS build from the same Expo app. Measure download and installation size per device using Xcode’s App Thinning Size Report or App Store Connect. Measure cold start and run checkout, sign-in, Back, offline check-in and reconnect on physical iPhone and Android devices. Keep the responsive website as the browser option for other phone operating systems. Verify the public storefront and signed-in web routes in mobile Safari and Chrome, including magnifying glass fallback when motion or WebGL is unavailable. [Apple app size guidance](https://developer.apple.com/documentation/xcode/reducing-your-app-s-size)

Treat recent check-ins and the pending write queue as private offline storage. Keep it encrypted, scoped to the signed-in account and excluded from device backups. Protect queue entries from cache eviction and keep the same payload and idempotency key through retries. Sync through the app API when connectivity and the session return. Show pending, saved and conflict states, and remove the local account data on sign-out using the existing unsent-changes confirmation. The server is authoritative for acknowledged entries. The pilot has a SecureStore queue. The bounded recent-history cache and native release measurements are follow-on acceptance work.

Separate local/staging/prod Supabase, payment keys and web/app domains. Use regional TLS ingress, web + API + worker, health probes, rate limiting, connection pool, backups, alerting and logs redacted. DB expand/contract and API backward compatibility before app release; no startup dependency on admin UI. EAS update only compatible JS/assets with matching runtimeVersion, signed and staged; changes to native libs/permissions need new AAB. Google Play current target SDK, developer verification, internal/closed test obligations as applicable, health declaration, Data safety, privacy URL, account deletion inside and web outside, content rating, reviewer login, permission declarations and future feature/ads re-review. Test Google Play App Links, signing cert, update/rollback compatibility. Verify policy at submission. Stage rollout (internal → closed → production staged), monitor crashes/ANRs, API errors, queue lag, payment mismatch, clinical release queue; rollback compatible server/image or disable feature. Avoid destructive migration rollback.

### Supabase storage, sync and sign-in rollout

1. Apply versioned migrations to a fresh staging Supabase project and connect the staging website, API and native builds to it. Use synthetic fixtures in staging. If a live data import is needed later, inventory sources and rehearse it with verified identity mapping, row counts, storage references and a recovery checkpoint. Verify that a synced app check-in appears on web under the same account and is denied to a different account. Check private report URL expiry, response caching, and privileged access boundaries. [Data and sync](10_SUPABASE_DATA_AND_SYNC.md)
2. Introduce encrypted recent-history storage and the durable queue on Android and iOS. Test offline edits, process death, lost acknowledgements, duplicate retries, edits from two devices, expired sessions and cursors, tombstones, cache limits, switching accounts, sign-out with unsent edits and local backup exclusion. Verify the actual native builds and confirm older clients can still save check-ins during rollout.
3. Verify Google and email/password on web, Android and iOS. Check safe return after Google sign-in, account identity across enabled methods and invitation rules. For password recovery, verify real email delivery, wrong and expired codes, reuse, resend throttling, provider outage, cancellation and sign-in with the new password. Confirm that the recovery session does not open the customer dashboard and that phone authentication and carrier SMS are disabled. [Password recovery delivery](20_INDIA_PROVIDER_INTEGRATIONS.md#password-recovery-code-delivery)

### Encrypted recovery and weekly rotation

- Keep the **seven newest verified weekly recovery sets** per environment. Create the next set under a unique timestamped name. Verify that all parts reached offsite storage and match the checksums, then mark the set complete and retire the oldest complete set once there are eight. Scope pruning to this environment and schedule. A failed, partial or duplicate run leaves the previous seven intact. Use one job lock and a stable week identifier so a retry cannot count as another week. Alert on failed upload, verification, pruning or late backups.
- Each set covers PostgreSQL data and schema, required Auth and role recovery steps, and the matching versions of stored objects, including private reports and customer uploads. Record the deployment revision, migration version, object inventory and checksums in a protected manifest. Supabase database backups cover Storage metadata. Capture object bytes separately and check database references resolve to the matching saved objects. [Supabase database backups](https://supabase.com/docs/guides/platform/backups)
- Adapt SolRasa’s offsite encryption and restore pattern. Encrypt before upload with a public recipient key such as `age` and keep the recovery private key in a separate secured store. Use a private offsite target with restricted permissions and clean up temporary plaintext on success or failure. Exclude deployment secret files from the data archive. Back up root encryption keys and recovery credentials separately and retain key versions needed for retained sets. The Admin Hub can show last success, next scheduled run, retained count and the latest restore drill to authorized staff. Restore runs through a separately authorized operator procedure.
- Before launch, restore one complete set into an isolated environment with outbound integrations disabled. Verify sign-in and staff access, matching object checksums, report access controls, payment records, recovery of encrypted settings and handling of previously deleted customer data. Test an eighth successful run, an eighth failed run and retries. Record actual data-loss window and restore time. Repeat the drill after material changes and periodically in production.
- Weekly archives provide history. Before accepting real orders or health data, plan more frequent coordinated database and object recovery with a proposed data-loss target of at most 24 hours. Use managed daily backups or point-in-time recovery where available and verify coverage on the chosen plan. A weekly-only schedule can lose nearly seven days after a failure, and longer when a scheduled run is missed. Approve the recovery target before launch.

## Release blockers / sign-off table

Product: real brand assets, reference clone/screens permission, launch language/age policy, feature scope. Clinical: approved specimen protocol, question bank, report templates/metrics/claims and sample transport. Finance: GST invoice/tax rules, actual SKU prices, discounts, refund/coupon restoration, COD/prepaid policies, merchant KYC and payout routing. Legal/privacy: DPDP phased obligations, applicable medical/telemedicine and product claims, data processing/provider contracts, retention, minors, privacy notices, Play declarations. Ops: validated shipping warehouses/lab addresses, logistics contracts, WhatsApp templates and support SOP. Engineering/security: real-device tests, migrations, load tests, pen test/authorization, backup restore, API and secret configuration. No production payments, health report release or customer data before applicable owner sign-offs. Future features separately approved.


## v0.4 repository-informed addition

Prepend R0 refinement in [28](28_REPOSITORY_STRUCTURE_AND_GIT_WORKFLOW.md) before F01. Add REF-01–10 tests from [24](24_CODE_REUSE_AND_REFACTORING.md) to F01/F04/F07/F09/F14. Optional WEB-01–03 in [25](25_IMMERSIVE_WEBSITE_ARCHITECTURE.md) and [27](27_WEBSITE_PERFORMANCE.md) are independently gated and never block core functionality. Preserve all F-series test/security gates.
