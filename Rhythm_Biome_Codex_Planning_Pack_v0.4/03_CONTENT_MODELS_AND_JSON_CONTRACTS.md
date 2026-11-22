# 03 — Backend-driven content, media and JSON contracts

[Planning index](00_README.md) · [API plan](02_BACKEND_ARCHITECTURE_AND_APIS.md)

## 1. Content strategy

Admin edits content in structured forms, uploads media, previews on mobile, submits for review and publishes immutable versions. Apps fetch only published versions appropriate to their supported schema, locale and permissions. A content update must not require a mobile app release unless it introduces a new component type, capability or incompatible schema.

```mermaid
flowchart LR
    D[Admin draft] --> V[Schema and media validation]
    V --> P[Preview]
    P --> R[Authorized review]
    R --> B[Publish immutable version]
    B --> API[Read API + cache invalidation]
    API --> C[Mobile components]
    B --> H[Historical snapshots retained]
```

Use `id`, `version`, `schema_version`, locale, publication status, timestamps and stable references. Draft edits are not visible to consumers. Archive rather than delete referenced records. Catalog price/availability may change independently of descriptions: quote authoritative commercial values at checkout. Clinical content requires qualified review.

## 2. Product cards and image templates

| Component | Data source / behavior |
|---|---|
| Product listing card | Primary image, title, short description, lowest available variant price, currency, availability, badges |
| Product detail | Image gallery, format, size/SKU selector, ingredients, usage, safety, reviews if enabled, price, add to cart |
| Test card | Image, specimen type, test scope, turnaround estimate, price, eligibility summary |
| Package card | Image, included tests/products, component breakdown, base price and validated savings |
| Product bundle | Backend-defined members, package price and allocation rules |

Proposed media template sizes (design defaults, not fixed requirements):

| Asset role | Aspect ratio | Suggested upload | Rules |
|---|---|---|---|
| Product primary | 1:1 | 1200 × 1200 px | Centered pack shot, neutral background, generous safe margin |
| Gallery/lifestyle | 4:5 | 1200 × 1500 px | Keep focal subject inside central 80% |
| Test/package cover | 4:3 | 1200 × 900 px | Consistent section imagery, no baked-in prices |
| Home promotional banner | 2:1 | 1440 × 720 px | CTA and editable text rendered by app |
| Report section art | approx. 1:2.83 | 900 × 2546 px | Longitudinal half of A4; decorative art separate from scientific graphs |
| Advertising creative | 2:1 or 1:1 | Per slot contract | Sponsored label outside creative; see [07](07_ADVERTISING_AND_ADVERTISER_PORTAL.md) |

Media records carry `asset_id`, role, MIME type, pixel size, alt text, focal point, visibility, approved derivative URLs and rights metadata. Validate dimensions and type, strip EXIF, scan uploads, auto-generate compressed variants, show preview/crop and fallback. Catalog images may use public CDN; reports and user uploads use private storage with expiring access. Never put credentials in media URLs. These are reusable layout specifications, not finished image assets.

Example media record:

```json
{
  "asset_id": "asset_pre_01",
  "role": "product_primary",
  "mime_type": "image/webp",
  "width": 1200,
  "height": 1200,
  "alt_text": "Illustrative prebiotic capsule packaging",
  "focal_point": {"x": 0.5, "y": 0.5},
  "visibility": "public_catalog",
  "variants": [{"width": 600, "url": "https://cdn.example.invalid/pre01-600.webp"}]
}
```

## 3. Product and SKU contract

Illustrative product detail response (all values fictional, no clinical claims):

```json
{
  "id": "prod_pre_01",
  "version": 3,
  "schema_version": 1,
  "slug": "daily-prebiotic",
  "locale": "en-IN",
  "status": "published",
  "title": "Daily Prebiotic",
  "category": "prebiotic",
  "short_description": "Example prebiotic supplement",
  "description": "Approved product description goes here.",
  "formats": ["capsule", "sachet"],
  "media": [{"asset_id": "asset_pre_01", "role": "product_primary"}],
  "ingredients": [],
  "usage_instructions": null,
  "safety_information": null,
  "content_review_status": "approved",
  "variants": [
    {
      "sku_id": "sku_pre_cap30",
      "format": "capsule",
      "pack_size": {"quantity": 30, "unit": "capsule"},
      "price": {"currency": "INR", "list_minor": 99900, "selling_minor": 89900, "tax_inclusive": true},
      "availability": "in_stock",
      "fulfilment_class": "ambient"
    },
    {
      "sku_id": "sku_pre_sac15",
      "format": "sachet",
      "pack_size": {"quantity": 15, "unit": "sachet"},
      "price": {"currency": "INR", "list_minor": 79900, "selling_minor": 79900, "tax_inclusive": true},
      "availability": "in_stock",
      "fulfilment_class": "ambient"
    }
  ],
  "tags": ["daily-wellness"]
}
```

Admin additionally manages SKU code, tax classification, cost (internal only), inventory by warehouse/lot, expiry where applicable, weight/dimensions, safety/claims review, product status, selling schedule, media order and search tags. Do not publish incomplete required label/safety fields; null fields in this example are placeholders, not publication-ready content. Separate prices in a versioned price list and stock in inventory; API may compose them for display. Product category is extensible; variant identity is immutable after purchase.

## 4. Tests and packages

```json
{
  "id": "test_gut",
  "version": 2,
  "schema_version": 1,
  "title": "Gut Microbiome Test",
  "body_site": "gut",
  "sample_type": "stool",
  "sku_id": "sku_test_gut",
  "media": [{"asset_id": "asset_test_gut", "role": "test_cover"}],
  "price": {"currency": "INR", "list_minor": 500000, "selling_minor": 500000, "tax_inclusive": true},
  "questionnaire_ref": {"id": "form_gut", "version": 4},
  "report_template_ref": {"id": "report_gut", "version": 2},
  "collection_instruction_ref": {"id": "instructions_gut", "version": 1},
  "eligibility_rule_ref": "eligibility_gut_v1",
  "lab_route_ref": "lab_route_gut",
  "turnaround_estimate": null,
  "status": "published"
}
```

Skin and vaginal definitions use the same shape, with their own specimen protocol, questionnaires, eligibility, instructions, test pricing and report templates. Protocol and turnaround must be approved before publication; no inferred or generic collection instructions.

Package example:

```json
{
  "id": "pkg_gut_skin",
  "version": 1,
  "schema_version": 1,
  "title": "Gut + Skin Package",
  "sku_id": "sku_pkg_gut_skin",
  "components": [
    {"component_id": "cmp_gut", "type": "test", "definition_id": "test_gut", "definition_version": 2, "quantity": 1, "base_minor": 500000},
    {"component_id": "cmp_skin", "type": "test", "definition_id": "test_skin", "definition_version": 1, "quantity": 1, "base_minor": 400000}
  ],
  "package_price": {"currency": "INR", "selling_minor": 800000, "tax_inclusive": true},
  "allocation_method": "proportional_component_base",
  "allow_component_promotions": true,
  "status": "published"
}
```

Prevent recursive package nesting initially. Keep component type/version/quantity and refundable allocations in the order snapshot. For a configurable package, the backend validates allowed components, minimum/maximum count, compatible combination and resulting price before quote. A combo test is a commercial bundle, not a merged clinical report by default.

## 5. Dynamic questionnaire contract

Supported question types initially: single/multi-select, yes/no/unknown, text, integer/decimal, date, scale, consent and informational block. Use stable question/option IDs. Conditions are a limited validated expression tree, not executable scripts. Server and client evaluate the same versioned rules, with server authoritative submission validation. Reject dependency cycles, missing targets and unreachable required questions. Hidden answers are excluded from submission unless specifically justified and disclosed.

```json
{
  "id": "form_gut",
  "version": 4,
  "schema_version": 1,
  "locale": "en-IN",
  "title": "Gut test metadata",
  "sections": [
    {
      "id": "symptoms",
      "title": "Symptoms",
      "questions": [
        {"id": "q_bloating", "type": "single_select", "label": "Do you experience bloating?", "required": false, "options": [{"id": "yes", "label": "Yes"}, {"id": "no", "label": "No"}, {"id": "skip", "label": "Prefer not to answer"}]},
        {"id": "q_frequency", "type": "integer", "label": "How many days per week?", "required": false, "constraints": {"min": 0, "max": 7}, "visible_when": {"op": "eq", "question_id": "q_bloating", "value": "yes"}}
      ]
    }
  ],
  "consent_ref": "metadata_consent_v1"
}
```

Assigned draft/response example:

```json
{
  "id": "qa_demo_001",
  "test_instance_id": "ti_demo_gut",
  "form_ref": {"id": "form_gut", "version": 4},
  "revision": 2,
  "status": "draft",
  "answers": [
    {"question_id": "q_bloating", "value": "yes", "source": "voice_confirmed"},
    {"question_id": "q_frequency", "value": 3, "source": "manual"}
  ]
}
```

Admin form builder: reorder sections/questions; options, translations, conditions, constraints, required rule, sensitive flag, help copy, preview, review and publish. Clinical team owns the definitive question bank. Gut examples: diet, stool, antibiotics, symptoms. Skin: skincare, concerns, exposure, medication. Vaginal: relevant symptoms, cycle/hormonal information, medication, hygiene, only where necessary. Sensitive questions may be skipped unless necessary for safe/valid testing, in which case explain why. Submitted answers are locked or amended through an audited revision, never silently overwritten. Existing assignments remain pinned to the original version unless an explicit migration/re-consent process is approved.

## 6. Reports: separate template and result

Template defines pages and supported components; report instance holds protected user-specific data. The lab maps approved results to metric IDs and units. App renders known chart types; unknown required types must trigger a compatible fallback or update prompt, not fabricated values.

```json
{
  "id": "report_gut",
  "version": 2,
  "schema_version": 1,
  "pages": [
    {"id": "overview", "title": "Overview", "components": [{"id": "summary", "type": "rich_text", "binding": "summary_text"}]},
    {"id": "composition", "title": "Microbial Composition", "components": [{"id": "composition_chart", "type": "stacked_bar", "binding": "composition", "unit": "percent"}]},
    {"id": "recommendations", "title": "Recommendations", "components": [{"id": "rec_list", "type": "recommendation_list", "binding": "recommendations"}]}
  ]
}
```

```json
{
  "id": "rep_demo_001",
  "test_instance_id": "ti_demo_gut",
  "report_version": 1,
  "template_ref": {"id": "report_gut", "version": 2},
  "status": "published",
  "method_version": "example_method_v1",
  "published_at": "2026-11-17T10:00:00Z",
  "data": {
    "summary_text": "Illustrative result only; not a clinical report.",
    "composition": {"unit": "percent", "values": [{"label": "Group A", "value": 60}, {"label": "Group B", "value": 40}]},
    "recommendations": []
  },
  "limitations": ["Synthetic example data."],
  "pdf_asset_id": "private_pdf_demo"
}
```

Component library: text, metric/score card with approved methodology, range chart, stacked bar, table, trend line, diversity panel, educational media, recommendation list, limitations, locked PDF access. Validate chart values and units; preserve missing/null and reference population, method, sample date and provenance. Commercial links must be labelled. Publish only signed-off result version after QC; corrections create a superseding version and user notification. Never generate clinical scores from unspecified data.

## 7. Daily log and dashboard layouts

Use a versioned log template keyed by wellness interest and active routine; stable metric IDs preserve longitudinal consistency. Metric definitions specify type, allowed range/options, units, optional vs required, label and trend eligibility.

```json
{
  "id": "log_demo_20261117",
  "local_date": "2026-11-17",
  "timezone": "Asia/Kolkata",
  "template_ref": {"id": "log_general", "version": 1},
  "revision": 1,
  "recorded_at": "2026-11-17T15:00:00Z",
  "retrospective": false,
  "observations": [{"metric_id": "wellbeing_5", "value": 4}, {"metric_id": "bloating_severity_4", "value": 1}],
  "supplement_entries": [{"routine_item_id": "rout_demo_1", "scheduled_dose_id": "dose_am", "status": "taken"}],
  "notes": null
}
```

Example layout response for Home:

```json
{
  "screen": "home",
  "schema_version": 1,
  "version": 2,
  "components": [
    {"id": "daily_task", "type": "daily_log_summary"},
    {"id": "pending_tests", "type": "active_test_summary"},
    {"id": "orders", "type": "active_order_summary"},
    {"id": "report_ready", "type": "latest_report_summary"},
    {"id": "home_ad", "type": "ad_slot", "slot_id": "home_feed_01", "enabled": false}
  ]
}
```

Apps resolve only allowlisted destinations and component types. Missing data, disabled modules and unsupported optional components are gracefully hidden. Never expose secrets, internal notes, clinical drafts or raw third-party scripts in the configuration payload.

## 8. v0.2 schema extensions and feature manifest
Definitions remain JSON; user answers are persisted as typed rows plus immutable versioned submission snapshots in Supabase (see [10](10_SUPABASE_DATA_AND_SYNC.md)). Stable semantic metric/question codes are distinct from labels. Explicit mappings and consent govern which answers update the profile. All user media stays outside public catalog assets.

```json
{
  "config_revision": 12,
  "features": {
    "progress": {"enabled": true},
    "address_map": {"enabled": true},
    "delivery_map": {"enabled": true},
    "calendar_export": {"enabled": true},
    "calendar_oauth_sync": {"enabled": false},
    "advertising": {"enabled": false},
    "professional_support": {"enabled": false},
    "health_image_upload": {"enabled": false}
  },
  "layout_schema_version": 1
}
```

The server resolves actual eligibility, platform, version and audience; the client treats unknown flags and components as disabled and collapses hidden slots. Stale cached flags cannot authorize writes; on refresh failure use safe defaults for sensitive features. No secrets in manifest. Report/chart specs include unit, method version, direction (if scientifically justified), source and missing values. Add typed progress card components and reserved image/consultation slots only when the relevant flag and permission are satisfied. Address contract adds nullable `latitude`, `longitude`, `coordinate_source`, `accuracy_m`, and `confirmed_at`; order snapshots remain immutable.


## v0.3 implementation note
v0.3: existing brand assets authoritative. Wireframe mapping in [15](15_SCREEN_WIREFRAMES_AND_INTERACTIONS.md). The JSON examples here are conceptual content models; map into the exact API fields in [18](18_OPENAPI.yaml) and add strict per-component schemas before first use. Do not accept arbitrary component code.


## v0.4 repository-informed addition

See [24](24_CODE_REUSE_AND_REFACTORING.md): adapt media IDs, focal-point, fit and derivatives to existing schemas; validate bulk imports as drafts and publish DB versions, not filesystem folders or frontend rebuilds.
