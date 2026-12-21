# businessCard: digital loyalty stamp card

Shops give customers a digital stamp card instead of a paper one. Customers join by scanning the shop's QR code and keep the card as a web page or in Google Wallet. The shop owner stamps it by scanning the card's QR code, gives the reward when it's full, sees their customers and sends offers.

Design: [docs/superpowers/specs/2026-12-21-loyalty-stamp-card-design.md](docs/superpowers/specs/2026-12-21-loyalty-stamp-card-design.md)

A monorepo with a Next.js frontend (`frontend/`) and a NestJS API (`backend/`), backed by MongoDB.

## Prerequisites

- Node 24 or newer
- Docker Desktop, running

## Quick start

```bash
npm install
cp backend/.env.example backend/.env
npm run dev
```

`npm run dev` starts MongoDB in Docker, then runs the API and the web app side by side. Press Ctrl+C to stop both apps. MongoDB keeps running; stop it with `docker compose stop`.

| What    | Where                                                                    |
| ------- | ------------------------------------------------------------------------ |
| Web     | http://localhost:3003 (log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`)     |
| API     | http://localhost:3004, also reachable through the web app at `/api/*`    |
| MongoDB | `mongodb://127.0.0.1:27018/businesscard` (Docker container `businessCard`) |

Without Gmail settings, emails are printed in the API's console instead of sent. Without Google Wallet settings, the wallet button is hidden.

## Pages

| Path                  | Who      | What                                                      |
| --------------------- | -------- | --------------------------------------------------------- |
| `/login`              | admin, owners | One login page; admin goes to `/admin`, owners to `/owner` |
| `/admin`              | admin    | Create and edit shops, print each shop's join QR          |
| `/owner`              | owner    | Scan a card or search by phone/email; stamp, give reward, undo |
| `/owner/customers`    | owner    | Customer list, this month's numbers, history per customer |
| `/owner/offers`       | owner    | Send offers by email and Google Wallet                    |
| `/join/<shopId>`      | customer | Where the shop's join QR leads                            |
| `/card/<token>`       | customer | The customer's card: stamps, QR, wallet button            |
| `/impressum`, `/datenschutz` | everyone | Legal pages: **fill in your own text** in `frontend/src/app/` |

## Scripts

Run these from the repo root:

| Script           | Does                                                  |
| ---------------- | ----------------------------------------------------- |
| `npm run dev`    | Starts MongoDB, the API (watch mode) and the web app  |
| `npm run build`  | Builds both apps                                      |
| `npm run lint`   | Runs ESLint on the frontend and oxlint on the backend |
| `npm run format` | Formats the repo with Prettier                        |

## Configuration (API, `backend/.env`)

| Variable                  | Needed | What |
| ------------------------- | ------ | ---- |
| `MONGODB_URI`             | yes    | MongoDB connection string |
| `APP_URL`                 | yes    | Public URL of the web app; goes into QR codes, card links and emails |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | yes | The platform admin login |
| `PORT`                    | no     | Default 3004 |
| `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | for email | Gmail address and an [app password](https://support.google.com/accounts/answer/185833) |
| `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_SA_JSON` | for Google Wallet | Issuer ID and the service account key JSON (one line) |

The web app reads `API_URL` (default `http://localhost:3004`): where `/api/*` is forwarded.

## Deployment (all free plans)

1. **MongoDB Atlas:** create a free M0 cluster in **Frankfurt (eu-central-1)**. Allow network access from anywhere (Render free has no fixed IPs) and copy the connection string.
2. **Render (API):** New → Blueprint → this repo. `render.yaml` sets up a free web service in Frankfurt. Fill in the env vars; `APP_URL` is your Vercel address.
3. **Vercel (web):** import the repo, set **Root Directory** to `frontend`, and set `API_URL` to the Render address (e.g. `https://businesscard-api.onrender.com`).
4. **Google Wallet:** apply for an issuer account in the [Google Pay & Wallet Console](https://pay.google.com/business/console), create a service account in Google Cloud with the Wallet API enabled, add it as a user in the console, and put its key in `GOOGLE_WALLET_SA_JSON`. Until Google approves your account, passes show "[TEST ONLY]".
5. **Gmail:** use a dedicated account with 2-step verification and an app password.

Notes:

- Printed join QRs carry the `*.vercel.app` address. Moving to your own domain later means reprinting them; keep a redirect from the old address.
- Vercel's free Hobby plan is for non-commercial use. Check its terms before charging shops.
- Render's free API sleeps when idle. The owner app wakes it on open; the first request can still take up to a minute.
- Before launch you need a data processing agreement (AVV) with each shop, plus a real Impressum and privacy policy.
