# 29 — Design foundation and microscope experience

Updated 18 November 2026 · v0.5 planning refinement · [Index](00_README.md)

**Latest owner update:** [34 — microbial realm and knowledge cards](34_MICROBIAL_REALM_AND_KNOWLEDGE_CARDS.md) governs the revised roaming lens, density/scale sequence, interactions and ambient customer pages. Read it with this foundation.

## Authority and intent

The owner's current direction is authoritative: Claude designs and implements both frontends; Codex builds the shared backend. Existing brand assets, light/dark themes, the integrated scroll-aware navbar, and the expanding microscope field are requirements. Exact layouts, new derived tokens, timings and implementation parameters below are proposals for Claude to demonstrate and refine. They are not claims of an approved final design. This document supersedes the placeholder creative direction in 25; 27's isolation and performance gates remain.

Aim for curiosity on arrival, confidence when booking, clarity when reading a report, and ease when recording a day. A distinctive microbial visual language should connect these moments without turning health into a game. Avoid a generic SaaS hero, stock medical imagery, neon science fiction, giant floating dashboard mockups, confetti-heavy rewards or a literal Duolingo skin.

## Brand source of truth

| Source relative to workspace root | Governs |
|---|---|
| `assets/RhythmBiome_Logo_System_v4/README.txt` and its SVG artwork | Master identity, logo variants, clear space and minimum sizes |
| `assets/fonts/README.txt` and font files | Hanken Grotesk UI/headings; IBM Plex Mono selectively for numerical data |
| `assets/RhythmBiome_Report_Color_System.md` | Approved report application rules |
| `assets/report-color-tokens.json` | Exact report palette values |
| `design-tokens.proposed.json` in this pack | Proposed UI roles/derived neutrals; not a replacement for the sources above |

Master: Deep Bio-Teal `#0F3D3E`, Charcoal `#1E242B`, Sage `#7A9A8E`, Copper `#B87333`, Deep Bronze `#94592A`, Alabaster `#F8F9F8`. Use the supplied lockup, not retyped tracked text. Light logo uses bronze icon/teal wordmark; dark logo uses copper icon/alabaster wordmark. Use simplified artwork at small sizes; maintain brand clear space.

Report accents: Gut `#FAD15C/#B87333`; Skin `#9FB38F/#0F3D3E`; Vaginal `#B39ACD/#5B3F75`; Infants `#D5A18E/#9E2A62`; Pets `#87B9D4/#94592A`; Protein `#E7A66C/#1E242B` (background/foreground). Use these accents alongside the master branding. The six-entry Tests catalogue and per-test publication and purchase rules are defined in 35. Use the approved report identities. Protein has no invented emblem.

Use master colors for the main interface; report accents identify relevant sections and charts sparingly. Decorative microbes are the owner's explicit exception: each instance may have a different non-brand color. Use a seeded authored set with controlled saturation, never rapidly changing random colors. Decorative color is not a clinical status or species classification.

The numerical audit in [CONTRAST_CHECKS](docs/implementation/CONTRAST_CHECKS.md) finds several approved report pairs unsuitable for small UI text (e.g. Gut copper/yellow 2.59:1). Preserve approved report artwork. In interactive UI use charcoal/teal body text on light surfaces and alabaster on dark surfaces, plus accent badges/art. Do not use color alone for status; validate overlays and every actual control separately.

## Shared foundation, distinct platform layouts

- Hanken Grotesk throughout; proposed web hero 48–80px with responsive clamp, page titles 28–40px, body 16–18px/1.5. Native body 16sp, headings 24–32sp; honor system scaling to 200%. Avoid all-caps paragraphs and low-contrast tiny labels. IBM Plex Mono is for data, not long explanations.
- Proposed spacing 4/8/12/16/24/32/48/64/96; native gutters 16–24dp, web gutters 20–64px, content max-width around 1200–1280px. Use content-driven breakpoints; demonstrate 360, 390, 768 and 1440px widths.
- Proposed 12px controls and 24px feature panels; restrained borders and shallow elevation. Reserve lens curvature/refraction for the hero. Report, form, checkout and admin surfaces are opaque and stable.
- One clear primary action per screen, concise labels, original consistent outline icons with visible text for main navigation. Charts use the same typographic scale, units and labels.
- Buttons: default/pressed/focus/disabled/loading; forms: optional/required/help/error; sections: loading/empty/error/offline/stale/retry/permission denied. Supply light and dark versions before expanding screen count.
- Header/avatar opens Profile. Canonical native tab order is **Home · Explore · Log · Reports · Progress**. Log is the center daily action. Preserve independent navigation stacks and scroll position. Explore includes Tests / Products / Packages. No sixth AI tab; assistant is contextual and deferred to P2.
- Public web navbar: Tests, Products, Book a kit, Sign in (Account avatar when signed in) and Menu. About us, Experts, Blog, Science and Help & FAQs belong in Menu as published. Account opens the signed-in Dashboard. See 35 for the full navigation hierarchy. Admin has its own dense operational shell. Route names must map to 19, not create a second identity or backend.

## Public homepage composition

1. Integrated header, short clear value proposition, Book a kit primary action and How it works secondary link; existing magnifying-glass scene visible immediately. Copy is illustrative until brand/scientific review; no invented outcomes, testimonials, statistics or prices.
2. A short scroll transition expands the lens field into the next section, then ordinary document scrolling reveals two equal-sized catalogue cards after the glass fully disappears.
3. How testing works: choose kit → complete required information → collect/return using approved instructions → reviewed report. Actual sequence/statuses follow the API and protocol, not decorative progress.
4. Experts when enabled, Testimonials, FAQs and the footer. See 35 for feedback, social links and the optional location map.

The hero must leave room for legible DOM copy. On desktop the lens can sit right of the main copy before expanding across the scene. On narrow screens stack copy, CTA and a smaller lens. The background suggests warm wheat/skin through a derived tint and fine non-identifying texture; avoid pores, lesions or a literal intimate body area. It is a conceptual microbial environment, not a patient scan or an anatomical claim.

## Lens and organisms — non-negotiable visual behavior

Four visible original morphologies: (1) round body with many fine hair-like projections, (2) rod with short projections, (3) rod with two longer flagella-like strands, (4) curved chain of round cells. This is stylized illustration, not a taxonomic identification or scientific animation of exact species. Do not label all projections cilia or imply every organism is harmful. Show all four in the opening composition when viewport permits; preserve representative variety in smaller views.

Inside the lens: crisp bodies, fine readable silhouette detail, a narrow rim, subtle optical sheen, small edge refraction and restrained depth. Outside: the same continuous field, softly blurred and wheat-tinted. No hard mismatch at the lens boundary. Initial lens should read as a magnifying glass through the circular rim, small handle and glass highlight; the handle can leave the frame during expansion.

Motion feels organic and unhurried: continuous drift, gently changing heading, small rotations and occasional foreground/background focus change. Smooth correlated trajectories, not a fresh random velocity per frame. Seed each organism's path and color. Proposed path cycles 12–30 seconds, modest screen travel and rotation, subject to visual review. Bodies and appendages move together; no detaching hairs, jitter, flashing outlines, boiling noise, sudden teleport or rapid rack-focus. Recycle organisms outside the visible bounds with no visible pop. The opening focused region is visibly busier than the sparse post-glass realm; never put sharp moving detail behind reading text.

### Revised scroll sequence

Follow 34 stages A–D: a slowly roaming, denser opening lens; smooth capture of its actual pose to the center; expansion of focus and wider organism spacing; then passage through the glass with modest body enlargement, translucent envelopes and internal illustrative detail. All rim/handle/shine/refraction disappears after passage. The older all-scroll fixed-scale requirement is retired. Four morphologies describe variety, not a four-instance cap.

Reverse scroll and resize preserve continuity. Use native touch scroll, no forced snaps or introductory wait. Sparse enlarged organisms remain around the floating service panels and a lightweight ambient variant continues on other customer pages. Reading surfaces and controls stay stable and clear. See 34 for interaction layering, pause, accessibility and exact acceptance.

### Service panels and destinations

Show two equal-sized cards, side by side where space allows and stacked on narrow screens. **Explore tests** goes to `/tests` and **Shop products** goes to `/products`. Your orders, Reports, Daily log and Progress belong in the signed-in Account dashboard. Panels use an opaque or sufficiently filled surface so microbes are not moving visibly through text. Include a small original illustration, title, one sentence and real semantic link. Small slow idle float is allowed under 34, frozen on hover/focus/press and disabled by Pause/reduced motion. Proposed hover/focus: 2–4px lift, subtle border/accent and icon shift; same affordance on keyboard, pressed feedback on touch. No essential hover-only content, whole-card nested buttons or 3D tilt.

## Navbar state contract

At page top the header has the hero's background and no separate pill, bar, border or shadow. Logo and links remain readable. As the page scrolls down the header moves out of view; when the user scrolls upward away from the top it reappears fixed as a compact navbar with an opaque theme surface and subtle boundary. Returning to the top restores the blended state. Do not leave a floating glass pill over the opening scene.

Proposed behavior: top zone ≤24px; after leaving it, accumulate scroll direction over about 12px before hide/show so small wheel movement and touch bounce do not flicker. Transform the header without changing layout. Keep it visible while focus is inside, menu is open or an anchor destination needs it; restore before keyboard navigation into hidden controls. Hidden links cannot remain invisible focus targets. Menu closes on navigation and Escape, restores focus and never hides on a touch gesture inside the menu. Reserve anchor/skip-link offset for the revealed header. Reduced motion switches immediately between states; it does not animate a slide.

## Light, dark and motion settings

Both themes are first-delivery requirements. Initial mode follows system, with explicit Light / Dark / System settings remembered locally; these UI preferences contain no health data. Apply web theme before first paint, prevent hydration flash, and theme native status/navigation bars. The supplied PDFs keep their own colors; theme surrounds the viewer, not the medical document.

Light: alabaster UI, teal/charcoal type, warm derived wheat scene. Dark: charcoal/deep-teal UI, alabaster type; microbes have a clear soft outline and a small soothing body glow. Glow is decorative only, never broad neon bloom or enough to wash out details. Theme change preserves organism identity, paths and scroll state. The final glass/blur/glow treatment needs actual light/dark screenshot and motion review.

An independent Pause motion control disables continuous drift and focus travel without hiding content. OS reduced motion defaults to a static poster/focus illustration, normal scroll and all actions; explicit pause must stop the render loop when practical. Avoid scene downloads for reduced motion/static mode per 27. No autoplay sound. Pause while offscreen/background; context loss and unsupported WebGL return a stable illustration.

## Native app art direction

The app shares the organic forms, typography, report accents, icon family and small original microbe illustrations. It does not embed the website microscope. Small ambient SVG accents may move in safe margins under 34; forms/charts remain clear and stationary.

Home gives the highest-priority real next action (e.g. resume questionnaire) and quick check-in, then routine, active test/order and restrained progress summary. A new user sees useful starting tasks; a returning user sees current actions without repeated marketing. Explore uses spacious product/test cards, a clear variant selector and consistent bottom-sheet actions. Questionnaire is calm and resumable, reports are editorial and data-led, and Log is quick and forgiving. Progress shows coverage and gaps; purchases/logging never generate a microbiome health score.

Original Duolingo-inspired feedback means obvious selection, disabled actions until valid, immediate acknowledgment and a small optional completion motion. It does not mean XP, leaderboard, hearts, fake lab completion, streak punishment or an owl. Signed-in functional pages use the same stable system in both themes.

## Technical direction and proof required

Next.js landing island with one renderer; Claude’s isolated plain WebGL2 implementation is acceptable if it meets 34. Three.js/GSAP are options justified by evidence, not mandatory additions; CSS for ordinary web UI. Plain Three.js vs React Three Fiber is a measured spike choice, not two renderers. Do not add Anime.js/Motion merely to use more libraries. Native uses Expo/React Native SVG and Reanimated, independent of web 3D. Blender only if original optimized authored meshes improve on procedural geometry; retain editable source and QA any generated asset.

One owner per animated property. A lightweight mask/aperture or composite is preferable to costly physical transmission if it achieves the glass effect. Hair strands need bounded geometry/instances, not a large independent mesh per strand. Content and links server-render without canvas. The full lens engine loads only on the immersive route; lightweight ambient art may load on customer routes under 34; dispose owned GPU resources, listeners and scroll triggers on teardown. Follow 27 budgets; failing 3D falls back without blocking tasks.

Claude's review specimen must show p=0/0.25/0.5/0.75/1, reverse scroll and a 10–15 second drift recording, in both themes at wide and narrow sizes. Also show static/reduced-motion mode, menu/focus handling and a functional native Home + Log + Report state in the emulator. This is future acceptance work, not evidence already collected.

| Acceptance | Observable result |
|---|---|
| UI-01 | Shared exact master/report values; readable role pairs; correct logo and local fonts |
| UI-02 | Canonical five-tab order; back/deep-link/focus behavior and no disabled-feature holes |
| UI-03 | All key states, 200% text and narrow reflow; no clipped sticky actions |
| LENS-01 | Four morphologies; coherent field across boundary; smooth drift without visible popping |
| LENS-02 | Retired by REALM-02 in 34: aperture expansion followed by modest enlargement with wider spacing |
| LENS-03 | Aperture expands; sheen/refraction disappear; panels remain in normal reading order |
| NAV-01 | Blended top, down-hide, up-show, stable threshold, visible keyboard/menu focus |
| THEME-01 | Both themes and System; no flash; quiet dark glow; PDFs unchanged |
| MOTION-01 | Pause/reduced-motion/static/context-loss paths retain every action |
| WEB-ISO | Full lens engine absent from other customer/admin/native routes; lightweight customer accents allowed; teardown verified |

The expanded M1 requirements are REALM-01–04, LEARN-01–02, CONTENT-01 and AMBIENT-01 in 34. Older specimen acceptance alone does not approve the new direction.
