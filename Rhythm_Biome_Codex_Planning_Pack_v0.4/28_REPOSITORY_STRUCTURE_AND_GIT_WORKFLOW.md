# 28 — GitHub references, clean repository and Codex refinement workflow

> **v0.5 refinement — 18 November 2026:** Read [29](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) for current UI/brand/motion requirements and [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md) for phased delivery and Claude/Codex ownership. Current local asset/reference availability and test limits are in [32](32_REVIEW_FINDINGS_AND_EVIDENCE.md); historical repository research is not a current verification. These additions supersede conflicting earlier visual, missing-input and sequence language; release safeguards remain.

[Index](00_README.md) · [AGENTS](AGENTS.md) · [Audit](23_EXISTING_REPOSITORY_AUDIT.md)

Target: `https://github.com/SaswataBhattacharyya/rhytm_biome`. References (read-only): `https://github.com/SaswataBhattacharyya/sol_rasa` and `https://github.com/SaswataBhattacharyya/Portfolio_ricky`. These links identify source repositories; Codex needs its own authorised repository access/environment. Do not assume ChatGPT's GitHub connection carries to Codex. Never commit credentials or copy private Sol Rasa sources into a public project. Confirm target visibility and owner permission first. Do not change visibility, push, deploy or modify reference repositories without explicit approval.

```
rhytm_biome/
  AGENTS.md                   # repo root, adjusted relative docs paths
  docs/                       # all numbered planning docs and API YAML
    adr/                      # decision history
    implementation/           # backlog, reuse ledger, evidence, blockers
  apps/mobile/                 # Expo
  apps/web/                    # Next: public, account, admin route groups
  apps/api/                    # Nest/Fastify domains and adapter interfaces
  apps/worker/                 # background jobs
  packages/api-client/
  packages/contracts/
  packages/design-tokens/
  packages/validation/
  supabase/migrations/
  supabase/seed.sql             # strictly synthetic
  tests/fixtures/               # synthetic only
  brand/                       # approved existing assets (rights checked)
  .github/workflows/
  .env.example                 # placeholders only
```

Reference checkouts must be external siblings or ignored local workspace, never git submodule/runtime dependency by default. Before running anything inspect scripts, lockfiles, rights and secrets locally. Pin reference commit SHA in reuse ledger. Do not copy `.git`, `.venv`, `node_modules`, build output, customer exports, databases, `.env`, keys, original unrelated assets or production configs. A `.gitignore` alone does not prevent previously tracked files from remaining tracked; CI checks tracked paths and secret scan. Keep approved compact assets; large originals in approved object storage with manifest, not enormous git history. Prefer one package manager and lockfile. Use reproducible installs, no blanket forced dependency upgrades.

## Phase R0 — refine plan before building

1. Read AGENTS and docs including 23–28. Inspect repo state and available brand/sample fixtures; confirm source repo access, resolve exact reference revisions, inventory reference candidates. If source missing, note and plan clean equivalent. No waiting on world source.
2. Reconcile v0.3 logical schema with 24 operational/media requirements and existing OpenAPI starter. Check conflicts and duplication; fill missing contracts before codegen, do not add redundant APIs/tables or silently downgrade protections. Record ADR for architecture and provider choices, identify owner approvals and research moving vendor/SDK requirements at implementation.
3. Produce docs/implementation/PLAN_REFINED.md with dependencies, acceptance IDs, test approach, risk register, known assumptions and recommended changes to numbered specs. Provide exact source-file mapping and reuse ledger; flag any unresolved rights/access or secrets. Show changed decisions and why. Owner review of high-risk choices before building affected module; foundation can proceed with synthetic safe defaults.
4. Then execute vertical F01–F15 in 21, additive REF tests in 24, isolated WEB spikes in 25–27 (optional, don't block core). Update STATUS.md after each slice with actual commands/results, changed files, unresolved issues and next step; do not claim tests not executed.

## Git and environments

- Protect `main` when owner approves; create scoped `feat/<slice>-<name>` branches and small reviewable commits; PR includes migration impact, API changes, tests/screenshots using synthetic data, perf diff, feature flags and rollback note. Do not force push or rewrite reference history. Owner reviews security, payments, clinical, publishing changes and production deploys.
- Local dev: Supabase local, fake integrations, sandbox keys only in approved local secret store; CI deterministic and no live traffic. Staging: separate project and provider sandbox, distinct application ID, approved synthetic data. Production: separate accounts/keys, approvals, encrypted secrets, migration backup/rollback, no fake mode, no live charge until approved. Never reset production DB.
- CI: lint/typecheck/unit, API spec/codegen consistency, migrations against disposable DB, auth/RLS/cross-user tests, provider contract and fault injection, web e2e, Android build/test, secret/dependency/license scan, bundle size/regression gates and no tracked artifacts. EAS release only after 21 gates. No credentials or health data in CI logs or screenshots.

## Remaining owner inputs

Brand assets and both Clovia/Duolingo references are now supplied locally and mapped in 29/32. Still needed: product/test/questionnaire/report fixtures cleared of patient information, approved commerce/refund and clinical policies, warehouse/lab details, provider accounts and settlement approvals. Exact landscape source is optional research; 29 supplies the new original art direction. Use synthetic defaults only until available. Do not reinterpret medical/financial/legal policy from old fashion website. No real code changes or production migration supplied by this pack.
