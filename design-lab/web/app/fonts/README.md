# Brand fonts — provenance (Relay 15)

The `.ttf` files are the supplied brand fonts from `assets/fonts`, copied byte-for-byte (Relay 01). They and their OFL licences are unchanged.

The `.woff2` files are a **lossless container conversion** of those same TTFs for web delivery. No glyphs were added, removed or subset, and no hinting, metrics or names were changed. This is not a substitute font.

- Tool: fontTools 4.67.0 `TTFont(...).flavor = 'woff2'`, Brotli font mode at quality 11 (through Node's built-in zlib, so no new dependency). The source `head.modified` timestamp is kept, so the conversion is reproducible byte for byte.
- Check: decompiled TTF and WOFF2 compared table by table. Glyph order, every glyph outline (coordinates and end points), `hmtx`, `cmap` and all other tables are byte-identical. `head` fields match. Only the WOFF2 container's own bookkeeping (`head` checksum adjustment, `loca`/`glyf` transform) differs.

| Source TTF | Bytes | Glyphs | WOFF2 bytes | WOFF2 SHA-256 |
|---|---|---|---|---|
| HankenGrotesk-Variable.ttf | 132,892 | 708 | 57,260 | `515697e2d4f91e01…` |
| IBMPlexMono-Regular.ttf | 135,580 | 1033 | 39,176 | `13b16cd770a73f60…` |
| IBMPlexMono-Medium.ttf | 136,704 | 1033 | 40,080 | `0498bcb48294756b…` |

Font names are unchanged and the OFL licence files ship alongside. Owner or legal review of web-format redistribution is recorded in the Relay 15 result. `app/layout.tsx` loads the WOFF2 files through `next/font/local`. Regenerate them with `evidence/claude-session-r15/scripts/convert_fonts.py` if the source TTFs ever change.
