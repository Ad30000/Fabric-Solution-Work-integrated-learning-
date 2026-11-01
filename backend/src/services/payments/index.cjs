// src/services/payments/index.cjs
// Design pattern: FACTORY. Picks the payment STRATEGY from configuration so
// controllers never use `new YocoGateway()` themselves.
//   PAYMENT_PROVIDER=yoco (default)
const { YocoGateway } = require('./YocoGateway.cjs')

const registry = {
  yoco: () => new YocoGateway(),
}

function getPaymentGateway(name = process.env.PAYMENT_PROVIDER || 'yoco') {
  const key = String(name).trim().toLowerCase()
  const create = registry[key]
  if (!create) {
    throw new Error(`Unknown payment provider "${name}". Known providers: ${Object.keys(registry).join(', ')}`)
  }
  return create()
}

// Lets tests (or a future provider) plug in another gateway
function registerPaymentGateway(name, create) {
  registry[String(name).toLowerCase()] = create
}

module.exports = { getPaymentGateway, registerPaymentGateway }

// References
//
// Title: Factory Method
// Author: Refactoring.Guru (Alexander Shvets)
// Date: (N/A)
// Version: (N/A)
// Availability: https://refactoring.guru/design-patterns/factory-method
