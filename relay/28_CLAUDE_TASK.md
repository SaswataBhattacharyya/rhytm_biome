# Relay 28 · Rework the Variant B homepage

Use the existing Variant B implementation on `design/premium-b-scroll`. This brief supersedes Relay 26 for Variant B. The comparison baseline and Variant C are separate. Work on the website frontend and preserve the existing catalogue, auth, checkout, Account, admin and native app behaviour. Read `AGENTS.md` and `CLAUDE.md` first. Check the current branch and preserve existing local edits. Use the existing checkout and history.

## 1. Opening and featured scenes

Start directly with the first marketing headline and a large photograph beside it on desktop. Use that headline as the page H1. Put the original brand promise and supporting sentence in a quieter position farther down the homepage. Keep Our Solutions and How it works easy to reach. Remove the visible “Featured solutions” label, caption-to-feature wording, all scene numbers, and the redundant “View all featured solutions” link. Provide a keyboard-accessible skip link to Find where to start.

Use these working captions and routes in order. Each photo and caption share one real link, with separate previous and next controls. Give each link an accessible name that identifies the solution.

| Headline | Supporting line | Destination | WebP relative to `public/journeys/` |
| --- | --- | --- | --- |
| Let’s talk about intimate health. Together. | At-home intimate health testing for both partners. | `/journeys/intimate-health?option=couples` | `covers/intimate-health.webp` |
| When something feels different. | Get to know your vaginal microbiome. | `/journeys/vaginal-wellness` | `covers/vaginal-wellness.webp` |
| On GLP-1? Check in with your gut. | Explore gut microbiome testing while taking GLP-1 medication. | `/journeys/glp-1-gut` | `covers/glp-1-gut.webp` |
| More protein. How’s your gut feeling? | Explore gut testing for a high-protein diet. | `/journeys/high-protein-gut` | `covers/high-protein-gut.webp` |
| Breakouts on your mind? | Get to know your skin microbiome. | `/journeys/acne-prone-skin` | `featured/acne-collage.webp` |

Give headlines and photos significantly more space than the previous attempt. Use a restrained staggered or asymmetric frame, such as a softly angled edge on the frame while keeping the photo itself undistorted. Keep all four tiles visible in both collages. Preserve the subject and image proportions across breakpoints. Prefer full-resolution supplied originals of the first four photos. If unavailable and visibly soft at intended size, generate equivalent high-resolution photos if the session has image generation. Preserve the approved subjects and record any replacement. Use lightweight WebP, reserve layout space, prioritize the opening image, and defer later images while preparing the next one ahead of a transition. Keep the caption and destination usable if a photo fails.

Use arrowheads with no shafts and generous hit areas. Give the solution CTA a quiet translucent fill and an outline on hover, plus a distinct keyboard focus indicator. For ordinary text links with decorative underlines, use the shared centre-out underline on hover and keyboard focus. Preserve meaningful current-page indicators, visible keyboard focus and clear touch affordances.

## 2. Scroll and motion

On desktop, one intentional scroll gesture moves one scene and the transition completes even if the user stops scrolling. Reverse it with an upward gesture. Use the existing GSAP dependency and play a short, continuous timeline. A fast wheel or trackpad flick and its momentum should advance once, and a fresh gesture after the sequence should advance promptly. Return control to native page scrolling at both ends. Arrow buttons should trigger the same transition. Keep native scrolling elsewhere, with no body lock. [Little Gorilla](https://littlegorilla.app/) is the directional reference. Use these gesture and timing requirements as the acceptance criteria.

- Reserve the incoming headline layout before animating. Pick a few matching glyphs from the outgoing caption. Flip and drop them into the matching positions in the incoming caption. Hide the destination counterparts until the moving glyphs land, then reveal the rest of the caption and its CTA. The result should read as one headline forming.
- Tip and drop the outgoing photo frame in the same transition. Bring the next frame into place as part of that movement. Use transforms on the image frame, with a clean handoff and no visibly stacked ghost images.
- Keep the focused link and its destination coherent throughout the transition. Expose only the active interactive scene and hide decorative glyphs from assistive technology. Keep all destinations available through the static presentation. Clean up listeners and timelines on navigation and resize.
- On narrow or touch layouts, show the scenes in normal document flow with readable captions and working links. Use the same static presentation for system reduced motion, the site’s pause motion setting and JavaScript fallback. Keep the skip destination reachable. Verify keyboard navigation, the browser Back button and resize from either presentation.

## 3. Coming soon and the rest of the homepage

Immediately after the five active scenes, show these three clickable image-and-caption cards with visible Coming soon labels. Then show the existing Find where to start section, with Choose your persona, Wellness programs and Marketplace. Preserve the existing lower-page content and testimonial navigation.

| Card | Caption | Destination | WebP relative to `public/journeys/` |
| --- | --- | --- | --- |
| Scalp Health | When the flakes keep coming back. | `/journeys/scalp-health` | `featured/scalp-collage.webp` |
| Baby Health | Small beginnings. A growing microbiome. | `/journeys/babies` | `featured/baby-report.webp` |
| Pet Health | Curious about your pet’s microbiome? | `/journeys/pets` | `featured/pets-report.webp` |

The Scalp collage mixes near-bald and thinning crowns, hairline scaling and a distinct close-up from the original persona photo. The Acne collage mixes fine bumps, inflamed spots, dry texture and lingering marks. Each collage draws from both generated batches and the first persona image. Use the supplied final composites, with close-up crops and no identifiable faces. Use descriptive alt text and avoid claiming that a photograph establishes the cause of flaking or identifies a fungus.

Show Coming soon on the existing Scalp detail page and keep its preview and purchase flow available. Baby and Pets use branded Coming soon pages with the report cover art, Rhythm Biome logo and a visible return to `/journeys#coming-soon`. Use the report artwork only. Check direct URLs and browser Back. Keep the Our Solutions label and existing `/journeys` routes, the separate Vaginal Wellness route and the Couples combo link in Marketplace.

## 4. Theme and support launcher

Keep the approved rounded and airy design, page gradients in both themes and the current Rhythm Biome logo loader. Keep the decorative microbes and magnifier removed from storefront backgrounds. Keep the static educational illustrations on Science.

Add a small floating Rhythm Biome logo launcher on public storefront pages, labelled “Chat with us”. Use the existing FAQs & Support destination in the open panel for this frontend preview. Use the logo’s loading motif once on open and reverse it once on close. Respect reduced motion and the site pause preference. Support keyboard activation, Escape and focus return. Check that the launcher and panel clear the mobile safe area and essential controls. Use the launcher interaction as a reference. [BugSpeaks](https://www.bugspeaks.com/test/)

## 5. Acceptance and handoff

- Verify mouse wheel and trackpad in both directions at slow and fast speeds, short gestures, repeated input, both feature boundaries and the skip link. Check a mid-transition recording for duplicate letters, text revealing early, photo ghosts, jerks and inactive links receiving clicks.
- Verify desktop, tablet and phone in light and dark, keyboard focus, 200% text, site pause and system reduced motion. Check that the first photo and heading are legible at first paint, the large photos remain sharp, the collages retain all four panels and the phone layout scrolls normally.
- Verify all eight destinations, the Couples parameter, direct Baby and Pets links, the Scalp purchase preview, Marketplace return paths, theme controls, support launcher and customer quote arrows. Use the existing demo fixtures for commerce checks.
- Run the web lint, type and build checks. Return changed files, preview instructions, screenshots or a short capture, and a list of checks run and open gaps. Hand back to the owner for branch publication and Codex for independent verification.
