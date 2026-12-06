# Hostinger Node.js Deployment Guide

This guide covers deploying this Express + Vite full-stack application to **Hostinger Node.js Web Hosting** using either the **prebuilt deployment ZIP** (`creovento-hostinger-prebuilt.zip`) or a **source-only** export (such as Git or AI Studio's source download).

---

## Hostinger Panel Configuration

Configure the Node.js application in Hostinger hPanel with the following settings:

| Setting | Value |
| --- | --- |
| **Framework / Preset** | `Express` |
| **Node.js Version** | `Node 24.x` (`>=24.12.0 <25`) |
| **Application Root** | `./` |
| **Package Manager** | `npm` |
| **Entry File** | `server.js` |
| **Start Command** | `npm start` (runs `node server.js`) |

---

## Option A — Prebuilt Deployment ZIP (`creovento-hostinger-prebuilt.zip`)

Use this option when deploying the generated `creovento-hostinger-prebuilt.zip` archive, which already contains the compiled frontend (`dist/`) and bundled backend (`server.bundle.mjs`) alongside `server.js`, `package.json`, `package-lock.json`, `firebase-applet-config.json`, `public/`, and source files needed for future rebuilds.

- **Build Command:** *(leave blank)*
- **Output Directory:** *(leave blank)*
- **Entry File:** `server.js`
- **Install step:** Hostinger runs `npm install` / `npm ci` using `package.json` and `package-lock.json`, then launches `server.js` (which sets `NODE_ENV=production` and imports `./server.bundle.mjs`).

> **Archive exclusions:** `node_modules/`, private `.env*` files (only `.env.example` is included), `.reachwick-data/`, and `.aistudio/` internal artifacts are excluded from the prebuilt archive.

---

## Option B — Source-Only Export (Git or AI Studio Source Download)

If your uploaded archive or Git repository is **source-only** (does not include precompiled `dist/` and `server.bundle.mjs`):

- **Label:** Source-only deployment — `npm run build` **must** run before `npm start`.
- **Build Command:** `npm run build`
  - Runs `vite build` (outputs `dist/`) and `esbuild server.ts --bundle --platform=node --format=esm --target=node24 --packages=external --outfile=server.bundle.mjs`.
- **Start Command:** `npm start` (runs `node server.js`).
- **Entry File:** `server.js`

---

## Environment Variables

Configure runtime secrets in Hostinger's Environment Variables panel (do **not** commit private `.env` files):

### Build-Time Variables (Required before `npm run build`)
- **`VITE_GOOGLE_MAPS_API_KEY`**: Must be available **at build time** whenever Vite compiles the frontend (`vite build`) so Google Maps features embed the public browser key cleanly. If you change this value, re-run `npm run build` (and regenerate `dist/`).

### Runtime Server Variables
- **`PORT`**: Provided automatically by Hostinger (the server binds to `0.0.0.0` on `process.env.PORT` with local fallback `3000`).
- **`GEMINI_API_KEY`**: Required for Gemini AI features and the `/api/live-voice` WebSocket assistant. Gemini clients are initialized lazily and cached on first use; the homepage and non-AI APIs still start and run normally if `GEMINI_API_KEY` is omitted.
- **`APP_URL`**: Your live production domain URL (e.g., `https://yourdomain.com`).
- **Optional SMTP / Provider Keys**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `OPENAI_API_KEY`, `AI_INTEGRATIONS_MASTER_KEY`, and any configured OAuth credentials (see `.env.example`).

---

## Local Verification Commands

```bash
npm install
npm run build
PORT=4044 npm start
```

Verify the production bundle:
- `GET /` → `200 OK`
- `GET /contact` → `200 OK` (Express SPA fallback)
- `GET /assets/<built>.css` & `GET /assets/<built>.js` → `200 OK`
- `GET /api/bookings/availability` → `200 OK`
- `GET /api/integrations/status` (without auth token) → `401 Unauthorized`
- `GET /api/health` → `200 OK`
