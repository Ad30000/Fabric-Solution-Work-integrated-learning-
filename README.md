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
npm run db:migrate        # create the 6 tables
npm run db:seed           # seed the 4 product categories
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