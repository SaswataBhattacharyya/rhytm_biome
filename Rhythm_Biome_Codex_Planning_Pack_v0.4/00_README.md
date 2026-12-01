# Rhythm Biome — Product & Engineering Planning Pack

**Status:** Draft v0.5 refinement · 18 November 2026 (extracted folder name retained as v0.4)  
**Audience:** Founders, product designers, developers, laboratory operations, commerce operations and administrators.

## Active collaboration

The owner now requests a Claude/Codex relay. Read [33 — relay and review gates](33_RELAY_AND_USER_REVIEW_GATES.md) and the root `relay/README.md`; the first task supports manually dispatched Claude source authoring (file-capable cloud or Local Code) with host execution by Codex. Nothing has been dispatched automatically. Latest relay scope supersedes the earlier planning-only scope; visual/domain requirements remain.

## Current handoff — start here

[38 — Cross-platform release and installable web app](38_CROSS_PLATFORM_RELEASE_AND_WEB_APP.md) covers post-MVP iOS and Android store builds, Safari verification and the installable website.

[35 — Storefront, customer account and section visibility](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md) records the latest storefront and dashboard direction. The [active relay guide](../relay/README.md) points to the next implementation slice. [36 — Storefront interactions and Admin Hub visibility](36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md) defines product galleries, the support launcher and section publishing. [37 — AI support, human handoff and tickets](37_SUPPORT_CHAT_AND_TICKETS.md) defines the Help chat, staff workflow and support analytics.

Latest owner direction and supplied local sources refine the earlier drafts. Read [29 — design/microscope brief](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md), [30 — delivery and ownership](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md), [31 — Claude prompt](31_CLAUDE_START_HERE.md), [32 — findings/evidence](32_REVIEW_FINDINGS_AND_EVIDENCE.md), and [current status](docs/implementation/STATUS.md). These supersede conflicting older visual, missing-input and phase-sequence prose. Domain safeguards and release gates remain. Claude owns both frontends; Codex owns backend/contracts. Both themes are required; website lens expands its focus area without enlarging microbes. Original ZIPs and source assets remain preserved.

The documentation-only handoff archive omits private report PDFs, proprietary reference clones and brand binaries. Open the full local workspace in Claude for original logo/font access. Nothing has been sent to Claude automatically.

## Purpose

Build a modular microbiome wellness platform that supports gut, skin and vaginal testing, product commerce, interactive reports, daily health logging, and an action-oriented AI assistant. Operational content and business rules should be managed through an Admin Hub and published through versioned backend APIs, not hardcoded into the mobile app.

## Documents

| File | Scope |
|---|---|
| [01_PRODUCT_AND_USER_WORKFLOWS.md](01_PRODUCT_AND_USER_WORKFLOWS.md) | App vision, navigation, end-to-end journeys and screens |
| [02_BACKEND_ARCHITECTURE_AND_APIS.md](02_BACKEND_ARCHITECTURE_AND_APIS.md) | Domains, integrations, API conventions, event model and infrastructure |
| [03_CONTENT_MODELS_AND_JSON_CONTRACTS.md](03_CONTENT_MODELS_AND_JSON_CONTRACTS.md) | Products, tests, packages, media, questionnaires, reports and daily log schemas |
| [04_ADMIN_HUB_AND_OPERATIONS.md](04_ADMIN_HUB_AND_OPERATIONS.md) | Admin roles, keys, providers, addresses, payments, lab, publishing and operational controls |
| [05_PRICING_DISCOUNTS_AND_COUPONS.md](05_PRICING_DISCOUNTS_AND_COUPONS.md) | Configurable promotion engine, stacking, package/component discounts, coupon lifecycle and refunds |
| [06_AI_LOGGING_AND_NOTIFICATIONS.md](06_AI_LOGGING_AND_NOTIFICATIONS.md) | Voice assistant, app actions, logging, push and WhatsApp integration |
| [07_ADVERTISING_AND_ADVERTISER_PORTAL.md](07_ADVERTISING_AND_ADVERTISER_PORTAL.md) | Reserved ad slots, future advertiser onboarding, campaign review, reporting and privacy |
| [08_DELIVERY_ROADMAP_AND_ACCEPTANCE.md](08_DELIVERY_ROADMAP_AND_ACCEPTANCE.md) | Phases, dependencies, testing and definition of done |

| [09_TECH_STACK_MOBILE_WEB_PERFORMANCE.md](09_TECH_STACK_MOBILE_WEB_PERFORMANCE.md) | Expo, web, deployment, local encryption, caching and release process |
| [10_SUPABASE_DATA_AND_SYNC.md](10_SUPABASE_DATA_AND_SYNC.md) | Shared Supabase project, data placement, encrypted on-device cache and sync API |
| [11_UI_UX_AND_ENGAGEMENT.md](11_UI_UX_AND_ENGAGEMENT.md) | Navigation, interaction, SVG motion, design tokens and performance UX |
| [12_USER_ANALYTICS_AND_PROGRESS.md](12_USER_ANALYTICS_AND_PROGRESS.md) | Analytics screen, formulas, charts, API and evidence boundaries |
| [13_MAPS_TRACKING_AND_CALENDAR.md](13_MAPS_TRACKING_AND_CALENDAR.md) | Address pinning, delivery maps, phone notifications and calendar integration |
| [14_PROFESSIONAL_SUPPORT_AND_HEALTH_MEDIA.md](14_PROFESSIONAL_SUPPORT_AND_HEALTH_MEDIA.md) | Future professional onboarding, consultations and private image diary |

## Product architecture at a glance

```mermaid
flowchart TD
    U[Consumer mobile app] --> API[Versioned API]
    W[Consumer website] --> API
    A[Website-only Admin Hub] --> API
    H[Future professional portal] --> API
    P[Future advertiser portal] --> API
    API --> C[Commerce and promotions]
    API --> T[Tests and questionnaires]
    API --> R[Reports and wellness logs]
    API --> AI[AI action gateway]
    API --> N[Notifications and logistics]
    API --> ADS[Advertising module - disabled initially]
    C --> PAY[Payment provider]
    T --> LAB[Lab / LIMS]
    N --> SHIP[Courier and WhatsApp providers]
    API --> D[(Supabase PostgreSQL / Auth)]
    API --> HLT[Professional support and health media - disabled]
    API --> M[Supabase Storage / published catalog assets]
```

## Design principles

- **Backend-driven, not backend-dependent UI code:** render known component types from validated, versioned content; do not execute remote arbitrary code.
- **Modular first:** begin with a modular backend and clear domain ownership. Separate into services only when operational or scaling needs justify it.
- **Admin-controlled:** routine catalog edits, questions, approved report templates, promotions, pickup locations and messaging templates should not require an app release.
- **Historical integrity:** preserve the content version, prices, terms and answers associated with each completed transaction or test.
- **Privacy by design:** separate health data from commerce and advertising; do not use microbiome results or symptoms to target advertisements.
- **Safe automation:** the AI assistant uses scoped backend actions; users confirm purchases and sensitive submissions.
- **Feature flags:** future advertising, professional support and health image uploads remain disabled until approved and tested, without blank ad spaces in the live app.

## Assumptions and decisions to confirm

- India-first and INR are assumed for examples, not a final market decision. All prices, IDs, claims, dates, provider names and data in examples are fictional unless explicitly stated.
- Payment, shipping, lab, WhatsApp and AI providers are not selected; no real credentials are included.
- JSON contracts are illustrative implementation targets, not executable OpenAPI/JSON Schema definitions. Mermaid diagrams require a compatible Markdown viewer; working integrations and screens are not included.
- The test questionnaire is completed after payment, with any essential pre-purchase eligibility and consent checks before checkout.
- Packages use explicit component allocation so discounts and refunds can be reconciled. Exact refund policy and clinical eligibility need business approval.
- The first launch is proposed as first-party commerce, not a multi-vendor marketplace. External sellers, subscriptions and family accounts are future decisions.
- Clinical interpretation, metadata questions, report metrics, product claims, regulatory obligations, tax treatment, privacy retention and advertiser policy require qualified review before production.

## v0.2 decisions and change log
- Confirmed direction: Expo/React Native Android-first with iOS support, shared website login and website-only Admin Hub. Supabase Auth, Postgres and Storage serve the same web and mobile accounts. Keep an encrypted personal cache on each phone and send queued domain writes through the shared API. Customers sign in with Google or email/password. Supabase sends an email code for forgotten passwords. Launch excludes phone OTP and cellular SMS. [Data and sync](10_SUPABASE_DATA_AND_SYNC.md) · [Password recovery delivery](20_INDIA_PROVIDER_INTEGRATIONS.md#password-recovery-code-delivery)
- App notifications first, optional WhatsApp and calendar, address map and honest carrier tracking map, user analytics available in core launch. Images, ads and professional onboarding are planned now and off at launch.
- Recommended (not yet approved): Next.js website, TypeScript Node API, shared monorepo, encrypted bounded SQLite offline drafts, feature registry, dedicated Progress tab and Profile entry from header. Final visual design, vendors and hosting sizing await approval.
- 09–14 extend the original documents. When earlier general language differs, the v0.2 decisions and detailed modules govern. Changes preserve checkout, discount and scientific review rules. No running app or production database has been created.

## v0.3 — Codex handoff and precedence

Read [AGENTS.md](AGENTS.md) first for coding-agent instructions. The user already has branding, logo, palette and font; earlier palette recommendations are superseded. Clovia reference and original Duolingo-style motion guide interactions, not asset copying. Detailed v0.3 decisions supersede earlier draft where inconsistent. All future modules hidden and server-disabled initially; core manual flows before AI. India-first payment, logistics and technology defaults are proposed, with sandbox and business sign-off gates.

| New file | Scope |
|---|---|
| [15_SCREEN_WIREFRAMES_AND_INTERACTIONS.md](15_SCREEN_WIREFRAMES_AND_INTERACTIONS.md) | 31 screen groups, mobile/web interactions and state diagrams |
| [16_DATABASE_SCHEMA_AND_MIGRATIONS.md](16_DATABASE_SCHEMA_AND_MIGRATIONS.md) | Supabase logical table/field dictionary, constraints, policies, migration sequence |
| [17_API_CONTRACT_AND_PLUGIN_ARCHITECTURE.md](17_API_CONTRACT_AND_PLUGIN_ARCHITECTURE.md) | typed API and adapter design, module ownership, outbox |
| [18_OPENAPI.yaml](18_OPENAPI.yaml) | machine-readable core API starter; remaining routes explicitly listed |
| [19_WEB_ADMIN_AND_PORTALS.md](19_WEB_ADMIN_AND_PORTALS.md) | detailed consumer website, Admin Hub, future portal screens and permissions |
| [20_INDIA_PROVIDER_INTEGRATIONS.md](20_INDIA_PROVIDER_INTEGRATIONS.md) | payment/COD, logistics, maps, messaging, AI, lab, provider choices |
| [21_IMPLEMENTATION_AND_QA.md](21_IMPLEMENTATION_AND_QA.md) | vertical build sequence, tests, speed/size budgets, release gates |
| [22_RESEARCH_AND_DECISIONS.md](22_RESEARCH_AND_DECISIONS.md) | research references, decisions, unresolved approvals |

This ZIP contains specifications only, not functioning application code, tested vendor connections, approved clinical content, production SQL or complete API schemas. Codex is to implement and test each slice and fill in remaining contracts before shipping.


## v0.4 — Repository reference handoff

Read 23–28 before implementation. Existing v0.3 product and architecture contracts remain the baseline. Latest targeted additions govern repository reuse, web immersion, operational recovery and performance; no technology/vendor switch is implied. No actual source code has been copied. The historical v0.4 review reported all three repos accessible; this was not reverified in the current local review. The exact world/landscape source remains unlocated and is not required for the new original microscope direction. Codex must refine plan against source, contracts and actual assets before building.

| File | Scope |
|---|---|
| [23_EXISTING_REPOSITORY_AUDIT.md](23_EXISTING_REPOSITORY_AUDIT.md) | Source-backed findings and limitations |
| [24_CODE_REUSE_AND_REFACTORING.md](24_CODE_REUSE_AND_REFACTORING.md) | Reuse decisions, content publishing, provider recovery and regression tests |
| [25_IMMERSIVE_WEBSITE_ARCHITECTURE.md](25_IMMERSIVE_WEBSITE_ARCHITECTURE.md) | Isolated microbial scroll experience and fresh prototype |
| [26_ANIMATION_AND_INTERACTION_SYSTEM.md](26_ANIMATION_AND_INTERACTION_SYSTEM.md) | Original motion language, mobile SVG and web transitions |
| [27_WEBSITE_PERFORMANCE.md](27_WEBSITE_PERFORMANCE.md) | Route isolation, 3D quality and performance budgets |
| [28_REPOSITORY_STRUCTURE_AND_GIT_WORKFLOW.md](28_REPOSITORY_STRUCTURE_AND_GIT_WORKFLOW.md) | Read-only references, refinement phase R0, repository hygiene and CI |

Owner-approved direction takes precedence; proposed changes require review where material. Preserve clinical safety, health-data privacy and existing API boundaries.

Latest owner revision: [34 — roaming lens, microbial realm and knowledge cards](34_MICROBIAL_REALM_AND_KNOWLEDGE_CARDS.md). Active task: [Relay 02](../relay/02_CLAUDE_TASK.md).
