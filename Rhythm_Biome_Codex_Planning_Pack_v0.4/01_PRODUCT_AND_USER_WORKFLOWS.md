# 01 — Product plan and user workflows

[Planning index](00_README.md)

## 1. Product vision

Rhythm Biome helps users **test → understand → improve → monitor → reassess** their microbiome health. It supports people who only want to shop or log symptoms as well as users completing the full testing journey.

| Pillar | Capabilities |
|---|---|
| Discover | Gut, skin and vaginal test kits; individual and combined packages |
| Understand | Digital report pages, charts, historical reports, downloadable PDF |
| Improve | Prebiotics, probiotics, synbiotics and topical products; capsules, sachets, powders, ointments |
| Monitor | Supplement adherence, symptoms, wellbeing and longitudinal trends |
| Assist | Text and voice navigation, booking, form filling, logging and support |
| Engage | In-app, push and opt-in WhatsApp notifications |

## 2. Navigation and screens

See [35](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md) for the public web map, profile dashboard, order history, review prompts and per-section visibility.

Five proposed bottom tabs; Profile moves to a persistent header avatar. AI assistant is a contextual action, not a mandatory overlay.

| Tab | Screens |
|---|---|
| Home | Greeting, today’s log, pending questionnaire, active orders/tests, report ready, wellness plan |
| Explore | Tests, packages, products, category/search/filter, item details, cart, checkout |
| Log | Today, calendar, missed entries, supplement routine, symptom and adherence trends |
| Reports | Report library, report detail pages, historical comparison, PDF, recommendations |
| Progress | Logging coverage, supplement adherence, symptom trends, report comparisons |

Profile (header): account, addresses, orders, tests, receipts, notifications, privacy, support and optional calendar.

Future ad placements, professional support and image uploads are controlled by feature flags and absent when disabled. See [07](07_ADVERTISING_AND_ADVERTISER_PORTAL.md).

```mermaid
flowchart TD
    O[Welcome and onboarding] --> H[Home dashboard]
    H --> E[Explore]
    H --> R[Reports]
    H --> D[Daily log]
    H --> P[Progress]
    H --> A[Profile via header avatar]
    E --> T[Test or package]
    E --> S[Products]
    T --> C[Cart and checkout]
    S --> C
    C --> F[Payment and confirmation]
    F --> Q[Metadata questionnaire for test items]
    F --> G[Order tracking]
    Q --> L[Sample journey and lab analysis]
    L --> R
    R --> W[Wellness plan]
    W --> D
    S --> W
    D --> H
    AI[Text / voice assistant] -.-> E
    AI -.-> Q
    AI -.-> D
    AI -.-> R
    AI -.-> G
```

## 3. Onboarding

Welcome → Google or email/password → minimal profile → optional health interests → consent and channel preferences → dashboard. Web and phone use the same Supabase account. Email codes are used for forgotten passwords. [Sign-in and recovery](35_STOREFRONT_AND_CUSTOMER_ACCOUNT.md#sign-in-and-account-recovery)

Collect only necessary information initially. Relevant test eligibility, age restrictions, consent, delivery serviceability and sample instructions must be surfaced before purchase; longer clinical metadata follows a confirmed test order. Design for returning users, account recovery, consent withdrawal, accessibility and supported languages. Avoid forcing users to disclose vaginal health interests to browse general products.

## 4. Test booking and sample lifecycle

```mermaid
flowchart TD
    A[Browse gut, skin, vaginal tests or package] --> B[Test details, eligibility, serviceability]
    B --> C[Cart, address, price quote]
    C --> D[Payment]
    D --> E{Verified payment?}
    E -- No --> F[Pending / retry / support]
    E -- Yes --> G[Order confirmed; create test instances]
    G --> H[Assign questionnaires]
    G --> I[Dispatch kit]
    H --> J[Review and submit metadata]
    I --> K[Kit delivered, barcode activation]
    J --> L[Sample collection / return instructions]
    K --> L
    L --> M[Pickup or approved return route]
    M --> N[Lab receipt and quality control]
    N --> O{Sample accepted?}
    O -- No --> P[Support / recollect / cancel per policy]
    O -- Yes --> R[Analysis and scientific review]
    R --> S[Publish report]
    S --> T[Report notification and wellness plan]
```

- One commercial order can contain several test instances and products; each test gets its own questionnaire, sample/barcode, status and report unless an approved shared instrument is explicitly configured.
- Metadata can be filled manually or conversationally, with autosave, conditional questions, resume, review and consent. Admin sets versioned forms; the booking pins the assigned version.
- Show independent questionnaire, kit, sample and lab statuses rather than one misleading overall progress bar. The lab defines which missing information blocks processing or publication.
- Account for delayed dispatch, rescheduling, failed pickup, invalid sample, recollection, lost kit, cancellation and refund requests. Recollection links the replacement sample to the original test.

## 5. Product shopping

Browse → product detail (ingredients, dosage/use instructions, claims, safety, pack size, price, availability) → cart → serviceability/quote → payment → order tracking → delivery → optionally add item to the user's supplement routine.

Support distinct SKUs for pack sizes and formats, product images, inventory availability, mixed carts, order history, invoices and support. Cross-sell only approved, clearly labelled recommendations. Do not automatically prescribe, enroll users or create recurring payments.

## 6. Reports

Reports tab → select test/result → overview → findings → microbial composition/diversity → functional insights if validated → wellness recommendations → optional comparison → PDF or Ask AI.

Each test type has configurable, separately versioned report pages. Render only approved scientific metrics and reference ranges; show limitations and units. Historical comparisons require compatible methods and versions. Do not claim causation from changes in symptoms or test scores. Keep scientific results distinguishable from product marketing.

## 7. Daily engagement

Daily reminder → quick wellbeing check → supplement taken/not taken/skipped → relevant symptoms → optional notes → save → dashboard trends and dedicated Progress page. Optional retrospective logging is available in the calendar; missing days remain missing, not automatically filled. Display symptom trends and adherence with coverage denominators; distinguish self-reported logs from measured microbiome results. See [06](06_AI_LOGGING_AND_NOTIFICATIONS.md).

## 8. Notifications and assistance

Test booking, kit delivery, sample receipt, report ready, order delivery and reminders can arrive in the app and via configured channels. WhatsApp should direct users to authenticated app pages instead of disclosing private test details. The AI assistant can navigate, draft answers, retrieve authorized status and initialize workflows, with explicit confirmation for sensitive actions.

## 9. Metrics

Track onboarding completion, test booking conversion, questionnaire completion, kit-to-lab turnaround, report release turnaround, order delivery success, repeat purchase, log completion, adherence coverage, AI-assisted task success and retention. No health-data payloads in general analytics or advertising systems. Establish baseline targets after pilot data rather than inventing KPIs.

## 10. Cross-platform workflows and future extensions
- Website offers the same account, catalog, booking, questionnaire, report, log, progress, order and tracking APIs. A phone submission appears on the website after sync; the website never has a separate user database.
- Address entry: type address / postal code → optional search or current location → adjust pin → confirm structured address → server serviceability. Map is supplementary, never mandatory.
- Tracking: timeline always present; map shows verified hub locations or live courier coordinates only when actually supplied; never animate an invented route. Separate product, kit and sample return timelines.
- Calendar: optional add-to-calendar from reminder settings; phone notifications remain default. Professional support and image diary remain disabled with no empty cards or onboarding prompts. See [11](11_UI_UX_AND_ENGAGEMENT.md), [12](12_USER_ANALYTICS_AND_PROGRESS.md), [13](13_MAPS_TRACKING_AND_CALENDAR.md), [14](14_PROFESSIONAL_SUPPORT_AND_HEALTH_MEDIA.md).
