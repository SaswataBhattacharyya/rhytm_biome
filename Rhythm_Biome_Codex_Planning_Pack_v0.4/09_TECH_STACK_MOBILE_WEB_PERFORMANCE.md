# 09 — Technology stack, web/mobile architecture and performance

> **v0.5 refinement — 18 November 2026:** Read [29](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) for current UI/brand/motion requirements and [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md) for phased delivery and Claude/Codex ownership. Current local asset/reference availability and test limits are in [32](32_REVIEW_FINDINGS_AND_EVIDENCE.md); historical repository research is not a current verification. These additions supersede conflicting earlier visual, missing-input and sequence language; release safeguards remain.

[Index](00_README.md) · [Data and sync](10_SUPABASE_DATA_AND_SYNC.md) · [UI](11_UI_UX_AND_ENGAGEMENT.md)

## Stack decisions
Confirmed: Android-first React Native + Expo; Supabase backend data; website with consumer and admin access. Recommended, pending approval: TypeScript monorepo, Expo Router, Next.js web, Node.js API (Fastify or NestJS after a spike), TanStack Query, Expo SQLite with SQLCipher, SecureStore, Expo Image, React Native SVG and Reanimated. Use development builds rather than assume Expo Go supports native dependencies. Pin compatible SDK versions after testing. Do not use a webview wrapper for the main app.

```text
apps/mobile  apps/web  apps/api  apps/worker
packages/contracts  packages/api-client  packages/validation
packages/design-tokens  packages/utilities
supabase/migrations  supabase/tests  docs/
```
Share contracts and design tokens, not every UI component. Keep payment, clinical interpretation and authorization server-side. CI lint, types, unit/contract tests, migrations, staging builds and release approvals. No user data in sample fixtures.

## Hosting and admin publication
Use one domain with web routes `/`, `/account`, `/admin` and a dedicated API origin (e.g. `api.example.com`). Initially deploy API and workers as separate processes on managed hosting or a secured server; don't run jobs inside browser or ephemeral web requests. HTTPS, reverse proxy, resource limits, health checks, backups, alerting, least-privilege secrets, separate dev/staging/prod Supabase projects. Select region, residency, hosting and capacity after requirements. Website auth uses secure HTTP-only cookies, CSRF defense; mobile secure token storage. Both resolve same verified Supabase identity; avoid duplicate accounts via explicit verified identity linking.

```mermaid
sequenceDiagram
 participant A as Web admin
 participant B as API
 participant D as Supabase
 participant M as Mobile/web consumer
 A->>B: Publish approved revised content
 B->>D: Atomic publish + version + outbox
 M->>B: GET config / catalog with ETag
 B-->>M: 304 or new version
 M->>M: Validate and replace cache; refresh view
```
Configuration updates supported components, not arbitrary executable UI. Clients fetch revision on foreground and relevant screen entry, bounded polling/invalidation while active. Checkout always gets authoritative quotes. Remote flags are not permissions; backend independently denies disabled features.

The website host and API use the same Supabase project as the mobile builds for that environment. Browser and CDN caches are for public content. The app keeps a separate encrypted cache for recent personal data and unsent writes. [Storage and sync policy](10_SUPABASE_DATA_AND_SYNC.md#where-data-lives)

## Cache and performance policy
| Data | Local policy (proposed) | Refresh |
|---|---|---|
| Public catalog, images, layout | Disk cache; versioned URLs; bounded LRU | Foreground / ETag; initial TTL 15 min |
| Dashboard summary, recent logs | Per-account encrypted DB; initial 7-day retention; minimum fields | On login, foreground, mutation ACK |
| Questionnaire/log unsynced drafts | Encrypted durable outbox; retain until ACK or explicit discard | Reconnect, foreground, retry |
| Reports and sensitive images | Full content online-only by default; no shared HTTP/disk caching | On demand, authorized access |
| Prices, inventory, payment, live tracking, security config | Cached display labeled stale if necessary; never authoritative | Verify before action |
| Tokens and local encryption key | SecureStore, not SQLite/plain preferences | Session lifecycle |

SQLCipher must be included in native build and actually verified (cipher_version and binary inspection/test); fail closed rather than silently store unencrypted drafts. Random per-account key, protected by device keystore; no secrets hardcoded. Exclude private database/cache from backups, isolate users, clear on logout/account change and expiry; warn about unsynced changes before logout, never restore old user cache into new session. Require valid auth or bounded approved offline unlock; no offline access forever. Web caches only public assets; protected pages private/no-store, no service-worker health cache.

## Speed techniques
- Render app shell and cached summary immediately, silently revalidate; clear pending/synced/offline states. One compact bootstrap endpoint, cursor pagination, field projections, ETags, avoid N+1 requests, index user/date/status, precompute expensive user-scoped progress aggregates when needed.
- Defer maps, PDF renderer, voice and future features to relevant screens; use lazy routes, virtualized lists, thumbnail derivatives, compressed WebP/AVIF where supported, aspect ratios and placeholders. Do not load all charts or PDF on Home; avoid global polling, giant animations and unnecessary dependencies.
- Prefer simple SVG icons and short UI-thread animations; measure JS stalls, list scroll and render times. Map component unmounts on leaving screen, live polling stops. Avoid ad SDK until launch approval.
- CDN only for public assets; connection pooling, region proximity, server compression, query profiling and worker queues. No PII in performance telemetry.

## Proposed budgets (not measurements)
Measure release builds on a representative 4 GB Android device, slow network and offline, at p50/p95 after cold and warm launches. Initial targets: cached Home usable ≤1 s p95 on warm open, cold shell ≤3 s p95, local tap feedback ≤100 ms, bootstrap ≤150 KB compressed, core API reads ≤500 ms p95 server-side under pilot load, typical product thumbnails ≤100 KB, smooth 60 fps animations on test device where feasible. Initial delivered download target ≤35 MB on representative device; measure actual Play delivery size, revise based on dependencies and accessibility. Track crashes, ANRs, memory, slow queries and sync error rates. Benchmark before declaring targets achieved.

## Release workflow
Internal APK for device/demo testing, signed production AAB for Play, internal/closed tracks then staged rollout. Protect upload/signing keys and account ownership. Run Expo native dev builds, permission tests, offline conflicts, account deletion, deep links and low-end performance tests. Review current Play target API/testing requirements at release; health declaration, Data safety, accessible public privacy policy and account deletion flow are required planning gates. OTA updates only for compatible JS/assets, scoped runtime version, signed/controlled rollout and rollback; native permissions/libraries require new binary; don't use remote changes to circumvent store review.

References (verified 18 Nov 2026): [Expo APK](https://docs.expo.dev/build-reference/apk/), [Play AAB](https://docs.expo.dev/submit/android/), [SQLite encryption](https://docs.expo.dev/versions/latest/sdk/sqlite/), [SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/), [Expo Image](https://docs.expo.dev/versions/latest/sdk/image/), [Play health app declaration](https://support.google.com/googleplay/android-developer/answer/14738291).


## v0.3 implementation note
v0.3: proposed NestJS/Fastify plus worker, shared monorepo, Hermes, limited finite SDUI, lazy module init; target budgets in [21](21_IMPLEMENTATION_AND_QA.md) supersede earlier estimates. Use custom dev build for SQLCipher and payment native SDK; compatibility spike before lock.


## v0.4 repository-informed addition

See [25](25_IMMERSIVE_WEBSITE_ARCHITECTURE.md) and [27](27_WEBSITE_PERFORMANCE.md): optional immersive public web island only; no Three.js/GSAP scene dependency in mobile or functional web routes. Baseline and measure before adding 3D.
