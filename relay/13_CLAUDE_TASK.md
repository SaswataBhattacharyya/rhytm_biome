# Relay 13 — Admin Hub visibility and published updates

Read [Relay 12 host review](12_CODEX_REVIEW.md), plans [19](../Rhythm_Biome_Codex_Planning_Pack_v0.4/19_WEB_ADMIN_AND_PORTALS.md) and [36](../Rhythm_Biome_Codex_Planning_Pack_v0.4/36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md), and the [publishing contract](../Rhythm_Biome_Codex_Planning_Pack_v0.4/18_OPENAPI.yaml). Sol Rasa is the reference for the staff hub, status and editor flow. Use Rhythm Biome’s design system and the existing account session.

## Staff website

- Add an authenticated Admin Hub entry and a searchable **Visibility** screen with a **Hide section** checkbox per supported row. Start with **Test detail · description** and **Product detail · description**. Show the published revision, pending edits, a way to reset the form, and what each setting changes on web and Android. Show **Back to Admin Hub** and an exit from the hub, including on direct links, permission errors and signed-out states.
- Use **Save changes** to publish both settings in one save. Keep these local edits private until the server confirms. On failure keep the edits. For a lost response, retry the exact body and key. For a revision conflict, show the latest values without discarding the editor’s edits; a deliberate reapplication uses the new base and a new key. Changing a checkbox back and saving produces a new audited revision. Use explicit loading, publishing, success, permission and retry states.
- Use the web’s existing authenticated in-memory session. An ordinary customer must never receive publishing controls from the protected screen. Use the protected GET response to establish access. Validate sign-in returns and never grant publishing rights through query parameters, local settings or client claims. Keep this staff capability out of customer navigation.

## Customer web and Android

- Read the published revision through the shared public API below and apply both switches to the catalogue’s existing detail rendering. Hide headings and their layout space. The switches govern only optional description bodies. Keep title, price, specimen, eligibility, variants, navigation and add-to-cart functional.
- Reuse the existing catalogue providers and visibility registry. Start the shared refresh logic with page/load, app launch and foreground, browser focus/return online and a bounded recheck while the client is visible (30 seconds for the pilot). Use one in-flight read per client lifecycle. Keep the last valid revision when offline or on malformed, aborted or failed requests. Ignore older results, and stop polling in the background. Existing AsyncStorage can hold the public revision for Android only; scope it to the configured API. Keep fixture review overrides inside deliberate fixture/reviewer modes. Default connected clients to the published values. Record the observed propagation time. A push signal will be a later slice.

## Implemented contract

| Call | Purpose |
| --- | --- |
| `GET /v1/app/layouts/catalogue-visibility` | Public published revision and two booleans. |
| `GET /v1/admin/content/layouts/catalogue-visibility` | Current revision with bearer sign-in and publisher permission. Expect 401 or 403 without access. |
| `PUT /v1/admin/content/layouts/catalogue-visibility` | Same permissions. Send `Idempotency-Key` and `{ "base_revision": 1, "hidden": { "test.description": true, "product.description": false } }` using the current base. The successful response is `{ data: { revision, published_at, hidden } }`. A stale base yields `REVISION_CONFLICT`; reuse with a different body yields `IDEMPOTENCY_CONFLICT`. |

Reuse the typed contract with the existing workspace conventions. If the connected API is unavailable in Claude’s session, use an explicitly labelled synthetic adapter for evidence and record connected checks as delegated. Do not persist or expose admin tokens, add provider credentials, install dependencies, write database grants, or create parallel API endpoints. Codex provisions the local publisher and runs integrated checks. Catalogue record editors (Tests, Kits, Products) and the remaining operational modules are later slices of the full hub.

## Scope, checks and handoff

Write only the required frontend/shared source under `design-lab/`, evidence in `design-lab/evidence/claude-session-r13/`, and `relay/13_CLAUDE_RESULT.md`. Preserve the existing magnifying-glass sequence, customer navigation, checkout and account behavior.

Check independent hide and restore across both platforms, disconnected refresh recovery, failed and interrupted saves, stale revisions, permission states, and return paths from every admin route. Test with keyboard, at phone and desktop widths, and at increased text size. Record what ran and actual results. Stop at source handoff for Admin Hub visibility review with **SOURCE_READY**, **PARTIAL_SOURCE** or **BLOCKED**.
