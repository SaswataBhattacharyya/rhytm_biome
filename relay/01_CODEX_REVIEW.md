# Relay 01 — Codex host baseline review

18 November 2026. **SOURCE_RECEIVED / BASELINE_PARTIAL / M1 UNAPPROVED.** Claude's 89-file source delivery is real. Its cloud screenshots were an esbuild harness, not an actual Next or Android build. The new owner requirements arrived after that delivery and are tracked in planning document 34 and Relay 02, not retroactively treated as old-brief failures.

## Actual local checks

- Initial host npm install completed (974 packages). Node 22.23.1 / npm 10.9.8. Lockfile generated in design-lab/package-lock.json. Next resolved 15.5.29, Expo 54.0.38. `expo install --check` found RN 0.81.4 versus SDK expectation 0.81.5; `expo install --fix --npm` aligned it. Local bundled-map recheck passes (network endpoint unavailable in that sandbox check).
- `npm run typecheck`: shared, web and mobile pass. `npm run web:build`: actual Next production build passes; 13 prerendered outputs, homepage First Load JS 112 kB from Next build output (not measured network transfer/performance).
- Initial lint failed on five unescaped JSX text entities in mobile Log. Corrected those without changing the design. Normalized three array-type warnings and named web ESLint export. Final shared/web/mobile types and web/mobile lint pass with exit 0 and no warnings. No test rule disabled.
- Browser: actual built Next served on http://localhost:3210. Playwright MCP profile was occupied, so used IAB. Inspected light/dark hero, menu theme changes, Escape returning focus, scroll to services/lower section. Captured 656px-wide host screenshots. **Found horizontal overflow:** document scrollWidth 691 with clientWidth 656; Relay 02 must fix/recheck at 390/656/1440. No claim of full browser QA, GPU performance, reduced-motion/context-loss verification or all navbar thresholds from this host run.
- Android: ADB initially had no device. Reopened the existing AVD without wipe; Android booted. Ran new mobile source using existing Expo Go 54 over Metro 8090 and dedicated adb reverse. Bundle built (1559 modules); actually inspected Home and Log at 720×1560 (360dp wide). Screenshots show correct five-tab order, local font/art and synthetic state controls; Log empty Save is disabled. **Emulator then exited cleanly during checks**, cause not established; Reports/theme/font-scale/keyboard/back testing is NOT COMPLETE. No standalone APK/dev-client built or installed as com.rhythmbiome.d0specimen. Expo Go smoke test does not verify app identity/plugins/release performance. Android SDK lacks platforms/build-tools and no Gradle cache was found; dedicated dev-build toolchain remains pending.
- 18 copied brand/font files byte-identical to approved sources. Did not use private report PDFs or copy reference-app art/code. Original asset authorship remains Claude's provenance assertion, not independent rights certification.
- New design-time knowledge contract: OpenAPI 3.1 structure/refs validate with Swagger Parser. AJV 2020 validates draft example and rejects public placeholder content, HTML blocks and overlong title. No live API/database/admin implementation implied.

## Dependency findings

`npm audit` after Expo alignment reports **56 advisories: 43 high, 13 moderate**, including framework/transitive packages. Exact machine-readable output: design-lab/evidence/codex-host/npm-audit.json. Counts may change on future audits. Compatibility is established for this baseline, not release security. Do not deploy/adopt the specimen as production scaffold. Codex must perform a scoped supported-framework/dependency remediation before release; do not blindly run audit fix --force or let Claude overwrite manifests/lockfile in Relay 02. Renderer choice is independent of this work.

## Current visual review / new scope

Existing implementation has a fixed initial lens, four pinned initial organism types, a fixed-scale aperture reveal and no selectable educational content. This follows the earlier brief but is simpler than the owner's revised request. New scope is in 34: denser varied instances, roaming lens, current-pose centering, expansion then glass passage with modest enlargement/sparser layout, translucent illustrative interiors, no remaining glass, floating service panels, subtle customer-page accents and accessible selectable placeholder cards. Plain WebGL2 may stay if it achieves those requirements. No forced Three.js/GSAP migration.

## Files changed by Codex to preserve

mobile/package.json RN patch; package-lock.json; mobile/app/(tabs)/log.tsx JSX escaping; mobile/app/(tabs)/index.tsx, mobile/app/settings.tsx and mobile/src/components/ui.tsx array notation; web/eslint.config.mjs named export. Planning/contract/relay files and host evidence also authored by Codex. Keep these fixes when writing back source. Relay 02 excludes manifests/configs/host evidence from Claude's write scope.

## Evidence and live handles

Evidence: design-lab/evidence/codex-host/{web-light-656.png,web-dark-656.png,web-services-656.png,android-first-run.png,android-log.png,contract-and-assets.txt,npm-audit.json}. A failed Reports capture was empty and removed; it is not evidence. Claude cloud evidence remains separately labeled.

Next server exec session 41698 on 3210; Metro session 63272 on 8090. Emulator session 15298 ended exit 0. Initial install/build/lint sessions completed; no background install. Prior unrelated services on 3191/8081/8082 left untouched. Runtime handles can expire: verify before use. ADB reverse 8090 existed while the emulator ran. No deployment/live transaction or private-data transfer.

## Handoff

Owner pastes relay/README.md's prompt into the existing file-capable Claude session. Claude completes Relay 02 and stops with explicit source status. Codex then performs host/browser/native checks and supplies a concrete M1 review card. Owner approval still required before broad frontend expansion. M2 cross-client log, M3 sandbox kit→report and M4 release/physical-phone gates remain in 33.
