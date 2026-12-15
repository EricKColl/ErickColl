// Design system of the profile assets: "the Matrix" in electric blue on black, digital rain,
// glow, CRT scanlines and glitches, with outlined typography. Zero dependencies on purpose:
// generate-cards.mjs runs in GitHub Actions without `npm ci`.

import { FACES } from "./glyphs.mjs";

export const M = {
  bg: "#000000",
  panel: "#01040D",
  panel2: "#030A1C",
  line: "#0C1E45",
  line2: "#1C4A9C",
  hi: "#EAF5FF",
  text: "#C6E4FF",
  // The glowing accent: electric blue.
  g: "#33AFFF",
  text2: "#5DB6FF",
  text3: "#357AD1",
  dim: "#0D2A60",
  red: "#FF2E55",
  blue: "#00EAFF",
  amber: "#FFC21A",
};

export const esc = (value) =>
  String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const r1 = (n) => Math.round(n * 10) / 10;
export const r2 = (n) => Math.round(n * 100) / 100;

// Deterministic pseudo-random numbers, so every build produces the same files.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------------------------
// Typography: every glyph is defined once per document and placed with <use>.

const FACE_ALIASES = { display: "jb8", term: "stm", code: "jb5", kana: "kt", body: "in4", medium: "in5", strong: "in6" };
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
  // Registers one glyph and returns its id (for effects that place glyphs themselves).
  glyph(face, ch) {
    const key = faceKey(face);
    const d = FACES[key].d[ch];
    if (!d) return null;
    const id = `${key}-${ch.codePointAt(0).toString(16)}`;
    this.used.set(id, d);
    return id;
  }

  run(segments, { x, y, size, face = "term", fill, tracking = 0, anchor = "start", opacity, cls, style, gradient }) {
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
// Effects

const KANA = [..."アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメヤユヨラリルレロワン"];
const DIGITS = [..."0123456789Z:=*+<>|"];

// One random rain character: mirrored katakana (as in the film) or a digit/symbol.
export function rainChar(rand) {
  return rand() < 0.72 ? { face: "kt", ch: KANA[Math.floor(rand() * KANA.length)], adv: 1000 } : { face: "jb5", ch: DIGITS[Math.floor(rand() * DIGITS.length)], adv: 600 };
}

// Digital rain: columns of glyphs falling at different speeds, bright head, fading tail.
// Returns the markup and the keyframes it needs.
export function rain(type, { x = 0, y = 0, w, h, size = 15, colW = 19, seed = 1, density = 0.85, minLen = 8, maxLen = 26, speed = [5, 13], opacity = 1, swap = 0.12, id = "rain" }) {
  const rand = rng(seed);
  const step = size * 1.12;
  const travel = Math.ceil(maxLen * step);
  const cols = Math.floor(w / colW);
  const s = size / 1000;
  let out = "";
  for (let c = 0; c < cols; c++) {
    if (rand() > density) continue;
    const len = minLen + Math.floor(rand() * (maxLen - minLen));
    const dur = r1(speed[0] + rand() * (speed[1] - speed[0]));
    const delay = r1(rand() * dur);
    const cx = x + c * colW + (colW - size) / 2;
    let uses = "";
    for (let i = 0; i < len; i++) {
      const head = i === len - 1;
      const op = head ? 1 : r2(0.06 + 0.8 * Math.pow(i / len, 1.7));
      const a = rainChar(rand);
      const gx = Math.round((1000 - a.adv) / 2);
      const gy = Math.round((i * step) / s);
      const id1 = type.glyph(a.face, a.ch);
      const attrs = `${head ? ` fill="${M.hi}"` : ""}${op < 1 ? ` fill-opacity="${op}"` : ""}`;
      if (!head && rand() < swap) {
        const b = rainChar(rand);
        const id2 = type.glyph(b.face, b.ch);
        const d = r1(0.4 + rand() * 1.6);
        uses += `<use href="#${id1}" x="${gx}" y="${gy}"${attrs} class="sw1" style="animation-duration:${d}s"/><use href="#${id2}" x="${Math.round((1000 - b.adv) / 2)}" y="${gy}"${attrs} class="sw2" style="animation-duration:${d}s"/>`;
      } else uses += `<use href="#${id1}" x="${gx}" y="${gy}"${attrs}/>`;
    }
    // Mirror the whole column around its centre: every katakana reads reversed, as in the film.
    const mirror = `translate(${r1(cx + size)} 0) scale(${-s} ${s})`;
    out += `<g class="${id}-fall" style="animation-duration:${dur}s;animation-delay:-${delay}s"><g transform="${mirror}">${uses}</g></g>`;
  }
  const style = `
    .${id}-fall { animation: ${id}-fall linear infinite; transform: translateY(${r1(h * 0.35)}px); }
    @keyframes ${id}-fall { from { transform: translateY(${-travel}px); } to { transform: translateY(${r1(h + step)}px); } }
    .sw1 { animation: sw1 1s steps(1) infinite; } .sw2 { opacity: 0; animation: sw2 1s steps(1) infinite; }
    @keyframes sw1 { 50% { opacity: 0; } } @keyframes sw2 { 50% { opacity: 1; } }`;
  return { svg: `<g fill="${M.g}"${opacity < 1 ? ` opacity="${opacity}"` : ""} transform="translate(0 ${y})">${out}</g>`, style };
}

export const FILTERS = `
<filter id="glow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="glow-strong" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="7" result="b"/><feColorMatrix in="b" type="matrix" values="0 0 0 0 .1  0 0 0 0 .55  0 0 0 0 1  0 0 0 1.4 0" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="glow-soft" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

// CRT finish: scanlines, a slow scan band and a vignette, drawn over everything.
export function crt(w, h, { radius = 14, id = "crt" } = {}) {
  const defs = `
<pattern id="${id}-lines" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.5" fill="#000" fill-opacity=".16"/></pattern>
<radialGradient id="${id}-vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>
<linearGradient id="${id}-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${M.g}" stop-opacity="0"/><stop offset=".6" stop-color="${M.g}" stop-opacity=".05"/><stop offset=".85" stop-color="${M.g}" stop-opacity=".1"/><stop offset="1" stop-color="${M.g}" stop-opacity="0"/></linearGradient>`;
  const body = `<g clip-path="url(#${id}-clip)" pointer-events="none">
  <rect width="${w}" height="${h}" fill="url(#${id}-lines)"/>
  <rect y="-120" width="${w}" height="120" fill="url(#${id}-band)" class="${id}-scan"/>
  <rect width="${w}" height="${h}" fill="url(#${id}-vig)"/>
</g>`;
  const style = `.${id}-scan { animation: ${id}-scan 7s linear infinite; } @keyframes ${id}-scan { to { transform: translateY(${h + 120}px); } }`;
  return { defs, body, style };
}

// Terminal window: black glass, glowing border, title bar with lights, path and status.
export function terminal(type, w, h, { title, status, statusColor = M.g, radius = 14, id = "crt" }) {
  const defs = `<clipPath id="${id}-clip"><rect width="${w}" height="${h}" rx="${radius}"/></clipPath>
<linearGradient id="${id}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${M.panel2}"/><stop offset=".25" stop-color="${M.panel}"/><stop offset="1" stop-color="${M.bg}"/></linearGradient>
<linearGradient id="${id}-edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${M.g}" stop-opacity=".1"/><stop offset=".5" stop-color="${M.g}" stop-opacity=".9"/><stop offset="1" stop-color="${M.g}" stop-opacity=".1"/></linearGradient>`;
  const bar = 44;
  const lights = [M.red, M.amber, M.g].map((c, i) => `<circle cx="${24 + i * 18}" cy="${bar / 2}" r="5" fill="${c}" fill-opacity=".85"/>`).join("");
  const back = `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${radius}" fill="url(#${id}-bg)"/>
<rect x=".5" y=".5" width="${w - 1}" height="${bar}" rx="${radius}" fill="${M.panel2}" clip-path="url(#${id}-clip)"/>
<path d="M0 ${bar + 0.5}H${w}" stroke="${M.line2}"/>
${lights}
${type.run(title, { x: w / 2, y: bar / 2 + 5, size: 13, face: "term", tracking: 0.12, fill: M.text3, anchor: "middle" })}
${status ? statusTag(type, { x: w - 22, y: bar / 2 + 5, label: status, color: statusColor, anchor: "end" }) : ""}`;
  const front = `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${radius}" stroke="${M.line2}"/>
<path d="M${radius} .5H${w - radius}" stroke="url(#${id}-edge)" stroke-width="1.5"/>`;
  return { defs, back, front, top: bar };
}

// "● LABEL" with a blinking light.
export function statusTag(type, { x, y, label, color = M.g, anchor = "start", size = 12 }) {
  const w = textWidth(label, "term", size, 0.16) + 16;
  const left = anchor === "end" ? x - w : x;
  return `<g><circle cx="${r1(left + 4)}" cy="${r1(y - size * 0.34)}" r="4" fill="${color}" class="blink" filter="url(#glow-soft)"/>
${type.run(label, { x: left + 16, y, size, face: "term", tracking: 0.16, fill: color })}</g>`;
}

// Section prompt: "// 01  LABEL ─────".
export function prompt(type, { x, y, label, index, w }) {
  const segs = [{ t: "// ", fill: M.dim }, ...(index ? [{ t: `${index}  `, fill: M.g }] : []), { t: label, fill: M.text2 }];
  const tw = segs.reduce((a, s) => a + textWidth(s.t, "term", 13, 0.2), 0);
  return `${type.run(segs, { x, y, size: 13, face: "term", tracking: 0.2 })}${w ? `<path d="M${r1(x + tw + 16)} ${y - 4.5}H${x + w}" stroke="${M.line}" stroke-dasharray="2 4"/>` : ""}`;
}

export const MOTION = `
  @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: .15; } }
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
  @keyframes travel { from { offset-distance: 0%; } to { offset-distance: 100%; } }
  @keyframes dash { to { stroke-dashoffset: -400; } }
  @keyframes flicker { 0%, 92%, 100% { opacity: 1; } 93% { opacity: .55; } 95% { opacity: .9; } 96% { opacity: .4; } }
  .blink { animation: blink 1.1s steps(1) infinite; }
  .pulse { animation: pulse 2.6s ease-in-out infinite; }
  .flicker { animation: flicker 6s linear infinite; }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; } }`;

export function svgDocument({ width, height, title, desc, type, defs = "", style = "", body }) {
  const css = `${MOTION}${style}`.replace(/\n\s*/g, " ").trim();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-labelledby="title desc">
<title id="title">${esc(title)}</title>
<desc id="desc">${esc(desc)}</desc>
<style>${css}</style>
<defs>${FILTERS}${type ? type.defs() : ""}${defs}</defs>
${body}
</svg>
`;
}
