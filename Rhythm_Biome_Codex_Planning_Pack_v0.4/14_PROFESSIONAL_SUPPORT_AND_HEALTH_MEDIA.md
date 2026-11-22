# 14 — Future professional support and private health image diary

[Index](00_README.md) · [Admin](04_ADMIN_HUB_AND_OPERATIONS.md) · [Ads](07_ADVERTISING_AND_ADVERTISER_PORTAL.md) · [Data](10_SUPABASE_DATA_AND_SYNC.md)

## Feature lifecycle and launch boundary
Reserve schemas, API contracts, UI slots, admin controls now. Build prototypes on staging behind separate server-authorized flags. Production defaults: professional onboarding/directory/booking off, health image upload off, advertising off. Disabled endpoints reject new actions, UI slots collapse, no camera permission, no unnecessary SDK initialization or network calls. Deletion, consent withdrawal, access revocation and legally required record access remain available if data exists after shutdown. Use staff-only previews, approved cohort pilots, min compatible app version, kill switch and audit. Do not assume native modules or store-policy changes can be enabled without a release.

## Professional roles and onboarding
Separate directory categories: registered medical practitioners (scope and credentials verified), qualified dietitians or other allied professionals (scope verified), non-clinical support staff (no clinical advice). Define country/jurisdiction, eligibility, clinical governance and teleconsultation obligations with qualified reviewers before activation. No assumption that verification alone grants access to patient records.

```mermaid
flowchart TD
 A[Professional application on web] --> B[Identity, qualification, registration evidence]
 B --> C[Admin credential and scope review]
 C --> D{Approved?}
 D -- No --> E[Request correction / reject]
 D -- Yes --> F[Terms, privacy, MFA, availability and fees]
 F --> G[Publish verified directory profile after activation]
 G --> H[Renewal checks and complaints monitoring]
 H --> I[Suspend / revoke if needed]
```

Application fields: legal name, contact, identity proof, qualification, registration number/authority and validity where relevant, specialty, jurisdiction, languages, years of experience, public bio/photo, clinic/telehealth availability, fees, agreements, payout details if later paid. Credential files private and accessible to verifiers only. States draft/submitted/under_review/changes_requested/approved/suspended/expired/rejected. Verify with authoritative registry or appropriate evidence, record reviewer/date/expiry, re-check and revoke. Admin configures specialties, scope, appointment types, provider fees, escalation/complaints, availability, verification status. Professionals use separate protected web portal with MFA; no broad cross-user search.

## Patient workflow
Support entry -> select nonclinical help or verified professional -> view specialty, credentials, mode/fee/availability -> request slot -> choose specific reports/log window to share (optional, time-bounded, revocable) -> approve booking/payment if applicable -> consultation -> professional notes/follow-up -> feedback/complaint. User may share no data and still contact support where feasible. No automatic access to intimate images, history or full profile. Handle appointment timezones, concurrency, reschedule, cancellation, refund, no-show, clinician suspension. Emergency warning: service not emergency care; urgent concerns routed to appropriate local services, not delayed by scheduling. Pilot initially verified contact/referral and booking, video/chat/prescription/payments only after appropriate review. Distinguish commercial product referral from independent advice; disclose conflicts. Professional payouts use payment provider and verified destination; no raw bank credentials in client.

| Domain | Proposed storage/API |
|---|---|
| Credential application | `professional_applications`, `professional_credentials`; POST `/professional/applications`, GET own status |
| Directory | `professional_profiles`, `professional_availability`; GET `/professionals`, GET `/professionals/{id}/slots` |
| Appointment | `consultations`, `appointment_events`; POST `/consultations`, PATCH own appointment transition |
| Sharing | `health_access_grants` with explicit resource scope, purpose, expiry, revocation; POST/DELETE `/consultations/{id}/access-grants` |
| Encounter | `consultation_notes` restricted by clinical record policy; practitioner-specific scoped routes, audit |
| Admin | `/admin/professionals/{id}/review`, `/admin/professionals/{id}/suspend`; approval, renewal and complaints |

Backend tests roles, expiry, appointment link, resource scope, revocation and cross-user deny. Revocation removes future access subject to legally required record limits, explain retained clinical documentation. All access audited; retention policy, identity verification, professional consent/liability, payment, medical claims, emergencies and clinical governance pending.

## Future image-based progress logging
Intended first use: optional skin progress photo diary, user-controlled longitudinal visual comparison. Other image categories including intimate/vaginal imagery explicitly excluded from initial pilot pending separate necessity, safety and clinical/privacy review. No default camera permission or auto-capture; user can remove an attachment. No public sharing, advertiser access, face recognition, or inferred microbiome measurement. Photos cannot establish microbial composition or clinical improvement by themselves.

```mermaid
flowchart LR
 A[Opt in and select/capture image] --> B[Preview / crop / confirm]
 B --> C[API checks consent and upload flag]
 C --> D[Short-lived constrained upload to private quarantine]
 D --> E[Validate MIME/size, scan, strip EXIF/GPS, re-encode]
 E --> F[Approved private derivative and metadata]
 F --> G[Link to dated log]
 G --> H[User-only timeline / compare]
 E -- Invalid --> I[Reject and delete quarantine]
```

`health_media`: id, user_id, allowed category, capture/local date, actual upload date, linked log, storage key, MIME, dimensions, bytes, consent version, state, processing/retention timestamps; optional note; no EXIF location. Storage private, signed URLs only after resource authorization, short TTL; clean temporary files, no generic image cache/CDN or analytics attachment. Prefer client resize/compress for speed, server validates and strips EXIF again; batch upload optional later. Provisional max 10 MB input/1600px derivative subject to testing. Upload intent binds path, type, size and owner; finalize verifies actual object, prevents orphan use, async quarantine/scan and cleanup. Deny executable or unsupported formats and unauthorized upload. Delete via Storage API plus DB tombstone, backups retention per policy; audit without image content. Offline image capture not persisted by default; if later approved, encrypted temp storage and explicit pending sync with expiry. Compare same user-selected body area, lighting/time guidance, visible dates and original/crop state; no AI image diagnosis at launch. Any future image analysis needs consent, clinically validated use case and separate review.

Proposed routes POST `/me/health-media/upload-intents`, POST `/me/health-media/{id}/complete`, GET `/me/health-media/{id}`, DELETE `/me/health-media/{id}`, GET `/me/health-media?from=&to=`; linkage through authorized log mutation. Tests: disabled feature rejects direct upload; another user/professional cannot access without grant; signed link expires; EXIF stripped, invalid file quarantined, delete cascades/link tombstones, logout temp purge, no ad SDK access. User can opt out without losing core logging functionality.


## v0.3 implementation note
v0.3: future portal screens [19](19_WEB_ADMIN_AND_PORTALS.md), relational entities [16](16_DATABASE_SCHEMA_AND_MIGRATIONS.md), separately gated implementation [21](21_IMPLEMENTATION_AND_QA.md). No professional access without scoped grant and verification; no image permissions or upload route active at launch.
