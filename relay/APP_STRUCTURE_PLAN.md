# Native app structure and kit finder · Claude design brief

**Status: owner-approved (10 December 2026). Phases 1 and 2 implemented by Claude at the owner’s request; see [APP_STRUCTURE_CLAUDE_RESULT.md](APP_STRUCTURE_CLAUDE_RESULT.md) for what was built and checked.** The visual plan, with wireframes, is the private page "Rhythm Biome App Plan" on claude.ai.

This supersedes the tab list in `NATIVE_SOLUTIONS_PLAN.md`, which had four tabs with Our Solutions as the launch screen. Everything else in that plan still applies unless this brief changes it: drawer contents, update priorities, visual targets, motion and verification.

## Owner decisions

| Topic | Decision |
|---|---|
| Tabs | **Home · Solutions · Shop · Log · Account**. "Marketplace" becomes "Shop". |
| Home | Solution icons, then the story carousel, then "How are you feeling today?" (goes to Log), then "Not sure which kit you need?" (kit finder). Customers with an active kit get one next-step card above the icons. |
| Solutions | Persona and wellness lists only. Section names: "For a specific need" and "Everyday wellness" (the website should match). |
| Carousel stories | In this order: Intimate Health, Vaginal Wellness, Gut Health on GLP-1, High-Protein Gut, Skin. Each slide is a story with its own caption, not a copy of the list. |
| Kit finder content | Questions and rules are **served by the backend** as a versioned definition, so they can be edited and approved there. Ship the placeholder below now. The result can be a journey, a product or a combo. |
| Intimate vs Vaginal | **Intimate Health** is for couples with regular intercourse: problems often show up after sex, sometimes a day later, and both partners are swabbed. **Vaginal Wellness** is for one person: someone without a regular partner, or anyone who wants a check on their own. |
| General wellbeing | Dropped as an answer. Ask about specific gut symptoms instead. |

### Intimate Health becomes couples-only (owner decision, 10 December)

The Intimate Health kit contains both a vaginal and a penile swab. There is no penile-only kit. Buying it to test one person wastes a swab, and Intimate Health's `individual` option in `shared/src/storefront/journeys.ts` already uses the same vaginal kit and `rhythm-intimate-gel` as Vaginal Wellness.

Changes for Codex, on both web and app:
- **Catalogue:** remove the `individual` option from `intimate-health`, so the journey has one option: the Couples kit and gel.
- **Individual / Couples switch:** remove it from the Intimate Health page.
- **Old links:** keep `?option=individual` working. Show Vaginal Wellness with a short note: "Testing on your own? Vaginal Wellness uses a single swab."
- **Intimate Health copy:** say plainly that the kit includes swabs for both partners. The kit doesn't check whether the buyer is part of a couple, and doesn't need to.
- **Vaginal Wellness copy:** say it is for one person with a vagina, with or without a partner.
- **Orders:** leave existing orders and reports for the old Individual option unchanged.

## Screens

### Home (new tab, launch screen)

1. **Next-step card**, for signed-in customers with an active kit or order. One card with one button, using the existing update priority: action needed now, then report ready, then delivery or sample progress.
2. **Solution icons**: one row that scrolls sideways, ending with "All", which opens Solutions.
3. **Story carousel**: the five stories, in the order above. Use 3:2 photos, one caption each, a pause control, and auto-advance only when visible and idle.
4. **How are you feeling today?**: five mood faces.
   - Signed in: one tap saves the mood through the existing check-in API and shows "Saved · Add more", which opens Log for that day. After saving, show "Logged today".
   - Guests: tapping asks them to sign in and explains why.
   - For customers this card sits right below the next-step card.
5. **Not sure which kit you need?**: a "Find my kit" button that opens the kit finder.
6. **How it works**: four small steps (Order, Collect at home, Lab analysis, Your report) that open the full guide.
7. **Popular kits**: a short sideways row ending with "See all in Shop".
8. **Help** row: Chat with us and FAQs. Remove the floating Chat button, because it covers list items on the current build. Chat stays in the menu and in Account.

### Solutions

- Kit finder banner at the top.
- **For a specific need**: Intimate Health, Gut Health on GLP-1, High-Protein Gut, Scalp Health, Acne-Prone Skin. The first is a large photo card and the rest are rows with photo, name, one line and starting price.
- **Everyday wellness**: Gut, Vaginal and Skin Wellness as a two-column photo grid.
- **Coming soon**: Baby and Pet, with Notify me.
- Remove the carousel, the icon row and Register a kit from this screen.

### Shop, Log, Account

- **Shop**:
  - The current Marketplace, renamed.
  - Filter chips stay pinned while scrolling; add sort (Popular, Price).
  - Packshots sit in equal 1:1 frames, with name, one line and price always in the same place.
  - Product and kit pages get a fixed Add to cart bar.
- **Log**: unchanged, except the consent card for customers becomes a one-time friendly setup. Development wording stays in reviewer mode only.
- **Account**: unchanged.

### Across the customer build

Show these only when reviewer mode is on:
- "Reviewer mode", "Fixture preview", "synthetic" and dashed "Preview only" tags
- the "Reviewer · fixture Home states" link

The current Home build shows that link with reviewer mode off.

Old links must keep working: Explore and Our Solutions open Solutions, and Marketplace links open Shop.

## Kit finder

A full-screen flow with no tab bar:
- one question per screen
- a progress bar
- Back and Close
- single-choice answers move on as soon as they are tapped; multi-choice answers need Next

It works without signing in. A line on the start screen says it is a suggestion, not a diagnosis, and that a guest's answers stay on the phone.

### Backend contract (proposal for Codex)

`GET /v1/kit-finder` returns the current published definition:
- `version`
- `questions`
- `rules`
- `results`
- `safety`

The app caches the last definition it fetched and ships the placeholder below as a fallback for when it is offline. Approved content later replaces the placeholder through the backend or Admin Hub, with no app release. Saving a result to an account (`POST /v1/me/kit-finder-results`) needs the customer's consent and belongs to phase 3. Answers are never sent to analytics or advertising; only aggregate counts may be recorded.

A result target is `{ type: 'journey' | 'product' | 'combo', id, option? }`, so a product or combo can be recommended later without changing the app.

### Placeholder questions (v0, for review)

Question ids are stable. Each `show_if` rule hides the question unless it holds.

| id | Question | Type | Answers (`id`: label) | Show if |
|---|---|---|---|---|
| `who` | Who is this for? | single | `me`: Just me · `couple`: Me and my partner · `baby`: My baby (coming soon) · `pet`: My pet (coming soon) | always |
| `area` | What would you like to understand? Pick up to 2. | multi (max 2) | `gut`: Digestion and gut · `vaginal`: Vaginal health · `intimate`: Intimate health with a partner · `skin`: Skin · `scalp`: Scalp | `who` is `me` or `couple` |
| `gut_symptoms` | Which of these do you notice? | multi | `bloating`: Bloating · `gas`: A lot of gas · `constipation`: Constipation · `loose`: Loose or urgent stools · `burning`: Burning when passing stool, for example after spicy food · `irregular`: Irregular bowel habits · `none`: None, I just want to check | `area` has `gut` |
| `gut_context` | Do any of these apply to you? | single | `glp1`: I take GLP-1 medication · `protein`: I eat a high-protein diet or take protein supplements · `neither`: Neither · `skip`: I'd rather not say | `area` has `gut` |
| `partner` | Do you have regular intercourse with a partner? | single | `yes`: Yes · `no`: No · `skip`: I'd rather not say | `area` has `vaginal` or `intimate` |
| `after_sex` | Do symptoms tend to appear after sex, sometimes a day later? | single | `yes`: Yes · `no`: No · `unsure`: Not sure | `partner` is `yes` |
| `partner_test` | Would your partner test too? | single | `yes`: Yes · `no`: No · `unsure`: Not sure | `partner` is `yes` |
| `skin_focus` | What's your main skin concern? | single | `acne`: Acne or breakouts · `general`: Dryness, sensitivity or general skin health | `area` has `skin` |
| `goal` | What would you like from this? | single | `once`: A one-time picture · `track`: To follow changes over time · `routine`: A routine with products · `unsure`: Not sure yet | `who` is `me` or `couple` |
| `safety` | Do any of these apply right now? | multi | **Clinical team to write.** Placeholder: `blood`: Blood in stool or black stools · `weight`: Unexplained weight loss · `pain`: Severe or worsening pain · `fever`: Fever · `pregnant`: Pregnant · `none`: None of these | `who` is `me` or `couple` |

Choosing `baby` or `pet` skips straight to a Coming soon result with Notify me. Any `safety` answer other than `none` shows "Please talk to a doctor first", with buttons to see the suggestion anyway or keep browsing. The definition sets that text.

### Placeholder algorithm (v0)

Each answer adds points to one or more targets. Add up the points, then:
- the highest total is the **best match**
- the next distinct target is **also worth a look**
- ties go to the target listed first in `results`
- with no points at all, show Gut Wellness

`goal` then picks the purchase option for a journey: `once` gives Kit only, `track` gives Yearly, `routine` gives Kit + products, and `unsure` gives Kit only. Use an option only where the catalogue offers it, and fall back to Kit only.

| Answer | Points |
|---|---|
| `area: gut` | gut-wellness +2 |
| each `gut_symptoms` answer except `none` | gut-wellness +1 |
| `gut_context: glp1` | glp-1-gut +5 |
| `gut_context: protein` | high-protein-gut +5 |
| `area: vaginal` | vaginal-wellness +3 |
| `area: intimate` | intimate-health (couples) +3 |
| `who: couple` with `area` vaginal or intimate | intimate-health (couples) +3 |
| `partner: no` | vaginal-wellness +3 |
| `partner: yes` | intimate-health (couples) +1 |
| `after_sex: yes` | intimate-health (couples) +2 |
| `partner_test: yes` | intimate-health (couples) +3 |
| `partner_test: no` | vaginal-wellness +2 |
| `area: skin` | skin-wellness +2 |
| `skin_focus: acne` | acne-prone-skin +4 |
| `skin_focus: general` | skin-wellness +2 |
| `area: scalp` | scalp-health +4 (result shows Coming soon preview with Notify me) |
| `goal: routine` with best match vaginal-wellness or intimate-health | product `rhythm-intimate-gel` as the alternative (placeholder, to confirm) |

Intimate Health has only the Couples option.

**When there is no kit for the person answering.** This happens when `area` has `intimate`, `partner` is `yes`, and `partner_test` is `no`. The best match stays Intimate Health, with a note: "This kit tests both partners. There isn't a kit for one male partner on his own." The alternative is Vaginal Wellness, labelled "If the partner with a vagina wants to test on her own".

The finder never asks the person's sex. The placeholder sends no other product or combo results.

### Result screen

The result screen shows:
- a photo and the best match's name
- "Why we suggest it", built from the answers the customer gave
- the suggested option, with its price when the catalogue has one
- one alternative
- "This is a suggestion, not a diagnosis."

Buttons are **View journey** (primary), **Add kit to cart** where the item can be bought, **Save** (signed in, phase 3) and **Retake**. Coming-soon results show Notify me instead of a cart button.

## Build order

1. **Structure**: five tabs, new Home and Solutions, Shop rename, Chat placement, test labels in reviewer mode only, old links mapped. Existing data only.
2. **Kit finder**: the flow, the bundled placeholder definition, the scoring and the result screen. Add the `GET /v1/kit-finder` endpoint with the placeholder as its first published version.
3. **Personal Home**: next-step card from existing updates, one-tap mood saving, saving finder results with consent.
4. **Polish and website**:
   - Shop grid, product pages, loading placeholders, and pull to refresh.
   - On the website: the kit finder, the new section names and the Shop name.

## Checks for each phase

**Android emulator.** Test each of these:
- guest and signed-in, both themes
- large system text and TalkBack
- reduced motion and Android Back
- leaving and returning keeps the tab, filter and scroll

**Kit finder:**
- every branch reaches a result
- `baby` and `pet` go to Coming soon
- a safety answer shows the doctor screen
- offline uses the bundled definition
- a newer server version replaces it
- Intimate Health is only recommended as Couples
- guest answers never leave the device
