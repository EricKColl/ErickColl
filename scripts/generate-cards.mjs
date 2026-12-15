// Generates the live telemetry panel (assets/telemetry/telemetry-{dark,light}.svg) from the GitHub API,
// in the same design system as the static assets, so the README depends on no third-party stats service.
// Usage:  GITHUB_TOKEN=... node scripts/generate-cards.mjs
//         node scripts/generate-cards.mjs --preview   (synthetic data → .preview/, no network)

import { mkdir, writeFile } from "node:fs/promises";
import { THEMES, Type, textWidth, svgDocument, panel, eyebrow, hairline, vline, r1 } from "./lib/design.mjs";

const USERNAME = "EricKColl";
const LANGS_COUNT = 6;
const RECENT_COUNT = 4;
const PREVIEW = process.argv.includes("--preview");
const OUT_DIR = new URL(PREVIEW ? "../.preview/telemetry/" : "../assets/telemetry/", import.meta.url);

const LANGUAGE_COLORS = {
  Blade: "#f7523f", C: "#555555", "C#": "#178600", "C++": "#f34b7d", CSS: "#663399", Dart: "#00B4AB",
  Dockerfile: "#384d54", Go: "#00ADD8", Hack: "#878787", HTML: "#e34c26", Java: "#b07219", JavaScript: "#f1e05a",
  "Jupyter Notebook": "#DA5B0B", Kotlin: "#A97BFF", PHP: "#4F5D95", PowerShell: "#012456", Python: "#3572A5",
  Ruby: "#701516", Rust: "#dea584", SCSS: "#c6538c", Shell: "#89e051", Swift: "#F05138", TSQL: "#e38c00",
  TypeScript: "#3178c6", Vue: "#41b883",
};

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const fmt = new Intl.NumberFormat("en-US");

// Linguist colours are tuned for white backgrounds; lift the darkest ones on the dark theme.
function visible(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
  if (t.name === "light" || lum >= 0.3) return hex;
  const mix = rgb.map((c) => Math.round(c + (255 - c) * 0.4));
  return `#${mix.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

const shortDate = (iso) => {
  const d = new Date(iso);
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]}`;
};

// ---------------------------------------------------------------------------------------------
// Data

function headers() {
  const result = {
    Accept: "application/vnd.github+json",
    "User-Agent": `${USERNAME}-profile-telemetry`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) result.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return result;
}

async function api(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers: headers() });
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status} ${await res.text()}`);
  return res.json();
}

async function graphql(query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.errors) throw new Error(`GraphQL -> ${res.status} ${JSON.stringify(body.errors || body)}`);
  return body.data;
}

// Public, non-fork repositories owned by the user.
async function listOwnRepos() {
  const repos = [];
  for (let page = 1; ; page++) {
    const batch = await api(`/users/${USERNAME}/repos?type=owner&per_page=100&page=${page}`);
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos.filter((repo) => !repo.fork && !repo.private);
}

async function fetchUser() {
  const { user } = await graphql(
    `query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          totalCommitContributions
          contributionCalendar { totalContributions }
        }
        pullRequests { totalCount }
      }
    }`,
    { login: USERNAME },
  );
  return user;
}

async function fetchLanguages(repos) {
  const totals = new Map();
  for (const repo of repos) {
    const langs = await api(`/repos/${repo.full_name}/languages`);
    for (const [name, size] of Object.entries(langs)) totals.set(name, (totals.get(name) || 0) + size);
  }
  return totals;
}

function buildModel({ user, repos, languages, now }) {
  const total = [...languages.values()].reduce((a, b) => a + b, 0) || 1;
  const owner = USERNAME.toLowerCase();
  return {
    synced: now.toISOString().slice(0, 10),
    contributions: user.contributionsCollection.contributionCalendar.totalContributions,
    commits: user.contributionsCollection.totalCommitContributions,
    prs: user.pullRequests.totalCount,
    publicRepos: repos.length,
    languages: [...languages]
      .sort((a, b) => b[1] - a[1])
      .slice(0, LANGS_COUNT)
      .map(([name, size]) => ({ name, pct: (size / total) * 100, color: LANGUAGE_COLORS[name] || "#8b9bb4" })),
    // The profile repository itself is excluded: the bot commits to it every day.
    recent: repos
      .filter((repo) => repo.name.toLowerCase() !== owner)
      .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
      .slice(0, RECENT_COUNT)
      .map((repo) => ({ name: repo.name, language: repo.language, pushed: repo.pushed_at })),
  };
}

// Synthetic data for --preview, so the design can be iterated on without a token.
function previewModel() {
  const user = {
    contributionsCollection: { totalCommitContributions: 300, contributionCalendar: { totalContributions: 450 } },
    pullRequests: { totalCount: 100 },
  };
  const languages = new Map([["HTML", 38], ["PHP", 14], ["TypeScript", 14], ["JavaScript", 13], ["Blade", 11], ["CSS", 9]]);
  const now = new Date();
  const repos = ["sample-repo-one", "sample-repository-with-a-long-name", "sample-repo-three", "sample-repo-four"].map((name, i) => ({
    name, language: ["TypeScript", "Java", "PHP", "JavaScript"][i], pushed_at: new Date(now - i * 3 * 864e5).toISOString(), stargazers_count: 0,
  }));
  return buildModel({ user, repos, languages, now });
}

// ---------------------------------------------------------------------------------------------
// Rendering

const syncLabel = (model) => (PREVIEW ? "PREVIEW · SYNTHETIC DATA" : `SYNCED ${model.synced} · GITHUB API`);

function fit(text, face, size, maxW) {
  if (textWidth(text, face, size) <= maxW) return text;
  let s = text;
  while (s.length > 1 && textWidth(`${s}…`, face, size) > maxW) s = s.slice(0, -1);
  return `${s}…`;
}

export function renderTelemetry(model, t) {
  const W = 1200;
  const PAD = 64;
  const H = 440;
  const type = new Type();
  const frame = panel(t, W, H, { aura: [0.12, 0], auraSize: 0.35 });
  let body = "";
  body += eyebrow(type, t, { x: PAD, y: 78, label: "DEVELOPMENT TELEMETRY" });
  body += type.run(syncLabel(model), { x: W - PAD, y: 78, size: 10.5, face: "mono", tracking: 0.18, fill: t.text3, anchor: "end" });
  const top = 116;
  body += hairline(t, PAD, top, W - PAD);

  // Four figures, two by two.
  const figures = [
    [model.contributions, "CONTRIBUTIONS", "last 12 months"],
    [model.commits, "COMMITS", "last 12 months"],
    [model.prs, "PULL REQUESTS", "all time"],
    [model.publicRepos, "PUBLIC REPOSITORIES", "owned · no forks"],
  ];
  const fx = PAD;
  const fw = 190;
  figures.forEach(([value, label, sub], i) => {
    const x = fx + (i % 2) * (fw + 20);
    const y = top + 44 + Math.floor(i / 2) * 130;
    body += type.run(label, { x, y, size: 10, face: "mono", tracking: 0.18, fill: t.text3 });
    body += type.run(fmt.format(value), { x: x - 2, y: y + 52, size: 44, face: "display", gradient: [t.a1, t.a2] });
    body += type.run(sub, { x, y: y + 78, size: 12.5, fill: t.text3 });
  });
  body += `<path d="M${fx} ${top + 152}H${fx + fw * 2 + 20}" stroke="${t.line}" stroke-dasharray="2 4"/>`;

  // Language spectrum.
  const lx = 520;
  const lw = 300;
  body += vline(t, lx - 36, top + 28, H - 40);
  body += type.run("LANGUAGES · PUBLIC REPOSITORIES", { x: lx, y: top + 44, size: 10, face: "mono", tracking: 0.18, fill: t.text3 });
  const totalPct = model.languages.reduce((s, l) => s + l.pct, 0) || 1;
  let offset = 0;
  let spectrum = "";
  for (const lang of model.languages) {
    const w = (lang.pct / totalPct) * lw;
    spectrum += `<rect x="${r1(lx + offset)}" y="${top + 62}" width="${r1(Math.max(w - 2, 1))}" height="8" fill="${visible(lang.color, t)}"/>`;
    offset += w;
  }
  body += `<g clip-path="url(#spectrum)">${spectrum}</g>`;
  const max = Math.max(...model.languages.map((l) => l.pct), 1);
  model.languages.forEach((lang, i) => {
    const y = top + 106 + i * 30;
    const c = visible(lang.color, t);
    body += `<circle cx="${lx + 4}" cy="${y - 4.5}" r="4" fill="${c}"/>`;
    body += type.run(lang.name, { x: lx + 18, y, size: 13.5, face: "medium", fill: t.text });
    body += `<rect x="${lx + 136}" y="${y - 7}" width="110" height="4" rx="2" fill="${t.line}"/>`;
    body += `<rect x="${lx + 136}" y="${y - 7}" width="${r1(Math.max((lang.pct / max) * 110, 3))}" height="4" rx="2" fill="${c}" class="grow"/>`;
    body += type.run(`${lang.pct.toFixed(1)}%`, { x: lx + lw, y, size: 12, face: "mono", fill: t.text2, anchor: "end" });
  });
  body += type.run("by code volume · includes coursework", { x: lx, y: H - 44, size: 11.5, fill: t.text3 });

  // Latest pushes.
  const ox = 880;
  const ow = W - PAD - ox;
  body += vline(t, ox - 36, top + 28, H - 40);
  body += type.run("LATEST PUSHES", { x: ox, y: top + 44, size: 10, face: "mono", tracking: 0.18, fill: t.text3 });
  model.recent.forEach((repo, i) => {
    const y = top + 82 + i * 58;
    body += type.run(fit(repo.name, "strong", 14.5, ow), { x: ox, y, size: 14.5, face: "strong", fill: t.text });
    const date = shortDate(repo.pushed);
    body += type.run(date, { x: ox, y: y + 21, size: 10.5, face: "mono", tracking: 0.12, fill: t.text3 });
    if (repo.language) {
      const dx = ox + textWidth(date, "mono", 10.5, 0.12) + 16;
      body += `<circle cx="${r1(dx)}" cy="${y + 17}" r="3.5" fill="${visible(LANGUAGE_COLORS[repo.language] || "#8b9bb4", t)}"/>`;
      body += type.run(repo.language, { x: dx + 10, y: y + 21, size: 12, fill: t.text2 });
    }
  });

  return svgDocument({
    width: W,
    height: H,
    type,
    title: "Development telemetry",
    desc: `${figures.map(([value, label, sub]) => `${label.toLowerCase()} (${sub}): ${value}`).join("; ")}. Languages across all public repositories, including coursework: ${model.languages.map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(", ")}. Latest pushes: ${model.recent.map((r) => `${r.name} (${r.pushed.slice(0, 10)})`).join(", ")}. ${syncLabel(model)}.`,
    defs: `${frame.defs}<clipPath id="spectrum"><rect x="${lx}" y="${top + 62}" width="${lw}" height="8" rx="4"/></clipPath>`,
    style: `.grow { transform-box: fill-box; transform-origin: left; animation: grow 1.4s cubic-bezier(.2,.7,.2,1) .3s both; }
      @keyframes grow { from { transform: scaleX(0); } }`,
    body: frame.body + body,
  });
}

// ---------------------------------------------------------------------------------------------

// The panels are written only when every request succeeded, so a failed run keeps the previous
// panels instead of publishing an error image.
async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const writeAll = async (model) => {
    for (const t of Object.values(THEMES)) {
      const file = `telemetry-${t.name}.svg`;
      await writeFile(new URL(file, OUT_DIR), renderTelemetry(model, t));
      console.log(`wrote ${PREVIEW ? ".preview" : "assets"}/telemetry/${file}`);
    }
  };

  if (PREVIEW) {
    await writeAll(previewModel());
    return;
  }

  try {
    const [user, repos] = await Promise.all([fetchUser(), listOwnRepos()]);
    const languages = await fetchLanguages(repos);
    await writeAll(buildModel({ user, repos, languages, now: new Date() }));
  } catch (error) {
    console.error(`::warning::telemetry not updated: ${error.message}`);
    process.exitCode = 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
