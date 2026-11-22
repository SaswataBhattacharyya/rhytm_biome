# D0 fixture expectations — interface semantics only

Codex-prepared agreement for the design lab. This is not a finalized API or generated client. Production types and transport come from the validated per-slice OpenAPI contract later.

| Specimen | Minimum observable states | Truthful behavior |
|---|---|---|
| Home | first visit; pending test action; loading; partial failure | One primary next action; unavailable sections explain/retry; no invented measured health score |
| Log | empty; partial; entered; demo acknowledgement; offline/pending; conflict | Missing differs from absent symptoms; do not claim server save. Demo persistence, if present, is explicitly local/synthetic. No actual health data |
| Reports | no reports; processing/review; unavailable/error; optional synthetic layout | Drafts have no released result link. Show measured versus self-reported distinction. No generated clinical interpretation or patient PDF |
| Progress/service entry | no data; login-required/demo destination | No fake 0% or derived microbiome score; preserve navigation intent |
| Preferences | Light/Dark/System; Pause; reduced motion | Mode changes preserve navigation, scroll and organism identity; no health data needed |

Use obvious IDs such as `demo_user_01`, static disclosed example dates and fictional display name “Demo account”. No emails/phone numbers that might belong to a person. No paid transaction, real kit barcode, precise address or actual specimen data. Add new states only where needed to demonstrate the agreed component behavior; do not expand into every screen.

Log entry feedback must distinguish “recorded in this demo” from backend-confirmed persistence. A network failure fixture cannot claim durable outbox encryption. Screenshot the state explicitly; implementation proof comes at M2.
