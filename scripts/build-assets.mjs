// Builds the static SVG assets of the profile README from scripts/data/profile.mjs.
// Usage: npm install && npm run build:assets
// Style: "the Matrix" in electric blue on black, digital rain, decoding text, glitches, CRT finish.
// Text is drawn from glyph outlines (see build-glyphs.mjs). Technology marks are the original
// full-colour logos from Devicon (MIT), or Simple Icons (CC0) in their brand colour.
// Every random choice comes from a seeded generator, so builds are reproducible.

import { mkdir, writeFile, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import * as simpleIcons from "simple-icons";
import { writeGlyphs } from "./build-glyphs.mjs";

writeGlyphs();
const {
  M, Type, textWidth, wrap, rng, rainChar, rain, crt, terminal, statusTag, prompt, svgDocument, r1, r2,
} = await import("./lib/design.mjs");
const { PROFILE, CTAS, ICONS, STACK, FEATURED, LINES, PATH, PRODUCT_LINKS, OTHER_PROJECTS, ABOUT, NOW, GRADES, AI } = await import("./data/profile.mjs");

const ROOT = new URL("../", import.meta.url);
const W = 1200;
const PAD = 64;

// ---------------------------------------------------------------------------------------------
// Technology marks (original colours, adjusted only when they would vanish on black)

const SIMPLE_ICONS = Object.fromEntries(Object.values(simpleIcons).filter((i) => i && i.slug).map((i) => [i.slug, i]));
const DEVICON_DIR = new URL("../node_modules/devicon/icons/", import.meta.url);
const trim = (d) => d.replace(/(\d*\.\d{2})\d+/g, "$1");

const luminance = (hex) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

function legible(hex) {
  const lum = luminance(hex);
  if (lum < 0.12) return M.text;
  if (lum < 0.42) {
    const n = parseInt(hex.replace("#", ""), 16);
    const mix = lum < 0.25 ? 0.62 : 0.45;
    return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * mix).toString(16).padStart(2, "0")).join("")}`;
  }
  return hex.startsWith("#") ? hex : `#${hex}`;
}

const deviconCache = new Map();
let markId = 0;
function devicon(slug, x, y, size, { bold = 0 } = {}) {
  if (!deviconCache.has(slug)) {
    const raw = readFileSync(new URL(`${slug}.svg`, DEVICON_DIR), "utf8");
    const viewBox = raw.match(/viewBox="([^"]+)"/)[1];
    let inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    inner = inner.replace(/#([0-9a-fA-F]{6})\b/g, (m, hex) => (luminance(hex) < 0.42 ? legible(hex) : m));
    if (bold) {
      const stroke = inner.match(/fill="(#[0-9a-fA-F]{6})"/)?.[1] ?? M.text;
      inner = `<g stroke="${stroke}" stroke-width="${bold}" stroke-linejoin="round">${inner}</g>`;
    }
    deviconCache.set(slug, { viewBox, inner: trim(inner) });
  }
  const { viewBox, inner } = deviconCache.get(slug);
  const p = `m${++markId}`;
  const scoped = inner
    .replace(/id="([^"]+)"/g, `id="${p}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${p}-$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${p}-$1"`);
  return `<svg x="${r1(x)}" y="${r1(y)}" width="${size}" height="${size}" viewBox="${viewBox}">${scoped}</svg>`;
}

// Generic marks (no official logo) are drawn in the theme's blue.
function monogram(type, text, x, y, size) {
  const c = M.g;
  const fs = text.length > 2 ? size * 0.36 : size * 0.46;
  return `<g><rect x="${r1(x + 0.5)}" y="${r1(y + 0.5)}" width="${size - 1}" height="${size - 1}" rx="${r1(size * 0.18)}" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-opacity=".75"/>
${type.run(text, { x: x + size / 2, y: y + size / 2 + fs * 0.36, size: fs, face: "code", fill: c, anchor: "middle" })}</g>`;
}

function techMark(type, key, x, y, size) {
  const spec = ICONS[key];
  if (!spec) throw new Error(`No icon defined for "${key}" in scripts/data/profile.mjs`);
  if (spec.dev) return devicon(spec.dev, x, y, size, spec);
  if (spec.si) {
    const icon = SIMPLE_ICONS[spec.si];
    if (!icon) throw new Error(`Unknown Simple Icons slug: ${spec.si}`);
    return `<path transform="translate(${r1(x)} ${r1(y)}) scale(${r2(size / 24)})" fill="${legible(icon.hex)}" d="${trim(icon.path)}"/>`;
  }
  return monogram(type, spec.mono, x, y, size);
}

// Every logo sits on the same small plate, so dark and light marks read equally well.
function plate(x, y, size) {
  const p = size * 0.32;
  return `<rect x="${r1(x - p)}" y="${r1(y - p)}" width="${r1(size + p * 2)}" height="${r1(size + p * 2)}" rx="${r1(size * 0.3)}" fill="#0E2248" fill-opacity=".9" stroke="${M.line2}" stroke-opacity=".8"/>`;
}

function mark(type, key, x, y, size) {
  return plate(x, y, size) + techMark(type, key, x, y, size);
}

// Logo + name, flowed into rows. Live items get a "running" light, learning items are dimmed.
// Logo + name. With `cols`, items sit in a fixed grid so every column lines up; otherwise they flow.
function techRow(type, items, x0, y0, maxW, { size = 20, font = 14.5, gap = 28, rowH = 42, cols } = {}) {
  let x = x0;
  let y = y0;
  let out = "";
  const cell = cols ? maxW / cols : 0;
  for (const [i, [label, key, tier]] of items.entries()) {
    const inset = size * 0.32;
    const w = inset + size + 18 + textWidth(label, "medium", font) + (tier === "live" ? 16 : 0);
    if (cols) {
      if (w > cell - 6) throw new Error(`"${label}" does not fit a ${Math.round(cell)}px grid cell`);
      x = x0 + (i % cols) * cell;
      y = y0 + Math.floor(i / cols) * rowH;
    } else if (x > x0 && x + w > x0 + maxW) {
      x = x0;
      y += rowH;
    }
    const dim = tier === "learn";
    out += `<g${dim ? ' opacity=".42"' : ""}>${mark(type, key ?? label, x + inset, y - size + 4, size)}
      ${type.run(label, { x: x + inset + size + 18, y, size: font, face: "medium", fill: dim ? M.text3 : M.text })}
      ${tier === "live" ? `<circle cx="${r1(x + w - 4)}" cy="${r1(y - font * 0.34)}" r="3.2" fill="${M.g}" filter="url(#glow-soft)" class="pulse"/>` : ""}
      ${dim ? `<path d="M${r1(x + inset + size + 18)} ${r1(y + 7)}H${r1(x + w)}" stroke="${M.text3}" stroke-dasharray="2 3"/>` : ""}</g>`;
    if (!cols) x += w + gap;
  }
  return { svg: out, height: y - y0 + rowH };
}

const write = async (path, svg) => {
  const url = new URL(path, ROOT);
  await mkdir(new URL("./", url), { recursive: true });
  await writeFile(url, svg);
  console.log(`wrote ${path} (${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB)`);
};

// Box with glowing corner brackets.
function box(x, y, w, h, { fill = M.panel2, opacity = 0.85, corner = 9, stroke = M.line2, accent = M.g } = {}) {
  const c = corner;
  const brackets = [
    `M${x} ${y + c}V${y}H${x + c}`, `M${x + w - c} ${y}H${x + w}V${y + c}`,
    `M${x + w} ${y + h - c}V${y + h}H${x + w - c}`, `M${x + c} ${y + h}H${x}V${y + h - c}`,
  ].join("");
  return `<rect x="${r1(x) + 0.5}" y="${r1(y) + 0.5}" width="${r1(w) - 1}" height="${r1(h) - 1}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}"/>
<path d="${brackets}" stroke="${accent}" stroke-width="1.6"/>`;
}

// Text that decodes from falling katakana into its final characters, one by one, on load.
function decode(type, text, { x, y, size, face = "display", fill = M.hi, start = 0.4, stagger = 0.06, seed = 7, tracking = 0, filter }) {
  const rand = rng(seed);
  const scale = size / 1000;
  let pen = 0;
  let finals = "";
  let scrambles = "";
  [...text].forEach((ch, i) => {
    const adv = textWidth(ch, face, 1000);
    if (ch !== " ") {
      const t = r2(start + i * stagger + rand() * 0.25);
      const id = type.glyph(face, ch);
      finals += `<use href="#${id}" x="${Math.round(pen)}" class="dc" style="animation-delay:${t}s"/>`;
      const a = rainChar(rand);
      const b = rainChar(rand);
      const ia = type.glyph(a.face, a.ch);
      const ib = type.glyph(b.face, b.ch);
      // Katakana are a full em wide: squeeze them into the letter's cell.
      const k = adv / 1000;
      scrambles += `<g class="sc" style="animation-duration:${t}s"><g transform="translate(${Math.round(pen)} 0) scale(${r2(k)} .9)"><use href="#${ia}" class="sw1" style="animation-duration:.18s"/><use href="#${ib}" class="sw2" style="animation-duration:.18s"/></g></g>`;
    }
    pen += adv + tracking * 1000;
  });
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${scale})"${filter ? ` filter="url(#${filter})"` : ""}>
  <g fill="${M.g}">${scrambles}</g><g fill="${fill}">${finals}</g></g>`;
}

const DECODE_STYLE = `
  .dc { animation: dc .01s steps(1) both; } @keyframes dc { from { opacity: 0; } to { opacity: 1; } }
  .sc { opacity: 0; animation: sc 1s steps(1) both; } @keyframes sc { from { opacity: 1; } to { opacity: 0; } }`;

// A command typed character by character (SMIL clip), followed by a blinking block cursor.
function typed(type, segs, { x, y, size = 16, begin = 0.2, perChar = 0.035, id, cursor = true }) {
  const text = segs.map((s) => s.t).join("");
  const width = textWidth(text, "term", size);
  const n = [...text].length;
  const values = Array.from({ length: n + 1 }, (_, i) => r1((width * i) / n)).join(";");
  const dur = r2(n * perChar);
  const cw = size * 0.55;
  return `<clipPath id="${id}"><rect x="${x}" y="${r1(y - size)}" height="${r1(size * 1.5)}" width="${r1(width)}">
    <animate attributeName="width" values="${values}" dur="${dur}s" begin="${begin}s" fill="freeze" calcMode="discrete"/></rect></clipPath>
  <g clip-path="url(#${id})">${type.run(segs, { x, y, size, face: "term" })}</g>
  ${cursor ? `<rect x="${r1(x + width + 4)}" y="${r1(y - size * 0.8)}" width="${r1(cw)}" height="${r1(size * 0.95)}" fill="${M.g}" class="blink"/>` : ""}`;
}

// ---------------------------------------------------------------------------------------------
// Hero

function hero() {
  const H = 660;
  const type = new Type();
  const term = terminal(type, W, H, { title: "erick@matrix: ~/identity — zsh — 1200×660", status: "CONNECTED" });
  const fx = crt(W, H);
  const bg = rain(type, { y: term.top, w: W, h: H - term.top, seed: 11, density: 0.92, opacity: 0.5, id: "bg" });

  // The monogram, carved out of dense, fast rain.
  const ecX = 760;
  const ecY = 448;
  const ecSize = 300;
  const dense = rain(type, { x: ecX - 10, y: 150, w: 400, h: 340, size: 13, colW: 14, seed: 23, density: 1, minLen: 18, maxLen: 34, speed: [2.4, 5], swap: 0.2, id: "ec" });
  const dense2 = rain(type, { x: ecX - 3, y: 150, w: 400, h: 340, size: 13, colW: 14, seed: 29, density: 0.8, minLen: 12, maxLen: 34, speed: [3, 6.5], swap: 0, opacity: 0.7, id: "ec2" });
  const ecMask = type.run("EC", { x: ecX, y: ecY, size: ecSize, face: "display", fill: "#fff", tracking: -0.04 });
  const ecOutline = type.run("EC", { x: ecX, y: ecY, size: ecSize, face: "display", tracking: -0.04 });

  const typedCmd = typed(type, [
    { t: "root@uoc", fill: M.g }, { t: ":", fill: M.text3 }, { t: "~", fill: M.blue }, { t: "$ ", fill: M.text3 },
    { t: "./whoami --verbose", fill: M.hi },
  ], { x: PAD, y: 104, size: 17, id: "cmd", begin: 0.1 });

  const nameStart = 0.9;
  const name1 = decode(type, PROFILE.name[0], { x: PAD - 4, y: 236, size: 74, start: nameStart, seed: 3, filter: "glow-strong" });
  const name2 = decode(type, PROFILE.name[1], { x: PAD - 4, y: 318, size: 74, start: nameStart + 0.35, seed: 5, filter: "glow-strong" });
  const nameStatic = `${type.run(PROFILE.name[0], { x: PAD - 4, y: 236, size: 74, face: "display" })}${type.run(PROFILE.name[1], { x: PAD - 4, y: 318, size: 74, face: "display" })}`;
  const glitch = [
    { y: 180, h: 22, cls: "gl1", color: M.g },
    { y: 262, h: 30, cls: "gl2", color: M.blue },
    { y: 292, h: 14, cls: "gl3", color: M.hi },
  ].map((g, i) => `<clipPath id="gc${i}"><rect x="0" y="${g.y}" width="740" height="${g.h}"/></clipPath>
    <g clip-path="url(#gc${i})"><g class="${g.cls}" fill="${g.color}">${nameStatic}</g></g>`).join("");

  const tag = "[ ACCESS GRANTED · IDENTITY DECRYPTED ]";
  const lines = [
    [{ t: "> ", fill: M.g, face: "term" }, { t: PROFILE.role, fill: M.hi, face: "strong" }],
    [{ t: "> ", fill: M.g, face: "term" }, { t: "Final semester · Web Application Development (DAW) · UOC", fill: M.text, face: "body" }],
    [{ t: "> ", fill: M.g, face: "term" }, { t: `Girona, Catalunya · ${PROFILE.coordinates}`, fill: M.text2, face: "body" }],
  ];
  const info = lines.map((segs, i) => type.run(segs, { x: PAD, y: 372 + i * 32, size: i ? 18 : 23, cls: "rise", style: `animation-delay:${r2(2.1 + i * 0.15)}s` })).join("");

  const pillLabel = PROFILE.status;
  const pw = textWidth(pillLabel, "term", 15, 0.2) + 54;
  const pill = `<g class="rise" style="animation-delay:2.6s">
    <rect x="${PAD + 0.5}" y="474.5" width="${r1(pw)}" height="36" fill="${M.g}" fill-opacity=".1" stroke="${M.g}" filter="url(#glow-soft)"/>
    <circle cx="${PAD + 18}" cy="492.5" r="4.5" fill="${M.g}" class="blink" filter="url(#glow)"/>
    ${type.run(pillLabel, { x: PAD + 32, y: 498, size: 15, face: "term", tracking: 0.2, fill: M.g })}</g>
    ${type.run("Disponible para prácticas DAW · fechas por concretar", { x: PAD + pw + 20, y: 498, size: 14.5, face: "body", fill: M.text3, cls: "rise", style: "animation-delay:2.8s" })}`;

  // Figures.
  const top = 548;
  const cell = (W - PAD * 2 - 3 * 16) / 4;
  const figures = PROFILE.figures.map((f, i) => {
    const x = PAD + i * (cell + 16);
    return `${box(x, top, cell, 80, { fill: M.bg, opacity: 0.82 })}
      ${type.run(f.value, { x: x + 20, y: top + 46, size: 34, face: "display", fill: M.g, cls: "glowtxt" })}
      ${type.run(f.unit, { x: x + 26 + textWidth(f.value, "display", 34), y: top + 46, size: 15, face: "term", fill: M.text3 })}
      ${type.run(f.label, { x: x + 20, y: top + 66, size: 11.5, face: "term", tracking: 0.16, fill: M.text2 })}`;
  }).join("");

  const defs = `${term.defs}${fx.defs}
<linearGradient id="plate" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".93"/><stop offset=".52" stop-color="#000" stop-opacity=".82"/><stop offset=".64" stop-color="#000" stop-opacity="0"/></linearGradient>
<mask id="ec-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">${ecMask}</mask>
<radialGradient id="ec-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${M.g}" stop-opacity=".22"/><stop offset="1" stop-color="${M.g}" stop-opacity="0"/></radialGradient>`;
  const style = `${bg.style}${dense.style}${dense2.style}${fx.style}${DECODE_STYLE}
    .rise { animation: rise .5s steps(4) both; } @keyframes rise { from { opacity: 0; } }
    .glowtxt { filter: url(#glow); }
    .gl1, .gl2, .gl3 { opacity: 0; animation: glitch 5.5s steps(1) infinite; }
    .gl2 { animation-delay: 1.7s; } .gl3 { animation-delay: 3.1s; }
    @keyframes glitch { 0%, 90% { opacity: 0; transform: none; } 91% { opacity: .9; transform: translateX(-9px); } 93% { opacity: .9; transform: translateX(7px); } 95% { opacity: .7; transform: translateX(-3px); } 96% { opacity: 0; } }`;
  const body = `${term.back}
<g clip-path="url(#crt-clip)">
  ${bg.svg}
  <rect y="${term.top}" width="${W}" height="${H - term.top}" fill="url(#plate)"/>
  <ellipse cx="${ecX + 180}" cy="${ecY - 110}" rx="260" ry="200" fill="url(#ec-glow)"/>
  <g mask="url(#ec-mask)"><rect x="${ecX - 20}" y="140" width="420" height="340" fill="${M.g}" fill-opacity=".1"/>${dense.svg}${dense2.svg}</g>
  <g fill="none" stroke="${M.g}" stroke-opacity=".55" stroke-width="5" filter="url(#glow)">${ecOutline}</g>
</g>
${typedCmd}
${type.run(tag, { x: PAD, y: 148, size: 13, face: "term", tracking: 0.24, fill: M.g, cls: "rise flicker", style: "animation-delay:.8s" })}
${name1}${name2}${glitch}
${info}
${pill}
${figures}
${fx.body}
${term.front}`;
  return svgDocument({
    width: W, height: H, type, style, defs, body,
    title: "Erick Coll Rodríguez — full-stack developer in training",
    desc: "Open to a DAW internship. Girona, Catalunya. Final semester of Web Application Development at the UOC, grade average 9.29 out of 10, 7+ years of professional experience, 2 products in production, 5 team product lines.",
  });
}

// ---------------------------------------------------------------------------------------------
// Call-to-action buttons

function cta({ label, detail, primary }, i) {
  const w = 380;
  const h = 84;
  // Drawn at 380 × 84 inside a transparent gutter, so three buttons fill a row at 33.26 % each.
  const ow = Math.round(chipPercents(3).item * UNIT);
  const oh = Math.round((h * ow) / (w + 12));
  const type = new Type();
  const r = rain(type, { w, h, size: 11, colW: 13, seed: 40 + i, density: 0.7, minLen: 4, maxLen: 9, speed: [3, 7], opacity: primary ? 0.32 : 0.2, id: "cr" });
  const defs = `<clipPath id="cta-clip"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="6"/></clipPath>
<linearGradient id="cta-fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".92"/><stop offset=".7" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>`;
  const body = `
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="6" fill="${M.panel}"/>
<g clip-path="url(#cta-clip)">${r.svg}<rect width="${w}" height="${h}" fill="url(#cta-fade)"/></g>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="6" stroke="${primary ? M.g : M.line2}" stroke-width="${primary ? 1.6 : 1.2}"${primary ? ' filter="url(#glow-soft)" class="pulse"' : ""}/>
${box(18, 18, 48, 48, { fill: M.bg, opacity: 1 })}
${type.run(">_", { x: 42, y: 49, size: 20, face: "display", fill: M.g, anchor: "middle" })}
${type.run(label.toUpperCase(), { x: 86, y: 42, size: 19, face: "display", tracking: 0.08, fill: M.hi })}
${type.run(detail, { x: 86, y: 64, size: 13.5, face: "term", fill: M.text3 })}
${type.run("↗", { x: w - 26, y: 50, size: 22, face: "display", fill: primary ? M.g : M.text3, anchor: "end" })}`;
  const k = (ow - 12) / w;
  return svgDocument({
    width: ow, height: oh, type, defs, style: r.style, title: `${label} — ${detail}`, desc: `Open ${label}`,
    body: `<g transform="translate(6 ${r2((oh - h * k) / 2)}) scale(${r2(k * 1000) / 1000})">${body}</g>`,
  });
}

// ---------------------------------------------------------------------------------------------
// Flagship product terminals

function archFlow(type, flow, edges, x, y, w, seed) {
  const h = 86;
  const gap = 40;
  let out = "";
  flow.forEach((node, i) => {
    const top = y + i * (h + gap);
    out += `${box(x, top, w, h)}
      ${type.run(`[${node.tag}]`, { x: x + 22, y: top + 28, size: 12, face: "term", tracking: 0.16, fill: M.g })}
      ${type.run(`0${i + 1}`, { x: x + w - 20, y: top + 28, size: 12, face: "term", fill: M.text3, anchor: "end" })}
      ${type.run(node.title, { x: x + 22, y: top + 54, size: 17.5, face: "strong", fill: M.hi })}
      ${type.run(node.line, { x: x + 22, y: top + 74, size: 13.5, face: "body", fill: M.text2 })}`;
    if (i < flow.length - 1) {
      const cx = x + 46;
      const y1 = top + h;
      const y2 = top + h + gap;
      out += `<path d="M${cx} ${y1}V${y2}" stroke="${M.line2}" stroke-dasharray="3 3"/>
        <rect x="${cx - 3}" y="-3" width="6" height="6" fill="${M.g}" filter="url(#glow)" class="packet" style="offset-path: path('M${cx} ${y1 - 3}V${y2 + 3}'); animation-delay:-${r2(i * 0.6 + seed * 0.1)}s"/>
        ${type.run(`→ ${edges[i]}`, { x: cx + 18, y: y1 + gap / 2 + 5, size: 12.5, face: "term", fill: M.text3 })}`;
    }
  });
  return { svg: out, height: flow.length * h + (flow.length - 1) * gap };
}

function featured(mod, n) {
  const type = new Type();
  const slug = mod.file;
  let body = "";
  const colL = PAD;
  const colLW = 500;
  const colR = 624;
  const colRW = W - PAD - colR;

  body += prompt(type, { x: PAD, y: 98, index: mod.index, label: "FLAGSHIP PRODUCT · RUNNING IN PRODUCTION", w: W - PAD * 2 });
  body += decode(type, mod.name.toUpperCase(), { x: PAD - 3, y: 168, size: 54, start: 0.3, seed: 31 + n, filter: "glow-strong" });
  body += type.run([{ t: "> ", fill: M.g, face: "term" }, { t: mod.kind, fill: M.text, face: "medium" }], { x: PAD, y: 206, size: 19 });

  let y = 254;
  const sum = paragraph(type, mod.summary, colL, y, colLW, { size: 16, lh: 26, fill: M.text });
  body += sum.svg;
  y = sum.bottom + 26;
  y += 26;
  body += prompt(type, { x: colL, y, label: "KEY SYSTEMS" });
  y += 34;
  for (const s of mod.systems) {
    body += type.run([{ t: "[+] ", fill: M.g, face: "term" }, { t: s, fill: M.text, face: "body" }], { x: colL, y, size: 15.5 });
    y += 30;
  }
  const leftBottom = y;

  body += prompt(type, { x: colR, y: 254, label: "ARCHITECTURE" });
  const arch = archFlow(type, mod.flow, mod.edges, colR, 274, colRW, n);
  body += arch.svg;
  let rightBottom = 274 + arch.height;
  let top = Math.max(leftBottom, rightBottom) + 26;
  // Optional modules: a full-width row of dashed cards under both columns.
  if (mod.extras) {
    top += 8;
    body += prompt(type, { x: PAD, y: top, label: "OPTIONAL MODULES · LOADED ON DEMAND", w: W - PAD * 2 });
    const ey = top + 22;
    const k = mod.extras.length;
    const gap = 16;
    const cw = (W - PAD * 2 - gap * (k - 1)) / k;
    mod.extras.forEach((e, i) => {
      const x = PAD + i * (cw + gap);
      body += `<rect x="${r1(x) + 0.5}" y="${ey + 0.5}" width="${r1(cw) - 1}" height="79" fill="${M.bg}" fill-opacity=".75" stroke="${M.line2}" stroke-dasharray="4 3"/>
        ${type.run(e.tag, { x: x + 20, y: ey + 28, size: 11.5, face: "term", tracking: 0.16, fill: M.g })}
        ${type.run(e.title, { x: x + 20, y: ey + 56, size: 16, face: "strong", fill: M.hi })}
        ${type.run(e.line, { x: x + cw - 20, y: ey + 56, size: 13.5, face: "body", fill: M.text2, anchor: "end" })}`;
    });
    top = ey + 80 + 26;
  }
  const cell = (W - PAD * 2 - 3 * 16) / 4;
  const numeric = /^\d/.test(mod.metrics[0][0]);
  mod.metrics.forEach(([value, label], i) => {
    const x = PAD + i * (cell + 16);
    body += box(x, top, cell, 92, { fill: M.bg, opacity: 0.8 });
    body += type.run(numeric ? value : value.toUpperCase(), { x: x + 20, y: top + 52, size: numeric ? 40 : 26, face: "display", fill: M.g, cls: "glowtxt" });
    body += type.run(label.toUpperCase(), { x: x + 20, y: top + 76, size: 11.5, face: "term", tracking: 0.14, fill: M.text2 });
  });
  top += 128;
  body += prompt(type, { x: PAD, y: top, label: "BUILT WITH", w: W - PAD * 2 });
  const row = techRow(type, mod.stack, PAD, top + 46, W - PAD * 2, { cols: 5 });
  body += row.svg;
  const H = Math.round(top + 26 + row.height + 16);

  const term = terminal(type, W, H, { title: `~/products/${slug} — cat README.md`, status: `LIVE · ${mod.url}` });
  const fx = crt(W, H);
  const bg = rain(type, { y: term.top, w: W, h: H - term.top, seed: 50 + n, density: 0.5, opacity: 0.16, id: "bg" });
  const style = `${bg.style}${fx.style}${DECODE_STYLE}
    .glowtxt { filter: url(#glow); }
    .packet { animation: travel 1.8s linear infinite; }`;
  return svgDocument({
    width: W, height: H, type, style, defs: term.defs + fx.defs,
    title: `${mod.name} — ${mod.kind}`,
    desc: `${mod.summary} Architecture: ${mod.flow.map((f) => `${f.title} (${f.line})`).join(" → ")}. ${mod.metrics.map(([v, l]) => `${v} ${l}`).join(", ")}.`,
    body: `${term.back}<g clip-path="url(#crt-clip)">${bg.svg}</g>${body}${fx.body}${term.front}`,
  });
}

// ---------------------------------------------------------------------------------------------
// Team product lines

function productLines() {
  const type = new Type();
  let body = "";
  const releases = LINES.reduce((a, l) => a + l.steps.length, 0);
  body += prompt(type, { x: PAD, y: 98, label: "TEAM PRODUCT LINES · UOC", w: W - PAD * 2 });
  body += decode(type, "BUILT IN ITERATIONS", { x: PAD - 2, y: 158, size: 40, start: 0.3, seed: 61, filter: "glow-strong" });
  body += type.run([{ t: "> ", fill: M.g, face: "term" }, { t: "Every line grew delivery by delivery, and every delivery is its own repository.", fill: M.text, face: "body" }], { x: PAD, y: 192, size: 16.5 });

  const trackX = 482;
  const slot = (W - PAD - trackX) / 4;
  const rowH = 160;
  let y0 = 226;
  LINES.forEach((line, li) => {
    body += `<path d="M${PAD} ${y0 + 0.5}H${W - PAD}" stroke="${M.line}"/>`;
    body += type.run(`[0${li + 1}]`, { x: PAD, y: y0 + 46, size: 14, face: "term", fill: M.g });
    body += type.run(line.name.toUpperCase(), { x: PAD + 50, y: y0 + 48, size: 23, face: "display", fill: M.hi, cls: "glowtxt" });
    body += type.run(line.kind, { x: PAD + 50, y: y0 + 74, size: 14, face: "body", fill: M.text });
    body += type.run(line.context, { x: PAD + 50, y: y0 + 98, size: 11.5, face: "term", tracking: 0.08, fill: M.text3 });
    line.icons.forEach((k, i) => (body += mark(type, k, PAD + 50 + 6.4 + i * 38, y0 + 116, 20)));

    const ty = y0 + 54;
    const n = line.steps.length;
    const xs = line.steps.map((_, i) => trackX + 8 + i * slot);
    body += `<path d="M${trackX} ${ty}H${W - PAD}" stroke="${M.line}" stroke-dasharray="2 4"/>`;
    body += `<path d="M${xs[0]} ${ty}H${xs[n - 1]}" stroke="${M.line2}" stroke-width="2"/>`;
    body += `<rect x="-5" y="-1.5" width="10" height="3" fill="${M.hi}" filter="url(#glow)" class="packet" style="offset-path: path('M${xs[0]} ${ty}H${xs[n - 1]}'); animation-duration:${r1(2.2 + li * 0.3)}s"/>`;
    line.steps.forEach((s, i) => {
      const x = xs[i];
      const last = i === n - 1;
      body += last
        ? `<rect x="${x - 7}" y="${ty - 7}" width="14" height="14" fill="${M.g}" filter="url(#glow-strong)" class="pulse"/>`
        : `<rect x="${x - 5.5}" y="${ty - 5.5}" width="11" height="11" fill="${M.bg}" stroke="${M.g}" stroke-width="1.4"/>`;
      body += type.run(s.p, { x: x - 7, y: ty - 20, size: 13, face: "term", tracking: 0.1, fill: last ? M.g : M.text3 });
      body += type.run(s.title, { x: x - 7, y: ty + 36, size: 15, face: "strong", fill: last ? M.hi : M.text });
      body += type.run(s.line, { x: x - 7, y: ty + 58, size: 12.5, face: "body", fill: M.text2 });
    });
    y0 += rowH;
  });
  const H = y0 + 28;
  const term = terminal(type, W, H, { title: "~/uoc/team-product-lines — git log --graph", status: `${LINES.length} LINES · ${releases} ITERATIONS` });
  const fx = crt(W, H);
  const bg = rain(type, { y: term.top, w: W, h: H - term.top, seed: 70, density: 0.45, opacity: 0.13, id: "bg" });
  const style = `${bg.style}${fx.style}${DECODE_STYLE} .glowtxt { filter: url(#glow-soft); } .packet { animation: travel linear infinite; }`;
  return svgDocument({
    width: W, height: H, type, style, defs: term.defs + fx.defs,
    title: "Team product lines at UOC, built in iterations",
    desc: LINES.map((l) => `${l.name} (${l.context.toLowerCase()}): ${l.steps.map((s) => `${s.p} ${s.title}, ${s.line}`).join(" → ")}.`).join(" "),
    body: `${term.back}<g clip-path="url(#crt-clip)">${bg.svg}</g>${body}${fx.body}${term.front}`,
  });
}

// ---------------------------------------------------------------------------------------------
// Stack: loaded modules

function stackPanel() {
  const type = new Type();
  let body = "";
  body += prompt(type, { x: PAD, y: 98, label: "LOADED MODULES", w: W - PAD * 2 });
  body += decode(type, "STACK", { x: PAD - 2, y: 158, size: 40, start: 0.3, seed: 81, filter: "glow-strong" });
  const legend = `<circle cx="${W - PAD - 360}" cy="150" r="3.5" fill="${M.g}" filter="url(#glow-soft)"/>
    ${type.run("RUNNING IN PRODUCTION", { x: W - PAD - 348, y: 155, size: 12, face: "term", tracking: 0.14, fill: M.text2 })}
    <path d="M${W - PAD - 132} 150H${W - PAD - 116}" stroke="${M.text3}" stroke-dasharray="2 3"/>
    ${type.run("LEARNING", { x: W - PAD, y: 155, size: 12, face: "term", tracking: 0.14, fill: M.text3, anchor: "end" })}`;
  body += legend;
  let y = 186;
  const itemsX = 330;
  STACK.forEach((group, gi) => {
    body += `<path d="M${PAD} ${y + 0.5}H${W - PAD}" stroke="${M.line}"/>`;
    const row = techRow(type, group.items, itemsX, y + 42, W - PAD - itemsX, { cols: 4, rowH: 42 });
    body += type.run(`0${gi + 1}`, { x: PAD, y: y + 42, size: 13, face: "term", fill: M.g });
    body += type.run(group.layer.toUpperCase(), { x: PAD + 34, y: y + 42, size: 15, face: "display", fill: M.hi });
    body += type.run(`${group.items.length} modules loaded`, { x: PAD + 34, y: y + 64, size: 12.5, face: "term", fill: M.text3 });
    body += row.svg;
    y += Math.max(row.height, 54) + 22;
  });
  const H = y + 10;
  const term = terminal(type, W, H, { title: "~/system — lsmod | sort", status: `${STACK.reduce((a, g) => a + g.items.length, 0)} MODULES` });
  const fx = crt(W, H);
  const bg = rain(type, { y: term.top, w: W, h: H - term.top, seed: 90, density: 0.4, opacity: 0.12, id: "bg" });
  return svgDocument({
    width: W, height: H, type, style: `${bg.style}${fx.style}${DECODE_STYLE}`, defs: term.defs + fx.defs,
    title: "Technology stack",
    desc: STACK.map((g) => `${g.layer}: ${g.items.map(([l, , tier]) => (tier === "live" ? `${l} (in production)` : tier === "learn" ? `${l} (learning)` : l)).join(", ")}.`).join(" "),
    body: `${term.back}<g clip-path="url(#crt-clip)">${bg.svg}</g>${body}${fx.body}${term.front}`,
  });
}

// ---------------------------------------------------------------------------------------------
// Trajectory: a traceroute

function pathPanel() {
  const type = new Type();
  const H = 330;
  let body = "";
  body += prompt(type, { x: PAD, y: 98, label: "TRACEROUTE · OPERATIONS → INTERNSHIP", w: W - PAD * 2 });
  const ty = 168;
  const cell = (W - PAD * 2) / PATH.length;
  const xs = PATH.map((_, i) => PAD + 8 + i * cell);
  const lastDone = PATH.findLastIndex((p) => p.state === "done");
  body += `<path d="M${xs[0]} ${ty}H${xs[lastDone]}" stroke="${M.g}" stroke-width="2" filter="url(#glow)"/>`;
  body += `<path d="M${xs[lastDone]} ${ty}H${W - PAD}" stroke="${M.line2}" stroke-width="2" stroke-dasharray="4 6" class="march"/>`;
  body += `<rect x="-6" y="-2" width="12" height="4" fill="${M.hi}" filter="url(#glow)" class="packet" style="offset-path: path('M${xs[0]} ${ty}H${xs[PATH.length - 1]}')"/>`;
  PATH.forEach((p, i) => {
    const x = xs[i];
    const next = p.state === "next";
    body += next
      ? `<rect x="${x - 8}" y="${ty - 8}" width="16" height="16" fill="${M.bg}" stroke="${M.g}" stroke-width="1.6" class="blink"/><rect x="${x - 3}" y="${ty - 3}" width="6" height="6" fill="${M.g}"/>`
      : `<rect x="${x - 6}" y="${ty - 6}" width="12" height="12" fill="${M.g}" filter="url(#glow)"/>`;
    body += type.run(`HOP ${p.index}`, { x: x - 8, y: ty - 26, size: 12.5, face: "term", tracking: 0.14, fill: next ? M.g : M.text3 });
    body += type.run(p.title.toUpperCase(), { x: x - 8, y: ty + 50, size: 21, face: "display", fill: M.hi, cls: "glowtxt" });
    p.lines.forEach((l, j) => (body += type.run(l, { x: x - 8, y: ty + 80 + j * 24, size: 14.5, face: "body", fill: j ? M.text2 : M.text })));
  });
  const term = terminal(type, W, H, { title: "~/path — traceroute erick-coll", status: "4 HOPS" });
  const fx = crt(W, H);
  const bg = rain(type, { y: term.top, w: W, h: H - term.top, seed: 100, density: 0.4, opacity: 0.12, id: "bg" });
  const style = `${bg.style}${fx.style} .glowtxt { filter: url(#glow-soft); }
    .packet { animation: travel 5s cubic-bezier(.45,0,.55,1) infinite; }
    .march { animation: dash 12s linear infinite; }`;
  return svgDocument({
    width: W, height: H, type, style, defs: term.defs + fx.defs,
    title: "Trajectory",
    desc: PATH.map((p) => `${p.index} ${p.title}: ${p.lines.join(", ")}`).join(" → "),
    body: `${term.back}<g clip-path="url(#crt-clip)">${bg.svg}</g>${body}${fx.body}${term.front}`,
  });
}

// ---------------------------------------------------------------------------------------------
// Closing transmission

function signature() {
  const type = new Type();
  const H = 340;
  const cx = W / 2;
  const term = terminal(type, W, H, { title: "~/ — logout", status: "END OF TRANSMISSION", statusColor: M.text3 });
  const fx = crt(W, H);
  const bg = rain(type, { y: term.top, w: W, h: H - term.top, seed: 120, density: 0.95, opacity: 0.55, id: "bg" });
  const words = PROFILE.philosophy;
  const segs = words.flatMap((w, i) => [{ t: w, fill: i === words.length - 1 ? M.hi : M.g }, ...(i < words.length - 1 ? [{ t: "  →  ", fill: M.text3 }] : [])]);
  const body = `
<radialGradient id="sig-plate" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="#000" stop-opacity=".95"/><stop offset=".7" stop-color="#000" stop-opacity=".8"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
${term.back}
<g clip-path="url(#crt-clip)">${bg.svg}<rect y="${term.top}" width="${W}" height="${H - term.top}" fill="url(#sig-plate)"/></g>
${type.run(segs, { x: cx, y: 140, size: 24, face: "display", tracking: 0.06, anchor: "middle", cls: "glowtxt" })}
${type.run("Discipline builds consistency. Consistency builds skill. Skill builds value.", { x: cx, y: 188, size: 17, face: "body", fill: M.text2, anchor: "middle" })}
${type.run("Building my path through discipline, technology and continuous growth.", { x: cx, y: 218, size: 18, face: "medium", fill: M.hi, anchor: "middle" })}
${typed(type, [{ t: "> follow the white rabbit", fill: M.g }], { x: cx - textWidth("> follow the white rabbit", "term", 16) / 2, y: 274, size: 16, id: "rabbit", begin: 0.6, perChar: 0.07 })}
${fx.body}
${term.front}`;
  return svgDocument({
    width: W, height: H, type, defs: term.defs + fx.defs,
    style: `${bg.style}${fx.style} .glowtxt { filter: url(#glow-strong); }`,
    title: "Discipline builds consistency. Consistency builds skill. Skill builds value.",
    desc: "Building my path through discipline, technology and continuous growth. End of transmission.",
    body,
  });
}

// ---------------------------------------------------------------------------------------------
// Shared panel shell: terminal frame, faint rain, CRT finish.

function shell(type, H, { title, status, statusColor, seed, body, style = "", defs = "", desc, name }) {
  const term = terminal(type, W, H, { title, status, statusColor });
  const fx = crt(W, H);
  const bg = rain(type, { y: term.top, w: W, h: H - term.top, seed, density: 0.4, opacity: 0.12, id: "bg" });
  return svgDocument({
    width: W, height: H, type, defs: term.defs + fx.defs + defs, desc, title: name,
    style: `${bg.style}${fx.style}${DECODE_STYLE} .glowtxt { filter: url(#glow-soft); }${style}`,
    body: `${term.back}<g clip-path="url(#crt-clip)">${bg.svg}</g>${body}${fx.body}${term.front}`,
  });
}

// Justified paragraph in the reading face: every line but the last fills the column exactly.
function paragraph(type, text, x, y, width, { size = 16, lh = 26, fill = M.text2, face = "body", justify = true } = {}) {
  let out = "";
  const lines = wrap(text, face, size, width);
  const space = textWidth(" ", face, size);
  lines.forEach((l, i) => {
    const ly = y + i * lh;
    const words = l.split(" ");
    const used = words.reduce((a, w) => a + textWidth(w, face, size), 0);
    const gap = words.length > 1 ? (width - used) / (words.length - 1) : 0;
    if (!justify || i === lines.length - 1 || words.length < 2 || gap > space * 3.8) {
      out += type.run(l, { x, y: ly, size, face, fill });
      return;
    }
    let wx = x;
    for (const w of words) {
      out += type.run(w, { x: wx, y: ly, size, face, fill });
      wx += textWidth(w, face, size) + gap;
    }
  });
  return { svg: out, bottom: y + (lines.length - 1) * lh };
}

// Block meter: n cells, `lit` of them bright.
function meter(x, y, lit, cells = 20, { w = 7, gap = 2, h = 11 } = {}) {
  let out = "";
  for (let k = 0; k < cells; k++) {
    const on = k < lit;
    out += `<rect x="${r1(x + k * (w + gap))}" y="${r1(y - h)}" width="${w}" height="${h}" fill="${on ? M.g : M.dim}"${on ? "" : ' fill-opacity=".55"'}/>`;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// About

function aboutPanel() {
  const type = new Type();
  let body = "";
  body += prompt(type, { x: PAD, y: 98, label: "PROFILE", w: W - PAD * 2 });
  body += decode(type, "ABOUT", { x: PAD - 2, y: 158, size: 40, start: 0.3, seed: 151, filter: "glow-strong" });
  const colW = 590;
  const p1 = paragraph(type, ABOUT.intro, PAD, 206, colW, { fill: M.text, size: 16.5 });
  body += p1.svg;
  const p2 = paragraph(type, ABOUT.training, PAD, p1.bottom + 38, colW, { fill: M.text, size: 16.5 });
  body += p2.svg;

  // Key facts: a column of cards spanning exactly the height of the two paragraphs.
  const fx0 = 710;
  const fw = W - PAD - fx0;
  const factsTop = 206 - 16;
  const factsH = 58;
  const factsGap = Math.max(12, (p2.bottom + 6 - factsTop - ABOUT.facts.length * factsH) / (ABOUT.facts.length - 1));
  ABOUT.facts.forEach(([k, v], i) => {
    const y = r1(factsTop + i * (factsH + factsGap));
    body += box(fx0, y, fw, 58, { fill: M.bg, opacity: 0.8 });
    body += type.run(k, { x: fx0 + 18, y: y + 23, size: 11.5, face: "term", tracking: 0.16, fill: M.text3 });
    body += type.run(v, { x: fx0 + 18, y: y + 45, size: 16, face: "strong", fill: M.hi });
  });
  let y = Math.max(p2.bottom + 6, factsTop + ABOUT.facts.length * (factsH + factsGap) - factsGap) + 56;

  // Experience.
  body += prompt(type, { x: PAD, y, label: "TRANSFERABLE EXPERIENCE · 7+ YEARS", w: W - PAD * 2 });
  y += 40;
  const maxYears = Math.max(...ABOUT.experience.map((e) => e[2]));
  ABOUT.experience.forEach(([company, focus, years], i) => {
    const ry = y + i * 40;
    body += type.run(`0${i + 1}`, { x: PAD, y: ry, size: 13, face: "term", fill: M.g });
    body += type.run(company, { x: PAD + 36, y: ry, size: 16, face: "strong", fill: M.hi });
    body += type.run(focus, { x: 420, y: ry, size: 15, face: "body", fill: M.text });
    body += meter(760, ry, Math.round((years / maxYears) * 30), 30, { w: 7, gap: 2 });
    body += type.run(`${years} ${years === 1 ? "yr" : "yrs"}`, { x: W - PAD, y: ry, size: 15, face: "term", fill: M.g, anchor: "end" });
    body += `<path d="M${PAD} ${ry + 15.5}H${W - PAD}" stroke="${M.line}" stroke-dasharray="2 4"/>`;
  });
  y += ABOUT.experience.length * 40 + 30;

  // Principles: a 3 × 2 grid of equal tags.
  body += prompt(type, { x: PAD, y, label: "OPERATING PRINCIPLES", w: W - PAD * 2 });
  y += 24;
  const pc = 3;
  const pg = 14;
  const pw = (W - PAD * 2 - pg * (pc - 1)) / pc;
  ABOUT.principles.forEach((pr, i) => {
    const px = PAD + (i % pc) * (pw + pg);
    const py = y + Math.floor(i / pc) * 50;
    body += `<rect x="${r1(px) + 0.5}" y="${py + 0.5}" width="${r1(pw) - 1}" height="37" fill="${M.g}" fill-opacity=".06" stroke="${M.line2}"/>`;
    body += type.run([{ t: "+ ", fill: M.g, face: "term" }, { t: pr, fill: M.text, face: "medium" }], { x: px + pw / 2, y: py + 24, size: 14.5, anchor: "middle" });
  });
  const H = y + Math.ceil(ABOUT.principles.length / pc) * 50 - 13 + 44;
  return shell(type, H, {
    title: "~/erick — cat about.txt", status: "PROFILE LOADED", seed: 160, body, name: "About",
    desc: `${ABOUT.intro} ${ABOUT.training} ${ABOUT.facts.map(([k, v]) => `${k.toLowerCase()}: ${v}`).join("; ")}. Experience: ${ABOUT.experience.map(([c, f, y]) => `${c}, ${f}, ${y} years`).join("; ")}. Operating principles: ${ABOUT.principles.join(", ")}.`,
  });
}

// ---------------------------------------------------------------------------------------------
// Now and roadmap

function nowPanel() {
  const type = new Type();
  let body = "";
  body += prompt(type, { x: PAD, y: 98, label: "CURRENT STATUS", w: W - PAD * 2 });
  body += decode(type, "NOW", { x: PAD - 2, y: 158, size: 40, start: 0.3, seed: 171, filter: "glow-strong" });
  const cw = (W - PAD * 2 - 20) / 2;
  NOW.status.forEach(([k, line, state], i) => {
    const x = PAD + i * (cw + 20);
    const y = 192;
    body += box(x, y, cw, 96, { fill: M.bg, opacity: 0.82 });
    body += type.run(k, { x: x + 24, y: y + 36, size: 13, face: "term", tracking: 0.2, fill: M.g });
    body += type.run(line, { x: x + 24, y: y + 68, size: 16, face: "body", fill: M.text });
    body += statusTag(type, { x: x + cw - 24, y: y + 36, label: state, anchor: "end", size: 12 });
  });
  let y = 344;
  body += prompt(type, { x: PAD, y, label: "ROADMAP · TODO", w: W - PAD * 2 });
  y += 42;
  NOW.roadmap.forEach((item, i) => {
    body += type.run([{ t: "[ ] ", fill: M.g, face: "term" }, { t: item, fill: M.text, face: "body" }], { x: PAD, y: y + i * 34, size: 16 });
    body += type.run(`#${String(i + 1).padStart(2, "0")}`, { x: W - PAD, y: y + i * 34, size: 13, face: "term", fill: M.text3, anchor: "end" });
  });
  const H = y + (NOW.roadmap.length - 1) * 34 + 44;
  return shell(type, H, {
    title: "~/now — systemctl status erick", status: "ACTIVE", seed: 180, body, name: "Now",
    desc: `${NOW.status.map(([k, l, s]) => `${k}: ${l} (${s})`).join(". ")}. Roadmap: ${NOW.roadmap.join("; ")}.`,
  });
}

// ---------------------------------------------------------------------------------------------
// Transcript

function transcriptPanel() {
  const type = new Type();
  let body = "";
  body += prompt(type, { x: PAD, y: 98, label: "DAW · UOC · MODULES AND GRADES", w: W - PAD * 2 });
  body += decode(type, "TRANSCRIPT", { x: PAD - 2, y: 158, size: 40, start: 0.3, seed: 191, filter: "glow-strong" });
  body += `<g filter="url(#glow)">${type.run("9.29", { x: W - PAD - 42, y: 158, size: 40, face: "display", fill: M.g, anchor: "end" })}</g>`;
  body += type.run("/10", { x: W - PAD, y: 158, size: 18, face: "term", fill: M.text3, anchor: "end" });
  body += type.run("GRADE AVERAGE · 18 MODULES PASSED", { x: W - PAD, y: 182, size: 11.5, face: "term", tracking: 0.14, fill: M.text2, anchor: "end" });
  let y = 228;
  GRADES.forEach(([code, name, grade], i) => {
    const ry = y + i * 32;
    if (i % 2 === 0) body += `<rect x="${PAD - 10}" y="${ry - 21}" width="${W - PAD * 2 + 20}" height="32" fill="${M.g}" fill-opacity=".035"/>`;
    body += type.run(code, { x: PAD, y: ry, size: 14, face: "term", fill: M.g });
    body += type.run(name, { x: PAD + 80, y: ry, size: 15, face: "body", fill: typeof grade === "number" ? M.text : M.text2 });
    if (typeof grade === "number") {
      body += meter(820, ry, Math.round(grade * 2), 20, { w: 8, gap: 3, h: 11 });
      body += `<g${grade >= 9.5 ? ' filter="url(#glow-soft)"' : ""}>${type.run(grade.toFixed(1), { x: W - PAD, y: ry, size: 16, face: "display", fill: grade >= 9.5 ? M.hi : M.g, anchor: "end" })}</g>`;
    } else {
      const label = grade === "REC" ? "RECOGNISED" : "IN PROGRESS";
      body += grade === "RUN"
        ? statusTag(type, { x: W - PAD, y: ry, label, anchor: "end", size: 12.5 })
        : type.run(label, { x: W - PAD, y: ry, size: 12.5, face: "term", tracking: 0.16, fill: M.text3, anchor: "end" });
    }
  });
  const H = y + (GRADES.length - 1) * 32 + 44;
  return shell(type, H, {
    title: "~/uoc/daw — cat transcript.csv", status: "AVG 9.29 / 10", seed: 200, body, name: "DAW modules and grades",
    desc: `Grade average 9.29 out of 10, 18 modules passed. ${GRADES.map(([c, n, g]) => `${c} ${n}: ${g === "REC" ? "recognised" : g === "RUN" ? "in progress" : g}`).join("; ")}.`,
  });
}

// ---------------------------------------------------------------------------------------------
// Applied AI

function aiPanel() {
  const type = new Type();
  let body = "";
  body += prompt(type, { x: PAD, y: 98, label: "AI IN THE WORKFLOW · HUMAN IN THE LOOP", w: W - PAD * 2 });
  body += decode(type, "APPLIED AI", { x: PAD - 2, y: 158, size: 40, start: 0.3, seed: 211, filter: "glow-strong" });
  const p1 = paragraph(type, AI.intro, PAD, 206, W - PAD * 2, { fill: M.text, size: 16.5 });
  body += p1.svg;
  const p2 = paragraph(type, "Day to day I use Claude, ChatGPT, Codex, DeepSeek, Gemini and Copilot for coding support, research, prompt design and automation, and Suno AI and other media tools for creative work.", PAD, p1.bottom + 36, W - PAD * 2, { size: 16.5, lh: 26, fill: M.text });
  body += p2.svg;
  let y = p2.bottom + 40;
  const cols = 3;
  const gap = 16;
  const cw = (W - PAD * 2 - gap * (cols - 1)) / cols;
  const ch = 118;
  AI.areas.forEach(([k, v], i) => {
    const x = PAD + (i % cols) * (cw + gap);
    const by = y + Math.floor(i / cols) * (ch + gap);
    body += box(x, by, cw, ch, { fill: M.bg, opacity: 0.82 });
    body += type.run(`[${k}]`, { x: x + 20, y: by + 30, size: 13, face: "term", tracking: 0.14, fill: M.g });
    body += paragraph(type, v, x + 20, by + 60, cw - 40, { size: 15, lh: 23, fill: M.text, justify: false }).svg;
  });
  y += 2 * ch + gap + 46;
  body += prompt(type, { x: PAD, y, label: "TOOLS", w: W - PAD * 2 });
  const row = techRow(type, AI.tools, PAD, y + 46, W - PAD * 2, { cols: 7 });
  body += row.svg;
  const H = y + 44 + row.height;
  return shell(type, H, {
    title: "~/ai — cat policy.md", status: "HUMAN IN THE LOOP", seed: 220, body, name: "Applied AI",
    desc: `${AI.intro} Areas: ${AI.areas.map(([k, v]) => `${k.toLowerCase()}: ${v}`).join("; ")}.`,
  });
}

// ---------------------------------------------------------------------------------------------
// Link chips: small terminal buttons, all rendered at the same height in the README.

// Link buttons. In the README each row of buttons is sized in percent of the page width and
// fills it exactly, so every button is drawn on a viewBox of `pct × UNIT` and carries its own
// transparent gutter; all of them share one height, so rows line up with the panels above.
const UNIT = 12;
const CHIP_H = 56;

function chipPercents(n, { head = false } = {}) {
  // Slightly under 100 % in total, so rounding never wraps the last button.
  return head ? { head: 20, item: Math.floor((79.8 / n) * 100) / 100 } : { item: Math.floor((99.8 / n) * 100) / 100 };
}

function chip(label, { head = false, sub, pct }) {
  const type = new Type();
  const w = Math.round(pct * UNIT);
  const g = 5;
  const top = 6;
  const iw = w - g * 2;
  const ih = CHIP_H - top * 2;
  const by = top + 28;
  const size = 15;
  const text = label.toUpperCase();
  const tw = textWidth(text, head ? "display" : "term", size, head ? 0.06 : 0.1);
  const sw = sub ? textWidth(sub, "medium", 13.5) + 12 : 0;
  if (!head && 30 + tw + sw + 30 > iw) throw new Error(`"${label} ${sub ?? ""}" does not fit its button`);
  const body = head
    ? `<rect x="${g + 0.5}" y="${top + 0.5}" width="${iw - 1}" height="${ih - 1}" fill="${M.panel2}" stroke="${M.g}"/>
<rect x="${g + 0.5}" y="${top + 0.5}" width="${iw - 1}" height="${ih - 1}" fill="${M.g}" fill-opacity=".16"/>
${type.run(text, { x: w / 2, y: by, size, face: "display", tracking: 0.06, fill: M.hi, anchor: "middle" })}`
    : `<rect x="${g + 0.5}" y="${top + 0.5}" width="${iw - 1}" height="${ih - 1}" fill="${M.panel}" stroke="${M.line2}"/>
<path d="M${g} ${top + 8}V${top}H${g + 8}M${w - g - 8} ${CHIP_H - top}H${w - g}V${CHIP_H - top - 8}" stroke="${M.g}" stroke-width="1.6"/>
${type.run(">", { x: g + 14, y: by, size, face: "term", fill: M.g })}
${type.run(text, { x: g + 30, y: by, size, face: "term", tracking: 0.1, fill: M.hi })}
${sub ? type.run(sub, { x: g + 30 + tw + 12, y: by, size: 13.5, face: "medium", fill: M.text2 }) : ""}
${type.run("↗", { x: w - g - 14, y: by, size, face: "term", fill: M.g, anchor: "end" })}`;
  return svgDocument({ width: w, height: CHIP_H, type, body, title: label, desc: sub ? `${label} — ${sub}` : label });
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function chips() {
  const out = {};
  for (const [product, links] of Object.entries(PRODUCT_LINKS)) {
    const { item } = chipPercents(links.length);
    for (const [label] of links) out[`links/${product}-${slug(label)}`] = () => chip(label, { pct: item });
  }
  for (const line of LINES) {
    const { head, item } = chipPercents(line.steps.length, { head: true });
    out[`links/${line.slug}`] = () => chip(line.name, { head: true, pct: head });
    for (const s of line.steps) out[`links/${line.slug}-${s.p.toLowerCase()}`] = () => chip(s.p, { sub: s.title, pct: item });
  }
  for (const p of OTHER_PROJECTS) {
    const { head, item } = chipPercents(p.links.length, { head: true });
    out[`links/${slug(p.name)}`] = () => chip(p.name, { head: true, pct: head });
    for (const [label] of p.links) out[`links/${slug(p.name)}-${slug(label)}`] = () => chip(label, { pct: item });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------

const ASSETS = {
  hero,
  "project-hotelscout": () => featured(FEATURED[0], 0),
  "project-forja": () => featured(FEATURED[1], 1),
  "product-lines": productLines,
  stack: stackPanel,
  trajectory: pathPanel,
  signature,
  about: aboutPanel,
  now: nowPanel,
  transcript: transcriptPanel,
  "applied-ai": aiPanel,
  ...Object.fromEntries(CTAS.map((c, i) => [c.file, () => cta(c, i)])),
  ...chips(),
};

for (const dir of ["dark", "light", "hero", "modules", "panels", "ui", "matrix", "neo"]) await rm(new URL(`assets/${dir}`, ROOT), { recursive: true, force: true });
for (const [name, build] of Object.entries(ASSETS)) {
  markId = 0;
  await write(`assets/neo/${name}.svg`, build());
}
