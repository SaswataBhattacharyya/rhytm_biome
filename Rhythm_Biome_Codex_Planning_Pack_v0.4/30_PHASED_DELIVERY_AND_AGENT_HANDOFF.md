# 30 — Refined delivery plan and Claude/Codex boundary

## Current ownership decision

Codex owns implementation and verification across web, Android, iOS and the shared backend. Reserve Claude for focused visual design briefs that the owner chooses to send. This decision supersedes the earlier implementation assignments below and in ADR-16. Keep the product review gates and use the approved design as the starting point for further development.

Latest owner addition: read [34](34_MICROBIAL_REALM_AND_KNOWLEDGE_CARDS.md) for revised D0/M1 scope. Codex owns the design-time knowledge-card contract; Claude implements fixture-backed interactions now. Real content/admin publishing is a later shared-backend slice.

18 November 2026 · v0.5 · [Design brief](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) · [Original F-series gates](21_IMPLEMENTATION_AND_QA.md)

## What changes and what stays

This is a planning-first handoff, not authorization to launch production. The owner assigns frontend design/build to Claude and backend implementation to Codex. This changes agent ownership in older Codex-only prose. It does not change the shared API/Supabase model or remove F01–F15, REF-01–10, clinical, privacy or release checks.

The previous MVP is a substantial release, not a sensible first coding milestone. Build and review small working slices. A bounded design lab can precede backend implementation; it is explicitly synthetic and cannot be presented as a working health/commerce service. After that, each new journey integrates against a real local API before the next broad screen expansion. The 3D marketing track is independent of core release; it can be designed early without delaying booking, reports or logs.

No dates or effort estimates are promised before the first integrated slice. Each phase produces runnable evidence and a current status record. High-risk missing policies block their live feature, not safe design/foundation work.

## Responsibility and file ownership

| Work | Lead | Interface / review |
|---|---|---|
| Visual foundation, tokens, original frontend assets, responsive web and native UI | Claude | owner reviews visual direction; Codex checks data/state feasibility |
| Website marketing, account, Admin Hub frontend; future portal designs only when commissioned | Claude | same backend contracts; disabled modules remain absent |
| API, migrations, RLS, auth enforcement, worker, integrations, pricing and scientific publication controls | Codex | Claude consumes typed generated client; qualified owners approve policy |
| OpenAPI schemas, fixture definitions, generated clients | Codex owns changes | Claude submits contract-gap notes rather than editing independently |
| Shared design tokens | Claude owns visual values/proposals | source assets govern; model/contract implications reviewed by Codex |
| Workspace/package scripts, CI and runtime scaffold | Codex coordinates | Claude supplies frontend dependency needs; one lockfile writer at a time |
| Browser/emulator UI checks | Claude during frontend implementation | Codex verifies integrated workflows and backend evidence |
| End-to-end release and production | Codex coordinates engineering; owner authorizes launch | clinical/finance/privacy/ops gates remain in 21 |

Proposed target remains Expo + Next.js + one NestJS/Fastify API + worker + Supabase, with compatible versions verified before pinning. No backend in a second Next API implementation, no Django migration, no direct client domain-table operations. Auth may use Supabase Auth; domain actions use the API. Share tokens/contracts, not all web/native components.

Keep the current planning folder and reference folders intact. Do not reorganize the workspace or initialize/push a remote merely to prepare the brief. The target remote in 28 is historical intent; current local root is not a usable Git checkout. Confirm access/visibility and establish an approved clean checkout when implementation begins. No frontend work should modify the two reference apps.

## Delivery gates

[35](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md) maps the storefront, modular customer account and review reminders onto B2–B5. [36](36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md) adds gallery acceptance to Relay 07, the protected visibility editor to the later B2 publishing slice, and Help/WhatsApp to the account and support slice. [37](37_SUPPORT_CHAT_AND_TICKETS.md) sequences the B4 ticket system, staff inbox and grounded assistant, followed by separately approved report-aware support.

| Phase / dependency | Claude delivers | Codex delivers | Exit proof |
|---|---|---|---|
| R0 — current planning review | none yet; handoff ready | reconciled plan, asset map, reference limits, provisional ADRs and blockers | 29–32, source hashes, contrast checks, explicit evidence status; current work is planning only |
| D0 — design lab; after R0 | expression specimen in both themes; responsive homepage keyframes/motion study; native Home, Log and Report with empty/error/pending states | inspect 18; agree exact contracts/fixtures for first slice; scaffold agreed runtime when implementation begins | actual direction reviewable in browser/emulator; UI-01/03, THEME-01; no broad fake app |
| B0 — foundation; F01–03, after contract agreement | web/native shells, navigation, auth UI and settings; component gallery from D0 | monorepo, lockfile, local Supabase, roles/auth/consent/audit, API/worker, fake adapters, typed clients, seed | reproducible builds; same synthetic identity web/mobile; A/B isolation; keyboard/back/deep links; UI-02 |
| B1 — daily value; F11 and basic F12, after B0 | Home, Log, routines/date/calendar and basic Progress on both clients; offline/pending/conflict UI | dated logs, routine occurrences, encrypted native outbox, revision/sync, coverage aggregates, related admin support | offline edit→process restart→sync once; web sees same result; missing ≠ zero; stable history and logout |
| B2 — discover and buy; F04–07, after B0, independent of B1 | tests/products/packages, details, variant sheet, cart, address, quote, payment pending/recovery and order; Admin Hub views | publishing/media worker, stock/paise/promotions, serviceability, order/payment ports and reconciliation | one product + one test with fakes; admin publish updates both clients; REF-01/02/08/09; duplicate/uncertain payment |
| B3 — test to report; F08–10, after B2 | assigned questionnaire, activation/manual barcode, pickup/tracking, report/PDF states; lab/admin screens | pinned forms, sample state chain, logistics ports, QC, reviewed report release/correction, private download | synthetic paid test→QC/review→released report; no draft/cross-user access; rejection/recollection; REF-03–07 |
| B4 — full core pilot; remaining F12–14, after B1+B3 | full Progress, inbox/preferences/calendar, support/privacy, exception UI; all three test families through templates | comparable-result aggregation, notification outbox, privacy workflows, operations/recovery, required admin contracts | cross-client parity, generic notices, immutable versions, full manual journeys; external channels/maps conditional on actual capability/policies |
| B5 — release candidate; F15 after B0–B4 | responsive/accessibility and native UI fixes using evidence | security/integration/performance/restore checks, release artifacts and rollback | all 21 gates; physical-device benchmarks, approved policies/providers, signed release review; owner authorizes deployment |
| P2 — after stable manual flows | contextual text/voice UI, transcript and action review | scoped assistant tools/consent/validation; advanced trends from valid evidence | same manual API actions, sensitive confirmations, denial/failure fallback; P2-01/02 |
| Future — separate commissioning | no public placeholder cards | default-off contracts; staging only when authorized | FUT-01–03 gates before professional, media or advertising activation |

**Sequence refinement:** B1 brings usable daily logging forward. F12 splits into basic logging/coverage after F11 and full comparable-lab views after F10; full F12 acceptance still requires both. This is a proposed scheduling refinement, not deletion of dependencies or scientific checks. B2/B3 can precede B1 if testing is the pilot priority; record the choice before implementation. No duration commitment.

### Independent public website track

- WEB-01 / D0: synthetic microscope study using 34's roaming lens, expanding focus, glass passage/enlargement, four morphologies, knowledge dialogs and subtle customer-page accents. Confirm optical/scroll behavior before the whole homepage. LENS-01–03 and NAV-01; poster/static mode required.
- WEB-02: original final art, two themes, four service links and normal lower-page content; route isolation, accessibility, mobile browser and cleanup/performance proof. Copy and rights reviewed. Functional routes do not wait on art.
- WEB-03: production flag and fallback after measured budgets in 27. Static marketing may launch if 3D misses its budget. No native WebGL dependency.

## Contract-first collaboration protocol

For each slice Codex supplies exact canonical operation IDs/paths from 18, typed requests/responses/errors, auth/role/state rules, fixtures and deterministic fake scenarios. Claude implements against these types and a replaceable API transport; the same component handles fixture and real responses. Mock mode is explicit in development tooling and cannot masquerade as server persistence.

Claude returns changed frontend paths, component/state inventory, dependencies, screenshots/recording, commands/results and a `CONTRACT_GAPS.md` list (screen/action, needed field/operation, current limitation, proposed behavior). Codex resolves gaps in OpenAPI and regenerates clients before integration. Do not edit generated types, invent endpoint aliases or hardcode business policy. Use 18's exact method/path, not names inferred from UI routes or earlier 02/03 examples.

A complete slice means both clients use the actual local API, relevant admin actions work, retries preserve input, acceptance IDs have evidence, and backend authorization is enforced. A screenshot cannot prove persistence or access control. No all-screens-first mock app followed by a backend rewrite.

If working concurrently, agree exclusive file scopes; do not race on manifests, lockfiles, contracts or tokens. This plan does not start agents or Claude automatically.

## Implementation backlog and acceptance mapping

All items pending implementation.

| IDs | Required work / notable gaps | Proof source |
|---|---|---|
| F01 | real checkout, pinned stack, migration roles, scripts, fake-provider boot guard | 21 + REF-10 |
| F02 | supplied assets, dual theme, five tabs, frontend states | 29 UI-01–03, THEME-01 |
| F03 | shared identity/session, staff MFA/purpose roles, consent | 16/17/21 A/B authorization tests |
| F04 | finish admin CRUD/media/publish contracts missing from starter | REF-01/02/09; history/version tests |
| F05 | manual address first; optional map enhancement; serviceability evidence | denied GPS, no sample route, edit/pin tests |
| F06 | paise allocations, caps, expiry and stock races | 05 fixtures and 21 concurrency gates |
| F07 | fake gateway first; pending/unknown/failed/captured distinct; COD separate | REF-07/08; approved sandbox later |
| F08 | typed conditional forms; encrypted native drafts; online final submit | pinned version, conflict, process death |
| F09 | independent product/kit/sample/lab state; recovery schema gap | REF-03–06; specimen transport gate |
| F10 | reviewed release/correction, typed report components/private PDF | cross-user/draft denial; values match authorized PDF |
| F11 | routine edits and sync union require contract completion | offline/restart/retry/date/zone/conflict |
| F12 | exact denominator fixtures; metric-detail contract; lab compare gate | 12 examples; absent data ≠ 0% |
| F13 | preferences contract, outbox/dedupe, quiet hours and permissions | 13/21 notification/calendar tests |
| F14 | support/admin/refund/recovery/privacy contracts beyond starter | purpose/role denial, restore, reconciliation |
| F15 | native release, physical-device tests and policy review | all measured 21 gates; emulator insufficient |

18 currently has 58 path entries / 68 method entries by text inventory, but labels itself `starter`; counts do not prove completeness. Prioritize missing preferences, routine edits, metric detail, report component shapes, sync unions, admin publishing, clinical release, refunds, inventory, support and provider recovery. Do not generate an entire frontend without per-slice reconciliation.

## Risks, assumptions and owner inputs

| Item | Status / safe work now | Gate |
|---|---|---|
| Branding/fonts/reference apps | supplied locally, mapped in 29/32 | final visual review and original asset rights |
| Final layout/timing/derived tokens | proposals; Claude specimen next | expansion beyond D0 |
| Prices, eligibility, questions, metrics, claims and specimen SOPs | PDFs are reference material, not authorized app fixtures or approved structured definitions | clinical/commerce release; synthetic data now |
| Source PDFs may identify individuals | do not copy to app mocks, screenshots or Claude upload bundle | sanitized structured fixtures/scientific review |
| Refund/tax/settlement/consent/retention/age policies | not approved by planning prose | affected live feature; safe defaults remain |
| Providers/accounts/transport contracts | not configured or tested here | sandbox/live integration and release |
| Git target/reference pins | local root lacks usable checkout; remote audit is historical | direct code reuse/push; clean implementation possible |
| Native reference server | unknown/stale snapshot; fresh launch still loading during review | not current native parity; D0 needs clean target build |
| Playwright profile occupied | browser review completed in IAB through CUA | do not close another user's browser profile |
| Website 3D cost | unmeasured; 27 contains targets | poster preserves functional access |

## Decisions recorded

- ADR-16 — owner direction: Claude owns frontends, Codex shared backend, coordinated through typed contracts.
- ADR-17 — owner direction: dual themes, aperture expansion, integrated scroll navbar and decorative microbe color exception. Implementation/derived values proposed in 29.
- ADR-18 — reconciliation: canonical Home/Explore/Log/Reports/Progress order matching 11/15; earlier 01 list updated.
- ADR-19 — proposed: bounded design lab followed by integrated slices; logs earlier; basic/full F12 deliverables without waiving release acceptance.
- ADR-20 — proposed: report colors stay exact artwork/accents; readable UI body text uses master roles. Source PDFs remain unchanged.

[STATUS](docs/implementation/STATUS.md) records actual checks and next work. No SDK compatibility, complete API validation, production readiness or finished UI is claimed.
