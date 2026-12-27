# DSADeck

**Decode Algorithms. Master Every Sheet.**

DSADeck is a full-stack DSA (Data Structures & Algorithms) sheet tracker designed to help developers systematically prepare for coding interviews. It bundles 6 popular curated sheets with interactive progress tracking, personal solution notes, analytics, activity heatmaps, and LeetCode profile syncing.

---

## Features

- **Curated DSA Sheets** — Track progress across 6 built-in sheets:
  - Kunal Kushwaha DSA
  - Striver 180
  - NeetCode 150
  - Blind 75
  - Love Babbar 450
  - Apna College 375
- **Progress & Notes Workspace** — Mark questions as solved/attempted, save personal solution notes, and manage progress per sheet.
- **Analytics & Insights** — Interactive activity heatmap, topic mastery rings, velocity chart, and milestone tracking.
- **LeetCode Integration** — Link and unlink your LeetCode username and sync solved problems directly into your tracker.
- **Authentication** — Email/password registration & login with JWT access/refresh tokens, password reset flow, and Google Sign-In.
- **Modern UX** — Dark/light theme toggle, command palette, responsive layout, and smooth animations (GSAP, Anime.js, Lenis).
- **Security & Performance** — Helmet, CORS allowlist, gzip compression, rate limiting on auth routes, Zod request validation, and in-memory catalog caching.

---

## Tech Stack

### Frontend
- **React 19** + **Vite 6**
- **Lucide React** (icons)
- **GSAP**, **Anime.js**, **Lenis** (animations & smooth scrolling)
- Vanilla CSS with design tokens (`dark` / `light` themes)

### Backend
- **Node.js** (ES Modules) + **Express 5**
- **MongoDB** + **Mongoose 9**
- **JWT** (`jsonwebtoken`) & **bcryptjs**
- **Google Auth Library** (`google-auth-library`)
- **Zod 4** (schema validation)
- **Helmet**, **CORS**, **Compression**, **express-rate-limit**

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/          # Database connection
│   │   ├── data/            # Curated DSA sheet JSON datasets
│   │   ├── middleware/      # Auth, validation, error handling
│   │   ├── models/          # Mongoose schemas (User, Sheet, Question, Progress, DailyActivity)
│   │   ├── modules/         # Feature routes & controllers (auth, sheets, progress, analytics, integrations)
│   │   ├── scripts/         # Database seed script
│   │   ├── utils/           # JWT, catalog cache, LeetCode helpers
│   │   ├── app.js           # Express app setup
│   │   └── server.js        # Entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/      # Heatmap, charts, modals, command palette, workspace
│   │   ├── data/            # Sheet metadata
│   │   ├── pages/           # Home, Auth, SheetDetail pages
│   │   ├── styles/          # Tokens & global styles
│   │   ├── utils/           # API client & helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** v18+
- **MongoDB** (local instance or MongoDB Atlas)
- *(Optional)* Google OAuth 2.0 Client ID for Google Sign-In

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd "dsa application"
```

### 2. Setup Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB URI, JWT secrets, client URL, and optional Google Client ID:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/dsadeck
JWT_ACCESS_SECRET=your_access_secret_here
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_refresh_secret_here
JWT_REFRESH_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your_google_client_id_here
```

Seed the database with the curated DSA sheets:

```bash
npm run seed
```

Start the backend dev server:

```bash
npm run dev
```

The API runs on `http://localhost:5000` (health check at `GET /health`).

### 3. Setup Frontend

Open a new terminal:

```bash
cd frontend
npm install
cp .env.example .env
```

Edit `frontend/.env`:

```env
VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
```

Start the frontend dev server:

```bash
npm run dev
```

The app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

### 4. Production Build

```bash
cd frontend
npm run build
npm run preview
```

```bash
cd backend
npm start
```

---

## API Reference

All endpoints are prefixed with `/api/v1` (except `/health`).

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/health` | No | Server health check |
| `POST` | `/auth/register` | No | Register a new user |
| `POST` | `/auth/login` | No | Log in with email & password |
| `POST` | `/auth/google` | No | Sign in with Google OAuth |
| `POST` | `/auth/forgot-password` | No | Request password reset |
| `POST` | `/auth/reset-password` | No | Reset password |
| `POST` | `/auth/refresh` | No | Refresh access token |
| `POST` | `/auth/logout` | Yes | Log out current user |
| `GET` | `/auth/me` | Yes | Get authenticated user profile |
| `GET` | `/sheets` | Yes | List all curated DSA sheets |
| `GET` | `/sheets/:slug` | Yes | Get a sheet and its questions |
| `PATCH` | `/progress/:questionId` | Yes | Update progress / notes for a question |
| `GET` | `/analytics/heatmap` | Yes | Get daily activity heatmap data |
| `GET` | `/analytics/summary` | Yes | Get progress summary & stats |
| `PATCH` | `/integrations/leetcode` | Yes | Link LeetCode account |
| `DELETE` | `/integrations/leetcode` | Yes | Unlink LeetCode account |
| `POST` | `/integrations/leetcode/sync` | Yes | Sync solved problems from LeetCode |

---

## License

This project is licensed under the ISC License.
