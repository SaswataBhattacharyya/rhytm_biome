# Asset handling manifest

Paths are relative to workspace root. [29](../../29_DESIGN_FOUNDATION_AND_MICROSCOPE_BRIEF.md) maps design tokens and sources.

| Source | Role | Handling |
|---|---|---|
| `assets/RhythmBiome_Logo_System_v4/README.txt` and original SVG family | Master logo/color/size rules | Use originals; select correct light/dark/small variant |
| `assets/RhythmBiome_Report_Color_System.md` and corresponding JSON | Approved report-domain accent pairs | Preserve; do not treat every pair as accessible small text |
| Supplied Hanken Grotesk and IBM Plex Mono files and licenses | Brand typography; selective data typography | Import only required weights; keep license notices |
| Existing report PDFs | Reference-only private source material | Never ship in fixtures, public demos or handoff archive; synthetic report data/art for UI |
| Clovia/Duolingo local sources | Interaction study only | Do not ship code, photography, fonts, characters or distinctive art |
| New microbe art | Claude's original design output | Four required silhouettes, no pathogen/clinical-identification claim; provenance and budgets recorded in D0 |

No external asset upload or publication performed. Portable archive is documentation-only; use local workspace paths to access original brand assets.
