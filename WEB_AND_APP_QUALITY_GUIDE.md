# Web and app quality guide

Use this guide when building or repairing a web, desktop, or mobile app and when checking a release candidate. Test the actual product through its normal entry points. Apply the checks that match the current change and the platforms the project supports.

## 1. Define the journey before changing it

- Name the user's task, entry point, expected result, and next action. Identify the affected routes, roles, shared components, API operations, and persisted state.
- Start with the project's own instructions, conventions, components, and test tools. Reuse the design system. Keep the primary task prominent, keep optional content out of the way, and preserve existing workflows outside the change.
- Decide how the flow handles loading, empty data, pending work, interruption, success, and failure. Preserve a recoverable draft or operation reference. A user should be able to tell whether something is saved, pending, or needs attention.

## 2. Walk every destination and its exit

At a milestone, map the routes and screens in scope. Walk them through the real UI. For each reachable destination, record the normal entry, direct link or cold start where supported, allowed role, expected result, and visible exit.

| Check | What to verify |
| --- | --- |
| Back, Close, Cancel, and return links | Each screen, modal, sheet, and error state has a visible way out. Browser Back, Android system Back, and supported native gestures return to the expected screen. |
| Direct links and denied states | A cold entry without history has a sensible fallback destination. Unknown, expired, signed-out, or denied links offer an exit or a recovery action. |
| Multi-step journeys | Cancel and Back preserve safe state such as filters, selections, scroll position, or drafts. Sign-in and external flows return to the intended page where appropriate. |
| Focus and navigation | Keyboard focus is visible. Closing a dialog returns focus to its trigger or a logical fallback. The keyboard and safe areas leave the primary action reachable. |

**Route map format** — Entry → destination → expected next step → visible exit → system Back result → evidence or gap.

## 3. Check interaction, accessibility, and performance

- Test representative narrow and wide layouts, supported themes, zoom or larger text, keyboard-only use, screen readers, and reduced motion. Check important controls during loading and failure too. Use browser automation for repeatable journeys and device or simulator checks for platform behavior.
- Keep ordinary web text selectable and copyable. Reserve editable semantics for inputs and editors. If a caret appears in static text, reproduce it in a clean browser session and check Caret Browsing before editing the site.
- Aim for at least 48 × 48 dp on Android and 44 × 44 pt on iOS. Check icon buttons, chips, rows, and custom controls. Use a larger hit area where the icon itself needs to stay compact. Leave enough space between controls.
- Give work in progress a specific label, such as “Exporting video.” Announce meaningful state changes to assistive technology. Stop decorative animation when work ends or the component goes away, and respect reduced motion. For long-running jobs, expose the available cancel, retry, or return action.
- Measure the affected paths in a production build. Compare startup, input responsiveness, scrolling, and download or transfer size against a baseline. Test a slower supported device and constrained network where possible. Defer optional assets and work, cache safely, and verify the effect of each major optimization.

## 4. Test failures where they happen

Use synthetic accounts and data, local test services, and staging provider sandboxes. Simulate failures deliberately. Assert both what the user sees and what the backend or job store actually records.

| Simulate | Expected result |
| --- | --- |
| Slow network, offline entry, or a disconnect during a request | Keep available content and drafts. Show a contextual status, a useful timeout or recovery action, and a visible exit. Reconnect safely without repeating completed work. |
| Double-click, lost response after commit, or simultaneous requests | Retrying an uncertain mutation reuses its operation ID or idempotency key. One durable effect occurs. Same-key requests with different payloads are rejected where supported. |
| A stale edit from another tab or device | Load the latest revision, preserve the draft where safe, and explain what the user needs to review. Protect server-owned state from silent overwrites. |
| Reload, tab close, app restart, backgrounding, or expiring sign-in | Restore eligible work with the right account and operation reference. Keep unconfirmed writes visibly pending. Verify sign-out and account switching do not reveal another account's data. |
| Invalid input, denied access, rate limit, outage, or malformed response | Show an actionable message and a safe request reference when available. Bound automatic retries and follow server retry guidance. Enforce permissions on the server. |
| External provider failure, delayed callback, or duplicate event | Verify provider state before showing success. Resume or reconcile the same operation. Verify signed events and handle out-of-order or duplicate notifications without repeating effects. |
| Long-running imports, renders, exports, or uploads, if present | Test unsupported or missing input, interruption, cancellation, worker failure, and a lost response after completion. Protect source media and completed output. Make the latest result and recovery action clear, and verify abandoned temporary files are cleaned up. |
| Commerce or payments, if present | Recheck price and availability before commitment. Test declines, cancellation, ambiguous payment, and duplicate confirmations. Reconcile the same order before allowing another attempt to charge it. |

## 5. Keep API and diagnostics useful

- Put shared permissions, validation, and authoritative state transitions behind a documented, typed API. Reuse the contract across clients. Keep presentation state local. Use transactions and idempotency for consequential writes, and check compatibility with supported older clients before breaking API or schema changes.
- Keep basic redacted error reporting active. Where diagnostics are available, give authorized operators an on/off control for temporary verbose reporting with automatic expiry. Correlate errors across client, API, and worker with a safe reference. Record operation, build, phase, result, retry, and timing as relevant.
- Keep passwords, tokens, OTPs, payment data, private project or media contents, and sensitive identifiers out of logs, screenshots, and test fixtures. Test redaction and expiry. Retest the journey with verbose mode off.
- Show a clear problem and next action to the user. Preserve detailed, redacted context for operators. For stored data that matters, verify backups by restoring into a disposable environment.

## 6. Test, diagnose, repair, retest

1. **Capture.** Keep a shared repair list. Record the build, platform, route, exact steps, expected and observed behavior, impact, and safe evidence. Plain-language owner reports are enough to start.
2. **Group and prioritize.** Group by journey or shared component. Fix blocked journeys, privacy and security defects, data loss, and duplicate consequential actions promptly. Batch related lower-impact and cosmetic issues.
3. **Reproduce and diagnose.** Reproduce on the smallest useful setup with synthetic data. Use the browser console and network inspector, native logs, and request or job references to identify the failing boundary. Record whether the failure was reproduced.
4. **Repair and retest.** Fix the supported cause. Rerun the original reproduction and the adjacent flows that share the changed code. Record concrete results and follow up on any gaps.
5. **Close with evidence.** Mark a defect fixed after verifying the reported behavior. Reopen recurring issues under the existing record when the evidence matches.

## 7. Review at a cadence that preserves progress

- **During development**, run targeted checks for the flow being changed and the adjacent flows most likely to regress.
- **At major milestones and before release**, walk the core journeys end to end. Update the route map and save representative screenshots or short recordings for key screens, failures, and transitions. Note the build, environment, device or viewport, and reproduction steps.
- **Ask for owner review less often**, once a complete journey is ready to judge or a release decision needs it. Give a starting screen, short steps, and the expected results.
- **Batch low-impact repairs least often**, around related feedback or a release pass. Address urgent defects as they surface.

## Completion record

List the build and environment, the journeys checked, results and evidence, fixes made, and any untested paths or blockers. Distinguish source checks, fixture runs, connected integration, and actual device or browser runs. A passing build verifies compilation or bundling. Release verification also needs the supported runtime and distribution paths.

For mobile releases, verify signed builds installed through the planned distribution channel, including a signed Android App Bundle through Google Play testing when applicable. For web releases, check the production build against staging in the supported browsers, including mobile Safari where supported. Verify upgrade behavior and data compatibility when existing installs or stored projects are affected.
