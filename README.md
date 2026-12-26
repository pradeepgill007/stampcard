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
| Web     | http://localhost:3003 (log in at `/login` with `ADMIN_EMAIL` / `ADMIN_PASSWORD`) |
| API     | http://localhost:3004, also reachable through the web app at `/api/*`    |
| MongoDB | `mongodb://127.0.0.1:27018/businesscard` (Docker container `businessCard`) |

Without Gmail settings, emails are printed in the API's console instead of sent. Without Google Wallet settings, the wallet button is hidden.

## Pages

| Path                  | Who      | What                                                      |
| --------------------- | -------- | --------------------------------------------------------- |
| `/`                   | shop owners | Homepage in German and English. WhatsApp number, price and VAT wording are in `frontend/src/lib/company.ts`, its code in `frontend/src/home/`, its pictures in `frontend/public/home/` |
| `/login`              | admin, owners | One login page; admin goes to `/admin`, owners to `/owner` |
| `/admin`              | admin    | Create and edit shops, print each shop's join QR          |
| `/admin/shops/<id>/support` | admin | Find a customer; correct stamps, resend the link, merge, delete; owner's view and password reset |
| `/owner`              | owner    | Scan a card or search by phone/email; stamp, give reward, undo |
| `/owner/customers`    | owner    | Customer list, search by card number, phone or email, history per customer |
| `/owner/offers`       | owner    | Send offers by email and Google Wallet                    |
| `/owner/settings`     | owner    | Settings (the gear): change the password                  |
| `/join/<shopId>`      | customer | Where the shop's join QR leads: a card without details, or create account |
| `/card/<token>`       | customer | The customer's card: stamps, QR, wallet button            |
| `/impressum`, `/datenschutz`, `/agb` | everyone | Legal pages: **fill in your own text** in `frontend/src/app/` |

## Scripts

Run these from the repo root:

| Script           | Does                                                  |
| ---------------- | ----------------------------------------------------- |
| `npm run dev`    | Starts MongoDB, the API (watch mode) and the web app  |
| `npm run build`  | Builds both apps                                      |
| `npm run lint`   | Runs ESLint on the frontend and oxlint on the backend |
| `npm run format` | Formats the repo with Prettier                        |
