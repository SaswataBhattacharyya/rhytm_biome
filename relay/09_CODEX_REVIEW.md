# Relay 09 — Host review

Verified on 21 November 2026 with the local synthetic PostgreSQL and GoTrue services. Web and Android now share API port 3211 in the preview. The web URL is http://localhost:3210 and the emulator uses Metro on 8092.

| Check | Host result |
| --- | --- |
| Shared, web and Android TypeScript, web and Android lint, Next production build | Pass |
| Connected Chromium at 390 px | Loaded original synthetic kit art, signed in from the kit detail, returned to the matching confirmation, sent zero writes before confirmation and exactly one after it. The resulting cart showed the line and subtotal, with no horizontal overflow. |
| Connected emulator-5554 | Opened the Cart over Metro. The same account displayed the kit added in Chromium, with quantity, subtotal, and named quantity controls in the accessibility hierarchy. |
| PostgreSQL and API regression suite | Passed both suites, including cart persistence, duplicate retries, concurrent revisions, unavailable SKU, and separate account access. Delivery eligibility and quote tests passed. |
| Running API with both pilot accounts | Delivered a quote for the sample PIN, replayed it on identical retry and denied access from the other account. |

Claude's fixture evidence remains in [the source handoff](09_CLAUDE_RESULT.md). The host review did not exercise the Android sign-in return, 200% text or TalkBack, or the stale-edit prompt across two live screens. Google and password reset are still reviewer fixtures pending provider setup. The synthetic kit image uses the client fallback until catalogue media is supplied. Relay 10 moves delivery eligibility and price changes into checkout.

Owner walkthrough at [Tests](http://localhost:3210/tests). Open the kit, choose Add to cart, sign in with the existing synthetic account if prompted, then confirm once. Open [Cart](http://localhost:3210/cart) in the same tab. On the emulator, use the cart icon with the same account to see the shared cart. The current UI ends at review.

Next [Relay 10](10_CLAUDE_TASK.md).
