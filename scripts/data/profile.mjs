// Single source of truth for the static profile assets. Edit here, then run `npm run build:assets`.
// Every fact below comes from this README, the linked repositories, the published portfolio or the CV.

export const PROFILE = {
  name: ["ERICK COLL", "RODRÍGUEZ"],
  location: "GIRONA, CATALUNYA",
  coordinates: "41.98° N · 2.82° E",
  status: "OPEN TO INTERNSHIP",
  role: "Full-stack developer in training",
  lines: [
    "Final semester of Web Application Development (DAW) at the UOC.",
    "Seven years of operations discipline, now applied to shipping software.",
  ],
  figures: [
    { value: "9.29", unit: "/10", label: "DAW GRADE AVERAGE" },
    { value: "7+", unit: "yrs", label: "PROFESSIONAL EXPERIENCE" },
    { value: "2", unit: "live", label: "PRODUCTS IN PRODUCTION" },
    { value: "5", unit: "lines", label: "TEAM PRODUCT LINES" },
  ],
  philosophy: ["DISCIPLINE", "CONSISTENCY", "SKILL", "VALUE"],
};

// Call-to-action buttons under the hero.
export const CTAS = [
  { file: "cta-portfolio", icon: "window", label: "Portfolio", detail: "erickcoll.github.io/Portfolio-V2", primary: true },
  { file: "cta-cv", icon: "doc", label: "Curriculum", detail: "PDF · Spanish · 2026" },
  { file: "cta-email", icon: "mail", label: "Email", detail: "Direct contact · ES · CA · EN" },
];

// How each technology's mark is drawn:
//   dev  → the original full-colour logo from Devicon (MIT)
//   si   → the Simple Icons mark (CC0) in its brand colour, adjusted when it would vanish on the theme
//   mono → a monogram tile in the brand colour ("theme" = the text colour), for marks that are not
//          available or not permitted
export const ICONS = {
  Java: { dev: "java/java-original" },
  JavaScript: { dev: "javascript/javascript-original" },
  TypeScript: { dev: "typescript/typescript-original" },
  PHP: { si: "php" },
  Python: { dev: "python/python-original" },
  C: { dev: "c/c-original" },
  "C++": { dev: "cplusplus/cplusplus-original" },
  SQL: { mono: "SQL", color: "#3E8EB3" },
  HTML5: { dev: "html5/html5-original" },
  CSS3: { dev: "css3/css3-original" },
  React: { dev: "react/react-original" },
  "React Native": { dev: "reactnative/reactnative-original" },
  Expo: { si: "expo" },
  Angular: { dev: "angular/angular-original" },
  Bootstrap: { dev: "bootstrap/bootstrap-original" },
  "Tailwind CSS": { dev: "tailwindcss/tailwindcss-original" },
  Vite: { dev: "vitejs/vitejs-original" },
  "Three.js": { si: "threedotjs" },
  Leaflet: { si: "leaflet" },
  PWA: { si: "pwa" },
  JavaFX: { mono: "FX", color: "#E07B00" },
  "Node.js": { dev: "nodejs/nodejs-original" },
  Express: { si: "express" },
  GraphQL: { dev: "graphql/graphql-plain" },
  Apollo: { si: "apollographql" },
  "Socket.io": { si: "socketdotio" },
  Laravel: { dev: "laravel/laravel-original" },
  "Spring Boot": { dev: "spring/spring-original" },
  "Spring Security": { si: "springsecurity" },
  WordPress: { si: "wordpress" },
  MySQL: { dev: "mysql/mysql-original", bold: 5 },
  MariaDB: { si: "mariadb" },
  MongoDB: { dev: "mongodb/mongodb-original" },
  Mongoose: { si: "mongoose" },
  Firebase: { dev: "firebase/firebase-original" },
  Supabase: { dev: "supabase/supabase-original" },
  IndexedDB: { mono: "IDB", color: "#0EA5E9" },
  Zod: { si: "zod" },
  Hibernate: { dev: "hibernate/hibernate-original" },
  JDBC: { mono: "DB", color: "#E8871E" },
  Git: { dev: "git/git-original" },
  GitHub: { si: "github" },
  "GitHub Actions": { dev: "githubactions/githubactions-original" },
  Docker: { dev: "docker/docker-original" },
  "Cloudflare Pages": { si: "cloudflarepages" },
  Vitest: { dev: "vitest/vitest-original" },
  Playwright: { dev: "playwright/playwright-original" },
  JUnit: { dev: "junit/junit-original" },
  Postman: { dev: "postman/postman-original" },
  Swagger: { dev: "swagger/swagger-original" },
  Maven: { si: "apachemaven" },
  "TanStack Query": { si: "reactquery" },
  "VS Code": { dev: "vscode/vscode-original" },
  "Visual Studio": { dev: "visualstudio/visualstudio-original" },
  "IntelliJ IDEA": { dev: "intellij/intellij-original" },
  VirtualBox: { si: "virtualbox" },
  "Hyper-V": { mono: "HV", color: "#0091DA" },
  Windows: { dev: "windows11/windows11-original" },
  Linux: { si: "linux" },
  Claude: { si: "claude" },
  ChatGPT: { mono: "GPT", color: "#10A37F" },
  Codex: { mono: "CX", color: "theme" },
  Gemini: { si: "googlegemini" },
  DeepSeek: { si: "deepseek" },
  Copilot: { mono: "CP", color: "#2B88D8" },
  "Suno AI": { mono: "SU", color: "theme" },
  "AI agents": { mono: "AG", color: "#16A34A" },
};

// Stack items: [label, icon key (defaults to the label), tier].
//   "live"  = part of a shipped product's codebase (HotelScout / Forja): runtime, build, tests or CI
//   "learn" = still being learned, with no project in the linked repositories yet
//   none    = used in coursework and team projects
export const STACK = [
  {
    layer: "Languages",
    items: [["Java"], ["TypeScript", null, "live"], ["JavaScript"], ["PHP"], ["SQL"], ["Python", null, "learn"], ["C", null, "learn"], ["C++", null, "learn"]],
  },
  {
    layer: "Front end & mobile",
    items: [
      ["React", null, "live"], ["Angular"], ["React Native"], ["Expo"], ["HTML5"], ["CSS3"], ["Tailwind CSS", null, "live"],
      ["Bootstrap"], ["Vite", null, "live"], ["Three.js", null, "live"], ["Leaflet", null, "live"], ["PWA", null, "live"], ["JavaFX"],
    ],
  },
  {
    layer: "Back end",
    items: [["Node.js"], ["Express"], ["GraphQL"], ["Apollo"], ["Socket.io"], ["Spring Boot"], ["Spring Security"], ["Laravel"], ["WordPress"]],
  },
  {
    layer: "Data",
    items: [
      ["MySQL"], ["MariaDB"], ["MongoDB"], ["Mongoose"], ["Firebase"], ["Supabase", null, "live"],
      ["IndexedDB · Dexie", "IndexedDB", "live"], ["Zod", null, "live"], ["JPA · Hibernate", "Hibernate"], ["JDBC"],
    ],
  },
  {
    layer: "Delivery & quality",
    items: [
      ["Git"], ["GitHub Actions", null, "live"], ["Docker"], ["Cloudflare Pages", null, "live"], ["Vitest", null, "live"],
      ["Playwright", null, "live"], ["JUnit"], ["Postman"], ["Swagger"], ["Maven"],
    ],
  },
  {
    layer: "Workstation",
    items: [["VS Code"], ["IntelliJ IDEA"], ["Visual Studio 2022", "Visual Studio"], ["VirtualBox"], ["Hyper-V"], ["Windows"], ["Linux"]],
  },
  {
    layer: "Applied AI",
    items: [
      ["Claude · Claude Code", "Claude"], ["ChatGPT"], ["Codex"], ["Gemini"], ["DeepSeek"], ["Microsoft Copilot", "Copilot"], ["Suno AI"], ["AI agents"],
    ],
  },
];

export const FEATURED = [
  {
    file: "hotelscout",
    index: "01",
    name: "HotelScout",
    kind: "Hotel finder · Progressive Web App",
    url: "hotelscout.pages.dev",
    summary:
      "Finds real accommodation near a station, an airport or an address with OpenStreetMap data: interactive map, filters, favourites and a Booking.com search link. No accounts, no trackers, €0 running cost.",
    flow: [
      { tag: "CLIENT", title: "React PWA", line: "map · filters · favourites · own service worker" },
      { tag: "EDGE", title: "Cloudflare Pages Functions", line: "/api/* proxy · cache · rate limit · User-Agent" },
      { tag: "DATA", title: "OpenStreetMap", line: "Nominatim geocoding · Overpass POI queries" },
    ],
    edges: ["/api/*", "1 req/s"],
    systems: [
      "Leaflet + MapLibre map with Spanish place names worldwide",
      "Distinct states: empty ≠ limit ≠ outage ≠ offline",
      "Booking.com deep link — a search, never a fake price",
      "Installable, opens offline, favourites stay on the device",
    ],
    metrics: [["95", "unit + integration tests"], ["23", "end-to-end tests"], ["0", "axe violations"], ["0", "npm audit findings"]],
    stack: [
      ["React 19", "React"], ["TypeScript"], ["Vite"], ["Tailwind CSS 4", "Tailwind CSS"], ["Leaflet"],
      ["TanStack Query"], ["Zod"], ["Vitest"], ["Playwright"], ["Cloudflare Pages"],
    ],
  },
  {
    file: "forja",
    index: "02",
    name: "Forja",
    kind: "Personal gym training · Progressive Web App",
    url: "forja-13u.pages.dev",
    summary:
      "Local-first training app: plans come from a deterministic, unit-tested rule engine built on evidence-backed training principles — no AI decides your plan. Works offline and keeps health data on the device.",
    flow: [
      { tag: "INTERFACE", title: "React 19 UI", line: "Tailwind · shadcn/ui · Motion · i18n" },
      { tag: "ENGINE", title: "Rule engine", line: "pure TypeScript · deterministic · tested" },
      { tag: "LOCAL DATA", title: "IndexedDB", line: "Dexie · Zustand · Zod schemas" },
    ],
    edges: ["profile", "plan"],
    extras: [
      { tag: "OPTIONAL", title: "Supabase sync", line: "EU · RLS · no health data" },
      { tag: "ON DEMAND", title: "3D anatomy", line: "three.js · React Three Fiber" },
      { tag: "ASSISTANT", title: "AI Q&A", line: "WebLLM · Gemini · glossary" },
    ],
    systems: [
      "Full offline PWA (Workbox), installable from the browser",
      "Interactive 3D anatomy model, loaded on demand",
      "Passwordless optional cloud sync between devices",
      "CI + CD to Cloudflare Pages, smoke-tested in production",
    ],
    metrics: [["Rules", "no AI picks the plan"], ["Local", "health data on device"], ["Offline", "installable PWA"], ["Smoke", "checks on every deploy"]],
    stack: [
      ["React 19", "React"], ["TypeScript"], ["Vite"], ["Tailwind CSS 4", "Tailwind CSS"], ["Three.js"],
      ["Dexie", "IndexedDB"], ["Supabase"], ["Vitest"], ["PWA"],
    ],
  },
];

// Team product lines at UOC, newest first. Each iteration is a separate repository.
export const LINES = [
  {
    name: "Equipo Basket",
    slug: "equipo-basket",
    kind: "Basketball roster: web app, mobile app and push",
    context: "FP.451 · TEAM OF 4 · COORDINATION & INTEGRATION",
    icons: ["Angular", "TypeScript", "Firebase", "React Native", "Expo", "Node.js"],
    steps: [
      { p: "P1", title: "Angular SPA", repo: "https://github.com/EricKColl/FP.451-Producto1", line: "roster · filters · video" },
      { p: "P2", title: "Cloud Firestore", repo: "https://github.com/EricKColl/FP.451-Producto2", line: "real-time CRUD · PWA" },
      { p: "P3", title: "React Native app", repo: "https://github.com/EricKColl/FP.451-Producto3", line: "Expo · same live data" },
      { p: "P4", title: "Push notifications", repo: "https://github.com/EricKColl/FP.451-Producto4", line: "FCM · web + Android" },
    ],
  },
  {
    name: "Biblioteca",
    slug: "biblioteca",
    kind: "Library management: catalogue, members and loans",
    context: "FP.449 · TEAM OF 4 · TECHNICAL BASE & INTEGRATION",
    icons: ["Java", "Spring Boot", "MariaDB", "Docker", "Swagger", "Postman"],
    steps: [
      { p: "P1", title: "Spring Boot base", repo: "https://github.com/EricKColl/FP.449-Producto1", line: "Thymeleaf · Docker" },
      { p: "P2", title: "MVC + JPA", repo: "https://github.com/EricKColl/FP.449-Producto2", line: "MariaDB · data model" },
      { p: "P3", title: "Spring Security", repo: "https://github.com/EricKColl/FP.449-Producto3", line: "login · roles · CI" },
      { p: "P4", title: "REST API", repo: "https://github.com/EricKColl/FP.449-Producto4", line: "JWT · Swagger · Newman" },
    ],
  },
  {
    name: "ReparaYa",
    slug: "reparaya",
    kind: "Repair management, from plain PHP to Laravel",
    context: "FP.448 · TEAM OF 3 · ALL LAYERS",
    icons: ["PHP", "Laravel", "MySQL", "WordPress", "Docker"],
    steps: [
      { p: "P2", title: "PHP MVC", repo: "https://github.com/EricKColl/ReparaYa-Producto2", line: "no framework · Docker" },
      { p: "P3", title: "Laravel 12", repo: "https://github.com/EricKColl/ReparaYa-Producto3-Laravel", line: "roles · calendar · REST" },
      { p: "P4", title: "WordPress", repo: "https://github.com/EricKColl/ReparaYa-Producto4-WordPress", line: "block theme · live API" },
    ],
  },
  {
    name: "JobConnect",
    slug: "jobconnect",
    kind: "Job board with roles, auth and real time",
    context: "FP.450 · TEAM OF 3 · ALL LAYERS",
    icons: ["JavaScript", "Bootstrap", "Node.js", "GraphQL", "MongoDB", "Socket.io"],
    steps: [
      { p: "P1", title: "Bootstrap UI", repo: "https://github.com/EricKColl/FullStackAttack-Project", line: "responsive front end" },
      { p: "P2", title: "HTML5 APIs", repo: "https://github.com/EricKColl/FullStackAttack-Producto2-Individual-", line: "IndexedDB · canvas" },
      { p: "P3", title: "GraphQL API", repo: "https://github.com/EricKColl/FullStackAttack-Producto3", line: "Apollo · MongoDB" },
      { p: "P4", title: "Full stack", repo: "https://github.com/EricKColl/FullStackAttack-Producto4", line: "JWT · Socket.io" },
    ],
  },
  {
    name: "Online Store",
    slug: "online-store",
    kind: "Store management desktop application",
    context: "FP.447 · TEAM OF 4 · ALL LAYERS",
    icons: ["Java", "JavaFX", "Hibernate", "MySQL", "Maven", "JUnit"],
    steps: [
      { p: "P1", title: "Java OOP", repo: "https://github.com/EricKColl/BugBusters-Producto1", line: "domain model" },
      { p: "P2", title: "MVC console", repo: "https://github.com/EricKColl/BugBusters-Producto2", line: "generics · JUnit" },
      { p: "P4", title: "JPA · Hibernate", repo: "https://github.com/EricKColl/BugBustersProducto4", line: "MySQL persistence" },
      { p: "P5", title: "JavaFX", repo: "https://github.com/jenhmy/bugbusters_P5", line: "desktop · KPI dashboard" },
    ],
  },
];

export const PATH = [
  { index: "01", title: "Operations", lines: ["7+ years · 4 companies", "admin · ops · customer service"], state: "done" },
  { index: "02", title: "DAW · UOC", lines: ["grade average 9.29 / 10", "18 modules passed"], state: "done" },
  { index: "03", title: "Products", lines: ["2 live PWAs", "5 team product lines"], state: "done" },
  { index: "04", title: "Internship", lines: ["DAW work-based training", "open · dates to be agreed"], state: "next" },
];

// Link chips under the flagship panels.
export const PRODUCT_LINKS = {
  hotelscout: [
    ["LIVE DEMO", "https://hotelscout.pages.dev"],
    ["SOURCE", "https://github.com/EricKColl/hotelscout"],
    ["CI PIPELINE", "https://github.com/EricKColl/hotelscout/actions/workflows/ci.yml"],
  ],
  forja: [
    ["LIVE DEMO", "https://forja-13u.pages.dev"],
    ["SOURCE", "https://github.com/EricKColl/LeriFitness"],
    ["CI PIPELINE", "https://github.com/EricKColl/LeriFitness/actions/workflows/ci.yml"],
    ["PRODUCTION SMOKE TESTS", "https://github.com/EricKColl/LeriFitness/actions/workflows/smoke.yml"],
  ],
};

export const OTHER_PROJECTS = [
  { name: "Portfolio V2", line: "Next.js · React · TypeScript · Tailwind CSS · WebGL", links: [["SOURCE", "https://github.com/EricKColl/Portfolio-V2"], ["LIVE SITE", "https://erickcoll.github.io/Portfolio-V2/"]] },
  { name: "Trendtech", line: "Immersive tech-trends web portal · Three.js", links: [["SOURCE", "https://github.com/EricKColl/Trendtech"], ["LIVE SITE", "https://erickcoll.github.io/Trendtech/"]] },
];

export const ABOUT = {
  intro:
    "I build software the way I learned to run operations: with structure, ownership and an eye for the detail that breaks things. After 7+ years in administration, operations and customer service, I am in the final semester of Web Application Development (DAW) at the UOC. Two of my products are live in production with automated tests behind them, and in team projects I usually take the technical base and the integration of the work.",
  training:
    "My training covers programming, modern web technologies, backend and frontend development, databases, operating systems, virtualization and containerization; I also work with Java, C++, PHP, WordPress, Laravel, Docker, VirtualBox and Hyper-V. Main direction: full-stack development; extra focus: applied AI, AI agents, productivity workflows and prompt design. The goal: grow into a versatile developer who builds useful, scalable and well-structured solutions.",
  facts: [
    ["EDUCATION", "DAW · UOC · final semester"],
    ["GRADE AVERAGE", "9.29 / 10 · 18 modules passed"],
    ["LANGUAGES", "Catalan, Spanish (native) · English B1.1"],
    ["LOCATION", "Girona, Catalunya"],
  ],
  experience: [
    ["Bisbal Vins", "Administration and processes", 3],
    ["Instal·lacions Cárdenas", "Operations coordination", 1.5],
    ["Can Condom", "Customer service", 2],
    ["Seguritec Costa Brava", "Administrative support", 1],
  ],
  principles: [
    "Structured & disciplined work ethic", "Strong sense of responsibility", "Problem-solving mindset",
    "Attention to detail", "Organization & consistency", "Adaptability & continuous learning",
  ],
};

export const NOW = {
  status: [
    ["INTERNSHIP", "FP.406 · work-based training (formación en empresa)", "OPEN · dates to be agreed"],
    ["SEMESTER", "Equipo Basket and Biblioteca reached their fourth iteration", "P4 REACHED"],
  ],
  roadmap: [
    "Strengthen my Java and backend development foundations",
    "Build more complete and polished full-stack projects",
    "Improve my GitHub portfolio, code structure and project presentation",
    "Continue exploring applied AI in practical and productive workflows",
    "Grow as a disciplined developer with strong technical foundations",
  ],
};

// DAW modules and grades (CV, 2026). Text grades: "REC" = recognised, "RUN" = in progress.
export const GRADES = [
  ["FP.402", "Sustainability applied to the production system", 9.9],
  ["FP.438", "Setting up a company's operating system", 9.7],
  ["FP.439", "Database design and programming", 9.7],
  ["FP.044", "English B1.1", 9.6],
  ["FP.063", "Graphic design", 9.6],
  ["FP.447", "Object-oriented programming with database access", 9.6],
  ["FP.437", "Digital skills in vocational training", 9.6],
  ["FP.448", "Back-end with PHP, MVC frameworks and content management", 9.5],
  ["FP.450", "Full-stack JavaScript web solutions and web services", 9.4],
  ["FP.038", "Programming fundamentals", 9.0],
  ["FP.055", "Introduction to databases", 8.9],
  ["FP.446", "Object-oriented programming", 8.9],
  ["FP.440", "Custom commands for the system", 8.8],
  ["FP.054", "Operating system configuration", 8.7],
  ["FP.415", "Digitalisation applied to production sectors", 8.2],
  ["FP.417", "Employability itinerary I-A: job-search tools", "REC"],
  ["FP.418", "Employability itinerary I-B: occupational risk prevention", "REC"],
  ["FP.419", "Employability itinerary II: business and entrepreneurship", "REC"],
  ["FP.406", "Work-based training phase (internship)", "RUN"],
  ["FP.449", "Back-end applications with Java on application servers", "RUN"],
  ["FP.451", "Front-end development with advanced frameworks for mobile", "RUN"],
];

export const AI = {
  intro:
    "AI is part of my workflow, not a substitute for engineering judgement. In Forja the training plan comes from a deterministic, tested rule engine by design; AI stays at the edges: a Q&A assistant that runs a small model on the device (WebLLM), can use Gemini in the cloud and falls back to a curated glossary.",
  areas: [
    ["APPLIED AI", "Coding support, structured workflows and productivity"],
    ["AI ASSISTANTS", "Claude, ChatGPT, Codex, DeepSeek, Gemini and Copilot in learning and development"],
    ["AI AGENTS", "Automation, task support, reasoning workflows and process optimization"],
    ["MEDIA TOOLS", "Photo and video editing, file and document processing"],
    ["CREATIVE", "AI-assisted music, content creation and digital media, including Suno AI"],
    ["EXPLORATION", "Automation, prompt design and practical AI integration"],
  ],
  tools: [["Claude"], ["ChatGPT"], ["Codex"], ["Gemini"], ["DeepSeek"], ["Copilot"], ["Suno AI"]],
};
