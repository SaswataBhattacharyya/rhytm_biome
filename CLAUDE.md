# Rhythm Biome — Claude frontend entrypoint

Read the [development and repair guide](Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/implementation/DEVELOPMENT_AND_REPAIR.md) for shared design and QA checks. Use the [repair list](Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/ISSUES.md) to record or review issues.

Codex owns implementation and verification for the website, mobile app and shared backend. Claude is available for small visual design tasks when the owner requests a design handoff. The workspace has the approved D0 frontend specimen in design-lab and the local synthetic daily check-in API. Production services and real data remain outside this relay.

Read `Rhythm_Biome_Codex_Planning_Pack_v0.4/AGENTS.md`, then `29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md`, `30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md`, `31_CLAUDE_START_HERE.md` and `32_REVIEW_FINDINGS_AND_EVIDENCE.md` in that folder. These v0.5 refinements supersede conflicting older creative/agent-ownership text. For screen implementation read 15/19; for API work coordinate with Codex against 18, which remains a starter. Read further domain specs only as needed for the slice.

Read [the relay guide](relay/README.md) and the current design brief before starting any Claude work. The owner starts Claude manually. Use the smallest relevant set of files and return the design decisions and assets to Codex.

Begin with D0: a small original design specimen for responsive web and native Home/Log/Report, both themes, synthetic data, including the expanding-focus microscope motion study. Do not build every screen with dummy services. Follow the phased API handoff before extending functional journeys. Preserve existing release, privacy, clinical and commerce gates.

Brand sources live in `assets/RhythmBiome_Logo_System_v4`, `assets/fonts`, `assets/RhythmBiome_Report_Color_System.md` and `assets/report-color-tokens.json`. Do not recreate the logo or substitute fonts. The report PDFs may contain identifiable records; do not use them as app fixtures or upload/share them. Use sanitized/synthetic content.

`clovia-editable-source/` and `duolingo-editable-source/` are read-only interaction references. No copying proprietary artwork, characters, fonts, source code or unrelated commercial policy into the target. Do not repair these prototypes as part of the Rhythm Biome task. Original assets must have their own provenance.

Codex owns implementation, contracts, dependencies and host checks. Use approved design references and synthetic data for any visual work.

Maintain actual evidence and continuation status in the pack's `docs/implementation/STATUS.md`. Distinguish proposals, implemented behavior and measured checks. Discover current tool availability; never assume this chat's handles or another agent's tools exist in your session.

For each new or changed destination, follow the [navigation acceptance checklist](Rhythm_Biome_Codex_Planning_Pack_v0.4/33_RELAY_AND_USER_REVIEW_GATES.md#navigation-acceptance-for-every-new-or-changed-page). Include both the ordinary entry path and a direct link without prior in-app history.

## Current status

See the [relay guide](relay/README.md) for any active design brief.

For storefront and customer account work, read [35 — Storefront, customer account and section visibility](Rhythm_Biome_Codex_Planning_Pack_v0.4/35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md). BugSpeaks is a reference for page structure and workflows. Rhythm Biome owns the visual design, microscope and all deliverable copy and assets. Read [36 — Product galleries, help and Admin Hub visibility](Rhythm_Biome_Codex_Planning_Pack_v0.4/36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md) for catalogue motion, contact surfaces and the admin checklist.
