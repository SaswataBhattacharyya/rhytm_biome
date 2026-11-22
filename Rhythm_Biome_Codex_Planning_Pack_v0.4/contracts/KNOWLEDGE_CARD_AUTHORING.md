# Knowledge-card JSON authoring

Design-time proposal, not a running API. Codex will merge this into the shared backend contract before integration. Claude uses a replaceable fixture adapter now; no separate Next.js backend.

Start from [knowledge-card.example.json](knowledge-card.example.json). This is the **content** object in a draft response, not an entire published record. Required fields: stable `key`, `locale`, `kind` (`microbe_explainer` or `knowledge_note`), `title`, `summary`, `illustration` with supported art `ref` and meaningful `alt`, `blocks`, `is_placeholder`, `sources`. See [OpenAPI JSON](knowledge-cards.openapi.json) ContentFields for exact limits.

Use paragraph blocks `{ "type": "paragraph", "text": "..." }` or bullet blocks `{ "type": "bullet_list", "items": ["..."] }`; no HTML or arbitrary actions. Keep the example's placeholder flag true until reviewed copy is available. Approved media uses supported illustration references or validated asset IDs. Source entries carry a title and HTTPS URL. A scene instance maps to a stable content key, not a patient/species identifier.

Future public reads: GET `/v1/content/knowledge-cards` with kind/key/locale/cursor/limit and GET `/v1/content/knowledge-cards/{key}`. Future admin operations live under `/v1/admin/content/knowledge-cards`: draft create/edit, submit, publish, retire and new revision. Version checks use If-Match. Public reads return only published non-placeholder revisions; scientific/media review and author/reviewer separation are enforced by the backend beyond schema validation.

Validation performed locally: OpenAPI 3.1 and refs, draft example, rejection of public placeholder, unsupported HTML blocks and overlong title. This does not prove runtime authentication, review workflow, cache correctness or clinical accuracy; those require backend implementation and tests later.
