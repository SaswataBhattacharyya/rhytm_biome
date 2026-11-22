# Rhythm Biome — Claude frontend entrypoint

The owner wants Claude to design and implement the website and Android app. Codex owns the shared backend. The workspace has the approved D0 frontend specimen in design-lab and the local synthetic daily check-in API. Production services and real data remain outside this relay.

Read `Rhythm_Biome_Codex_Planning_Pack_v0.4/AGENTS.md`, then `29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md`, `30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md`, `31_CLAUDE_START_HERE.md` and `32_REVIEW_FINDINGS_AND_EVIDENCE.md` in that folder. These v0.5 refinements supersede conflicting older creative/agent-ownership text. For screen implementation read 15/19; for API work coordinate with Codex against 18, which remains a starter. Read further domain specs only as needed for the slice.

Read `33_RELAY_AND_USER_REVIEW_GATES.md` in the planning folder and the current `relay/` request before any new work. The latest owner request authorizes a Claude/Codex relay with explicit owner review gates. A file-capable cloud Claude session may author source; local execution is delegated to Codex under Relay 01 revision 2. The active relay task defines bounded frontend source writes under `design-lab/` and its result file; manifests/lockfile now belong to Codex. Owner starts/resumes Claude manually because Codex has no verified direct Claude interface.

Begin with D0: a small original design specimen for responsive web and native Home/Log/Report, both themes, synthetic data, including the expanding-focus microscope motion study. Do not build every screen with dummy services. Follow the phased API handoff before extending functional journeys. Preserve existing release, privacy, clinical and commerce gates.

Brand sources live in `assets/RhythmBiome_Logo_System_v4`, `assets/fonts`, `assets/RhythmBiome_Report_Color_System.md` and `assets/report-color-tokens.json`. Do not recreate the logo or substitute fonts. The report PDFs may contain identifiable records; do not use them as app fixtures or upload/share them. Use sanitized/synthetic content.

`clovia-editable-source/` and `duolingo-editable-source/` are read-only interaction references. No copying proprietary artwork, characters, fonts, source code or unrelated commercial policy into the target. Do not repair these prototypes as part of the Rhythm Biome task. Original assets must have their own provenance.

Codex owns backend, migrations, OpenAPI, fixture contracts and generated API client. Return contract gaps instead of inventing endpoints. Agree shared-file ownership for lockfile/tokens before concurrent editing. The owner now authorizes scoped project collaboration through their Claude account. This does not authorize private report/credential transmission, live provider actions, deployment or remote pushes. Scoped design/source work can proceed without repetitive permission questions. Read relay/README.md for the active task and manifest ownership.

Maintain actual evidence and continuation status in the pack's `docs/implementation/STATUS.md`. Distinguish proposals, implemented behavior and measured checks. Discover current tool availability; never assume this chat's handles or another agent's tools exist in your session.

For each new or changed destination, follow the [navigation acceptance checklist](Rhythm_Biome_Codex_Planning_Pack_v0.4/33_RELAY_AND_USER_REVIEW_GATES.md#navigation-acceptance-for-every-new-or-changed-page). Include both the ordinary entry path and a direct link without prior in-app history.

## Current next task

[Relay 14](relay/14_CODEX_REVIEW.md) covers the staff catalogue inventory. Follow [Relay 15](relay/15_CLAUDE_TASK.md) for lightweight public pages and search. The [relay guide](relay/README.md) has the dispatch prompt.

For storefront and customer account work, read [35 — Storefront, customer account and section visibility](Rhythm_Biome_Codex_Planning_Pack_v0.4/35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md). BugSpeaks is a reference for page structure and workflows. Rhythm Biome owns the visual design, microscope and all deliverable copy and assets. Read [36 — Product galleries, help and Admin Hub visibility](Rhythm_Biome_Codex_Planning_Pack_v0.4/36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md) for catalogue motion, contact surfaces and the admin checklist.
