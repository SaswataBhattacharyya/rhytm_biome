# 08 — Development roadmap, dependencies and acceptance criteria

> **v0.5 refinement — 18 November 2026:** Read [29](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) for current UI/brand/motion requirements and [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md) for phased delivery and Claude/Codex ownership. Current local asset/reference availability and test limits are in [32](32_REVIEW_FINDINGS_AND_EVIDENCE.md); historical repository research is not a current verification. These additions supersede conflicting earlier visual, missing-input and sequence language; release safeguards remain.

[Planning index](00_README.md)

## 1. Delivery sequence

Phases are scope gates, not promised dates or effort estimates. Start with a modular, production-quality vertical slice for one test and one product; use the same contracts to extend to all three test types without rewriting the app.

```mermaid
flowchart LR
    P0[0 Foundation] --> P1[1 Core MVP]
    P1 --> P2[2 Intelligence and engagement]
    P2 --> P3[3 Advanced wellness]
    P1 --> AD[Future advertiser pilot]
    P0 -.-> SLOT[Disabled ad, professional and media architecture]
    SLOT -.-> AD
```

| Phase | Scope | Exit condition |
|---|---|---|
| 0 — Foundation | Domain entities, API/OpenAPI and JSON Schema, auth/roles, consent, media, publishing, environments, audit, provider adapter contracts, disabled ad/professional/media contracts and feature registry | Versioned content applicable to app; admin and health security boundaries tested |
| 1 — Core MVP | Onboarding, catalog for gut/skin/vaginal, products/packages, price and discounts, coupon list, payment, questionnaires, kit/sample/product tracking, reports, basic daily logs, user Progress page, address and tracking maps, optional calendar export, consumer website login, in-app/push and opt-in WhatsApp, essential Admin Hub | Paid test reaches approved report; product order reaches delivery; configurable discounts and publishing work end to end |
| 2 — Intelligence & engagement | Text/voice assistant, dynamic conversational forms, authorized report explanation, voice logging, follow-ups/backfill, trends, advanced promotions, operational dashboards | Confirmed AI actions match manual flows; reminders and trends pass coverage/permission tests |
| 3 — Advanced wellness | Historical comparable reports, wellness programs, subscriptions if approved, wearable integration, professional onboarding and consultations, private image diary (separate gates), possible family profiles | Separate scientific, privacy and business sign-off for each feature |
| Future advertising | Approved general placements, manual advertiser onboarding, campaign approval, billing and aggregate reporting; self-serve portal later | No health targeting or leakage, validated creative policy, feature-flag and kill-switch tests |

Phase 1 should implement the promotion data model for item/component/package/cart scopes, percentage and fixed-amount discounts, stacking and coupon limits. More advanced quantity tiers, buy-X-get-Y, fixed-price offers or optimization can follow once core operations are stable. Reserve adapter interfaces in phase 0; choose provider integrations before implementation and test with sandbox accounts.

## 2. Engineering workstreams

| Workstream | Outputs / dependencies |
|---|---|
| UX & accessibility | Screen maps, components, design tokens, form renderer, report charts, image specs; depends on content contracts |
| Backend foundation | Database migrations, API, auth, permissions, event outbox, secrets, monitoring; precedes integration work |
| Catalog/commerce | CMS, products, SKUs, tests, packages, stock, pricing, promotions, orders; depends on schemas and finance policies |
| Testing/lab | Metadata, kit/sample states, barcode, lab mapping, QA/review, report publication; depends on clinical protocol and LIMS |
| Integrations | Payment, courier, lab, push, WhatsApp; depends on chosen vendor accounts and adapter contracts |
| Wellness/AI | Log templates, schedules, metrics, assistant tools, confirmation UI; depends on stable manual APIs |
| Admin/operations | Settings, publishing, approvals, exception queues, reconciliation and audit; built alongside every domain |
| Advertising | Disabled slots initially; later advertiser portal and governance after privacy review |
| QA/security | Contract tests, unit, integration, end-to-end, accessibility, threat modeling, role and privacy tests; continuous |

## 3. Minimum acceptance criteria

| Area | Pass criteria |
|---|---|
| Backend-driven catalog | Authorized admin adds a product + variants + price + media; published item appears on app without mobile release; drafts remain hidden |
| Dynamic questionnaires | Admin creates conditional form; correct version is assigned after payment; manual/voice answers match server rules; later edits do not alter submitted history |
| Reports | Structured released report populates separate pages, chart values and authorized PDF; draft inaccessible; correction preserves history and notifies user |
| Checkout and payment | Cart quote matches captured amount; failed or duplicate payment does not create duplicate tests/orders; mixed product/test packages split correctly |
| Promotions | SKU, category, standalone test, package, component, combination and cart discounts supported under their declared configuration; expiry, concurrency, caps, stacking, partial refund and code updates tested |
| Shipping | Admin configures multiple origins; stock allocated only from valid origin; carrier callbacks and sample return failures visible in tracking |
| Admin credentials | Write-only secret update, masked display, sandbox test, rotation and access denial; no secret in logs/exports/app responses |
| Settlement | Destination changes require finance/provider verification and approval; old transactions retain immutable routing history |
| Lab | Correct sample barcode linked to test; invalid sample handled; unauthorized publication blocked |
| Logging | Routine edits preserve history, missing is distinct from no symptom/taken, retrospective date visible, user can disable reminders |
| AI | Assistant can start booking, fill assigned form, check status, log symptoms; wrong-user reads and unconfirmed sensitive writes blocked; manual fallback available |
| Notifications | Opt-in WhatsApp and push links route to authorized page; opt-out and quiet hours respected; dedupe, retries and failed delivery visible |
| Advertising | Disabled slots collapse; approved ad only in allowed slots; no protected data in ad requests/events; kill switch takes effect; advertiser cross-account access denied |
| Security | Role and object-level denial tests, secure media links, rate limits, dependency scanning, restore exercise, audited high-risk changes |

## 4. Pre-development decisions (owners to assign)

| Decision | Proposed owner |
|---|---|
| Final markets, currencies, platform(s), language and accessibility targets | Product |
| Test assays, eligibility, sampling SOP, question banks, report metrics, clinical claims and turnaround | Scientific/clinical lead |
| Product labeling, SKUs, imagery, inventory, prices, shipping and returns | Commerce/operations |
| Payment provider, merchant account, tax/invoice rules, partial cancellation, coupon restoration, promotion approval thresholds | Finance/legal |
| Logistics and sample transport providers, pickup and lab locations | Operations/lab |
| Health-data obligations, consent text, retention, AI data processing, incident response | Legal/privacy/security |
| Expo/React Native and Supabase selected; confirm API framework, web hosting, schema, deployment and security architecture | Engineering |
| WhatsApp Business setup, message templates, consent and channel policies | Operations/marketing/privacy |
| Ad categories, advertiser terms, campaign review, fees and allowed placements | Product/legal/clinical |

## 5. Deliverables not yet produced

This planning pack includes illustrative contracts and flowcharts, not production code, live APIs, actual product photography, final clinical content, visual screen designs, legal review or vendor configuration. Next engineering artifacts: formal ERD, OpenAPI specification, JSON Schemas with validation fixtures, state-machine definitions, admin/mobile wireframes, provider adapter details, threat model, and prioritized sprint backlog with estimates after discovery. Do not treat fictional prices, questions, metrics or example provider references as approved production data.

## 6. v0.2 acceptance additions
| Area | Required verification |
|---|---|
| Shared website | Same verified user sees same orders, answers, reports and logs on web and mobile; website admin changes publish to both without duplicate database |
| Supabase | Typed answers and pinned version stored through API; RLS and API own-user tests; historical snapshots and explicit profile mappings; migration and restore verified |
| Offline & sync | Encrypted draft/cache on real build; retry after network loss, duplicate retry no double insert, conflicting edits preserved for resolution, logout clears private data; no offline payment or final report status |
| Progress | Known-day coverage and adherence denominators reproduce fixtures; gaps not zeros; no improvement claim without compatible measured reports |
| Maps | Manual address works without GPS; user confirms pin; map falls back to timeline when no provider coordinates; timestamp and stale status visible |
| Calendar | Opt-in event creation with external calendar preview; no health details by default; no duplicate recurring event; unlink semantics clear |
| Release | Internal APK, signed AAB on Play test track, real low-end Android benchmarks, accessibility, privacy policy, health/data safety declarations and account deletion route reviewed |
| Future modules | No UI/permissions/network calls for disabled ad, professional or image creation; server rejects direct calls; authorized deletion/revocation stays available; staging lifecycle tested |

See 09–14 for implementation design. Build first the end-to-end vertical slice (one test, one product, account, admin, sync, map and core progress), extend other test types through contracts. Future modules can be scaffolded/tested on staging now; do not ship unreviewed clinical, ad or camera code merely to hide it. Performance thresholds in 09 are proposed budgets, not measured results.


## v0.3 implementation note
v0.3: [21](21_IMPLEMENTATION_AND_QA.md) is authoritative delivery sequence and adds performance and release gates. [16](16_DATABASE_SCHEMA_AND_MIGRATIONS.md) is logical schema, [18](18_OPENAPI.yaml) core starter; executable migrations and final full contract remain to be implemented.
