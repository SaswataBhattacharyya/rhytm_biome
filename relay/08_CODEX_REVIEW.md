# Relay 08 — Host review

Web workspace type checks, lint and the Next production build passed. Local Chromium exercised the homepage, Experts directory and both review states at 390 and 1440 px in light and dark themes, first with the sample catalogue and then with the connected catalogue. The seeded pouch shows the 4.2 sample average and five sample reviews. The fixture-only single-image product shows the empty state without an aggregate. Read more opens a modal and Escape restores focus. The tested visibility overrides removed the homepage testimonial section and the Experts directory link. There were no page errors or horizontal overflow.

The preview build ran browser checks with reduced motion enabled. Claude’s result records the normal-motion and resize checks. Browser zoom, screen-reader output and hardware-GPU animation performance remain unverified. The preview URL overrides apply at hydration and may briefly show a section on initial paint. The sample content stays labelled. Live publishing and the Admin Hub remain separate work.

## Owner review

- [Homepage](http://localhost:3210/) — scroll past services. Review the two titles, placement before Meet the microbes, and one full card per view on a phone. Leave reduced motion off and resume animation in Display to see transitions.
- [Experts directory](http://localhost:3210/experts) — open Read more and close it.
- [Product ratings](http://localhost:3210/products/sample-storage-pouch) — scroll below the product summary. Ratings are synthetic.

Codex screenshots are in `design-lab/evidence/codex-host/relay08/`. Publish snapshot [7929040](https://github.com/SaswataBhattacharyya/rhytm_biome/commit/79290400edc5adb1e8c06eaaea23d9bc008704a4) is verified on GitHub `main`.
