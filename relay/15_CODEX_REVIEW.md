# Relay 15 — production web review

Codex verified the source on Next 15.5.29 with the local PostgreSQL-backed catalogue API. The production preview is on [3213](http://localhost:3213/) and uses API 3214 and Auth 55433.

| Check | Result |
| --- | --- |
| Production build, workspace typecheck and lint | Passed. Workspace checks include the shared, web and Android code. |
| Public pages with JavaScript disabled | Home, Tests, Products, the connected Gut test and the connected storage pouch rendered their headings and expected links at 390 and 1440 px. No horizontal overflow in those checks. |
| Search controls | Unknown product returned a real 404. Account, Orders, Admin, Cart, Checkout, Sign in and the preview test had `noindex` and no canonical. Preview robots disallowed crawling and the sitemap contained no public URLs. Production indexing remains off. |
| Navigation | 54 direct-entry exit checks passed at the two widths, browser Back returned to Tests and Products, and connected Daily log and Your orders returned to Dashboard. |
| Chromium Home at 390 px | Cold load transferred 176,126 bytes of same-origin JavaScript with reduced motion and 196,084 bytes with motion. After reload, the same JS resources transferred zero bytes from the server in both cases. These figures cover the observed JS requests through network idle, including headers on cold load. |
| Magnifying-glass downloads | Three dynamic scene chunks loaded on motion-enabled Home. Zero loaded on reduced-motion Home, Tests, Products, product detail, Checkout or Admin. |
| Fonts | WOFF2 checksums match Claude's recorded conversion, and Chromium loaded the production web experience. The glyph and font-table comparison comes from Claude's conversion evidence. Distribution review remains open. |

This was a loopback Chromium run and does not measure launch traffic, field Core Web Vitals, actual search indexing, or real-device Android download and startup. AI support and the mobile performance pass remain separate planned work.

## Relay 16 API

The local migration and OpenAPI add publisher-only GET and PUT for an existing Test or Product's copy. It saves the title and description together, checks the base revision and records the prior and saved versions. Published records continue to serve through the public catalogue. Unpublished ones remain private.

The connected local check used temporary synthetic records and a publisher account and removed them afterward. It verified 401, 403, 404 and 422 responses, private caching headers, exact concurrent replay, mismatched key and stale revision rejection, one winner for simultaneous different edits, audit rows, preserved non-copy fields and public isolation. The general PostgreSQL integration suite and generated client drift check passed. [Relay 16 frontend task](16_CLAUDE_TASK.md)
