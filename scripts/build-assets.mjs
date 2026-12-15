// Builds the static SVG assets of the profile README from scripts/data/profile.mjs, once per GitHub
// theme: assets/dark/*.svg and assets/light/*.svg, selected in the README with <picture>.
// Usage: npm install && npm run build:assets
// Text is drawn from glyph outlines (see build-glyphs.mjs). Technology marks are the original
// full-colour logos from Devicon (MIT), or Simple Icons (CC0) in their brand colour.

import { mkdir, writeFile, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import * as simpleIcons from "simple-icons";
import { writeGlyphs } from "./build-glyphs.mjs";

writeGlyphs();
const {
  THEMES, Type, textWidth, wrap, svgDocument, panel, eyebrow, status, hairline, vline, accentGradient, r1, r2,
} = await import("./lib/design.mjs");
const { PROFILE, CTAS, ICONS, STACK, FEATURED, LINES, PATH } = await import("./data/profile.mjs");

const ROOT = new URL("../", import.meta.url);
const W = 1200;
const PAD = 64;

// ---------------------------------------------------------------------------------------------
// Technology marks

const SIMPLE_ICONS = Object.fromEntries(Object.values(simpleIcons).filter((i) => i && i.slug).map((i) => [i.slug, i]));
const DEVICON_DIR = new URL("../node_modules/devicon/icons/", import.meta.url);
const trim = (d) => d.replace(/(\d*\.\d{2})\d+/g, "$1");

const luminance = (hex) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

// Brand colours that would vanish on the theme's surface take the text colour instead.
function legible(hex, t) {
  const lum = luminance(hex);
  if (t.name === "dark" && lum < 0.12) return t.text;
  if (t.name === "light" && lum > 0.86) return t.text;
  if (t.name === "dark" && lum < 0.3) {
    const n = parseInt(hex.replace("#", ""), 16);
    return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * 0.45).toString(16).padStart(2, "0")).join("")}`;
  }
  return hex.startsWith("#") ? hex : `#${hex}`;
}

const deviconCache = new Map();
let markId = 0;
function devicon(slug, x, y, size, t, { bold = 0 } = {}) {
  const key = `${slug}:${t.name}:${bold}`;
  if (!deviconCache.has(key)) {
    const raw = readFileSync(new URL(`${slug}.svg`, DEVICON_DIR), "utf8");
    const viewBox = raw.match(/viewBox="([^"]+)"/)[1];
    let inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    // Near-black artwork disappears on the dark theme.
    if (t.name === "dark") inner = inner.replace(/#([0-9a-fA-F]{6})\b/g, (m, hex) => (luminance(hex) < 0.3 ? legible(hex, t) : m));
    if (bold) {
      const stroke = inner.match(/fill="(#[0-9a-fA-F]{6})"/)?.[1] ?? t.text;
      inner = `<g stroke="${stroke}" stroke-width="${bold}" stroke-linejoin="round">${inner}</g>`;
    }
    deviconCache.set(key, { viewBox, inner: trim(inner) });
  }
  const { viewBox, inner } = deviconCache.get(key);
  const p = `m${++markId}`;
  const scoped = inner
    .replace(/id="([^"]+)"/g, `id="${p}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${p}-$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${p}-$1"`);
  return `<svg x="${r1(x)}" y="${r1(y)}" width="${size}" height="${size}" viewBox="${viewBox}">${scoped}</svg>`;
}

function monogram(type, text, x, y, size, color, t) {
  const c = color === "theme" ? t.text : color;
  const fs = text.length > 2 ? size * 0.36 : size * 0.46;
  return `<g><rect x="${r1(x + 0.5)}" y="${r1(y + 0.5)}" width="${size - 1}" height="${size - 1}" rx="${r1(size * 0.22)}" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-opacity=".7"/>
${type.run(text, { x: x + size / 2, y: y + size / 2 + fs * 0.36, size: fs, face: "mono", fill: c, anchor: "middle" })}</g>`;
}

function techMark(type, key, x, y, size, t) {
  const spec = ICONS[key];
  if (!spec) throw new Error(`No icon defined for "${key}" in scripts/data/profile.mjs`);
  if (spec.dev) return devicon(spec.dev, x, y, size, t, spec);
  if (spec.si) {
    const icon = SIMPLE_ICONS[spec.si];
    if (!icon) throw new Error(`Unknown Simple Icons slug: ${spec.si}`);
    return `<path transform="translate(${r1(x)} ${r1(y)}) scale(${r2(size / 24)})" fill="${legible(icon.hex, t)}" d="${trim(icon.path)}"/>`;
  }
  return monogram(type, spec.mono, x, y, size, spec.color, t);
}

// Logo + name, flowed into rows. Returns the svg and the height used.
function techRow(type, t, items, x0, y0, maxW, { size = 20, font = 13.5, gap = 30, rowH = 38 } = {}) {
  let x = x0;
  let y = y0;
  let out = "";
  for (const [label, key, tier] of items) {
    const w = size + 10 + textWidth(label, "medium", font) + (tier === "live" ? 14 : 0);
    if (x > x0 && x + w > x0 + maxW) {
      x = x0;
      y += rowH;
    }
    const dim = tier === "learn";
    out += `<g${dim ? ' opacity=".5"' : ""}>${techMark(type, key ?? label, x, y - size + 4, size, t)}
      ${type.run(label, { x: x + size + 10, y, size: font, face: "medium", fill: dim ? t.text3 : t.text2 })}
      ${tier === "live" ? `<circle cx="${r1(x + w - 4)}" cy="${r1(y - font * 0.36)}" r="3" fill="${t.green}"/>` : ""}
      ${dim ? `<path d="M${r1(x)} ${r1(y + 9)}H${r1(x + w)}" stroke="${t.text3}" stroke-dasharray="2 3"/>` : ""}</g>`;
    x += w + gap;
  }
  return { svg: out, height: y - y0 + rowH };
}

const write = async (path, svg) => {
  const url = new URL(path, ROOT);
  await mkdir(new URL("./", url), { recursive: true });
  await writeFile(url, svg);
  console.log(`wrote ${path} (${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB)`);
};

const card = (t, x, y, w, h, { rx = 14, dashed = false, hi = false } = {}) =>
  `<rect x="${r1(x) + 0.5}" y="${r1(y) + 0.5}" width="${r1(w) - 1}" height="${r1(h) - 1}" rx="${rx}" fill="${hi ? t.cardHi : t.card}" fill-opacity="${t.name === "dark" ? 0.75 : 1}" stroke="${dashed ? t.line2 : t.line}"${dashed ? ' stroke-dasharray="4 4"' : ""}/>`;

// ---------------------------------------------------------------------------------------------
// Hero: identity on the left, an orbital instrument on the right, four key figures below.

function orbital(type, t, cx, cy) {
  const R = 150;
  const orbits = [
    { rx: 138, ry: 46, rot: -24, color: t.a1, dur: 15 },
    { rx: 138, ry: 46, rot: 36, color: t.a2, dur: 21 },
    { rx: 138, ry: 46, rot: 96, color: t.a3, dur: 27 },
  ];
  let ticks = "";
  for (let a = 0; a < 360; a += 3) {
    const major = a % 30 === 0;
    const rad = (a * Math.PI) / 180;
    const r0 = R + 8;
    const r1v = R + (major ? 16 : 11);
    ticks += `M${r2(r0 * Math.cos(rad))} ${r2(r0 * Math.sin(rad))}L${r2(r1v * Math.cos(rad))} ${r2(r1v * Math.sin(rad))}`;
  }
  const ellipse = (rx, ry) => `M${-rx} 0A${rx} ${ry} 0 1 1 ${rx} 0A${rx} ${ry} 0 1 1 ${-rx} 0`;
  const orbitSvg = orbits
    .map((o, i) => `<g transform="rotate(${o.rot})">
      <path d="${ellipse(o.rx, o.ry)}" stroke="${o.color}" stroke-opacity="${t.name === "dark" ? 0.5 : 0.55}"/>
      <circle r="3.2" fill="${o.color}" class="sat" style="offset-path: path('${ellipse(o.rx, o.ry)}'); animation-duration: ${o.dur}s; animation-delay: -${i * 4}s"/>
    </g>`)
    .join("");
  const mono = type.run("EC", { x: 0, y: 10, size: 27, face: "title", anchor: "middle", gradient: [t.a1, t.a2, t.a3] });
  const defs = `
<radialGradient id="core-glow"><stop offset="0" stop-color="${t.glow}" stop-opacity="${t.name === "dark" ? 0.42 : 0.22}"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>
<linearGradient id="comet" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.a1}" stop-opacity="0"/><stop offset="1" stop-color="${t.a1}"/></linearGradient>
<linearGradient id="core-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.a1}"/><stop offset="1" stop-color="${t.a3}"/></linearGradient>`;
  const comet = (() => {
    const a0 = (-150 * Math.PI) / 180;
    const a1 = (-95 * Math.PI) / 180;
    const p = (a) => `${r2(R * Math.cos(a))} ${r2(R * Math.sin(a))}`;
    return `<g class="spin" style="animation-duration: 18s"><path d="M${p(a0)}A${R} ${R} 0 0 1 ${p(a1)}" stroke="url(#comet)" stroke-width="2" stroke-linecap="round"/><circle cx="${r2(R * Math.cos(a1))}" cy="${r2(R * Math.sin(a1))}" r="2.6" fill="${t.a1}"/></g>`;
  })();
  const body = `<g transform="translate(${cx} ${cy})">
  <circle r="${R + 40}" fill="url(#core-glow)"/>
  <g class="spin" style="animation-duration: 160s"><path d="${ticks}" stroke="${t.text3}" stroke-opacity=".55"/></g>
  <circle r="${R}" stroke="${t.line2}"/>
  ${comet}
  <circle r="98" stroke="${t.line2}" stroke-dasharray="1 5" class="spin-r" style="animation-duration: 90s"/>
  ${orbitSvg}
  <circle r="44" fill="${t.bg0}" stroke="url(#core-ring)"/>
  <circle r="37" stroke="${t.line2}" stroke-dasharray="1 3"/>
  ${mono}
</g>`;
  return { defs, body };
}

function hero(t) {
  const H = 560;
  const type = new Type();
  const frame = panel(t, W, H, { aura: [0.78, 0.38], auraSize: 0.42, grid: [0.78, 0.4] });
  const orb = orbital(type, t, 930, 236);

  const pill = status(type, t, { x: PAD, y: 82, label: PROFILE.status, color: t.green });
  const pillW = textWidth(PROFILE.status, "mono", 11, 0.18) + 46;
  const coords = type.run(`${PROFILE.location}  ·  ${PROFILE.coordinates}`, { x: PAD + pillW + 20, y: 82, size: 11, face: "mono", tracking: 0.16, fill: t.text3 });

  const name1 = type.run(PROFILE.name[0], { x: PAD - 3, y: 188, size: 66, face: "display", tracking: 0.02, fill: t.text, cls: "rise" });
  const name2 = type.run(PROFILE.name[1], { x: PAD - 3, y: 268, size: 66, face: "display", tracking: 0.02, gradient: [t.a1, t.a2, t.a3], cls: "rise", style: "animation-delay:.08s" });
  const role = type.run(PROFILE.role, { x: PAD, y: 322, size: 21, face: "medium", fill: t.text });
  const lines = PROFILE.lines.map((l, i) => type.run(l, { x: PAD, y: 354 + i * 26, size: 16, fill: t.text2 })).join("");

  const top = 432;
  const cell = (W - PAD * 2) / PROFILE.figures.length;
  const figures = PROFILE.figures
    .map((f, i) => {
      const x = PAD + i * cell + (i ? 28 : 0);
      const vw = textWidth(f.value, "display", 38);
      return `${i ? vline(t, PAD + i * cell, top + 26, top + 96) : ""}
      ${type.run(f.value, { x, y: top + 66, size: 38, face: "display", gradient: [t.a1, t.a2] })}
      ${type.run(f.unit, { x: x + vw + 8, y: top + 66, size: 13, face: "mono", fill: t.text3, tracking: 0.08 })}
      ${type.run(f.label, { x, y: top + 92, size: 10.5, face: "mono", tracking: 0.18, fill: t.text3 })}`;
    })
    .join("");

  const style = `
    .spin { transform-box: view-box; transform-origin: 0 0; animation: spin linear infinite; }
    .spin-r { transform-box: view-box; transform-origin: 0 0; animation: spin-r linear infinite; }
    .sat { animation: travel linear infinite; }
    .rise { animation: rise 1s cubic-bezier(.2,.7,.2,1) both; }`;
  const body = `${frame.body}
${orb.body}
${pill}${coords}
${name1}${name2}${role}${lines}
${hairline(t, PAD, top, W - PAD)}
${figures}`;
  return svgDocument({
    width: W, height: H, type, style, defs: frame.defs + orb.defs + accentGradient(t, "accent"),
    title: "Erick Coll Rodríguez — full-stack developer in training",
    desc: "Open to a DAW internship. Girona, Catalunya. Final semester of Web Application Development at the UOC, grade average 9.29 out of 10, 7+ years of professional experience, 2 products in production, 5 team product lines.",
    body,
  });
}

// ---------------------------------------------------------------------------------------------
// Call-to-action buttons

const CTA_ICONS = {
  window: (c) => `<rect x="-9" y="-7.5" width="18" height="15" rx="2.5" stroke="${c}" stroke-width="1.6"/><path d="M-9 -2.5H9" stroke="${c}" stroke-width="1.6"/><circle cx="-5.8" cy="-5" r=".9" fill="${c}"/><circle cx="-3" cy="-5" r=".9" fill="${c}"/>`,
  doc: (c) => `<path d="M-6.5 -9H3L7.5 -4.5V9H-6.5Z" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 -9V-4.5H7.5M-3 1H4M-3 4.5H4" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
  mail: (c) => `<rect x="-9" y="-6.5" width="18" height="13" rx="2.5" stroke="${c}" stroke-width="1.6"/><path d="M-8 -5L0 1L8 -5" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
};

function cta(t, { icon, label, detail, primary }) {
  const w = 360;
  const h = 76;
  const type = new Type();
  const dark = t.name === "dark";
  const defs = `${accentGradient(t, "cta-edge", { x2: 1, y2: 1 })}
<linearGradient id="cta-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.a1}" stop-opacity="${dark ? 0.12 : 0.08}"/><stop offset="1" stop-color="${t.a3}" stop-opacity="${dark ? 0.1 : 0.06}"/></linearGradient>
<linearGradient id="cta-shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${dark ? 0.08 : 0.5}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="cta-clip"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16"/></clipPath>`;
  const body = `
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.card}"/>
${primary ? `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="url(#cta-fill)"/>` : ""}
<g clip-path="url(#cta-clip)"><rect x="0" y="0" width="${w / 2}" height="${h}" fill="url(#cta-shine)" class="shine"/></g>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" stroke="${primary ? "url(#cta-edge)" : t.line2}" stroke-width="${primary ? 1.4 : 1}"/>
<rect x="18" y="16" width="44" height="44" rx="12" fill="${t.a1}" fill-opacity="${dark ? 0.1 : 0.07}" stroke="${t.a1}" stroke-opacity=".35"/>
<g transform="translate(40 38)">${CTA_ICONS[icon](t.a1)}</g>
${type.run(label, { x: 80, y: 35, size: 17, face: "strong", fill: t.text })}
${type.run(detail, { x: 80, y: 56, size: 11, face: "mono", tracking: 0.04, fill: t.text3 })}
<path d="M${w - 40} 44L${w - 28} 32M${w - 37} 32H${w - 28}V41" stroke="${primary ? t.a1 : t.text3}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  const style = `.shine { animation: sweep 7s cubic-bezier(.6,0,.4,1) infinite; animation-delay: ${primary ? 1 : 2.4}s; } @keyframes sweep { 0% { transform: translateX(-${w / 2}px); } 40%, 100% { transform: translateX(${w}px); } }`;
  return svgDocument({ width: w, height: h, type, defs, style, body, title: `${label} — ${detail}`, desc: `Open ${label}` });
}

// ---------------------------------------------------------------------------------------------
// Flagship product panels

function archStack(type, t, flow, edges, x, y, w) {
  const h = 84;
  const gap = 36;
  let out = "";
  flow.forEach((node, i) => {
    const top = y + i * (h + gap);
    out += `${card(t, x, top, w, h, { hi: i === 1 })}
      <rect x="${x + 0.5}" y="${top + 22}" width="2" height="${h - 44}" rx="1" fill="${[t.a1, t.a2, t.a3][i]}"/>
      ${type.run(node.tag, { x: x + 24, y: top + 28, size: 10, face: "mono", tracking: 0.2, fill: [t.a1, t.a2, t.a3][i] })}
      ${type.run(`0${i + 1}`, { x: x + w - 22, y: top + 28, size: 10, face: "mono", tracking: 0.2, fill: t.text3, anchor: "end" })}
      ${type.run(node.title, { x: x + 24, y: top + 52, size: 16.5, face: "strong", fill: t.text })}
      ${type.run(node.line, { x: x + 24, y: top + 71, size: 12.5, fill: t.text3 })}`;
    if (i < flow.length - 1) {
      const cx = x + 44;
      const y1 = top + h;
      const y2 = top + h + gap;
      out += `<path d="M${cx} ${y1}V${y2}" stroke="${t.line2}"/>
        <path d="M${cx} ${y1}V${y2}" stroke="${t.a1}" stroke-width="1.6" stroke-dasharray="6 30" class="flow"/>
        <path d="M${cx - 4} ${y2 - 6}L${cx} ${y2 - 1}L${cx + 4} ${y2 - 6}" stroke="${t.line2}" stroke-width="1.2"/>
        ${type.run(edges[i], { x: cx + 16, y: y1 + gap / 2 + 4, size: 10.5, face: "mono", tracking: 0.1, fill: t.text3 })}`;
    }
  });
  return { svg: out, height: flow.length * h + (flow.length - 1) * gap };
}

function featured(t, mod) {
  const type = new Type();
  const colL = PAD;
  const colLW = 500;
  const colR = 620;
  const colRW = W - PAD - colR;
  let body = "";

  body += eyebrow(type, t, { x: PAD, y: 78, index: mod.index, label: "FLAGSHIP PRODUCT · IN PRODUCTION" });
  const pillLabel = "LIVE";
  const pillW = textWidth(pillLabel, "mono", 11, 0.18) + 46;
  body += status(type, t, { x: W - PAD, y: 82, label: pillLabel, color: t.green, anchor: "end" });
  body += type.run(`${mod.url}  ↗`, { x: W - PAD - pillW - 18, y: 82, size: 12, face: "mono", tracking: 0.06, fill: t.text2, anchor: "end" });

  body += type.run(mod.name, { x: PAD - 2, y: 148, size: 46, face: "title", fill: t.text });
  body += type.run(mod.kind, { x: PAD, y: 184, size: 17, face: "medium", fill: t.text2 });

  // Left column: summary and key systems.
  let y = 236;
  for (const line of wrap(mod.summary, "body", 15.5, colLW)) {
    body += type.run(line, { x: colL, y, size: 15.5, fill: t.text2 });
    y += 25;
  }
  y += 22;
  body += eyebrow(type, t, { x: colL, y, label: "KEY SYSTEMS" });
  y += 30;
  for (const s of mod.systems) {
    body += `<path d="M${colL + 3} ${y - 9}l3.5 3.5-3.5 3.5-3.5-3.5z" fill="${t.a1}"/>`;
    body += type.run(s, { x: colL + 20, y, size: 14.5, fill: t.text });
    y += 29;
  }
  const leftBottom = y;

  // Right column: architecture.
  body += eyebrow(type, t, { x: colR, y: 222, label: "ARCHITECTURE" });
  const arch = archStack(type, t, mod.flow, mod.edges, colR, 240, colRW);
  body += arch.svg;
  let rightBottom = 240 + arch.height;
  if (mod.extras) {
    const ey = rightBottom + 26;
    const n = mod.extras.length;
    const gap = 12;
    const cw = (colRW - gap * (n - 1)) / n;
    body += `<path d="M${colR + 44} ${rightBottom}V${ey}" stroke="${t.line2}" stroke-dasharray="2 4"/>`;
    mod.extras.forEach((e, i) => {
      const x = colR + i * (cw + gap);
      body += `${card(t, x, ey, cw, 96, { dashed: true, rx: 12 })}
        ${type.run(e.tag, { x: x + 16, y: ey + 24, size: 9.5, face: "mono", tracking: 0.18, fill: t.a2 })}
        ${type.run(e.title, { x: x + 16, y: ey + 46, size: 14, face: "strong", fill: t.text })}`;
      wrap(e.line, "body", 12, cw - 30).forEach((l, j) => (body += type.run(l, { x: x + 16, y: ey + 66 + j * 17, size: 12, fill: t.text3 })));
    });
    rightBottom = ey + 96;
  }

  // Figures.
  let top = Math.max(leftBottom, rightBottom) + 28;
  body += hairline(t, PAD, top, W - PAD);
  const cell = (W - PAD * 2) / mod.metrics.length;
  const numeric = /^\d/.test(mod.metrics[0][0]);
  mod.metrics.forEach(([value, label], i) => {
    const x = PAD + i * cell + (i ? 28 : 0);
    if (i) body += vline(t, PAD + i * cell, top + 24, top + 90);
    body += type.run(value, { x, y: top + 60, size: numeric ? 38 : 28, face: numeric ? "display" : "title", gradient: [t.a1, t.a2] });
    body += type.run(label.toUpperCase(), { x, y: top + 86, size: 10.5, face: "mono", tracking: 0.16, fill: t.text3 });
  });
  top += 112;
  body += hairline(t, PAD, top, W - PAD);
  body += eyebrow(type, t, { x: PAD, y: top + 40, label: "BUILT WITH" });
  const row = techRow(type, t, mod.stack, PAD, top + 82, W - PAD * 2, { gap: 24, font: 13 });
  body += row.svg;
  const H = Math.round(top + 64 + row.height + 18);

  const frame = panel(t, W, H, { aura: [0.85, 0.05], auraSize: 0.4 });
  const style = `.flow { animation: dash 3.2s linear infinite; }`;
  return svgDocument({
    width: W, height: H, type, style, defs: frame.defs,
    title: `${mod.name} — ${mod.kind}`,
    desc: `${mod.summary} Architecture: ${mod.flow.map((f) => `${f.title} (${f.line})`).join(" → ")}. ${mod.metrics.map(([v, l]) => `${v} ${l}`).join(", ")}.`,
    body: frame.body + body,
  });
}

// ---------------------------------------------------------------------------------------------
// Team product lines: each line as its sequence of iterations.

function productLines(t) {
  const type = new Type();
  let body = "";
  body += eyebrow(type, t, { x: PAD, y: 78, label: "TEAM PRODUCT LINES · UOC" });
  body += type.run("Built in iterations", { x: PAD - 2, y: 134, size: 34, face: "title", fill: t.text });
  body += type.run("Every line grew delivery by delivery, and every delivery is its own repository. Newest first.", { x: PAD, y: 166, size: 15.5, fill: t.text2 });
  const legendY = 82;
  body += `<circle cx="${W - PAD - 200}" cy="${legendY - 4}" r="4.5" fill="${t.a1}"/>`;
  body += type.run("LATEST ITERATION", { x: W - PAD - 188, y: legendY, size: 10.5, face: "mono", tracking: 0.18, fill: t.text3 });

  const trackX = 496;
  const trackW = W - PAD - trackX;
  const slot = trackW / 4;
  const rowH = 156;
  let y0 = 200;
  LINES.forEach((line, li) => {
    body += hairline(t, PAD, y0, W - PAD);
    const color = [t.a1, t.a2, t.a3, t.a2, t.a1][li];
    body += type.run(`0${li + 1}`, { x: PAD, y: y0 + 46, size: 11, face: "mono", tracking: 0.2, fill: color });
    body += type.run(line.name, { x: PAD + 40, y: y0 + 48, size: 25, face: "title", fill: t.text });
    body += type.run(line.kind, { x: PAD + 40, y: y0 + 74, size: 14, fill: t.text2 });
    body += type.run(line.context, { x: PAD + 40, y: y0 + 98, size: 9.5, face: "mono", tracking: 0.14, fill: t.text3 });
    line.icons.forEach((k, i) => (body += techMark(type, k, PAD + 40 + i * 32, y0 + 112, 20, t)));

    const ty = y0 + 52;
    const n = line.steps.length;
    const xs = line.steps.map((_, i) => trackX + 8 + i * slot);
    body += `<path d="M${trackX} ${ty}H${W - PAD}" stroke="${t.line}"/>`;
    body += `<path d="M${xs[0]} ${ty}H${xs[n - 1]}" stroke="${color}" stroke-opacity=".55"/>`;
    body += `<path d="M${xs[0]} ${ty}H${xs[n - 1]}" stroke="${color}" stroke-width="2" stroke-dasharray="14 400" class="flow" style="animation-delay:-${li * 0.7}s"/>`;
    line.steps.forEach((s, i) => {
      const x = xs[i];
      const last = i === n - 1;
      body += last
        ? `<circle cx="${x}" cy="${ty}" r="5.5" fill="${color}" class="halo"/><circle cx="${x}" cy="${ty}" r="5.5" fill="${color}"/>`
        : `<circle cx="${x}" cy="${ty}" r="4.5" fill="${t.bg0}" stroke="${color}" stroke-width="1.4"/>`;
      body += type.run(s.p, { x: x - 6, y: ty - 18, size: 10.5, face: "mono", tracking: 0.14, fill: last ? color : t.text3 });
      body += type.run(s.title, { x: x - 6, y: ty + 34, size: 14.5, face: last ? "strong" : "medium", fill: t.text });
      body += type.run(s.line, { x: x - 6, y: ty + 55, size: 12.5, fill: t.text3 });
    });
    y0 += rowH;
  });
  const H = y0 + 24;
  const frame = panel(t, W, H, { aura: [0.9, 0], auraSize: 0.35 });
  const style = `.flow { animation: dash 9s linear infinite; } @keyframes dash { from { stroke-dashoffset: 414; } to { stroke-dashoffset: 0; } }`;
  return svgDocument({
    width: W, height: H, type, style, defs: frame.defs,
    title: "Team product lines at UOC, built in iterations",
    desc: LINES.map((l) => `${l.name} (${l.context.toLowerCase()}): ${l.steps.map((s) => `${s.p} ${s.title}, ${s.line}`).join(" → ")}.`).join(" "),
    body: frame.body + body,
  });
}

// ---------------------------------------------------------------------------------------------
// Technology matrix

function stackPanel(t) {
  const type = new Type();
  let body = "";
  body += eyebrow(type, t, { x: PAD, y: 78, label: "TECHNOLOGY" });
  body += type.run("Stack", { x: PAD - 2, y: 134, size: 34, face: "title", fill: t.text });
  // Legend.
  const legend = [
    ["IN PRODUCTION", `<circle r="3" fill="${t.green}"/>`],
    ["LEARNING", `<path d="M-6 0H6" stroke="${t.text3}" stroke-dasharray="2 3"/>`],
  ];
  let lx = W - PAD;
  for (const [label, mark] of legend.reverse()) {
    const w = textWidth(label, "mono", 10.5, 0.18);
    body += type.run(label, { x: lx, y: 134, size: 10.5, face: "mono", tracking: 0.18, fill: t.text3, anchor: "end" });
    body += `<g transform="translate(${r1(lx - w - 14)} 130)">${mark}</g>`;
    lx -= w + 50;
  }
  let y = 168;
  const itemsX = 320;
  STACK.forEach((group) => {
    body += hairline(t, PAD, y, W - PAD);
    const row = techRow(type, t, group.items, itemsX, y + 40, W - PAD - itemsX, { gap: 28, rowH: 40 });
    body += type.run(group.layer, { x: PAD, y: y + 40, size: 15, face: "strong", fill: t.text });
    body += type.run(`${group.items.length} TECHNOLOGIES`, { x: PAD, y: y + 62, size: 9.5, face: "mono", tracking: 0.18, fill: t.text3 });
    body += row.svg;
    y += Math.max(row.height, 52) + 24;
  });
  const H = y + 8;
  const frame = panel(t, W, H, { aura: [0.1, 0], auraSize: 0.35 });
  return svgDocument({
    width: W, height: H, type, defs: frame.defs,
    title: "Technology stack",
    desc: STACK.map((g) => `${g.layer}: ${g.items.map(([l, , tier]) => (tier === "live" ? `${l} (in production)` : tier === "learn" ? `${l} (learning)` : l)).join(", ")}.`).join(" "),
    body: frame.body + body,
  });
}

// ---------------------------------------------------------------------------------------------
// Path: operations → DAW → products → internship

function pathPanel(t) {
  const type = new Type();
  const H = 276;
  let body = "";
  body += eyebrow(type, t, { x: PAD, y: 78, label: "TRAJECTORY" });
  const ty = 140;
  const cell = (W - PAD * 2) / PATH.length;
  const xs = PATH.map((_, i) => PAD + 6 + i * cell);
  const lastDone = PATH.findLastIndex((p) => p.state === "done");
  body += `<path d="M${xs[0]} ${ty}H${xs[lastDone]}" stroke="url(#path-line)" stroke-width="1.6"/>`;
  body += `<path d="M${xs[lastDone]} ${ty}H${W - PAD}" stroke="${t.line2}" stroke-dasharray="3 5"/>`;
  body += `<circle r="3" fill="${t.a3}" class="probe" style="offset-path: path('M${xs[0]} ${ty}H${xs[PATH.length - 1]}')"/>`;
  PATH.forEach((p, i) => {
    const x = xs[i];
    const next = p.state === "next";
    const color = [t.a1, t.a2, t.a3, t.green][i];
    body += next
      ? `<circle cx="${x}" cy="${ty}" r="6" fill="${color}" class="halo"/><circle cx="${x}" cy="${ty}" r="6" fill="${t.bg0}" stroke="${color}" stroke-width="1.6"/><circle cx="${x}" cy="${ty}" r="2.4" fill="${color}"/>`
      : `<circle cx="${x}" cy="${ty}" r="5" fill="${t.bg0}" stroke="${color}" stroke-width="1.6"/>`;
    body += type.run(p.index, { x: x - 6, y: ty - 22, size: 10.5, face: "mono", tracking: 0.2, fill: color });
    body += type.run(p.title, { x: x - 6, y: ty + 46, size: 22, face: "title", fill: t.text });
    p.lines.forEach((l, j) => (body += type.run(l, { x: x - 6, y: ty + 76 + j * 22, size: 13.5, fill: j ? t.text3 : t.text2 })));
  });
  const frame = panel(t, W, H, { aura: [0.88, 0.1], auraSize: 0.3 });
  const defs = `${frame.defs}<linearGradient id="path-line" gradientUnits="userSpaceOnUse" x1="${xs[0]}" y1="0" x2="${xs[lastDone]}" y2="0"><stop offset="0" stop-color="${t.a1}"/><stop offset=".5" stop-color="${t.a2}"/><stop offset="1" stop-color="${t.a3}"/></linearGradient>`;
  const style = `.probe { animation: travel 9s cubic-bezier(.45,0,.55,1) infinite; }`;
  return svgDocument({
    width: W, height: H, type, style, defs,
    title: "Trajectory",
    desc: PATH.map((p) => `${p.index} ${p.title}: ${p.lines.join(", ")}`).join(" → "),
    body: frame.body + body,
  });
}

// ---------------------------------------------------------------------------------------------
// Closing signature

function signature(t) {
  const type = new Type();
  const H = 250;
  const cx = W / 2;
  let body = "";
  // Small instrument mark.
  body += `<g transform="translate(${cx} 64)">
    <circle r="22" stroke="${t.line2}"/>
    <circle r="22" stroke="${t.a1}" stroke-width="1.6" stroke-dasharray="18 120" class="spin" style="animation-duration: 8s"/>
    <ellipse rx="30" ry="9" stroke="${t.a2}" stroke-opacity=".6" transform="rotate(-24)"/>
    <circle r="3" fill="${t.a1}"/>
  </g>`;
  const words = PROFILE.philosophy;
  const sep = "   →   ";
  const segs = words.flatMap((w, i) => [
    { t: w, fill: [t.a1, t.a2, t.a3, t.green][i] },
    ...(i < words.length - 1 ? [{ t: sep, fill: t.line2 }] : []),
  ]);
  body += type.run(segs, { x: cx, y: 136, size: 12, face: "mono", tracking: 0.26, anchor: "middle" });
  body += type.run("Building my path through discipline, technology and continuous growth.", { x: cx, y: 178, size: 18, face: "body", fill: t.text, anchor: "middle" });
  body += type.run("ERICK COLL RODRÍGUEZ  ·  GIRONA, CATALUNYA  ·  2026", { x: cx, y: 214, size: 10, face: "mono", tracking: 0.24, fill: t.text3, anchor: "middle" });
  const frame = panel(t, W, H, { aura: [0.5, 0], auraSize: 0.4 });
  const style = `.spin { transform-box: view-box; transform-origin: 0 0; animation: spin linear infinite; }`;
  return svgDocument({
    width: W, height: H, type, style, defs: frame.defs,
    title: "Discipline builds consistency. Consistency builds skill. Skill builds value.",
    desc: "Building my path through discipline, technology and continuous growth.",
    body: frame.body + body,
  });
}

// ---------------------------------------------------------------------------------------------

const ASSETS = {
  hero,
  "project-hotelscout": (t) => featured(t, FEATURED[0]),
  "project-forja": (t) => featured(t, FEATURED[1]),
  "product-lines": productLines,
  stack: stackPanel,
  trajectory: pathPanel,
  signature,
  ...Object.fromEntries(CTAS.map((c) => [c.file, (t) => cta(t, c)])),
};

for (const dir of ["hero", "modules", "panels", "ui"]) await rm(new URL(`assets/${dir}`, ROOT), { recursive: true, force: true });
for (const t of Object.values(THEMES)) {
  for (const [name, build] of Object.entries(ASSETS)) {
    markId = 0;
    await write(`assets/${t.name}/${name}.svg`, build(t));
  }
}
