# Development and repair

Read the relevant checklist when designing, changing, repairing or releasing the website, app or shared API. Use the existing phase plans for feature scope and [implementation status](STATUS.md) for what has shipped or been verified.

## Before changing a flow

- Identify the person's task, where they enter, what success looks like, and where they go next. For a new or changed destination, test the usual path and direct entry, including [Back and a visible exit](../../33_RELAY_AND_USER_REVIEW_GATES.md#navigation-acceptance-for-every-new-or-changed-page).
- Reuse the shared UI components and approved design patterns. Use the supplied reference apps to study density, reach and flow. Preserve Rhythm Biome's own brand and assets. Keep the website's magnifying glass responsive and optional for reduced motion. Keep the app compact with the next action prominent.
- Design loading, empty, offline, pending, success and error states where applicable. Preserve drafts on recoverable failures. Keep the keyboard and safe areas clear of primary actions. Verify large text, screen readers and reduced motion on the affected platforms.
- Keep ordinary web text selectable and copyable. Keep editable semantics on actual editors and inputs and visible focus on controls. If static text shows a blinking caret, reproduce in a clean browser with Caret Browsing off before changing the site.
- Give native controls a target of at least 48 × 48 in platform layout units and space between adjacent targets. Check custom buttons, icon controls, rows, links and chips as well as shared controls. Use padding or a larger hit area where the visual can stay compact.

## Shared API and diagnostics

- Use the [typed API](../../17_API_CONTRACT_AND_PLUGIN_ARCHITECTURE.md) for shared data and rules. The server owns authorization, publication, stock, prices, payments and report access. Reuse contracts and adapters across web and app. Keep view state and ordinary interactions local, and cache public assets and approved account data according to their own policies.
- Check permissions, validate inputs, and enforce critical state transitions at the server. Test duplicate submissions, lost responses and stale updates where relevant. Use transactional writes and idempotency for operations such as saving a check-in or placing an order. Recheck checkout totals and availability. Show a queued edit as pending until confirmed. Keep the API and database compatible with supported installed app versions and verify backup restoration in a disposable environment.
- **Debug On/Off is a shared requirement for web, Android, iOS and API.** Keep basic redacted error reporting active with verbose mode off. Use temporary, staff-authorized verbose diagnostics with automatic expiry and a manual off control. Correlate client and server events with a request reference and record the operation, build, status, retry and timing as appropriate. Keep passwords, OTPs, tokens, personal health data, report contents and payment details out of logs in both modes.
- Tell the customer what happened and what they can do next. Offer a copyable reference when available. Check that verbose mode enables and expires as intended and that sensitive data stays out of output. Check actual coverage against the [repair list](../ISSUES.md#diagnostics-and-error-recovery).

## Failure scenarios for functional changes

Select scenarios that affect the journey being built. Use automated tests for state transitions and repeat the cross-platform journeys at milestone reviews. Simulate provider faults and assert the durable database outcome as well as the customer message.

| Simulate | Expected outcome |
| --- | --- |
| Slow connection, intermittent connection, offline at entry or disconnect during a request | Preserve available content and edits. Use a contextual status such as “Checking payment.” On timeout, offer a next action or a return path. Resume safe work on reconnect. |
| Server accepted a write but the response was lost, double tap, or concurrent edit on another device | Retrying the same operation uses the same key and payload. Only one write commits. Load the latest revision for a conflict and preserve the customer's draft where appropriate. |
| App backgrounded or killed, browser reload, tab closed, or sign-in expires mid-flow | Resume an unresolved operation using its existing identity after account verification. Android offline check-ins stay pending until sync is confirmed. Keep local data scoped to its account and clear it on sign-out. |
| Validation, expired auth, permission error, rate limit, server outage, or malformed response | Give a corrective action or re-authentication for permanent errors. Bound automatic retries for transient errors and respect a retry interval provided by the API. Keep a redacted request reference for support. |
| Checkout price, address or stock changes before submission | Refresh price and eligibility and get confirmation where needed. Keep the cart usable and allow removal. Race two buyers for the last unit. |
| Payment declined, customer exits the provider page, confirmation times out, or provider shows a partial or late payment | Show the verified state. If the payment outcome is uncertain, offer “Check payment” for the same order. Keep checkout and payment online and preserve the order reference. Keep stock allocated while payment is unresolved. |
| Signed payment webhooks arrive twice, out of order, late, or fail to arrive | Verify the signature and match amount, currency and order reference. Handle duplicate events idempotently, preserve confirmed payment state, and reconcile pending orders with the provider. Verify any release or refund happens only once. Run these staging checks before live payments. |
| Loading lasts long enough to need feedback, then succeeds, fails, or is cancelled | Reserve layout space and announce status accessibly. Keep ordinary navigation usable. Stop the animation on completion or when offscreen, provide a still fallback with reduced motion, and avoid indefinite spinners on failures. |

Use existing browser and device tools to simulate slow and interrupted connectivity. Test provider failures with synthetic responses before exercising configured staging. Record specific checks and pending coverage in [implementation status](STATUS.md). [Android offline-first guidance](https://developer.android.com/topic/architecture/data-layer/offline-first) · [HTTP retry semantics](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2) · [Razorpay webhook validation](https://razorpay.com/docs/webhooks/validate-test) · [Razorpay late authorization](https://razorpay.com/docs/webhooks#use-cases) · [W3C status messages](https://www.w3.org/WAI/WCAG21/Understanding/status-messages)

## Test, diagnose, repair, retest

1. **Capture.** Add owner reports, test failures and recurring issues to the [repair list](../ISSUES.md). Accept plain-language reports. Record the platform, page or screen, exact action, expected and observed behavior, build and safe evidence when available.
2. **Group and prioritize.** Group by workflow or shared component. Link related issues without assuming they have the same cause. Prioritize blocked journeys, privacy, lost data and duplicate payments. Keep cosmetic and lower-impact issues for a focused batch when related.
3. **Reproduce and diagnose.** Use synthetic data and enable verbose diagnostics when needed. Use browser DevTools or Playwright for web, Logcat for Android, Xcode or Safari Web Inspector for iOS and Safari, and integration tests for API and database behavior. Follow the request reference across boundaries. Record whether the symptom was reproduced.
4. **Repair and retest.** Fix the shared cause where supported by the evidence. Rerun the original case and the adjacent workflows the change could affect. Include relevant slow network, offline/reconnect, double tap, direct link, Back, deep link and permission checks. Record the actual environment and any check still pending. Retest with verbose mode off.
5. **Review.** Update the issue with the result, evidence and next step. Resolve only after verifying the reported behavior. Reopen recurring issues under the same ID when the match is supported. At the end of a repair batch, summarize what the owner should recheck, including the route, steps and expected result.

Use the relevant design, architecture or debugging skill when the task calls for it, then apply these project checks to the result.

## Milestone walkthroughs

- **Codex checks at major milestones.** During development, verify the flows being changed. Once most core journeys are connected, walk the website and app end to end at major milestones and before release. Record the build and device or browser. Save representative screenshots under `design-lab/evidence/` and link the route map and evidence from [implementation status](STATUS.md).
- **Map how each screen connects.** Record the entry action, destination, expected next step, and a visible Back, Close, or return link. Check browser Back and Android system Back where applicable. Trace direct links, signed-out and denied states, cancelled or failed actions, and returns from sign-in and checkout. Check that transitions stay responsive and that closing a sheet restores the user to the right place. Record uncovered paths separately and add defects to the [repair list](../ISSUES.md#navigation).
- **Owner checks at fewer points.** Ask for a short walkthrough once a full customer journey is ready to judge or near release. Supply a starting screen, exact steps, and expected results. Log feedback as it arrives.
- **Batch non-blocking repairs least often.** Group related feedback once there is enough to fix together or during the pre-release pass. Follow the repair and retest loop above. Fix blockers, security issues, and data-loss or duplicate-payment defects when discovered.

## Release verification

- Use production builds and a staging backend for affected journeys. Compare mobile web in Safari and Chromium and verify device-specific native behavior on Android and iOS. Measure startup, scrolling, input responsiveness, transfer size and actual download size where changes affect them.
- Verify the **signed Android App Bundle** on a Google Play test track. APKs can be used for direct device tests. Recheck production package identity, signing, applicable target SDK and 16 KB native-library compatibility. An Expo export is bundling evidence. Record store installation and device checks separately. Follow the [release and QA plan](../../21_IMPLEMENTATION_AND_QA.md) for the remaining release gates.
