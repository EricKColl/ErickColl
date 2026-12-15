# Profile build system

The profile README is plain Markdown; everything visual is an SVG under `assets/`, generated from code so the
design stays consistent and editable. The style is "the Matrix" in electric blue on black, digital rain (mirrored
katakana and digits), titles that decode on load, glitches and a CRT finish; reading text is set in Inter so it
stays easy to read. Each panel is a self-contained terminal
window, so it reads the same on GitHub's light and dark themes. The README is made only of these panels and of
small link buttons (`assets/neo/links/`); each row of buttons is sized in percent so it fills the page width exactly; every image carries its full content in its `alt` text.

| Path | Produced by | When |
|:--|:--|:--|
| `assets/neo/` (panels and `links/` buttons) | `scripts/build-assets.mjs` | By hand, after editing content |
| `assets/telemetry/` | `scripts/generate-cards.mjs` | Daily by `.github/workflows/profile-cards.yml` |
| `scripts/lib/glyphs.mjs` | `scripts/build-glyphs.mjs` (run by `build:assets`) | When the typefaces or the character set change |

- **Content** lives in `scripts/data/profile.mjs` (hero facts, buttons, icons, stack, flagship products, team
  product lines, trajectory).
- **Design system** lives in `scripts/lib/design.mjs`: the palette, the text engine, the digital rain, the CRT
  finish and the terminal frame, shared by both generators. Every random choice comes from a seeded generator, so
  builds are reproducible.

## Update static assets

```bash
npm install            # JetBrains Mono, Share Tech Mono, Noto Sans JP (SIL OFL 1.1), opentype.js, Devicon (MIT), Simple Icons (CC0)
npm run build:assets   # regenerates the glyph table, then every static SVG
```

All text is drawn from glyph outlines, because an SVG loaded through `<img>` cannot fetch web fonts: the type looks
the same on every operating system. Each glyph is defined once per file and placed with `<use>`, which keeps the
files small. Technology marks are the original full-colour Devicon logos, or Simple Icons in their brand colour
where Devicon has none; colours that would vanish on black are lifted. How each mark is drawn
is set in the `ICONS` map of `scripts/data/profile.mjs`.

## Telemetry

`generate-cards.mjs` has no dependencies (it reads the committed glyph table) and only needs `GITHUB_TOKEN` (the
workflow's own token, read-only use). It renders contributions, commits, pull requests, public repositories,
languages and the latest pushes. If any request fails, nothing is written, so the last good panel stays published.
The workflow commits only when the rendered SVG changed.

```bash
npm run preview:cards  # renders the panel from synthetic data into .preview/ (no token, no network)
```

## Conventions

- Every animation is decorative; `prefers-reduced-motion` disables the CSS motion and every element's resting state
  is its final state (the typed commands use SMIL and simply finish typing).
- Facts in the assets must come from the README, the linked repositories, the published portfolio or the CV in `cv/`.
