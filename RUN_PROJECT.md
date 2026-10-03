# Running the KZN Fasteners & Fabrics project in VS Code

The repository contains two separate applications:

- **Frontend:** React + Vite in `frontend/`, normally `http://localhost:5173`
- **Backend:** Express API in `backend/`, normally `http://localhost:4000`
- **Database:** MySQL 8 through Docker, exposed on host port `3307`

The frontend and backend must be started in separate VS Code terminals.

## 1. Open the correct folder in VS Code

Extract the ZIP and open the **project root folder** in VS Code. The Explorer should show both of these folders at the top level:

```text
backend/
frontend/
```

Open a terminal and confirm the required tools are installed:

```powershell
node -v
npm -v
docker --version
```

Node 20+ is recommended. Start Docker Desktop before continuing.

## 2. Create the environment files

From the project root:

```powershell
Copy-Item frontend\.env.example frontend\.env -Force
Copy-Item backend\.env.example backend\.env -Force
```

The frontend `.env` should normally contain:

```env
VITE_API_URL=http://localhost:4000/api
VITE_WHATSAPP_NUMBER=27123456789
```

The backend example is already configured for the local Docker database on port `3307`.

## 3. Start MySQL

Run this from the **project root**:

```powershell
docker compose up -d mysql
```

Check its status:

```powershell
docker compose ps
```

Wait until the MySQL service is healthy.

If Docker says the container already exists:

```powershell
docker start kzn-fasteners-mysql
```

If port `3307` is already in use, change both locations:

- `docker-compose.yml`: change `3307:3306` to another host port such as `3308:3306`
- `backend/.env`: change `DB_PORT=3307` to the same new host port

## 4. Install the backend

Open **Terminal 1** in VS Code:

```powershell
cd backend
npm install
```

If npm reports a dependency-resolution problem:

```powershell
npm install --legacy-peer-deps
```

## 5. Create the database schema and demo data

Still in `backend/`:

```powershell
npm run db:migrate
npm run db:seed
```

If you see `Access denied ... (using password: NO)`, check that `backend/.env` contains:

```env
DB_HOST=127.0.0.1
DB_PORT=3307
DB_NAME=kzn_fasteners_features
DB_USER=root
DB_PASSWORD=root
```

If this project's local database has old or conflicting migrations, reset only this Docker database:

```powershell
cd ..
docker compose down -v
docker compose up -d mysql
cd backend
npm run db:migrate
npm run db:seed
```

## 6. Start the backend

Still in **Terminal 1** inside `backend/`:

```powershell
npm run dev
```

Keep this terminal running.

Test the API in a browser:

```text
http://localhost:4000/api/health
```

Expected response:

```json
{"status":"ok","service":"kzn-fasteners-api"}
```

If port `4000` is already in use, set another port in `backend/.env`, for example:

```env
PORT=4001
```

Then update `frontend/.env` to match:

```env
VITE_API_URL=http://localhost:4001/api
```

Restart both applications after changing environment files.

## 7. Install the frontend

Open **Terminal 2** in VS Code. From the project root run:

```powershell
cd frontend
npm install
```

If npm reports a dependency-resolution problem:

```powershell
npm install --legacy-peer-deps
```

## 8. Start the React frontend

Still in **Terminal 2** inside `frontend/`:

```powershell
npm run dev
```

Open the Local URL printed by Vite, normally:

```text
http://localhost:5173
```

If `5173` is already occupied, Vite may use the next available port. You can also request another port manually:

```powershell
npm run dev -- --port 5174
```

If the frontend port changes and backend CORS becomes restrictive later, also update `FRONTEND_ORIGIN` in `backend/.env`.

## 9. Admin login

Open:

```text
http://localhost:5173/admin/login
```

Demo password:

```text
admin123
```

The protected API pages obtain a development admin token automatically after the local admin login.

## 10. Run verification commands

Frontend production build:

```powershell
cd frontend
npm run build
```

Backend unit tests:

```powershell
cd ..\backend
npm test
```

Backend lint check:

```powershell
npm run lint
```

## 11. Automated feature check

This check requires the backend and local database to be running and seeded.

From `backend/`:

```powershell
npm run test:features
```

It checks quote creation/pricing/sending/conversion, order tracking, inventory audit logging and payment mismatch detection.

## Quick troubleshooting

See running containers:

```powershell
docker ps -a
```

View MySQL logs:

```powershell
docker logs kzn-fasteners-mysql --tail 50
```

Restart MySQL:

```powershell
docker restart kzn-fasteners-mysql
```

Stop the project database:

```powershell
docker compose down
```

Completely reset the local project database:

```powershell
docker compose down -v
docker compose up -d mysql
```
