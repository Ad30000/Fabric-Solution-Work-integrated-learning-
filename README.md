# KZN Fasteners & Fabrics

Monorepo for the KZN Fasteners & Fabrics e-commerce platform: a React
frontend and a Node.js/Express + MySQL backend.

Repo: https://github.com/Fabric-Solutions-WIL/KZN-Fastners-and-Fabrics

## Sprint 0 — what's in this scaffold

- **`frontend/`** — React + Vite, Tailwind CSS v4, ESLint (flat config) +
  Prettier, and a folder structure (`pages/`, `components/`, `hooks/`,
  `api/`, `context/`) ready for Sprint 1. Renders a blank styled shell with
  a header/footer/home placeholder.
- **`backend/`** — Express app, Sequelize + MySQL, env-driven config, and
  migrations/seeders for the six core tables (`Users`, `Categories`,
  `Products`, `Orders`, `OrderItems`, `QuoteRequests`) per the ER model.
  A `/api/health` route and a Jest/Supertest smoke test confirm the app
  boots and responds.
- **`.github/workflows/ci.yml`** — CI skeleton that lints and
  builds/tests both apps on every push/PR to `main` or `develop`.
- **`.github/PULL_REQUEST_TEMPLATE.md`** — checklist for the branching
  workflow described below.

## Sprint 3 — quotes, order tracking, inventory & payments

Merged on top of Sprints 0–2.

| Area | Customer / admin page | API |
| --- | --- | --- |
| Quote request (website or WhatsApp) | `/quote`, `/quote/success` | `POST /api/quotes` |
| Order tracking (5-stage timeline) | `/track-order` (order number + email) | `POST /api/orders/track` |
| Admin quote dashboard | `/admin/quotes` | `GET /api/admin/quotes`, `PATCH …/:id/price`, `PATCH …/:id/sent`, `POST …/:id/convert` |
| Admin inventory (audited) | `/admin/inventory` | `GET /api/admin/inventory`, `PATCH …/:productId`, `GET …/:productId/audit` |
| Payment reconciliation | `/admin/payments` | `GET /api/admin/payments/reconciliation` |

All `/api/admin/*` routes (except login/logout/me) require the admin cookie
set by `POST /api/admin/login` (email + password since Sprint 4). After
`npm run db:seed` you can log in at `/admin/login` with the demo admin
`admin.demo@kznfasteners.local` / `admin123`.

Quick check after `npm run db:migrate && npm run db:seed` and `npm run dev`:

```bash
cd backend && npm run test:features   # end-to-end smoke test against the running API
```

## Branching workflow

- `main` — production-ready, deployable at all times.
- `develop` — integration branch (default branch); all feature branches
  merge here first via PR.
- `feature/<short-description>` — one branch per task/story, branched from
  and merged back into `develop` via PR (see the PR template checklist).

```
git checkout develop
git checkout -b feature/your-task-name
# ...make changes...
git add .
git commit -m "Description of what you did"
git push -u origin feature/your-task-name
# then open a PR on GitHub targeting develop
```

## Getting started

### 0. Database (MySQL 8, via Docker)

```bash
# Option A: docker compose (MySQL on host port 3307 — matches backend/.env.example)
docker compose up -d mysql

# Option B: plain docker on 3306 (set DB_PORT=3306, DB_NAME=kzn_fasteners in backend/.env)
docker run -d --name kzn-mysql -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=kzn_fasteners -p 3306:3306 mysql:8
docker logs kzn-mysql --tail 20   # wait for "ready for connections"
```

No local MySQL install needed. If you'd rather run MySQL natively instead
of Docker, just make sure a `kzn_fasteners` database exists and update
`backend/.env` accordingly.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # then edit DB_PASSWORD etc. to match your DB
npm run db:migrate        # create/upgrade all tables (incl. Sprint 3)
npm run db:seed           # categories + demo data incl. demo admin (safe to re-run)
npm run dev                # http://localhost:4000 (nodemon)
```

Verify: `curl http://localhost:4000/api/health` → `{"status":"ok","service":"kzn-fasteners-api"}`

Other useful commands:

```bash
npm run lint               # ESLint
npm run format              # Prettier --write
npm test                    # Jest + Supertest
npm run db:migrate:undo     # roll back last migration
```

### 2. Frontend

In a separate terminal:

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run lint
npm run build
```

## Opening in Visual Studio / VS Code

This is a standard Node.js monorepo — open the `kzn-fasteners` folder as
a workspace. If using **Visual Studio 2022**, open it via *File → Open →
Folder* (Node.js workload required) rather than a `.sln`, since there's
no solution file for a pure JS/TS stack. **VS Code** is recommended for
the best DX — ESLint/Prettier extensions pick up each app's config
automatically since they live in `frontend/` and `backend/` respectively.

## Tech stack

| Layer    | Choice                                     |
| -------- | ------------------------------------------- |
| Frontend | React + Vite, Tailwind CSS v4                |
| Backend  | Node.js, Express, Sequelize                  |
| Database | MySQL 8                                      |
| CI       | GitHub Actions                               |
| Lint/fmt | ESLint (flat config) + Prettier, both apps   |

## Troubleshooting

- **`Access denied for user 'root'@...`** — check `backend/.env` has the
  right `DB_PASSWORD`, and that the value actually saved (watch out for
  Notepad silently reverting edits — prefer VS Code or PowerShell to edit
  `.env`).
- **`ECONNREFUSED 127.0.0.1:3306`** — MySQL/Docker container isn't
  running yet. Check `docker ps` and `docker logs kzn-mysql`.
- **`npm run db:migrate` fails with "Unknown database"** — the
  `kzn_fasteners` database doesn't exist yet; recheck the `docker run`
  command included `MYSQL_DATABASE=kzn_fasteners`.
- **Port 4000 or 5173 already in use** — change `PORT` in `backend/.env`,
  or find and stop whatever's using the port.

## Sprint 4 — QA, hardening and release

Sprint 4 adds the release-quality controls for the existing storefront/API:

- Security headers with Helmet and an explicit CORS allowlist.
- Request-size limits and server-side product/query validation.
- Restricted image uploads (JPEG/PNG/WebP, maximum 5 MB).
- Safer production error responses.
- Admin authentication input validation and JWT secret checks.
- Backend security/validation regression tests.
- GitHub Actions dependency-audit gates.
- Render backend deployment configuration and Vercel SPA rewrite configuration.
- A k6 load-test scenario for 500 concurrent catalogue users.
- A QA/UAT checklist covering accessibility, browsers, responsive breakpoints and release evidence.

### Sprint 4 commands

```bash
# backend
cd backend
npm ci
npm run lint
npm test -- --coverage
npm audit --omit=dev --audit-level=high   # production deps only (see CI note)

# frontend
cd ../frontend
npm ci
npm run lint
npm test
npm run build
npm audit --omit=dev --audit-level=high

# load test (requires k6)
cd ..
k6 run qa/k6-products.js
```

### Deployment (Render + Aiven)

Live site: https://kzn-fasteners.onrender.com
API: https://kzn-fasteners-api.onrender.com

| Part | Service | Settings |
| --- | --- | --- |
| API | Render **Web Service** (Free) | Root `backend`, build `npm ci`, start `npm start`, health check `/api/health` |
| Website | Render **Static Site** | Root `frontend`, build `npm ci && npm run build`, publish `dist` |
| Database | Aiven MySQL (Free) | SSL is enabled automatically when `NODE_ENV=production` |

Vercel's free plan cannot deploy repositories owned by a private GitHub
organization, so the website is a Render static site instead.

**Static site Redirects/Rewrites** (order matters):

| # | Source | Destination | Action |
| --- | --- | --- | --- |
| 1 | `/api/*` | `https://kzn-fasteners-api.onrender.com/api/*` | Rewrite |
| 2 | `/sitemap.xml` | `https://kzn-fasteners-api.onrender.com/api/sitemap.xml` | Rewrite |
| 3 | `/*` | `/index.html` | Rewrite |

Rule 1 keeps API calls on the same site, so the `SameSite=Strict` admin
cookie works. Rule 3 lets React handle page routes.

**Environment variables**

- API: `NODE_ENV=production`, `NODE_VERSION=20`, `JWT_SECRET`, `DB_HOST`,
  `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `CORS_ORIGINS` and
  `FRONTEND_URL` (both = the website URL), plus Yoco / Cloudinary keys.
- Website: `VITE_API_URL=/api`, `NODE_VERSION=20`, and optionally
  `VITE_GA_MEASUREMENT_ID` (see below). Vite reads these at build time, so
  redeploy the static site after changing them.

**Migrations** run from a laptop, because Render's free tier has no shell:
set `NODE_ENV=production` and the Aiven `DB_*` values in the terminal, then
`npm run db:migrate` (and `db:seed` once for demo data).

**Admin accounts.** Set or create an admin login with a strong random
password (printed once):

```bash
cd backend
npm run admin:password -- admin.demo@kznfasteners.local
```

It uses `backend/.env`, or the `DB_*` / `NODE_ENV` values set in the terminal
to target the live Aiven database. Change the seeded demo password before
sharing the site.

`frontend/vercel.json` is kept for anyone deploying to Vercel instead.

### Yoco payments

1. In the Yoco app go to **Sales → Payment Gateway** and copy the **secret key**
   (`sk_test_...` while testing, `sk_live_...` to take real money).
2. On the Render API service set `YOCO_SECRET_KEY` and
   `FRONTEND_URL=https://kzn-fasteners.onrender.com` (where customers return after paying).
3. Register the webhook once per key (from `backend/`, with `YOCO_SECRET_KEY` set in the terminal):
   `npm run yoco:webhook -- https://kzn-fasteners-api.onrender.com/api/webhooks/yoco`
   and put the printed `whsec_...` value in `YOCO_WEBHOOK_SECRET` on Render.
   `npm run yoco:webhook -- --list` shows what is registered.
4. Test card (test keys only): `4111 1111 1111 1111`, any future expiry, any CVV.

The webhook is what marks an order **Paid** and takes the stock off, so an
order that stays *Pending* after a successful payment means the webhook secret
or URL is wrong (check the API logs for `Rejected Yoco webhook`).

### Product colours

Products (e.g. fabrics) can have colours, each with its own stock and optional
photo (`ProductVariants` table, migration `20261006090000-add-product-colour-variants`).

- **Admin → Products → Edit → Colours:** add a colour name, swatch, stock and
  photo. With colours, the product's stock is the total of its colours.
- **Store:** the product page has a colour picker (photo and stock follow the
  colour); a fabric in two colours is two cart lines.
- **Orders and quotes** save the colour (`variant_id` + a copy of `color_name`),
  shown in admin orders, quotes, order tracking and the WhatsApp quote text.
- **Stock** is taken from the paid colour; **Inventory** adjusts per colour and
  the audit reason is prefixed with the colour, e.g. `[Navy] New shipment`.
- Removing a colour hides it (kept for order history); re-adding the same
  name brings it back.

### Legal pages, SEO and analytics

- **Terms & Conditions** (`/terms`) and **Privacy Policy** (`/privacy`),
  written for POPIA, ECTA and the CPA. Business details live in
  `frontend/src/lib/siteConfig.js`. Have the business owner review both
  pages before go-live.
- **POPIA consent**: checkout and quote forms require the customer to accept
  the Terms and Privacy Policy before submitting.
- **robots.txt** (`frontend/public/robots.txt`): allows the shop, blocks
  `/admin`, `/cart`, `/checkout` and `/api/`.
- **sitemap.xml**: generated live by `GET /api/sitemap.xml` (all public pages
  plus every active product), served at `/sitemap.xml` via rewrite rule 2.
  Submit `https://kzn-fasteners.onrender.com/sitemap.xml` in Google Search
  Console.
- **Order tracking privacy**: customers enter their order number **and** the
  email used for the order. A wrong number or email gets the same "not found"
  message, and each order number allows 10 wrong attempts per 15 minutes.
- **Login protection**: 5 failed admin logins lock that account (from that
  IP) for 15 minutes. Limits are per account rather than per IP alone,
  because Render's proxies can make many visitors share one IP.
- **Page titles, 404 page and local SEO**: every page sets its own title,
  unknown URLs show a "Page not found" page, and `index.html` includes
  schema.org business details (address and phone) for local search.
- **Cold starts**: the free API sleeps after 15 idle minutes and takes up to
  a minute to wake; product pages wait up to 60 seconds and show a notice
  after 5.
- **Google Analytics 4**: set `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX` on the
  static site. GA only loads after a visitor clicks "Accept analytics" on the
  cookie banner; admin pages are never tracked. Page views plus
  `begin_checkout` and `generate_lead` (quote) events are recorded. With no ID
  set, no banner is shown and nothing is tracked.

Actual Lighthouse and k6 results must be recorded after running the tests against the deployed environment. The values in the Task 2 presentation are targets/predictions and should not be presented as measured results until verified.
