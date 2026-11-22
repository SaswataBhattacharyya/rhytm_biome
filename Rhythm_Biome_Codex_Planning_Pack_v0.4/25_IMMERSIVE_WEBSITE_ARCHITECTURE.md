# 25 — Immersive website architecture

[Index](00_README.md) · [Visual authority](29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) · [Phases](30_PHASED_DELIVERY_AND_AGENT_HANDOFF.md)

**v0.5 revision, 18 November 2026:** the earlier generic landscape/camera-dolly proposal is superseded by the owner's original microscope direction. Source landscape discovery is optional research, not a prerequisite. This document specifies architecture; 29 owns composition, timeline, type, palette, themes, navbar and visual acceptance. Nothing here claims an implemented or benchmarked scene.

## Website structure

Public marketing home has the microscope introduction followed by service panels and normal document flow. Functional shopping, authenticated reports/logs/progress, and Admin Hub are clean conventional interfaces sharing tokens and typography. They must not import the immersive renderer. One shared backend and user identity; no second source of commerce or health state.

**Latest visual/interaction authority:** 34 supersedes fixed-scale and decorative-only rules.

Semantic HTML contains headings, navigation, services, links and calls to action. Canvas supplies original illustration, with optional microbe hit-testing connected to accessible DOM knowledge dialogs and a semantic equivalent list under 34. The same page works before assets load and when WebGL is unavailable, reduced motion is requested or the experience is skipped. No canvas hit-testing for essential navigation. HTML cards stay readable over stationary or moving art with an opaque-enough contrast-tested surface.

## Rendering and scroll ownership

- Start with one lazy-loaded Three.js canvas if D0 proves this needed. Keep renderer, geometry/material ownership and cleanup inside an isolated module. No global per-frame React updates. Avoid a second renderer or animation engine.
- Use one scoped GSAP/ScrollTrigger timeline to map normal scroll to normalized reveal progress. No forced smooth-scroll dependency. Short optional pinning must preserve keyboard focus, anchor destinations, reverse scroll and browser history; abandon pinning if it impairs mobile navigation.
- Follow 34: roam→center from actual pose, expand focus, then pass through glass with modest enlargement and wider spacing. Remove all glass effects after passage. Validate forward/reverse and resize continuity.
- Microbes already exist in the larger field; the aperture reveals them. Ambient, low-speed seeded drift is independent of scroll. Use gentle depth variation/focus, safe bounds and sparse spacing. Do not spawn conspicuous clusters at scroll thresholds. Framing changes must not cause uncontrolled density changes.
- Use restrained rim highlights and refraction while the initial lens is visible; turn expensive effects off after the reveal. Do not blur text or service cards through glass. Prefer shader/procedural silhouettes or compact authored assets over heavy hair geometry; choose by measured visual/performance results.
- Suspend ambient animation when hidden/offscreen or Pause is active; reduced motion uses a still scene and direct content. The navbar uses DOM scroll-direction state, not the canvas clock, and respects focused controls.

## Suggested module boundary

```text
features/immersive-home/
  MicroscopeSection.tsx       # semantic section, fallback and controls
  MicroscopeCanvas.tsx        # lazy mount only on public home
  scene/                     # four original morphologies, bounded seeded drift
  lens/                      # aperture, exterior blur, rim/refraction/shine
  timeline/                  # single scroll owner; resize/reverse/cleanup
  rendering/                 # quality tiers, context-loss recovery, resource disposal
  tests/                     # scale continuity, fallbacks, teardown and route isolation
```

Names are illustrative, not a demand to create many small wrappers. Keep an explicit renderer/controller boundary and one owner for each mutable state.

## Supported configuration

Keep supported scene presets in build-controlled code. Admin content can choose a supported preset, approved poster asset and copy; it cannot supply executable shaders/JS, arbitrary URLs or timeline expressions. Validate selected IDs and fall back on unknown presets. Public feature flag can disable the scene without disabling services.

```json
{
  "schema_version": 1,
  "scene_id": "microbial_lens_v1",
  "enabled": false,
  "poster_asset_id": "synthetic_poster_demo",
  "reveal": {
    "mode": "expand_aperture",
    "camera_projection": "fixed",
    "microbe_scale": "staged_expansion_then_modest_enlargement"
  }
}
```

This is an illustrative local configuration, not a finalized API schema. Numeric radii, density, color seeds and timing belong to reviewed presets. Prevent unsupported settings and excessive motion. Service links and data are typed separately from scene configuration.

## Lifecycle and evidence

Abort asset loads on route change; destroy owned timeline/listeners/RAF; release owned geometry, materials and textures on unmount; do not dispose shared assets still in use. Recover WebGL context loss with a stable HTML/poster view and no retry loop. Keep route navigation, theme changes and resize from creating duplicate canvases or clocks. Check relevant version-specific APIs at implementation time.

D0 supplies actual screenshots/video for forward/reverse scroll, light/dark/System, small/large widths, navbar behavior, reduced motion, Pause, WebGL failure and tracked microbe size. WEB-01 is that bounded technical specimen; WEB-02 is original art/content refinement and visual/performance review; WEB-03 is measured hardening/release. They do not waive F01–F15 core application gates. Use 27 budgets as targets and record device/build/network conditions. No claim of 60fps, startup speed or accessibility compliance until measured.

Full lens runtime remains homepage-only; 34 authorizes lightweight ambient accents across customer pages. Knowledge selection uses the shared content contract and fixture transport, never a competing Next.js API.
