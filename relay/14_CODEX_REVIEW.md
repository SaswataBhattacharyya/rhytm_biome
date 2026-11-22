# Relay 14 — Connected host review

Reviewed on 22 November 2026 against the production Next build at http://localhost:3213 and the synthetic loopback API with PostgreSQL.

| Check | Observed |
| --- | --- |
| Staff access | The live API returned 401 without sign-in and 403 for a customer. Chromium showed the signed-out and denied views with zero rows. A temporary publisher signed in and returned to the requested Products page. The route carried noindex. |
| Inventory | Tests and linked Kits showed the real synthetic Gut entries. The two inventory pages fit a 390 px browser viewport. |
| Paging and filtering | Connected Products displayed 25 of 26 temporary unpublished drafts, then all 26 unique rows after Load more and focused the first new row. Server-side search found just the specified draft. The filter remained in the URL and was restored by browser Back. A public request for the draft returned 404. |
| Return paths | The staff user returned to Admin Hub from inventory, reopened filtered Products with browser Back, and used Exit Admin Hub to return Home. |
| Build | The production web build, workspace typecheck and lint passed. The two API tests passed with local PostgreSQL enabled. Relay 14 changes staff web pages and shared inventory logic. Android was outside this connected browser pass. |

The temporary drafts, publisher grant and synthetic account were removed after the check. The linked Kits inventory remains read-only. The next relay prioritizes public web performance and search. Record editing, independent kits and publication controls remain Admin Hub follow-ons.
