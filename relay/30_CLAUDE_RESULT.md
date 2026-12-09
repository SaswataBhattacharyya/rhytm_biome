# Relay 30 · Claude result: Variant B image parity and Android storefront

**Checkout:** `/tmp/rhythm-biome-claude-review`, branch `design/premium-b-scroll`, base `348a0d6` (Relay 28). The Relay 29 native work is preserved; the Relay 29 and Relay 30 changes together are uncommitted on this branch for Codex review and Git delivery.

Evidence is in `design-lab/evidence/claude-session-r30/`: `web-*` (website), `android-*` (emulator) and `ref-*` (comparable apps).

## Photography

- The new scenes use Codex's `featured/gut-wellness-hero.webp` and `featured/skin-wellness-hero.webp` (1536×1024, 130 and 113 KB) with their `-720` versions (720×480, 38 and 34 KB).
  - **Gut Wellness:** a man with his hand on his abdomen at a meal.
  - **Skin Wellness:** a woman checking her cheek in a round mirror.
  - Both subjects match the original covers. I checked both at full size, and they are sharp.
- The old 215×267 and 204×267 covers are not upscaled anywhere. Native drops its copies of them.
- **Provenance:** Codex supplied these files. Codex should record their source in the asset notes.

## Website

| File | Change |
| --- | --- |
| `lib/featuredScenes.ts` | Adds Gut Wellness (**Get to know your gut, one check-in at a time**, `/journeys/gut-wellness`) and Skin Wellness (**Get to know your skin beyond the mirror**, `/journeys/skin-wellness`) after the five existing scenes. Each secondary line reuses that programme's catalogue description. The stage and the narrow/reduced-motion list both read this array; Coming soon stays outside it. |
| `components/catalog/JourneyImage.tsx` | The Our Solutions cards use the Home sources, with `srcSet` 720w/1536w:<br>• Intimate Health → Couples<br>• Vaginal → meditation<br>• High-Protein → gym<br>• Acne → collage<br>• GLP-1 → scale<br>• Scalp → Home Coming soon collage<br>• Gut and Skin Wellness → new photos<br>An unmapped slug falls back to its old cover. Card layout, palettes, icons, badge and links are unchanged; the Intimate Health card still opens its default option. |
| `app/globals.css` | The card image is now a plain `<img>` filling the frame. The per-journey vertical offsets were removed because they were tuned for the portrait covers. |
| `components/HomeContent.tsx`, `app/page.tsx` | New `promise="none"`; Home uses it. The whole "A lifelong microbiome relationship…" block is gone, including its subtitle and both buttons. The opening feature still provides the only H1. Find where to start, the global nav and About's copy are untouched. |

GSAP timing, hover and focus behaviour, the motion fallback and the frames are unchanged; the component already sizes itself from the scene count.

### Website checks (visible browser pane, real animation clock at 62 fps)

| Check | Result | Evidence |
| --- | --- | --- |
| Dev launcher `:3210` | Owner's `start-dev.sh`, running from this checkout's `design-lab/web` | |
| Desktop 1280×800, all seven positions | Next ×7: 0→6, then a seventh click at the end changes nothing (Next `aria-disabled`). Prev ×7: 6→0, Prev disabled at the start. Status reads "Gut Wellness, 6 of 7" and so on. | `web-01`, `web-02` |
| Exit to discovery | A real wheel scroll on scene 7 hands off to page scrolling (`scrollY` 0→500), toward Coming soon and Find where to start | |
| Promise block | Text absent; `#ways-to-start` present | |
| `/journeys#personas` and `#wellness` | All eight cards load `*-720.webp` (or the collage or GLP-1 cover). Both collages keep all four tiles in the 16:9 persona frame, trimmed slightly at the edges. Scalp keeps Coming soon. | `web-03`, `web-05` |
| Phone 375 px, DPR 2 | List mode, seven scenes, every 3:2 scene uses the 1536 source and GLP-1 its 720 cover | `web-04` |
| Production `:3211` | `start-prod.sh` in the isolated copy (`next build` passes). Sequence 0→6→0 completes, no promise block, Wellness cards show the new photos. | `web-05` |

## Android (`design-lab/mobile`)

### Comparable apps (on the emulator)

| App | Pattern | Applied |
| --- | --- | --- |
| Clovia (`ref-clovia-1`) | Home has equal-width top tabs (≈50 dp) right under the header, with an underline on the selected one. Content runs edge to edge with ≈9 dp side insets. | Home's **Our Solutions · Marketplace** tabs: two equal tabs, 50 dp, 3 dp underline, hairline base. |
| Duolingo (`ref-duo-1`) | The current next step is a full-width card pinned above everything else, ≈24 dp side margins, rounded about 16. | For active work, **Your next step** (and Check in) stay above the tabs. |

### Changes

| File | Change |
| --- | --- |
| `app/(tabs)/index.tsx` | The customer Home has top tabs (`?tab=marketplace` opens Marketplace directly).<br>• **Our Solutions:** banner, Find where to start, Coming soon.<br>• **Marketplace:** the shared storefront.<br>• Active work: the next action and Check in sit above the tabs.<br>• Removed: "Get to know your microbiome" and the Learn about microbes row.<br>• Find where to start's Marketplace row switches to the Marketplace tab.<br>• In the reviewer fixture Home, the "Explore tests" shortcut now reads **Marketplace** and opens the shared storefront (Kits). |
| `src/components/marketplace.tsx` (new) | **`Marketplace`** (All / Kits / Products / Combos) is used by Home and Explore. **Combos** follow the website's `MarketplaceCombos`: each journey option whose kit and products are all on sale, so Intimate Health Individual and Couples appear separately. A combo opens its journey with that option selected.<br>**`DiscoveryPanels`:** the website's three cards with its `PanelArt` line drawings on the left, the family accents, 24 radius and 1.5 border. |
| `app/(tabs)/explore.tsx` | The landing shows **Find where to start** (three cards) and a Learn row. Existing `?section=` links still open their section, now with a back control to the cards. |
| `app/discover/[section].tsx` (new) | The screen each card opens: Personas or Wellness programs (with Coming soon), or Marketplace (`?filter=` preselects). Android Back returns to the cards. |
| `src/data/marketMedia.ts` (new) | Ports the website's `kitGalleryMedia` (box mockup, chosen by journey when there is one), `productGalleryMedia` (packshot) and `isLegacyFixtureBundle`. Bundled copies are in `assets/kit-gallery` (11 × 960 px) and `assets/product-gallery` (11 × 720 px), 400 KB in all. Uploaded catalogue media still takes priority; items with no photo keep the brand fallback. |
| `src/components/catalog.tsx` | `mediaSource` resolves the gallery paths. `Thumb` takes a size: 88 dp for kits and combos, 72 dp for products. Marketplace Products, like the website, hides unpriced items and the fixture `*-bundle` products that Combos replace (journey screens still offer them). |
| `app/catalog/test/[id].tsx`, `app/catalog/product/[slug].tsx` | Detail images use the same mapping. A kit opened from a journey shows that journey's cover (`?journey=`). |
| `src/data/featured.ts`, `assets/journeys/` | Seven scenes in website order, with the two new 720 photos. Journey card art uses the new photos, and the unused cover copies were removed. |
| `app/journeys/[slug].tsx` | Back says "Marketplace" when opened from a combo. The kit row passes the journey for its cover. |
| `app/_layout.tsx` | Registers `discover/[section]`. |

### Emulator verification

**Setup:** `emulator-5554`, started with `start-emulator.sh` because it was off. Metro: fresh `expo start --go --localhost --port 8102 --clear` with `EXPO_OFFLINE=1 EXPO_PUBLIC_RB_REVIEW_SCENARIOS=1` on Node 22, run from the isolated copy synced from this checkout with `rsync --delete` and no edits afterwards. The only reverse mapping is `tcp:8102`, and Expo Go was opened on `exp://127.0.0.1:8102`.

**Before:** the Relay 29 captures in `claude-session-r29/` (`android-01`, `android-11`).

| Check | Result | Evidence |
| --- | --- | --- |
| Home tabs | Our Solutions and Marketplace sit under the header; the guest sees no heading and no Learn row | `android-01`, `06` |
| Autoplay | Reached scene 7 and wrapped to 2, then 3, of 7 with no input | `android-01`, `02` |
| Pause and swipe | Pause, then swipe next 5→6→7 and previous 7→6; it stayed on 6 for 8 s | `android-03`, `04` |
| Tap and Back | Gut Wellness → its detail (new photo, kit ₹2,499, L-plantarum) → "Home" / system Back returns to Home on 6 of 7 | `android-05` |
| Home Marketplace | Kits show box mockups. Products show packshots. Combos list Individual (vaginal kit mockup) and Couples (swab tube, as on the web, which has no Couples box cover) separately, plus GLP-1, High-Protein, Scalp and Acne. | `android-06…10` |
| Combo → detail → Back | Couples opens with **Couples test** selected (Couples kit ₹15,999). Back returns to Home's Combos at the same scroll position. | `android-11` |
| Bottom Explore | The three cards. Personas → Intimate Health → Back ("Back to Personas") → Back ("Back to Explore") → cards. | `android-12`, `13` |
| Wellness programs | Gut, Vaginal, Skin with the new photos. Skin Wellness → Skin kit detail shows the Skin Wellness box mockup. | `android-14…17` |
| Explore Marketplace | All and Kits filters with mockups; Back returns to the cards | `android-18`, `19` |
| Dark theme (in-app setting) | Home, Home Marketplace and Explore | `android-20…22` |
| Larger text (font scale 1.3) | Explore cards reflow with no clipping | `android-24` |
| In-app Pause motion | No Pause control; the banner stays on 1 of 7 for more than 8 s. This closes Relay 29 gap 3. | `android-25` |
| Scalp sim2 | Reviewer tools → Start sim2, then sign-in through the reviewer Google fixture (fixture account, no password). Account shows "Kit on its way". Home leads with **Your next step · View Scalp kit** above Check in and the tabs. It opens Simulation 2 SB-SCALP-0201, and Back returns to Home. | `android-26…28` |
| Log, Reports, Progress | Each tab opens with its existing content | `android-29-*` |

Afterwards the app theme was set back to System, and the system font scale and night mode back to 1.0 and off.

## Commands

- `npm run typecheck` (shared, web, mobile): **pass**. `npm run lint` (web, mobile): **pass**. Both ran in the isolated copy synced from this checkout.
- `next build` through `start-prod.sh`: **pass**.

## Gaps for Codex

1. **iOS and TalkBack** were not run.
2. **Website reduced motion:** the pane can't emulate `prefers-reduced-motion`. The list used under reduced motion is the one verified at phone width; desktop under reduced motion still needs a real OS check.
3. **Couples combo image:** on both the website and the app it leads with the swab tube, because `kitGalleryMedia` has no Couples box cover. A Couples box mockup would fix both.
4. **Marketplace chips:** at 360 dp, Combos wraps onto a second row. It stays readable and at least 48 dp tall; a horizontal chip scroller is an option.
5. **Banner spacing:** captions of different lengths leave a gap above the controls (Relay 29 gap 5, unchanged).
6. **Asset provenance:** record where the two Codex hero photos came from. The kit and product WebPs are copies of existing web assets.
7. **Isolated copy:** the production server and Metro ran from `/tmp/claude-1000/…/scratchpad/prodcopy`, which is not part of the change.
8. **Still running:** prod `:3211` (Claude tab "r30 prod 3211"), Metro `:8102` (tab "r30 metro 8102") and the emulator. The owner's dev `:3210` was left as found.
9. **`STATUS.md`** was not updated.
