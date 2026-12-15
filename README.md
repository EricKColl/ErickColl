<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/dark/hero.svg">
  <img src="assets/light/hero.svg" width="100%" alt="Erick Coll Rodríguez — full-stack developer in training, open to a DAW internship. Girona, Catalunya. Final semester of Web Application Development at the UOC, grade average 9.29/10, 7+ years of professional experience, 2 products in production, 5 team product lines.">
</picture>

<p>
  <a href="https://erickcoll.github.io/Portfolio-V2/"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/dark/cta-portfolio.svg"><img src="assets/light/cta-portfolio.svg" height="56" alt="Portfolio — erickcoll.github.io/Portfolio-V2"></picture></a>
  <a href="cv/Erick-Coll-Rodriguez-CV-ES.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/dark/cta-cv.svg"><img src="assets/light/cta-cv.svg" height="56" alt="Curriculum — PDF, Spanish"></picture></a>
  <a href="mailto:erickcollrodriguez@gmail.com"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/dark/cta-email.svg"><img src="assets/light/cta-email.svg" height="56" alt="Email — erickcollrodriguez@gmail.com"></picture></a>
</p>

<p>
  <b>Open to a DAW internship</b> · Girona, Catalunya<br>
  <sub>Disponible para las prácticas de DAW (formación en empresa) · fechas por concretar</sub>
</p>

<p>
  <a href="#selected-work">Selected work</a> ·
  <a href="#product-lines">Product lines</a> ·
  <a href="#now">Now</a> ·
  <a href="#about">About</a> ·
  <a href="#stack">Stack</a> ·
  <a href="#applied-ai">Applied AI</a> ·
  <a href="#telemetry">Telemetry</a> ·
  <a href="#contact">Contact</a>
</p>

</div>

I build software the way I learned to run operations: with structure, ownership and an eye for the detail that breaks things. After **7+ years in administration, operations and customer service**, I am in the **final semester of Web Application Development (DAW) at the UOC**, with a **9.29/10** grade average. Two of my products are **live in production** with automated tests behind them, and in team projects I usually take the **technical base and the integration** of the work.

## Selected work

<a href="https://hotelscout.pages.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/dark/project-hotelscout.svg"><img src="assets/light/project-hotelscout.svg" width="100%" alt="HotelScout, hotel finder PWA. Architecture: React PWA → Cloudflare Pages Functions proxy → OpenStreetMap (Nominatim and Overpass). 95 unit and integration tests, 23 end-to-end tests, 0 axe violations, 0 npm audit findings."></picture></a>

**[HotelScout](https://github.com/EricKColl/hotelscout)** — Progressive Web App that finds real accommodation near a station, an airport or an address with OpenStreetMap data: interactive map, filters, favourites and a Booking.com search link. No accounts, no trackers, €0 running cost.<br>
**[hotelscout.pages.dev →](https://hotelscout.pages.dev)** · [Source](https://github.com/EricKColl/hotelscout) · [CI](https://github.com/EricKColl/hotelscout/actions/workflows/ci.yml)<br>
<sub>React · TypeScript · Vite · Tailwind CSS · Leaflet · TanStack Query · Zod · Vitest · Playwright · Cloudflare Pages · PWA</sub>

<a href="https://forja-13u.pages.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/dark/project-forja.svg"><img src="assets/light/project-forja.svg" width="100%" alt="Forja, personal gym training PWA. Architecture: React 19 interface → deterministic rule engine in TypeScript → IndexedDB on the device, with optional Supabase sync, a 3D anatomy model loaded on demand and an AI Q&A assistant."></picture></a>

**[Forja](https://github.com/EricKColl/LeriFitness)** — local-first PWA for personalised gym training. Workout plans come from a deterministic, unit-tested rule engine based on evidence-backed training principles — no AI decides your plan. Works offline, installs from the browser and keeps health data on the device, with an interactive 3D anatomy model and optional cloud sync.<br>
**[forja-13u.pages.dev →](https://forja-13u.pages.dev)** · [Source](https://github.com/EricKColl/LeriFitness) (repo: LeriFitness) · [CI](https://github.com/EricKColl/LeriFitness/actions/workflows/ci.yml) · [Production smoke tests](https://github.com/EricKColl/LeriFitness/actions/workflows/smoke.yml)<br>
<sub>React · TypeScript · Vite · Tailwind CSS · Three.js · IndexedDB (Dexie) · Supabase (EU, RLS, no health data) · Vitest · Workbox · PWA</sub>

## Product lines

Team projects of the DAW degree at the UOC. Each line is delivered in iterations, one repository per delivery.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/dark/product-lines.svg">
  <img src="assets/light/product-lines.svg" width="100%" alt="Team product lines, newest first. Equipo Basket: Angular SPA → Cloud Firestore in real time → React Native app → push notifications. Biblioteca: Spring Boot base → MVC with JPA → Spring Security → REST API with JWT. ReparaYa: PHP MVC → Laravel 12 → WordPress. JobConnect: Bootstrap UI → HTML5 APIs → GraphQL API → full stack with JWT and Socket.io. Online Store: Java OOP → MVC console app → JPA and Hibernate → JavaFX.">
</picture>

- **Equipo Basket** · *FP.451, team of 4 — coordination and integration; I set up each iteration's base (project, Firebase, environment and build)* — a basketball team roster that grew from an **Angular** single-page app into a **Cloud Firestore** real-time app with uploads and offline PWA, then a **React Native + Expo** mobile app on the same live data, and finally **push notifications with Firebase Cloud Messaging** on web and Android, sent by a Node.js service.<br>
  [Producto 1](https://github.com/EricKColl/FP.451-Producto1) → [Producto 2](https://github.com/EricKColl/FP.451-Producto2) → [Producto 3](https://github.com/EricKColl/FP.451-Producto3) → [Producto 4](https://github.com/EricKColl/FP.451-Producto4)<br>
  <sub>Angular · TypeScript · Bootstrap · Firebase (Firestore, Cloud Messaging) · React Native · Expo · Node.js · StackBlitz</sub>
- **Biblioteca** · *FP.449, team of 4 — I built the technical base of Productos 2 to 4 (data model and Docker, security, API) and reviewed and integrated the team's pull requests* — library management (catalogue, members, loans) in **Spring Boot**: first MVC with JPA and MariaDB, then **Spring Security** with login and roles, and a **REST API** with JWT, Swagger UI and a Postman collection that runs with Newman in CI, behind a 90 % coverage gate and CodeQL.<br>
  [Producto 1](https://github.com/EricKColl/FP.449-Producto1) → [Producto 2](https://github.com/EricKColl/FP.449-Producto2) → [Producto 3](https://github.com/EricKColl/FP.449-Producto3) → [Producto 4](https://github.com/EricKColl/FP.449-Producto4)<br>
  <sub>Java 21 · Spring Boot · Spring Security · Thymeleaf · JPA · MariaDB · JWT · Swagger · Postman · JUnit · Docker · GitHub Actions</sub>
- **ReparaYa** · *FP.448, team of 3 — I worked across every layer: views, backend, database and deployment* — repair-management system: a **framework-less PHP** MVC app with MySQL and Docker, migrated to **Laravel 12** with roles, calendars, a REST JSON endpoint and deployment on a UOC server, and a **WordPress** block theme for the institutional website that shows live data from the Laravel API.<br>
  [Producto 2](https://github.com/EricKColl/ReparaYa-Producto2) → [Producto 3 (Laravel)](https://github.com/EricKColl/ReparaYa-Producto3-Laravel) → [Producto 4 (WordPress)](https://github.com/EricKColl/ReparaYa-Producto4-WordPress)<br>
  <sub>PHP · Laravel · MVC · MySQL · Docker · WordPress</sub>
- **JobConnect** · *FP.450, team of 3 — I worked across every layer: frontend, GraphQL API, auth and database* — job board that went from a Bootstrap front end, to HTML5 APIs with browser persistence, to a **GraphQL API** (Apollo, Express, MongoDB) and finally a **full-stack JavaScript** application with JWT auth, roles and Socket.io real time.<br>
  [Producto 1](https://github.com/EricKColl/FullStackAttack-Project) → [Producto 2](https://github.com/EricKColl/FullStackAttack-Producto2-Individual-) → [Producto 3](https://github.com/EricKColl/FullStackAttack-Producto3) → [Producto 4](https://github.com/EricKColl/FullStackAttack-Producto4)<br>
  <sub>JavaScript · Bootstrap · Node.js · Express · GraphQL (Apollo) · MongoDB · Mongoose · Socket.io</sub>
- **Online Store** · *FP.447, team of 4 — I worked across every layer: JavaFX interface, controllers and persistence* — Java store-management application: an object-oriented console app with MVC, generics, exceptions and JUnit tests, then JPA/Hibernate persistence on MySQL, and finally a **JavaFX** desktop interface with a KPI dashboard.<br>
  [Producto 1](https://github.com/EricKColl/BugBusters-Producto1) → [Producto 2](https://github.com/EricKColl/BugBusters-Producto2) → [Producto 4](https://github.com/EricKColl/BugBustersProducto4) → [Producto 5 (JavaFX)](https://github.com/jenhmy/bugbusters_P5)<br>
  <sub>Java · JavaFX · JPA / Hibernate · MySQL · Maven · JUnit</sub>

<details>
<summary><b>Other projects</b></summary>
<br>

| Project | Stack | Links |
|:--|:--|:--|
| **Portfolio V2** | Next.js · React · TypeScript · Tailwind CSS · WebGL · GitHub Pages | [Source](https://github.com/EricKColl/Portfolio-V2) · [Live site](https://erickcoll.github.io/Portfolio-V2/) |
| **Trendtech** | HTML · CSS · JavaScript · Three.js | [Immersive tech-trends web portal](https://github.com/EricKColl/Trendtech) · [Live site](https://erickcoll.github.io/Trendtech/) |

</details>

## Now

- **Internship (FP.406 · formación en empresa)** — the DAW work-based training module, done in a company. I am available for a placement; dates to be agreed.
- **Final semester** — Equipo Basket and Biblioteca, this semester's two product lines, have reached their fourth iteration: push notifications across web and mobile, and a secured REST API.

<details>
<summary><b>Roadmap</b></summary>
<br>

- [ ] Strengthen my **Java** and **backend development** foundations
- [ ] Build more complete and polished **full-stack projects**
- [ ] Improve my **GitHub portfolio**, code structure and project presentation
- [ ] Continue exploring **applied AI** in practical and productive workflows
- [ ] Grow as a disciplined developer with strong technical foundations

</details>

## About

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/dark/trajectory.svg">
  <img src="assets/light/trajectory.svg" width="100%" alt="Trajectory: 01 Operations, 7+ years in 4 companies → 02 DAW at the UOC, grade average 9.29/10, 18 modules passed → 03 Products, 2 live PWAs and 5 team product lines → 04 Internship, DAW work-based training, open, dates to be agreed.">
</picture>

My training covers **programming**, **modern web technologies**, **backend and frontend development**, **databases**, **operating systems**, **virtualization** and **containerization**, built through hands-on projects and continuous learning; I also work with **Java**, **C++**, **PHP**, **WordPress**, **Laravel**, **Docker**, **VirtualBox** and **Hyper-V**. Main direction: **full-stack development**; extra focus: **applied AI**, AI agents, productivity workflows and prompt design. The goal: grow into a versatile developer who builds **useful, scalable and well-structured solutions**.

**Education** — Web Application Development (DAW, Spain's higher vocational degree in web development) at the **UOC** · final semester · grade average **9.29/10** · 18 modules passed<br>
**Languages** — Catalan and Spanish (native) · English (B1.1)<br>
**Operating principles** — structured & disciplined work ethic · strong sense of responsibility · problem-solving mindset · attention to detail · organization & consistency · adaptability & continuous learning

| Transferable experience | Focus | Years |
|:--|:--|:--|
| **Bisbal Vins** | Administration and processes | 3 |
| **Instal·lacions Cárdenas** | Operations coordination | 1.5 |
| **Can Condom** | Customer service | 2 |
| **Seguritec Costa Brava** | Administrative support | 1 |

<details>
<summary><b>DAW modules and grades</b></summary>
<br>

| Module | Grade |
|:--|:--|
| FP.402 · Sustainability applied to the production system | 9.9 |
| FP.438 · Setting up a company's operating system | 9.7 |
| FP.439 · Database design and programming | 9.7 |
| FP.044 · English B1.1 | 9.6 |
| FP.063 · Graphic design | 9.6 |
| FP.447 · Object-oriented programming with database access | 9.6 |
| FP.437 · Digital skills in vocational training | 9.6 |
| FP.448 · Back-end development with PHP, MVC frameworks and content management | 9.5 |
| FP.450 · Full-stack JavaScript web solutions and web services | 9.4 |
| FP.038 · Programming fundamentals | 9.0 |
| FP.055 · Introduction to databases | 8.9 |
| FP.446 · Object-oriented programming | 8.9 |
| FP.440 · Custom commands for the system | 8.8 |
| FP.054 · Operating system configuration | 8.7 |
| FP.415 · Digitalisation applied to production sectors | 8.2 |
| FP.417 · Employability itinerary I-A: job-search tools | Recognised |
| FP.418 · Employability itinerary I-B: occupational risk prevention | Recognised |
| FP.419 · Employability itinerary II: business and entrepreneurship | Recognised |
| FP.406 · Work-based training phase (internship) | In progress |
| FP.449 · Back-end applications with Java on application servers | In progress |
| FP.451 · Front-end development with advanced frameworks for mobile | In progress |

</details>

## Stack

A green dot marks technologies in the shipped **HotelScout** and **Forja** codebases (runtime, build, tests or CI); the rest are used in coursework and team projects; dimmed ones are still being learned.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/dark/stack.svg">
  <img src="assets/light/stack.svg" width="100%" alt="Technology stack with brand logos in seven groups: languages, front end and mobile, back end, data, delivery and quality, workstation and applied AI. Full list in the text version below.">
</picture>

<details>
<summary><b>Text version</b></summary>
<br>

| Group | Technologies (● in production · ◌ learning) |
|:--|:--|
| **Languages** | Java · TypeScript ● · JavaScript · PHP · SQL · Python ◌ · C ◌ · C++ ◌ |
| **Front end & mobile** | React ● · Angular · React Native · Expo · HTML5 · CSS3 · Tailwind CSS ● · Bootstrap · Vite ● · Three.js ● · Leaflet ● · PWA ● · JavaFX |
| **Back end** | Node.js · Express · GraphQL · Apollo · Socket.io · Spring Boot · Spring Security · Laravel · WordPress |
| **Data** | MySQL · MariaDB · MongoDB · Mongoose · Firebase · Supabase ● · IndexedDB · Dexie ● · Zod ● · JPA · Hibernate · JDBC |
| **Delivery & quality** | Git · GitHub Actions ● · Docker · Cloudflare Pages ● · Vitest ● · Playwright ● · JUnit · Postman · Swagger · Maven |
| **Workstation** | VS Code · IntelliJ IDEA · Visual Studio 2022 · VirtualBox · Hyper-V · Windows · Linux |
| **Applied AI** | Claude · Claude Code · ChatGPT · Codex (OpenAI) · Gemini · DeepSeek · Microsoft Copilot · Suno AI · AI agents |

</details>

## Applied AI

AI is part of my workflow, not a substitute for engineering judgement. In **Forja** the training plan comes from a deterministic, tested rule engine by design; AI stays at the edges: a Q&A assistant that runs a small model on the device (WebLLM), can use Gemini in the cloud and falls back to a curated glossary. Day to day I use Claude, ChatGPT, Codex, DeepSeek, Gemini and Copilot for coding support, research, prompt design and automation, and Suno AI and other media tools for creative work.

<details>
<summary><b>AI areas and workflows</b></summary>
<br>

| Area | Focus |
|:--|:--|
| **Applied AI** | Coding support, structured workflows, and productivity |
| **AI assistants** | Claude, ChatGPT, Codex, DeepSeek, Gemini, and Copilot in learning and development processes |
| **AI agents** | Practical experimentation for automation, task support, reasoning workflows, and process optimization |
| **Media tools** | AI tools for photo editing, video editing, file and document processing |
| **Creative workflows** | AI-assisted music, content creation, and digital media workflows, including tools such as Suno AI |
| **Continuous exploration** | Automation, prompt design, and practical AI integration |

</details>

## Telemetry

Rendered every day by a [GitHub Action](.github/workflows/profile-cards.yml) straight from the GitHub API — no third-party stats services, no trackers.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/telemetry/telemetry-dark.svg">
  <img src="assets/telemetry/telemetry-light.svg" width="100%" alt="Development telemetry, updated daily: contributions and commits in the last 12 months, pull requests, public repositories, languages across all public repositories and the latest pushes.">
</picture>

## Contact

**[erickcollrodriguez@gmail.com](mailto:erickcollrodriguez@gmail.com)** · [Portfolio V2](https://erickcoll.github.io/Portfolio-V2/) · [CV (PDF, Spanish)](cv/Erick-Coll-Rodriguez-CV-ES.pdf) · Girona, Catalunya

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/dark/signature.svg">
  <img src="assets/light/signature.svg" width="100%" alt="Discipline builds consistency. Consistency builds skill. Skill builds value. Building my path through discipline, technology and continuous growth.">
</picture>
