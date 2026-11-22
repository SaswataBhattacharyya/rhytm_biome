# 37 — AI support chat, human handoff and tickets

[Planning index](00_README.md) · [Customer dashboard](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md) · [Admin Hub](19_WEB_ADMIN_AND_PORTALS.md)

## Customer experience

One Help launcher on web and Android opens a chat where customers can describe a problem in their own words. Keep FAQs, **Talk to a person** and **Raise a ticket** visible without requiring an AI exchange. Guests can ask general questions and raise a ticket using a verified reply channel. Signed-in customers can see their own ticket history and reply from Dashboard → Support. Offer WhatsApp as a separate, user-initiated shortcut to the approved business number.

Accept typing and a microphone option. Show recording and stop/cancel controls, let the customer review or edit the transcript before sending, and keep typing available if microphone access is denied or speech processing fails. Discard raw audio after transcription by default. The first connected support slice can ship with typing while voice is tested separately.

## What the assistant answers

| Question | Source and response |
| --- | --- |
| Products, tests, kit contents, collection, expected turnaround and policies | Retrieve approved, published catalogue pages and FAQs. Link the relevant page and offer options or a clarifying question. |
| Prices, fees and availability | Read current catalogue or quote data from the shared API using the applicable variant and location. Show quote conditions and say when the total is unknown. |
| Microbiology and reports | Use reviewed educational articles and approved sample-report guides for microbe facts, terminology and how to read a report. Link each relevant source. Put report-specific assistance in a later, authenticated release using only fields needed from the customer's own released report. |
| Order or ticket status | Strictly scoped server lookup after sign-in or verified guest access. Show the actual status and a link to the appropriate page. |
| No adequate answer | Say what is missing and offer a person or ticket. Customers can escalate at any point, including after receiving a sourced answer. |

Use retrieval from versioned, approved content and server tools with explicit schemas. Filter by publication, audience and account permissions before retrieving. Prices come from live reads. Private reports and past conversation transcripts stay outside the shared index. Keep support answers read-only. Guide the customer to the relevant screen for any purchase, report or account action. Use reviewed wording for clinical education and urgent concerns. Individual medical advice or clinical interpretation goes to an appropriately qualified channel.

## Human handoff and ticket workflow

Use one durable ticket for the conversation. Let the customer review a short handoff synopsis and choose what to share. Record the ticket before alerting staff. Return an ID and visible state as soon as the ticket is saved.

- **Available staff:** route by topic and approved role to the appropriate queue or assigned person, with a fallback queue for unavailable staff. Show **Waiting for an agent** until an agent accepts. Use authenticated conversation updates for live replies. Reconnect resumes the same conversation by ID.
- **No available staff or no acceptance within the configured window:** keep the ticket queued and switch to asynchronous replies. Display configured support hours or a response estimate only when one exists. Send a generic alert through an enabled channel when staff reply. The app or website shows the conversation after authorization.
- **Admin Hub → Support:** agents set availability and claim/respond to tickets. Leads manage skills/queues, coverage hours, backlog, reassignment and escalation. An agent can request more information, resolve a ticket or reopen it. Keep a ticket timeline with assignment, message delivery and status changes. Define queued, assigned, waiting for customer and resolved states, with history preserved on reopen.
- Use transactional assignment and idempotent ticket and message creation so retries or simultaneous claims preserve one thread and one owner. Keep staff alerts retryable and outside the transaction through the existing outbox pattern. Add authorization, audit, rate limiting, retention and deletion handling before enabling live traffic.

## Support analytics and knowledge improvements

Store a short synopsis per support case, including AI-only cases where an answer was given or feedback was received, subject to the published retention policy. Keep a restricted operational synopsis with the case, and derive a separate, de-identified analytics record. Use structured fields for topic, approved content references, knowledge gap, escalation reason, outcome, feedback, first-response time and resolution time. Exclude raw chat, audio, identifiers, order numbers and report values from analytics. Keep unanswered questions, customer-confirmed resolutions and escalations distinguishable.

Show aggregate demand, unresolved topics, AI answer feedback, human handoff rate and response times in Admin Hub. Use recurring gaps to draft FAQ or catalogue improvements for editorial or clinical review before publication. Keep synopsis access scoped and deletions traceable. Customer chat and analytics do not feed the knowledge base automatically.

## Delivery and owner review

1. **B4/F14 support foundation:** Codex defines the support API, ticket storage, staff roles, guest verification and queue/delivery rules. Claude builds the customer chat shell, FAQ, tickets and agent inbox against the shared typed contract. Exercise text entry, queues, asynchronous replies and Dashboard → Support with synthetic data.
2. **B4 support assistant:** connect approved public knowledge and live catalogue reads, then add speech input and in-app live replies when staffing and provider arrangements are ready. Verify source links, price changes, no-answer fallback, human escalation, queue recovery, duplicate prevention, account isolation and de-identified analytics. Keep normal Support available when the assistant is down or disabled.
3. **Later report-aware support:** extend only after authorized report release, clinical review and private-data controls are in place. Verify that no guest, other customer or ordinary support agent can retrieve private report context. Owner reviews a grounded catalogue answer, an insufficient answer escalated to human support, an outside-hours ticket, and the resulting aggregate analytics record.

Codex owns backend contracts, migrations, retrieval, routing and verification. Claude owns web and Android interfaces, including the web agent inbox. Relay 07 remains the first catalogue slice. Support staffing, business hours, reply channels and the WhatsApp destination are rollout inputs.
