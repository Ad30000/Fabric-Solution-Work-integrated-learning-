# Sprint 3 testing

## Unit / API tests (no database needed)

```bash
cd backend  && npm test     # Jest + Supertest, Sequelize models mocked
cd frontend && npm test     # Vitest + React Testing Library (jsdom)
cd frontend && npm run test:watch
```

### Backend (`backend/src/__tests__/`)

| File | Covers |
| --- | --- |
| `quotesApi.test.cjs` | Create quote with catalogue items; admin list newest-first; assign price; convert to order using stored customer details |
| `orderTrackingApi.test.cjs` | All five tracking stages + Ready/Collected branch, status history returned |
| `orderStatus.test.cjs` | Valid / invalid status transitions, stage mapping |
| `inventoryApi.test.cjs` | 401 without login, 403 for non-admin, audited adjustment (admin id, delta, timestamp) inside a transaction |
| `paymentTrackingApi.test.cjs` / `paymentReconciliation.test.cjs` | Deliberately mismatched Yoco transaction is flagged for review |
| `health.test.cjs` | Sprint 0 smoke test |

### Frontend (`frontend/src/pages/__tests__/`)

| File | Covers |
| --- | --- |
| `QuoteRequest.test.jsx` | Cart products + name/contact/message sent to API; product-page quote; validation; WhatsApp deep link with pre-filled text |
| `OrderTracking.test.jsx` | Correct stage highlighted for all statuses; search; not-found message |
| `AdminQuotes.test.jsx` | Newest first; set price; send via WhatsApp/email marks sent; convert to order |
| `AdminInventory.test.jsx` | Out-of-stock flag only on zero stock; adjustment shows refreshed stock; reason required |

## End-to-end smoke test (needs MySQL + running API)

```bash
cd backend
npm run db:migrate && npm run db:seed
npm run dev            # in one terminal
npm run test:features  # in another
```

Logs in as admin, then checks quote create → price → send → convert,
order tracking, inventory audit logging and payment-mismatch detection.
