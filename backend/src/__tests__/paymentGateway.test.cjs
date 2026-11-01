// Design patterns: the payment Strategy (PaymentGateway / YocoGateway),
// its Adapter for webhook events, and the Factory that picks a provider.
jest.mock('../services/yocoService.cjs', () => ({
  createCheckout: jest.fn(async () => ({ checkoutId: 'ch_1', redirectUrl: 'https://pay.yoco.com/ch_1' })),
}))

const yocoService = require('../services/yocoService.cjs')
const PaymentGateway = require('../services/payments/PaymentGateway.cjs')
const { YocoGateway, signWebhook } = require('../services/payments/YocoGateway.cjs')
const { getPaymentGateway, registerPaymentGateway } = require('../services/payments/index.cjs')

const SECRET = `whsec_${Buffer.from('gateway-test-secret').toString('base64')}`

function signed(body, { id = 'msg_9', timestamp = Math.floor(Date.now() / 1000), secret = SECRET } = {}) {
  return {
    'webhook-id': id,
    'webhook-timestamp': String(timestamp),
    'webhook-signature': `v1,${signWebhook(secret, id, timestamp, body)}`,
  }
}

const event = (type, payload = {}) => JSON.stringify({ type, payload })

describe('PaymentGateway (Strategy interface)', () => {
  test('every method must be implemented by a concrete gateway', async () => {
    class Incomplete extends PaymentGateway {}
    const gateway = new Incomplete()
    expect(() => gateway.name).toThrow(/must define a name/)
    await expect(gateway.createCheckout({})).rejects.toThrow(/createCheckout/)
    expect(() => gateway.verifyWebhook({}, '')).toThrow(/verifyWebhook/)
    expect(() => gateway.parseWebhookEvent('{}')).toThrow(/parseWebhookEvent/)
  })
})

describe('YocoGateway (concrete Strategy + Adapter)', () => {
  const gateway = new YocoGateway({ webhookSecret: SECRET })

  test('is a PaymentGateway named "yoco"', () => {
    expect(gateway).toBeInstanceOf(PaymentGateway)
    expect(gateway.name).toBe('yoco')
    expect(gateway.isWebhookConfigured).toBe(true)
    expect(new YocoGateway({ webhookSecret: '' }).isWebhookConfigured).toBe(false)
  })

  test('createCheckout delegates to the Yoco API service', async () => {
    const result = await gateway.createCheckout({ amountInCents: 5000, orderId: 7 })
    expect(yocoService.createCheckout).toHaveBeenCalledWith({ amountInCents: 5000, orderId: 7 })
    expect(result).toEqual({ checkoutId: 'ch_1', redirectUrl: 'https://pay.yoco.com/ch_1' })
  })

  test('verifies a valid signature and rejects tampering, missing headers and old timestamps', () => {
    const body = event('payment.succeeded', { id: 'p_1' })
    expect(gateway.verifyWebhook(signed(body), body)).toBeNull()
    expect(gateway.verifyWebhook(signed(body), body.replace('p_1', 'p_2'))).toBe('Invalid signature')
    expect(gateway.verifyWebhook({}, body)).toBe('Missing signature')
    const old = signed(body, { timestamp: Math.floor(Date.now() / 1000) - 3600 })
    expect(gateway.verifyWebhook(old, body)).toBe('Stale or invalid timestamp')
    expect(gateway.verifyWebhook({ ...signed(body), 'webhook-timestamp': 'abc' }, body)).toBe(
      'Stale or invalid timestamp'
    )
  })

  test('adapts Yoco events into the app event shape', () => {
    const paid = gateway.parseWebhookEvent(
      event('payment.succeeded', {
        id: 'p_5',
        amount: 12345,
        createdDate: '2026-11-01T10:00:00Z',
        metadata: { orderId: '12', checkoutId: 'ch_12' },
      })
    )
    expect(paid).toEqual({
      outcome: 'paid',
      eventType: 'payment.succeeded',
      paymentId: 'p_5',
      orderId: '12',
      checkoutId: 'ch_12',
      amount: 123.45,
      createdAt: '2026-11-01T10:00:00Z',
    })
    expect(gateway.parseWebhookEvent(event('payment.failed')).outcome).toBe('failed')
    expect(gateway.parseWebhookEvent(event('payment.cancelled')).outcome).toBe('failed')
    const other = gateway.parseWebhookEvent(event('refund.succeeded'))
    expect(other).toMatchObject({ outcome: 'ignored', paymentId: null, orderId: null, amount: 0 })
  })
})

describe('getPaymentGateway (Factory)', () => {
  const OLD_ENV = process.env
  afterEach(() => {
    process.env = OLD_ENV
  })

  test('returns the Yoco gateway by default and by name', () => {
    process.env = { ...OLD_ENV, PAYMENT_PROVIDER: '' }
    expect(getPaymentGateway('yoco')).toBeInstanceOf(YocoGateway)
    expect(getPaymentGateway(' YOCO ')).toBeInstanceOf(YocoGateway)
    delete process.env.PAYMENT_PROVIDER
    expect(getPaymentGateway()).toBeInstanceOf(YocoGateway)
  })

  test('reads PAYMENT_PROVIDER and refuses unknown providers', () => {
    process.env = { ...OLD_ENV, PAYMENT_PROVIDER: 'paypal' }
    expect(() => getPaymentGateway()).toThrow(/Unknown payment provider "paypal"/)
  })

  test('new providers plug in without changing callers', async () => {
    class FakeGateway extends PaymentGateway {
      get name() {
        return 'fake'
      }
      async createCheckout({ orderId }) {
        return { checkoutId: `fake_${orderId}`, redirectUrl: '/paid' }
      }
    }
    registerPaymentGateway('fake', () => new FakeGateway())
    const gateway = getPaymentGateway('fake')
    expect(gateway.name).toBe('fake')
    await expect(gateway.createCheckout({ orderId: 3 })).resolves.toEqual({ checkoutId: 'fake_3', redirectUrl: '/paid' })
  })
})

// References
//
// Title: Strategy
// Author: Refactoring.Guru (Alexander Shvets)
// Date: (N/A)
// Version: (N/A)
// Availability: https://refactoring.guru/design-patterns/strategy
//
// Title: Mock Functions · Jest
// Author: OpenJS Foundation
// Date: (N/A)
// Version: Jest 30.4.2
// Availability: https://jestjs.io/docs/mock-functions
