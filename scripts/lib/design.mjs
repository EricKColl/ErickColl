// Design system of the profile assets: two themes (GitHub light and dark), outlined typography and
// the shared panel primitives. Zero dependencies on purpose: generate-cards.mjs runs in GitHub Actions
// without `npm ci`.

import { FACES } from "./glyphs.mjs";

export const THEMES = {
  dark: {
    name: "dark",
    bg0: "#0C1222",
    bg1: "#070A13",
    card: "#0F1628",
    cardHi: "#131C31",
    line: "#1D2638",
    line2: "#2B364C",
    text: "#EEF2F8",
    text2: "#A9B4C6",
    text3: "#6F7B91",
    a1: "#7DD3FC",
    a2: "#A5B4FC",
    a3: "#C4B5FD",
    glow: "#6366F1",
    green: "#4ADE80",
    amber: "#FBBF24",
    shadow: "#000000",
  },
  light: {
    name: "light",
    bg0: "#FFFFFF",
    bg1: "#F5F7FB",
    card: "#FFFFFF",
    cardHi: "#F8FAFD",
    line: "#E1E7EF",
    line2: "#C9D2DF",
    text: "#0B1220",
    text2: "#475467",
    text3: "#7B8799",
    a1: "#0284C7",
    a2: "#4F46E5",
    a3: "#7C3AED",
    glow: "#818CF8",
    green: "#15803D",
    amber: "#B45309",
    shadow: "#64748B",
  },
};

export const esc = (value) =>
  String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const r1 = (n) => Math.round(n * 10) / 10;
export const r2 = (n) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------------------------------------
// Typography: every glyph is defined once per document and placed with <use>.

const FACE_ALIASES = {
  display: "lx2", title: "lx3", body: "in4", medium: "in5", strong: "in6", mono: "jb5",
};
const faceKey = (face) => FACE_ALIASES[face] ?? face;

function glyphAdvance(f, ch) {
  return f.adv[ch] ?? f.adv["?"];
}

// Width in px of a single-face string. `tracking` is in em.
export function textWidth(str, face, size, tracking = 0) {
  const f = FACES[faceKey(face)];
  const chars = [...String(str)];
  let units = 0;
  chars.forEach((ch, i) => {
    units += glyphAdvance(f, ch);
    if (i < chars.length - 1) units += (f.kern[ch + chars[i + 1]] ?? 0) + tracking * 1000;
  });
  return (units * size) / 1000;
}

export class Type {
  constructor() {
    this.used = new Map();
    this.gradients = 0;
    this.extra = "";
  }

  // segments: a string or [{ t, face, fill, opacity }]; all segments share size and tracking.
  // `gradient: [c1, c2, ...]` paints the whole run with one horizontal gradient.
  run(segments, { x, y, size, face = "body", fill, tracking = 0, anchor = "start", opacity, cls, style, gradient }) {
    const segs = typeof segments === "string" ? [{ t: segments }] : segments;
    const total = segs.reduce(
      (w, s, i) => w + textWidth(s.t, s.face ?? face, size, tracking) + (i < segs.length - 1 ? tracking * size : 0), 0);
    const left = anchor === "middle" ? x - total / 2 : anchor === "end" ? x - total : x;
    let pen = 0;
    let out = "";
    segs.forEach((s, si) => {
      const key = faceKey(s.face ?? face);
      const f = FACES[key];
      const chars = [...String(s.t)];
      let uses = "";
      chars.forEach((ch, i) => {
        const glyph = f.d[ch] ? ch : f.adv[ch] !== undefined ? null : "?";
        if (glyph) {
          const id = `${key}-${glyph.codePointAt(0).toString(16)}`;
          this.used.set(id, f.d[glyph]);
          uses += `<use href="#${id}"${Math.round(pen) ? ` x="${Math.round(pen)}"` : ""}/>`;
        }
        pen += glyphAdvance(f, ch);
        if (i < chars.length - 1) pen += (f.kern[ch + chars[i + 1]] ?? 0) + tracking * 1000;
      });
      if (si < segs.length - 1) pen += tracking * 1000;
      const a = `${s.fill ? ` fill="${s.fill}"` : ""}${s.opacity !== undefined ? ` opacity="${s.opacity}"` : ""}`;
      out += a ? `<g${a}>${uses}</g>` : uses;
    });
    const attrs = `${cls ? ` class="${cls}"` : ""}${style ? ` style="${style}"` : ""}${opacity !== undefined ? ` opacity="${opacity}"` : ""}`;
    const glyphs = `<g transform="translate(${r1(left)} ${r1(y)}) scale(${size / 1000})"`;
    if (gradient) {
      // <use> moves each glyph into its own user space, so a gradient is painted through a mask.
      const n = ++this.gradients;
      const stops = gradient.map((c, i) => `<stop offset="${r2(i / (gradient.length - 1))}" stop-color="${c}"/>`).join("");
      const box = { x: r1(left - size * 0.1), y: r1(y - size * 1.05), w: r1(total + size * 0.2), h: r1(size * 1.4) };
      this.extra += `<linearGradient id="tg${n}" x1="0" y1="0" x2="1" y2="0">${stops}</linearGradient>`;
      this.extra += `<mask id="tm${n}" maskUnits="userSpaceOnUse" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}">${glyphs} fill="#fff">${out}</g></mask>`;
      return `<g${attrs}><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" fill="url(#tg${n})" mask="url(#tm${n})"/></g>`;
    }
    return `<g${attrs}>${glyphs}${fill ? ` fill="${fill}"` : ""}>${out}</g></g>`;
  }

  defs() {
    return [...this.used].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join("") + this.extra;
  }
}

// Greedy word wrap for a single face.
export function wrap(str, face, size, maxWidth, tracking = 0) {
  const words = String(str).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (line && textWidth(test, face, size, tracking) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// ---------------------------------------------------------------------------------------------
// Document and panel primitives

const MOTION = `
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
  @keyframes halo { 0% { transform: scale(.6); opacity: .7; } 100% { transform: scale(2.6); opacity: 0; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes spin-r { to { transform: rotate(-360deg); } }
  @keyframes travel { from { offset-distance: 0%; } to { offset-distance: 100%; } }
  @keyframes sweep { from { transform: translateX(-30%); } to { transform: translateX(130%); } }
  @keyframes dash { to { stroke-dashoffset: -400; } }
  @keyframes rise { from { opacity: 0; transform: translateY(6px); } }
  @keyframes fade { from { opacity: 0; } }
  .pulse { animation: pulse 2.8s ease-in-out infinite; }
  .halo { transform-box: fill-box; transform-origin: center; animation: halo 2.8s ease-out infinite; }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; } .motion-only { display: none; } }`;

export function svgDocument({ width, height, title, desc, type, defs = "", style = "", body }) {
  const css = `${MOTION}${style}`.replace(/\n\s*/g, " ").trim();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-labelledby="title desc">
<title id="title">${esc(title)}</title>
<desc id="desc">${esc(desc)}</desc>
<style>${css}</style>
<defs>${type ? type.defs() : ""}${defs}</defs>
${body}
</svg>
`;
}

// The shared surface: soft vertical gradient, hairline border, a luminous top edge and an aurora glow.
export function panel(t, width, height, { radius = 20, aura = [0.82, 0], auraSize = 0.55, grid = false, id = "p" } = {}) {
  const dark = t.name === "dark";
  const defs = `
<linearGradient id="${id}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.bg0}"/><stop offset="1" stop-color="${t.bg1}"/></linearGradient>
<linearGradient id="${id}-edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.a1}" stop-opacity="0"/><stop offset=".35" stop-color="${t.a1}" stop-opacity="${dark ? 0.75 : 0.55}"/><stop offset=".7" stop-color="${t.a3}" stop-opacity="${dark ? 0.55 : 0.4}"/><stop offset="1" stop-color="${t.a3}" stop-opacity="0"/></linearGradient>
<radialGradient id="${id}-aura" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${t.glow}" stop-opacity="${dark ? 0.2 : 0.1}"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>
<clipPath id="${id}-clip"><rect width="${width}" height="${height}" rx="${radius}"/></clipPath>
${grid ? `<pattern id="${id}-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" stroke="${t.line}" stroke-opacity="${dark ? 0.55 : 0.7}"/></pattern>
<radialGradient id="${id}-gridfade" cx="${grid[0]}" cy="${grid[1]}" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="${id}-gridmask"><rect width="${width}" height="${height}" fill="url(#${id}-gridfade)"/></mask>` : ""}`;
  const aw = width * auraSize;
  const body = `
<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="url(#${id}-bg)"/>
<g clip-path="url(#${id}-clip)">
  ${grid ? `<rect width="${width}" height="${height}" fill="url(#${id}-grid)" mask="url(#${id}-gridmask)"/>` : ""}
  ${aura ? `<ellipse cx="${r1(width * aura[0])}" cy="${r1(height * aura[1])}" rx="${r1(aw)}" ry="${r1(aw * 0.75)}" fill="url(#${id}-aura)"/>` : ""}
</g>
<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${radius}" stroke="${t.line}"/>
<path d="M${radius} .5H${width - radius}" stroke="url(#${id}-edge)"/>`;
  return { defs, body };
}

// Section label: "01  /  FLAGSHIP PRODUCT".
export function eyebrow(type, t, { x, y, index, label, anchor = "start", color }) {
  const segs = index
    ? [{ t: index, fill: color ?? t.a1 }, { t: "  /  ", fill: t.line2 }, { t: label, fill: t.text3 }]
    : [{ t: label, fill: color ?? t.text3 }];
  return type.run(segs, { x, y, size: 11, face: "mono", tracking: 0.2, anchor });
}

// Status: pulsing dot + mono label, optionally inside a pill.
export function status(type, t, { x, y, label, color, pill = true, anchor = "start", size = 11 }) {
  const w = textWidth(label, "mono", size, 0.18) + 22 + (pill ? 24 : 0);
  const left = anchor === "end" ? x - w : x;
  const cy = y - size * 0.36;
  const dot = left + (pill ? 16 : 4);
  return `<g>
  ${pill ? `<rect x="${r1(left)}" y="${r1(cy - 14)}" width="${r1(w)}" height="28" rx="14" fill="${color}" fill-opacity="${t.name === "dark" ? 0.08 : 0.07}" stroke="${color}" stroke-opacity=".35"/>` : ""}
  <circle cx="${r1(dot)}" cy="${r1(cy)}" r="3.4" fill="${color}" class="halo"/>
  <circle cx="${r1(dot)}" cy="${r1(cy)}" r="3.4" fill="${color}"/>
  ${type.run(label, { x: dot + 12, y, size, face: "mono", tracking: 0.18, fill: color })}
</g>`;
}

export function hairline(t, x1, y, x2, { opacity = 1 } = {}) {
  return `<path d="M${r1(x1)} ${r1(y) + 0.5}H${r1(x2)}" stroke="${t.line}"${opacity < 1 ? ` stroke-opacity="${opacity}"` : ""}/>`;
}

export function vline(t, x, y1, y2) {
  return `<path d="M${r1(x) + 0.5} ${r1(y1)}V${r1(y2)}" stroke="${t.line}"/>`;
}

// Accent gradient used for figures and highlights.
export function accentGradient(t, id, { x2 = 1, y2 = 0 } = {}) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${t.a1}"/><stop offset=".55" stop-color="${t.a2}"/><stop offset="1" stop-color="${t.a3}"/></linearGradient>`;
}
