# Relay 12 connected host review

Reviewed the [source handoff](12_CLAUDE_RESULT.md) with Next production, Chromium, Expo Go on emulator-5554, and the connected synthetic Auth/API.

| Check | Observed result |
| --- | --- |
| Workspace | Web, shared and Android typecheck passed. Lint passed after removing an unused suppression in the native sample viewer. Next production build passed. |
| Connected website at phone and desktop widths | The six-test mode showed the connected Gut listing plus five labelled previews. All six details opened and browser Back returned to Tests. Preview details exposed no cart controls and sent no cart writes during the walkthrough. The normal connected kit offered Add kit to cart. |
| Website account and commerce | Real local sign-in returned to Dashboard. Your tests returned to Dashboard. Kit add, checkout Back to cart, quote, sandbox order placement and history passed. A direct order link resumed after sign-in and the other account could not see the order. |
| Website public and sample pages | Explore tests and Shop products links appeared on Home with no horizontal overflow at the checked desktop width. Experts returned a 404 with a Home link by default. The sample viewer opened and browser Back returned to the test. The inspected Gut PDF is one page of clearly labelled synthetic content. Both download buttons saved the PDF with the expected filename and kept the current page open. |
| Android native Back | All six test details returned to Explore Tests. Cold Your tests → Account → Home, cold Gut sample → matching test → Explore Tests, and disabled preview deep link → Explore also passed. The original emulator animation and font settings were restored. |
| Android 200% text | Account → Your orders → Account and cold Your tests → Account passed at system font scale 2.0. |

TalkBack speech and a standalone Android build remain pending. The five additional families still use preview data, and real kit registration and report release remain separate work. Approved public sample PDFs and business links can be supplied later.

## Publication backend for Relay 13

Implemented the public read and authorized editor read/save in [OpenAPI](../Rhythm_Biome_Codex_Planning_Pack_v0.4/18_OPENAPI.yaml), with generated types and an immutable revision table in the existing private schema. Only explicitly granted publisher accounts can write. The public response includes only the revision, publish time and the two description switches. The initial values show both descriptions. The migration follows the existing local Postgres workflow and uses row-level policies for the restricted runtime role. [Supabase row-level security reference](https://supabase.com/docs/guides/database/postgres/row-level-security)

Applied the migration to disposable PostgreSQL. The focused integration check passed for anonymous and customer rejection, strict key validation, public read, retry of a committed save, stale revision, racing writes and restoring the starting settings. The existing database suite and generated client drift check also passed. The temporary publisher grant was removed. The loopback service returned HTTP 401 for an anonymous admin request.

[Relay 13](13_CLAUDE_TASK.md) adds the first staff screen and wires both clients to refresh from the same public revision. Foreground refresh uses a bounded check for this pilot. The full admin suite and realtime signals remain planned.
