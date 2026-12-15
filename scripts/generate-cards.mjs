// Generates the live telemetry panel (assets/telemetry/telemetry.svg) from the GitHub API, in the same
// design system as the static assets, so the README depends on no third-party stats service.
// Usage:  GITHUB_TOKEN=... node scripts/generate-cards.mjs
//         node scripts/generate-cards.mjs --preview   (synthetic data → .preview/, no network)

import { mkdir, writeFile } from "node:fs/promises";
import { M, Type, textWidth, svgDocument, rain, crt, terminal, prompt, r1 } from "./lib/design.mjs";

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
function visible(hex) {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
  if (lum >= 0.3) return hex;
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

export function renderTelemetry(model) {
  const W = 1200;
  const PAD = 64;
  const H = 500;
  const type = new Type();
  let body = "";
  body += prompt(type, { x: PAD, y: 98, label: "DEVELOPMENT TELEMETRY · LIVE FEED", w: W - PAD * 2 });
  const top = 130;

  // Four counters.
  const figures = [
    [model.contributions, "CONTRIBUTIONS", "last 12 months"],
    [model.commits, "COMMITS", "last 12 months"],
    [model.prs, "PULL REQUESTS", "all time"],
    [model.publicRepos, "PUBLIC REPOS", "owned · no forks"],
  ];
  const fw = 196;
  figures.forEach(([value, label, sub], i) => {
    const x = PAD + (i % 2) * (fw + 16);
    const y = top + Math.floor(i / 2) * 146;
    body += `<rect x="${x + 0.5}" y="${y + 0.5}" width="${fw - 1}" height="129" fill="${M.bg}" fill-opacity=".8" stroke="${M.line2}"/>`;
    body += `<path d="M${x} ${y + 10}V${y}H${x + 10}M${x + fw - 10} ${y + 130}H${x + fw}V${y + 120}" stroke="${M.g}" stroke-width="1.6"/>`;
    body += type.run(label, { x: x + 18, y: y + 30, size: 12, face: "term", tracking: 0.14, fill: M.text2 });
    body += `<g filter="url(#glow)">${type.run(fmt.format(value), { x: x + 16, y: y + 84, size: 46, face: "display", fill: M.g })}</g>`;
    body += type.run(sub, { x: x + 18, y: y + 110, size: 13, face: "term", fill: M.text3 });
  });

  // Languages.
  const lx = 520;
  const lw = 300;
  body += type.run("LANGUAGES · PUBLIC REPOS", { x: lx, y: top + 14, size: 12, face: "term", tracking: 0.14, fill: M.text2 });
  const max = Math.max(...model.languages.map((l) => l.pct), 1);
  model.languages.forEach((lang, i) => {
    const y = top + 52 + i * 34;
    const c = visible(lang.color);
    const cells = 16;
    const lit = Math.max(1, Math.round((lang.pct / max) * cells));
    body += `<rect x="${lx}" y="${y - 10}" width="9" height="9" fill="${c}"/>`;
    body += type.run(lang.name, { x: lx + 20, y, size: 15, face: "term", fill: M.text });
    let bar = "";
    for (let k = 0; k < cells; k++) bar += `<rect x="${lx + 128 + k * 8}" y="${y - 10}" width="6" height="10" fill="${k < lit ? M.g : M.dim}"${k < lit ? "" : ' fill-opacity=".6"'}/>`;
    body += `<g class="grow" style="animation-delay:${(0.2 + i * 0.12).toFixed(2)}s">${bar}</g>`;
    body += type.run(`${lang.pct.toFixed(1)}%`, { x: lx + lw, y, size: 14, face: "term", fill: M.text2, anchor: "end" });
  });
  body += type.run("// by code volume · includes coursework", { x: lx, y: H - 74, size: 12.5, face: "term", fill: M.text3 });
  body += `<path d="M${PAD} ${H - 56.5}H${W - PAD}" stroke="${M.line}" stroke-dasharray="2 4"/>`;
  body += type.run("// rendered every day by a GitHub Action straight from the GitHub API · no third-party stats services · no trackers", { x: PAD, y: H - 30, size: 12.5, face: "term", fill: M.text3 });

  // Latest pushes.
  const ox = 870;
  const ow = W - PAD - ox;
  body += type.run("LATEST PUSHES", { x: ox, y: top + 14, size: 12, face: "term", tracking: 0.14, fill: M.text2 });
  model.recent.forEach((repo, i) => {
    const y = top + 56 + i * 64;
    body += type.run(fit(`$ git push ${repo.name}`, "term", 15, ow), { x: ox, y, size: 15, face: "term", fill: M.hi });
    const date = shortDate(repo.pushed);
    body += type.run([{ t: date, fill: M.text3 }, ...(repo.language ? [{ t: "  ·  ", fill: M.dim }, { t: repo.language, fill: visible(LANGUAGE_COLORS[repo.language] || "#8b9bb4") }] : [])], { x: ox, y: y + 24, size: 13, face: "term" });
  });

  const term = terminal(type, W, H, { title: "~/telemetry — watch -n 86400 gh api", status: syncLabel(model) });
  const fx = crt(W, H);
  const bg = rain(type, { y: term.top, w: W, h: H - term.top, seed: 140, density: 0.4, opacity: 0.12, id: "bg" });
  return svgDocument({
    width: W,
    height: H,
    type,
    title: "Development telemetry",
    desc: `${figures.map(([value, label, sub]) => `${label.toLowerCase()} (${sub}): ${value}`).join("; ")}. Languages across all public repositories, including coursework: ${model.languages.map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(", ")}. Latest pushes: ${model.recent.map((r) => `${r.name} (${r.pushed.slice(0, 10)})`).join(", ")}. ${syncLabel(model)}.`,
    defs: term.defs + fx.defs,
    style: `${bg.style}${fx.style} .grow { animation: grow .6s steps(6) both; } @keyframes grow { from { opacity: 0; } }`,
    body: `${term.back}<g clip-path="url(#crt-clip)">${bg.svg}</g>${body}${fx.body}${term.front}`,
  });
}

// ---------------------------------------------------------------------------------------------

// The panel is written only when every request succeeded, so a failed run keeps the previous
// panel instead of publishing an error image.
async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const writeAll = async (model) => {
    await writeFile(new URL("telemetry.svg", OUT_DIR), renderTelemetry(model));
    console.log(`wrote ${PREVIEW ? ".preview" : "assets"}/telemetry/telemetry.svg`);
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
