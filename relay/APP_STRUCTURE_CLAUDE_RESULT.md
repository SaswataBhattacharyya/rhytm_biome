# App structure and kit finder · Claude result

**Date:** 10 December 2026.
**Branch:** `design/premium-b-scroll`, in the recovery checkout. Nothing is committed.
**Brief:** [APP_STRUCTURE_PLAN.md](APP_STRUCTURE_PLAN.md).

The owner asked Claude to implement the plan, with Codex reviewing afterwards. This note separates what was built, what was measured, and what is still open.

## Built

### Phase 1: structure

**Five tabs: Home · Solutions · Shop · Log · Account**
- Defined in `mobile/app/(tabs)/_layout.tsx`.
- Shop keeps the `/marketplace` route, so old links and `?filter=` still work.
- `/explore` with no section now opens Solutions.

**Home** (`(tabs)/index.tsx` and the new `src/components/home.tsx`)
- Section order for a guest:
  1. solution icons, ending with "All"
  2. story carousel
  3. "How are you feeling today?"
  4. kit-finder card
  5. How it works
  6. Popular kits
  7. Need help? (Chat with us, FAQs)
  8. Sign in
- A signed-in customer gets one next-step card (`UpdateCards limit={1}`), then the mood row, then the guest order.
- The story carousel shows five stories in the owner's order: `HOME_STORIES` in `src/data/featured.ts`.
- The reviewer fixture states and `?tab=marketplace` are unchanged.

**One-tap mood**
- Uses the Log tab's own save path: `useDaily().save` with `buildLogInput`.
- It only saves when all of these hold:
  - the user is signed in
  - the timezone is known
  - consent is not `missing`
  - the day has no unresolved conflict
- Otherwise it opens Log, or sign-in for a guest, so Log's consent and conflict handling stays in charge.

**Solutions** (new `(tabs)/solutions.tsx`)
- Kit-finder banner.
- "For a specific need": Intimate Health as a large card, then rows for the other four personas.
- "Everyday wellness": a two-column photo grid.
- Coming soon.
- No carousel and no icon row.

**Floating Chat button removed** from Home and Shop.
- Chat is now in Home's Need help? row and in the menu.
- The `ChatLauncher` export is unused; it can be deleted.

**Marketplace renamed to Shop** in the visible text:
- tab label and page title
- filter label
- discovery panel and start row
- the fixture next-step label
- journey back links

**Journey back labels** now cover all entry points: Home, Solutions, Your suggestion (from the kit finder) and Shop.

### Intimate Health is couples-only (owner decision)

**Shared data** (`shared/src/storefront/journeys.ts`)
- The `individual` option is removed; Intimate Health keeps one option, the `couples` kit.
- The descriptions of Intimate Health and Vaginal Wellness are updated.
- The bundle copy is updated.
- New exports: `INTIMATE_INDIVIDUAL_REDIRECT` and `isRetiredIntimateIndividual`.

**Old `?option=individual` links**
- Both the app and the website redirect them to `/journeys/vaginal-wellness?from=intimate-individual`.
- That page shows "Testing on your own? Vaginal Wellness uses a single swab."
- The files are `mobile/app/journeys/[slug].tsx` and `web/app/journeys/[slug]/page.tsx`.

**Website copy:** the "Choose Individual or Couples" text is removed from `web/components/catalog/journeyCopy.ts`.

**Side effect:** with only one option, the Individual/Couples chips and the second Intimate combo disappear automatically.

### Phase 2: kit finder

**Definition** (`shared/src/storefront/kit-finder-v0.json`)
- Holds the placeholder questions, rules, targets, exits, alternatives, notes, plan labels and the safety block from the brief.
- A target can be a `journey`, `product`, `combo` or `soon`, so the model stays open to recommending products.

**Engine** (`shared/src/storefront/kitFinder.ts`)
- Deterministic scoring.
- Answers to questions that are no longer shown are ignored.
- `parseKitFinderDefinition` validates a definition fetched from the server.
- `possibleKitFinderQuestionCount` drives the progress bar.

**Screen** (`mobile/app/kit-finder.tsx`)
- A full-screen flow outside the tabs.
- Single-choice answers advance on tap; multi-choice answers use Next.
- Back works from the header, the footer and Android Back. Close leaves the flow.
- Answers are kept in component state only.

**Loader** (`mobile/src/data/kitFinder.ts`)
- Starts from the bundled v0.
- When `EXPO_PUBLIC_RB_API_BASE` is set, it fetches `GET /v1/kit-finder` and uses the result only if it validates.
- The fetched copy is cached in memory for the session.

**API**
- `apps/api/src/kit-finder.ts` is a public, read-only controller registered in `app.ts`.
- `apps/api/src/kit-finder-definition.ts` holds a copy of the JSON.
- `test/kit-finder.test.ts` fails if the served copy and the bundled copy differ.

## Measured

| Check | Result |
|---|---|
| `npm run typecheck` (shared, web, mobile) | Pass. |
| `npm run lint` (web, mobile) | Pass, 0 problems. |
| `apps/api`: `npm run build`, then `node --test dist/test/kit-finder.test.js dist/test/startup-config.test.js` | 5 of 5 pass. The database-backed suites were not run (they need `RB_TEST_DATABASE_URL`). |
| Engine branch check (`evidence/claude-session-app-structure/kit-finder-branches.txt`) | Every branch in the brief reached its expected result (list below). |
| Android emulator, Expo Go via Metro 8103, light theme | Checks listed below. Screenshots are in `design-lab/evidence/claude-session-app-structure/`. |

**Engine branches checked:**
- GLP-1 → Gut Health on GLP-1
- protein → High-Protein Gut
- gut with neither → Gut Wellness
- couple whose partner will test → Intimate Health (Couples)
- vaginal health, no partner → Vaginal Wellness
- intimate health, partner won't test → Intimate Health with the "both partners" note, and Vaginal Wellness as the alternative
- acne → Acne-Prone Skin
- general skin → Skin Wellness
- scalp → Scalp Health (coming soon)
- Baby → Coming soon
- Pet → Coming soon
- a safety answer → the doctor screen flag
- a stale hidden answer is ignored
- no answers → the fallback

**Emulator checks:**
- Guest Home, top to bottom.
- Solutions, including a direct link to `/solutions`.
- Kit finder by direct link `/kit-finder`: the full "intimate, partner won't test" path through to the result.
- View journey from the result.
- The old `?option=individual` link → Vaginal Wellness with the note.
- With the fixture account signed in:
  - a mood tap without consent opens Log
  - after allowing logging, one tap saved "Good" and Log shows "Saved to your account · Good · revision 1"
- The Shop tab.

**Fixed during the check:**
- The Everyday wellness photos were cropped to a corner. The image style is now `fill`, the same as the journey rows.
- The progress bar said "Question 1 of 1" before the first answer. It now counts every question that could still be asked and shows "Question N" only.

## Not done or not checked

**Not checked**
- Dark theme, large system text, TalkBack and reduced motion: not yet checked on the emulator for the new screens.
- The website: rebuilt with `start-prod.sh` and restarted on port 3293. Checked with curl only, not in a browser:
  - `/journeys/intimate-health?option=individual` returns a 307 to `/journeys/vaginal-wellness?from=intimate-individual`.
  - That page shows the single-swab note.
  - Intimate Health has no Testing options chips and shows the couples copy.
- A next-step card for a customer with an update: the fixture account had none, so the card wasn't shown.

**Left for later phases**
- Saving a kit-finder result to an account (`POST /v1/me/kit-finder-results`, with consent) is phase 3. No Save button yet.
- The result has no Add to cart button. Purchases go through View journey, the same as the rest of the app.
- Starting prices on Solutions rows are not added.

**Placeholder content**
- The safety-question list and all point values are placeholders.
- The result screen and the safety question say so on screen. The clinical team must replace them through a new definition version.
- Notify me for Scalp, Baby and Pets does not exist yet. Results link to the existing preview pages.

**Pilot notices left as they are**
- "Sandbox cart only", "Sandbox items and prices", "Synthetic illustration", "Fixture preview" and the Log consent text are the pilot's commerce and privacy notices, so they were kept.
- Hiding them is a release decision for Codex and the owner.

**For Codex**
- **Website (phase 4):** the kit finder, the Solutions section names and the Shop label are not implemented there yet.
- **OpenAPI:** `packages/api-client` is not regenerated for `GET /v1/kit-finder`. Please add the endpoint to the contract.
- **Status file:** `Rhythm_Biome_Codex_Planning_Pack_v0.4/docs/implementation/STATUS.md` is not updated. Claude kept to the brief's files; please record this result there.
- **Metro:** the emulator's Metro runs with `CI=1`, so it does not watch files. Restart it after edits, on Node 22 from `/home/riki/miniforge3/envs/react/bin`.
