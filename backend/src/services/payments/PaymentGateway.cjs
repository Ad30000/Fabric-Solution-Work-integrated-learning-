// src/services/payments/PaymentGateway.cjs
// Design pattern: STRATEGY (the payment provider is swappable).
//
// Controllers talk to this interface only, never to Yoco directly, so a new
// provider (PayFast, Ozow, a test double) is one new class plus one line in
// the factory (./index.cjs). Each method must be implemented by a subclass.

class PaymentGateway {
  /** Short, unique provider name, e.g. "yoco" */
  get name() {
    throw new Error(`${this.constructor.name} must define a name`)
  }

  /**
   * Start a hosted checkout for an order.
   * @param {{ amountInCents: number, orderId: number, customer?: object }} input
   * @returns {Promise<{ checkoutId: string, redirectUrl: string }>}
   */
  // eslint-disable-next-line no-unused-vars
  async createCheckout(input) {
    throw new Error(`${this.constructor.name} must implement createCheckout()`)
  }

  /**
   * Check that a webhook really came from the provider.
   * @returns {string|null} null when valid, otherwise the reason it was rejected
   */
  // eslint-disable-next-line no-unused-vars
  verifyWebhook(headers, rawBody) {
    throw new Error(`${this.constructor.name} must implement verifyWebhook()`)
  }

  /**
   * Turn the provider's webhook body into one shape the app understands
   * (ADAPTER): { outcome: 'paid' | 'failed' | 'ignored', eventType,
   * paymentId, orderId, checkoutId, amount, createdAt }
   */
  // eslint-disable-next-line no-unused-vars
  parseWebhookEvent(rawBody) {
    throw new Error(`${this.constructor.name} must implement parseWebhookEvent()`)
  }
}

module.exports = PaymentGateway

// References
//
// Title: Strategy
// Author: Refactoring.Guru (Alexander Shvets)
// Date: (N/A)
// Version: (N/A)
// Availability: https://refactoring.guru/design-patterns/strategy
//
// Title: Adapter
// Author: Refactoring.Guru (Alexander Shvets)
// Date: (N/A)
// Version: (N/A)
// Availability: https://refactoring.guru/design-patterns/adapter
