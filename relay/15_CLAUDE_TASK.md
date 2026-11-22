# Relay 15 — Lightweight public web and search foundation

Read [the frontend entrypoint](../CLAUDE.md), [website performance and search](../Rhythm_Biome_Codex_Planning_Pack_v0.4/27_WEBSITE_PERFORMANCE.md) and [performance budgets](../Rhythm_Biome_Codex_Planning_Pack_v0.4/21_IMPLEMENTATION_AND_QA.md#performance-budgets-proposed-measured-not-guarantees).

## Build

1. Give Home, Tests and Products clear page titles and descriptions. Give test and product detail pages metadata from their available public data. Use compact copy consistent with what the page shows. Missing, hidden and preview records must not gain indexable metadata. Keep the synthetic build noindex. Document the production prerequisites for an approved public origin, canonicals, sitemap and indexing, with a fixture test if implementing a metadata helper. Keep all private routes out of search.
2. Verify what Home, Tests and Products currently deliver with JavaScript disabled. Ensure the main heading, short explanation, existing public navigation and primary actions render in HTML. Where the existing public API data is available on the server, render useful public catalogue descriptions and links without creating a second fetch path or exposing private records. Call out any remaining route that only works after hydration. Preserve the current booking wording, explicit return links and magnifying glass experience.
3. Measure first and repeat visits in a real or local test browser for Home, Tests and Products. Record viewport, build mode, transfer by asset type and the exact method. Make small improvements using existing infrastructure, such as loading below-fold images on demand or fixing oversized variants. Preserve stable layout and reduced-motion fallback. Confirm shop and admin routes still avoid loading the magnifying glass engine. Document if a release-like baseline cannot run in the authoring session.

## Scope and handoff

- Write public web frontend code under `design-lab/web/` and evidence under `design-lab/evidence/claude-session-r15/`. Write `relay/15_CLAUDE_RESULT.md`. Leave manifests, lockfiles, backend, Android and Admin Hub implementation to their current owners.
- Keep public information brief and accessible by keyboard. Use only approved or clearly marked synthetic copy. The support bot, real indexing, and device download measurements are separate follow-ons. No new SDK, production deployment, or secret access is required.
- Test ordinary navigation and direct-entry returns at 390 and 1440 px, no-JS public headings and links, pilot noindex, light/dark, reduced motion and catalogue regression. Record which checks used real Next versus fixtures. Stop at source handoff and mark `SOURCE_READY` after the owner workspace receives the files.
