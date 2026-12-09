# Relay 28 · Claude result — Variant B homepage rework

Branch `design/premium-b-scroll` in the review checkout. The work starts from `ddcef58` (Relay 26 handoff); `main` is unchanged. Nothing has been pushed; publication is left to the owner and independent verification to Codex. The existing untracked files (`relay/26–28_CLAUDE_TASK.md`, `PREMIUM_WEBSITE_VARIANTS.md`) were left as they were.

## Preview

```bash
cd /tmp/rhythm-biome-claude-review && ./start-dev.sh
```

Open http://127.0.0.1:3210/ at 1100 px wide or more, with a mouse or trackpad, to get the animated stage. Narrower windows, touch devices, 200 % text, system reduced motion and the site's Pause motion setting all show the static list.

## Photos

| Scene / card | File | Status |
| --- | --- | --- |
| Couples | `covers/intimate-health.webp` (322 × 181) | Supplied cover, soft at the desktop frame size |
| Vaginal Wellness | `covers/vaginal-wellness.webp` (211 × 267) | Supplied cover, soft |
| GLP-1 | `covers/glp-1-gut.webp` (720 × 405) | Supplied cover, acceptable |
| High protein | `covers/high-protein-gut.webp` (320 × 180) | Supplied cover, soft |
| Acne | `featured/acne-collage.webp` (960 × 640) | Supplied collage, all four tiles shown |
| Scalp card | `featured/scalp-collage.webp` (960 × 640) | Supplied collage, all four tiles shown |
| Baby card and page | `featured/baby-report.webp` (536 × 1536) | Report artwork only |
| Pets card and page | `featured/pets-report.webp` (544 × 1536) | Report artwork only |

- **No replacements were made.** No full-resolution originals of the first four photos exist in the workspace or the checkout.
- **Image generation was not used.** This session can only generate images through the Figma connector. That bills Figma AI credits and creates a file in the owner's account, so I did not use it without the owner's approval.
- **Soft photos remain.** The couple, meditation and dumbbell photos still look soft at the larger frame size. Supplying originals of about 1400 px wide or more fixes this without any code change.
- **Report artwork fade.** The report covers fade to white along their right edge. The cards and the Baby/Pets pages crop that edge off by scaling the art slightly from its left side, so no pale strip shows in dark mode.

## What changed

**Home (Variant B)** — `app/page.tsx`, `components/home-b/ScrollFeature.tsx` and its `.module.css`, `lib/featuredScenes.ts`

- **Opening:** the page opens on the first headline, which is the page H1, with a large photo beside it on desktop.
- **Removed:** the "Featured solutions" label, scene numbers, counter and "View all".
- **Skip link:** "Skip to ways to start" is a keyboard skip link that appears on focus. It goes to Find where to start.
- **Captions and routes:** the five captions, lines and routes from the brief, in its order.
- **Links:** each scene is one link covering the photo and headline. Its accessible name is the headline followed by the solution name, for example "Let's talk about intimate health. Together. | Intimate Health for Couples". The supporting line is its description.
- **Frames:** each photo keeps its own proportions, so neither photo nor collage is cropped or distorted. The asymmetry comes from staggered corner radii (36/12 px) and an offset backing plate tilted 2.2°, in the journey accent colour.
- **Image loading:** the first image loads eagerly with high priority. The others load lazily with low priority. The neighbours of the current scene are switched to eager and decoded ahead of a transition. A failed image hides itself and leaves the frame with the journey icon.
- **Controls:** shaftless chevron arrowheads in 52 px circles for previous and next, plus a polite live region such as "Vaginal Wellness, 2 of 5".
  - At either end the button shows as disabled (`aria-disabled`) but stays focusable, so focus is not lost.
  - The solution CTA has a quiet translucent fill, an outline on hover, and a separate focus ring on the whole link.

**Motion (stage mode only)**

- **One gesture, one scene:** while the page is within the top quarter of a viewport, one wheel, trackpad or keyboard gesture (↓ ↑ PageDown PageUp Space) plays one 1.2 s GSAP timeline. The timeline always completes.
  - **Gesture rules:** a gesture ends after 170 ms with no input or on a change of direction. While the transition plays, the rest of the gesture, including trackpad momentum, is cancelled so it cannot scroll the page.
  - **Fresh pushes:** a clear new push on top of decaying momentum, after the transition ends, counts as a fresh gesture. A gesture that starts after 40 % of a transition is queued and plays next.
- **Native scrolling at the ends:** before scene 1 and after scene 5, gestures are left to native scrolling. There is no body lock and nothing is pinned. Gestures that start as native scrolling, such as momentum coming back up the page, never trigger a scene. If the page sits slightly below its top, a transition first smooth-scrolls it to the top.
- **Letters:** up to three letters shared by both headlines, matched by exact character and case, flip (rotateX 360°) and drop from the outgoing headline into their reserved places in the incoming one.
  - Their destination letters stay hidden until they land. Each moving letter is removed in the same frame its destination appears.
  - The rest of the incoming headline forms after the letters land, followed by the line and CTA.
  - The outgoing letters fall away with a short stagger.
- **Photos:** the outgoing frame tips (−6°) and drops, and fades out completely by 0.34 s. The incoming frame (on top) settles from a 4° tilt behind an opaque wipe, starting at 0.30 s. The wipe clips the whole frame, including its backing plate and shadow.
- **Interaction during a transition:** nothing is clickable mid-transition. Only the active scene is focusable and exposed to assistive technology (the others are `inert` and `aria-hidden`). The moving letters are `aria-hidden`.
  - If focus was on the outgoing scene's link, it moves to the incoming link. Focus on the arrow buttons stays put.
- **Back:** browser Back after opening a scene returns to that scene. A fresh visit starts at scene 1.
- **Mode changes:** switching to the static list (resize, Pause motion, large text) reverts all GSAP state, removes any animated inline styles and keeps the current scene in view. This works even in the middle of a transition.

**Coming soon and the rest of Home** — `components/home-b/ComingSoonCards.tsx` and `.module.css`, `components/HomeContent.tsx`, `app/globals.css`

- **Coming soon cards:** three cards straight after the scenes, each one link with image, a "Coming soon" label, title and caption from the brief. They use 3:2 frames, so the Scalp collage keeps all four tiles. Alt text is descriptive and makes no claim about causes.
- **Find where to start:** follows the cards, unchanged. On Variant B its quiet Coming soon list is left out, because the cards replace it.
- **Brand promise:** the original promise, lede, Our Solutions and How it works now sit lower, as a quieter H2 section after Find where to start.
- **`HomeContent` props:** new optional props `beforeServices` and `promise`. The defaults keep the shared or Variant C composition exactly as it was.
- **Testimonial and expert rails:** the arrows (`components/trust/CardRail.tsx`) are now shaftless chevrons. Their behaviour is unchanged.

**Baby and Pets pages** — `components/ComingSoonPage.tsx`, `app/globals.css`

- **Layout:** report cover art, the supplied Rhythm Biome lockup (`Logo`), a Coming soon label, the H1 and caption.
- **Returns:** a visible "Back to Coming soon" button, plus the existing back link, both to `/journeys#coming-soon`.
- **Indexing:** both pages stay noindex.

**Support launcher** — `components/SupportLauncher.tsx` and `.module.css`, rendered by `components/SiteFooter.tsx`

- **Button:** a floating 56 px button showing the official `brandIcons.master` layers, labelled "Chat with us".
- **Panel:** opening plays the logo turn once (dots +120°, arcs −120°, 900 ms) and closing reverses it once. It is still under Pause or reduced motion.
  - The panel is non-modal and contains "How can we help?", one sentence and a "FAQs & Support" button to `/help`. No chat service is contacted.
  - Escape, the close button, the launcher or a click outside closes it, and focus returns to the launcher.
- **Placement:** it sits above the bottom safe area, under the header's z-index.
- **Where it shows:** public pages that use the site footer. It is hidden on `/admin`, `/account`, `/checkout`, `/sign-in` and `/orders`.

Shared items left as they were: the page gradients, the logo loader, no decorative microbes or magnifier, the static Science illustrations, the Scalp detail page's Coming soon note and purchase flow, the Our Solutions label and routes.

## Checks run

Run in the built-in Chromium preview against the dev server. The preview pane was hidden, which stops animation frames, so I stepped the GSAP timelines (`progress()`) or drove the GSAP ticker by hand. Wheel and keyboard input was synthetic.

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` (web) | Pass |
| `npm run lint` (web) | Pass |
| `npm run build -w @rb-lab/web` (built from a scratch copy, so the running dev server's `.next` was not overwritten) | Pass. `/` first load 158 kB (Relay 26: 154 kB) |
| All 8 transitions (1→5, then 5→1), 101 sampled frames each | No overlapping same letters (duplicates), no frame where both photos are visible over each other (overlap score 0), no scene clickable mid-transition, at most 3 moving letters, none left over. The settled state has exactly one scene's letters and frame visible, with the others inert |
| Gesture at either end (scene 1 up, scene 5 down) | No transition, and the event is not cancelled, so native scrolling takes over |
| Trackpad flick with about 1 s of momentum | Advances once |
| Fresh flick after a 300 ms pause | Advances again |
| New push on top of a 1.5 s momentum tail | Advances once more, and the tail alone never advanced |
| Fast mouse-wheel spin (6 notches, 40 ms apart) | Moves one scene |
| Slow notches (400 ms apart) at the last scene | First used for the transition, later ones scroll the page natively |
| Previous/Next buttons | Same transition. Disabled state at the ends, focus stays on the button, live region updates |
| ↓ on a focused scene link | Advances. Focus moves to the incoming link, which is not inert |
| Focusable elements in the stage | Skip link, active scene link, Previous, Next |
| Back after opening scene 3 | Returns to scene 3 with only its content visible |
| Pause motion mid-transition, and back | List with no leftover inline animation styles or moving letters. Current scene kept in view. The stage comes back cleanly |
| 1440 × 900 light and dark, 768 × 1024, 375 × 812 dark | Stage on desktop, list on tablet and phone. No horizontal page scroll. The phone list clears the three-row header |
| 200 % text (root 32 px) | List, no horizontal scroll |
| Missing photo (forced 404) | Frame keeps its size and shows the journey icon |
| Destinations | All eight return 200 with the right H1. `?option=couples` marks "Couples test" as current. Scalp shows the Coming soon note and keeps its purchase options. `/journeys#coming-soon` exists |
| Baby page direct link → "Back to Coming soon" → browser Back | `/journeys#coming-soon` (section in view), then back to `/journeys/babies` |
| Support launcher | Opens, logo turn running at 0.4 s, focus moves into the panel, FAQs & Support links to `/help`. Escape closes it and returns focus. Bottom-right with clearance on phone and desktop |

Evidence (stills, no video): `design-lab/evidence/claude-session-r28/`.

- 02–06: the 4→5 transition at 15, 30, 45, 65 and 80 %.
- 01 and 07: settled scenes.
- 08: dark desktop with the support panel open.
- 09–10: Coming soon cards, Find where to start and the lower brand promise.
- 11–12: phone (dark) and tablet.
- 13: dark Pets page.
- 14: 200 % text with a failed photo.

## Open gaps for Codex

1. **Real input devices:** gestures were checked with synthetic events and a hand-driven ticker. Real Mac trackpad momentum, Windows precision touchpads, high-resolution and free-spinning mouse wheels, Safari and Firefox still need checking. A short screen recording of the real transition is also still owed.
2. **Touch-capable desktops:** these get the stage only with a fine pointer. A touchscreen swipe there scrolls the page natively past the stage; the arrow buttons still work.
3. **Photo resolution:** see the Photos section. Originals, or approval to generate replacements, are still needed for the first four photos.
4. **Brief empty beat:** for about 0.05 s mid-transition neither photo is visible (frame 03). This was deliberate, to avoid stacked photos, but it is worth an eye on real hardware.
5. **Not exercised:** system reduced-motion emulation (the stage query includes `prefers-reduced-motion: no-preference`, but the OS setting itself was not toggled), Marketplace return paths and the Couples combo link (their code is unchanged), screen-reader output, and the support launcher on the cart page next to cart controls.
6. **Copy to review:** "How can we help?" and its sentence, the alt texts, "View solution" and "Back to Coming soon".
7. **Node version:** checks ran on Node 18.19 (the project asks for 20.19 or later). No dependencies changed in this relay.
8. **STATUS.md:** `docs/implementation/STATUS.md` was not updated. It is outside this brief's write scope.
