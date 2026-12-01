# Relay 19 — Microbe wriggle and inner-page drift

Work in the existing Rhythm Biome web prototype. Return a source handoff for Codex to integrate and verify.

## Homepage interaction

- The existing three-second recovery gates the next swim burst. A mouse that catches the body during recovery starts the escape wriggle immediately. Keep the caught microbe in place and let it bend and stretch in small waves with brief rests while the mouse remains on the body. A parked pointer can hold it there past the end of recovery without losing the wriggle or launching a burst. Let it return to drift when released.
- Use the visible body contour for the catch and escape decisions. Start with a tunable near-body band of **4–20 CSS px outside the contour**. A fresh mouse approach in that band can trigger one swim when recovery and the existing rearm conditions are satisfied. Keep the gap between the body and the trigger band. Treat tails, cilia and the padded click target separately from the body contour.
- Keep the existing forward propulsion for the rods, the 30–40 px burst, and the knowledge-card click and keyboard paths. Touch, Pause, reduced motion and the magnifying-glass scroll sequence should retain their current behavior.

## Inner customer pages

Use the existing ambient accents to carry the enlarged, in-focus look from below the homepage glass onto catalogue and account pages. Give a few microbes a clearly visible, slow drift through safe spaces. On phones, use an available decorative area instead of turning every accent off. Keep text, forms, checkout controls and report content clear. Keep the accents decorative and use lightweight SVG and CSS transforms. Pause and reduced motion should leave them still. Keep the Admin Hub outside this treatment.

## Review and handoff

- Demonstrate one escape, a catch inside recovery, a mouse held on the body past recovery, then an eligible fresh approach after release. Verify that clicking the caught body opens the matching card, and show that a stationary pointer cannot repeat-trigger a burst.
- Demonstrate visible drift on a catalogue detail and an account page at desktop and phone widths in both themes. Check that controls stay clear and operable and that Pause and reduced motion stop movement.
- Write actual checks and any remaining limits to `relay/19_CLAUDE_RESULT.md`. Include short clips when available and identify which checks used a fixture. Leave local production-build and browser checks for Codex if your session cannot run them.

Write scope is `design-lab/web/microscope/`, `design-lab/web/components/MicroscopeStage.tsx`, `design-lab/web/components/AmbientAccents.tsx`, the ambient-accent rules in `design-lab/web/app/globals.css`, and minimal accent placement in existing customer shells if needed. Evidence may go in `design-lab/evidence/claude-session-r19/`. Stop at source handoff. No new animation dependency, deployment or push.
