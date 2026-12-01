# Rhythm Biome repair list

This is the working list for owner feedback, test findings and regressions. See [Development and repair](implementation/DEVELOPMENT_AND_REPAIR.md#test-diagnose-repair-retest) for how to group, verify and close entries. Feature progress and release gates stay in [implementation status](implementation/STATUS.md) and the [QA plan](../21_IMPLEMENTATION_AND_QA.md).

For each report, add the page or screen, what you did, what happened, what you expected, and any screenshot or safe error reference you have. Plain-language notes are enough. Add build or device details when known. The maintainer will give the report an ID and group it with related work.

Use **Open**, **Deferred**, **Mitigated**, **Resolved**, or **Reopened**. Keep verification evidence and the next action with each issue. The items below were recorded from the November 2026 review.

## Web interaction

### WEB-001 — Blinking text caret on ordinary page copy

**Status:** Open · reproduction pending  
**Observed / expected:** The owner reported a caret on clicking ordinary text. Plain text should remain selectable, with editing behavior limited to fields and editors.  
**Next check:** Reproduce with and without browser Caret Browsing, then check the affected elements, text selection and keyboard focus.

### WEB-002 — Add kit to cart jumps during loading and confirmation

**Status:** Resolved · verified in Chromium on 28 November 2026  
**Observed / expected (2026-11-27):** On the Gut kit detail in the signed-in web fixture, the button moves up when it changes to “Adding…” and down after confirmation. At the narrower preview width in the second owner screenshot, it also appears on a new row below the price. The button and price should stay in place at a fixed viewport width while cart feedback updates.

**Source evidence:** The price row wraps and bottom-aligns the entire purchase control. The loading or confirmation text changes the height of that control and can also change the width that determines when the row wraps. The same add control is used on Product detail pages.

**Fix and verification:** Anchor the purchase control at the top of the price row and give it a stable width independent of feedback. Chromium reproduced a 67 px jump after the second add before the fix. The button stayed in place across idle, loading, success and lost-response retry on Test and Product pages at 390, 1000 and 1510 px, including doubled text at 390 and 1000 px.

### WEB-003 — Microbe wriggle during recovery and inner-page motion

**Status:** Resolved in the Chromium preview  
[Relay 19](../../relay/19_CLAUDE_TASK.md) separates hover wriggle from swim recovery and adds visible inner-page drift. The local production build verified a direct catch, a hold through recovery, release and reapproach, opening a knowledge card, and motion on catalogue and account pages at 320, 390 and 1440 px in both themes. Cross-browser and real-phone checks remain in [implementation status](implementation/STATUS.md).

## Native controls

### APP-002 — Oversized artwork on Android kit details

**Status:** Resolved · verified on Android 16 on 1 December 2026  
**Observed / expected:** The Gut kit picture rendered at an oversized intrinsic dimension, pushing the normal purchase information out of view.  
**Fix and verification:** The detail gallery sizes the frame and its image explicitly. Kit art is contained within that frame. Android verified that the artwork, price and add control appear in the normal detail layout, and the kit can still be added and ordered. [Verified detail](../../design-lab/evidence/codex-host/qa-2026-12-01/android-kit-detail.png)

### APP-001 — Verify tap targets on custom controls

**Status:** Open · knowledge-card source links corrected in code  
**Observed / expected:** Shared buttons and chips set a 48 dp minimum height. Knowledge-card source links previously had a 44 dp minimum height and now have a 48 × 48 dp minimum.  
**Next check:** Measure the actual hit areas on device, including custom links, icons, rows and chips at standard and large text sizes.

## Signed-in layout

### UI-001 — Reduce visual density in the signed-in experience

**Status:** Web Dashboard, Your tests and Reports, plus Android Home, Log and Account have been compacted. Broader account polish remains open.  
**Observed / expected:** The owner asked for a compact, more deliberate account experience. In the Android fixture's initial Log state at 360 dp, the consent card and three rows of date chips push the mood controls below the first screen. The day picker and Log controls should have a clear hierarchy while preserving readable text and 48 dp touch targets. Web account pages also need the signed-in visual pass recorded in [implementation status](implementation/STATUS.md#release-readiness-and-next-milestone).  
**Android repair:** Guest Home leads with Tests and Products. Signed-in Home adds one check-in shortcut. Synthetic kit and progress states require Reviewer mode. Log opens with the date choices collapsed, so the mood controls are visible on the first screen at standard text even with the pilot consent card present. [Guest Home](../../design-lab/evidence/codex-host/qa-2026-11-28/android-home-guest-compact.png) · [First-run Log](../../design-lab/evidence/codex-host/qa-2026-11-28/android-log-compact-first-run.png)  
**Web repair:** The signed-in Dashboard groups destinations into two panels with one contextual next action. Account child pages use their existing Back links and the footer reflects account status. Chromium verified the dashboard with standard and doubled text. [Desktop](../../design-lab/evidence/codex-host/qa-2026-11-28/web-dashboard-1440-light.png) · [Phone](../../design-lab/evidence/codex-host/qa-2026-11-28/web-dashboard-390-dark.png)  
**Account follow-up:** Android Account shares the web Dashboard’s grouping. Both platforms give Your tests and Reports one next action. Native reviewer report states are hidden in the regular flow. [Android Account](../../design-lab/evidence/codex-host/qa-2026-11-29/android-account.png) · [Web Your tests](../../design-lab/evidence/codex-host/qa-2026-11-29/web-your-tests-390.png)  
**Web follow-up (2026-12-01):** Dashboard destinations show only their labels, with full-row hover and keyboard focus. Chromium opened and returned from all five destinations at 390 and 1440 px and checked Dashboard at doubled text size. [Phone Dashboard](../../design-lab/evidence/codex-host/qa-2026-12-01/web-dashboard-cleanup-390.png) · [Desktop Dashboard](../../design-lab/evidence/codex-host/qa-2026-12-01/web-dashboard-cleanup-1440.png)
**Large-text follow-up:** The cold-entry header uses a fixed-size Back chevron with a 48 dp target to leave room for the title. The Android emulator also briefly clipped body text in Your tests immediately after an ADB font-scale change. The settled screen rendered fully.  
**Next check:** Compare the remaining signed-in screens on mobile and desktop. Check TalkBack and iOS for the updated native date control. Changing font size through ADB while the app was open briefly clipped some Home labels. Restarting at 200% rendered them fully. Reproduce through Android Settings on a physical device before diagnosing it as an app defect.

## Navigation

### NAV-001 — Verify exit paths on changed screens

**Status:** Open · route inventory pending  
**Observed / expected:** The owner reported pages without an obvious way back. Specific remaining routes are unverified. Each destination needs a visible way out, including on direct entry.  
**Web account (2026-11-28):** The production build passed walks from Dashboard to Your orders, Your tests, Reports, Daily log and Progress and back via each page’s Back link, plus the header Menu link to Your orders and the footer Account link.  
**Native checkout (2026-11-28):** Cart actions previously used generic Back in some states, which could return to an unrelated screen if checkout was opened from outside the cart. All explicit cart actions now target Cart. The stack router check passed with Cart in history, with unrelated history, and with checkout as the only route. Android 16 confirmed Edit cart and hardware Back from checkout, Back from Kit and Product details, Back from order detail to history and Continue shopping.  
**Account follow-up (2026-11-29):** Chromium and Android 16 verified the return paths through Your tests and Reports. Android Reports now shows Back to Account when opened from Account.  
**Next check:** Verify changed routes as part of their feature checks. Once core journeys are connected, trace customer, account and Admin Hub paths on web and native and save a route map and screenshots at the next [milestone walkthrough](implementation/DEVELOPMENT_AND_REPAIR.md#milestone-walkthroughs). Add exact failing routes here as found.

## Diagnostics and error recovery

### DIAG-001 — Add shared verbose diagnostics controls

**Status:** Open  
**Observed / expected:** The API returns request IDs and has a narrow payment diagnostic flag. Web, Android, iOS and API need a shared way to enable and stop time-limited, redacted tracing.  
**Next check:** Carry request references through shared client errors, then verify a failed request end to end with verbose mode on, off and expired.
