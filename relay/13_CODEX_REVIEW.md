# Relay 13 connected host review

Reviewed [Claude’s source handoff](13_CLAUDE_RESULT.md) against the actual local Next production build, GoTrue, API, PostgreSQL and Expo Go on emulator-5554.

| Check | Observed result |
| --- | --- |
| Workspace | Shared, web and Android typecheck passed. Web and Android lint passed. Next production build passed and Metro bundled Android. |
| Staff access and exits | Signed-out direct editor and a signed-in customer had no checkboxes. The customer could sign out, and the publisher signed in and returned to the editor. An unknown admin path rendered its recovery screen with Back to Admin Hub and Exit Admin Hub. The page carries noindex metadata and responds with HTTP 200 for that recovery view. |
| Connected publishing | Local edits did not change public values before save. A staff save hid the test description independently of the product. A separate save hid the product. A stale submit produced the conflict UI. Applying the edit kept the separate publisher’s change. An exact retry returned the prior committed revision. Both settings were restored to shown. |
| Customer website | On browser focus the published change applied to the open detail page without reload. Test price and kit purchase control remained available. Connected mode ignored a preview hide query. |
| Android | The emulator fetched the same publication, hid each description independently and preserved the purchase controls. On a complete Gut detail walkthrough, the baseline showed its description, and resuming the app after publication hid it while the purchase action and sample report stayed available. The restored product description also appeared after resuming. System Back returned to Explore for both detail pages. |

Both settings were restored to shown at revision 13. The temporary publisher's changes were audited to that account. Its grant was revoked and the API denied it access afterward. Android's original transition scale was restored.

Still pending from the connected pass are simulated lost acknowledgement in the UI, measured timed polling and background suspension, offline cache recovery, TalkBack and a standalone Android build. Claude exercised interruption and polling against fixtures.

## Next slice

Added the publisher-only Tests, Kits and Products inventory read with search, status, and cursor paging. Checked the 401 and 403 boundaries, filters, kit-to-test link and that an unpublished test remained unavailable on the public API even for a publisher. The disposable draft was removed after verification. [Relay 14](14_CLAUDE_TASK.md) adds the three staff pages. The current Kits list projects the pilot’s linked kit offers. Independent kit records and catalogue create/edit/hide/archive are future write slices.
