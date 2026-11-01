// Yoco webhooks are signed the Standard Webhooks way (webhook-id,
// webhook-timestamp, webhook-signature "v1,<base64>"). The old check read a
// non-existent x-yoco-signature header, so every real payment was rejected.
const crypto = require('crypto')
const request = require('supertest')

jest.mock('../models/index.cjs', () => ({
  sequelize: { transaction: jest.fn() },
  User: {},
  Product: {},
  Category: {},
  QuoteRequest: {},
  QuoteItem: {},
  Order: { findByPk: jest.fn(), findOne: jest.fn(), findAll: jest.fn() },
  OrderItem: {},
  OrderStatusHistory: { create: jest.fn() },
  InventoryAdjustment: {},
  PaymentTransaction: { findOne: jest.fn(), create: jest.fn() },
}))
jest.mock('../services/stockService.cjs', () => ({ decrementStockForOrder: jest.fn() }))

const SECRET = `whsec_${Buffer.from('kzn-test-webhook-secret').toString('base64')}`
process.env.YOCO_WEBHOOK_SECRET = SECRET

const app = require('../app.cjs')
const { Order, OrderStatusHistory, PaymentTransaction } = require('../models/index.cjs')
const { decrementStockForOrder } = require('../services/stockService.cjs')
const { verifyWebhook } = require('../controllers/webhookController.cjs')

function sign(body, { id = 'msg_1', timestamp = Math.floor(Date.now() / 1000), secret = SECRET } = {}) {
  const key = Buffer.from(secret.replace('whsec_', ''), 'base64')
  const sig = crypto.createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest('base64')
  return { 'webhook-id': id, 'webhook-timestamp': String(timestamp), 'webhook-signature': `v1,${sig}` }
}

function paidEvent(metadata = { orderId: '42', checkoutId: 'ch_42' }) {
  return JSON.stringify({
    type: 'payment.succeeded',
    payload: { id: 'p_42', amount: 25000, metadata, createdDate: '2026-10-05T08:00:00Z' },
  })
}

function mockOrder(status = 'Pending') {
  const order = { order_id: 42, status, yoco_payment_id: 'ch_42', save: jest.fn(), update: jest.fn() }
  Order.sequelize = { transaction: jest.fn(async (fn) => fn('tx')) }
  return order
}

function post(body, headers) {
  return request(app)
    .post('/api/webhooks/yoco')
    .set('Content-Type', 'application/json')
    .set(headers)
    .send(body)
}

beforeEach(() => {
  jest.clearAllMocks()
  PaymentTransaction.findOne.mockResolvedValue(null)
})

test('a correctly signed payment.succeeded marks the order Paid and takes stock', async () => {
  const order = mockOrder()
  Order.findByPk.mockResolvedValue(order)
  const body = paidEvent()

  const res = await post(body, sign(body))

  expect(res.statusCode).toBe(200)
  expect(order.status).toBe('Paid')
  expect(order.yoco_payment_id).toBe('p_42')
  expect(decrementStockForOrder).toHaveBeenCalledWith(42, 'tx')
  expect(PaymentTransaction.create).toHaveBeenCalledWith(
    expect.objectContaining({ yoco_payment_id: 'p_42', order_id: 42, amount: '250.00', status: 'Paid' })
  )
})

test('falls back to the checkout id when orderId is missing from metadata', async () => {
  const order = mockOrder()
  Order.findOne.mockResolvedValue(order)
  const body = paidEvent({ checkoutId: 'ch_42' })

  const res = await post(body, sign(body))

  expect(res.statusCode).toBe(200)
  expect(Order.findOne).toHaveBeenCalledWith({ where: { yoco_payment_id: 'ch_42' } })
  expect(order.status).toBe('Paid')
})

test('rejects a tampered body, a wrong secret and an old timestamp', async () => {
  Order.findByPk.mockResolvedValue(mockOrder())
  const body = paidEvent()

  const tampered = await post(body.replace('25000', '1'), sign(body))
  expect(tampered.statusCode).toBe(401)
  expect(tampered.body.message).toBe('Invalid signature')

  const wrongSecret = sign(body, { secret: `whsec_${Buffer.from('other').toString('base64')}` })
  expect((await post(body, wrongSecret)).statusCode).toBe(401)

  const old = await post(body, sign(body, { timestamp: Math.floor(Date.now() / 1000) - 3600 }))
  expect(old.statusCode).toBe(401)
  expect(old.body.message).toBe('Stale or invalid timestamp')

  expect(Order.findByPk).not.toHaveBeenCalled()
})

test('accepts any matching signature in a space-separated list', () => {
  const body = paidEvent()
  const headers = sign(body)
  headers['webhook-signature'] = `v1,bm90LXRoaXMtb25l ${headers['webhook-signature']}`
  expect(verifyWebhook(headers, body, SECRET)).toBeNull()
})

const failedEvent = (type = 'payment.failed') =>
  JSON.stringify({ type, payload: { id: 'p_43', amount: 25000, metadata: { orderId: '42' } } })

test('a failed payment marks a pending order Failed through the state machine', async () => {
  const order = mockOrder('Pending')
  Order.findByPk.mockResolvedValue(order)
  const body = failedEvent()

  const res = await post(body, sign(body))

  expect(res.statusCode).toBe(200)
  expect(order.status).toBe('Failed')
  expect(OrderStatusHistory.create).toHaveBeenCalledWith(
    expect.objectContaining({ order_id: 42, status: 'Failed', note: 'yoco event: payment.failed' }),
    { transaction: undefined }
  )
})

test('a late failure event never undoes a shipped order', async () => {
  const order = mockOrder('Shipped')
  Order.findByPk.mockResolvedValue(order)
  const body = failedEvent('payment.cancelled')

  const res = await post(body, sign(body))

  expect(res.statusCode).toBe(200)
  expect(order.status).toBe('Shipped')
  expect(order.save).not.toHaveBeenCalled()
})

test('a retried payment after a failure is accepted', async () => {
  const order = mockOrder('Failed')
  Order.findByPk.mockResolvedValue(order)
  const body = paidEvent()

  const res = await post(body, sign(body))

  expect(res.statusCode).toBe(200)
  expect(order.status).toBe('Paid')
  expect(decrementStockForOrder).toHaveBeenCalledWith(42, 'tx')
})

test('a duplicate webhook for a paid order does not take stock twice', async () => {
  Order.findByPk.mockResolvedValue(mockOrder('Paid'))
  const body = paidEvent()

  const res = await post(body, sign(body))

  expect(res.body.message).toBe('Order already marked paid')
  expect(decrementStockForOrder).not.toHaveBeenCalled()
})

test('if stock runs out after payment the order is marked Failed', async () => {
  const order = mockOrder('Pending')
  Order.findByPk.mockResolvedValue(order)
  decrementStockForOrder.mockRejectedValueOnce(new Error('Insufficient stock for Velvet'))
  const body = paidEvent()

  const res = await post(body, sign(body))

  expect(res.body.message).toBe('Order failed: stock unavailable')
  expect(order.update).toHaveBeenCalledWith({ status: 'Failed' })
})

test('rejects webhooks without a signature or without an order reference', async () => {
  const body = paidEvent()
  expect((await post(body, {})).statusCode).toBe(401)

  const noRef = JSON.stringify({ type: 'payment.succeeded', payload: { id: 'p_1', metadata: {} } })
  const res = await post(noRef, sign(noRef))
  expect(res.statusCode).toBe(400)

  Order.findByPk.mockResolvedValue(null)
  Order.findOne.mockResolvedValue(null)
  expect((await post(body, sign(body))).statusCode).toBe(404)
})

test('unknown event types are acknowledged but ignored', async () => {
  Order.findByPk.mockResolvedValue(mockOrder('Pending'))
  const body = JSON.stringify({ type: 'refund.succeeded', payload: { id: 'r_1', metadata: { orderId: '42' } } })
  const res = await post(body, sign(body))
  expect(res.body.message).toBe('Ignored event type')
})

// References (Sprint 4 updates)
//
// Title: supertest
// Author: Forward Email (ladjs) and contributors
// Date: (N/A)
// Version: 7.2.2
// Availability: https://github.com/forwardemail/supertest
//
// Title: Mock Functions · Jest
// Author: OpenJS Foundation
// Date: (N/A)
// Version: Jest 30.4.2
// Availability: https://jestjs.io/docs/mock-functions
//
// Title: Verifying the events
// Author: Yoco
// Date: (N/A)
// Version: Yoco Online Payments API
// Availability: https://developer.yoco.com/guides/online-payments/webhooks/verifying-the-events
//
// Title: Crypto: crypto.createHmac(algorithm, key[, options]) | Node.js Documentation
// Author: OpenJS Foundation
// Date: (N/A)
// Version: Node.js 20
// Availability: https://nodejs.org/api/crypto.html#cryptocreatehmacalgorithm-key-options
