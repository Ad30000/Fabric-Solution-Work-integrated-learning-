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
| Order tracking (5-stage timeline) | `/track-order?order=12` | `GET /api/orders/:id/status` |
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

### Deployment notes (Render API + Vercel frontend)

- **Same-origin API calls.** The admin login cookie is `httpOnly` and
  `SameSite=Strict`, so the browser only sends it to the site that served
  the page. `frontend/vercel.json` therefore proxies `/api/*` to the Render
  service. Set `VITE_API_URL=/api` in the Vercel project settings, and check
  the Render URL in `vercel.json` matches your service.
- **Render environment.** Set `JWT_SECRET`, the `DB_*` values, `CORS_ORIGINS`
  (your Vercel URL), `FRONTEND_URL` (used for Yoco redirects) and the Yoco /
  Cloudinary keys in the Render dashboard (`sync: false` in `render.yaml`).
- **Migrations.** Render installs production dependencies only, so run
  `npm run db:migrate` (and `db:seed` once, if you want the demo admin) from
  your laptop with `backend/.env` pointed at the production database.
- **Demo admin.** Change the seeded `admin.demo@kznfasteners.local` password,
  or create a real admin with `node src/scripts/createTestUsers.cjs`, before
  go-live.

Actual Lighthouse and k6 results must be recorded after running the tests against the deployed environment. The values in the Task 2 presentation are targets/predictions and should not be presented as measured results until verified.
