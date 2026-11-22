# Relay 11 connected host review

Reviewed Claude's [source handoff](11_CLAUDE_RESULT.md) against the local synthetic pilot. This review used the local Auth service, API and PostgreSQL. Payment and fulfillment remain outside this slice.

| Check | Observed result |
| --- | --- |
| Build | Workspace typecheck, lint and Next production build passed. Mobile typecheck and lint passed again after the return-path fixes. |
| Database | Both PostgreSQL integration tests passed, including protected synthetic commerce, duplicate order replay and account isolation. |
| Website at 390 px | Checkout returned to Cart. A fresh quote was placed through the real sandbox API, which returned HTTP 201. The confirmation showed Payment pending. History opened the order and browser Back returned to history. No horizontal overflow. |
| Website at 1440 px | A direct order link returned to the requested order after sign-in. A second synthetic account could not access the order and could return to its own history. |
| Guest website | A direct order detail URL showed a Your orders link and returned to history without sign-in. |
| Android connected history | The order placed in Chromium appeared in the same account in Expo Go. History opened its detail, All your orders returned to the list, and system Back from a reopened detail returned to the list. |
| Android connected placement | Added the sample kit, opened Cart and Checkout, selected the sample address, obtained a price, and placed a sandbox order. The confirmation recorded the order and All your orders returned to history, where it showed Payment pending. |
| Android cold links | Android system Back from Your orders opened Profile and display. An unavailable order returned to Your orders through the visible link. Android system Back from checkout opened Cart. |

Fixed the web order-detail fallback so its history link remains visible for guests and when the orders service is unavailable. On Android, added the route segment used by the native Back fallback and made All your orders target the history route explicitly.

The local review did not cover a standalone Android build, TalkBack or 200% Android text. See the [navigation inventory](NAVIGATION_REVIEW.md) for the previous route checks. [Relay 12](12_CLAUDE_TASK.md) is ready for Claude.
