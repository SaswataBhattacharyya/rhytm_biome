# 11 — Mobile and web UI/UX, design system and engagement

> **v0.5 refinement — 18 November 2026:** Use [29](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) for exact supplied palette/font mapping, both themes, original microbe art, website lens/navbar and accessibility behavior. Keep the mobile action-led and native.

[Index](00_README.md) · [Performance](09_TECH_STACK_MOBILE_WEB_PERFORMANCE.md) · [Progress](12_USER_ANALYTICS_AND_PROGRESS.md)

## Branding and interaction direction (v0.3)
Use the existing Rhythm Biome palette, logo and font assets supplied by the owner, not previously suggested colors/fonts. Clovia-inspired shopping flow and original Duolingo-style microinteractions are references, not permission to copy code or assets. Shared design tokens for existing colors, spacing, type, radius, elevation, timing, chart palette and semantic statuses. Light, Dark and System modes are required under the current owner brief; no color-only severity. Detailed wireframes in [15](15_SCREEN_WIREFRAMES_AND_INTERACTIONS.md).

## Navigation
Five mobile tabs: Home | Explore | Log | Reports | Progress. Profile avatar opens addresses, order/test history, preferences, privacy, support, calendar. Contextual AI mic/chat on relevant screens, never obscures controls. Web mirrors journeys with desktop-appropriate side/header nav; admin separate. Preserve selected tab, scroll and draft state on back; deep links route after auth and permission checks. Hide unsupported or disabled features without empty slots.

```mermaid
flowchart TD
 H[Home] --> L[Quick daily check-in]
 H --> T[Active test or delivery]
 H --> P[Progress]
 H --> E[Explore]
 H --> R[Reports]
 L --> S[Saved / pending sync]
 S --> P
 P --> D[Metric detail and source log]
 D --> L
 H --> A[Profile / settings]
```

## Home and quick log
```
[Brand]                      [Inbox] [Avatar]
Good morning                 [Optional subtle SVG]
How are you feeling?         [5 choices + labels]
[Complete check-in / Resume draft]
Today’s routine              [Taken / Not taken / Skip]
Progress snapshot            [Logged days / View progress]
Active test or shipment      [Verified next action]
[Home] [Explore] [Log] [Reports] [Progress]
```
Home prioritizes actionable information (pending metadata, sample pickup, log, report ready). Personalization uses opted-in concerns, not ad targeting. Show neutral status on absent data. Quick log: mood + relevant symptoms + routine actions in short steps or one sheet; show optional expansion, skip and review; target ≤30 sec typical simple log, validate in user testing. Save draft immediately, optimistic pending state then verified ACK. Calendar uses completed/partial/missing with accessible labels and optional backfill. Positive feedback for recording, never claim microbial improvement because user logged or bought products. No streak punishment or pressure to backfill; optional celebration can be disabled.

## Reusable component inventory
| Component | States and behavior |
|---|---|
| App shell / tab / bottom sheet | loading, offline, restored navigation, keyboard safe |
| Product card | optimized image, price, variant, availability, loading fallback |
| Dynamic form renderer | single/multi-select, text, number/unit, scale, conditional visibility, error, draft |
| Daily log card / dose chip | selected, skipped, unknown, pending, conflict; undo where permitted |
| Test timeline / shipment map | source and timestamp, scan-only or live, rejected sample and support |
| Metric card / chart | coverage, source, units, gaps, range selection, accessible data summary |
| Report renderer | approved section and chart registry, unknown component fallback, download action |
| Banner/feature slot | collapses entirely when flag disabled |
| Assistant input | microphone permission, recording indicator, stop, transcript review and manual fallback |

## Motion and visual system
Use react-native-svg for vector assets and Reanimated for short transform/opacity transitions. Examples: organic microbiome illustration (optional idle motion only while visible), completed check-in ring, dose confirmation, page transition, chart filter, test milestone. Prefer 150–250 ms proposed duration for microinteractions; no animation blocking save or navigation. Respect OS reduced motion, suspend off-screen animations, avoid animated full-screen filters/complex SVG paths, measure low-end FPS and battery. No unverified progress animations that imply clinical improvement or live courier motion. Mark decorative SVG inaccessible; supply semantic descriptions for chart graphics.

## UX verification before final design
Create Figma or equivalent wireframes (not included) for onboarding, home, explore/detail, checkout, assigned questionnaire, daily log, progress, report, map address, tracking, profile/admin. Test with first-time and returning users on Android mid/low-range devices and slow network. Include text resizing, focus order, large touch targets (aim ≥48dp), screen-reader labels, contrast, non-color chart legends, privacy in lock-screen and optional biometrics. Design loading, empty, offline, conflict, retry, denied permissions, no report, and hidden module states before visual polish.


## v0.4 repository-informed addition

See [26](26_ANIMATION_AND_INTERACTION_SYSTEM.md) for original SVG assets, non-blocking motion and cross-platform design tokens. Existing owner branding remains authoritative.
