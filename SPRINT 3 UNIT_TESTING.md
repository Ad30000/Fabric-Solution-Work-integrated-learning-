# Sprint 3 Unit Testing

This project now includes the Sprint 3 unit tests requested for both the Node/Express backend and the React/Vite frontend.

## Test coverage added

### Backend — Jest + Supertest

The backend tests use mocked Sequelize models and mocked transactions. No MySQL database is required to run them.

- `backend/src/__tests__/quotesApi.test.cjs`
  - creates a quote request with catalogue items;
  - verifies admin quote listing requests descending `created_at` sorting;
  - assigns an admin quote price;
  - converts a priced quote into a live order using the customer information already stored on the quote, so customer details do not have to be re-entered.
- `backend/src/__tests__/orderTrackingApi.test.cjs`
  - verifies the five tracking stages: Pending, Paid, Shipped, Out for Delivery / Ready, and Delivered / Collected;
  - verifies returned status history;
  - also checks the Ready and Collected branch mappings.
- `backend/src/__tests__/inventoryApi.test.cjs`
  - rejects unauthenticated requests;
  - rejects authenticated non-admin JWTs;
  - mocks a Sequelize transaction and checks the successful adjustment, admin ID, stock delta, audit timestamp, and transaction commit.
- `backend/src/__tests__/paymentTrackingApi.test.cjs`
  - mocks the Yoco webhook ingestion boundary;
  - feeds a deliberately mismatched payment transaction into the reconciliation endpoint;
  - verifies the transaction is flagged as a mismatch for review.

The original Sprint 3 service tests remain in place as well.

### Frontend — Vitest + React Testing Library

- `frontend/src/app/pages/__tests__/QuoteRequestPage.test.tsx`
  - captures product selection from the catalogue/cart, customer name, contact details, and optional message;
  - submits the expected API payload;
  - verifies the generated pre-filled WhatsApp deep link.
- `frontend/src/app/pages/__tests__/OrderTrackingPage.test.tsx`
  - mocks each of the five order tracking stages;
  - verifies that the current timeline stage is highlighted and history is displayed.
- `frontend/src/app/pages/admin/__tests__/AdminQuotes.test.tsx`
  - verifies newest-first quote rendering;
  - assigns pricing;
  - exercises email and WhatsApp actions;
  - verifies quote conversion calls the live-order API.
- `frontend/src/app/pages/admin/__tests__/AdminInventory.test.tsx`
  - verifies manual stock adjustment;
  - verifies the refreshed UI shows the new stock value;
  - verifies the Out of Stock flag only appears on zero-stock products.

`frontend/src/test/setup.ts` supplies the shared jsdom/React Testing Library setup and the small browser polyfills required by the UI components. `frontend/vitest.config.ts` contains the Vitest configuration.

## Install test dependencies

The backend already declares Jest and Supertest in `backend/package.json`.

From the project root, open a VS Code terminal and run:

```powershell
cd backend
npm install
cd ..\frontend
npm install
```

The frontend `package.json` now includes Vitest, jsdom and React Testing Library as development dependencies.

## Run all backend tests

From the project root:

```powershell
cd backend
npm test
```

Jest runs the original backend tests plus the new Sprint 3 API suites.

## Run all frontend tests once

Open another terminal from the project root:

```powershell
cd frontend
npm test
```

This runs Vitest once and prints the pass/fail result in the terminal.

## Run frontend tests in watch mode

While developing, use:

```powershell
cd frontend
npm run test:watch
```

Vitest stays open and re-runs affected tests when files change.

## Run one test file

Backend example:

```powershell
cd backend
npx jest src/__tests__/quotesApi.test.cjs --runInBand
```

Frontend example:

```powershell
cd frontend
npx vitest run src/app/pages/admin/__tests__/AdminInventory.test.tsx
```

## Important

These are unit/API-route tests. They mock database models and frontend API calls, so you do **not** need to start MySQL, the Express server, or the Vite development server before running the tests.