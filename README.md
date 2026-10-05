# KZN Fasteners & Fabrics

E-commerce platform for **KZN Fasteners & Fabrics**, an upholstery supplier in Durban: an online shop, quote requests, order tracking and an admin back office.

Monorepo with a **React** frontend and a **Node.js / Express + MySQL** backend.

- **Live site:** https://kzn-fasteners.onrender.com
- **API:** https://kzn-fasteners-api.onrender.com (health check: `/api/health`)
- **Repo:** https://github.com/Fabric-Solutions-WIL/KZN-Fastners-and-Fabrics

> The free Render API sleeps after 15 idle minutes. The first request after that can take up to a minute; the site shows a "waking up" notice after 5 seconds.

---

## Contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Getting started (local)](#getting-started-local)
5. [Environment variables](#environment-variables)
6. [Scripts](#scripts)
7. [Testing and CI](#testing-and-ci)
8. [Deployment (Render + Aiven)](#deployment-render--aiven)
9. [Integrations: Yoco, Cloudinary, Google Analytics](#integrations)
10. [Admin guide](#admin-guide)
11. [Security and privacy](#security-and-privacy)
12. [Troubleshooting](#troubleshooting)
13. [Branching workflow](#branching-workflow)
14. [Sprint history](#sprint-history)
15. [References](#references)

---

## Features

### Customers

| Feature | Page | API |
| --- | --- | --- |
| Browse, search, filter and sort products | `/products` | `GET /api/products` |
| Product page with **colour picker** (photo and stock follow the colour) | `/products/:id` | `GET /api/products/:id` |
| Cart (one line per product + colour) | `/cart` | – (stored in the browser) |
| Checkout and payment with **Yoco** | `/checkout`, `/checkout/success` | `POST /api/orders` |
| Quote request on the website or via **WhatsApp** | `/quote`, `/quote/success` | `POST /api/quotes` |
| Order tracking (order number **and** email) | `/track-order` | `POST /api/orders/track` |
| Terms & Conditions, Privacy Policy | `/terms`, `/privacy` | – |
| 404 page for unknown links | any unknown URL | – |

### Admin (`/admin/...`)

| Feature | Page | API |
| --- | --- | --- |
| Dashboard (stats, recent orders) | `/admin/dashboard` | `GET /api/admin/stats`, `GET /api/admin/orders` |
| Products: add/edit/delete, **photo upload**, **colours** | `/admin/products` | `POST/PUT/DELETE /api/products`, `GET /api/categories` |
| Orders: filter, search, update status | `/admin/orders` | `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status` |
| Quotes: price, mark sent, convert to order | `/admin/quotes` | `GET /api/admin/quotes`, `PATCH …/:id/price`, `PATCH …/:id/sent`, `POST …/:id/convert` |
| Inventory: audited stock changes (per colour) | `/admin/inventory` | `GET /api/admin/inventory`, `PATCH …/:productId`, `GET …/:productId/audit` |
| Payment reconciliation (Yoco vs orders) | `/admin/payments` | `GET /api/admin/payments/reconciliation` |

- **Phones and tablets:** the admin works there too, using a slide-out menu (☰).
- **Signed in as admin:** the store shows a bar with **Dashboard** and **Logout**.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, lucide-react |
| Backend | Node.js 20, Express 5, Sequelize 6 (+ sequelize-cli migrations) |
| Database | MySQL 8 (Docker locally, **Aiven** in production) |
| Payments | Yoco Checkout API + signed webhooks |
| Images | Cloudinary (via Multer uploads) |
| Analytics | Google Analytics 4 (only after cookie consent) |
| Auth | JWT in an httpOnly, SameSite=Strict cookie; bcrypt passwords |
| Security | Helmet, CORS allowlist, express-rate-limit, input validation |
| Tests | Jest + Supertest (backend), Vitest + React Testing Library (frontend) |
| CI | GitHub Actions (lint, tests, build, dependency audit) |
| Hosting | Render (API web service + static site) |
| Lint / format | ESLint (flat config) + Prettier |

---

## Project structure

```
.
├── backend/
│   ├── scripts/            # admin password, Yoco webhook registration, smoke test
│   └── src/
│       ├── config/         # Sequelize + Cloudinary config
│       ├── controllers/    # route handlers
│       ├── middleware/     # auth, roles, validation, uploads, rate limits, errors
│       ├── migrations/     # database schema (run with npm run db:migrate)
│       ├── models/         # Sequelize models (incl. ProductVariant = colours)
│       ├── routes/         # /api routes
│       ├── seeders/        # categories + demo data + demo admin
│       ├── services/       # Yoco, Cloudinary, stock, colours, order status
│       └── __tests__/      # Jest + Supertest
├── frontend/
│   ├── public/             # robots.txt, logo, favicons
│   └── src/
│       ├── api/            # API clients
│       ├── components/     # Header, Footer, AdminLayout, CookieConsent, ...
│       ├── context/        # CartContext, AdminAuthContext
│       ├── lib/            # analytics, cart helpers, site config, quote links
│       └── pages/          # store + admin pages (tests in __tests__/)
├── qa/                     # Sprint 4 QA checklist + k6 load test
├── .github/workflows/ci.yml
├── docker-compose.yml      # local MySQL on port 3307
└── render.yaml             # Render API blueprint
```

---

## Getting started (local)

You need **Node.js 20+**, **npm** and **Docker** (or a local MySQL 8).

### 1. Database

```bash
docker compose up -d mysql        # MySQL 8 on localhost:3307
```

Without Docker: create a database, then put its name, port and password in `backend/.env`.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env       # PowerShell: Copy-Item .env.example .env
npm run db:migrate         # create/upgrade all tables
npm run db:seed            # categories, demo products, demo admin
npm run dev                # http://localhost:4000
```

Check it's running: `curl http://localhost:4000/api/health` should return `{"status":"ok","service":"kzn-fasteners-api"}`.

### 3. Frontend (second terminal)

```bash
cd frontend
npm install
npm run dev                # http://localhost:5173
```

- **API calls:** the dev server forwards `/api` and `/sitemap.xml` to `localhost:4000`, so no frontend `.env` is needed.
- **Demo admin:** log in at `/admin/login` with `admin.demo@kznfasteners.local` / `d4pgnFwASQpGZPjuNK4Z`. 

### 4. End-to-end smoke test (optional)

With the API running:

```bash
cd backend && npm run test:features
```

It tests login, the quote flow (create → price → send → convert), order tracking, inventory audit and payment mismatch detection.

---

## Environment variables

Never commit `.env` files; `.gitignore` blocks them. Use the `.env.example` files as templates.

### Backend (`backend/.env` locally, Render **API service** → Environment in production)

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (local default `4000`) |
| `NODE_ENV` | `development` locally, `production` on Render (turns on SSL for Aiven) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | MySQL connection |
| `JWT_SECRET` | Long random string used to sign admin logins |
| `CORS_ORIGINS` | Comma-separated website URLs allowed to call the API |
| `FRONTEND_URL` | Website URL. Yoco sends customers back here after paying |
| `SITE_URL` | Optional; base URL for `sitemap.xml` (defaults to `FRONTEND_URL`) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Product photo uploads |
| `YOCO_SECRET_KEY` | `sk_test_...` (testing) or `sk_live_...` (real payments) |
| `YOCO_WEBHOOK_SECRET` | `whsec_...` from `npm run yoco:webhook` |

### Frontend (`frontend/.env` optional, Render **static site** → Environment)

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | `/api` in production (leave unset locally) |
| `VITE_WHATSAPP_NUMBER` | WhatsApp number for quotes, e.g. `27721367146` |
| `VITE_GA_MEASUREMENT_ID` | Google Analytics 4 ID `G-XXXXXXXXXX` (empty = no analytics, no cookie banner) |

`VITE_` variables are built into the site. After changing one on Render, run **Manual Deploy → Clear build cache & deploy**.

---

## Scripts

### Backend (`cd backend`)

| Command | Does |
| --- | --- |
| `npm run dev` | Start the API with auto-reload |
| `npm start` | Start the API (production) |
| `npm test` | Jest + Supertest |
| `npm run lint` / `npm run format` | ESLint / Prettier |
| `npm run db:migrate` | Apply new migrations |
| `npm run db:migrate:undo` | Roll back the last migration |
| `npm run db:seed` | Seed categories, demo products and demo admin |
| `npm run test:features` | End-to-end smoke test against a running API |
| `npm run admin:password -- <email>` | Create or reset an admin with a strong random password (printed once) |
| `npm run yoco:webhook -- <url>` | Register the Yoco webhook and print its secret (`--list`, `--delete <id>`) |

### Frontend (`cd frontend`)

| Command | Does |
| --- | --- |
| `npm run dev` | Dev server on port 5173 |
| `npm run build` | Production build into `dist/` |
| `npm test` / `npm run test:watch` | Vitest |
| `npm run lint` | ESLint |

---

## Testing and CI

```bash
cd backend  && npm test -- --coverage
cd frontend && npm test
```

- **Backend:** API tests with mocked models: products and image uploads, colours, checkout, Yoco webhook signatures, quotes, order tracking, inventory, rate limits, sitemap, security, and a regression suite that fails if an earlier sprint's routes are removed.
- **Frontend:** page and component tests: product colours, cart, checkout consent, quotes, order tracking, admin login, admin product form, mobile admin menu, cookie banner, legal pages, 404.

**GitHub Actions** (`.github/workflows/ci.yml`) runs on every push and pull request to `main`, `master` and `develop`. You can also run it by hand: **Actions → CI → Run workflow**. It has three jobs:

1. **frontend:** lint, test, build
2. **backend:** lint, tests with coverage
3. **security:** `npm audit --omit=dev --audit-level=high` for both apps

**Load test** (needs [k6](https://k6.io)): `k6 run qa/k6-products.js` simulates 500 concurrent catalogue users. The QA checklist is in `qa/SPRINT-4-QA.md`.

---

## Deployment (Render + Aiven)

| Part | Service | Settings |
| --- | --- | --- |
| API | Render **Web Service** (Free) | Root `backend`, build `npm ci`, start `npm start`, health check `/api/health` |
| Website | Render **Static Site** | Root `frontend`, build `npm ci && npm run build`, publish `dist` |
| Database | **Aiven** MySQL (Free) | SSL on automatically when `NODE_ENV=production` |

Both Render services deploy automatically when their branch is pushed: currently `develop`, then `master` once merged.

### Static site Redirects/Rewrites (order matters)

| # | Source | Destination | Action |
| --- | --- | --- | --- |
| 1 | `/api/*` | `https://kzn-fasteners-api.onrender.com/api/*` | Rewrite |
| 2 | `/sitemap.xml` | `https://kzn-fasteners-api.onrender.com/api/sitemap.xml` | Rewrite |
| 3 | `/*` | `/index.html` | Rewrite |

- **Rule 1** keeps API calls on the website's own domain, which the `SameSite=Strict` admin cookie needs.
- **Rule 3** lets React handle page links like `/products/5`.

### Database migrations (production)

Render's free tier has no shell, so migrations are run from a laptop. **Run new migrations before pushing code that needs them.**

```powershell
cd backend
$env:NODE_ENV = 'production'
$env:DB_HOST = '<aiven host>'
$env:DB_PORT = '<aiven port>'
$env:DB_NAME = 'defaultdb'
$env:DB_USER = 'avnadmin'
$env:DB_PASSWORD = '<aiven password>'
npm run db:migrate
```

Close the terminal afterwards, so the password isn't left in it.

### Admin accounts

```bash
cd backend
npm run admin:password -- admin.demo@kznfasteners.local
```

This uses `backend/.env`, or the `DB_*` / `NODE_ENV` values set in the terminal (to target Aiven). The new password is printed once.

`frontend/vercel.json` is kept for anyone deploying to Vercel. Vercel's free plan can't deploy private organisation repos, which is why the site is on Render.

---

## Integrations

### Yoco payments

1. **Get the secret key:** in the Yoco app, go to **Sales → Payment Gateway**. Use `sk_test_...` while testing and `sk_live_...` to take real money.
2. **Set it on Render:** on the API service, set `YOCO_SECRET_KEY` and `FRONTEND_URL`.
3. **Register the webhook:** do this once per key, from `backend/` with `YOCO_SECRET_KEY` set in the terminal:

```bash
   npm run yoco:webhook -- https://kzn-fasteners-api.onrender.com/api/webhooks/yoco
```

4. **Save the webhook secret:** put the printed `whsec_...` value in `YOCO_WEBHOOK_SECRET` on Render.
5. **Test card** (test keys only): `4111 1111 1111 1111`, any future expiry date, any CVV.

How a payment flows:

1. Checkout creates the order (prices are always taken from the database).
2. The customer pays on Yoco's page.
3. Yoco calls the webhook.
4. The webhook signature is checked using the Standard Webhooks scheme: `webhook-id`, `webhook-timestamp`, `webhook-signature`, with a 5-minute tolerance.
5. The order is marked **Paid** and stock is taken off in one transaction.

If an order stays *Pending* after a successful payment, check the API logs for `Rejected Yoco webhook`.

---

## Admin guide

### Products, photos and colours

**Admin → Products → Add / Edit:**

- **Photo:** upload one (stored on Cloudinary) or paste an `https://` link.
- **Category:** the dropdown lists the real categories from the database.
- **Sale price:** only used when **On Sale** is ticked.
- **Colours** (optional, e.g. fabrics): click **+ Add colour** and give each colour a name, swatch, **its own stock** and an optional photo. With colours, the product's stock is the total of its colours.

How colours work across the site:

- **Store:** customers pick a colour on the product page. The same fabric in two colours is two cart lines.
- **Checkout and quotes:** a colour is required, and the quantity can't exceed that colour's stock.
- **Orders, quotes, tracking and WhatsApp text:** all show the colour.
- **Payment:** takes stock from the colour paid for.
- **Removing a colour:** hides it but keeps it for order history. Re-adding the same name brings it back.

Colours are stored in the `ProductVariants` table. Order, quote and inventory rows keep `variant_id` plus a copy of `color_name`.

### Inventory

- **Products without colours:** **Adjust Stock** with a reason.
- **Products with colours:** use **Adjust** next to each colour. The audit reason is prefixed with the colour, e.g. `[Navy] New shipment`.

Every change is logged with the admin, the old and new quantity, and the time.

### Quotes

1. Customers request a quote on the website or WhatsApp.
2. Set a price.
3. Mark it sent (send by email or WhatsApp).
4. **Convert to order:** customer details and colours carry over.

---

## Security and privacy

- **Admin auth:**
  - Email + password (8+ characters), bcrypt hashes.
  - JWT stored in an httpOnly, SameSite=Strict cookie (1 hour).
  - The login page sends signed-in admins straight to the dashboard.
- **Brute-force protection:**
  - 5 failed logins lock that account (from that IP) for 15 minutes.
  - Limits are per account and IP because Render's proxies make many visitors share IPs. The real client IP is read from `True-Client-IP` / `CF-Connecting-IP`.
- **Order tracking:**
  - Needs the order number **and** the order's email.
  - A wrong number and a wrong email give the same message.
  - 10 wrong attempts per order number per 15 minutes.
  - Tracking responses never include payment references or contact details.
- **Payments:**
  - Prices and totals are calculated on the server.
  - Webhooks are signature-checked and idempotent.
  - Stock is decremented atomically, so it never goes negative.
- **Uploads:** image types only, 5 MB limit, files kept in memory and sent straight to Cloudinary.
- **Headers and validation:** Helmet, CORS allowlist, request-size limits, validated product and query input, and generic 500 errors in production.
- **POPIA:**
  - Checkout and quote forms require consent to the Terms and Privacy Policy.
  - Analytics only run after consent.
  - The Privacy Policy covers data subject rights and the Information Regulator.
- **Legal pages:** written for POPIA, ECTA (s43 disclosures, s44 cooling-off) and the CPA. Business details live in `frontend/src/lib/siteConfig.js`. **The business owner should review them before go-live.**
- **SEO:**
  - `robots.txt` blocks `/admin`, `/cart`, `/checkout` and `/api/`.
  - `sitemap.xml` is generated live from active products.
  - Every page sets its own title.
  - `index.html` has schema.org business details and Open Graph tags (logo preview when shared).
  - Submit `https://kzn-fasteners.onrender.com/sitemap.xml` in Google Search Console.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Access denied for user 'root'@...` | Check `DB_PASSWORD` in `backend/.env` (edit in VS Code, not Notepad) |
| `ECONNREFUSED ...:3307` / `:3306` | MySQL isn't running: `docker compose up -d mysql`, then check `docker ps` |
| `Unknown database` on migrate | Create the database, or check `DB_NAME` |
| Port 4000 / 5173 in use | Change `PORT` in `backend/.env`, or stop the other process |
| Live product list errors after a deploy | A migration wasn't run on Aiven. Run `npm run db:migrate` with the production `DB_*` values |
| Pay Now does nothing / "could not reach our server" | Check the `/api/*` rewrite and `VITE_API_URL=/api`, then redeploy the static site |
| Order stays **Pending** after paying | Webhook not registered, or `YOCO_WEBHOOK_SECRET` doesn't match. Check the API logs |
| "Online payments are not set up yet" | `YOCO_SECRET_KEY` is missing on the API |
| "Image uploads are not set up yet" | `CLOUDINARY_*` variables are missing on the API |
| `Invalid api_key` / `Invalid Signature` (Cloudinary) | Wrong key / wrong secret. Re-copy from **Settings → API Keys** |
| No cookie banner | `VITE_GA_MEASUREMENT_ID` not set, or the site wasn't rebuilt after setting it |
| Admin logged out unexpectedly | Sessions last 1 hour. Log in again |
| Site slow on first visit | Free API waking up (up to ~1 minute) |
| `LF will be replaced by CRLF` warnings | Harmless on Windows |



---

## Sprint history

| Sprint | Delivered |
| --- | --- |
| 0 | Monorepo scaffold, Express + Sequelize + MySQL, core migrations and seeders, health check, CI skeleton |
| 1 | Product catalogue, search and filters, admin login with rate limiting, Cloudinary product images |
| 2 | Cart, checkout with Yoco, order creation, admin orders and dashboard |
| 3 | Quote requests (website and WhatsApp), order tracking timeline, audited inventory, payment reconciliation |
| 4 | QA and hardening (Helmet, CORS, validation, upload limits, audits, k6, QA checklist), Render + Aiven deployment |
| 4+ | Legal pages, POPIA consent, robots.txt, sitemap, GA4 with consent, private order tracking, account lockout, working Yoco checkout and webhooks, mobile admin menu, store-side admin logout, logo, product photo uploads, **product colours with their own stock**, code references |


---

## References

