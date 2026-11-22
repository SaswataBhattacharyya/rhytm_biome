# Relay 10 host review — 21 November 2026

The checkout review ran against the local PostgreSQL-backed API and synthetic authentication service. Workspace typecheck and lint, the connected Next production build, and the generated contract drift check passed.

- **Connected Chromium, 390 px, dark.** Signed in with a synthetic account and followed Cart → Continue to delivery. The server rejected PIN `110001` and accepted the sample address at PIN `560001` with a three-day estimate. Requested a server quote and verified ₹99 delivery, Review complete and no horizontal overflow.
- **Connected Android, emulator-5554.** In Expo Go, opened the same account’s cart, selected the sample address and requested a quote. Confirmed ₹2,499 subtotal, ₹99 delivery and ₹2,598 total. Review complete was visible after scrolling. Android Back returned to Cart.
- **Remaining device checks.** TalkBack and 200% Android text are unverified for checkout. Android ran via Expo Go. No standalone APK was built. The homepage microscope was outside this connected walkthrough.

## Next slice

The [sandbox orders API](../apps/api/README.md#sandbox-orders) and generated contract are available locally. PostgreSQL integration checks passed for concurrent confirmation, retry after expiry, expired unaccepted quotes, stale revisions, atomic cart clearing and isolation between accounts. The checkout UI still ends at Review complete. The [Relay 11 frontend task](11_CLAUDE_TASK.md) adds explicit sandbox order confirmation and account history. Existing quotes from before the migration need refreshing before order placement. Saved addresses, sandbox payment and fulfillment are later slices.
