# 13 — Address maps, delivery tracking and calendar

[Index](00_README.md) · [Backend](02_BACKEND_ARCHITECTURE_AND_APIS.md) · [Notifications](06_AI_LOGGING_AND_NOTIFICATIONS.md)

## Address capture and serviceability
Manual fields always available: name, phone, house/flat, street/locality, city, state, PIN, country, optional landmark. Search autocomplete or explicit “use current location” (foreground permission only) -> pin adjustment -> reverse geocode -> verify edited text and pin -> save -> server validates PIN and provider serviceability by item type, warehouse and sample pickup restrictions. Never overwrite user's house/flat from reverse geocode. Location denial is not a blocker. No background user tracking. Use a native map SDK (Google Maps or equivalent) after Expo spike, corresponding web map integration, restricted mobile/web keys and separate server keys, debounced autocomplete and quota alerts. Retain coordinate source, accuracy, confirmed timestamp and provider place reference only as permitted. No health metadata sent to map provider. Immutable order address snapshot; edits don't reroute existing shipments without approved change workflow.

```mermaid
flowchart TD
 A[Add address] --> B{Entry method}
 B --> C[Type manually]
 B --> D[Search or optional GPS]
 D --> E[Adjust pin and confirm]
 E --> F[Review structured address]
 C --> F
 F --> G[API serviceability check]
 G --> H{Supported?}
 H -- Yes --> I[Save / checkout]
 H -- No --> J[Change address or contact support]
```

## Shipment tracking
Product deliveries, test kit shipments and sample returns are separate records. Timeline is always present. First show status, ETA if sourced, timestamp and carrier link. Map is an enhancement, not proof of live courier GPS.

| Capability | Display |
|---|---|
| Carrier scan events with location | Last verified hub marker and scan time, destination if authorized |
| Live authorized courier feed | Current point, source time and freshness; approximate route only if provider supplies it or clearly labels estimate |
| Scan event without coordinates | Timeline and city/status only; no invented marker |
| Stale/unavailable feed | Last update labeled stale or map collapsed, retry/carrier link |

`GET /v1/shipments/{id}/map` checks shipment ownership, returns `mode` (`live`, `last_scan`, `unavailable`), optional points, timestamps, freshness and carrier-supported ETA. Stop polling when hidden/delivered; configurable cadence and quota. Do not reveal other customers' routes, courier personal info or private hub details. Webhooks verified/deduped and ordered by carrier evidence; map uses normalized events. Carrier support for live coordinates is a vendor selection requirement, not guaranteed. Admin maps settings include supported modes, provider credentials, pickup/lab/warehouse pins, routing and fallback.

## Phone-first notifications and calendar opt-in
Expo push with backend scheduling, in-app inbox as durable record. Register installation/token scoped to user; revoke on logout and invalid token response. Server respects timezone, quiet hours, opt-out, and checks current completion immediately before send. Dedupe by user/schedule/local date/event type; one optional follow-up. Local reminders only if chosen as offline fallback with explicit dedupe policy; cross-device completion may not cancel a device while offline. Generic lockscreen text and authorized deep link. WhatsApp optional transactional channel, marketing separately consented.

Calendar MVP: in reminder preferences, “Add to calendar” opens native composer (Expo Calendar development build) or web .ics preview. User selects calendar and recurrence; generic title e.g. “Rhythm Biome check-in”, no test type, symptoms, product name or clinical details unless explicit custom input. Don't request broad permissions until necessary. Calendar reminder is supplemental; don't automatically create events on setup. Manual export may not support later automated removal; explain and provide instructions. App-owned editable native events maintain ID mapping for update/delete with permission. Avoid duplicates using stable event UID or show already-exported status; account for timezone and recurrence updates.

Future optional Google Calendar OAuth sync: separate feature flag off, narrow scopes, explicit consent, backend encrypted token store, stable mapped IDs, idempotent update and cancel, revocation/disconnect and option to remove app-created events. Do not read entire personal calendar or use for ads. Document how disconnect affects existing exported events. API endpoints under 02; add server event registry only when synced mode enabled. Calendar is not evidence that a dose was taken or a log completed.

Acceptance: manual entry with denied GPS, corrected pin, unsupported PIN/sample, map unavailable/stale, coordinate access denied for another user, notification snooze/completion, token rotation, calendar canceled/duplicate/disconnect/timezone, no sensitive details on external channel. Vendor/coverage and app permission declarations to be reviewed pre-launch.

Reference: [Expo Calendar](https://docs.expo.dev/versions/latest/sdk/calendar/), [Expo Maps](https://docs.expo.dev/versions/latest/sdk/maps/).


## v0.3 implementation note
v0.3: initial Google Maps/Places, Expo Push and device calendar export proposed; carrier scan evidence only unless real GPS supported. Sample transport requires lab-approved provider. See [20](20_INDIA_PROVIDER_INTEGRATIONS.md).
