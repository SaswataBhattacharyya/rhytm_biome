# Relay 16 connected review

The Admin Hub lets authorized staff edit Test and Product copy. Codex owns implementation and verification from this point. Claude is available for focused visual design.

- Production Chromium against the local API passed staff sign-in return, filtered inventory Back, editor access, a concurrent edit, explicit conflict review, public read after save, and return links for unsupported editor routes. The editor was also checked at 390 px.
- The editor preserves conflict review across Back and reopen. Save retries reuse the pending request after an uncertain response. The API and editor count Unicode code points consistently. The live API accepted 120 emoji in a title and 1,200 in a description and rejected a 121-character title.
- Checkout now rechecks item availability before creating an order. Chromium showed the unavailable notice and returned to the existing cart via **Edit cart**. PostgreSQL confirmed that hiding after a quote blocks placement, restoring allows placement, and hiding after purchase preserves order history and replay.
- Web production build, web/mobile typecheck and lint, API build and tests, generated contract check, and 24 shared checks passed. Android and iOS device checks are pending. No Android emulator was connected.

Production preview runs at [localhost:3217](http://localhost:3217/) (session 67095), API on 3218 (session 96272), Auth on 55433. These checks used local synthetic accounts and records. Work remains local.

Next Codex work is publishing, hiding and restoring existing Tests and Products from the Admin Hub, with catalogue refresh on web and mobile. Independent Kit management follows.
