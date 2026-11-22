# 06 — AI assistant, daily logging and notification system

[Planning index](00_README.md) · [Content contracts](03_CONTENT_MODELS_AND_JSON_CONTRACTS.md)

The customer-facing Help chat has its own read-only support scope, staff handoff and ticket lifecycle in [37](37_SUPPORT_CHAT_AND_TICKETS.md).

## 1. Assistant design

The assistant is a text and voice interface to the same app features, not a parallel system with its own commercial or clinical records. It may explain approved content, navigate to screens, retrieve authorized status and propose structured actions.

```mermaid
flowchart TD
    U[Text or microphone] --> T[Transcript / user correction]
    T --> I[Intent and context]
    I --> A{Intent type}
    A --> E[Explain or retrieve authorized data]
    A --> N[Navigate to allowlisted screen]
    A --> W[Draft structured action]
    W --> V[Backend validation and authorization]
    V --> C{Confirmation required?}
    C -- Yes --> R[Show action summary and confirm]
    C -- No --> X[Execute scoped action]
    R -- Confirm --> X
    R -- Cancel --> Z[Discard proposal]
    X --> S[Return actual backend result and audit]
```

| Intent | Tool/action and outcome |
|---|---|
| Book a test | Search catalog → choose test/package → eligibility → cart → checkout |
| Book a test, user has paid | Open corresponding assigned questionnaire; ask one question at a time |
| Where is my kit/order? | Retrieve verified tracking timeline |
| Explain my report | Retrieve released report using user scope; explain findings and limitations |
| I took my prebiotic | Resolve routine item and scheduled dose; draft or save per confirmed interaction policy |
| I feel bloated | Open relevant symptom log, ask severity/date if necessary |
| Reorder my usual product | Identify past SKU; add to cart; quote and review before purchase |
| Remind me | Propose schedule and channel, save after user review |
| How was my month? | Retrieve trend summaries with missing-data coverage |

Voice flow for booking: user says “book me a test” → assistant clarifies gut/skin/vaginal if unclear → explains selected test → checks eligibility, address and quote → user completes approved payment UI → verified payment creates test assignment → assistant opens assigned questionnaire → asks visible questions from its pinned definition → validates each answer, reads back uncertain answers → user reviews and submits. If payment is pending, keep the questionnaire unavailable unless explicitly allowed by policy. Users can switch between voice and manual forms without losing the draft.

## 2. Action contract and safeguards

```json
{
  "action_id": "act_demo_001",
  "type": "questionnaire.record_draft_answer",
  "arguments": {"assignment_id": "qa_demo_001", "question_id": "q_bloating", "value": "yes", "expected_revision": 2},
  "status": "proposed",
  "confirmation_required": true,
  "expires_at": "2026-11-17T16:10:00Z"
}
```

The server creates the action ID, validates its typed arguments against an allowlist and binds it to the authenticated session. The model cannot execute arbitrary URLs, database queries, payment callbacks or admin operations. Use short-lived confirmations with exact action summary, idempotency and server-side ownership checks. Never silently submit questionnaires, consent, purchases, payment, cancellations or sensitive profile changes. Cart creation and other reversible actions may have simpler confirmation UX. For sensitive logging, show the interpreted date and answer for correction; never infer a dose was taken from a dismissed notification.

Respect microphone permission, visible recording state and stop/cancel. Confirm uncertain speech, ambiguous days/units, item names and negation; support manual fallback and accessibility. Minimize audio retention, restrict transcript access, document AI vendor processing and do not send entire health histories when only a field is needed. Treat catalog/report text as data, not instructions to the assistant. Clinical AI responses should distinguish general education from individual findings, avoid diagnosis or unsupported treatment claims, and direct urgent health concerns to appropriate professional/emergency care. No health records sent to advertising services.

## 3. Daily log: configurable and optional

| Module | Example fields |
|---|---|
| Wellbeing | Mood/overall feeling 1–5, energy, optional notes |
| Supplement routine | Per scheduled dose: taken / not taken / skipped / unknown |
| Gut | Bloating 0–3, bowel frequency, stool form, optional discomfort |
| Skin | Relevant acne, dryness, irritation severity |
| Vaginal | Opt-in relevant symptoms; clinically approved questions and privacy-sensitive UI |
| Lifestyle | Sleep, stress, diet or activity as optional modules |

Users can add a purchased product to a routine or create a manual routine. Store active start/end dates, timezone, schedule and user-entered instructions; do not automatically prescribe dosage. A day can be not started, in progress, completed, or missed. Store `local_date` separately from actual `recorded_at`; retrospective entries are visibly marked. Store historical scheduled doses so editing today's routine does not rewrite previous expectations. Missing observations remain null/absent, distinct from no symptoms or no dose taken. Keep versioning and edit history. Provide one-tap “not today” / snooze / change reminder controls.

```mermaid
flowchart TD
    A[Scheduled daily reminder] --> B{Log completed today?}
    B -- Yes --> C[No further reminder]
    B -- No --> D[Send preferred-channel prompt]
    D --> E{Completed before follow-up?}
    E -- Yes --> C
    E -- No --> F{Follow-up enabled and within quiet hours policy?}
    F -- Yes --> G[One configured follow-up]
    F -- No --> H[Leave in app to-do]
    G --> H
    H --> I[After local day ends: mark missing if incomplete]
    I --> J[Optional backfill from calendar]
```

Proposed defaults: user picks time, at most one follow-up per day, quiet hours and snooze, no forced backfill; keep an optional recent-missed-days card without shaming. User can disable any reminder. Handle travel/timezone changes, duplicate jobs and completion races.

## 4. Health trends (dedicated Progress page)

- Daily/weekly/monthly line charts for comparable metrics, gaps for missing records; daily values linked back to editable entries.
- Adherence = taken scheduled doses / recorded scheduled doses, with separate recorded coverage = recorded scheduled doses / expected scheduled doses. Show skipped/unknown as separate categories; define denominator policy and label clearly. Example: 5 taken of 6 known dose outcomes, 8 doses expected → adherence 83% among known outcomes, coverage 75%; the two missing doses are not classified as taken or missed. Treat unknown as missing in this metric.
- Symptom frequency shows number of logged symptomatic days over days with a known observation, with coverage. No imputation or unsupported causal attribution to supplements.
- Compare microbiome tests only when scientifically comparable; daily symptom logs are not microbiome measurements.

## 5. Notification architecture

```mermaid
flowchart LR
    E[Domain event or reminder schedule] --> O[Notification outbox]
    O --> P[Preferences, consent and state check]
    P --> T[Approved template and locale]
    T --> I[In-app inbox]
    T --> B[Push adapter]
    T --> W[WhatsApp adapter]
    B --> L[Delivery attempt tracking]
    W --> L
```

| Event | In-app | Push | WhatsApp (opt-in and approved) |
|---|---|---|---|
| Booking/order confirmation | Yes | Yes | Yes |
| Questionnaire pending | Yes | Optional | Optional, generic |
| Kit/product dispatch and delivery | Yes | Yes | Yes |
| Sample received / test update | Yes | Optional | Optional, generic |
| Report ready | Yes | Yes, generic | Yes, generic |
| Daily log / missed log | Yes | Configurable | Off by default; proposed in-app/push only |
| Supplement reminders | Yes | Configurable | Optional later |
| Product replenishment/marketing | Optional | Opt-in | Separate marketing consent |

Transactional updates, wellness reminders and marketing have independent preference categories. WhatsApp message example: “You have a new update in Rhythm Biome. Open the app to view it securely.” Use authenticated, allowlisted deep links and no test type, symptom, diagnosis or report details on lock-screen/WhatsApp by default. Templates and delivery policies require provider approval as applicable. Store consent source/version/time, delivery attempts, dedupe keys, retries and failure handling. Re-check preferences and completion at send time. Opt-out takes effect for future sends; essential in-app order records remain visible. Never use health logs or assistant transcripts for advertising targeting.

## 6. Phone-first notifications and calendar
Use Expo Notifications with a server scheduler/outbox and device registration. In-app inbox + push are primary; WhatsApp remains opt-in and optional for updates. A local reminder can be used for offline resilience with a single owner/dedupe policy; it cannot reliably know about cross-device completion until synced. Avoid double scheduling. Calendar adds user-controlled generic events, never symptom or diagnosis text by default. Start with OS calendar UI / .ics export; optional OAuth sync later. See [13](13_MAPS_TRACKING_AND_CALENDAR.md).

The Progress page is available from launch with logging status, adherence, symptoms and approved report comparisons where evidence exists. See [12](12_USER_ANALYTICS_AND_PROGRESS.md). Future image attachments remain hidden and unavailable until backend and privacy gates pass; no camera permissions requested during initial onboarding. See [14](14_PROFESSIONAL_SUPPORT_AND_HEALTH_MEDIA.md).


## v0.3 implementation note
v0.3: assistant after stable manual flows; server-side typed tools, explicit confirmation, on-device log/draft, generic push first, WhatsApp opt-in. Provider details [20](20_INDIA_PROVIDER_INTEGRATIONS.md).
