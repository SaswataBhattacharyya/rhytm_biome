# Refined implementation plan

Canonical sequence, ownership, dependencies, contract gaps and gates: [30](../../30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md). Visual requirements: [29](../../29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md). Current evidence: [32](../../32_REVIEW_FINDINGS_AND_EVIDENCE.md).

R0 planning refinement is complete for local supplied inputs. R0 implementation prerequisites remain open: verify target checkout/revisions, inspect reference scripts/rights before execution, compatible version pins, schema/contract validation and synthetic fixture agreement. No source reuse is assumed. Proceed to bounded D0 design exploration and foundation work in the agreed ownership boundaries; do not claim F01 implemented.

## B0 contract preflight after Relay 03

Verified the starter YAML parses and inspected the existing profile, bootstrap and consent operations. Keep those routes. Before generating clients, settle these contract details for the first local vertical slice:

| Area | Decision to encode and verify |
|---|---|
| Profile | Define supported locale, timezone and onboarding states. Resolve how a user clears a nullable display name and how a stale base_revision returns a conflict. Derive the owner from the verified session. |
| Bootstrap | Use the typed Profile and FeatureConfig. During B0, return empty test/order lists and neutral log status until the associated slices can populate them. Version the next-action kinds and clarify resource IDs for actions that concern the account itself. |
| Consent | Tie each change to a known purpose and exact notice version. Record the effective time on the server. Apply consent record, audit entry and idempotency receipt atomically; cover repeat and conflicting retries. Local tests use synthetic notice fixtures. |
| Account isolation | Seed two users. Verify anonymous rejection, profile revision handling, consent history limited to the current user and direct domain-table access restrictions. Verify sign-out on both clients and reload by the same synthetic account. |

This preflight is planning and parsing evidence. The API, migrations and generated clients begin with B0 after the M1 design decision.

During Relay 04 review, the starter contract was updated for explicit display-name clearing and account-level bootstrap actions. A profile patch requires a base revision and at least one editable field. State, timezone and locale validation and a versioned set of bootstrap action kinds remain B0 work, alongside consent persistence and authorization tests.

## B0/B1 local implementation after M1

The 18 November M1 decision unblocks the first daily slice. Keep the D0 package boundary during Relay 05. The product workspaces currently contain the Nest/Fastify API and generated API client. Local verification runs PostgreSQL and standalone Supabase Auth in dedicated loopback containers. The current notice and log definition are fixed synthetic fixtures. The pilot supports en and en-IN with validated IANA timezone input. Bootstrap exposes daily_check_in when a completed check-in is absent. Future B0 work includes onboarding/account lifecycle, approved notices, and production auth and runtime checks.

Backend results are in [STATUS](STATUS.md) and [the run guide](../../../apps/api/README.md). [Relay 05](../../../relay/05_CLAUDE_TASK.md) integrates the user journey. M2 requires observable Android offline persistence, API retry, web visibility and sign-out isolation with the actual UIs.
