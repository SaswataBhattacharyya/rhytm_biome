# 12 — User analytics and microbiome progress

[Index](00_README.md) · [Logging](06_AI_LOGGING_AND_NOTIFICATIONS.md) · [Data](10_SUPABASE_DATA_AND_SYNC.md)

## Goal and navigation
Dedicated Progress tab on mobile and account page on web, launch with core app. Top range selector 7/30/90 days or custom, gut/skin/vaginal/general filters where opted in; avoid exposing sensitive context in notifications. Separate three evidence levels: engagement (user recorded), self-reported wellbeing (not microbiome measurement), laboratory results (measured and scientifically comparable only).

| Panel | Visualization | Meaning |
|---|---|---|
| Logging consistency | Calendar heatmap + count | Completed/partial/missing days and optional retrospective entry |
| Supplement routine | Stacked bar + adherence and coverage | Taken/not taken/skipped/unknown; no invented intake |
| Symptom trends | Line/dot chart with gaps | Severity or symptomatic days, baseline and recent period only if enough comparable data |
| Wellbeing | Weekly mean of known ratings | Self-reported, not diagnostic |
| Microbiome result trends | Paired dot/bar or time series | Released comparable laboratory metric, method/unit and date |
| Upcoming actions | Timeline | Pending logs, questionnaire or retest only where clinically appropriate |
| Future image diary | Dated thumbnails / compare | Hidden; visual observations, not microbial measurement |

## Formulas and example (fictional)
Window is inclusive local-date range, clipped to the active logging/routine period; exclude future dates. Complete days / eligible days = completion; show partial separately. Recorded dose outcomes = taken + not taken + skipped, unknown/unrecorded excluded. Adherence among recorded outcomes = taken / recorded outcomes; coverage = recorded outcomes / scheduled occurrences. Skipped counts in the recorded denominator and has distinct display. Zero denominator = unavailable (not 0%). Symptom frequency = known symptomatic days / days with known observations, and coverage = known / eligible days. Mean severity only for known values of compatible scale, no interpolation, no automatic causality. Record baseline range, coverage threshold and definition version for any comparisons; show insufficient data rather than a trend claim. Clinical team defines thresholds and comparable assays; raw diversity need not have a universal direction of improvement.

Example 7 days: completed 5, partial 1, missing 1 -> 5/7 complete, 6/7 started. 14 planned doses: 9 taken, 2 not taken, 1 skipped, 2 unknown -> 9/12 = 75% adherence among recorded outcomes, 12/14 = 85.7% coverage. Bloating logged on 5 days, present 2 -> 2/5 symptomatic, 5/7 coverage.
```
Log status   [■■■■■▧□]  5 of 7 complete
Dose intake  [■■■■■■■■■░░▧??]  9 of 12 known taken
Bloating     M  T  W  T  F  S  S
severity     2  —  1  0  —  0  0
```
A dash is missing; zero is explicitly reported none. Never convert engagement or purchases to a microbiome health score. With no test show “No measured microbiome results yet”; with one show baseline; with two incompatible assays show separately, explain why no trend.

## API and analytics pipeline
`GET /v1/me/progress?from=2026-11-11&to=2026-11-17&domain=gut` returns user-scoped aggregates, definitions, coverage, data sources and `as_of`. `GET /v1/me/progress/metrics/{id}` returns paginated source details. Server aggregates from accepted daily logs/routine occurrences/released reports, invalidates on corrections or sync; initially indexed SQL, later materialized/user-specific aggregates if necessary. Never send underlying health values to third-party product analytics/ad services. Local pending data may update preview with explicit label, not masquerade as synced totals.

```json
{"window":{"from":"2026-11-11","to":"2026-11-17","timezone":"Asia/Kolkata"},"definition_version":1,"logging":{"eligible_days":7,"completed":5,"partial":1,"missing":1},"adherence":{"scheduled":14,"taken":9,"not_taken":2,"skipped":1,"unknown":2,"recorded":12,"rate":0.75,"coverage":0.8571},"symptoms":[{"metric_code":"bloating","known_days":5,"symptomatic_days":2,"series":[2,null,1,0,null,0,0],"scale":"0-3"}],"microbiome":{"comparison_status":"no_released_report"},"as_of":"2026-11-18T00:00:00Z"}
```

Acceptance: test missing vs zero, no schedule, changed routine, backfill, conflicting sync, DST/timezone, missing units, corrected report and inaccessible report. Compare example calculations and ensure user drilldown matches. Clinical owner approves copy and metrics. User can export/delete within applicable policy. Admin sees aggregate operations only or expressly authorized patient access, never unrestricted logs.


## v0.3 implementation note
v0.3: `/me/progress` canonical; core schema in [18](18_OPENAPI.yaml), UI in [15](15_SCREEN_WIREFRAMES_AND_INTERACTIONS.md). Keep separate logging coverage, wellness trends and comparable lab data.
