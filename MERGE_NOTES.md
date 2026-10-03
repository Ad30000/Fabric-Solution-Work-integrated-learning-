# Sprint 3 merge notes

The `Thivar-Sprint-3` branch was a full rewrite rather than an addition: it
replaced the Sprint 0–2 React (JSX) frontend with a separate Figma-generated
TypeScript/shadcn app, and its backend dropped Cloudinary uploads, Yoco
checkout + webhook, stock decrement, the cookie login, the login rate limiter,
product CRUD and the Sprint 2 product fields (`sale_price`, `on_sale`,
`featured`). Merging it as-is would have deleted Sprints 1–2.

This merge keeps **master as the base** and ports the Sprint 3 features into it.

## What was kept from Sprint 3 (backend)

- Migration `20260926090000-sprint3-quotes-tracking-inventory.cjs` (unchanged
  `up()`; `down()` fixed — it failed on MySQL because a foreign key still
  needed the index it tried to drop)
- Models: `QuoteItem`, `OrderStatusHistory`, `InventoryAdjustment`,
  `PaymentTransaction`, extended `QuoteRequest` and `Order`
- Services: `orderStatus.cjs` (transition rules + 5-stage mapping),
  `paymentReconciliation.cjs`
- Quote / tracking / inventory / payment logic, moved into controllers
  (`quoteController`, `inventoryController`, `paymentController`,
  `orderController.getOrderStatus`) to match the master structure
- Demo seeder, `docker-compose.yml`, `scripts/feature-smoke.cjs`, all Jest tests

## What was NOT taken from Sprint 3

- The whole TypeScript frontend (`src/app/**`, shadcn/ui, MUI, mock products,
  localStorage "fake backend"). Its five Sprint 3 screens were rebuilt as JSX
  pages in the existing app instead: `QuoteRequest`, `QuoteSuccess`,
  `OrderTracking`, `AdminQuotes`, `AdminInventory`, `AdminPayments`.
- `POST /api/auth/dev-admin-token` + `utils/jwt.cjs`. That endpoint handed an
  admin token to **anyone** without a password (in every non-production
  environment). Sprint 3 admin routes now use the existing Sprint 1 cookie
  login; the auth middleware also accepts a `Bearer` header for scripts/tests.

## Integration changes (needed so Sprints 0–3 work together)

| Change | Why |
| --- | --- |
| New migration `20260926093000-add-customer-email-phone-to-orders` | Checkout collected email/phone and the admin order screen displayed them, but there were no columns — details were silently lost |
| Checkout saves customer name/email/phone and logs a `Pending` history row | Tracking + admin screens show who ordered |
| Yoco webhook writes `PaymentTransactions` and `OrderStatusHistory` rows (idempotent) | Reconciliation screen now compares real Yoco data, not only seed data |
| Admin status updates write `OrderStatusHistory` | Feeds the customer tracking timeline |
| One set of order-status rules (`services/orderStatus.cjs`); `config/orderStatus.js` re-exports it; `AdminOrders.jsx` copy updated | Sprint 2 and Sprint 3 had conflicting rules (e.g. `Ready` was unreachable in Sprint 2) |
| `stockService` no longer sets `is_active = false` at 0 stock | `is_active` is the soft-delete flag — sold-out products vanished permanently, even after a restock. `stock_quantity = 0` already shows "Out of Stock" |
| Dev login bypass (`admin123`) now signs the token with the real admin's `user_id` and is disabled in production | Inventory audit + status history store the admin id as a foreign key |
| Demo seed admin gets a real bcrypt hash of `admin123`; category seeder is re-runnable | Normal login path works; `npm run db:seed` no longer crashes on second run |
| `/api/admin/stats` returns real `quoteRequests` and `pendingOrders`; dashboard shows recent quotes | Dashboard was showing 0 / undefined |

## Pre-existing Sprint 0–2 bugs fixed along the way

- `/api/admin/*` order + stats routes had **no authentication** — now protected
- `/api/admin/login` (the one the UI uses) had no rate limiter — now 5 tries / 15 min
- `/api/admin/logout` didn't exist (UI called it) — added
- `router.get('me', …)` missing slash in `authRoutes`
- Missing password caused a 500 (bcrypt threw) — now a 400
- Guest checkout could not insert (`Orders.user_id` was NOT NULL) — fixed by the Sprint 3 migration
- `AdminAuthContext` built `/api/api/...` URLs when `VITE_API_URL` was set
- 17 frontend ESLint errors that would fail CI — fixed (unused vars, unescaped quotes; a few `set-state-in-effect` cases annotated)
- `.env.example` files were referenced in the README but didn't exist — added

## `.env` safety

- `.gitignore` now ignores `.env` / `.env.*` everywhere except `*.env.example`.
- If a real `.env` was ever pushed, deleting it in a later commit is not
  enough — it stays in git history. Remove it from tracking
  (`git rm --cached backend/.env`) and **rotate** every secret that was in it
  (JWT secret, DB password, Yoco and Cloudinary keys).

## How it was verified

- Backend: `npm run lint` (0 errors), `npm test` — 21 Jest tests
- Frontend: `npm run lint` (0 errors), `npm test` — 20 Vitest tests, `npm run build`
- Real MySQL 8: migrated a Sprint 2 database with existing data up to Sprint 3,
  seeded twice, rolled back and re-applied the Sprint 3 migrations,
  ran `npm run test:features`, a signed Yoco webhook (paid → stock
  decremented → payment recorded → reconciliation matched), the full status
  flow, restocking a sold-out product, and the login lockout
- Browser walkthrough: product → quote → success, tracking, admin login,
  pricing + converting a quote, inventory, payments
