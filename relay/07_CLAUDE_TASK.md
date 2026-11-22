# Relay 07 — Catalogue UI for the sandbox pilot

**Dispatch after the owner approves M2.** This is the first part of B2/F04. Claude owns the web and Android catalogue UI. Codex owns published catalogue reads, seed data, the generated client and connected host verification. Finish this relay at source handoff for a catalogue walkthrough on the way to M3.

Read [35 — Storefront, customer account and section visibility](../Rhythm_Biome_Codex_Planning_Pack_v0.4/35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md). Use the BugSpeaks page roles, catalogue groupings and journey as reference. Use Rhythm Biome’s original components and assets. This relay covers the first catalogue lists and details in that plan. Follow the catalogue requirements in [36](../Rhythm_Biome_Codex_Planning_Pack_v0.4/36_STOREFRONT_INTERACTIONS_AND_ADMIN_VISIBILITY.md). The protected visibility editor and [AI support, FAQ, WhatsApp and tickets](../Rhythm_Biome_Codex_Planning_Pack_v0.4/37_SUPPORT_CHAT_AND_TICKETS.md) belong to later relays.

## Customer experience

- **Web.** Replace the `/tests` and `/products` placeholders with compact lists and directly reachable detail pages. Route test detail by ID and product detail by slug. Preserve the homepage’s Book a kit link and the quiet ambient microbes on customer pages. Use the existing brand, responsive layout and light/dark settings.
- **Android.** Add Tests and Products inside Explore. Preserve Home’s catalogue and knowledge shortcuts and the full knowledge library. Show one selected section at a time, using compact list rows with short supporting copy. Give detail its own view with Android Back returning to the previous section. Keep the tab count and test at large system text.
- **Details.** Show a test’s specimen type and eligibility summary. Offer product size selection and show the price for the selected available variant. Give the unavailable variant a readable state. Use the existing brand fallback when media is absent. Show “Preview · sample items and prices” in the browse and detail flows. On detail, briefly explain when booking and checkout will be available in the pilot. Use the test-detail section order in 36 for information present in the fixture. Give every product its own stable detail route and manual media gallery.
- **Section visibility.** Use stable keys and one shared checked-in configuration for optional catalogue sections. Demonstrate separate switches for test and product detail descriptions across web and Android. Filter before rendering so a hidden section leaves no heading or spacing. Keep the preview label, essential facts and navigation usable. List the keys and hide/show checks in the result.
- **Gallery.** A multi-image web card starts its preview on intentional pointer hover and stops on exit, offscreen, distraction or paused motion. Use a restrained crossfade and stable card geometry. Give touch and keyboard users manual navigation in product detail. Use only original labelled synthetic gallery images in an explicit preview fixture case. Keep the supplied empty-media case to prove fallback.

## Shared contract

Read `18_OPENAPI.yaml` in the planning pack. Use its existing public GET routes and fields. List responses are `{ data: [...], meta: { next_cursor: null } }` for this slice. Detail responses are `{ data: item }`. Missing or unpublished detail returns 404. Lists contain published items only. Browse without signing in. Prices are integer paise in INR.

| Route | Item |
| --- | --- |
| `/v1/catalog/tests` and `/v1/catalog/tests/{id}` | `TestType`, identified by `id` |
| `/v1/catalog/products` and `/v1/catalog/products/{slug}` | `Product`, with `Sku.available` for variant availability |

The [shared synthetic fixture](../design-lab/shared/src/catalog-fixture.json) supplies one test, one product, an available and unavailable variant and missing media. Use one typed shared data-source interface for async list/detail reads and a fixture implementation. Keep the UI independent of the source so Codex can connect the endpoints. Use the fixture explicitly in preview. A connected request failure must render an error with retry. Record schema gaps in the result. Packages, publishing UI, cart, checkout, payments and clinical copy belong to later slices.

## Acceptance and handoff

1. Browse Tests and Products from the website and Android. Reach both details, return to the same list and open valid and unknown web detail URLs directly.
2. Exercise loading, empty list, unavailable detail and failed read with a retry. Verify the media fallback and both variant states. Render ₹2,499 and ₹199 for the supplied test and available SKU. Keep fixture controls out of ordinary navigation.
3. Check web at 390 and 1440 px in both themes, including keyboard selection and focus. Check Android at standard and 200% text with TalkBack labels and Android Back when tools are available. Confirm the existing Home shortcuts and knowledge cards remain reachable and the microscope still works.
4. Disable the test description and then the product description independently. Verify the other detail and its navigation still work, and the hidden section leaves no gap.
5. Verify hover start/stop and rapid card changes, manual detail gallery controls, reduced motion and single-image/empty media. Verify the product link remains usable while the gallery is moving.

Write only relevant catalogue source and shared adapter code under `design-lab/`, scoped evidence under `design-lab/evidence/claude-session-r7/`, and `relay/07_CLAUDE_RESULT.md`. Codex retains ownership of the supplied fixture, manifests, lockfiles, backend, planning docs and existing evidence. Return **SOURCE_READY**, **PARTIAL_SOURCE** or **BLOCKED**, with changed files, actual checks and contract gaps. Mark checks you cannot execute **NOT RUN — delegated to Codex**.
