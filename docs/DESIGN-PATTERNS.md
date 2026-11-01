# Design patterns

This page lists the design patterns used in the KZN Fasteners & Fabrics code, why each one was chosen, and where to find it. The first three were added in response to lecturer feedback (November 2026).

| Pattern | Problem it solves | Where |
| --- | --- | --- |
| **Strategy** | Payments were hard-wired to Yoco inside the controllers. Controllers now use a `PaymentGateway` interface, so a new provider is one new class. | `backend/src/services/payments/PaymentGateway.cjs`, `YocoGateway.cjs` |
| **Adapter** | Each payment provider sends webhooks in its own format. `YocoGateway.parseWebhookEvent()` converts Yoco's format into one app-wide event shape (`outcome`, `paymentId`, `orderId`, `amount`). | `backend/src/services/payments/YocoGateway.cjs` |
| **Factory** | Controllers should not decide which provider to create. `getPaymentGateway()` picks it from `PAYMENT_PROVIDER` (default `yoco`); tests and future providers register with `registerPaymentGateway()`. | `backend/src/services/payments/index.cjs` |
| **State machine** | Order status rules were checked in several places, and the frontend kept its own copy. Every status is now a state with its allowed next states and tracking stage, and every change goes through `transitionOrder()`, which also writes the audit history. The admin screen reads `allowed_next` from the API instead of a copied table. | `backend/src/services/orderStatus.cjs` |
| **Service layer** | Business rules (pricing, stock, colours, privacy) live in services, not in controllers or React components, so they can be unit tested on their own. | `backend/src/services/*.cjs` |
| **Chain of Responsibility (middleware)** | Each request passes through small handlers in order: security headers, CORS, rate limits, authentication, role check, validation, then the controller, with one error handler at the end. | `backend/src/app.cjs`, `backend/src/middleware/` |
| **Provider (React Context)** | Cart and admin session state are shared across pages without passing props through every component. | `frontend/src/context/CartContext.jsx`, `AdminAuthContext.jsx` |
| **Model–View–Controller** | Sequelize models (data), Express controllers (logic) and React pages (view) are kept separate. | `backend/src/models`, `backend/src/controllers`, `frontend/src/pages` |

## How a payment flows through the patterns

```mermaid
flowchart LR
  A[orderController] -->|getPaymentGateway| F[Factory]
  F --> Y[YocoGateway<br/>Strategy]
  Y -->|createCheckout| YA[Yoco Checkout API]
  YA -->|signed webhook| W[webhookController]
  W -->|verifyWebhook + parseWebhookEvent<br/>Adapter| Y
  W -->|transitionOrder Pending to Paid| S[Order state machine]
  S --> H[(OrderStatusHistory)]
  W --> ST[stockService<br/>all-or-nothing decrement]
```

## Order state machine

```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Paid
  Pending --> Failed
  Failed --> Pending
  Failed --> Paid: customer retries payment
  Paid --> Shipped
  Shipped --> OutForDelivery
  Shipped --> Ready: collection
  OutForDelivery --> Delivered
  Ready --> Collected
  Delivered --> [*]
  Collected --> [*]
```

## Adding another payment provider (example)

1. Create `backend/src/services/payments/PayFastGateway.cjs` that `extends PaymentGateway` and implements `name`, `createCheckout()`, `verifyWebhook()` and `parseWebhookEvent()`.
2. Add one line to the registry in `backend/src/services/payments/index.cjs`: `payfast: () => new PayFastGateway()`.
3. Set `PAYMENT_PROVIDER=payfast`. The order and webhook controllers do not change.

## Tests

- `backend/src/__tests__/paymentGateway.test.cjs` covers the Strategy interface, the Yoco adapter and the factory.
- `backend/src/__tests__/orderLifecycle.test.cjs` covers the state machine and `transitionOrder()`.
- `backend/src/__tests__/orderStatusApi.test.cjs` and `yocoWebhook.test.cjs` cover the API endpoints that use them.

## References

- Shvets, A. (n.d.) *Strategy*. Refactoring.Guru. Available at: https://refactoring.guru/design-patterns/strategy
- Shvets, A. (n.d.) *Adapter*. Refactoring.Guru. Available at: https://refactoring.guru/design-patterns/adapter
- Shvets, A. (n.d.) *Factory Method*. Refactoring.Guru. Available at: https://refactoring.guru/design-patterns/factory-method
- Shvets, A. (n.d.) *State*. Refactoring.Guru. Available at: https://refactoring.guru/design-patterns/state
- Shvets, A. (n.d.) *Chain of Responsibility*. Refactoring.Guru. Available at: https://refactoring.guru/design-patterns/chain-of-responsibility
