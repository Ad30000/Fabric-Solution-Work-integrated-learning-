# KZN Fasteners & Fabrics

The project is organised as two separate applications so the frontend and backend can be worked on independently without mixing their dependencies or source files.

```text
KZN-Fasteners-and-Fabrics/
├── backend/                 # Express API, Sequelize models/migrations and tests
├── frontend/                # React + Vite application and all frontend styling
│   ├── src/
│   │   ├── app/
│   │   └── styles/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── docker-compose.yml       # Local MySQL service
├── .gitignore
├── README.md
└── RUN_PROJECT.md
```

## Frontend

The React application, components, routes and CSS remain together under `frontend/`. The existing component imports and styling files were kept in their original relative structure.

```powershell
cd frontend
Copy-Item .env.example .env -Force
npm install
npm run dev
```

Vite normally serves the frontend at `http://localhost:5173`.

## Backend

```powershell
cd backend
Copy-Item .env.example .env -Force
npm install
npm run dev
```

The API normally runs at `http://localhost:4000`.

For the full database setup, migrations, seed data, admin login and troubleshooting steps, see `RUN_PROJECT.md`.

## Credits

The frontend originated from a Figma Make implementation and includes shadcn/ui components and Unsplash imagery. See `ATTRIBUTIONS.md` for the existing attribution notes.
