# 23 — Reference repository audit (read-only)

[Index](00_README.md) · [Reuse decisions](24_CODE_REUSE_AND_REFACTORING.md)

**Scope:** 18 November 2026, targeted source inspection via authorised GitHub access. Findings below are observations, not a full security audit, successful build or certification. No source repos were modified, no scripts executed, no customer data or secrets imported. Codex should re-inspect pinned revisions before copying or adapting anything.

## Deployment, credentials and recovery follow-up

SolRasa’s [production setup](https://github.com/SaswataBhattacharyya/sol_rasa/blob/ea5d421ff1e58a4ed5a47c564019a7e3b4d89913/setup_prod.sh) bootstraps the first superuser and installs a daily offsite backup job. The [setup helpers](https://github.com/SaswataBhattacharyya/sol_rasa/blob/ea5d421ff1e58a4ed5a47c564019a7e3b4d89913/scripts/setup_common.sh) generate separate encryption keys and reuse persisted values. The [backup](https://github.com/SaswataBhattacharyya/sol_rasa/blob/ea5d421ff1e58a4ed5a47c564019a7e3b4d89913/scripts/backup_prod.sh), [offsite upload](https://github.com/SaswataBhattacharyya/sol_rasa/blob/ea5d421ff1e58a4ed5a47c564019a7e3b4d89913/scripts/backup_offsite_prod.sh) and [restore](https://github.com/SaswataBhattacharyya/sol_rasa/blob/ea5d421ff1e58a4ed5a47c564019a7e3b4d89913/scripts/restore_prod.sh) scripts show PostgreSQL dumps, local assets, public-key encryption for offsite copies and separate secret recovery. SolRasa’s offsite job prunes by age with seven-day defaults. Rhythm Biome will adapt the workflow to Supabase object storage and prune by count after verifying the new weekly set. Keep temporary plaintext short-lived. Pass the first super admin password by protected input or secret injection to keep it out of command-line arguments.

Little Gorilla’s [website workflow](https://github.com/ashucodesbio/Littlle-Gorilla/blob/main/.github/workflows/website.yml) builds and verifies the website. Its [analytics change](https://github.com/ashucodesbio/Littlle-Gorilla/commit/e61fb8e5e5de719258739e6381bc538a72136a9b) shows which analytics values can be public and how to restrict the loader. Use SolRasa as the recovery reference and Little Gorilla as a website configuration reference. The decisions are recorded in [04](04_ADMIN_HUB_AND_OPERATIONS.md) and [21](21_IMPLEMENTATION_AND_QA.md).

| Repository | Role | Verified state |
|---|---|---|
| `SaswataBhattacharyya/rhytm_biome` | sole target for new development | empty when checked, default `main`, publicly visible then; owner should choose private before proprietary development |
| `SaswataBhattacharyya/sol_rasa` | private commerce and operations reference | `main` tree `ea5d421ff1e58a4ed5a47c564019a7e3b4d89913`, 11,163 tracked tree entries including `backend/.venv/` |
| `SaswataBhattacharyya/Portfolio_ricky` | public web UI and creative reference | `main` tree `0beb086fd999439e744fcb931b4b92203b089351`; other branches `feat/webberick-blender-skill-director` and `feat/webberick-redesign` checked for likely scene paths |

Tree identifiers above are those returned by the tree API; resolve and record actual branch commit SHA at implementation. Paths below are relative to the named reference repo; use authenticated access for private source. No reference repo is a runtime dependency.

## Sol Rasa: observed code and design implications

| Source (inspected unless marked candidate) | Observed implementation | Rhythm Biome adaptation |
|---|---|---|
| `package.json` | React/Vite, Radix/shadcn, TanStack Query, Zod, Stripe, Recharts, Playwright, content sync and media optimisation prebuild steps | retain patterns for web design/validation; use planned Next.js, Expo and generated API client; choose dependencies per feature |
| `backend/catalog/models.py` | Product slug, price, category, stock, image/gallery keys, JSON attributes | split SKU/variants, price versions, stock and assets into validated Supabase entities; avoid apparel metadata reuse |
| `backend/adminhub/content.py` | reads/writes asset folders and spreadsheets; product image normalisation, staged image writes, site-state reading, publish status and queue; `normalize_product_image`, `save_product`, `queue_publish_assets` | preserve staging, crop/focal controls, publishing feedback and preview; replace local folders/XLSX and frontend rebuild with durable DB versions and private staging/public approved objects |
| `scripts/optimize_media_assets.py`, `src/lib/productMedia.ts` | optimisation/manifest functions (`run_ffmpeg`, `run_cwebp`, `write_manifest`), media-key hydration | worker derivatives and stable asset IDs; responsive variant metadata and CDN for public approved media only |
| `backend/adminhub/urls.py` | content/product/collection/filter, payment config/structure, delivery config, sender addresses, delivery methods and analytics endpoints | dedicated admin pages and domain API scopes with audit, versioning, approvals; not a Django API proxy |
| `src/pages/AdminHub.tsx` | 4,669-line component, provider operation panel, product editor, image fit/crop helpers, order Ready controls | reproduce useful workflows in separate route modules; never reproduce giant component or fixed delay by default |
| `backend/payments/services.py` | `checkout_summary_for_cart`, discount normalisation, delivery tiers, pending order, Stripe intent, paid finalisation, refund idempotency helpers; money/percentage functions | pure paise-based calculation; quote snapshot and DB transaction; Razorpay adapter, reconciliation and partial allocation; don't inherit country-specific or discount semantics |
| `backend/payments/views.py` | payment config/structure, checkout summary/session, Stripe webhook endpoints | retain conceptual separation, verify signed and replay-safe events; inspect actual gate coverage rather than assuming decorator means safe |
| `src/pages/Checkout.tsx` | ~806 lines; Stripe Elements/ExpressCheckout, phone OTP, address/terms, order form and checkout summary types | mobile/web step-based checkout, isolated provider components; no Stripe UI or Spain-specific payment assumptions as launch dependency |
| `backend/orders/models.py` | separate payment, fulfilment and delivery statuses; Shipment, package/item, DeliveryMethod, ProviderOperation, tracking event, ReturnRequest and return package models | retain orthogonal states, package-level allocation, provider operation identity, evidence timeline and return lifecycle; separate specimen chain-of-custody |
| `backend/orders/services.py` | delivery config encryption/masking, sender-address and method refresh, weight validation, tracking events, Sendcloud-specific client | config metadata plus managed secret store; pincode and provider-neutral capability model; no Spain defaults or Sendcloud hard dependency |
| `backend/orders/tests.py` | named tests for idempotent Ready, recovery from saved Sendcloud response, pending duplicate guard, failed operation with saved response, cancel reconciliation with existing refund | priority regression tests for ambiguous shipment/refund and retry; translate fixtures to fake adapters, extend to payment and pickup |
| `README.md`, `plan/production-roadmap.md` | development/production setup separation, simulator flow and seed orders; historic roadmap distinguishes dev runtime from production and transition to PostgreSQL | deterministic mocks, documented start/reset, production builds behind TLS; never migrate real Sol Rasa accounts/orders, fixed simulator credentials or dev auth bypass. Roadmap is historical, not current deployment proof |
| `.gitignore` | excludes virtual environments and generated media, but `.venv` entries remain tracked | ignore before first commit and CI detect tracked generated artifacts; ignore does not untrack existing files |

Candidates identified by filename only or limited tree inspection: `backend/accounts/`, `backend/cart/`, `backend/analytics/`, `backend/catalog/fixtures/products.json`, `src/pages/Orders.tsx`, `src/pages/admin/AnalyticsHub.tsx`, `src/context/AuthContext.tsx`, `src/components/ProductCard.tsx`, `backend/payments/management/commands/reconcile_stripe_orders.py`. Inspect without dumping real records; verify ownership, current implementation and tests before reuse. Do not copy fixture contents indiscriminately.

## Portfolio Ricky: observed source

| Source | Finding / adaptation |
|---|---|
| `package.json`, `README.md` | Vite/React, TypeScript, shadcn/Radix, Framer Motion and TanStack Query. GSAP, Three.js and Anime.js not listed in inspected main manifest. Use as design reference, not stack override. |
| `public/templates.json`, `scripts/start-templates.mjs`, `src/pages/WebDevelopment.tsx` | registry-driven local/deployed template cards, Zod parse, query fetching, Framer Motion card animation, link/preview status and local project launcher. Registry lists Craft Boutique and Sol Rasa, not the requested world scene. Prefer supported typed content registry; never launch shell processes from published UI. |
| `src/components/brand/BrandIntro.tsx`, `src/hooks/useAppReady.ts`, `src/components/brand/BrandMark.tsx` | timed entry, readiness hook, reduced-motion detection and timeout; preserve the principle of bounded readiness but no mandatory typing/minimum intro wait for Rhythm Biome. Use owner's logo. |
| `src/components/HeroSection.tsx` | Framer Motion import and animated hero component; adapt rhythm, not artwork. |
| `src/lib/analytics.ts`, `src/lib/api.ts`, `src/lib/push.ts` | API helper, session-based analytics helper and web push helper present. Review implementation before adapting; no health route identifiers, PHI or third-party replay. Phone push primary. |
| `src/components/ui/`, `src/pages/AdminHub.tsx` | reusable web components and admin page present; only paths inspected; review individual component accessibility and rights. |

### Missing world/landscape source

The desired scroll-driven world experience was not located in the inspected main tree, likely-path search across the two other branches, or targeted commit-message searches. Those searches are not exhaustive history/content searches. It could be a local template, another repo, untracked project or older commit. Ask owner for exact folder/URL/branch/screen recording; inspect actual dependency manifest, scroll controller, scene files and licenses before claiming reuse. Do not block normal platform development. [25](25_IMMERSIVE_WEBSITE_ARCHITECTURE.md) defines a fresh prototype path.

## Little Gorilla account and sync reference

Reviewed commit `5a5ff970e47e63047719b72597d13f0830c92193`. The account design documents Google sign-in with PKCE, an encrypted local namespace per account, an explicit guest-data import, versioned records with durable mutation IDs, and authenticated cursor pulls. Its app Auth and sync code implement those interfaces. Its Supabase notes separately describe immutable, versioned public catalogue objects. Adapt the per-account cache, durable retry and public asset versioning. Keep Rhythm Biome's existing domain API between the clients and its own Supabase data. The reviewed sign-in flow uses Google and does not establish email or WhatsApp OTP delivery. [Account and sync design](https://github.com/ashucodesbio/Littlle-Gorilla/blob/5a5ff970e47e63047719b72597d13f0830c92193/docs/core-systems/account-sync.md)

## Review limits / risk checks

- No execution, deployment verification, benchmark, dependency CVE scan, full authorization audit or license review performed. Feature presence does not imply production correctness.
- Review reference source for hardcoded credentials, sensitive datasets, live endpoints and licenses locally; never print secrets into docs or agent output. Do not run setup scripts from these repositories against live systems.
- Use private reference checkout outside the target repository, read only, and record source commit/path for each adopted pattern. Do not copy generated assets, customer data, secrets, `.venv`, package caches, local databases or full histories.
