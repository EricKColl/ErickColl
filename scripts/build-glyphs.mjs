// Extracts the outlines of every typeface used by the profile assets into scripts/lib/glyphs.mjs.
// An SVG loaded through <img> cannot fetch web fonts, so text is drawn from these outlines and looks
// identical on every operating system. The table is committed: generate-cards.mjs runs in GitHub
// Actions without `npm ci` and only needs this file.
// Usage: npm install && npm run build:glyphs (build:assets runs it first).
// Typefaces (SIL Open Font License 1.1): Lexend Exa, Inter, JetBrains Mono.

import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import opentype from "opentype.js";

const require = createRequire(import.meta.url);

// Every face is normalised to 1000 units per em.
export const FACE_FILES = {
  lx2: ["lexend-exa", 200],
  lx3: ["lexend-exa", 300],
  in4: ["inter", 400],
  in5: ["inter", 500],
  in6: ["inter", 600],
  jb5: ["jetbrains-mono", 500],
};

const CHARSET = [
  ...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)),
  ..."ÁÉÍÓÚáéíóúÀÈÒàèòÏÜïüÑñÇç·—–→←↗•×≠≥≤€°’‘“”…",
].join("");

function load(pkg, weight) {
  const buf = readFileSync(require.resolve(`@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff`));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}

// The latin subsets carry no arrows or comparison signs: draw them from strokes matched to the weight.
const STROKE = { lx2: 46, lx3: 60, in4: 78, in5: 92, in6: 108, jb5: 92 };

function bar(x1, y1, x2, y2, w) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const nx = (-(y2 - y1) / len) * (w / 2);
  const ny = ((x2 - x1) / len) * (w / 2);
  const ex = ((x2 - x1) / len) * (w / 2);
  const ey = ((y2 - y1) / len) * (w / 2);
  const p = [
    [x1 - ex + nx, y1 - ey + ny], [x2 + ex + nx, y2 + ey + ny], [x2 + ex - nx, y2 + ey - ny], [x1 - ex - nx, y1 - ey - ny],
  ].map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`);
  return `M${p[0]}L${p[1]}L${p[2]}L${p[3]}Z`;
}

function synth(ch, w, em) {
  const mid = -0.34 * em;
  const a = 0.6 * em;
  switch (ch) {
    case "→": return { adv: Math.round(0.9 * em), d: bar(0.12 * em, mid, 0.76 * em, mid, w) + bar(0.5 * em, mid - 0.24 * em, 0.76 * em, mid, w) + bar(0.5 * em, mid + 0.24 * em, 0.76 * em, mid, w) };
    case "↗": return { adv: Math.round(0.72 * em), d: bar(0.14 * em, mid + 0.24 * em, 0.56 * em, mid - 0.22 * em, w) + bar(0.25 * em, mid - 0.22 * em, 0.56 * em, mid - 0.22 * em, w) + bar(0.56 * em, mid - 0.22 * em, 0.56 * em, mid + 0.09 * em, w) };
    case "≠": return { adv: Math.round(a), d: bar(0.1 * em, mid - 0.1 * em, 0.5 * em, mid - 0.1 * em, w) + bar(0.1 * em, mid + 0.1 * em, 0.5 * em, mid + 0.1 * em, w) + bar(0.21 * em, mid + 0.26 * em, 0.39 * em, mid - 0.26 * em, w) };
    case "≥": return { adv: Math.round(a), d: bar(0.12 * em, mid - 0.26 * em, 0.48 * em, mid - 0.06 * em, w) + bar(0.48 * em, mid - 0.06 * em, 0.12 * em, mid + 0.14 * em, w) + bar(0.12 * em, mid + 0.3 * em, 0.48 * em, mid + 0.3 * em, w) };
    default: return null;
  }
}

// opentype.js prints -0.5 rounded as "-0" glued to the previous number ("460-0" → "4600"),
// so outlines are serialised here with integer coordinates.
function serialize(commands) {
  const n = (v) => {
    const r = Math.round(v);
    return Object.is(r, -0) ? 0 : r;
  };
  const pair = (x, y) => `${n(x)} ${n(y)}`.replace(/ -/g, "-");
  let last = "";
  return commands
    .filter((c) => {
      const here = c.type === "Z" ? "" : `${n(c.x)},${n(c.y)}`;
      const redundant = c.type === "L" && here === last;
      if (c.type !== "Z") last = here;
      return !redundant;
    })
    .map((c) => {
      if (c.type === "M" || c.type === "L") return `${c.type}${pair(c.x, c.y)}`;
      if (c.type === "Q") return `Q${pair(c.x1, c.y1)} ${pair(c.x, c.y)}`;
      if (c.type === "C") return `C${pair(c.x1, c.y1)} ${pair(c.x2, c.y2)} ${pair(c.x, c.y)}`;
      return "Z";
    })
    .join("")
    .replace(/ -/g, "-");
}

export function buildGlyphs() {
  const faces = {};
  for (const [key, [pkg, weight]] of Object.entries(FACE_FILES)) {
    const font = load(pkg, weight);
    const k = 1000 / font.unitsPerEm;
    const adv = {};
    const d = {};
    const glyphs = {};
    for (const ch of CHARSET) {
      const g = font.charToGlyph(ch);
      if (!g || g.index === 0) continue;
      glyphs[ch] = g;
      adv[ch] = Math.round(g.advanceWidth * k);
      const path = serialize(g.getPath(0, 0, 1000).commands);
      if (/NaN|undefined/.test(path)) throw new Error(`Broken outline for ${ch} in ${key}`);
      if (path) d[ch] = path;
    }
    for (const ch of "→↗≠≥") {
      if (d[ch]) continue;
      const g = synth(ch, STROKE[key], 1000);
      adv[ch] = key === "jb5" ? adv.a : g.adv;
      d[ch] = g.d;
    }
    // Kerning between letters, digits and common punctuation; zero pairs are dropped.
    const kernSet = [...CHARSET].filter((c) => /[A-Za-z0-9.,:;'"’\-–—()/ÁÉÍÓÚáéíóú]/.test(c) && glyphs[c]);
    const kern = {};
    if (!key.startsWith("jb")) {
      for (const a of kernSet) {
        for (const b of kernSet) {
          const v = Math.round(font.getKerningValue(glyphs[a], glyphs[b]) * k);
          if (Math.abs(v) >= 4) kern[a + b] = v;
        }
      }
    }
    faces[key] = { capHeight: Math.round((font.tables.os2?.sCapHeight || 700) * k), adv, kern, d };
  }
  return faces;
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) writeGlyphs();

export function writeGlyphs() {
  const faces = buildGlyphs();
  const header = `// Generated by scripts/build-glyphs.mjs from Lexend Exa, Inter and JetBrains Mono (SIL OFL 1.1). Do not edit.\n`;
  const out = `${header}export const FACES = ${JSON.stringify(faces)};\n`;
  writeFileSync(new URL("./lib/glyphs.mjs", import.meta.url), out);
  console.log(`wrote scripts/lib/glyphs.mjs (${(Buffer.byteLength(out) / 1024).toFixed(1)} KB)`);
}
