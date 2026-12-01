# Relay 16 — Admin Hub catalogue copy editor

Build the web staff editor for titles and descriptions of existing Tests and Products. Relay 14 added inventory. The connected local API now supports this edit on both published and unpublished records. Use the same Admin Hub design and auth flow.

## Read first

- [Relay 14 inventory review](14_CODEX_REVIEW.md) and [Relay 15 production review](15_CODEX_REVIEW.md).
- [Admin Hub and publication plan](../Rhythm_Biome_Codex_Planning_Pack_v0.4/36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md).
- [OpenAPI](../Rhythm_Biome_Codex_Planning_Pack_v0.4/18_OPENAPI.yaml), path `/v1/admin/catalogue/{kind}/{id}/copy`. The generated shapes are in `packages/api-client/src/schema.ts`. Follow the existing adapter boundary in the design lab.

## Build

1. Add an **Edit copy** action per Tests and Products inventory row. Use `/admin/catalogue/{kind}/{id}/copy`, the route already accepted by the shared sign-in return policy. Keep Kits as the linked-offer inventory. This pilot still embeds the offer in each test.
2. Load the protected record before showing editable content. Display publication status, **Title**, **Description**, and **Save changes**. State that a currently published record's copy becomes customer-facing after the save and normal storefront refresh. An unpublished record stays private. Trim fields, require a title, enforce the API lengths, and support an empty description. Treat text as plain text.
3. Show loading, signed-out, denied, missing, save-pending, saved, and retry states. Preserve a draft when a save fails. Retry an uncertain save with the exact body and idempotency key. Prevent duplicate submits while it is pending. On `REVISION_CONFLICT`, fetch and show the latest server version while retaining the staff draft. Require an explicit review and retry against the new revision with a new key. Do not overwrite automatically. An `IDEMPOTENCY_CONFLICT` also needs a fresh read before a new save. Clear account-specific editor state on sign-out or identity change.
4. Every state needs **Back to Tests** or **Back to Products**, **Back to Admin Hub**, and **Exit Admin Hub**, including direct entry without history. Preserve the originating list's search and status if present by validating and rebuilding the local link. Keep browser Back working. Guard unsaved edits when leaving or refreshing and let staff discard explicitly. A signed-out deep link must return to the same editor after sign-in through the shared internal return allowlist. Do not accept external return URLs.
5. Keep the editor private and noindexed, with no customer navigation entry to staff screens. The website and mobile app read from the same public catalogue. No native staff screens are needed. Published saves advance the catalogue revision automatically. Open customer views use the existing visibility check to pick up the revision, on focus or foreground and every 30 seconds while active. Verify that these readers pick up a published edit and that an unpublished edit stays private. Prerendered web lists have a five-minute revalidation interval.

## Connected API and preview

Both methods require a valid staff bearer session with publishing permission. `kind` is `tests` or `products`. `id` is the existing inventory row ID. GET returns `{ data: { id, title, description, status, revision } }`. PUT requires `Idempotency-Key` and `{ base_revision, title, description }`, and returns the same shape with the saved revision. Error codes are under `error.code`. Do not send IDs, status, prices, SKU fields or other properties in the body. The backend serializes saves, rejects stale versions, and appends the audit record.

Use the existing connected catalogue base (local API port 3214) and shared session. A clearly labelled synthetic adapter is acceptable for preview and fault testing if you cannot reach it. A fixture setting must never grant access in connected mode. Record separately what you exercised against each source.

## Write scope and handoff

- Write within `design-lab/web/app/admin/`, `design-lab/web/components/admin/`, admin-specific styles, `design-lab/shared/src/admin-catalogue/`, the shared exports and narrowly scoped sign-in return handling needed for this editor. Tests and screenshots may go under `design-lab/evidence/claude-session-r16/`. Write `relay/16_CLAUDE_RESULT.md`.
- Leave migrations, API implementation, generated types, configs, manifests and lockfiles to Codex. Create, archive, publish, hide, price, SKU, stock and independent Kit management are later slices. Keep customer presentation and the magnifying glass intact.
- Test published and unpublished edits, limited permissions, retry after a lost response, simultaneous edits, dirty-state navigation, cold links after sign-in and Back on both inventory kinds. Check keyboard and narrow-screen layouts. Record commands, outcomes and any host-only checks. Mark `SOURCE_READY` when the files have landed and stop for Codex's connected review.
