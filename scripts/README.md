# Profile build system

The profile README is plain Markdown; everything visual is an SVG under `assets/`, generated from code so the
design stays consistent and editable. Every asset exists twice, one per GitHub theme, and the README picks the
right one with `<picture>` and `prefers-color-scheme`.

| Path | Produced by | When |
|:--|:--|:--|
| `assets/dark/`, `assets/light/` | `scripts/build-assets.mjs` | By hand, after editing content |
| `assets/telemetry/` | `scripts/generate-cards.mjs` | Daily by `.github/workflows/profile-cards.yml` |
| `scripts/lib/glyphs.mjs` | `scripts/build-glyphs.mjs` (run by `build:assets`) | When the typefaces or the character set change |

- **Content** lives in `scripts/data/profile.mjs` (hero facts, buttons, icons, stack, flagship products, team
  product lines, trajectory).
- **Design system** lives in `scripts/lib/design.mjs`: the two theme palettes, the text engine and the panel
  primitives, shared by both generators.

## Update static assets

```bash
npm install            # Lexend Exa, Inter, JetBrains Mono (SIL OFL 1.1), opentype.js, Devicon (MIT), Simple Icons (CC0)
npm run build:assets   # regenerates the glyph table, then every static SVG in both themes
```

All text is drawn from glyph outlines, because an SVG loaded through `<img>` cannot fetch web fonts: the type looks
the same on every operating system. Each glyph is defined once per file and placed with `<use>`, which keeps the
files small. Technology marks are the original full-colour Devicon logos, or Simple Icons in their brand colour
where Devicon has none; colours that would vanish on a theme's surface take the text colour. How each mark is drawn
is set in the `ICONS` map of `scripts/data/profile.mjs`.

## Telemetry

`generate-cards.mjs` has no dependencies (it reads the committed glyph table) and only needs `GITHUB_TOKEN` (the
workflow's own token, read-only use). It renders contributions, commits, pull requests, public repositories,
languages and the latest pushes, in both themes. If any request fails, nothing is written, so the last good panels
stay published. The workflow commits only when a rendered SVG changed.

```bash
npm run preview:cards  # renders the panels from synthetic data into .preview/ (no token, no network)
```

## Conventions

- Every animation is decorative and CSS-driven; `prefers-reduced-motion` disables it and every element's resting
  state is its final state.
- Panels use the theme's own surface, so they sit inside GitHub's light and dark pages instead of on top of them.
- Facts in the assets must come from the README, the linked repositories, the published portfolio or the CV in `cv/`.
