# DSADeck

**Decode Algorithms. Master Every Sheet.**

[![Live Site](https://img.shields.io/badge/Live-dsadeck--nu.vercel.app-0f172a?style=flat-square&logo=vercel)](https://dsadeck-nu.vercel.app/)
[![GitHub Repository](https://img.shields.io/badge/GitHub-Aryan--Patel--CSE%2Fdsadeck-181717?style=flat-square&logo=github)](https://github.com/Aryan-Patel-CSE/dsadeck)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Aryan%20Patel-0A66C2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/aryan-patel-470931430/)
[![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-61DAFB?style=flat-square&logo=react&logoColor=000)](https://react.dev)
[![Backend](https://img.shields.io/badge/Backend-Express%205%20%2B%20MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=fff)](https://expressjs.com)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue?style=flat-square)](https://opensource.org/licenses/ISC)

**DSADeck** is a full-stack Data Structures & Algorithms (DSA) sheet tracker and interview-preparation workspace. It brings **6 curated, community-trusted DSA sheets (1,665 problems)** into a single calm, distraction-free interface with personal solution notes, LeetCode syncing, consistency heatmaps, topic mastery analytics, and shareable progress cards.

---

## Quick Links

- **Live App:** [dsadeck-nu.vercel.app](https://dsadeck-nu.vercel.app/)
- **Source Code:** [github.com/Aryan-Patel-CSE/dsadeck](https://github.com/Aryan-Patel-CSE/dsadeck)
- **GitHub Profile:** [github.com/Aryan-Patel-CSE](https://github.com/Aryan-Patel-CSE)
- **LinkedIn:** [Aryan Patel](https://www.linkedin.com/in/aryan-patel-470931430/)
- **Report Issues / Feedback:** [GitHub Issues](https://github.com/Aryan-Patel-CSE/dsadeck/issues)
- **Contact:** [aryanpatel291108@gmail.com](mailto:aryanpatel291108@gmail.com)
- **Codebase Shortcuts:** [Frontend App](./frontend/) · [Backend API](./backend/) · [Sheet Datasets](./backend/src/data/) · [Express App](./backend/src/app.js)

### Sections

1. [Why Use DSADeck?](#why-use-dsadeck)
2. [Key Benefits](#key-benefits)
3. [Curated Sheets Included](#curated-sheets-included)
4. [Core Capabilities](#core-capabilities)
5. [Design & Craft Standards](#design--craft-standards)
6. [Keyboard Shortcuts](#keyboard-shortcuts)
7. [Tech Stack & Why It Was Chosen](#tech-stack--why-it-was-chosen)
8. [Architecture & Performance Highlights](#architecture--performance-highlights)
9. [API Surface](#api-surface)
10. [Project Layout](#project-layout)
11. [License](#license)

---

## Why Use DSADeck?

Preparing for technical interviews usually means juggling spreadsheets, browser bookmarks, scattered Notion docs, and multiple tabs across [LeetCode](https://leetcode.com) and [GeeksforGeeks](https://www.geeksforgeeks.org). That fragmentation kills momentum—you lose track of what you actually solved, forget key patterns before interviews, and struggle to stay consistent.

**DSADeck solves this by turning multiple DSA roadmaps into one unified mastery workspace.** It is built for:

- **Students & Bootcamp Learners** building strong DSA fundamentals systematically from Arrays and Binary Search up to Trees, Graphs, and Dynamic Programming.
- **Job Seekers & Interview Candidates** working through high-yield revision lists (like Blind 75, NeetCode 150, or Striver 180) before online assessments and technical screens.
- **Practicing Engineers** sharpening problem-solving patterns, maintaining daily coding streaks, and keeping concise personal notes for rapid pre-interview review.

---

## Key Benefits

| Benefit | What You Gain |
| :--- | :--- |
| **One Hub, Zero Context Switching** | Track 6 canonical DSA sheets side by side without bouncing between spreadsheets, bookmarks, or PDFs. |
| **Consistent Daily Habits** | A 52-week GitHub-style activity heatmap, live streak counter, and streak safeguard reminders encourage steady daily progress over last-minute cramming. |
| **Smarter Revision & Pattern Recall** | Attach personal solution notes, intuition, and complexity reminders directly to any problem so revising before an interview takes minutes, not hours. |
| **Honest, Visual Analytics** | Topic mastery concentric rings and a weekly solving velocity chart instantly expose weak areas (e.g., DP or Graphs) before interview day. |
| **Automated LeetCode Sync** | Link your [LeetCode](https://leetcode.com) username to automatically pull and sync solved problems into your tracker—eliminating manual bookkeeping. |
| **Shareable Proof of Progress** | Generate clean, shareable progress cards directly from the workspace to share milestones with peers, mentors, or on social profiles. |
| **Fast Keyboard-First Flow** | Jump across sheets, problems, filters, and actions quickly with the built-in command palette, search, and topic/difficulty filters. |
| **Comfortable Day & Night Study** | First-class light and dark modes, accessible contrast, and smooth micro-interactions keep long study sessions comfortable on any screen. |
| **Explore Instantly, Sync Securely** | Works right away with preview/demo data stored locally if unauthenticated, and persists seamlessly to the cloud once signed in. |

---

## Curated Sheets Included

All datasets live in [`backend/src/data/`](./backend/src/data/) and are served through a cached catalog layer for fast loading:

| Sheet | Problems | Best For | Dataset |
| :--- | :---: | :--- | :--- |
| **Kunal Kushwaha DSA** | 447 | Structured foundation-to-advanced topic assignments | [`kunal-kushwaha-questions.json`](./backend/src/data/kunal-kushwaha-questions.json) |
| **Love Babbar 450** | 442 | Comprehensive end-to-end interview syllabus | [`love-babbar-450-questions.json`](./backend/src/data/love-babbar-450-questions.json) |
| **Apna College 375** | 371 | Full interview track across 16 core DSA topics | [`apna-college-375-questions.json`](./backend/src/data/apna-college-375-questions.json) |
| **Striver 180** | 180 | Pattern-first roadmap across key interview categories | [`striver-180-questions.json`](./backend/src/data/striver-180-questions.json) |
| **NeetCode 150** | 150 | High-signal classic patterns for focused revision | [`neetcode-150-questions.json`](./backend/src/data/neetcode-150-questions.json) |
| **Blind 75** | 75 | Fast-track essentials before technical screens | [`blind-75-questions.json`](./backend/src/data/blind-75-questions.json) |
| **Total** | **1,665** | Complete multi-sheet interview prep coverage | |

---

## Core Capabilities

- **Interactive Problem Workspace** — Symmetric spring-like topic accordions (auto-expanding the first unsolved topic), solve/attempt toggles with **Undo** safety on Revisit items, company tags, difficulty badges (`EASY`, `MEDIUM`, `HARD`), direct links to [LeetCode](https://leetcode.com) / [GeeksforGeeks](https://www.geeksforgeeks.org), and a **Pick weakest topic** selector that highlights the lowest-completion category.
- **Structured Notes & Revision View** — Slide-over drawer separating *Intuition / Approach* (prose font), *Time & Space Complexity* (monospace), *Edge Cases*, and *Code Snippet*, complete with a clean read-only `Revision view`, pinned header/footer, `Ctrl/Cmd+S` save shortcut, and unsaved-changes guard.
- **Spaced-Repetition Revisit Queue** — Flag tough problems for 3-, 7-, or 14-day review intervals (stored locally per device) with quick status undo.
- **Built-in Interview Timer** — 25- or 45-minute floating session timer with pause/resume, reset, and a centered replacement confirmation dialog.
- **Analytics & Insights** — 52-week daily activity heatmap (auto-scrolled to the latest month on mobile with roving-tabindex keyboard arrows), interactive concentric topic mastery rings with hover/focus cross-highlighting, weekly velocity spline chart with Y-axis scale ticks, and milestone tracking.
- **LeetCode Integration** — Link, unlink, and sync solved problems directly from a public LeetCode profile with inline recovery hints.
- **Flexible Authentication** — Email/password signup & login with inline validation, JWT access/refresh tokens, password reset flow, and one-click Google Sign-In.
- **Authored Motion & Polish** — SVG emblem pre-loader, interactive pointer-reactive graph canvas hero, symmetric accordion/menu transitions, check-draw + cobalt burst feedback, dual-theme morph, geometry-matched loading skeletons, custom 404, and React ErrorBoundary recovery.

---

## Design & Craft Standards

Full visual, typographic, and interaction specifications live in [`DESIGN.md`](./DESIGN.md) and [`PRODUCT.md`](./PRODUCT.md).

- **Restrained Single-Accent Palette:** Precision Cobalt (`#2656C4` light / `#5B8DEF` dark) on cool mineral paper / midnight obsidian surfaces; all 26 core light/dark token pairs meet **WCAG AA (≥4.5:1)** contrast.
- **Intentional Typography:** **Bricolage Grotesque** for display headlines, **Manrope** for UI/body prose, and **JetBrains Mono** strictly for tabular counts, complexity notation, dates, and code snippets.
- **Unified Geometry:** Single `6px` border-radius token (`--radius`) across interactive controls, cards, inputs, and drawers (micro exceptions only for `999px` dots, `4px` keycaps, and `3px` square swatches).
- **Accessible, Reduced-Motion-Safe:** Ref-stabilized focus trapping on dialogs/drawers, `inert` collapsed accordions, `36×36px` icon tap targets, soft focus rings (`box-shadow: 0 0 0 3px var(--accent-soft)`), and `@media (prefers-reduced-motion: reduce)` fallbacks across CSS and JS.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl/Cmd + K` | Open Command Palette (sheets, loaded problems, theme, LeetCode sync) |
| `/` | Focus problem search inside the active sheet |
| `?` | Toggle the workspace shortcuts guide |
| `Ctrl/Cmd + S` | Save & close the active Note drawer (Edit mode) |
| `Esc` | Close active dialog, drawer, or menu |
| `← ↑ → ↓` | Navigate days inside the 52-week activity heatmap |

---

## Tech Stack & Why It Was Chosen

### Frontend (`frontend/`)

| Technology | Why It Is Used |
| :--- | :--- |
| [React 19](https://react.dev) | Component-driven UI architecture with clean state management and responsive, predictable updates across analytics, sheets, and modals. |
| [Vite 6](https://vite.dev) | Near-instant hot module replacement during development and fast, lightweight static production bundles ideal for modern CDN hosting. |
| [Lucide React](https://lucide.dev) | Crisp, consistent single-stroke vector iconography that scales cleanly across dark/light themes without relying on emojis. |
| [Anime.js 4](https://animejs.com) | Precision SVG choreography for emblem path traces, checkbox draw animations, concentric mastery ring sweeps, and topic-completion bursts. |
| [GSAP 3](https://gsap.com) | Smooth, hardware-accelerated scroll-triggered timelines and entrance sequences. |
| [Lenis](https://lenis.darkroom.engineering) | Fluid, weighted smooth scrolling that pairs naturally with the opening scroll-driven visual experience. |
| Vanilla CSS + Design Tokens | Full control over custom dual-theme (`light`/`dark`) color tokens, typography, and layout with zero unnecessary CSS framework bloat. |

### Backend (`backend/`)

| Technology | Why It Is Used |
| :--- | :--- |
| [Node.js](https://nodejs.org) (ES Modules) | Unified JavaScript ecosystem across frontend and backend, non-blocking I/O, and native ESM support. |
| [Express 5](https://expressjs.com) | Minimal, battle-tested REST framework with clean middleware composition and modular route controllers. |
| [MongoDB](https://www.mongodb.com) + [Mongoose 9](https://mongoosejs.com) | Flexible document model that maps naturally to sheets, questions, per-user progress notes, and daily activity logs, paired with strict schema validation and global connection caching for serverless efficiency. |
| [Zod 4](https://zod.dev) | Fast, declarative request payload validation at API boundaries to reject malformed inputs early. |
| [JSON Web Tokens](https://jwt.io) (`jsonwebtoken`) | Stateless, scalable authentication using short-lived access tokens and refresh tokens. |
| [bcryptjs](https://github.com/dcodeIO/bcrypt.js) | Industry-standard password hashing to protect user credentials at rest. |
| [Google Auth Library](https://github.com/googleapis/google-auth-library-nodejs) | Secure server-side verification of Google OAuth 2.0 ID tokens for frictionless Google Sign-In. |
| [Helmet](https://helmetjs.github.io) | Sets secure HTTP headers automatically (with cross-origin opener policy tuned for Google Sign-In popups). |
| [CORS](https://github.com/expressjs/cors) | Enforces an explicit origin allowlist with credentials support and cached preflight responses (`maxAge: 86400`). |
| [Compression](https://github.com/expressjs/compression) | Gzip-compresses API JSON payloads, significantly shrinking large sheet responses over the network. |
| [express-rate-limit](https://express-rate-limit.github.io/express-rate-limit/) | Protects authentication routes against brute-force and abuse traffic. |

### Hosting & Deployment

| Platform | Role & Why |
| :--- | :--- |
| [Vercel](https://vercel.com) (Frontend) | Zero-config static hosting with SPA rewrites ([`frontend/vercel.json`](./frontend/vercel.json)) and global edge delivery for fast page loads. |
| [Vercel](https://vercel.com) (Serverless API) | Serverless Express deployment pinned to `bom1` ([`backend/vercel.json`](./backend/vercel.json)) for low latency near users, paired with lightweight health/preflight handling. |
| [MongoDB Atlas](https://www.mongodb.com/atlas) | Managed cloud database offering reliable uptime, automatic scaling, and seamless connection from serverless functions. |

---

## Architecture & Performance Highlights

- **Serverless-Ready DB Caching:** Global Mongoose connection caching reuses active connections across warm serverless invocations.
- **Fast Cold Paths:** `OPTIONS` preflight requests and `GET /health` skip database connections entirely, and CORS preflights are cached for 24 hours.
- **Catalog Caching & Compression:** In-memory catalog caching combined with gzip response compression keeps multi-hundred-problem sheet loads snappy.
- **Hardened API Boundaries:** Helmet headers, strict CORS allowlists, Zod schema validation, and auth rate limiting protect every entry point.
- **Graceful Degradation:** When unauthenticated or offline, the frontend falls back to clearly labeled preview data synced to `localStorage` with clear recovery actions.

---

## API Surface

All application endpoints are mounted under `/api/v1` (except `/health`) in [`backend/src/app.js`](./backend/src/app.js):

| Group | Base Path | Responsibilities |
| :--- | :--- | :--- |
| **Health** | `/health` | Lightweight server liveness check (no DB hit) |
| **Auth** | `/api/v1/auth` | Register, login, Google OAuth, password reset, token refresh, logout, profile (`me`) |
| **Sheets** | `/api/v1/sheets` | List all curated sheets and fetch questions by sheet slug |
| **Progress** | `/api/v1/progress/:questionId` | Save solve/attempt status and personal solution notes |
| **Analytics** | `/api/v1/analytics` | Daily activity heatmap and overall progress summary |
| **Integrations** | `/api/v1/integrations/leetcode` | Link, unlink, and sync solved problems from LeetCode |

---

## Project Layout

```text
.
├── backend/                  # Express 5 + MongoDB REST API (Vercel Serverless ready)
│   ├── src/
│   │   ├── config/           # Database connection & caching
│   │   ├── data/             # 6 curated DSA sheet JSON datasets (1,665 questions)
│   │   ├── middleware/       # Auth, Zod validation, error handling
│   │   ├── models/           # Mongoose schemas (User, Sheet, Question, Progress, DailyActivity)
│   │   ├── modules/          # Feature routes & controllers (auth, sheets, progress, analytics, integrations)
│   │   ├── scripts/          # Database seeding script
│   │   ├── utils/            # JWT, catalog cache, LeetCode helpers
│   │   ├── app.js            # Express app & middleware pipeline
│   │   └── server.js         # Entry point
│   └── vercel.json           # Serverless config (region: bom1)
├── frontend/                 # React 19 + Vite 6 single-page application
│   ├── src/
│   │   ├── components/       # Heatmap, mastery rings, velocity chart, modals, command palette, workspace
│   │   ├── data/             # Client preview metadata
│   │   ├── pages/            # Home, Auth, SheetDetail views
│   │   ├── styles/           # Design tokens & dual-theme global styles
│   │   ├── utils/            # API client & animation helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── vercel.json           # SPA rewrite config
├── DESIGN.md                 # Visual & interaction design specification
├── PRODUCT.md                # Product scope, positioning, and principles
└── README.md
```

---

## License

This project is licensed under the [ISC License](https://opensource.org/licenses/ISC).

---

<p align="center">
  Built with focus by <strong>Aryan Patel</strong> for developers preparing to ace technical interviews.<br />
  <a href="https://dsadeck-nu.vercel.app/">Live App</a> ·
  <a href="https://github.com/Aryan-Patel-CSE">GitHub</a> ·
  <a href="https://www.linkedin.com/in/aryan-patel-470931430/">LinkedIn</a> ·
  <a href="mailto:aryanpatel291108@gmail.com">aryanpatel291108@gmail.com</a>
</p>
