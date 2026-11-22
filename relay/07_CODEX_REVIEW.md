# Relay 07 — Connected catalogue walkthrough

**Status: READY FOR CATALOGUE REVIEW.** The local synthetic pilot serves one test and one product through the shared API. This is the first B2/F04 slice on the way to M3.

## Integration

- Added the four published catalogue reads from the existing OpenAPI, using a local PostgreSQL migration and an idempotent seed based on the checked-in sample fixture. The API role has read-only access to published entries. The session guard still protects account routes. Regenerated the client and replaced copied catalogue item types with aliases to the generated schema.
- Web and Android use the connected API by default in the running previews. The gallery scenario still uses the labelled synthetic review media. The default product deliberately has no image so the brand fallback can be reviewed.
- Next.js returns HTTP 404 for a definitively missing connected detail. A transient API failure leaves the normal retry state available. Fixture review scenarios keep their client-side unavailable state.
- Optional descriptions remain independently switchable for review. Kit contents, collection/return, turnaround, sample-report links, approved product content, publishing controls and checkout remain follow-on work.

## Host checks

| Check | Result |
| --- | --- |
| API build, existing daily API tests, generated contract freshness | Passed |
| Four public methods, exact seed payloads, draft omission, unknown detail, cursor, invalid limit, private route still 401 and browser CORS | Passed against local PostgreSQL and API. Temporary publication-check rows were removed. |
| Shared, web and Android typecheck and lint, connected Next production build | Passed. Next reported the existing two-lockfile workspace-root warning. |
| Production web at 390 and 1440 pixels, both themes | Passed. Verified lists, detail prices, disabled Large option, brand fallback, direct links, HTTP 404, Back and no horizontal overflow. |
| Web interactions | Passed. Verified independent description hiding, a failed connected request recovered with Try again, hover start/stop, keyboard detail and gallery navigation, reduced-motion suppression and homepage entry. The WebGL scene initialized with 80 organisms and responded to scroll in software-rendered Chromium. |
| TalkBack on emulator | Opened the kit with TalkBack active and observed focus on the detail Back control. Spoken output remains a manual check. |
| Android emulator at 100% and 200% system text | Passed. Connected Tests and Products loaded, list/detail and hardware Back worked, and both prices and the unavailable variant were present in the accessibility tree. At 200%, the size choices were reachable by scrolling. The two reviewer switches each hid only their own description. Reviewer mode and font scale were restored. |

[Host screenshots](../design-lab/evidence/codex-host/relay07/) · [Claude source report](07_CLAUDE_RESULT.md) · [API setup](../apps/api/README.md)

## Owner review

1. Open [Tests](http://localhost:3210/tests) and choose **Gut microbiome kit**. Check that the price (₹2,499), specimen and eligibility are easy to find. The preview label identifies the test and price as samples.
2. Open [Products](http://localhost:3210/products) and choose **Sample storage pouch**. The small pouch shows ₹199 and Large is disabled. On [Gallery preview](http://localhost:3210/products?catalog=gallery), hover over **Gallery preview pouch (synthetic)** briefly and move away. The image should start cycling and return to the cover when you leave. Open the detail to try its manual controls.
3. On the emulator, tap **Explore → Tests** or **Explore → Products**. Open either item and press Android Back. You should return to the section you were browsing. Tell us if the list feels too dense or any decision-making detail is hard to find.

No account or payment is needed for this review. Run the connected web and Android builds with the documented environment variables if a preview has stopped. The next implementation slice is the sandbox purchase flow. Codex defines the cart, order and sandbox payment contract before the next frontend relay.
