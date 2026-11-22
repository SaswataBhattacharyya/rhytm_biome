# 27 — Website performance, 3D quality tiers and route isolation

> **v0.5 refinement — 18 November 2026:** Read [29](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) for current UI/brand/motion requirements and [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md) for phased delivery and Claude/Codex ownership. Current local asset/reference availability and test limits are in [32](32_REVIEW_FINDINGS_AND_EVIDENCE.md); historical repository research is not a current verification. These additions supersede conflicting earlier visual, missing-input and sequence language; release safeguards remain.

[Index](00_README.md) · [Core budgets](21_IMPLEMENTATION_AND_QA.md) · [Immersive](25_IMMERSIVE_WEBSITE_ARCHITECTURE.md)

Proposed budgets, not measured results. Build simple public and functional pages first; collect baseline before adding 3D. Preserve the existing mobile budgets in 21. Measure actual route bundles, network waterfall, web-vitals, CPU/GPU load and memory on representative Android browser and desktop. Avoid claims about fastest provider or implementation without evidence.

| Area | Initial acceptance target |
|---|---|
| Core Web Vitals (public and functional, field p75 where data exists) | LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 |
| Initial public shell JS | aim ≤180 KB compressed first load, report framework baseline + changes |
| Normal shop/account/admin entry | no Three.js/GSAP scene chunks, decoders, models or immersive requests; enforce in bundle/network tests |
| Above-fold poster | aim ≤150 KB on mobile, responsive sizes and reserved aspect ratio |
| Optional first 3D scene | aim ≤1.5 MB combined compressed geometry/textures/scene-specific code transfer on mobile quality preset; measure actual bytes, revise with owner if quality requires |
| Scene render | 60fps desktop target, ≥30fps stable low-tier optional; downgrade/disable if unsuitable; track frame times not just average |

## Quality and fallback

| Tier | Runtime |
|---|---|
| Static | SSR/poster, accessible chapter text, ordinary scrolling, no scene module download for explicit reduced motion/disabled flag |
| Low | small asset set, limited instances, DPR cap ~1, simple lights, no postprocessing |
| Standard | moderate mesh/texture resolution, capped DPR ~1.5, restrained effects |
| High | optional richer desktop experience only within measured memory/frame budgets |

Choose static for unsupported WebGL or opt-out; optionally default static for bandwidth-saving/weak device and offer explicit play. Use capability checks and frame sampling, not device fingerprinting. Cap DPR and draw calls, instance repeated microbes, minimise transparency overdraw, use shared materials and low-complexity shaders. Use compressed assets with assessed decoder costs, prioritise visible assets, no eager preload of scene in shop or admin. Pause when hidden/offscreen; release resources on teardown. Context loss shows poster and accessible actions.

## Web caching and deployment

- CDN for public hashed media/immutable assets; use content versions with controlled cache revalidation. Never cache authenticated HTML, reports, questionnaire data, user-specific API responses or signed private asset URLs in shared caches or service worker. Public marketing metadata, catalogue and prices follow existing version/quote rules.
- Split public and authenticated layouts, import only necessary modules, server-render text/content and reduce client JS/hydration. Avoid global query polling, expensive client product filtering of whole catalogue, unbounded grids, unnecessary full-font downloads or duplicate motion libraries. Use owner-approved font subsets/licensed assets, reserve dimensions, lazy images below fold.
- Production deploy built Next artifacts and API/worker behind TLS; no Vite or development backend publicly served. Health checks, graceful restart, rollback, logs without PHI. Separate staging for scene and integration spikes.

## Test and regression gates

Playwright test: landing with JavaScript disabled (content/links still available), reduced-motion and WebGL failure, scroll forward/back, resize/orientation, keyboard tab through content, route navigation while assets loading, repeated enter/leave without retained listeners/canvases, flag off and no scene network requests. Test shop, checkout, report and admin bundles for prohibited imports using dependency/bundle analysis. Compare baseline and new release using repeatable mobile throttling, Lighthouse/WebPageTest or equivalent and real-device trace; report p50/p75/p95, memory and transferred bytes. Field metrics use anonymous coarse route templates, no account identifiers or query strings. If a budget misses, ship static fallback rather than blocking functional site; owner approves exceptional budget changes with recorded metrics.

## Search and answer discovery

- Put the useful answer first. Use compact cards and short summaries to guide browsing, then give approved test, product, science and Help pages their own URLs with readable HTML, descriptive links and one clear title. Keep essential answers available without starting an animation or opening chat. Add editor/reviewer credit and source links for scientific claims where relevant.
- Published public pages get canonical URLs, distinct metadata, a sitemap and structured data where the visible, approved page supports it. Remove unpublished or hidden records from discovery. Keep staging, synthetic previews and account, order, report and Admin Hub routes out of the index. Search indexing directives complement normal access checks.
- Use the same approved knowledge sources for public answers and the planned support bot. Load the support UI on demand. The bot helps people already on the site and can hand off to a human or open a ticket. Visibility in Google’s AI search features depends on indexable, useful public pages and the same SEO fundamentals. [Google Search Central](https://developers.google.com/search/docs/appearance/ai-features)
- For public images use responsive variants, reserve their layout space and cache versioned files with long-lived browser and CDN headers. Revalidate mutable catalogue and settings and use the server for checkout decisions. Track first-visit and repeat-visit transfer and verify old image versions are replaced when content changes.
