# 26 — Shared motion language and original interaction system

> **v0.5 refinement — 18 November 2026:** Read [29](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) for current UI/brand/motion requirements and [30](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md) for phased delivery and Claude/Codex ownership. Current local asset/reference availability and test limits are in [32](32_REVIEW_FINDINGS_AND_EVIDENCE.md); historical repository research is not a current verification. These additions supersede conflicting earlier visual, missing-input and sequence language; release safeguards remain.

[Index](00_README.md) · [UX](11_UI_UX_AND_ENGAGEMENT.md) · [Immersive website](25_IMMERSIVE_WEBSITE_ARCHITECTURE.md)

Brand logo, colours and fonts are provided by owner; no redesign assumed. Clovia is shopping interaction reference; Duolingo is engagement reference; Portfolio Ricky confirms Framer Motion and a bounded readiness/brand-intro pattern, not the missing landscape stack. Do not import proprietary artwork or create a long forced splash based on the old intro.

## Motion architecture

| Surface | Default | Examples | Restrictions |
|---|---|---|---|
| Expo mobile | SVG + Reanimated; platform press/transition feedback | check-in, logged/synced state, routine completion, timeline tick | no WebGL or web GSAP dependency |
| Functional web | CSS transforms/opacity, optional scoped Motion | product cards, accordion, navigation and form feedback | no immersive scene imports |
| Admin portal | CSS only unless justified | progress indicator, table row change, preview | prioritize clarity, keyboard/focus and speed |
| Public immersive | GSAP scroll controller + chosen Three.js runtime | camera and scene transitions | isolated lazy island with fallback |

Store shared design tokens (motion durations/easing names, spacing, palette references) in `packages/design-tokens`; implementations are platform-specific. Candidate timings: press feedback 80–120 ms, small state transition 150–220 ms, panel 220–300 ms, one-shot celebration ≤700 ms, all subject to UX tests. No animation should delay input or conceal a failed/sync-pending state. Prefer UI-thread animation, transform/opacity; avoid layout recalculation and React rerenders per frame.

### Component registry and assets

- Common interaction contracts: `PressFeedback`, `StatusTransition`, `LoadingSkeleton`, `CompletionFeedback`, `ProgressRing`, `MicrobeIllustration`, `QuestionStep`, `ReportChartTransition`. Native and web implement separately and share semantic states.
- Original SVG assets supplied later; retain authored source, optimise paths, use `viewBox`, accessible labels or mark decorative, remove scripts and external references; no runtime execution of remote SVG. Allow approved asset IDs/config and static fallbacks, bundle only core assets, lazy-load optional motion sets. Lottie/Rive only if actual assets need them and measured size/perf justifies library; no commitment now.
- Completion animation fires from actual completed/saved state; distinguish locally saved vs server synced. No fake progress, no shame for missed logs, no streak loss pressure. Scientific plots must preserve data interpretation; animation off for comparable chart read if needed.
- Reduced motion: no sweeping camera/pulsing loops, immediate static state; use system setting and app preference. Web intro is non-blocking, short and skippable if implemented; avoid minimum display time. Keep semantic controls available while assets load.
- Pause animations when offscreen/background/unfocused; respect low-power/device performance heuristics without disabling essential interaction. Persist preference, do not infer sensitive data from motion usage.

## QA

Validate 60fps target on budget Android release build, tap feedback p95 ≤100 ms, no keyboard/focus loss, correct back navigation, app process death and offline logs, dynamic type/reduced motion, screen-reader announcements, no repeat success animation on sync retry, cleanup after route changes. Benchmarks and animation preview fixtures go in development-only gallery; record asset rights and bytes. Final artwork and Clovia clone to be supplied; use labelled synthetic visuals for early development.
